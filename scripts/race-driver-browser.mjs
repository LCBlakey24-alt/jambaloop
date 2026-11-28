// Drive from a real phone controller, reconnect, then keep playing after GPU loss.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { touchRaceAnswer } from './race-touch-test.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
const ready = '.race-driver-view[data-race3d="ready"] > canvas';
const answer = '.race-question [data-action="race-answer"]';
const errors = [];
const presence = new AbortController();
await mkdir('browser-screenshots', { recursive: true });

async function request(path, key, data) {
  const url = site + '/api/rooms' + path;
  const headers = key ? { 'x-game-key': key } : {};
  const response = data ? await phone.request.post(url, { headers, data }) : await phone.request.get(url, { headers });
  assert.ok(response.ok(), path + ': ' + response.status());
  return response.status() === 204 ? undefined : response.json();
}

async function checkLayout(page, width, height) {
  await page.setViewportSize({ width, height });
  await page.locator(answer).first().waitFor({ timeout: 15000 });
  const layout = await page.evaluate(() => {
    const rect = element => {
      const { x, y, width, height, right, bottom } = element.getBoundingClientRect();
      return { x, y, width, height, right, bottom };
    };
    const driver = document.querySelector('.race-driver-view');
    const controls = [...document.querySelectorAll('.race-question button, .race-powers button, .race-phone [data-action="clock"]')];
    return { driver: rect(driver), controls: controls.map(rect), width: innerWidth, height: innerHeight,
      scroll: document.documentElement.scrollWidth, canvas: driver.querySelector('canvas')?.clientWidth };
  });
  await page.screenshot({ path: 'browser-screenshots/race-driver-' + width + 'x' + height + '.png' });
  assert.equal(layout.controls.length, 9, 'Four answers, pass, three powers and captain pause');
  assert.ok(layout.driver.height > 0 && layout.canvas > 0, 'A real driver viewport occupies space');
  assert.ok(layout.scroll <= width + 1);
  for (const control of layout.controls) {
    assert.ok(control.width >= 24 && control.height >= 24, JSON.stringify(control));
    assert.ok(control.x >= -1 && control.y >= -1 && control.bottom <= height + 1 &&
      control.right <= width + 1, 'Control off screen at ' + width + 'x' + height + ': ' + JSON.stringify(control));
  }
  return layout;
}

try {
  const room = await request('', null, { mode: 'quizrace', category: 'mixed', format: 'choice', count: 5,
    seconds: 0, raceLength: 'long', raceStyle: 'quiz' });
  const path = '/' + room.code;
  const racer = await request(path + '/join', null, { name: 'Alia' });
  const ben = await request(path + '/join', null, { name: 'Ben' });
  const connected = await fetch(site+'/api/rooms'+path+'/live', {headers:{'x-game-key':ben.key},signal:presence.signal});
  assert.equal(connected.status,200);
  await phone.addInitScript(session => sessionStorage.setItem('quizmas-session', JSON.stringify(session)),
    { code: room.code, key: racer.key, host: false });
  const page = await phone.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site, { waitUntil: 'domcontentloaded' });
  await page.locator('.game.player-only').waitFor();
  const lobby = await request(path, room.host);
  await request(path + '/advance', room.host, { game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion });
  await page.locator(ready).waitFor({ timeout: 25000 });
  const initial = await request(path, racer.key);
  const first = await touchRaceAnswer(page, () => ({index:0}));
  const after = await request(path, racer.key);
  assert.equal(after.race.own.correct + after.race.own.wrong, 1);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator(ready).waitFor({ timeout: 25000 });
  assert.equal((await request(path, racer.key)).player.id, initial.player.id);
  await page.locator(ready).evaluate(canvas => {
    const gl = canvas.getContext('webgl2');
    if (!gl) throw Error('No active WebGL2 context');
    const extension = gl.getExtension('WEBGL_lose_context');
    if (!extension) throw Error('The test browser does not expose real WebGL context loss');
    extension.loseContext();
  });
  await page.locator('.race-driver-view:not([data-race3d])').waitFor({ timeout: 8000 });
  const flat = page.locator('.race-driver-view .race-driver-flat');
  assert.equal(await flat.evaluate(el=>getComputedStyle(el).visibility), 'visible');
  assert.equal(await page.locator('.race-driver-canvas').evaluate(el=>getComputedStyle(el).visibility), 'hidden');
  await touchRaceAnswer(page, () => ({index:0}), first.id);
  const fallback = await request(path, racer.key);
  assert.equal(fallback.race.own.correct + fallback.race.own.wrong, 2);
  await page.screenshot({ path: 'browser-screenshots/race-driver-after-gpu-loss.png' });
  console.log('PASS: private answers, reconnect with the same racer, real GPU loss and a playable fallback');
  // A new page gets a fresh working context for orientation and viewport checks.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator(ready).waitFor({timeout:25000});
  for (const [width, height] of [[390,844],[360,640],[844,390]]) {
    const layout = await checkLayout(page, width, height);
    console.log('PASS: live driver viewport ' + width + 'x' + height + ', camera ' +
      Math.round(layout.driver.width) + 'x' + Math.round(layout.driver.height));
  }
  assert.deepEqual(errors, []);

} finally {
  presence.abort();
  await browser.close();
}
