// Home in a room (owner, 23 December 2026: "We need a way to quit a game for the party early as well. So clicking home
// should take you back to the games options as well without leaving the lobby"). On the TV and the captain's phone it
// stops the game for everybody and opens the game wall, with every player still in the room; between games it goes
// straight there; and only the wall itself leads out. Anybody else is asked before they leave.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [], shots = 'browser-screenshots';
await mkdir(shots, { recursive: true });
const call = async (path, key, body) => {
  const response = await fetch(site + '/api/rooms' + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(key && { 'x-game-key': key }) }, body: body && JSON.stringify(body) });
  const text = await response.text();
  assert.ok(response.ok, path + ': ' + response.status + ' ' + text.slice(0, 160));
  return text && response.status !== 204 ? JSON.parse(text) : undefined;
};
const open = async (code, key, host, viewport) => {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', ...(host ? {} : { isMobile: true, hasTouch: true }) });
  await context.addInitScript(([code, key, host]) => {
    if (!sessionStorage.getItem('home-check')) { sessionStorage.setItem('home-check', '1'); sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host })); }
    sessionStorage.setItem('jambaloop-welcomed', code);
    if (host) localStorage.setItem('jambaloop-screen', 'tv');
  }, [code, key, host]);
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site + '/', { waitUntil: 'domcontentloaded' });
  await page.locator('.game').first().waitFor({ timeout: 20000 });
  return page;
};
const home = page => page.locator('.game-top [data-action="leave"]');
const ask = page => page.locator('dialog[open] .home-choice');
/** The question fits the screen, its buttons are big enough, and the safe answer has the focus. */
const checkAsk = async (page, where, least) => {
  await ask(page).waitFor();
  const seen = await page.evaluate(() => {
    const box = document.querySelector('dialog[open]').getBoundingClientRect(), inner = document.querySelector('dialog[open] .home-choice');
    return { inside: box.left >= 0 && box.top >= 0 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1,
      hidden: [...inner.querySelectorAll('button')].filter(button => { const r = button.getBoundingClientRect(); return !button.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }).map(button => button.textContent),
      heights: [...inner.querySelectorAll('button')].map(button => Math.round(button.getBoundingClientRect().height)),
      text: Math.min(...[...inner.querySelectorAll('h2,p:not(.error),button')].map(part => parseFloat(getComputedStyle(part).fontSize))),
      focus: document.activeElement?.hasAttribute('data-home-stay') };
  });
  assert.ok(seen.inside && !seen.hidden.length, where + ': the whole question is on the screen: ' + JSON.stringify(seen));
  assert.ok(seen.heights.every(height => height >= 44), where + ': every button is a thumb tall: ' + seen.heights);
  assert.ok(seen.text >= least, where + ': readable: ' + seen.text);
  assert.equal(seen.focus, true, where + ': the answer that changes nothing has the focus');
};
const wall = async (page, host) => page.locator(host ? '[data-picker-tv]' : '[data-picker-phone]').waitFor({ timeout: 10000 });

