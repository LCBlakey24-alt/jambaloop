// Mascots in place of photos (owner direction, 22 December 2026): the join form always shows a row of mascots with
// one ready, taken ones are marked, a tap or the arrow keys change it, the phone remembers it, everything fits a
// 320px phone with Join in view, and the TV shows whole mascots, one each, for a full room.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [];
const watch = (page, name) => page.on('pageerror', error => errors.push(name + ': ' + error.message));
async function post(path, body) {
  const response = await fetch(site + '/api/rooms' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  assert.equal(response.status, 201, await response.clone().text());
  return response.json();
}
try {
  await mkdir('browser-screenshots', { recursive: true });
  const { code, host } = await post('', { mode: 'classic', category: 'mixed', count: 5, seconds: 30, format: 'choice' });
  for (const mascot of ['fox', 'lion', 'robot']) assert.equal((await post('/' + code + '/join', { name: 'Has ' + mascot, mascot })).mascot, mascot);

  for (const [width, height] of [[320, 568], [390, 844]]) {
    const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
    watch(page, width + 'px join');
    await page.goto(site + '/?join=' + code);
    await page.locator('#join-form').waitFor();
    await page.waitForFunction(() => document.querySelectorAll('#join-form .mascot-choice input:disabled').length === 3);
    const form = page.locator('#join-form');
    assert.equal(await form.locator('input[type="file"]').count(), 0, 'no photo can be added');
    assert.equal(await form.locator('input[name="mascot"]').count(), 24);
    assert.equal(await form.locator('input[name="mascot"]:checked:enabled').count(), 1, 'a free mascot is ready');
    assert.equal(await form.locator('input[value="fox"]').getAttribute('aria-label'), 'Fig the Fox, taken');
    const fit = await page.evaluate(() => {
      const join = document.querySelector('.join-room-submit').getBoundingClientRect(), row = document.querySelector('.mascot-row').getBoundingClientRect();
      return { join: join.bottom, row: row.bottom, joinTop: join.top, side: document.documentElement.scrollWidth - innerWidth, height: innerHeight };
    });
    assert.ok(fit.join <= fit.height && fit.row <= fit.joinTop + 1 && fit.side <= 0, 'Join stays on the screen: ' + JSON.stringify(fit));
    await page.screenshot({ path: `browser-screenshots/mascots-join-${width}.png` });
    if (width !== 390) continue;
    // One tap, then the arrow keys, which step over the taken ones.
    await form.locator('.mascot-choice:has(input[value="octopus"])').tap();
    assert.equal(await form.locator('[data-mascot-name]').innerText(), 'Tangle the Octopus');
    await form.locator('input[value="octopus"]').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await form.locator('input[name="mascot"]:checked').getAttribute('value'), 'cat');
    await form.locator('input[name="name"]').fill('Ada');
    await page.locator('.join-room-submit').tap();
    await page.locator('.hand-lobby .hand-you').waitFor({ timeout: 15000 });
    assert.match(await page.locator('.game.player-only img.player-avatar').first().getAttribute('src'), /\/mascots\/cat\.svg/);
    // Another room: this phone's last mascot is ready again.
    const next = await post('', { mode: 'classic', category: 'mixed', count: 5, seconds: 30, format: 'choice' });
    await page.evaluate(() => sessionStorage.removeItem('quizmas-session'));
    await page.goto(site + '/?join=' + next.code);
    await page.locator('#join-form').waitFor();
    assert.equal(await page.locator('#join-form input[name="mascot"]:checked').getAttribute('value'), 'cat', 'remembered');
  }
  console.log('PASS: the join form offers 24 mascots, marks taken ones, works by tap and keys, remembers the pick and fits 320px');

  for (let i = 5; i <= 24; i++) await post('/' + code + '/join', { name: 'Player ' + i });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.addInitScript(session => sessionStorage.setItem('quizmas-session', JSON.stringify(session)), { code, key: host, host: true });
  const tv = await context.newPage();
  watch(tv, 'tv');
  await tv.goto(site + '/?tv');
  await tv.waitForFunction(() => document.querySelectorAll('.ready-faces img.player-avatar').length === 24 && [...document.querySelectorAll('.ready-faces img.player-avatar')].every(image => image.naturalWidth));
  const faces = await tv.locator('.ready-faces img.player-avatar').evaluateAll(images => images.map(image => ({ src: image.getAttribute('src').split('?')[0], fit: getComputedStyle(image).objectFit })));
  assert.equal(new Set(faces.map(face => face.src)).size, 24, 'the first 24 players all look different');
  assert.ok(faces.every(face => face.fit === 'contain'), 'whole mascots, never cropped or stretched');
  await tv.screenshot({ path: 'browser-screenshots/mascots-tv-24.png' });
  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS: a TV lobby of 24 shows 24 different whole mascots');
} finally { await browser.close(); }
