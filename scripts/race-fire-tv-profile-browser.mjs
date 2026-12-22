// Quiz Race TV profile for a Fire TV-class screen (22 December 2026).
// A 1280x720 TV with a Fire TV user agent, software WebGL (SwiftShader) and the
// renderer's main thread slowed 4x or 6x through the DevTools protocol. Runs a real
// long-circuit Symbol Dash race with a runaway leader, a middle pack and stragglers who
// never answer, then its action replay, and reports per-frame draw calls, triangles,
// texture memory and frame times for the opening (3D takeover), the race and the replay.
//
// This is desktop Chromium with a software GPU and a throttled CPU, NOT a Fire Stick.
// Treat the frame times as a relative comparison between builds on the same machine.
//
// Starts its own server (RACE_LENGTH_SCALE shortens only the distance; the long circuit's
// geometry, scenery and camera are exactly what a real long race draws).
//   CHROME_BIN=/opt/pw-browsers/chromium node scripts/race-fire-tv-profile-browser.mjs
// Options: SIZES=2,12,30  THROTTLE=4,6  REDUCED=1  BUDGET=1 (assert the draw-call budget)
//          PROFILE_PORT=32031  SCALE=0.3  OUT=path.json
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {writeFile} from 'node:fs/promises';
import {loadavg} from 'node:os';
import {chromium} from 'playwright';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';

const port = process.env.PROFILE_PORT || '32031';
const site = 'http://127.0.0.1:' + port;
const sizes = (process.env.SIZES || '2,12,30').split(',').map(Number);
const throttles = (process.env.THROTTLE || '4,6').split(',').map(Number);
const reduced = Boolean(process.env.REDUCED);
const budget = Boolean(process.env.BUDGET);
const fireTv = 'Mozilla/5.0 (Linux; Android 9; AFTKA) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';

const server = spawn(process.execPath, ['server.js'], {
  cwd: new URL('..', import.meta.url).pathname,
  env: {...process.env, PORT: port, PUBLIC_URL: '', RACE_LENGTH_SCALE: process.env.SCALE || '0.3'},
  stdio: ['ignore', 'pipe', 'inherit'],
});
process.once('exit', () => server.kill());
await once(server.stdout, 'data', {signal: AbortSignal.timeout(15000)});
server.stdout.resume();

const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});

// Runs in the TV page before the app: count draws and time every animation frame.
function instrument() {
  const probe = window.raceProbe = {current: {calls: 0, triangles: 0}, frames: [], phase: 'idle', marks: []};
  const count = original => function (mode, ...args) {
    if (this.canvas?.classList?.contains('race-3d-canvas')) {
      probe.current.calls++;
      // drawElements(mode, count, ...), drawArrays(mode, first, count), *Instanced(..., instances)
      const n = original.name.startsWith('drawArrays') ? args[1] : args[0];
      const instances = original.name.endsWith('Instanced') ? args.at(-1) : 1;
      if (mode === 4) probe.current.triangles += n / 3 * instances;
    }
    return original.call(this, mode, ...args);
  };
  for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype])
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'])
      if (proto[name]) { const original = proto[name]; Object.defineProperty(original, 'name', {value: name}); proto[name] = count(original); }
  const raf = window.requestAnimationFrame.bind(window);
  let last = performance.now();
  const tick = time => {
    const wrap = document.querySelector('.race-track-wrap');
    const canvas = document.querySelector('.race-3d-canvas');
    const ready = wrap?.dataset.race3d === 'ready';
    // The flat track is showing when the SVG scene is visible and no 3D frame has been drawn.
    const svg = wrap?.querySelector('.quiz-race-scene');
    const flatVisible = svg ? getComputedStyle(svg).visibility !== 'hidden' : false;
    const canvasShown = canvas ? Number(getComputedStyle(canvas).opacity) > 0 && ready : false;
    probe.frames.push({t: time, ms: time - last, calls: probe.current.calls, triangles: Math.round(probe.current.triangles),
      phase: probe.phase, ready, flatVisible, canvasShown, drew3d: probe.current.calls > 0});
    if (probe.frames.length > 20000) probe.frames.splice(0, 5000);
    probe.current = {calls: 0, triangles: 0};
    last = time; raf(tick);
  };
  raf(tick);
}

