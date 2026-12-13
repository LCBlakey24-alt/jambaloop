// "Report a problem" for invited testers (13 December 2026). Opens the form from the phone home (320×568), from How to
// play in phone landscape, from a phone's room safety panel with the room's game filled in, from How to play on a TV
// at 1280×720 driven with a Fire TV remote, and from the Help page. Each send must show the thanks message; a send while
// offline must keep the answers for a retry. Four reports are sent in all, within the server's five-per-ten-minutes
// limit for one address (set FEEDBACK_PER_10_MINUTES on the server to run this more often against one server).
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const tvAgent = 'Mozilla/5.0 (Linux; Android 9; AFTSSS Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 JambaloopTV/1.2';
const phoneAgent = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
await mkdir('browser-screenshots', { recursive: true });
const errors = [];
const watch = (page, label) => { page.on('pageerror', error => errors.push(label + ': ' + error.message)); return page; };
const phone = size => ({ viewport: size, isMobile: true, hasTouch: true, userAgent: phoneAgent });
const dialog = page => page.locator('dialog.tester-feedback-dialog[open]');
const PRIVACY = 'Please don’t include names, contact details or room codes.';

// Nothing sticks out sideways, every control is on screen horizontally and big enough to tap.
async function checkFit(page, label) {
  // Let the dialog's opening animation (studio.css) finish before measuring.
  await dialog(page).evaluate(element => Promise.all(element.getAnimations({ subtree: true }).map(animation => animation.finished.catch(() => {}))));
  const fit = await dialog(page).evaluate(element => {
    const box = element.getBoundingClientRect();
    const controls = [...element.querySelectorAll('select, textarea, button, .feedback-pill span')].filter(item => item.getBoundingClientRect().height > 0);
    return {
      inside: box.left >= 0 && box.right <= innerWidth + 0.5 && box.top >= 0 && box.bottom <= innerHeight + 0.5,
      sideways: element.scrollWidth - element.clientWidth,
      pageWide: document.scrollingElement.scrollWidth - innerWidth,
      clipped: controls.filter(item => { const r = item.getBoundingClientRect(); return r.left < box.left - 0.5 || r.right > box.right + 0.5; }).map(item => item.textContent.trim() || item.name),
      small: controls.filter(item => item.getBoundingClientRect().height < 44 && !item.matches('.feedback-close')).map(item => item.textContent.trim() || item.name),
      tinyText: [...element.querySelectorAll('p, label, legend, small, span, button')].filter(item => item.getBoundingClientRect().height > 0 && parseFloat(getComputedStyle(item).fontSize) < 12).map(item => item.textContent.trim().slice(0, 30)),
    };
  });
  assert.deepEqual(fit, { inside: true, sideways: 0, pageWide: 0, clipped: [], small: [], tinyText: [] }, label + ' fits: ' + JSON.stringify(fit));
}

async function fillAndSend(page, { game, playAgain, tap = false }) {
  const form = dialog(page);
  if (game) await form.locator('select[name="game"]').selectOption(game);
  await form.locator('textarea[name="didWhat"]').fill('Pressed Start on the TV.');
  await form.locator('textarea[name="whatHappened"]').fill('My phone stayed on the lobby. Room 482913, email me at sam@example.com');
  if (playAgain) await form.locator(`input[name="playAgain"][value="${playAgain}"]`).check();
  const send = form.locator('button[type="submit"]');
  if (tap) await send.tap(); else await send.click();
  await form.locator('[data-feedback-thanks]').waitFor({ timeout: 10000 });
  assert.match(await form.locator('[data-feedback-thanks]').innerText(), /Thank you\. Your report has been sent\./);
}

