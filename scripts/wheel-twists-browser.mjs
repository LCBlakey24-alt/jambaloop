// Spin the Wheel's twists (6 December 2026), through a whole game in real browsers: a TV and three phones.
// Start the server with TEST_WHEEL_TWISTS=double,straight,steal,danger,steal so every twist appears in five spins
// (without it the draw is random and the per-twist checks below are skipped).
// Checks: the TV lists the four twists before the first spin; whoever's turn it is spins without scrolling at 320×568,
// 390×844 and 844×390; the landed twist appears on the TV and every phone, or no card at all for Straight (no animation when motion is reduced);
// Steal and Danger are explained on the TV after the reveal and never as a list on a phone; a phone's own outcome
// line is its own (at most one phone is told it stole); no phone scrolls sideways. Screenshots in browser-screenshots/.
// Pass on Danger (owner, 6 December 2026): only a Danger question shows a Pass button, at least 44px tall and inside
// the 320px and 390px phones; Ada passes, Bo passes then answers instead, and after the reveal only the TV says who
// passed.
// Run against a server: SITE=http://127.0.0.1:32032 CHROME_BIN=… node scripts/wheel-twists-browser.mjs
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
// Screen entrances and the reveal's curtain finish before a screenshot (endless loops do not count).
const calm = page => page.waitForFunction(() => document.getAnimations().every(animation => animation.playState !== 'running'
  || animation.effect?.getComputedTiming().iterations === Infinity), null, { timeout: 10000 }).catch(() => {});
const phase = (page, name) => page.locator(`.game[data-phase="${name}"]`).waitFor({ timeout: 15000 });
const names = { double: /Double/, straight: /Straight/, steal: /Steal/, danger: /Danger/ };

