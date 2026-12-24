// Dice Rally's bank or ride (6 December 2026), through a whole game in real browsers: a TV and three phones.
// Each round the captain rides and a second player banks through the real buttons; the third never chooses.
// Checks: the choice is the phone's one action and fits without scrolling at 320×568, 390×844 and 844×390 (with
// the captain's Roll button); no phone scrolls sideways; the TV counts choices but never names them; the rider
// list appears on the TV only after the reveal and never on another phone. Screenshots in browser-screenshots/.
// Run against a server: SITE=http://127.0.0.1:32032 CHROME_BIN=… node scripts/dice-ride-browser.mjs
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32032';
const shots = 'browser-screenshots';
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const call = async (path, key, data) => {
  const response = await fetch(site + '/api/rooms' + path, { method: data === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(key && { 'x-game-key': key }) }, body: data === undefined ? undefined : JSON.stringify(data) });
  assert.ok(response.ok, path + ' returned ' + response.status);
  return response.status === 204 ? undefined : response.json();
};
async function screen(code, key, host, viewport, reducedMotion = 'no-preference') {
  const context = await browser.newContext({ viewport, hasTouch: !host, isMobile: !host, reducedMotion });
  await context.addInitScript(([code, key, host]) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host })); sessionStorage.setItem('jambaloop-welcomed', code); }, [code, key, host]);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(site, { waitUntil: 'domcontentloaded' });
  await page.locator('.game[data-phase="lobby"]').waitFor({ timeout: 15000 });
  return Object.assign(page, { errors });
}
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
const noSideScroll = async (page, what) => assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1), what + ': no sideways scroll');
const fits = (page, selector) => page.locator(selector).evaluateAll(nodes => nodes.every(node => {
  const box = node.getBoundingClientRect();
  return box.width >= 44 && box.height >= 44 && box.top >= 0 && box.bottom <= innerHeight + 1
    && node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
}) && nodes.length > 0);
// A phone that has just been turned gets up to two seconds to lay itself out again.
const fitsSoon = async (page, selector) => {
  for (const until = Date.now() + 2000; Date.now() < until; await page.waitForTimeout(50)) if (await fits(page, selector)) return true;
  return fits(page, selector);
};
const phase = (page, name) => page.locator(`.game[data-phase="${name}"]`).waitFor({ timeout: 15000 });

