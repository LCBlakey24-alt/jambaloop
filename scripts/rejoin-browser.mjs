// Dropping out and coming back (owner, 23 December 2026): the room code is on the TV in every scene of every open
// game, clear of everything else, at three TV sizes; a phone that enters the code is asked who it was and carries on;
// the phone it left is told; and a captain who goes is replaced within seconds.
//   PART=code|phones runs one half (both by default); ONLY=classic,wheel limits the games.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { keepTestSeatsOnline } from './keep-test-seats.mjs';
import { queuedSettings } from '../public/night-settings.js';
import { stageModes } from '../public/live-art.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const part = process.env.PART ?? 'all';
await mkdir('browser-screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [];
const seats = new AbortController();
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function call(path, body, key) {
  const response = await fetch(site + '/api/rooms' + path, { method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', ...(key && { 'x-game-key': key }) }, ...(body && { body: JSON.stringify(body) }) });
  const text = await response.text();
  const value = text ? JSON.parse(text) : null;
  if (!response.ok) throw Object.assign(new Error(path + ': ' + value.error), { status: response.status });
  return value;
}
async function makeRoom(settings, names) {
  const room = await call('', settings);
  const players = [];
  for (const name of names) players.push({ name, ...await call('/' + room.code + '/join', { name }) });
  const view = (key = room.host) => call('/' + room.code, undefined, key);
  const advance = async () => { const s = await view(); return call('/' + room.code + '/advance', { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion }, room.host).catch(() => {}); };
  return { ...room, players, view, advance };
}
async function screen(room, key, { width, height, tv = false, path = '/' }) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...(tv ? {} : { isMobile: true, hasTouch: true }) });
  await context.addInitScript(({ code, key, host }) => {
    if (code && !sessionStorage.getItem('test-seat-given')) {
      sessionStorage.setItem('test-seat-given', '1');
      sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host }));
    }
    if (host) localStorage.setItem('jambaloop-screen', 'tv');
    localStorage.setItem('jambaloop-onscreen-brief-v2', 'seen');
  }, { code: key && room.code, key, host: tv });
  const page = await context.newPage();
  page.on('pageerror', error => { if (!/roundRect/.test(error.message)) errors.push(error.message); });
  await page.goto(site + path, { waitUntil: 'domcontentloaded' });
  return page;
}
const until = async (check, message, timeout = 15000) => {
  for (const end = Date.now() + timeout; ;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) assert.fail(message);
    await wait(100);
  }
};
const shot = (page, name) => page.screenshot({ path: `browser-screenshots/rejoin-${name}.png` });

/** What is wrong with the code on this TV scene, if anything. Runs in the page. */
function codeFault(code) {
  const visible = node => node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && node.getClientRects().length;
  const sign = document.querySelector('#room-sign');
  const onFloor = visible(sign);
  const shown = onFloor ? sign : [...document.querySelectorAll('#app .room-code')].find(visible);
  if (!shown) return 'no room code on screen';
  if (!shown.textContent.includes(code)) return 'the wrong code: ' + shown.textContent;
  const text = shown.querySelector('b') ?? shown;
  const size = parseFloat(getComputedStyle(text).fontSize), least = 16 * innerHeight / 720;
  if (size < least - .01) return `the code is ${size}px, below ${least}px`;
  const box = shown.getBoundingClientRect();
  if (box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight + 1) return 'the code is off the screen';
  if (!onFloor) return '';
  sign.seenBefore = true;
  if (sign.closest('#app')) return 'the code is drawn with the scene, so it would flash';
  // Its words, not its box: nothing else may be written or pressed there.
  const range = document.createRange(); range.selectNodeContents(sign);
  const mine = range.getBoundingClientRect();
  const hits = other => other.width && other.height && other.left < mine.right - 1 && other.right > mine.left + 1 && other.top < mine.bottom - 1 && other.bottom > mine.top + 1;
  for (const button of document.querySelectorAll('#app .game :is(button, a, select, img, canvas.stage-canvas)'))
    if (visible(button) && hits(button.getBoundingClientRect())) return 'the code is over ' + (button.textContent.trim() || button.className || button.tagName);
  const walker = document.createTreeWalker(document.querySelector('#app .game'), NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.textContent.trim() || !visible(node.parentElement)) continue;
    const words = document.createRange(); words.selectNodeContents(node);
    if ([...words.getClientRects()].some(hits)) return 'the code is over the words ' + node.textContent.trim().slice(0, 60);
  }
  return '';
}
const sizes = [[1280, 720], [960, 540], [1920, 1080]];