const pick = (list, q) => list.length ? list[Math.min(list.length - 1, Math.floor(q * list.length))] : null;
function summarise(frames) {
  const drawn = frames.filter(f => f.drew3d);
  const ms = frames.map(f => f.ms).sort((a, b) => a - b);
  const calls = drawn.map(f => f.calls).sort((a, b) => a - b);
  const tris = drawn.map(f => f.triangles).sort((a, b) => a - b);
  return {frames: frames.length, frameMsMedian: Math.round(pick(ms, .5)), frameMsP95: Math.round(pick(ms, .95)), frameMsMax: Math.round(ms.at(-1) ?? 0),
    over50: ms.filter(v => v > 50).length, over100: ms.filter(v => v > 100).length,
    callsMedian: pick(calls, .5), callsMax: calls.at(-1) ?? null, trianglesMedian: pick(tris, .5), trianglesMax: tris.at(-1) ?? null};
}

const results = [];
try {
  for (const throttle of throttles) for (const size of sizes) {
    const streams = new AbortController();
    const api = await browser.newContext();
    const created = await api.request.post(site + '/api/rooms', {data: {mode: 'quizrace', category: 'mixed', count: 5, seconds: 0, format: 'choice',
      raceLength: 'long', raceStyle: 'symbols', raceDifficulty: 'hard'}});
    assert.equal(created.status(), 201);
    const {code, host} = await created.json();
    const url = site + '/api/rooms/' + code;
    const players = [];
    for (let n = 0; n < size; n++) players.push(await (await api.request.post(url + '/join', {data: {name: 'Racer ' + (n + 1)}})).json());
    await keepTestSeatsOnline(site, code, players, streams.signal);
    const tvContext = await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1.5, userAgent: fireTv,
      reducedMotion: reduced ? 'reduce' : 'no-preference'});
    await tvContext.addInitScript(session => {
      sessionStorage.setItem('quizmas-session', JSON.stringify(session));
      sessionStorage.setItem('jambaloop-welcomed', session.code);
      sessionStorage.setItem('jambaloop-screen', 'tv');
    }, {code, key: host, host: true});
    await tvContext.addInitScript(instrument);
    const tv = await tvContext.newPage();
    const errors = [];
    tv.on('pageerror', error => errors.push(error.message));
    const cdp = await tvContext.newCDPSession(tv);
    await tv.goto(site, {waitUntil: 'domcontentloaded'});
    await tv.locator('.game[data-mode="quizrace"]').waitFor({timeout: 30000});
    await cdp.send('Emulation.setCPUThrottlingRate', {rate: throttle});
    const lobby = await (await api.request.get(url, {headers: {'x-game-key': host}})).json();
    await tv.evaluate(() => { window.raceProbe.phase = 'opening'; window.raceProbe.frames = []; });
    const start = await api.request.post(url + '/advance', {headers: {'x-game-key': host}, data: {game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion}});
    assert.equal(start.status(), 204);
    // Player 0 runs away, the first third chase at every other tap, the last third never answer.
    const leader = players[0];
    const chasers = players.slice(1, Math.max(2, Math.ceil(size * 2 / 3)));
    let tick = 0, state, raceStartedAt, liveMarked = false, liveEnd = false;
    const deadline = Date.now() + 8 * 60000;
    while (Date.now() < deadline) {
      state = await (await api.request.get(url, {headers: {'x-game-key': host}})).json();
      if (state.phase === 'finished') break;
      if (state.phase === 'race') {
        raceStartedAt ??= Date.now();
        // Opening: from the start press to 6 s of green-flag racing. Then 15 s of measured racing.
        const running = Date.now() - raceStartedAt;
        if (!liveMarked && running > 6000) { liveMarked = true; await tv.evaluate(() => { window.raceProbe.phase = 'race'; }); }
        if (liveMarked && !liveEnd && running > 21000) { liveEnd = true; await tv.evaluate(() => { window.raceProbe.phase = 'race-late'; }); }
        tick++;
        await Promise.all([leader, ...chasers].map(async (player, index) => {
          if (index > 0 && tick % 2) return;
          const q = (await (await api.request.get(url, {headers: {'x-game-key': player.key}})).json()).race?.own?.question;
          if (!q?.symbols) return;
          const option = q.symbols.tiles.indexOf(q.symbols.target);
          await api.request.post(url + '/race-answer', {headers: {'x-game-key': player.key}, data: {game: state.game, questionId: q.id, option}});
        }));
      }
      await new Promise(r => setTimeout(r, 120));
    }
    assert.equal(state.phase, 'finished', 'the race finished');
    await tv.evaluate(() => { window.raceProbe.phase = 'replay-start'; });
    await tv.waitForSelector('.race-replay-panel .race-track-wrap[data-race3d="ready"]', {timeout: 60000}).catch(() => {});
    await tv.waitForTimeout(3000);
    await tv.evaluate(() => { window.raceProbe.phase = 'replay'; });
    await tv.waitForTimeout(15000);
    const stats = await tv.evaluate(() => document.querySelector('.race-3d-canvas')?.raceStats?.() ?? null);
    await tv.evaluate(() => { window.raceProbe.phase = 'done'; });
    const frames = await tv.evaluate(() => window.raceProbe.frames);
    await tv.screenshot({path: `browser-screenshots/race-fire-tv-${size}-x${throttle}${reduced ? '-reduced' : ''}.png`, timeout: 60000}).catch(() => {});
    const opening = frames.filter(f => f.phase === 'opening');
    // Takeover: frames where the flat track was hidden but no 3D picture had been drawn yet.
    const firstReady = opening.findIndex(f => f.ready);
    const firstDrawn = opening.findIndex(f => f.drew3d);
    const blank = opening.filter((f, i) => i >= firstReady && firstReady >= 0 && !f.flatVisible && i < (firstDrawn < 0 ? Infinity : firstDrawn));
    const stalls = frames.filter(f => f.ms > 500).map(f => f.phase + ':' + Math.round(f.ms));
    const row = {size, throttle, reduced, load: loadavg().map(v => +v.toFixed(1)), stalls, opening: {...summarise(opening),
        blankFrames: blank.length, blankMs: Math.round(blank.reduce((sum, f) => sum + f.ms, 0)),
        firstDrawMs: firstDrawn >= 0 ? Math.round(opening[firstDrawn].t - opening[0].t) : null},
      race: summarise(frames.filter(f => f.phase === 'race')), replay: summarise(frames.filter(f => f.phase === 'replay')), stats,
      finishers: state.race?.racers?.filter(r => r.finishedAt !== undefined).length, errors};
    results.push(row);
    console.log(JSON.stringify(row));
    if (budget) {
      // Draw-call budget on the Fire TV profile: the racing and replay views.
      const limit = 170 + 2 * size;
      for (const phase of ['race', 'replay']) assert.ok(row[phase].callsMax <= limit, `${phase} draw calls ${row[phase].callsMax} within ${limit} for ${size} karts`);
      assert.ok(row.opening.blankFrames === 0, 'the flat track stays until the 3D circuit has drawn');
      if (stats) assert.equal(stats.kartsInFrame, size, 'every kart is inside the picture');
      if (stats) assert.ok(stats.scale <= 1.0001, 'a Fire TV-class screen renders at most one buffer pixel per CSS pixel');
    }
    assert.deepEqual(errors, []);
    streams.abort();
    await Promise.all([api.close(), tvContext.close()]);
  }
  if (process.env.OUT) await writeFile(process.env.OUT, JSON.stringify(results, null, 2));
  console.log('PASS Quiz Race Fire TV profile:', results.map(r => `${r.size} karts x${r.throttle}: race ${r.race.callsMedian} calls, ${r.race.frameMsMedian}/${r.race.frameMsP95}/${r.race.frameMsMax} ms`).join('; '));
} finally {
  await browser.close();
  server.kill();
}