try {
  const { code, host } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 30, format: 'choice' });
  const path = '/' + code, keys = [];
  for (const name of ['Ada', 'Ben', 'Cleo']) keys.push((await call(path + '/join', undefined, { name })).key);
  const state = () => call(path, host);
  const start = async () => { const now = await state(); await call(path + '/advance', host, { game: now.game, phase: now.phase, index: now.index, lobbyVersion: now.lobbyVersion }); };
  const tv = await open(code, host, true, { width: 1280, height: 720 });
  const captain = await open(code, keys[0], false, { width: 390, height: 844 });
  const guest = await open(code, keys[1], false, { width: 320, height: 568 });
  const pages = [tv, captain, guest];
  const together = async what => {
    const now = await state();
    assert.deepEqual([now.phase, Boolean(now.picker), now.players.map(player => player.name).sort().join()], ['lobby', true, 'Ada,Ben,Cleo'], what);
    await wall(tv, true); await wall(captain, false);
  };

  // The TV's bar is tucked away while a game plays; the remote brings it down by going up to it.
  const tvBar = async () => {
    for (let press = 0; press < 12; press++) {
      if (await tv.evaluate(() => Boolean(document.activeElement?.closest('.game-top')))) break;
      await tv.keyboard.press('ArrowUp');
    }
    for (let press = 0; press < 12; press++) {
      if (await tv.evaluate(() => document.activeElement?.dataset.action) === 'leave') break;
      await tv.keyboard.press('ArrowRight');
    }
    assert.equal(await tv.evaluate(() => document.activeElement?.dataset.action), 'leave', 'the remote reaches Home');
    await tv.waitForTimeout(400);
    const box = await home(tv).boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= 720, 'and Home is on the screen: ' + JSON.stringify(box));
  };
  const tvHome = async () => { await tvBar(); await tv.keyboard.press('Enter'); };

  // 1. The game is chosen: Home on the captain's phone opens the wall again, for everybody, without a question.
  await home(captain).tap();
  await wall(captain, false); await together('Home before the game starts opens the wall');
  await call(path + '/configure', host, { mode: 'classic', category: 'mixed', count: 5, seconds: 30, format: 'choice', game: (await state()).game });
  await tv.locator('.is-ready-tv').waitFor();

  // 2. In a game: the captain stops it for the whole party.
  await start();
  await Promise.all(pages.map(page => page.locator('.game[data-phase="question"]').waitFor({ timeout: 15000 })));
  const playing = await state();
  for (const [width, height] of [[390, 844], [320, 568], [320, 480], [667, 331], [568, 320]]) {
    await captain.setViewportSize({ width, height });
    await home(captain).tap();
    await checkAsk(captain, `captain ${width}x${height}`, 15);
    await captain.screenshot({ path: `${shots}/home-captain-${width}x${height}.png` });
    await captain.locator('[data-home-stay]').tap();
    await ask(captain).waitFor({ state: 'detached' }).catch(() => ask(captain).waitFor({ state: 'hidden' }));
  }
  assert.deepEqual([(await state()).game, (await state()).phase], [playing.game, playing.phase], 'Keep playing changes nothing');
  await captain.setViewportSize({ width: 390, height: 844 });

  // Another player is asked too, and is told who can stop it.
  await home(guest).tap();
  await checkAsk(guest, 'guest 320x568', 15);
  assert.match(await ask(guest).innerText(), /Leave this game\?[\s\S]*Only the TV or Ada can stop the game/);
  assert.equal(await guest.locator('[data-action="home-games"]').count(), 0);
  await guest.screenshot({ path: `${shots}/home-guest-320x568.png` });

  // An answer from a phone draws the TV again: the remote stays where it was.
  await tvBar();
  const asked = await call(path, keys[2]);
  await call(path + '/answer', keys[2], { game: asked.game, index: asked.index, questionVersion: asked.questionVersion, option: 0 });
  await tv.waitForTimeout(700);
  assert.equal(await tv.evaluate(() => document.activeElement?.dataset.action), 'leave', 'the remote is still on Home');

  // The TV's own question, with the remote: OK on the safe answer first, then up to "Back to the games".
  await tvHome();
  await checkAsk(tv, 'TV', 16);
  await tv.screenshot({ path: `${shots}/home-tv.png` });
  await tv.keyboard.press('Enter');
  await tv.locator('dialog[open]').waitFor({ state: 'hidden' });

  await home(captain).tap();
  await captain.locator('[data-action="home-games"]').tap();
  await together('the captain stopped the game');
  assert.equal(await captain.locator('dialog[open]').count(), 0, 'the question has gone');
  await guest.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.match(await tv.locator('.ended-early-note').innerText(), /Classic Quiz ended early/);

  // 3. The TV does the same with the remote alone.
  await call(path + '/configure', host, { mode: 'knockout', category: 'mixed', seconds: 30, format: 'choice', game: (await state()).game });
  await tv.locator('.is-ready-tv').waitFor();
  await start();
  await tv.locator('.game[data-phase="question"]').waitFor({ timeout: 15000 });
  await tvHome();
  await ask(tv).waitFor();
  await tv.keyboard.press('ArrowUp');
  assert.equal(await tv.evaluate(() => document.activeElement?.dataset.action), 'home-games', 'the remote reaches Back to the games');
  await tv.keyboard.press('Enter');
  await together('the TV stopped the game');

  // 4. Only the wall leads out of the room, and it asks.
  await home(captain).tap();
  await checkAsk(captain, 'captain at the wall', 15);
  assert.match(await ask(captain).innerText(), /Leave the party\?/);
  await captain.locator('[data-action="leave-now"]').tap();
  await captain.locator('.phone-resume').waitFor({ timeout: 10000 });
  assert.deepEqual(errors, []);
  console.log('PASS: Home takes the whole party back to the games, and nobody leaves the room by accident');
} finally { await browser.close(); }
