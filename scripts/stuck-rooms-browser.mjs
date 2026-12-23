// Stuck rooms (owner, 5 December 2026): the captain covering a TV-only step in a card game while the TV is
// away, the TV taking charge again when it comes back, and ending a game early from the TV and from the
// captain's phone. Real rooms and authenticated screens only. TV at 1280x720, phones at 320 and 390 wide.
// The record is docs/STUCK_ROOMS_2026-12-05.md. Run against a server: SITE=http://127.0.0.1:32025.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32025';
const output = process.env.STUCK_ROOMS_SCREENSHOTS || 'browser-screenshots';
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
await mkdir(output, { recursive: true });
const errors = [];
// The TV's reconnect grace (room-presence.js) plus room for a slow machine.
const tvGoneWait = 45_000;

async function api(path, key, body, status = body === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
  return response.status === 204 ? undefined : response.json();
}

const sizes = { tv: { width: 1280, height: 720 }, 320: { width: 320, height: 568 }, 390: { width: 390, height: 844 } };
async function screen(room, key, size) {
  const phone = size !== 'tv';
  const context = await browser.newContext({ viewport: sizes[size], isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(size + ': ' + error.message));
  await page.goto(site, { waitUntil: 'domcontentloaded' });
  await page.evaluate(({ code, key, host }) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host }));
    sessionStorage.setItem('jambaloop-welcomed', code);
  }, { code: room.code, key, host: !phone });
  await page.goto(site + (phone ? '' : '/?tv'), { waitUntil: 'domcontentloaded' });
  return page;
}

/** Every visible button in `scope` is at least 44px tall and wide, and the page never scrolls sideways. */
async function checkLayout(page, scope, what) {
  const problems = await page.evaluate(selector => {
    const found = [];
    if (document.documentElement.scrollWidth > window.innerWidth + 1) found.push('page scrolls sideways: ' + document.documentElement.scrollWidth);
    for (const button of document.querySelectorAll(selector + ' button, ' + selector + ' select')) {
      const box = button.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      // This server opens every game, twice as many as a player's wall holds: that wall is measured in lobby-picker-browser.mjs.
      if (button.matches('.picker-tile')) continue;
      if (box.height < 44 || box.width < 44) found.push(`${button.textContent.trim()} is ${Math.round(box.width)}x${Math.round(box.height)}`);
      if (box.right > window.innerWidth + 1 || box.left < -1) found.push(button.textContent.trim() + ' is off screen');
    }
    return found;
  }, scope);
  assert.deepEqual(problems, [], what);
}
const shot = (page, name) => page.screenshot({ animations: 'disabled', path: `${output}/stuck-rooms-${name}.png` });
const tap = (page, action) => page.locator(`[data-action="${action}"]:visible`).first().click();

async function room(settings, names) {
  const created = await api('', null, { category: 'mixed', format: 'choice', seconds: 0, ...settings }, 201);
  const made = { ...created, path: '/' + created.code, seats: [] };
  for (const name of names) {
    const joined = await api(made.path + '/join', null, { name }, 201);
    made.seats.push({ ...joined, name, id: (await api(made.path, joined.key)).player.id });
  }
  return made;
}

// 1. Bank: the TV is away and the player on turn has gone. The captain's phone offers one button to pass the
//    turn, asks once more (it costs the run), and the turn moves on with the same checks as the TV's pass.
const bank = await room({ mode: 'bank', count: 1, playStyle: 'individual' }, ['Alexandria Coast', 'Bailey Rivers', 'Charlie Meadows']);
let state = await api(bank.path, bank.seats[0].key);
await api(bank.path + '/advance', bank.seats[0].key, { game: state.game, phase: 'lobby', index: 0, lobbyVersion: state.lobbyVersion });
state = await api(bank.path, bank.host);
let captain = bank.seats[0];
if (state.bank.currentPlayerId === captain.id) {
  // The captain is on turn: the TV moves the role to someone else, at any time (owner, 5 December 2026).
  captain = bank.seats[1];
  await api(bank.path + '/captain', bank.host, { player: captain.id, game: state.game });
}
const before = state.bank.revision;
const wide = await screen(bank, captain.key, 390);
const narrow = await screen(bank, captain.key, 320);
for (const page of [wide, narrow]) await page.locator('.captain-cover[data-cover-kind="bank-pass"]').waitFor({ timeout: tvGoneWait });
for (const [page, size] of [[wide, 390], [narrow, 320]]) {
  await checkLayout(page, '.captain-cover', 'Bank cover at ' + size);
  await shot(page, `bank-cover-${size}`);
}
assert.equal(await narrow.locator('.captain-cover [data-action]:visible').count(), 2, 'one pass button and End game early');
await tap(narrow, 'cover-ask');
await narrow.locator('[data-action="cover-confirm"]').waitFor();
await checkLayout(narrow, '.captain-cover', 'Bank confirm at 320');
await shot(narrow, 'bank-cover-confirm-320');
await tap(narrow, 'cover-confirm');
for (let tries = 0; tries < 50 && (await api(bank.path, captain.key)).bank.revision === before; tries++) await narrow.waitForTimeout(200);
const passed = await api(bank.path, captain.key);
assert.ok(passed.bank.revision > before && passed.phase === 'bank-result', 'the turn was passed: its result is showing');
await narrow.locator('.captain-cover[data-cover-kind="bank-pass"]').waitFor({ state: 'detached' });