try {
  await mkdir(shots, { recursive: true });
  const { code, host } = await call('', undefined, { mode: 'wheel', category: 'mixed', count: 5, seconds: 0, format: 'choice' });
  const keys = [];
  for (const name of ['Ada', 'Bo', 'Cy']) keys.push((await call('/' + code + '/join', undefined, { name })).key);
  const tv = await screen(code, host, true, { width: 1280, height: 720 });
  const ada = await screen(code, keys[0], false, { width: 320, height: 568 });
  const bo = await screen(code, keys[1], false, { width: 390, height: 844 }, 'reduce');
  const cy = await screen(code, keys[2], false, { width: 844, height: 390 });
  const phones = [ada, bo, cy];
  let state = await call('/' + code, host);
  assert.match(await tv.locator('.ready-how').evaluate(el => el.textContent), /a twist: Double, Steal, Danger or Straight/i, 'the TV lobby names the twists');
  await call('/' + code + '/advance', host, { game: state.game, phase: state.phase, index: state.index, lobbyVersion: state.lobbyVersion });
  const seen = new Set();
  for (let round = 0; ; round++) {
    await Promise.all([tv, ...phones].map(page => phase(page, 'ready')));
    // The TV teaches the four twists before the first spin; the phones keep one action (the spinner's).
    assert.equal(await tv.locator('.twist-legend li').count(), round ? 0 : 4, 'the TV lists all four twists before the first spin only');
    for (const page of phones) assert.equal(await page.locator('.twist-legend').count(), 0, 'phones stay on their one action');
    const turns = await Promise.all(keys.map(async key => (await call('/' + code, key)).wheelTurn.mine));
    const spinner = phones[turns.indexOf('now')];
    assert.ok(spinner, 'one phone is asked to spin');
    const usual = spinner.viewportSize();
    const spin = spinner.locator('[data-action="roll"]');
    for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 568, height: 320 }, { width: 320, height: 568 }]) {
      await spinner.setViewportSize(viewport); await settle(spinner);
      assert.ok(await spin.evaluate(button => {
        const box = button.getBoundingClientRect();
        return box.width >= 44 && box.height >= 44 && box.top >= 0 && box.bottom <= innerHeight + 1
          && button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
      }), `the spinner spins without scrolling at ${viewport.width}×${viewport.height}`);
      await noSideScroll(spinner, 'ready ' + viewport.width);
    }
    await spinner.setViewportSize(usual); await settle(spinner);
    if (round === 0) { await calm(tv); await tv.screenshot({ path: `${shots}/wheel-twists-tv-legend-1280.png` }); }
    // The topic and twist are uncovered when the wheel stops. Bo prefers reduced motion: they do not zoom in.
    const reduced = bo.waitForFunction(() => {
      const result = document.querySelector('.wheel-turn[data-landed] .wheel-result');
      return result?.querySelector('.twist-card') && getComputedStyle(result).animationName;
    }, null, { timeout: 20000 }).then(result => result.jsonValue());
    const landing = tv.locator('.wheel-turn[data-landed] .twist-card').waitFor({ timeout: 20000 });
    await spin.tap();
    assert.equal(await reduced, 'none', 'no landing animation when motion is reduced');
    await landing;
    await Promise.all([tv, ...phones].map(page => phase(page, 'question')));
    state = await call('/' + code, host);
    const twist = state.twist?.twist;
    assert.ok(names[twist], 'the server chose a twist: ' + twist);
    const firstOfKind = !seen.has(twist);
    seen.add(twist);
    // Straight changes nothing, so its question carries no card.
    for (const page of [tv, ...phones]) {
      if (twist === 'straight') assert.equal(await page.locator('.twist-card').count(), 0, 'a straight question has no twist card');
      else assert.match(await page.locator('.twist-card').innerText(), names[twist], 'every screen shows the landed twist');
    }
    if (twist === 'danger') assert.match(await ada.locator('.twist-card').innerText(), /wrong answer costs/i);
    if (round === 0) { await ada.screenshot({ path: `${shots}/wheel-twists-captain-question-320.png` }); await cy.screenshot({ path: `${shots}/wheel-twists-question-landscape-844.png` }); }
    // Pass on Danger: the button is there on a Danger question only, and fits each phone.
    for (const page of phones) assert.equal(await page.locator('[data-action="danger-pass"]').count(), twist === 'danger' ? 1 : 0, 'Pass only on Danger');
    assert.equal(await tv.locator('[data-action="danger-pass"]').count(), 0, 'never on the TV');
    if (twist === 'danger') {
      await ada.screenshot({ path: `${shots}/danger-pass-phone-320.png` });
      for (const [page, label] of [[ada, '320'], [bo, '390'], [cy, '844']]) {
        const passButton = page.locator('[data-action="danger-pass"]');
        await passButton.scrollIntoViewIfNeeded();
        assert.ok(await passButton.evaluate(button => {
          const box = button.getBoundingClientRect();
          return box.height >= 44 && box.left >= 0 && box.right <= innerWidth + 1 && box.top >= 0 && box.bottom <= innerHeight + 1
            && button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }), `Pass fits and can be tapped at ${label}`);
        assert.match(await passButton.innerText(), /^Pass/);
        await noSideScroll(page, 'danger pass ' + label);
      }
      await bo.screenshot({ path: `${shots}/danger-pass-phone-390.png` });
      // Ada passes and stays passed; Bo passes, then answers instead.
      await ada.locator('[data-action="danger-pass"]').tap();
      await ada.locator('[data-action="danger-pass"][aria-pressed="true"]').waitFor({ timeout: 5000 });
      assert.match(await ada.locator('.player-answer-feedback').innerText(), /You passed/);
      assert.equal(await ada.locator('.answers button:not([disabled])').count() > 0, true, 'Ada can still answer instead');
      await bo.locator('[data-action="danger-pass"]').tap();
      await bo.locator('[data-action="danger-pass"][aria-pressed="true"]').waitFor({ timeout: 5000 });
      await ada.screenshot({ path: `${shots}/danger-pass-passed-320.png` });
      const tvNow = await call('/' + code, host);
      assert.ok(!JSON.stringify(tvNow).includes('passed'), 'the TV is not told who passed before the reveal');
    }
    // Different answers in a fixed order, so a Steal has a fastest right answer most of the time.
    for (const [index, page] of phones.entries()) {
      if (twist === 'danger' && page === ada) continue;
      const buttons = page.locator('.answers button:not([disabled])');
      await buttons.nth(Math.min(index, await buttons.count() - 1)).tap();
      await page.locator('.answers button[disabled], .answers [aria-pressed="true"], .answer-locked, .player-feedback').first().waitFor({ timeout: 5000 }).catch(() => {});
    }
    for (const page of phones) await noSideScroll(page, 'question');
    state = await call('/' + code, host);
    if (state.phase === 'question') await tv.locator('[data-action="advance"]').click();
    await Promise.all([tv, ...phones].map(page => phase(page, 'reveal')));
    for (const page of phones) assert.equal(await page.locator('.twist-hud').count(), 0, 'the twist summary stays on the TV');
    if (twist === 'danger') {
      assert.equal(await bo.locator('[data-action="danger-pass"]').count(), 0, 'no Pass once the question closes');
      // Phones hold their verdict while the TV plays its drum-roll, then say it.
      await ada.waitForFunction(() => /You passed/.test(document.querySelector('.player-answer-feedback')?.innerText ?? ''), null, { timeout: 15000 });
      await tv.locator('.twist-hud').waitFor();
      assert.match(await tv.locator('.twist-hud').innerText(), /1 player passed/);
      assert.equal(await tv.locator('.lock-stamp[data-verdict="passed"]').count(), 1, 'the TV marks the one pass after the reveal');
    }
    if (twist === 'steal' || twist === 'danger') {
      await tv.locator('.twist-hud').waitFor();
      assert.match(await tv.locator('.twist-hud').innerText(), twist === 'steal' ? /STEAL/ : /DANGER/);
      const stole = (await Promise.all(phones.map(page => page.locator('.twist-outcome.is-good').count()))).reduce((a, b) => a + b, 0);
      assert.ok(stole <= 1, 'at most one phone is told it stole');
      await calm(tv);
      if (twist === 'steal' && firstOfKind) await tv.screenshot({ path: `${shots}/wheel-twists-tv-steal-1280.png` });
      if (twist === 'danger') { await tv.screenshot({ path: `${shots}/wheel-twists-tv-danger-1280.png` }); await bo.screenshot({ path: `${shots}/wheel-twists-phone-danger-390.png` }); }
    } else {
      assert.equal(await tv.locator('.twist-hud').count(), 0, 'Double and Straight need no summary');
      for (const page of phones) assert.equal(await page.locator('.twist-outcome').count(), 0);
    }
    state = await call('/' + code, host);
    if (state.lastTurn) break;
    await tv.locator('[data-action="advance"]').click();
    if ((await call('/' + code, host)).phase === 'score-break') await tv.locator('[data-action="advance"]').click();
  }
  if (process.env.TEST_WHEEL_TWISTS) assert.equal(seen.size, 4, 'all four twists appeared: ' + [...seen]);
  await tv.setViewportSize({ width: 1920, height: 1080 });
  await tv.locator('[data-action="advance"]').click();
  await Promise.all([tv, ada].map(page => phase(page, 'finished')));
  await tv.screenshot({ path: `${shots}/wheel-twists-tv-finished-1920.png` });
  for (const page of [tv, ...phones]) assert.deepEqual(page.errors, [], 'no page errors');
  console.log(`Spin the Wheel twists: five spins (${[...seen].join(', ')}); the TV teaches and explains them, every phone sees the landed twist, and the spinner's button fits on every phone size.`);
} finally {
  await browser.close();
}