async function checkScenes(mode) {
  const names = ['Maya', 'Theo', 'Priya', 'Sam'];
  const room = await makeRoom(queuedSettings(mode, 'club'), names);
  await keepTestSeatsOnline(site, room.code, room.players, seats.signal);
  const tv = await screen(room, room.host, { width: 1280, height: 720, tv: true });
  await tv.waitForSelector('.game');
  const seen = new Set();
  const look = async name => {
    seen.add(name);
    for (const [width, height] of sizes) {
      await tv.setViewportSize({ width, height });
      let fault;
      // The scene may still be arriving: what counts is where everything settles.
      for (let i = 0; i < 14 && (fault = await tv.evaluate(codeFault, room.code)); i++) await wait(250);
      if (fault) await shot(tv, `fault-${mode}-${name}-${width}`);
      assert.equal(fault, '', `${mode} ${name} at ${width}x${height}`);
    }
  };
  await look('lobby');
  await room.advance();
  for (let step = 0; step < 90; step++) {
    const s = await room.view();
    if (!seen.has(s.phase)) await look(s.phase);
    if (s.phase === 'finished') break;
    if (step === 14) {
      // Seen the ordinary scenes: straight on to the end.
      const ended = await room.view();
      if (seen.size > 3) { await call('/' + room.code + '/end-game', { game: ended.game }, room.host).catch(() => {}); break; }
    }
    if (['question', 'edge-question', 'brain-question', 'moreless-question'].includes(s.phase)) {
      for (const [n, player] of room.players.entries()) {
        const own = await room.view(player.key);
        const type = own.question?.type;
        await call('/' + room.code + '/answer', { game: own.game, index: own.index, questionVersion: own.questionVersion,
          option: type === 'estimate' ? 40 + n * 9 : type === 'order' ? [0, 1, 2, 3] : n % 2 }, player.key).catch(() => {});
      }
      const after = await room.view();
      if (after.phase === s.phase && !seen.has(s.phase + '-answered')) await look(s.phase + '-answered');
    }
    if (s.phase === 'ready') {
      const spinner = s.wheelTurn?.spinners?.[0]?.name;
      await call('/' + room.code + '/roll', { game: s.game, index: s.index }, spinner ? room.players[names.indexOf(spinner)].key : room.host).catch(() => {});
      if ((await room.view()).phase === 'rolling') await until(async () => (await room.view()).phase !== 'rolling', mode + ' never finished rolling', 30000);
    } else await room.advance();
    await wait(60);
  }
  assert.ok(seen.size >= 3, mode + ' showed only ' + [...seen].join());
  // One element throughout: drawing a scene never replaces it.
  if (await tv.locator('#room-sign').isVisible()) assert.equal(await tv.evaluate(() => document.querySelector('#room-sign').seenBefore), true);
  await tv.context().close();
  return `${mode}: ${[...seen].join(', ')}`;
}

