// Spin the Wheel in people's hands (owner, 22 December 2026): "give every person that's playing a chance to spin the
// wheel, not just the captain … on their phone … with that speed and force". A TV and three phones play it for real:
//   - each phone gets a turn, the TV and the other phones say whose it is, and nobody else can spin (screen or API);
//   - a thumb turns the wheel under it; a nudge is not a spin; a real flick spins both ways and buzzes the phone;
//   - the TV ticks as the wheel turns (Sound on), stops on the same topic as the phones and holds it up for a while;
//   - somebody who does nothing for twenty seconds can be covered by the captain or the TV.
// Run against a server: SITE=http://127.0.0.1:31151 CHROME_BIN=… node scripts/wheel-turns-browser.mjs
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { soundOn } from './sound-on.mjs';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const shots = 'browser-screenshots';
await mkdir(shots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const request = async (path, key, data) => {
  const response = await fetch(site + '/api/rooms' + path, { method: data === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(key && { 'x-game-key': key }) }, body: data === undefined ? undefined : JSON.stringify(data) });
  return { status: response.status, body: response.status === 204 ? undefined : await response.json() };
};
const call = async (...args) => {
  const { status, body } = await request(...args);
  assert.ok(status < 300, args[0] + ' returned ' + status + ' ' + JSON.stringify(body));
  return body;
};
async function screen(code, key, host, viewport) {
  const context = await browser.newContext({ viewport, hasTouch: !host, isMobile: !host });
  await context.addInitScript(session => {
    sessionStorage.setItem('quizmas-session', JSON.stringify(session)); sessionStorage.setItem('jambaloop-welcomed', session.code);
    window.buzzes = 0; window.sounds = 0;
    navigator.vibrate = () => { window.buzzes++; return true; };
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...when) { window.sounds++; return start.apply(this, when); };
  }, { code, key, host });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(site, { waitUntil: 'domcontentloaded' });
  await page.locator('.game[data-phase="lobby"]').waitFor({ timeout: 15000 });
  return Object.assign(page, { errors, touch: host ? undefined : await context.newCDPSession(page) });
}
const phase = (page, name) => page.locator(`.game[data-phase="${name}"]`).waitFor({ timeout: 20000 });
const angle = page => page.locator('.wheel-disk').evaluate(disk => {
  const { a, b } = new DOMMatrix(getComputedStyle(disk).transform);
  return Math.atan2(b, a) * 180 / Math.PI;
});
/** A thumb on the wheel's rim, from the right-hand side round by `degrees` in so many steps, then let go. */
async function thumb(page, degrees, { steps = 8, every = 12, rest = 0 } = {}) {
  const box = await page.locator('.wheel-frame').boundingBox();
  const at = turned => ({ x: box.x + box.width / 2 + Math.cos(turned * Math.PI / 180) * box.width * .36,
    y: box.y + box.height / 2 + Math.sin(turned * Math.PI / 180) * box.width * .36 });
  const send = (type, point) => page.touch.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  await send('touchStart', at(0));
  for (let step = 1; step <= steps; step++) { await page.waitForTimeout(every); await send('touchMove', at(degrees * step / steps)); }
  if (rest) await page.waitForTimeout(rest);
  const held = await angle(page);
  await send('touchEnd');
  return held;
}
const apart = (one, other) => Math.abs(((one - other) % 360 + 540) % 360 - 180);