try {
  // 1. A phone at 320×568: the home's link opens the form; empty answers are explained; offline keeps the text.
  {
    const context = await browser.newContext(phone({ width: 320, height: 568 }));
    const page = watch(await context.newPage(), 'phone 320');
    await page.goto(site, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-home #home-room-code').waitFor({ timeout: 15000 });
    await page.locator('.brand-intro').waitFor({ state: 'detached', timeout: 8000 });
    const link = page.locator('.phone-home [data-action="report-problem"]');
    assert.equal(await link.innerText(), 'Report a problem');
    await link.tap();
    await dialog(page).waitFor({ timeout: 10000 });
    await page.evaluate(() => document.fonts.ready);
    assert.ok((await dialog(page).innerText()).includes(PRIVACY), 'the form says not to include names, contact details or room codes');
    assert.equal(await page.evaluate(() => document.activeElement?.name), 'game', 'the form starts on the first question');
    assert.equal(await dialog(page).locator('select[name="game"]').inputValue(), '', 'no game is guessed outside a room');
    assert.equal(await dialog(page).locator('input[name="device"]:checked').getAttribute('value'), 'phone', 'the device is guessed');
    assert.equal(await dialog(page).locator('input[type="file"], img, input[name="name"], input[name="code"]').count(), 0);
    await checkFit(page, 'phone 320×568');
    await page.screenshot({ path: 'browser-screenshots/tester-feedback-phone-320.png' });
    await dialog(page).locator('button[type="submit"]').tap();
    assert.equal(await dialog(page).locator('[data-feedback-error]').innerText(), 'Choose which game it was.');
    assert.equal(await page.evaluate(() => document.activeElement?.name), 'game');

    // Offline: the send fails, the form says so and keeps every answer.
    await dialog(page).locator('select[name="game"]').selectOption('bank');
    await dialog(page).locator('textarea[name="didWhat"]').fill('Pressed Higher.');
    await dialog(page).locator('textarea[name="whatHappened"]').fill('The card did not turn.');
    await context.setOffline(true);
    await dialog(page).locator('button[type="submit"]').tap();
    await page.waitForFunction(() => document.querySelector('[data-feedback-error]')?.textContent.includes('still here'));
    assert.equal(await dialog(page).locator('textarea[name="whatHappened"]').inputValue(), 'The card did not turn.');
    assert.equal(await dialog(page).locator('button[type="submit"]').isEnabled(), true);
    // Closing and opening again also keeps the draft.
    await dialog(page).locator('[data-feedback-close].feedback-close').tap();
    await dialog(page).waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.action), 'report-problem', 'focus goes back to the link');
    await context.setOffline(false);
    await link.tap();
    await dialog(page).waitFor();
    assert.equal(await dialog(page).locator('textarea[name="didWhat"]').inputValue(), 'Pressed Higher.');
    assert.equal(await dialog(page).locator('select[name="game"]').inputValue(), 'bank');
    await fillAndSend(page, { playAgain: 'maybe', tap: true });
    await page.screenshot({ path: 'browser-screenshots/tester-feedback-phone-thanks.png' });
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Close', 'the thanks message focuses Close');
    await dialog(page).locator('[data-feedback-again]').tap();
    assert.equal(await dialog(page).locator('textarea[name="didWhat"]').inputValue(), '', 'a sent report is not kept as a draft');
    await context.close();
  }

  // 2. Phone landscape: How to play → Report a problem; the form fits sideways and scrolls inside its panel.
  for (const size of [{ width: 568, height: 320 }, { width: 844, height: 390 }]) {
    const context = await browser.newContext(phone(size));
    const page = watch(await context.newPage(), 'phone ' + size.width);
    await page.goto(site, { waitUntil: 'domcontentloaded' });
    await page.locator('.brand-intro').waitFor({ state: 'detached', timeout: 8000 });
    // In landscape the home has no spare line, so Report a problem is under How to play.
    assert.equal(await page.locator('.phone-home [data-action="report-problem"]').isVisible(), false);
    await page.locator('.phone-home [data-action="help"]').tap();
    await page.locator('#dialog[open] footer [data-action="report-problem"]').tap();
    await dialog(page).waitFor({ timeout: 10000 });
    await checkFit(page, `phone ${size.width}×${size.height}`);
    await dialog(page).locator('button[type="submit"]').scrollIntoViewIfNeeded();
    assert.ok(await dialog(page).locator('button[type="submit"]').isVisible());
    await page.screenshot({ path: `browser-screenshots/tester-feedback-phone-${size.width}x${size.height}.png` });
    await context.close();
  }

  // 3. A phone in a room: Report → Report a problem opens the form with the room's game chosen.
  {
    const api = await browser.newContext();
    const created = await api.request.post(site + '/api/rooms', { data: { mode: 'classic', category: 'mixed', count: 5, seconds: 20, format: 'choice' } });
    assert.ok(created.ok(), 'room: ' + created.status());
    const room = await created.json();
    const context = await browser.newContext(phone({ width: 390, height: 844 }));
    const page = watch(await context.newPage(), 'phone in room');
    await page.goto(site, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-home #home-room-code').waitFor({ timeout: 15000 });
    await page.locator('.brand-intro').waitFor({ state: 'detached', timeout: 8000 });
    await page.locator('#home-room-code').fill(room.code);
    await page.locator('#home-player-name').fill('Ada');
    await page.locator('#home-join-form [type="submit"]').tap();
    await page.locator('.phone-lobby').waitFor({ timeout: 15000 });
    await page.locator('.game-top [data-action="room-safety"]').tap();
    const problem = page.locator('dialog.room-safety-panel [data-action="report-problem"]');
    await problem.waitFor({ timeout: 10000 });
    await problem.tap();
    await dialog(page).waitFor({ timeout: 10000 });
    assert.equal(await page.locator('dialog.room-safety-panel').count(), 0, 'the safety panel closes behind it');
    assert.equal(await dialog(page).locator('select[name="game"]').inputValue(), 'classic', 'the room’s game is filled in');
    await checkFit(page, 'phone in a room');
    await fillAndSend(page, { tap: true });
    await dialog(page).locator('[data-feedback-close].feedback-primary').tap();
    await dialog(page).waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.action), 'room-safety', 'focus returns to the Report button');
    assert.ok(await page.locator('.phone-lobby').isVisible(), 'the player is still in the room');
    await context.close();
    await api.close();
  }

  // 4. The TV at 1280×720 with a Fire TV remote: How to play → Report a problem, D-pad focus stays in the form, OK sends.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, userAgent: tvAgent });
    const page = watch(await context.newPage(), 'tv');
    const press = async key => { await page.keyboard.press(key); await page.waitForTimeout(80); };
    await page.goto(site + '/');
    await page.locator('.carousel-card[aria-current="true"]').waitFor({ timeout: 15000 });
    await page.locator('.brand-intro').waitFor({ state: 'detached', timeout: 8000 });
    assert.ok(await page.evaluate(() => document.documentElement.classList.contains('tv-screen')), 'the Fire TV is the TV');
    // How to play (in the header) → Report a problem, beside Help and support at the foot of the guide.
    await page.locator('.header [data-action="help"]').focus();
    await press('Enter');
    const guideLink = page.locator('#dialog[open] footer [data-action="report-problem"]');
    await guideLink.waitFor({ timeout: 10000 });
    await guideLink.focus();
    await press('Enter');
    await dialog(page).waitFor({ timeout: 10000 });
    await page.evaluate(() => document.fonts.ready);
    await checkFit(page, 'TV 1280×720');
    const room = await dialog(page).evaluate(element => element.scrollHeight - element.clientHeight);
    assert.ok(room <= 2, 'the whole form fits on the TV without scrolling: ' + room);
    assert.equal(await dialog(page).locator('input[name="device"]:checked').getAttribute('value'), 'tv');
    const where = () => page.evaluate(() => {
      const element = document.activeElement;
      return { inDialog: Boolean(element?.closest('dialog.tester-feedback-dialog')), name: element?.name || element?.textContent.trim() };
    });
    // The arrows move only between the form's controls and reach the choices, both text boxes and Send. Each route
    // is checked by pressing until the target is reached (within a few presses), so small font differences between
    // browsers don't change the result.
    const seen = new Set();
    const pressUntil = async (key, name, most = 6) => {
      for (let i = 0; i < most; i += 1) {
        await press(key);
        const now = await where();
        assert.ok(now.inDialog, 'the remote stays in the form after ' + key);
        seen.add(now.name);
        if ([].concat(name).includes(now.name)) return now.name;
      }
      assert.fail(`${key} reaches ${name} within ${most} presses: ${[...seen]}`);
    };
    // The buttons row: Down lands on Send or Cancel depending on exact layout; either way Left/Right reach both.
    if (await pressUntil('ArrowDown', ['Send report', 'Cancel'], 8) === 'Cancel') await pressUntil('ArrowLeft', 'Send report', 1);
    await pressUntil('ArrowUp', 'device');
    if (await pressUntil('ArrowDown', ['Send report', 'Cancel'], 8) === 'Send report') await pressUntil('ArrowRight', 'Cancel', 1);
    await pressUntil('ArrowRight', 'whatHappened', 1); // straight across from Cancel to the text boxes
    await pressUntil('ArrowUp', 'didWhat', 2);
    await pressUntil('ArrowDown', 'whatHappened', 2);
    for (const name of ['device', 'whatHappened', 'didWhat', 'Send report']) assert.ok(seen.has(name), `the remote reaches ${name}: ${[...seen]}`);
    // Left and right on a choice change the choice (native radio keys), as on any TV form.
    await dialog(page).locator('input[name="playAgain"][value="yes"]').focus();
    await page.keyboard.press(' ');
    await press('ArrowRight');
    assert.equal(await dialog(page).locator('input[name="playAgain"]:checked').getAttribute('value'), 'maybe');
    await dialog(page).locator('select[name="game"]').selectOption('soclose');
    await dialog(page).locator('textarea[name="didWhat"]').fill('Scrolled the wheel on my phone.');
    // Typed key by key: nothing behind the form (the guide's film keys, the remote helper) takes the keys.
    await dialog(page).locator('textarea[name="whatHappened"]').focus();
    await page.keyboard.type('The TV kept the old number. ');
    assert.equal(await dialog(page).locator('textarea[name="whatHappened"]').inputValue(), 'The TV kept the old number. ');
    await page.screenshot({ path: 'browser-screenshots/tester-feedback-tv.png' });
    await dialog(page).locator('button[type="submit"]').focus();
    await press('Enter');
    await dialog(page).locator('[data-feedback-thanks]').waitFor({ timeout: 10000 });
    assert.match(await dialog(page).innerText(), /Thank you\. Your report has been sent\./);
    assert.equal((await where()).name, 'Close');
    await press('Enter');
    await dialog(page).waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => document.activeElement?.closest('#dialog[open] footer')?.querySelector('[data-action="report-problem"]') === document.activeElement), true, 'focus returns to the guide’s link');
    await context.close();
  }

  // 5. The Help page on a laptop: Report a problem in the contact section.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = watch(await context.newPage(), 'help page');
    await page.goto(site + '/support#contact');
    const button = page.locator('#contact [data-report-problem]');
    await button.waitFor({ state: 'visible', timeout: 10000 });
    await button.click();
    await dialog(page).waitFor({ timeout: 10000 });
    assert.ok((await dialog(page).innerText()).includes(PRIVACY));
    assert.equal(await dialog(page).locator('input[name="device"]:checked').getAttribute('value'), 'laptop');
    await checkFit(page, 'Help page');
    await fillAndSend(page, { game: 'home', playAgain: 'yes' });
    await page.screenshot({ path: 'browser-screenshots/tester-feedback-help.png' });
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'detached' });
    await context.close();
  }

  assert.deepEqual(errors, [], 'no page errors');
  console.log('Tester feedback: phone 320 portrait, phone landscape, in-room prefill, Fire TV remote at 1280×720 and the Help page all passed.');
} finally {
  await browser.close();
}