/** The last page, with its buttons on both sides of the floor. */
async function checkResults(queue) {
  const room = await makeRoom({ mode: 'classic', category: 'mixed', count: 5, seconds: 0, format: 'choice', scoreInterval: 1 }, ['Maya', 'Theo', 'Priya']);
  await keepTestSeatsOnline(site, room.code, room.players, seats.signal);
  const tv = await screen(room, room.host, { width: 1280, height: 720, tv: true });
  await room.advance();
  const phases = new Set();
  for (let i = 0; i < 40; i++) {
    const s = await room.view();
    if (s.phase === 'finished') break;
    if (s.phase === 'question') for (const [n, player] of room.players.entries()) await call('/' + room.code + '/answer', { game: s.game, index: s.index, option: n }, player.key).catch(() => {});
    if (!phases.has(s.phase)) { phases.add(s.phase); await tv.locator(`.game[data-phase="${s.phase}"]`).waitFor(); await until(async () => !await tv.evaluate(codeFault, room.code), s.phase); }
    await room.advance();
    await wait(40);
  }
  const s = await room.view();
  if (queue) await call('/' + room.code + '/playlist', { game: s.game, version: s.night.version, queue: ['dice', 'knockout'] }, room.host);
  const check = async name => { for (const [width, height] of sizes) {
    await tv.setViewportSize({ width, height });
    let fault;
    for (let i = 0; i < 16 && (fault = await tv.evaluate(codeFault, room.code)); i++) await wait(250);
    if (fault) await shot(tv, `fault-${name}-${width}`);
    assert.equal(fault, '', `${name} at ${width}x${height}`);
    await shot(tv, `${name}-${width}`);
  } };
  await tv.locator('.game[data-phase="finished"]').waitFor();
  await check('ceremony' + (queue ? '-queue' : ''));
  await call('/' + room.code + '/ceremony', { game: s.game }, room.host).catch(() => {});
  await wait(700);
  await check('results' + (queue ? '-queue' : ''));
  await tv.context().close();
  return 'results' + (queue ? ' with a playlist' : '');
}

const noScroll = (page, what) => page.evaluate(() => {
  const box = document.querySelector('#dialog-content');
  return { content: box.scrollHeight - box.clientHeight, page: document.documentElement.scrollHeight - innerHeight, dialog: document.querySelector('#dialog').getBoundingClientRect().bottom - innerHeight };
}).then(over => { for (const [where, by] of Object.entries(over)) assert.ok(by <= 1, `${what}: ${where} is ${by}px too tall`); });

async function enterCode(page, code) {
  await page.locator('#home-room-code').fill(code);
}
const pickName = (page, name) => page.locator('.rejoin-seat', { hasText: name }).click();

async function carryOn() {
  const room = await makeRoom({ mode: 'classic', category: 'mixed', count: 5, seconds: 0, format: 'choice', phoneView: 'full' }, ['Alex', 'Sam', 'Robin']);
  const [alex, sam, robin] = room.players;
  await keepTestSeatsOnline(site, room.code, [robin], seats.signal);
  const first = await screen(room, alex.key, { width: 390, height: 844 });
  await first.locator('.game').waitFor();
  await room.advance();
  await first.locator('.game[data-phase="question"]').waitFor();
  const s = await room.view();
  await call('/' + room.code + '/answer', { game: s.game, index: 0, option: 1 }, alex.key);
  // A reload goes straight back in, with no question asked.
  await first.reload();
  await first.locator('.game[data-phase="question"]').waitFor();
  assert.equal(await first.locator('.rejoin').count(), 0);
  // The browser is closed: another phone types the code.
  await first.context().setOffline(true);
  await wait(7500);
  const second = await screen(room, undefined, { width: 390, height: 844 });
  await second.locator('#home-room-code').waitFor();
  await enterCode(second, room.code);
  await second.locator('.rejoin').waitFor();
  assert.equal(await second.locator('#dialog-title').textContent(), 'Were you already playing?');
  assert.deepEqual(await second.locator('.rejoin-seat strong').allTextContents(), ['Alex', 'Sam'], 'Robin is here');
  assert.equal(await second.locator('.rejoin-seat img').count(), 2);
  await noScroll(second, 'two names at 390');
  await shot(second, 'choice-390');
  await pickName(second, 'Alex');
  await second.locator('.game[data-phase="question"]').waitFor();
  const seat = await second.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')));
  assert.notEqual(seat.key, alex.key);
  assert.equal((await room.view(seat.key)).selection, 1, 'the answer already given is still there');
  assert.equal((await room.view()).playerCount, 3);
  // That phone now remembers the seat: reload, or scan the code again, and it is straight in.
  await second.reload();
  await second.locator('.game[data-phase="question"]').waitFor();
  await second.evaluate(() => sessionStorage.removeItem('quizmas-session'));
  await second.goto(site + '/?join=' + room.code);
  await second.locator('.game[data-phase="question"]').waitFor();
  assert.equal(await second.locator('.rejoin').count(), 0);
  // The first phone wakes up. It is told where its seat went and offered whoever else is away.
  await first.context().setOffline(false);
  await first.locator('.rejoin[data-reason="moved"]').waitFor({ timeout: 20000 });
  assert.equal(await first.locator('#dialog-title').textContent(), 'You carried on from another phone');
  assert.deepEqual(await first.locator('.rejoin-seat strong').allTextContents(), ['Sam']);
  await noScroll(first, 'moved at 390');
  await shot(first, 'moved-390');
  await pickName(first, 'Sam');
  await first.locator('.game[data-phase="question"]').waitFor();
  assert.equal((await room.view()).playerCount, 3);
  assert.equal((await call('/' + room.code + '/away')).seats.length, 0);
  // With nobody away there is no question to answer: the join form stays as it was.
  const third = await screen(room, undefined, { width: 320, height: 568 });
  await third.locator('#home-room-code').waitFor();
  await enterCode(third, room.code);
  await wait(1200);
  assert.equal(await third.locator('.rejoin').count(), 0);
  for (const page of [first, second, third]) await page.context().close();
  return 'carrying on, the phone left behind, and a remembered seat';
}

