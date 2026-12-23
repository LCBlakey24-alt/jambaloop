// Race from a real phone: touch the symbols, reconnect as the same racer, and reach every control on small screens.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { touchRaceAnswer } from './race-touch-test.mjs';
import { raceSymbols } from '../public/race-symbols.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
const strip = '.race-phone .dash-near-row[data-own]';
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
    // The longest symbol name and the longest message, which could push the captain's
    // button off the screen. Apply and measure in one task between server frames.
    if (fixture) {
      document.querySelector('.race-symbol-target strong').textContent = fixture.symbol;
      document.querySelector('[data-race-alert]').textContent = fixture.alert;
    }
    const rect = element => {
      const { x, y, width, height, right, bottom } = element.getBoundingClientRect();
      return { x, y, width, height, right, bottom };
    };
    const strip = document.querySelector('.dash-near-rows');
    const controls = [...document.querySelectorAll('.race-question button, .race-pass, .race-powers button, .race-phone [data-action="clock"]')];
    const roomControls = [...document.querySelectorAll('.game-top :is([data-action="room-safety"], [data-action="leave"])')].map(element => {
      const box = rect(element);
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return {...box, reachable:hit === element || element.contains(hit)};
    });
    return { strip: rect(strip), rows: strip.children.length, controls: controls.map(rect), roomControls, width: innerWidth, height: innerHeight,
      scroll: document.documentElement.scrollWidth };
  }, fixture);
  const suffix = fixture ? '-long-message' : '';
  await page.screenshot({ path: 'browser-screenshots/race-phone-' + width + 'x' + height + suffix + '.png' });
  assert.equal(layout.controls.length, 21, 'Sixteen symbols, pass, three powers and captain pause');
  assert.ok(layout.rows === 2 && layout.strip.width > 100 && layout.strip.height > 24, 'You and the racer next to you are on the phone: ' + JSON.stringify(layout.strip));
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
    seconds: 0, raceLength: 'long', raceDifficulty: 'expert', raceQuestionSeconds: 0 });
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
  await page.locator(strip).waitFor({ timeout: 25000 });
  const initial = await request(path, racer.key);
  // Phones no longer steer. The server still takes a line from a racer's own seat, for its own race, and from nobody else.
  const steer = (key, data) => phone.request.post(site + '/api/rooms' + path + '/race-steer', { headers: { 'x-game-key': key }, data: { game: initial.game, ...data } });
  assert.equal((await steer(room.host, { raceRound: 0, steer: -1 })).status(), 403);
  assert.equal((await steer(racer.key, { raceRound: 5, steer: 1 })).status(), 409);
  // The symbol timer is off, so a slow machine cannot run a symbol out before the touch lands.
  const chooseAnswer = async id => {
    const { race } = await request(path, racer.key);
    const question = race.own.question;
    return question?.id === id ? { index: 0 } : null;
  };
  const first = await touchRaceAnswer(page, chooseAnswer);
  const after = await request(path, racer.key);
  assert.equal(after.race.own.correct + after.race.own.wrong, 1);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator(strip).waitFor({ timeout: 25000 });
  assert.equal((await request(path, racer.key)).player.id, initial.player.id);
  await touchRaceAnswer(page, chooseAnswer, first.id);
  const again = await request(path, racer.key);
  assert.equal(again.race.own.correct + again.race.own.wrong, 2);
  assert.equal((await request(path, room.host)).race.own, undefined, 'the TV never has a phone’s own symbols');
  assert.equal(await page.locator('.race-phone canvas').count(), 0);
  assert.deepEqual(await page.evaluate(() => performance.getEntriesByType('resource').map(entry => entry.name).filter(name => /three|\.glb/.test(name))), [], 'the phone loads no 3D library or model');
  console.log('PASS: private answers by touch, and reconnect with the same racer');
  for (const [width, height] of [[390,844],[360,640],[844,390]]) {
    const layout = await checkLayout(page, width, height);
    console.log('PASS: live race on a ' + width + 'x' + height + ' phone, the racers next to you in ' +
      Math.round(layout.strip.width) + 'x' + Math.round(layout.strip.height));
  }
  const longest = raceSymbols.map(symbol => symbol.name).sort((a, b) => b.length - a.length)[0];
  for (const [width, height] of [[320,568],[360,640],[640,320]]) await checkLayout(page,width,height,{symbol:longest,alert:'🛡 Your shield stopped The Longest Racing Name!'});
  console.log('PASS: the longest symbol name and power message leave all twenty-one controls reachable');
  assert.deepEqual(errors, []);

} finally {
  presence.abort();
  await browser.close();
}