try {
  await mkdir(shots, { recursive: true });
  const { code, host } = await call('', undefined, { mode: 'dice', category: 'mixed', count: 5, seconds: 0, format: 'choice' });
  const keys = [];
  for (const name of ['Ada', 'Bo', 'Cy']) keys.push((await call('/' + code + '/join', undefined, { name })).key);
  const tv = await screen(code, host, true, { width: 1280, height: 720 });
  const ada = await screen(code, keys[0], false, { width: 320, height: 568 });
  const bo = await screen(code, keys[1], false, { width: 390, height: 844 }, 'reduce');
  const cy = await screen(code, keys[2], false, { width: 844, height: 390 });
  let state = await call('/' + code, host);
  assert.match(await tv.locator('.ready-how').innerText(), /Before each roll, choose in secret: bank or ride|Bank a safe ×1, or ride the dice|Only a right answer cashes in/i);
  await call('/' + code + '/advance', host, { game: state.game, phase: state.phase, index: state.index, lobbyVersion: state.lobbyVersion });
  for (let round = 0; ; round++) {
    await Promise.all([tv, ada, bo, cy].map(page => phase(page, 'ready')));
    await settle(ada);
    // The choice is each phone's one action, and the captain's Roll button fits beside it.
    for (const [page, size] of [[ada, '320×568'], [bo, '390×844'], [cy, '844×390']]) {
      assert.ok(await fits(page, '.ride-option'), 'bank and ride fit at ' + size);
      await noSideScroll(page, size);
    }
    for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 568, height: 320 }, { width: 320, height: 568 }]) {
      await ada.setViewportSize(viewport); await settle(ada);
      assert.ok(await fitsSoon(ada, '.ride-option, [data-action="roll"]'), `the captain chooses and rolls without scrolling at ${viewport.width}×${viewport.height}`);
    }
    await ada.locator('[data-action="dice-choice"][data-choice="ride"]').tap();
    await bo.locator('[data-action="dice-choice"][data-choice="bank"]').tap();
    await ada.locator('.ride-option.is-ride[aria-pressed="true"]').waitFor();
    await bo.locator('.ride-option.is-bank[aria-pressed="true"]').waitFor();
    await tv.locator('.ride-count', { hasText: '2 of 3 have chosen' }).waitFor();
    const tvText = await tv.locator('.game').innerText();
    assert.doesNotMatch(tvText, /Ada (rides|is riding)|Bo (banks|banked)/, 'the TV never says who chose what');
    assert.doesNotMatch(await bo.locator('.game').innerText(), /riding/i, 'Bo cannot see Ada’s choice');
    assert.match(await cy.locator('.ride-own').innerText(), /No choice means bank/);
    if (round === 0) {
      await tv.screenshot({ path: `${shots}/dice-ride-tv-choice-1280.png` });
      await ada.screenshot({ path: `${shots}/dice-ride-captain-choice-320.png` });
      await cy.screenshot({ path: `${shots}/dice-ride-choice-landscape-844.png` });
    }
    assert.equal(await tv.locator('.ride-podium').count(), 2, 'Bank and Ride stand either side of the dice');
    assert.equal(await tv.locator('.ride-podium li.is-rolled').count(), 0);
    await ada.locator('[data-action="roll"]').tap();
    await tv.locator('.game[data-phase="rolling"]').waitFor({ timeout: 15000 });
    const roll = (await call('/' + code, host)).motion;
    assert.equal(await tv.locator('.ride-podium li.is-rolled b').innerText(), '×' + roll.ride, 'the line the dice landed on lights up');
    assert.match(await tv.locator('.ride-landed').innerText(), new RegExp('^' + roll.sum + ': ' + (roll.ride ? 'riders score ×' + roll.ride : 'riders bust')));
    assert.match(await ada.locator('.ride-option.is-locked').innerText(), /You’re riding/);
    assert.match(await cy.locator('.ride-option.is-locked').innerText(), /You banked/, 'no choice means bank');
    if (round === 0) await tv.screenshot({ path: `${shots}/dice-ride-tv-rolled-1280.png` });
    await Promise.all([tv, ada, bo, cy].map(page => phase(page, 'question')));
    state = await call('/' + code, host);
    const ride = state.motion.ride;
    assert.ok([0, 2, 3].includes(ride), 'the ride stake comes from the server roll');
    assert.match(await ada.locator('.ride-stake').innerText(), ride ? new RegExp('Riding · ×' + ride) : /Bust · ×0/);
    assert.match(await bo.locator('.ride-stake').innerText(), /Banked · ×1/);
    for (const page of [ada, bo, cy]) await page.locator('.answers button:not([disabled])').first().tap();
    if (round === 0) await ada.screenshot({ path: `${shots}/dice-ride-captain-question-320.png` });
    await noSideScroll(ada, 'question at 320');
    state = await call('/' + code, host);
    if (state.phase === 'question') await tv.locator('[data-action="advance"]').click();
    await Promise.all([tv, ada, bo, cy].map(page => phase(page, 'reveal')));
    await tv.locator('.twist-hud').waitFor();
    assert.match(await tv.locator('.twist-hud').innerText(), /1 rider · 2 banked/);
    assert.match(await tv.locator('.ride-results').innerText(), /Ada/);
    for (const page of [bo, cy]) assert.equal(await page.locator('.twist-hud, .ride-results').count(), 0, 'no rider list on another phone');
    if (round === 0) { await tv.screenshot({ path: `${shots}/dice-ride-tv-reveal-1280.png` }); await bo.screenshot({ path: `${shots}/dice-ride-phone-reveal-390.png` }); }
    state = await call('/' + code, host);
    if (state.lastTurn) break;
    await tv.locator('[data-action="advance"]').click();
    if ((await call('/' + code, host)).phase === 'score-break') await tv.locator('[data-action="advance"]').click();
  }
  await tv.setViewportSize({ width: 1920, height: 1080 });
  await tv.locator('[data-action="advance"]').click();
  await Promise.all([tv, ada].map(page => phase(page, 'finished')));
  await tv.screenshot({ path: `${shots}/dice-ride-tv-finished-1920.png` });
  for (const page of [tv, ada, bo, cy]) assert.deepEqual(page.errors, [], 'no page errors');
  console.log('Dice Rally bank or ride: five rounds through the real buttons; private, scored on the TV only after the reveal, and fits on every phone size.');
} finally {
  await browser.close();
}