async function manyAway() {
  const names = ['Maya', 'Theo', 'Bartholomew the Third', 'Sam', 'Grace', 'Oscar', 'Zed', 'Ines'];
  const room = await makeRoom({ mode: 'classic', category: 'mixed', count: 5, seconds: 0, format: 'choice' }, names);
  await wait(6500);
  // Scanned with the camera app: the code comes in the address.
  const phone = await screen(room, undefined, { width: 320, height: 568, path: '/?join=' + room.code });
  await phone.locator('.rejoin').waitFor();
  assert.equal(await phone.locator('.rejoin-seat').count(), 6);
  await noScroll(phone, 'six names at 320');
  for (const box of await phone.locator('.rejoin button').evaluateAll(list => list.map(button => { const { width, height } = button.getBoundingClientRect(); return [width, height]; })))
    assert.ok(box[0] >= 44 && box[1] >= 44, 'a thumb-sized button, not ' + box);
  await shot(phone, 'choice-320');
  await phone.locator('[data-action="rejoin-more"]').click();
  assert.deepEqual(await phone.locator('.rejoin-seat strong').allTextContents(), ['Zed', 'Ines']);
  // New after all: the ordinary form, with the code still in it, and it does not ask again.
  await phone.locator('[data-action="rejoin-new"]').click();
  await phone.locator('#join-form').waitFor();
  assert.equal(await phone.locator('#join-room-code').inputValue(), room.code);
  await wait(800);
  assert.equal(await phone.locator('.rejoin').count(), 0);
  // Typing the name of somebody away offers that seat rather than "taken".
  await phone.locator('#join-player-name').fill('grace');
  await phone.locator('#join-form button[type="submit"]').click();
  await phone.locator('.rejoin[data-reason="name"]').waitFor();
  assert.equal(await phone.locator('#dialog-title').textContent(), 'Is this you, Grace?');
  await noScroll(phone, 'the same name at 320');
  await shot(phone, 'name-320');
  // Somebody else took it a moment before: said plainly, with whoever is left.
  const grace = (await call('/' + room.code + '/away')).seats.find(seat => seat.name === 'Grace');
  await call('/' + room.code + '/rejoin', { player: grace.id });
  await pickName(phone, 'Grace');
  await until(async () => (await phone.locator('.rejoin .error').textContent()) === 'Grace is already back in the game.', 'the refusal');
  assert.ok(!(await phone.locator('.rejoin-seat strong').allTextContents()).includes('Grace'));
  await noScroll(phone, 'a refusal at 320');
  await phone.locator('[data-action="rejoin-new"]').click();
  await phone.locator('#join-player-name').fill('Nova');
  await phone.locator('#join-form button[type="submit"]').click();
  await phone.locator('.game').waitFor();
  assert.equal((await room.view()).playerCount, 9);
  await phone.context().close();
  return 'eight away, a name in use, a seat just taken, and a new player';
}

