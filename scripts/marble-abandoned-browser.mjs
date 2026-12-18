// Abandoned Marble picks in real browsers (12 December 2026, docs/MARBLE_ABANDONED_PICKS_2026-12-12.md).
// One TV and phones on the starting grid. A phone leaves: after the reconnect window its row says Away and the
// TV frees it from the keyboard (focus is not lost). A new phone claims the freed marble. Another phone leaves
// and its pick is released on its own after the grace. The heat then starts with the phones still here.
//
// Run against a server started with a short grace, for example:
//   LONG_AWAY_MS=45000 PORT=32170 node server.js &
//   SITE=http://127.0.0.1:32170 LONG_AWAY_MS=45000 node scripts/marble-abandoned-browser.mjs
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32170';
const grace = Number(process.env.LONG_AWAY_MS || 120_000);
const reconnectWindow = 18_000;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const browsers = [];
const errors = [];

async function screen(phone) {
  // A browser each, so no page is a throttled background tab.
  const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-webgl']});
  browsers.push(browser);
  const context = await browser.newContext({viewport: phone ? {width: 390, height: 844} : {width: 1280, height: 720},
    isMobile: phone, hasTouch: phone, reducedMotion: 'reduce'});
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  return page;
}

async function join(invite, name, pick) {
  const page = await screen(true);
  await page.goto(invite);
  await page.locator('#join-name').fill(name);
  await page.locator('#join-room').tap();
  await page.locator('#picks').waitFor();
  const button = page.locator(`[data-pick="${pick}"]`);
  if (!await button.isVisible()) await page.locator('#next-picks').tap();
  await button.tap();
  await page.locator(`[data-pick="${pick}"][aria-pressed="true"]`).waitFor();
  return page;
}

const row = (page, name) => page.locator('#rankings li', {hasText: name});

try {
  const tv = await screen(false);
  await tv.goto(new URL('/marble-preview/room.html?host=1', site).href);
  await tv.waitForFunction(() => /\d{6}/.test(document.querySelector('#code')?.textContent));
  await tv.locator('#invite').waitFor();
  const invite = new URL(await tv.locator('#invite').getAttribute('href'), site);
  const local = new URL(invite.pathname + invite.search, site).href;

  const nora = await join(local, 'Nora', 0); // first to join: the captain
  const jules = await join(local, 'Jules', 1);
  const rio = await join(local, 'Rio', 2);
  await tv.waitForFunction(() => document.querySelectorAll('#rankings li').length === 3);
  assert.equal(await tv.locator('.free-pick:visible').count(), 0, 'no Free button while every phone is here');

  // Jules's phone goes (the page is left, so it stops asking).
  await jules.goto('about:blank');
  await wait(reconnectWindow + 4000);
  await row(tv, 'Jules').locator('small', {hasText: 'Away'}).waitFor({timeout: 5000});
  await tv.waitForFunction(() => document.querySelector('#status').textContent.includes('Jules’s phone is away.'));
  // A portrait phone keeps to its own pick and hides the grid list, so the captain's Free button appears only
  // where the list is shown (TV, tablet). The server's authorisation is covered by marble-abandoned-picks.test.js.
  assert.equal(await rio.locator('.free-pick:visible').count(), 0, 'no Free button on an ordinary phone');
  if (process.env.SCREENSHOT_DIR) await tv.screenshot({path: process.env.SCREENSHOT_DIR + '/marble-away-pick-tv.png'});
  const free = row(tv, 'Jules').locator('.free-pick');
  assert.equal(await free.getAttribute('aria-label'), 'Free Jules’s marble');
  const box = await free.boundingBox();
  assert.ok(box && box.x + box.width <= 1281, 'the Free button fits the TV row');
  await free.focus();
  await tv.keyboard.press('Enter');
  await tv.waitForFunction(() => ![...document.querySelectorAll('#rankings li')].some(li => li.textContent.includes('Jules')));
  assert.equal(await tv.evaluate(() => document.activeElement?.id), 'start', 'focus moves to Start, not to the page');
  console.log('Jules’s marble freed from the TV keyboard; focus on Start.');

  // The freed marble is available on the phones, and a new phone claims it.
  await rio.waitForFunction(() => {
    const button = document.querySelector('[data-pick="1"]');
    return button && button.querySelector('small').textContent === 'Available';
  });
  const kit = await join(local, 'Kit', 1);
  await row(tv, 'Kit').waitFor();
  console.log('Kit claimed the freed marble.');

  // Jules comes back: still in the room, no marble, free to pick another.
  await jules.goto(local);
  await jules.locator('#pick-panel:not([hidden])').waitFor();
  await jules.waitForFunction(() => document.querySelector('#status').textContent === 'Choose a marble to join the grid.');
  assert.ok(await jules.locator('[data-pick="1"]').isDisabled(), 'Kit’s marble is taken');
  await jules.goto('about:blank');

  // Rio leaves; after the grace the pick goes without anyone pressing anything.
  await rio.goto('about:blank');
  await tv.waitForFunction(() => ![...document.querySelectorAll('#rankings li')].some(li => li.textContent.includes('Rio')),
    null, {timeout: grace + 15_000, polling: 500});
  console.log('Rio’s pick released after the grace.');
  assert.deepEqual(await tv.locator('#rankings li b').allInnerTexts(), ['Nora', 'Kit']);
  assert.ok(await tv.locator('#start').isEnabled());
  await tv.locator('#start').click();
  await tv.waitForFunction(() => document.querySelector('main').dataset.phase === 'racing');
  for (const phone of [nora, kit]) await phone.locator('#phone-lane:not([hidden])').waitFor({timeout: 8000});
  assert.equal(await tv.locator('.free-pick:visible').count(), 0, 'no Free buttons once the heat is on');
  assert.deepEqual(errors, [], 'no page errors');
  console.log('The heat started with Nora and Kit; no page errors.');
} finally {
  for (const browser of browsers) await browser.close();
}
