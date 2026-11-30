// Drive from a real phone controller, reconnect, then keep playing after GPU loss.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { touchRaceAnswer } from './race-touch-test.mjs';
import { verifiedNewsNovember29 } from '../verified-news-2026-11-29.js';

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

async function checkLayout(page, width, height, fixture) {
  await page.setViewportSize({ width, height });
  await page.locator(answer).first().waitFor({ timeout: 15000 });
  // The phone layout sizes itself to the visible screen on the next frame (mobile-deck.js): measure once it has.
  await page.waitForFunction(() => !document.documentElement.classList.contains('mobile-deck')
    || getComputedStyle(document.documentElement).getPropertyValue('--phone-height').trim() === Math.round(visualViewport?.height ?? innerHeight) + 'px');
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const layout = await page.evaluate(fixture => {
    // Clamp the layout probe to the real long answer labels that originally hid
    // the captain button. Apply and measure in one task between server frames.
    if (fixture) {
      document.querySelector('.race-question h2').textContent = fixture.prompt;
      document.querySelectorAll('.race-answer').forEach((button,index) => {
        button.replaceChildren(button.querySelector('span'), document.createTextNode(fixture.options[index]));
      });
      document.querySelector('[data-race-alert]').textContent = fixture.alert;
    }
    const rect = element => {
      const { x, y, width, height, right, bottom } = element.getBoundingClientRect();
      return { x, y, width, height, right, bottom };
    };
    const driver = document.querySelector('.race-driver-view');
    const controls = [...document.querySelectorAll('.race-question button, .race-powers button, .race-phone [data-action="clock"]')];
    const roomControls = [...document.querySelectorAll('.game-top :is([data-action="room-safety"], [data-action="leave"])')].map(element => {
      const box = rect(element);
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return {...box, reachable:hit === element || element.contains(hit)};
    });
    return { driver: rect(driver), controls: controls.map(rect), roomControls, width: innerWidth, height: innerHeight,
      scroll: document.documentElement.scrollWidth, canvas: driver.querySelector('canvas')?.clientWidth };
  }, fixture);
  const suffix = fixture ? '-long-question' : '';
  await page.screenshot({ path: 'browser-screenshots/race-driver-' + width + 'x' + height + suffix + '.png' });
  assert.equal(layout.controls.length, 9, 'Four answers, pass, three powers and captain pause');
  assert.ok(layout.driver.height > 0 && layout.canvas > 0, 'A real driver viewport occupies space');
  assert.ok(layout.scroll <= width + 1);
  assert.equal(layout.roomControls.length, 2, 'Safety and Home remain available during the race');
  for (const control of layout.roomControls) {
    assert.ok(control.width >= 44 && control.height >= 44 && control.reachable, 'Room control remains a reachable thumb target: ' + JSON.stringify(control));
  }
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
  // Software rendering can finish warming up near the end of a live question.
  // Start native touches on an active question with time left for dispatch.
  const chooseAnswer = async id => {
    const { race } = await request(path, racer.key);
    const question = race.own.question;
    return question?.id === id && question.deadline - race.time > 4000 ? { index: 0 } : null;
  };
  const first = await touchRaceAnswer(page, chooseAnswer);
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
  // An incoming race snapshot can replace the phone pane. Inspect the current
  // connected fallback and its lost canvas in the same browser task.
  await page.waitForFunction(() => {
    const view = document.querySelector('.race-driver-view');
    const flat = view?.querySelector('.race-driver-flat');
    const canvas = view?.querySelector('.race-driver-canvas');
    return flat && canvas && !view.hasAttribute('data-race3d') &&
      canvas.getContext('webgl2')?.isContextLost() && getComputedStyle(canvas).visibility === 'hidden' &&
      getComputedStyle(flat).visibility === 'visible' && flat.getBoundingClientRect().height > 0;
  }, null, { timeout: 8000 });
  await touchRaceAnswer(page, chooseAnswer, first.id);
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
  const juice = verifiedNewsNovember29.find(row => row.id === 'news-juice-agency-2023');
  assert.ok(juice, 'Real long-answer race question must be available');
  const wrapped = {prompt:juice.prompt, options:[juice.distractors[1],juice.distractors[2],juice.answer,juice.distractors[0]]};
  await checkLayout(page,360,640,{...wrapped,alert:''});
  await checkLayout(page,360,640,{...wrapped,alert:'🛡 Your shield stopped The Longest Racing Name!'});
  console.log('PASS: long real question, agency names and power notification leave all nine controls reachable');
  assert.deepEqual(errors, []);

} finally {
  presence.abort();
  await browser.close();
}