async function newCaptain() {
  const room = await makeRoom({ mode: 'classic', category: 'mixed', count: 10, seconds: 30, format: 'choice', picker: true }, ['Alex', 'Sam', 'Robin']);
  const [alex, sam, robin] = room.players;
  const tv = await screen(room, room.host, { width: 1280, height: 720, tv: true });
  const one = await screen(room, alex.key, { width: 390, height: 844 });
  await one.locator('.game').waitFor();
  const two = await screen(room, sam.key, { width: 390, height: 844 });
  await two.locator('.game').waitFor();
  await keepTestSeatsOnline(site, room.code, [robin], seats.signal);
  await call('/' + room.code + '/browse', { open: true, skipIntro: true, game: 1 }, room.host);
  // The captain has a game's settings open, and their phone goes.
  await one.locator('.carousel-card[aria-current="true"]').waitFor();
  await one.locator('[data-action="pick-game"], [data-action="configure"], [data-action="picker-choose"]').first().click();
  await one.locator('.settings-page[open]').waitFor();
  const left = Date.now();
  await one.context().setOffline(true);
  await two.locator('.captain-notice').waitFor({ timeout: 25000 });
  const took = Date.now() - left;
  assert.ok(took > 8000 && took < 19000, 'the captain changed after ' + took + ' ms');
  assert.match(await two.locator('.captain-notice').innerText(), /You are the captain now\. The last captain’s phone has gone\./);
  await tv.locator('#captain-news').waitFor({ timeout: 3000 });
  assert.equal(await tv.locator('#captain-news').textContent(), '★ Sam is the captain now');
  await shot(tv, 'captain-tv');
  await shot(two, 'captain-phone');
  // The new captain can open the settings; the old one's page closes with a line when they are back.
  await two.locator('[data-action="captain-notice-ok"]').click();
  await two.locator('[data-action="pick-game"], [data-action="configure"], [data-action="picker-choose"]').first().click();
  await two.locator('.settings-page[open]').waitFor();
  await one.context().setOffline(false);
  await until(async () => !await one.locator('.settings-page[open]').count(), 'the old captain’s page to close', 20000);
  assert.match(await one.locator('.settings-closed-note').textContent(), /Sam is the captain now/);
  assert.equal((await room.view(alex.key)).isCaptain, false);
  assert.equal((await room.view()).settingUp?.by, 'captain', 'the new captain’s page is still open');
  // The TV's line goes by itself.
  await until(async () => !await tv.locator('#captain-news').isVisible(), 'the TV’s line to go', 12000);
  for (const page of [tv, one, two]) await page.context().close();
  return 'a new captain in ' + Math.round(took / 1000) + ' seconds';
}

try {
  const jobs = [];
  if (part !== 'phones') {
    const modes = (process.env.ONLY ?? stageModes.join()).split(',').filter(Boolean);
    jobs.push(...modes.map(mode => () => checkScenes(mode)));
    if (!process.env.ONLY) jobs.push(() => checkResults(false), () => checkResults(true));
  }
  if (part !== 'code') jobs.push(carryOn, manyAway, newCaptain);
  const failed = [];
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { try { console.log(await jobs.shift()()); } catch (error) { failed.push(error); console.error(error.message); } } }));
  if (failed.length) throw failed[0];
  assert.deepEqual(errors, []);
  console.log('Rejoin browser checks passed.');
} finally {
  seats.abort();
  await browser.close();
}
