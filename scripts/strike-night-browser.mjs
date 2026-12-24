// Pinfall Party in real rooms: a TV at 1280×720 driven by the D-pad, a 320px portrait phone and a landscape phone,
// a full two-bowler, three-frame match to the final scores, and the flat lane for reduced motion and no WebGL.
// Real room APIs throughout: the phones press Stop on their own clocks, the server rolls every ball.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {fullResults, settled} from './settings-helpers.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.STRIKE_SCREENSHOTS || 'browser-screenshots';
const launch = args => chromium.launch({executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage', ...args]});
const browser = await launch(['--use-angle=swiftshader', '--enable-unsafe-swiftshader']);
await mkdir(output, {recursive: true});
const errors = [];
const failedAssets = [];
const capture = (page, name) => page.screenshot({path: `${output}/strike-${name}.png`});
const trace = (...parts) => { if (process.env.STRIKE_TRACE) console.log(Math.round(performance.now() / 1000) + 's', ...parts); };

async function screen(target, width, height, {mobile = false, reduced = false} = {}) {
  const context = await target.newContext({viewport: {width, height}, isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? 'reduce' : 'no-preference'});
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (response.status() >= 400 && /\.(svg|webp|css|js|woff2|png)$/.test(path)) failedAssets.push(path + ':' + response.status());
  });
  return page;
}

async function enter(page, session) {
  await page.goto(site, {waitUntil: 'domcontentloaded'});
  await page.evaluate(({session}) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify(session));
    sessionStorage.setItem('jambaloop-welcomed', session.code);
    // The host screen is the TV, as a Fire TV is recognised: the D-pad moves between its buttons.
    if (session.host) sessionStorage.setItem('jambaloop-screen', 'tv');
  }, {session});
  await page.goto(site, {waitUntil: 'domcontentloaded'});
}

/** Nothing spills off the screen sideways, and every listed control is a full-size target. */
async function fit(page, selector, {interactive = false, vertical = true} = {}) {
  await page.evaluate(() => document.fonts.ready);
  const result = await page.evaluate(({selector, interactive, vertical}) => {
    const {innerWidth: width, innerHeight: height} = window;
    const root = document.scrollingElement;
    const metrics = [...document.querySelectorAll(selector)].filter(el => el.getClientRects().length).map(el => {
      const {x, y, right, bottom, width: w, height: h} = el.getBoundingClientRect();
      return {x, y, right, bottom, w, h, label: el.getAttribute('aria-label') || el.textContent.trim().slice(0, 40)};
    });
    return {width, height, overflowX: root.scrollWidth > width + 1, overflowY: vertical && root.scrollHeight > height + 1, count: metrics.length,
      bad: metrics.filter(m => m.x < -1 || m.right > width + 1 || (vertical && (m.y < -1 || m.bottom > height + 1)) || (interactive && (m.w < 43.5 || m.h < 43.5)))};
  }, {selector, interactive, vertical});
  if (!(result.count > 0 && !result.overflowX && !result.overflowY && !result.bad.length)) await page.screenshot({path: `${output}/strike-layout-failure.png`});
  assert.ok(result.count > 0 && !result.overflowX && !result.overflowY && !result.bad.length, selector + ' layout ' + JSON.stringify(result));
}

