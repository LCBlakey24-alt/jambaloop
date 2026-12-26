// Bowling stage 2 in real rooms: Pin Storm, Last Pin Standing, Final Pin and Classic with Teams, each played to its
// final scores on a 1280×720 TV (D-pad where the remote matters), a 320px portrait phone and an 844×390 landscape
// phone, with extra bowlers driven straight through the room API. Also: the way-to-play picker in the lobby
// settings, Roll now for an away bowler, strike-out marks, and the flat wide lane for reduced motion and no WebGL.
// Run against a server started with STRIKE_WINDOW_MS=40000 (so Roll now shows before the window closes) and,
// for speed, STRIKE_REPLAY_SCALE=0.35.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {fullResults} from './settings-helpers.mjs';
import {aimSpreadFor, stormRack} from '../public/strike-modes.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.STRIKE_SCREENSHOTS || 'browser-screenshots';
const only = process.env.STRIKE_ONLY ? process.env.STRIKE_ONLY.split(',') : null;
const launch = args => chromium.launch({executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage', ...args]});
const browser = await launch(['--use-angle=swiftshader', '--enable-unsafe-swiftshader']);
await mkdir(output, {recursive: true});
const errors = [];
const failedAssets = [];
const capture = (page, name) => page.screenshot({path: `${output}/strike2-${name}.png`});
const trace = (...parts) => { if (process.env.STRIKE_TRACE) console.log(Math.round(performance.now() / 1000) + 's', ...parts); };
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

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
  if (!(result.count > 0 && !result.overflowX && !result.overflowY && !result.bad.length)) await page.screenshot({path: `${output}/strike2-layout-failure.png`});
  assert.ok(result.count > 0 && !result.overflowX && !result.overflowY && !result.bad.length, selector + ' layout ' + JSON.stringify(result));
}

/** Screen transitions settle before a picture is taken. */
const settled = page => page.waitForFunction(() => !document.querySelector('.screen-transition, [data-transition="running"]'), null, {timeout: 5000}).catch(() => {})
  .then(() => page.waitForTimeout(450));

const tv = await screen(browser, 1280, 720);
await tv.goto(site, {waitUntil: 'domcontentloaded'});
const portrait = await screen(browser, 320, 568, {mobile: true});
const landscape = await screen(browser, 844, 390, {mobile: true});

/** A room made by the TV, with two phones (portrait, landscape) and any number of API-only bowlers. */
async function setUp(settings, extra = []) {
  const create = await tv.request.post(site + '/api/rooms', {data: {mode: 'strike', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', strikeFrames: 3, ...settings}});
  assert.equal(create.status(), 201, await create.text());
  const room = await create.json();
  const url = site + '/api/rooms/' + room.code;
  const seats = [];
  for (const name of ['Robin', 'Jules', ...extra]) {
    const joined = await tv.request.post(url + '/join', {data: {name}});
    assert.equal(joined.status(), 201);
    seats.push({...await joined.json(), name});
  }
  const snapshot = async (key = room.host) => (await tv.request.get(url, {headers: {'x-game-key': key}})).json();
  for (const seat of seats) seat.id = (await snapshot(seat.key)).player.id;
  await enter(tv, {code: room.code, key: room.host, host: true});
  await enter(portrait, {code: room.code, key: seats[0].key, name: seats[0].name, host: false});
  await enter(landscape, {code: room.code, key: seats[1].key, name: seats[1].name, host: false});
  await tv.locator('.game[data-phase="lobby"]').waitFor();
  seats[0].page = portrait;
  seats[1].page = landscape;
  return {room, url, seats, snapshot};
}

/** The TV starts the game from the remote. */
async function startFromRemote() {
  const start = tv.locator('[data-action="advance"]:visible').first();
  await start.focus();
  await tv.keyboard.press('Enter');
  await tv.locator('.strike-stage.strike-tv').waitFor();
}

/** A phone throws with its two Stop presses; returns the posted body. */
async function phoneThrow(page, waits = [300, 400]) {
  await page.locator('[data-strike-own][data-strike-step="aim"]').waitFor({timeout: 15000});
  const posted = page.waitForResponse(res => res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/strike'), {timeout: 20000});
  posted.catch(() => {});
  await page.waitForTimeout(waits[0]);
  await page.locator('[data-strike-stop]').tap();
  await page.locator('[data-strike-step="power"]').waitFor();
  await page.waitForTimeout(waits[1]);
  await page.locator('[data-strike-stop]').tap();
  const response = await posted;
  assert.equal(response.status(), 200, await response.text());
  const body = response.request().postDataJSON();
  assert.deepEqual(Object.keys(body).sort(), ['aim', 'game', 'power', 'style', 'throwId'], 'the phone sends only its stops');
  return body;
}

/** A bowler with no phone throws through the API with its own throw ID. */
async function apiThrow(game, seat, {aim = 0, power = 0.7} = {}) {
  const own = await game.snapshot(seat.key);
  const throwId = own.strike.volley?.throwId ?? own.strike.active?.throwId;
  assert.ok(throwId, seat.name + ' holds a throw ID');
  const res = await tv.request.post(game.url + '/strike', {headers: {'x-game-key': seat.key}, data: {game: own.game, throwId, aim, power, style: 'standard'}});
  assert.equal(res.status(), 200, await res.text());
}

/** Wait for the TV to move on from this revision (the replay ends, or the next ball is up). */
const nextRevision = (revision, timeout = 60000) => tv.waitForFunction(revision => Number(document.querySelector('.strike-stage')?.dataset.strikeRevision ?? -1) !== revision
  || !document.querySelector('.strike-stage.strike-tv'), revision, {timeout});

/** Press the D-pad until a control matching the selector has focus, then press Enter. */
async function remotePress(selector) {
  for (let press = 0; press < 16; press++) {
    if (await tv.evaluate(selector => document.activeElement?.matches(selector), selector).catch(() => false)) {
      await tv.keyboard.press('Enter');
      return true;
    }
    await tv.keyboard.press(press < 8 ? 'ArrowDown' : 'ArrowRight');
  }
  return false;
}

async function finale(game, label) {
  const final = await game.snapshot();
  assert.equal(final.phase, 'finished', label + ' reached its final scores');
  // The places are counted down first, then the shared results page.
  await fullResults(tv);
  const words = await tv.locator('.strike-results').innerText();
  for (const row of final.strike.results) assert.ok(words.includes(row.name), row.name + ' is on the results page');
  await settled(tv);
  await fit(tv, '.strike-results > h1, .strike-results > .ranking > li, .strike-card tr, .strike-results .actions button');
  await capture(tv, label + '-tv-final');
  for (const [index, page] of [portrait, landscape].entries()) {
    await page.locator('.results-player-finish').waitFor();
    await settled(page);
    await fit(page, '.results-player-finish, .game-panel .button:not([hidden])');
    await capture(page, label + (index ? '-landscape' : '-portrait') + '-final');
  }
  return final;
}

/** The volley modes: every bowler locks in, then one shared roll. */
async function playVolleys(game, label, {apiAim = () => ({}), rollNowOn = 0, maxVolleys = 30} = {}) {
  const {seats} = game;
  let volleys = 0;
  let rolledNow = false;
  let sitOut = false;
  const shots = new Set();
  for (let guard = 0; guard < 200; guard++) {
    const state = await game.snapshot();
    if (state.phase === 'finished') break;
    const strike = state.strike;
    trace(label, strike.phase, strike.volley?.n, strike.revision);
    if (strike.phase === 'roll') {
      if (!shots.has('rolling')) {
        await tv.waitForTimeout(600);
        await capture(tv, label + '-tv-rolling');
        await tv.locator('[data-strike-call]:not([hidden])').waitFor({timeout: 12000}).catch(() => {});
        await capture(tv, label + '-tv-call');
        await capture(portrait, label + '-portrait-after');
        shots.add('rolling');
      }
      await nextRevision(strike.revision);
      continue;
    }
    // A replay still belongs to the previous volley. Only count new throws.
    assert.ok(++volleys <= maxVolleys, label + ' exceeded ' + maxVolleys + ' volleys without a result');
    const v = strike.volley;
    assert.ok(v && v.deadline > v.opensAt, 'a lock-in window is open');
    assert.equal(strike.volley.throwId, undefined, 'the TV holds no throw ID');
    for (const row of v.bowlers) assert.equal(Object.hasOwn(row, 'aim') || Object.hasOwn(row, 'power'), false, 'no aims on the TV before the roll');
    const skipApi = rollNowOn === volleys;
    const phones = [...seats.slice(0, 2).entries()].filter(([, seat]) => v.bowlers.some(row => row.id === seat.id));
    if (volleys === 1) {
      await Promise.all(phones.map(async ([index, seat]) => {
        await seat.page.locator('[data-strike-own][data-strike-step="aim"]').waitFor({timeout: 15000});
        await fit(seat.page, '.strike-stage, .strike-phone-lane');
        await fit(seat.page, '.strike-stop, .strike-style', {interactive: true});
        await capture(seat.page, label + (index ? '-landscape' : '-portrait') + '-aim');
      }));
      // Cold WebGL startup and three screenshots can consume most of a normal 15 s window.
      // Exercise the server's empty-window recovery before anyone locks in, so the first
      // two real phone throws get a full window. Never retry an expired submission.
      if (v.deadline - v.opensAt <= 20000) {
        const {volley: before, revision} = (await game.snapshot()).strike;
        assert.ok(before && before.bowlers.every(row => !row.locked), 'no throws before the first lock-in');
        await tv.waitForFunction(revision => Number(document.querySelector('.strike-stage')?.dataset.strikeRevision) > revision,
          revision, {timeout: 30000});
        const reopened = (await game.snapshot()).strike.volley;
        assert.equal(reopened?.n, v.n, 'an empty window does not spend a throw');
        assert.ok(reopened.reopened > before.reopened && reopened.deadline > before.deadline, 'the same throw gets a fresh window');
      }
    }
    // The phones throw one after the other; the TV shows who has locked in.
    for (const [index, seat] of phones) {
      await phoneThrow(seat.page, [250 + (volleys * 170 + index * 90) % 500, 300 + (volleys * 130 + index * 70) % 450]);
      if (index === 0 && !shots.has('lockins')) {
        await tv.locator('.strike-lockins li.locked').first().waitFor();
        await fit(tv, '.strike-stage.strike-tv, .strike-board, .strike-lockins');
        await settled(tv);
        await capture(tv, label + '-tv-window');
        await portrait.locator('[data-strike-watching]').waitFor();
        await capture(portrait, label + '-portrait-locked');
        shots.add('lockins');
      }
    }
    if (skipApi && v.deadline - v.opensAt <= 20000) {
      // A short window (the 15 s default) closes before a silent bowler counts as away: they sit this throw out.
      await tv.waitForFunction(() => document.querySelector('.strike-stage')?.dataset.strikePhase === 'roll', null, {timeout: 30000});
      const rolled = await game.snapshot();
      for (const seat of seats.slice(2)) assert.equal(rolled.strike.last.credits?.[seat.id], undefined, seat.name + ' sat the throw out');
      sitOut = true;
    } else if (skipApi) {
      // The other bowlers stop answering; once they are away, the TV can roll on without them using the remote.
      await tv.locator('[data-action="strike-rollnow"]').waitFor({timeout: 40000});
      await fit(tv, '.strike-stage.strike-tv, .strike-lockins, [data-action="strike-rollnow"]');
      await capture(tv, label + '-tv-rollnow');
      assert.ok(await remotePress('[data-action="strike-rollnow"]'), 'Roll now reached with the D-pad');
      rolledNow = true;
    } else {
      for (const seat of seats.slice(2)) if (v.bowlers.some(row => row.id === seat.id)) await apiThrow(game, seat, apiAim(seat, volleys, strike));
    }
    await tv.waitForFunction(n => document.querySelector('.strike-stage')?.dataset.strikePhase === 'roll' || !document.querySelector('.strike-stage.strike-tv'), v.n, {timeout: 15000});
  }
  if (rollNowOn) assert.ok(rolledNow || sitOut, 'Roll now was used, or the silent bowler sat out when the window closed');
  if (rollNowOn) console.log(rolledNow ? 'Roll now pressed with the D-pad' : 'Silent bowler sat out when the window closed (start the server with STRIKE_WINDOW_MS=40000 to test Roll now)');
  return volleys;
}

/** Turn-taking modes (Classic with Teams, Final Pin): the active bowler's phone, or the API for the others. */
async function playTurns(game, label, {apiAim = () => ({}), maxBalls = 80, onState} = {}) {
  const {seats} = game;
  let balls = 0;
  const shots = new Set();
  let skipped = false;
  for (let guard = 0; guard < 400 && balls <= maxBalls; guard++) {
    const state = await game.snapshot();
    if (state.phase === 'finished') break;
    const strike = state.strike;
    await onState?.(state, shots);
    if (strike.phase === 'roll') {
      if (!shots.has('rolling')) {
        await tv.waitForTimeout(600);
        await capture(tv, label + '-tv-rolling');
        shots.add('rolling');
      }
      if (!skipped && await tv.locator('.strike-skip').isVisible().catch(() => false) && balls > 2) skipped = await remotePress('.strike-skip');
      await nextRevision(strike.revision);
      continue;
    }
    const seat = seats.find(seat => seat.id === strike.active.id);
    assert.ok(seat, 'the active bowler is in the room');
    balls++;
    if (seat.page) {
      const index = seats.indexOf(seat);
      if (!shots.has('aim-' + index)) {
        await seat.page.locator('[data-strike-own][data-strike-step="aim"]').waitFor({timeout: 15000});
        await fit(seat.page, '.strike-stage');
        await fit(seat.page, '.strike-stop, .strike-style', {interactive: true});
        await capture(seat.page, label + (index ? '-landscape' : '-portrait') + '-aim');
        await capture(seats[1 - index].page, label + (index ? '-portrait' : '-landscape') + '-waiting');
        shots.add('aim-' + index);
      }
      await phoneThrow(seat.page, [250 + (balls * 170) % 500, 300 + (balls * 130) % 450]);
    } else {
      await apiThrow(game, seat, apiAim(seat, balls, state));
    }
    await tv.waitForFunction(revision => Number(document.querySelector('.strike-stage')?.dataset.strikeRevision ?? -1) !== revision, strike.revision, {timeout: 15000});
  }
  return {balls, skipped};
}

const run = name => !only || only.includes(name);
try {
  // ---- Pin Storm: chosen in the lobby settings, three bowlers, one of them goes away for the last throw. ----
  if (run('storm')) {
    const game = await setUp({}, ['Max']);
    // The way-to-play picker on the TV's settings at 1280×720.
    await tv.locator('[data-action="configure"]:visible').first().click();
    const settings = tv.locator('#configure-form');
    await settings.locator('select[name="strikeMode"]').selectOption('storm');
    assert.equal(await settings.locator('select[name="strikeFrames"]').isVisible(), false, 'frames are a Classic setting');
    assert.equal(await settings.locator('select[name="strikeTarget"]').isVisible(), false, 'Pin Storm is three throws, no target');
    assert.match(await settings.locator('[data-strike-help]').innerText(), /pins/i);
    await settings.locator('#strike-setup').scrollIntoViewIfNeeded();
    await settled(tv);
    await capture(tv, 'storm-tv-settings');
    await settings.locator('select[name="strikeMode"]').selectOption('lastpin');
    assert.equal(await settings.locator('select[name="strikeTarget"]').isVisible(), true, 'Last Pin Standing asks for a target');
    await settings.locator('select[name="strikeMode"]').selectOption('storm');
    await settings.locator('button[type="submit"]').click();
    await tv.waitForFunction(() => !document.querySelector('#configure-form:not([hidden])') || true);
    await pause(500);
    assert.equal((await game.snapshot()).strikeMode, 'storm');
    await tv.locator('.game[data-phase="lobby"]').waitFor();
    await startFromRemote();
    const first = await game.snapshot();
    assert.equal(first.strike.mode, 'storm');
    assert.equal(first.strike.seed, undefined, 'the seed stays on the server');
    assert.ok(first.strike.lane.halfWidth > 0.6, 'the wide lane');
    await tv.locator('[data-strike-alley][data-strike3d="ready"]').waitFor({timeout: 30000});
    assert.ok(stormRack(first.strike.lane).length >= 90, 'about a hundred pins');
    await settled(tv);
    await capture(tv, 'storm-tv-start');
    assert.equal(await tv.locator('.strike-board-list li').count(), 3, 'the TV board lists every bowler');
    assert.match(await tv.locator('.strike-mode-line').innerText(), /hundred pins/, 'the TV gives the rule in one line');
    const volleys = await playVolleys(game, 'storm', {apiAim: (seat, n) => ({aim: [-0.3, 0.2, 0][n % 3], power: 0.72}), rollNowOn: 3});
    assert.equal(volleys, 3, 'three throws');
    const final = await finale(game, 'storm');
    assert.ok(final.strike.results.every(row => Number.isFinite(row.total)), 'every bowler has a pin total');
  }

  // ---- Last Pin Standing: first to the pin, one round to win. ----
  if (run('lastpin')) {
    const game = await setUp({strikeMode: 'lastpin', strikeTarget: 1}, ['Max']);
    await startFromRemote();
    await tv.locator('[data-strike-alley][data-strike3d="ready"]').waitFor({timeout: 30000});
    const state = await game.snapshot();
    assert.equal(state.strike.mode, 'lastpin');
    assert.equal(state.strike.volley.pins.length, 1, 'one pin');
    // The third bowler aims at the visible pin. Straight ahead misses from
    // the outer spots, and both the pin and the bowler move between throws.
    await playVolleys(game, 'lastpin', {
      maxVolleys: 8,
      apiAim(seat, _n, strike) {
        const {pins, bowlers, zoneCentre} = strike.volley;
        const {spot} = bowlers.find(row => row.id === seat.id);
        return {aim: (pins[0].x - spot) / aimSpreadFor(strike.lane), power: zoneCentre};
      },
    });
    const final = await finale(game, 'lastpin');
    assert.ok(final.strike.results[0].total >= 1, 'the winner won a round');
  }

  // ---- Final Pin: pins never reset, random order, strike-out marks for a bowler who keeps missing. ----
  if (run('finalpin')) {
    const game = await setUp({strikeMode: 'finalpin', strikeTarget: 1}, ['Max']);
    await startFromRemote();
    await tv.locator('[data-strike-alley][data-strike3d="ready"]').waitFor({timeout: 30000});
    let sawMarks = false;
    const max = game.seats[2];
    const {balls, skipped} = await playTurns(game, 'finalpin', {
      // Max throws into the gutter every time: three marks and he is out of the rack.
      apiAim: seat => seat === max ? {aim: 1, power: 1} : {},
      onState: async (state, shots) => {
        const maxRow = state.strike.rack?.order.flatMap(row => row.members).find(member => member.id === max.id);
        if (maxRow?.marks > 0 && state.strike.phase === 'aim' && !shots.has('marks')) {
          await tv.locator('.strike-marks i.on').first().waitFor({timeout: 10000});
          await fit(tv, '.strike-stage.strike-tv, .strike-board');
          await settled(tv);
          await capture(tv, 'finalpin-tv-marks');
          shots.add('marks');
          sawMarks = true;
        }
      },
    });
    assert.ok(sawMarks, 'strike-out marks showed on the TV');
    trace('final pin balls', balls, 'skipped', skipped);
    const final = await finale(game, 'finalpin');
    assert.equal(final.strike.results[0].total >= 0, true);
  }

  // ---- Final Pin with seven bowlers: heats and a final, shown as a bracket; bowlers in a later heat watch. ----
  if (run('heats')) {
    const game = await setUp({strikeMode: 'finalpin'}, ['Max', 'Kit', 'Ru', 'Jo', 'Bea']);
    await startFromRemote();
    const state = await game.snapshot();
    assert.equal(state.strike.format, 'heats');
    assert.deepEqual(state.strike.heats.map(heat => heat.length), [4, 3], 'heats of four and three');
    await tv.locator('.strike-bracket li').nth(2).waitFor();
    assert.match(await tv.locator('.strike-bracket').innerText(), /Heat 1[\s\S]*playing now[\s\S]*Heat 2[\s\S]*Final/);
    await tv.locator('[data-strike-alley][data-strike3d="ready"]').waitFor({timeout: 30000});
    await fit(tv, '.strike-stage.strike-tv, .strike-board, .strike-bracket li');
    await settled(tv);
    await capture(tv, 'heats-tv-bracket');
    for (const [index, seat] of game.seats.slice(0, 2).entries()) {
      const playing = state.strike.heats[0].includes(seat.id);
      if (playing && state.strike.active.id === seat.id) await seat.page.locator('[data-strike-own]').waitFor();
      else await seat.page.locator('[data-strike-watching]').waitFor();
      if (!playing) assert.match(await seat.page.locator('.strike-phone-head').innerText(), /Not in this rack/);
      await fit(seat.page, '.strike-stage');
      await capture(seat.page, 'heats-' + (index ? 'landscape' : 'portrait'));
    }
  }

  // ---- Classic with two teams (Baker format: team-mates take turns at frames). ----
  if (run('teams')) {
    const game = await setUp({strikeTeams: 2, strikeFrames: 3}, ['Max', 'Kit']);
    await startFromRemote();
    await tv.locator('[data-strike-alley][data-strike3d="ready"]').waitFor({timeout: 30000});
    const state = await game.snapshot();
    assert.equal(state.strike.teams.length, 2);
    assert.equal(state.strike.cards.length, 2, 'one scorecard per team');
    await settled(tv);
    await fit(tv, '.strike-stage.strike-tv, .strike-card');
    await capture(tv, 'teams-tv-aim');
    const {balls} = await playTurns(game, 'teams');
    assert.ok(balls >= 6, 'six team frames: ' + balls);
    await finale(game, 'teams');
  }

  // ---- Reduced motion and no WebGL: keep the real settled rack visible, at both common TV sizes. ----
  if (run('flat')) {
    async function checkFlatResult(flatTv, label, {reduced = false} = {}) {
      const create = await tv.request.post(site + '/api/rooms', {data: {mode: 'strike', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', strikeMode: 'storm'}});
      assert.equal(create.status(), 201, await create.text());
      const room = await create.json();
      const url = site + '/api/rooms/' + room.code;
      const seats = [];
      for (const name of ['Sky', 'Lou']) {
        const join = await tv.request.post(url + '/join', {data: {name}});
        assert.equal(join.status(), 201, await join.text());
        seats.push(await join.json());
      }
      const lobby = await (await tv.request.get(url, {headers: {'x-game-key': room.host}})).json();
      assert.equal((await tv.request.post(url + '/advance', {headers: {'x-game-key': room.host}, data: {game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion}})).status(), 204);
      await enter(flatTv, {code: room.code, key: room.host, host: true});
      await flatTv.locator('.strike-stage.strike-tv .bowl-canvas').waitFor();
      assert.equal(await flatTv.locator('[data-strike3d="ready"]').count(), 0, label + ': no 3D renderer');
      if (reduced) assert.equal(await flatTv.locator('.strike-alley-canvas').count(), 0, 'reduced motion never mounts the 3D alley');
      for (const seat of seats) {
        const own = await (await tv.request.get(url, {headers: {'x-game-key': seat.key}})).json();
        assert.equal((await tv.request.post(url + '/strike', {headers: {'x-game-key': seat.key}, data: {game: own.game, throwId: own.strike.volley.throwId, aim: 0.1, power: 0.75, style: 'standard'}})).status(), 200);
      }
      await flatTv.locator('[data-strike-call]:not([hidden])').waitFor({timeout: 20000});
      await flatTv.waitForFunction(() => document.querySelector('[data-strike-alley]')?.dataset.stage === 'rest', null, {timeout: 5000});
      const after = await (await tv.request.get(url, {headers: {'x-game-key': room.host}})).json();
      const stored = after.strike.last.after;
      const standing = stored.filter(pin => !pin.down).length;
      assert.ok(standing > 0, label + ': the result must have upright pins to inspect');
      await flatTv.waitForFunction(count => document.querySelector('[data-strike-alley]')?.dataset.standing === String(count), standing, {timeout: 5000});
      assert.equal(Number(await flatTv.locator('[data-strike-alley]').getAttribute('data-standing')), standing, label + ': still shows the server\'s stored pins');
      assert.equal(await flatTv.locator('[data-strike3d="ready"]').count(), 0, label + ': fallback persisted');
      // Use the actual renderer projection and canvas pixel/CSS scaling, not an assumed fixed
      // position. Keep the whole original pin deck plus any remaining upright pins above the call.
      const geometry = await flatTv.evaluate(async ({lane, before, after}) => {
        const {laneView} = await import('/bowl-lane.js');
        const canvas = document.querySelector('[data-strike-alley] > .bowl-canvas');
        const rect = canvas.getBoundingClientRect();
        const view = laneView(lane, canvas.width, canvas.height, lane.halfWidth > 1 && canvas.width > canvas.height ? 0.24 : 0);
        const deckBottom = Math.max(...[...before, ...after.filter(pin => !pin.down)].map(pin => {
          const point = view.at(pin.x, pin.y);
          return rect.top + (point.y + view.pinHeight * point.s * 0.045) * rect.height / canvas.height;
        }));
        const call = document.querySelector('[data-strike-call]');
        const callBox = call.getBoundingClientRect();
        const canvasBottom = rect.bottom;
        return {deckBottom, callTop: callBox.top, callBottom: callBox.bottom, canvasBottom, width: innerWidth, height: innerHeight};
      }, {lane: after.strike.last.lane ?? after.strike.lane, before: after.strike.last.before, after: stored});
      await capture(flatTv, label);
      assert.ok(geometry.callTop >= geometry.deckBottom + 4 && geometry.callBottom <= geometry.canvasBottom + 1,
        label + ': result call must stay below the rack and inside the lane ' + JSON.stringify(geometry));
      await fit(flatTv, '.strike-stage.strike-tv, .strike-board, [data-strike-call]');
    }
    const plain = await launch(['--disable-webgl', '--disable-3d-apis']);
    try {
      for (const [width, height] of [[1280, 720], [1920, 1080]]) {
        const flatTv = await screen(browser, width, height, {reduced: true});
        try { await checkFlatResult(flatTv, 'storm-tv-reduced-motion-' + width, {reduced: true}); }
        finally { await flatTv.context().close(); }
        const noGl = await screen(plain, width, height);
        try { await checkFlatResult(noGl, 'storm-tv-no-webgl-' + width); }
        finally { await noGl.context().close(); }
      }
    } finally {
      await plain.close();
    }
  }
  assert.deepEqual(errors, []);
  assert.deepEqual([...new Set(failedAssets)], []);
  console.log('PASS: bowling stage 2 — Pin Storm (picked in settings; Roll now with the D-pad, or a silent bowler sitting out), Last Pin Standing, Final Pin (strike-out marks, heats bracket) and Classic Teams to final scores on a 1280×720 TV with 320px portrait and 844×390 landscape phones; reduced-motion and no-WebGL flat wide lanes.');
} finally {
  await browser.close();
}