// 2. The TV comes back: it is in charge again, and the captain's cover panel goes. The TV ends the game early
//    from its room tools, with one confirm step; every screen is back in the lobby with nothing secret shown.
const tv = await screen(bank, bank.host, 'tv');
await tv.locator('[data-action="room-tools"]').waitFor({ timeout: 15000 });
await wide.locator('.captain-cover').waitFor({ state: 'detached', timeout: 15000 });
await shot(tv, 'tv-back');
// The immersive TV shows its controls bar on pointer or key activity (tv-immersive.css).
await tv.mouse.move(640, 300);
await tv.mouse.move(660, 320);
await tv.locator('body.tv-chrome-visible').waitFor();
await tv.waitForTimeout(450);
await tap(tv, 'room-tools');
await tap(tv, 'end-game-ask');
await tv.locator('[data-action="end-game-confirm"]').waitFor();
await checkLayout(tv, '.room-tools', 'TV room tools');
await shot(tv, 'tv-end-confirm');
await tap(tv, 'end-game-confirm');
await tv.locator('.ended-early-note').waitFor({ timeout: 15000 });
{
  const news = await tv.locator('.ended-early-note').boundingBox(), title = await tv.locator('.game-top .screen-mode-title').boundingBox();
  assert.ok(news.x > title.x + title.width && news.height > 16, 'the TV says so beside its title, not on top of it');
}
await shot(tv, 'tv-ended-early');
for (const [page, size] of [[wide, 390], [narrow, 320]]) {
  await page.locator('.ended-early-note').waitFor({ timeout: 15000 });
  await checkLayout(page, 'main', 'phone lobby after the early end at ' + size);
  await shot(page, `phone-ended-early-${size}`);
}
const lobby = await api(bank.path, captain.key);
assert.equal(lobby.phase, 'lobby');
assert.equal(lobby.bank, undefined, 'no card table left behind');
assert.ok(!JSON.stringify(lobby).includes('"deck"'), 'no deck in the view');
await Promise.all([wide, narrow, tv].map(page => page.context().close()));

// 3. A quiz with the TV away: the captain's phone (320 wide) ends the game early, with one confirm step.
const quiz = await room({ mode: 'classic', count: 5 }, ['Darcy Lane', 'Ellis Woods']);
state = await api(quiz.path, quiz.seats[0].key);
await api(quiz.path + '/advance', quiz.seats[0].key, { game: state.game, phase: 'lobby', index: 0, lobbyVersion: state.lobbyVersion });
const phone = await screen(quiz, quiz.seats[0].key, 320);
await phone.locator('.captain-end-game [data-action="end-game-ask"]').waitFor({ timeout: tvGoneWait });
await checkLayout(phone, '.captain-end-game', 'captain end game at 320');
await tap(phone, 'end-game-ask');
await phone.locator('[data-action="end-game-confirm"]').waitFor();
await checkLayout(phone, '.captain-end-game', 'captain end confirm at 320');
await shot(phone, 'captain-end-confirm-320');
await tap(phone, 'end-game-confirm');
await phone.locator('.ended-early-note').waitFor({ timeout: 15000 });
assert.equal((await api(quiz.path, quiz.seats[0].key)).phase, 'lobby');
await phone.context().close();

await browser.close();
assert.deepEqual(errors, [], 'no page errors');
console.log('stuck rooms browser check passed');