try {
  const names = ['Ada', 'Bo', 'Cy'];
  const { code, host } = await call('', undefined, { mode: 'wheel', category: 'mixed', count: 5, seconds: 0, format: 'choice', autoReveal: false });
  const path = '/' + code;
  const keys = [];
  for (const name of names) keys.push((await call(path + '/join', undefined, { name })).key);
  const tv = await screen(code, host, true, { width: 1280, height: 720 });
  const phones = await Promise.all([[390, 844], [320, 568], [390, 844]].map(([width, height], seat) => screen(code, keys[seat], false, { width, height })));
  const all = [tv, ...phones];
  const state = (key = host) => call(path, key);
  await soundOn(tv);
  let at = await state();
  await call(path + '/advance', host, { game: at.game, phase: at.phase, index: at.index, lobbyVersion: at.lobbyVersion });

  const spun = [];
  const lengths = [];
  for (let round = 0; round < 4; round++) {
    await Promise.all(all.map(page => phase(page, 'ready')));
    at = await state();
    const seat = (await Promise.all(keys.map(async key => (await state(key)).wheelTurn.mine))).indexOf('now');
    assert.ok(seat >= 0, 'somebody is asked to spin');
    const phone = phones[seat];
    const others = phones.filter(page => page !== phone);
    await phone.locator('.wheel-turn[data-mine="now"] .wheel-frame[data-flick]').waitFor();
    assert.match(await phone.locator('.wheel-wait h1').innerText(), /your turn to spin/i);
    for (const page of [tv, ...others]) assert.match(await page.locator('.wheel-wait h1').innerText(), new RegExp(names[seat], 'i'), 'everyone sees whose turn it is');
    for (const page of [tv, ...others]) assert.equal(await page.locator('[data-action="roll"], [data-flick]').count(), 0, 'nobody else can spin');
    const refused = await request(path + '/roll', keys[(seat + 1) % 3], { game: at.game, index: at.index, speed: 2 });
    assert.equal(refused.status, 403, 'the server refuses a stranger’s spin');
    assert.match(refused.body.error, new RegExp(names[seat]));

    if (round < 3) {
      spun.push(seat);
      await phone.waitForTimeout(600); // the screen's entrance
      if (!round) {
        await Promise.all(all.map((page, index) => page.screenshot({ path: `${shots}/wheel-turns-ready-${index ? names[index - 1] : 'tv'}.png` })));
        // The wheel follows the thumb, and a slow nudge lets go without spinning.
        const before = await angle(phone);
        const held = await thumb(phone, 40, { steps: 5, every: 40, rest: 400 });
        assert.ok(apart(held, before + 40) < 6, `the wheel turns under the thumb (${before} to ${held})`);
        await phone.waitForTimeout(300);
        assert.equal((await state()).phase, 'ready', 'a nudge is not a spin');
        assert.match(await phone.locator('[data-wheel-hint]').innerText(), /flick it faster/i);
        assert.equal(await phone.evaluate(() => window.buzzes), 0);
      }
      const quietBefore = await tv.evaluate(() => window.sounds);
      const backwards = round === 1;
      if (round === 2) await phone.locator('[data-action="roll"]').tap(); // the button does the same
      else await thumb(phone, backwards ? -150 : 150);
      await phase(tv, 'rolling');
      const { motion } = await state();
      assert.equal(motion.direction, backwards ? -1 : 1, 'it spins the way it was flicked');
      lengths.push(motion.lands - motion.starts);
      assert.ok(lengths.at(-1) >= 3500 && lengths.at(-1) <= 8000, 'between a gentle and a mighty spin: ' + lengths.at(-1));
      assert.equal(await phone.evaluate(() => window.buzzes), 1, 'the phone buzzes once as it lets go');
      await tv.waitForTimeout(700);
      const early = await angle(tv);
      await tv.waitForTimeout(130);
      assert.ok(apart(await angle(tv), early) > 1, 'the TV’s wheel is turning');
      assert.ok(await tv.evaluate(() => window.sounds) - quietBefore >= 20, 'the TV ticks as the wheel turns');
      assert.equal(await tv.locator('.wheel-result').isVisible(), false, 'nothing gives the topic away early');
      if (!round) await tv.screenshot({ path: `${shots}/wheel-turns-spinning-tv.png` });
    } else {
      // Nobody touches it. After twenty seconds the TV and the captain may spin for them, and still nobody else.
      const waitedFrom = Date.now();
      await tv.locator('[data-action="roll"]').waitFor({ timeout: 26000 });
      assert.ok(Date.now() - waitedFrom > 12000, 'not straight away');
      const captain = phones[0];
      const coverer = seat === 0 ? tv : captain;
      assert.match(await coverer.locator('[data-action="roll"]').innerText(), new RegExp('spin for ' + names[seat], 'i'));
      for (const page of phones) if (page !== captain && page !== phone) assert.equal(await page.locator('[data-action="roll"]').count(), 0);
      await Promise.all([tv.screenshot({ path: `${shots}/wheel-turns-cover-tv.png` }), captain.screenshot({ path: `${shots}/wheel-turns-cover-captain.png` })]);
      await coverer.locator('[data-action="roll"]').click();
    }

    // Every screen stops at once on the same topic, and holds it up before the question.
    await Promise.all(all.map(page => page.locator('.wheel-turn[data-landed] .wheel-result').waitFor({ timeout: 12000 })));
    const stopped = Date.now();
    const topics = await Promise.all(all.map(page => page.locator('.wheel-result h1').innerText()));
    assert.equal(new Set(topics.map(topic => topic.toLowerCase())).size, 1, 'one topic everywhere: ' + topics);
    const stands = await Promise.all(all.map(angle));
    for (const stand of stands) assert.ok(apart(stand, stands[0]) < 1, 'one angle everywhere: ' + stands);
    await tv.waitForTimeout(500);
    if (round === 0) await Promise.all(all.map((page, index) => page.screenshot({ path: `${shots}/wheel-turns-landed-${index ? names[index - 1] : 'tv'}.png` })));
    await phase(tv, 'question');
    assert.ok(Date.now() - stopped > 2500, 'the result stays up long enough to read: ' + (Date.now() - stopped));
    await Promise.all(phones.map(page => phase(page, 'question')));

    for (let step = 0; step < 4; step++) {
      at = await state();
      if (at.phase === 'ready') break;
      await request(path + '/advance', host, { game: at.game, phase: at.phase, index: at.index });
      await tv.waitForTimeout(150);
    }
  }
  assert.deepEqual([...spun].sort(), [0, 1, 2], 'every player had a spin before anyone had a second');
  for (const page of all) assert.deepEqual(page.errors, [], 'no page errors');
  console.log(`PASS: Ada, Bo and Cy each spun (${lengths.map(length => (length / 1000).toFixed(1) + ' s').join(', ')}), a stranger was refused, the fourth spin was covered, and every result was held up.`);
} finally {
  await browser.close();
}