try {
  // A real room: the TV creates it, two phones join with ordinary joins.
  const tv = await screen(browser, 1280, 720);
  await tv.goto(site, {waitUntil: 'domcontentloaded'});
  const create = await tv.request.post(site + '/api/rooms', {data: {mode: 'strike', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', strikeFrames: 3}});
  assert.equal(create.status(), 201);
  const room = await create.json();
  const url = site + '/api/rooms/' + room.code;
  const seats = [];
  for (const name of ['Robin', 'Jules']) {
    const joined = await tv.request.post(url + '/join', {data: {name}});
    assert.equal(joined.status(), 201);
    seats.push({...await joined.json(), name});
  }
  const snapshot = async (key = room.host) => (await tv.request.get(url, {headers: {'x-game-key': key}})).json();
  const portrait = await screen(browser, 320, 568, {mobile: true});
  const landscape = await screen(browser, 844, 390, {mobile: true});
  const phones = [portrait, landscape];
  await enter(tv, {code: room.code, key: room.host, host: true});
  for (const [index, phone] of phones.entries()) await enter(phone, {code: room.code, key: seats[index].key, name: seats[index].name, host: false});
  await tv.locator('.game[data-phase="lobby"]').waitFor();
  // The TV starts the match from the remote.
  const start = tv.locator('[data-action="advance"]:visible').first();
  await start.focus();
  await tv.keyboard.press('Enter');
  await tv.locator('.strike-stage.strike-tv').waitFor();
  const first = await snapshot();
  assert.equal(first.mode, 'strike');
  assert.equal(first.strike.frames, 3);
  assert.equal(first.strike.seed, undefined, 'the match seed stays on the server');
  assert.equal(first.strike.active.throwId, undefined, 'the TV never holds a throw ID');
  // The 3D alley mounts on the TV.
  await tv.locator('[data-strike-alley][data-strike3d="ready"]').waitFor({timeout: 30000}).catch(async error => {
    console.error(errors, await tv.evaluate(async () => ({canvas: document.querySelectorAll('canvas').length, alley: document.querySelector('[data-strike-alley]')?.getAttribute('data-strike3d'),
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, cls: document.body.className, mod: await import('/strike-alley.js').then(() => 'ok', e => String(e))})));
    await capture(tv, 'debug');
    throw error;
  });
  await fit(tv, '.strike-stage.strike-tv, .strike-card, .strike-hud');
  await capture(tv, 'tv-aim');

  let balls = 0;
  let skipped = false;
  const shots = new Set();
  for (let guard = 0; guard < 40; guard++) {
    const state = await snapshot();
    trace('state', state.phase, state.strike?.phase, state.strike?.active?.name, state.strike?.revision);
    if (state.phase === 'finished') break;
    if (state.strike.phase === 'roll') {
      // The TV host skips the replay with the remote: focus moves to Skip replay with the arrow keys.
      const skip = tv.locator('.strike-skip');
      if (!skipped && await skip.isVisible().catch(() => false)) {
        // Once per match the TV skips with the D-pad; other replays run to their natural end.
        let focused = false;
        for (let press = 0; press < 12 && !focused; press++) {
          await tv.keyboard.press('ArrowDown');
          focused = await tv.evaluate(() => document.activeElement?.classList.contains('strike-skip')).catch(() => false);
        }
        trace('skip focused', focused);
        if (focused) {
          await tv.keyboard.press('Enter');
          skipped = true;
        }
      }
      await tv.waitForFunction(revision => Number(document.querySelector('.strike-stage')?.dataset.strikeRevision ?? -1) !== revision
        || !document.querySelector('.strike-stage.strike-tv'), state.strike.revision, {timeout: 45000});
      continue;
    }
    const seat = seats.findIndex(seat => seat.name === state.strike.active.name);
    const phone = phones[seat];
    const label = seat === 0 ? 'portrait' : 'landscape';
    trace('waiting for', label);
    await phone.locator('[data-strike-own]').waitFor({timeout: 10000});
    const own = await snapshot(seats[seat].key);
    assert.ok(own.strike.active.throwId, 'the bowler holds this ball\'s throw ID');
    assert.equal((await snapshot(seats[1 - seat].key)).strike.active.throwId, undefined, 'the other phone does not');
    const style = seat === 1 && state.strike.active.frame === 2 ? 'pick' : seat === 0 && state.strike.active.frame === 3 ? 'steady' : 'standard';
    if (!state.strike.active.lockedStyle) {
      const chip = phone.locator(`[data-strike-style="${style}"]`);
      if (await chip.getAttribute('aria-checked') !== 'true') await chip.tap();
      await phone.waitForFunction(style => document.querySelector(`[data-strike-style="${style}"]`)?.getAttribute('aria-checked') === 'true', style);
    }
    const posted = phone.waitForResponse(res => res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/strike'));
    posted.catch(() => {}); // reported where it is awaited
    const chosen = await phone.locator('[data-strike-step]').getAttribute('data-strike-step');
    if (chosen === 'pick') {
      await phone.locator('[data-action="strike-pick-aim"]').nth(3).tap();
      if (!shots.has('pick')) { await fit(phone, '.strike-stage'); await fit(phone, '.strike-pick button', {interactive: true}); await capture(phone, label + '-pick'); shots.add('pick'); }
      await phone.locator('[data-action="strike-pick-power"][data-power="perfect"]').tap();
    } else {
      const stop = phone.locator('[data-strike-stop]');
      if (!shots.has(label + '-aim')) {
        await fit(phone, '.strike-stage, .strike-phone-lane, .strike-styles');
        await fit(phone, '.strike-stop, .strike-style', {interactive: true});
        await capture(phone, label + '-aim');
        shots.add(label + '-aim');
      }
      await phone.waitForTimeout(250 + (balls % 4) * 160);
      await stop.tap();
      await phone.locator('[data-strike-step="power"]').waitFor();
      if (!shots.has(label + '-power')) { await fit(phone, '.strike-stop', {interactive: true}); await capture(phone, label + '-power'); shots.add(label + '-power'); }
      await phone.waitForTimeout(300 + (balls % 3) * 210);
      await phone.locator('[data-strike-stop]').tap();
    }
    const response = await posted;
    assert.equal(response.status(), 200, await response.text());
    const body = response.request().postDataJSON();
    assert.deepEqual(Object.keys(body).sort(), ['aim', 'game', 'power', 'style', 'throwId'], 'the phone sends only its stops');
    assert.equal(body.style, chosen === 'pick' ? 'pick' : body.style);
    balls++;
    if (process.env.STRIKE_TRACE) console.log('ball', balls, Math.round(performance.now() / 1000) + 's', chosen);
    if (balls === 1) {
      // Watch the first ball properly: the 3D roll, then the call on the TV once it reaches the pins.
      await tv.locator('.strike-stage[data-strike-phase="roll"]').waitFor();
      await tv.waitForTimeout(700);
      await capture(tv, 'tv-rolling');
      // The call shows once the ball reaches the pins; on a slow machine the next ball may already be up, and
      // the TV then names the last ball's pins instead.
      await tv.locator('[data-strike-call]:not([hidden]), [data-strike-last]').first().waitFor({timeout: 30000});
      await capture(tv, 'tv-result');
      await portrait.locator('[data-strike-watching], [data-strike-own]').first().waitFor();
      await capture(phones[seat], label + '-after');
      await capture(phones[1 - seat], (seat ? 'portrait' : 'landscape') + '-watching');
    }
  }
  assert.ok(skipped, 'the TV skipped a replay with the D-pad');
  const final = await snapshot();
  assert.equal(final.phase, 'finished', 'the match reached its final scores');
  assert.ok(balls >= 8 && balls <= 14, 'three frames each: ' + balls + ' balls');
  // The podium first, like every other game; then the scorecards, best first.
  await fullResults(tv);
  await settled(tv);
  const cards = tv.locator('.strike-results .strike-card tbody tr');
  assert.equal(await cards.count(), final.strike.results.length, 'every bowler has a card on the results page');
  for (const [index, row] of [...final.strike.results].sort((a, b) => a.rank - b.rank).entries()) assert.match(await cards.nth(index).innerText(), new RegExp(row.name + '[\\s\\S]*' + row.total));
  await fit(tv, '.strike-results > h1, .strike-card tr, .strike-results .actions button');
  await capture(tv, 'tv-final');
  for (const [index, phone] of phones.entries()) {
    await phone.locator('.results-player-finish').waitFor();
    await settled(phone);
    await fit(phone, '.results-player-finish, .game-panel .button:not([hidden])');
    await capture(phone, (index ? 'landscape' : 'portrait') + '-final');
  }
  assert.ok(await tv.locator('[data-action="quick-replay"], [data-action="choose-game"]').count(), 'the TV can play again');

  // Reduced motion: the flat top-down lane, no WebGL alley, the same stored result.
  const replayRoom = await (await tv.request.post(site + '/api/rooms', {data: {mode: 'strike', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', strikeFrames: 3}})).json();
  const replayUrl = site + '/api/rooms/' + replayRoom.code;
  const solo = await (await tv.request.post(replayUrl + '/join', {data: {name: 'Sky'}})).json();
  const lobby = await (await tv.request.get(replayUrl, {headers: {'x-game-key': replayRoom.host}})).json();
  assert.equal((await tv.request.post(replayUrl + '/advance', {headers: {'x-game-key': replayRoom.host}, data: {game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion}})).status(), 204);
  const flatTv = await screen(browser, 1280, 720, {reduced: true});
  await enter(flatTv, {code: replayRoom.code, key: replayRoom.host, host: true});
  await flatTv.locator('.strike-stage.strike-tv .bowl-canvas').waitFor();
  await flatTv.waitForTimeout(800);
  assert.equal(await flatTv.locator('.strike-alley-canvas').count(), 0, 'reduced motion never mounts the 3D alley');
  const own = await (await tv.request.get(replayUrl, {headers: {'x-game-key': solo.key}})).json();
  const thrown = await tv.request.post(replayUrl + '/strike', {headers: {'x-game-key': solo.key}, data: {game: own.game, throwId: own.strike.active.throwId, aim: 0, power: 0.7, style: 'standard'}});
  assert.equal(thrown.status(), 200);
  const receipt = await thrown.json();
  await flatTv.locator('[data-strike-call]:not([hidden])').waitFor();
  // The lane is a canvas, so it says how many pins it has drawn standing. Give it a moment to settle.
  const lane = flatTv.locator('[data-strike-alley]');
  await flatTv.waitForFunction(count => document.querySelector('[data-strike-alley]').dataset.standing === String(count), 10 - receipt.knocked, {timeout: 5000}).catch(() => {});
  assert.equal(Number(await lane.getAttribute('data-standing')), 10 - receipt.knocked, 'the flat lane rests on the server\'s stored pins');
  await fit(flatTv, '.strike-stage.strike-tv, .strike-board');
  await capture(flatTv, 'tv-reduced-motion');

  // No WebGL at all: the flat lane animates in place of the alley.
  const plain = await launch(['--disable-webgl', '--disable-3d-apis']);
  try {
    const noGl = await screen(plain, 1280, 720);
    await enter(noGl, {code: replayRoom.code, key: replayRoom.host, host: true});
    await noGl.locator('.strike-stage.strike-tv .bowl-canvas').waitFor();
    await noGl.waitForTimeout(1500);
    assert.equal(await noGl.locator('[data-strike3d="ready"]').count(), 0, 'no alley without WebGL');
    assert.ok(await noGl.locator('.bowl-canvas').isVisible());
    await capture(noGl, 'tv-no-webgl');
  } finally {
    await plain.close();
  }
  assert.deepEqual(errors, []);
  assert.deepEqual([...new Set(failedAssets)], []);
  console.log(`PASS: Pinfall Party ${balls}-ball match on a 1280×720 TV (D-pad start and skip) with 320px portrait and landscape phones, Pick and Steady styles, final scores, reduced-motion and no-WebGL flat lanes.`);
} finally {
  await browser.close();
}
