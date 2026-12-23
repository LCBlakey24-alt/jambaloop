// How to play is written steps everywhere (owner, 23 December 2026): the home page on a TV and on phones, a game chosen
// in a room, and the old ?guide=welcome link. No film and no voice is offered, and no film or voice file is asked for.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { launcherCopy } from '../public/home-launcher.js';
import { queuedSettings } from '../public/night-settings.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.SCREENSHOTS || 'browser-screenshots';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [], media = [];
const plain = html => html.replace(/<[^>]+>/g, '');

async function open(options) {
  const context = await browser.newContext(options), page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', asked => { const { pathname } = new URL(asked.url()); if (/\.(mp4|webm|vtt)$/.test(pathname) || /^\/audio\/(?!sfx\/|music\/)/.test(pathname)) media.push(pathname); });
  return { context, page };
}

/** The written steps, all on the screen, with the way out in focus and nothing to watch or listen to. */
async function readSteps(page, name, viewport, steps) {
  const dialog = page.locator('#dialog[open]');
  await dialog.locator('.site-guide-steps').waitFor();
  const lines = await dialog.locator('.site-guide-steps li').allInnerTexts();
  if (steps) assert.deepEqual(lines.map(line => line.trim()), steps.map(plain), name);
  assert.ok(lines.length >= 3 && lines.length <= 5, name + ' is short: ' + lines.length);
  assert.equal(await dialog.locator('video, audio, track, iframe').count(), 0, name + ' has no player');
  assert.doesNotMatch(await dialog.innerText(), /watch the (guide|film|video)|subtitles|voice|listen|read (it )?aloud/i, name);
  const done = dialog.locator('.site-guide-actions button');
  assert.ok(await done.evaluate(button => button === document.activeElement), name + ' starts on Got it');
  for (const target of [done, dialog.locator('.site-guide-steps li').last()]) {
    const box = await target.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= viewport.width + 1 && box.y >= 0 && box.y + box.height <= viewport.height + 1, name + ' fits ' + JSON.stringify(box));
  }
  await page.screenshot({ animations: 'disabled', path: `${output}/how-to-play-${name}.png` });
  return done;
}

try {
  for (const { name, viewport, phone, ...options } of [
    { name: 'tv', viewport: { width: 1280, height: 720 }, userAgent: 'JambaloopTV', phone: false },
    { name: 'phone', viewport: { width: 390, height: 844 }, phone: true },
    { name: 'small-phone', viewport: { width: 360, height: 640 }, phone: true, reducedMotion: 'reduce' },
  ]) {
    const { context, page } = await open({ viewport, isMobile: phone, hasTouch: phone, ...options });
    await page.goto(site, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.phone-home, .carousel-card, .game-tile');
    await page.locator('.brand-intro').waitFor({ state: 'detached' });
    const opener = page.locator((phone ? '.phone-home' : '.header') + ' [data-action="help"]');
    if (phone) await opener.tap(); else { await opener.focus(); await page.keyboard.press('Enter'); }
    const done = await readSteps(page, name, viewport);
    if (phone) await done.tap(); else await page.keyboard.press('Enter');
    await page.locator('#dialog[open]').waitFor({ state: 'hidden' });
    assert.ok(await opener.evaluate(button => button === document.activeElement), name + ' goes back to the button');
    await context.close();
    console.log('PASS', name, 'home page: short written steps, in and out with the', phone ? 'thumb' : 'remote');
  }

  const viewport = { width: 1280, height: 720 };
  const { context, page } = await open({ viewport });
  await page.goto(site + '/?guide=welcome');
  await readSteps(page, 'old-link', viewport);
  await page.goto(site + '/?guide=welcome&join=123456');
  await page.locator('#join-room-code').waitFor();
  assert.equal(await page.locator('.site-guide').count(), 0, 'a join link comes first');
  await context.close();

  // A game chosen in a room: the TV's How to play is that game's own steps, and choosing it plays nothing by itself.
  const made = await (await fetch(site + '/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(queuedSettings('classic', 'club')) })).json();
  const room = await open({ viewport });
  await room.context.addInitScript(({ code, key }) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: true })); localStorage.setItem('jambaloop-screen', 'tv'); }, { code: made.code, key: made.host });
  await room.page.goto(site + '/?tv');
  await room.page.locator('section.game').waitFor();
  assert.equal(await room.page.locator('video').count(), 0);
  await room.page.locator('.ready-tv [data-action="lobby-page"][data-page="more"]').click();
  await room.page.locator('[data-action="help"][data-mode="classic"]').first().click();
  await readSteps(room.page, 'room', viewport, launcherCopy('classic').steps);
  await room.context.close();

  assert.deepEqual(errors, []);
  assert.deepEqual(media, [], 'no film, caption or voice file was asked for');
  console.log('PASS the old guide link, a join link first, and a game\'s own steps in a room');
} finally { await browser.close(); }
