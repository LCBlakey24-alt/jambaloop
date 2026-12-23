// Hot Potato with "Find the symbol", through the real form, TV and phones: passing, the freeze after a wrong tap, who
// may tap, what each screen is told, a reload, a pause, and the TV music that speeds up as the time runs out.
// The clock offset exists only in this child process, so five minutes pass in a moment under the app's normal rules.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { soundOn } from './sound-on.mjs';
import { chromium } from 'playwright';
import { tileName } from '../public/race-symbols.js';
import { tensionRate } from '../public/sfx.js';

const clock = `const now = Date.now.bind(Date); let offset = 0;
Date.now = () => now() + offset;
process.on('message', ms => { offset += ms; process.send('advanced'); });`;
const child = spawn(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(clock), 'server.js'], {
  env: { ...process.env, PORT: '0', PUBLIC_URL: '' }, stdio: ['ignore', 'pipe', 'inherit', 'ipc'],
});
const shots = 'browser-screenshots';
let browser;
try {
  const [message] = await once(child.stdout, 'data');
  const base = String(message).match(/http:\/\/localhost:\d+/)[0];
  const call = (path, key, data) => fetch(base + '/api/rooms' + path, {
    method: data === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) }, body: JSON.stringify(data),
  });
  const api = async (path, key, data) => {
    const response = await call(path, key, data);
    assert.ok(response.ok, path + ': ' + response.status + ' ' + (response.ok ? '' : await response.clone().text()));
    return response.status === 204 ? undefined : response.json();
  };
  const later = async ms => { const heard = once(child, 'message'); child.send(ms); await heard; };
  await mkdir(shots, { recursive: true });
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
  const faults = [];
  async function open(room, key, host, width, height) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', isMobile: !host, hasTouch: !host });
    await page.addInitScript(session => {
      sessionStorage.setItem('quizmas-session', JSON.stringify(session));
      const native = window.Audio;
      window.roomAudio = [];
      window.Audio = function (...args) { const sound = new native(...args); window.roomAudio.push(sound); return sound; };
      window.Audio.prototype = native.prototype;
      window.heartbeats = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) { if (this.type === 'sine') window.heartbeats += 0.5; return start.apply(this, args); };
    }, { code: room.code, key, host });
    page.on('pageerror', error => faults.push(error.message));
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    return page;
  }
  async function table(settings, names = ['Alex', 'Bea', 'Cal']) {
    const room = await api('', undefined, { mode: 'potato', category: 'mixed', count: 5, seconds: 0, ...settings });
    room.keys = [];
    for (const name of names) room.keys.push((await api('/' + room.code + '/join', undefined, { name })).key);
    room.state = key => api('/' + room.code, key);
    room.holder = async () => {
      const everyone = await Promise.all(room.keys.map(room.state));
      const at = everyone.findIndex(state => state.party.holding);
      return { at, key: room.keys[at], state: everyone[at], everyone };
    };
    room.body = (state, option) => ({ game: state.game, index: state.index, action: 'answer', step: state.party.step, option });
    room.pass = async () => {
      const { key, state } = await room.holder();
      const { tiles, target } = state.party.symbols;
      await api('/' + room.code + '/party', key, room.body(state, tiles.indexOf(target)));
    };
    room.start = async () => { await Promise.all(room.keys.map(room.state)); const state = await room.state(room.host); await api('/' + room.code + '/advance', room.host, { game: state.game, index: state.index, phase: state.phase, lobbyVersion: state.lobbyVersion }); };
    return room;
  }
  /** The music playing now on a TV (not a host's voice): its file, speed and whether the browser would correct its pitch. */
  const music = tv => tv.evaluate(() => { const track = window.roomAudio.findLast(sound => !sound.paused && sound.src.includes('/audio/music/')); return track && { file: new URL(track.src).pathname.split('/').at(-1), rate: track.playbackRate, corrected: track.preservesPitch }; });
  const pause = ms => new Promise(done => setTimeout(done, ms));

  // ---- The host picks it in the form ----
  const room = await table({ potatoRounds: 3, potatoSeconds: 300 });
  const tv = await open(room, room.host, true, 1280, 720);
  const phones = [];
  for (const key of room.keys) phones.push(await open(room, key, false, 390, 844));
  await tv.locator('[data-action="configure"]').first().click();
  const form = tv.locator('#configure-form');
  // A short list is a row of big buttons over the form's own select (the settings page, 22 December 2026).
  const howToPass = form.getByRole('group', { name: 'How to pass' });
  assert.equal(await form.locator('select[name="potatoStyle"]').inputValue(), 'questions', 'questions unless the host changes it');
  await howToPass.getByRole('button', { name: 'Find the symbol' }).click();
  assert.equal(await form.locator('select[name="potatoStyle"]').inputValue(), 'symbols');
  assert.equal(await form.locator('[name="questionDifficulty"]').isVisible(), false, 'there are no questions to grade');
  const applied = tv.waitForResponse(response => response.url().endsWith('/configure') && response.request().method() === 'POST');
  await form.locator('[type="submit"]').click();
  assert.ok((await applied).ok());
  await tv.getByText(/Find the symbol to pass it/).first().waitFor();
  assert.equal((await room.state(room.keys[0])).potatoStyle, 'symbols');
  await tv.screenshot({ path: `${shots}/potato-symbols-lobby-tv-1280x720.png` });

  // ---- Sound on, before the first potato ----
  await soundOn(tv);
  await tv.waitForFunction(() => window.roomAudio.some(track => !track.paused));

  // ---- One phone has the grid; nobody else is told about it ----
  await room.start();
  await tv.locator('.potato-ring').waitFor();
  const calm = await music(tv);
  assert.equal(calm.file, 'game-potato.mp3');
  assert.ok(calm.rate < 1.01, 'normal at the start: ' + calm.rate);
  let turn = await room.holder();
  let phone = phones[turn.at];
  await phone.locator('.potato-tile').first().waitFor();
  assert.equal(await phone.locator('.potato-tile').count(), 6);
  assert.deepEqual(await phone.locator('.potato-tile').evaluateAll(tiles => tiles.map(tile => tile.getAttribute('aria-label'))), turn.state.party.symbols.tiles.map(tileName));
  await phone.getByRole('heading', { name: 'Find the ' + tileName(turn.state.party.symbols.target), exact: true }).waitFor();
  assert.deepEqual(Object.keys(turn.state.party.symbols).sort(), ['target', 'tiles'], 'no phone is told which square is right');
  for (const state of [await room.state(room.host), ...turn.everyone.filter((_, i) => i !== turn.at)]) {
    assert.doesNotMatch(JSON.stringify(state.party), /"(symbols|tiles|target|correct|question|frozenUntil|frozenFor)"/, 'other screens are told nothing about the grid');
  }
  for (const page of [tv, ...phones.filter((_, i) => i !== turn.at)]) assert.equal(await page.locator('.potato-tile').count(), 0);

  // ---- Somebody without the potato cannot pass it, right square or not ----
  const other = room.keys[(turn.at + 1) % 3];
  const right = turn.state.party.symbols.tiles.indexOf(turn.state.party.symbols.target);
  const refused = await call('/' + room.code + '/party', other, room.body(turn.state, right));
  assert.ok(refused.status >= 400 && refused.status < 500, 'a tap from another phone is refused');
  assert.equal((await room.holder()).at, turn.at);

  // ---- A wrong tap: covered, frozen on the server too, then a new grid for the same holder ----
  await phone.locator('.potato-tile').nth((right + 1) % 6).tap();
  // Read in one go: the whole freeze lasts a second and a half. The next grid cannot be tapped or searched meanwhile.
  await phone.waitForFunction(() => document.querySelector('.potato-find-frozen') && !document.querySelector('.potato-tile:not([disabled])')
    && getComputedStyle(document.querySelector('.potato-find-grid')).visibility === 'hidden', null, { polling: 30, timeout: 4000 });
  await phone.screenshot({ path: `${shots}/potato-symbols-frozen-390x844.png` });
  const missed = await room.holder();
  assert.equal(missed.at, turn.at, 'the holder keeps the potato');
  assert.notEqual(missed.state.party.symbols.target, turn.state.party.symbols.target);
  const early = missed.state.party.symbols;
  if (missed.state.party.frozenFor > 300) assert.equal((await call('/' + room.code + '/party', missed.key, room.body(missed.state, early.tiles.indexOf(early.target)))).status, 409, 'the server refuses a tap during the freeze');
  await phone.locator('.potato-tile:not([disabled])').first().waitFor({ timeout: 4000 });
  assert.equal(await phone.locator('.potato-find-frozen').count(), 0);

  // ---- A reload brings the same grid back; the keyboard can pass it ----
  await phone.reload({ waitUntil: 'domcontentloaded' });
  await phone.locator('.potato-tile').first().waitFor();
  assert.deepEqual((await room.holder()).state.party.symbols, early, 'the same grid after a reload');
  const match = phone.getByRole('button', { name: tileName(early.target), exact: true });
  await match.focus();
  await phone.keyboard.press('Enter');
  await phone.getByText('Got it! You passed the potato.').waitFor();
  assert.notEqual((await room.holder()).at, turn.at);

  // ---- 6, 9 then 12 squares, each a fair target on the smallest phone ----
  // The grid grows after a few passes and the next holder is drawn at random, so each size is measured on the phone that has it.
  const seen = new Set();
  for (let last; seen.size < 3;) {
    const now = await room.holder();
    const { target, tiles } = now.state.party.symbols;
    assert.notEqual(target, last, 'never the same symbol twice running');
    last = target;
    if (!seen.has(tiles.length)) {
      const holding = phones[now.at];
      for (const [width, height] of [[320, 480], [320, 568], [568, 320], [390, 844]]) {
        await holding.setViewportSize({ width, height });
        await holding.waitForFunction(size => document.querySelectorAll('.potato-tile').length === size, tiles.length);
        const fit = await holding.evaluate(() => {
          const boxes = [...document.querySelectorAll('.potato-tile')].map(tile => tile.getBoundingClientRect());
          return { width: Math.min(...boxes.map(box => box.width)), height: Math.min(...boxes.map(box => box.height)), bottom: Math.max(...boxes.map(box => box.bottom)), top: document.querySelector('.potato-find-target').getBoundingClientRect().top, across: document.documentElement.scrollWidth, screen: innerHeight };
        });
        const where = `${tiles.length} squares at ${width}x${height}: ${JSON.stringify(fit)}`;
        assert.ok(fit.width >= 44 && fit.height >= 44, 'a square is too small to tap, ' + where);
        assert.ok(fit.top >= 0 && fit.bottom <= fit.screen && fit.across <= width, 'the symbol and every square show without scrolling, ' + where);
        if (height !== 568) await holding.screenshot({ path: `${shots}/potato-symbols-${tiles.length}-${width}x${height}.png` });
      }
      seen.add(tiles.length);
    }
    await room.pass();
  }
  assert.deepEqual([...seen], [6, 9, 12]);

  // ---- The music climbs with the clock ----
  // Compared with the server's own clock at that moment, so a slow machine changes neither side of it.
  const climbs = async why => {
    let track, wanted;
    for (let tries = 0; tries < 40; tries++) {
      const { ends, opened, now } = await room.state(room.host);
      track = await music(tv); wanted = tensionRate(1 - (ends - now) / (ends - opened));
      if (track && Math.abs(track.rate - wanted) <= 0.03) return track;
      await pause(100);
    }
    assert.fail(`${why}: expected about ${wanted.toFixed(2)}, got ${JSON.stringify(track)}`);
  };
  const normal = async (page, why) => {
    let track;
    for (let tries = 0; tries < 40; tries++) { track = await music(page); if (track && track.rate < 1.001) return track; await pause(100); }
    assert.fail(`${why}: expected normal speed, got ${JSON.stringify(track)}`);
  };
  const left = async () => { const state = await room.state(room.host); return (state.ends - state.now) / 1000; };
  await later(Math.max(0, await left() - 60) * 1000);
  await room.pass(); // a new state brings every screen's clock up to date
  const track = await climbs('a minute left');
  assert.ok(track.rate > 1.25);
  assert.equal(track.corrected, false, 'the pitch climbs with the speed');
  assert.equal(await tv.evaluate(() => window.heartbeats), 0, 'no heartbeat before the last thirty seconds');
  await later(Math.max(0, await left() - 26) * 1000);
  await room.pass();
  assert.ok((await climbs('the last thirty seconds')).rate > 1.4);
  await tv.waitForFunction(() => window.heartbeats >= 2, null, { timeout: 8000 });
  await tv.screenshot({ path: `${shots}/potato-symbols-tv-1280x720.png` });

  // ---- A pause holds it ----
  await tv.locator('[data-action="clock"]').first().click();
  await tv.getByRole('heading', { name: /Timer paused/ }).waitFor();
  await pause(500); // beats already booked a quarter of a second ahead have been heard
  const held = { rate: (await music(tv)).rate, beats: await tv.evaluate(() => window.heartbeats) };
  assert.ok(held.rate > 1.3, 'the speed during a pause: ' + held.rate);
  await pause(900);
  assert.deepEqual({ rate: (await music(tv)).rate, beats: await tv.evaluate(() => window.heartbeats) }, held, 'a pause holds the speed and stops the heartbeat');
  for (const page of phones) assert.equal(await page.locator('.potato-tile').count(), 0, 'nobody can study the grid during a pause');
  await tv.getByRole('button', { name: /Resume/ }).first().click();
  await tv.locator('.potato-ring').waitFor();

  // ---- The next potato starts again at normal, with six squares ----
  const runOut = async () => { await later((await left() + 1) * 1000); await room.state(room.host); await tv.locator('.potato-match-result').waitFor(); };
  await runOut();
  assert.equal((await normal(tv, 'the break between potatoes')).file, 'game-potato.mp3');
  await room.start();
  await tv.locator('.potato-ring').waitFor();
  turn = await room.holder();
  assert.equal(turn.state.party.symbols.tiles.length, 6);
  await normal(tv, 'a new potato');
  for (const heat of [1, 2]) {
    await runOut();
    if (heat === 1) { await room.start(); await tv.locator('.potato-ring').waitFor(); }
  }
  assert.equal((await room.state(room.host)).phase, 'finished');
  assert.notEqual((await normal(tv, 'the result')).file, 'game-potato.mp3');
  assert.equal((await room.state(room.host)).party.seats.reduce((sum, seat) => sum + seat.catches, 0), 3);

  // ---- Untimed practice stays at normal, without a heartbeat ----
  const practice = await table({ potatoSeconds: 0, potatoStyle: 'symbols' }, ['Dee', 'Eli']);
  const quietTv = await open(practice, practice.host, true, 960, 540);
  await soundOn(quietTv);
  await practice.start();
  await quietTv.locator('.potato-ring').waitFor();
  await later(600000);
  await practice.pass();
  await pause(600);
  assert.equal((await music(quietTv)).rate, 1);
  assert.equal(await quietTv.evaluate(() => window.heartbeats), 0);

  assert.deepEqual(faults, []);
  console.log('PASS: symbols chosen in the form, passed by tap and keyboard; a wrong tap covered and refused for its freeze; other phones refused and told nothing; reload; 6, 9 and 12 squares at 320x480, 320x568, 568x320 and 390x844; music speeds up, holds on pause and resets');
} finally {
  await browser?.close();
  child.kill();
}
