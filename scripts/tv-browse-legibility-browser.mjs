// The TV reading floor on the browsing screens (owner-approved, 10 December 2026). In-game TV text is raised to a
// height-relative floor by public/tv-legibility.js (16px at 720p, 24px at 1080p), but the home screen and the room
// lobby were not: at 1280x720 and 1920x1080 their nav, tabs, carousel captions, lobby summary lines, "JOIN ON YOUR
// PHONE" and Game Night panel sat at 9-20px. public/tv-browse.css redesigns their type scale for a TV only.
// This walks a TV through every browsing screen at both TV sizes and checks:
//   - every line of text on screen is at least the floor (tvTextFloor), headings above it;
//   - nothing scrolls sideways, the lobby does not scroll at all, and the controls a host needs are whole,
//     on the screen and not covered;
//   - the same screens on a laptop (not a TV) keep their own sizes.
//   CHROME_BIN=... SITE=http://127.0.0.1:PORT node scripts/tv-browse-legibility-browser.mjs [--report]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { partySettings } from '../public/game-night.js';
import { queuedSettings } from '../public/night-settings.js';
import { homeLauncherModes } from '../public/home-launcher.js';
<<<<<<< HEAD
import { openMore, playWithSettings, settingsPage, showShelf } from './settings-helpers.mjs';
=======
import { openMore, playWithSettings, settingsPage } from './settings-helpers.mjs';
import { voicesOn } from '../public/voices.js';
>>>>>>> claude/question-only

const origin = new URL(process.env.SITE || 'http://127.0.0.1:32000');
const site = origin.origin;
assert.ok(origin.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)
  && !origin.username && !origin.password && origin.pathname === '/' && !origin.search && !origin.hash,
  'TV browse rehearsal must target a local HTTP server without credentials, path, query or fragment');
const started = Date.now();
const output = process.env.TV_BROWSE_SCREENSHOTS || 'browser-screenshots/tv-browse';
const report = process.argv.includes('--report');
const sizes = [[1280, 720], [1920, 1080]];
// ONLY=home or ONLY=lobby runs one half (while working on it).
const only = process.env.ONLY;
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const api = async (path, body, key) => {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
};
const problems = [];
const table = [];
const errors = [];

/** Every visible line of text under `root`: its size against the floor, and what is cut, covered or scrolls. */
const inspect = (page, { root, controls = [], noScroll = false }) => page.evaluate(({ root, controls, noScroll }) => {
  const floor = Math.round(Math.max(16, Math.min(40, innerHeight * 0.022)));
  const out = [];
  const label = element => (String(element.className || element.tagName).split(' ')[0] || element.tagName) + ' "' + element.textContent.trim().replace(/\s+/g, ' ').slice(0, 36) + '"';
  const ownText = element => [...element.childNodes].some(node => node.nodeType === 3 && node.textContent.trim());
  const shown = element => {
    const box = element.getBoundingClientRect(); const style = getComputedStyle(element);
    if (box.width < 2 || box.height < 2 || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
    if (element.closest('svg, canvas, .sr-only, [hidden], [aria-hidden="true"], dialog:not([open])')) return false;
    if (box.bottom <= 0 || box.top >= innerHeight || box.right <= 0 || box.left >= innerWidth) return false;
    // Text moved wholly outside a box that clips it (a summary line that did not fit) is absent, not small.
    for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
      const clip = getComputedStyle(node);
      if (![clip.overflowX, clip.overflowY].some(value => value !== 'visible')) continue;
      const edge = node.getBoundingClientRect();
      if (box.top >= edge.bottom - 1 || box.bottom <= edge.top + 1 || box.left >= edge.right - 1 || box.right <= edge.left + 1) return false;
    }
    return true;
  };
  let smallest = Infinity, count = 0, under = 0;
  for (const element of document.querySelectorAll(root.split(',').map(part => part.trim() + ' *').join(', '))) {
    if (!ownText(element) || !shown(element)) continue;
    const size = parseFloat(getComputedStyle(element).fontSize);
    count++; smallest = Math.min(smallest, size);
    if (size < floor - 0.05) { under++; out.push(`${Math.round(size * 10) / 10}px under the ${floor}px floor: ${label(element)}`); }
    // A line is whole or absent: nothing that does not scroll slices it (a line trimmed with … inside its own
    // box is whole). The screen's edge counts too.
    const box = element.getBoundingClientRect();
    if (box.bottom > innerHeight + 2 || box.right > innerWidth + 2) out.push('cut by the screen edge: ' + label(element));
    for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
      const clip = getComputedStyle(node);
      if (![clip.overflowX, clip.overflowY].some(value => value === 'hidden' || value === 'clip')) continue;
      if ([clip.overflowX, clip.overflowY].some(value => value === 'auto' || value === 'scroll')) break;
      const edge = node.getBoundingClientRect();
      const over = Math.max(box.bottom - edge.bottom, edge.top - box.top, box.right - edge.right, edge.left - box.left);
      if (over > 2) { out.push(`cut (${Math.round(over)}px) by ${String(node.className).split(' ')[0] || node.tagName}: ${label(element)}`); break; }
    }
  }
  // Headings read as headings: above the body floor.
  for (const heading of document.querySelectorAll(root.split(',').map(part => part.trim() + ' :is(h1, h2)').join(', '))) {
    if (!shown(heading)) continue;
    const size = parseFloat(getComputedStyle(heading).fontSize);
    if (size < floor * 1.25 - 0.05) out.push(`heading only ${Math.round(size * 10) / 10}px: ${label(heading)}`);
  }
  if (document.scrollingElement.scrollWidth > innerWidth + 1) out.push('the page scrolls sideways');
  if (noScroll && document.scrollingElement.scrollHeight > innerHeight + 1) out.push('the page scrolls');
  for (const selector of controls) {
    const element = [...document.querySelectorAll(selector)].find(shown);
    if (!element) { out.push('missing or hidden: ' + selector); continue; }
    const box = element.getBoundingClientRect();
    if (box.top < -1 || box.left < -1 || box.bottom > innerHeight + 1 || box.right > innerWidth + 1) { out.push('off the screen: ' + selector); continue; }
    // Whole inside anything that clips it.
    for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
      const clip = getComputedStyle(node);
      if (node.matches('.players') || ![clip.overflowX, clip.overflowY].some(value => value !== 'visible')) continue;
      const edge = node.getBoundingClientRect();
      const over = Math.max(box.bottom - edge.bottom, edge.top - box.top, box.right - edge.right, edge.left - box.left);
      if (over > 2) { out.push(`cut off (${Math.round(over)}px): ${selector}`); break; }
    }
    if (element.matches('button, a[href], select, input')) {
      const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
      const points = [[box.left + 4, cy], [box.right - 4, cy], [cx, box.top + 4], [cx, box.bottom - 4], [cx, cy]];
      if (!points.every(([x, y]) => element.contains(document.elementFromPoint(x, y)))) out.push('covered: ' + selector);
    }
  }
  return { floor, count, under, smallest, found: out };
}, { root, controls, noScroll });

async function check(page, name, width, height, options) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);
  const result = await inspect(page, options);
  table.push(`${name.padEnd(22)} ${width}x${height}  floor ${result.floor}px  smallest ${result.smallest}px  under ${result.under}/${result.count}`);
  if (report) console.log(table.at(-1) + (result.found.length ? '\n   ' + result.found.join('\n   ') : ''));
  if (result.found.length) problems.push({ label: `${name} at ${width}x${height}`, found: result.found });
  // --report keeps a picture of every screen; otherwise only of the ones with a problem.
  if (report || result.found.length) await page.screenshot({ path: `${output}/${name.replace(/\W+/g, '-')}-${width}x${height}.png` });
}

const tvContext = async (width, height, init) => {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  await context.addInitScript(init ?? (() => {}));
  await context.addInitScript(() => localStorage.setItem('jambaloop-screen', 'tv'));
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  return { context, page };
};
const homeControls = ['.header nav [data-action="help"]', '.header nav [data-action="join"]', '.home-tab[data-tab="games"]', '.home-tab[data-tab="topics"]', '.home-tabs [data-action="library"]', '.home-actions [data-action="party"]'];

try {
for (const [width, height] of sizes) {
  // 1. The home screen: the game shelf, the tiles, a game's details and the quiz topics.
  if (only !== 'lobby') {
  const { context, page } = await tvContext(width, height);
  await page.goto(site + '/');
  await page.locator('.tv-home').waitFor({ timeout: 15000 });
  await page.locator('.brand-intro').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
  await check(page, 'front page', width, height, { root: 'body', noScroll: true,
    controls: ['.tv-home h1 img', '.tv-home-go', '.tv-home-bar span', ...['tv-browse', 'help', 'themes', 'join'].map(action => `.tv-home-bar [data-action="${action}"]`)] });
  await showShelf(page);
  assert.ok(await page.evaluate(() => document.documentElement.classList.contains('tv-screen')), 'the screen is the TV');
  await check(page, 'home shelf', width, height, { root: 'body', noScroll: true,
    controls: [...homeControls, '.carousel-arrow', '.carousel-info .carousel-kind', '.carousel-info .carousel-name', '.carousel-info .carousel-actions .button.primary', '.carousel-info [data-action="preview-mode"]', '.mode-filters [data-group="party"]'] });
  // The shelf still turns with the arrow keys.
  const centre = () => page.evaluate(() => document.querySelector('.carousel-card[aria-current="true"]')?.dataset.mode);
  const first = await centre();
  await page.locator('.carousel-card[aria-current="true"]').focus();
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(250);
  assert.notEqual(await centre(), first, 'the arrow keys still turn the home shelf');
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(250);
  // The larger buttons keep the remote's route from the bar to Host a party (↓ from "How to play").
  await page.locator('.header nav [data-action="help"]').focus();
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150);
  assert.ok(await page.evaluate(() => document.activeElement?.matches('.home-actions [data-action="party"]')), `↓ from How to play reaches Host a party at ${width}x${height}`);
  // Exercise every actual game, not a fixed number of presses while a toolbar button has focus.
  // The remote intentionally turns the shelf only when a carousel card is focused.
  const expectedModes = homeLauncherModes().map(([id]) => id);
  const visited = new Set();
  for (const unused of expectedModes) {
    const mode = await centre();
    assert.ok(expectedModes.includes(mode) && !visited.has(mode), 'each shelf visit is a different registered game');
    visited.add(mode);
    // A Coming Soon game (Turnbuckle Tussle) has no play button, only its full details.
    const required = mode === 'marble'
      ? ['.carousel-info [data-launcher-route]', '.carousel-info [data-launcher-practice]']
      : await page.evaluate(() => Boolean(document.querySelector('meta[name="jambaloop-coming-soon"][content="on"]'))) && mode === 'slamdeck' ? ['.carousel-info [data-action="preview-mode"]']
      : ['.carousel-info .button.primary', '.carousel-info [data-action="preview-mode"]'];
    const result = await inspect(page, { root: '.carousel-info', noScroll: true,
      controls: ['.carousel-info .carousel-kind', '.carousel-info .carousel-name', ...required] });
    if (result.found.length) problems.push({ label: `${mode} shelf at ${width}x${height}`, found: result.found });
    await page.locator('.carousel-card[aria-current="true"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(previous => document.querySelector('.carousel-card[aria-current="true"]')?.dataset.mode !== previous, mode);
    await page.waitForTimeout(80);
  }
  assert.deepEqual([...visited].sort(), [...expectedModes].sort(), 'the shelf checks every registered game, including Marble Race');
  console.log(`PASS: visited all ${visited.size} game shelves at ${width}x${height}`);
  assert.equal(await centre(), first, 'one complete trip returns to the first game');
  await page.locator('.carousel-view-toggle').click();
  await page.locator('#mode-list .game-tile').first().waitFor();
  // Twelve readable tiles at a time; the pages together hold every game.
  const tiled = [];
  for (let number = 1; ; number++) {
    const shown = await page.locator('#mode-list .game-tile').evaluateAll(tiles => tiles.map(tile => tile.dataset.mode));
    tiled.push(...shown);
    await check(page, 'home tiles ' + number, width, height, { root: 'body', noScroll: true, controls: [...homeControls, ...shown.map(mode => '#mode-list .game-tile[data-mode="' + mode + '"]'), '.carousel-view-toggle', '#mode-pager .page-turn'] });
    const next = page.locator('#mode-pager [data-direction="1"]:enabled');
    if (!await next.count()) break;
    await next.click();
  }
  assert.deepEqual([...tiled].sort(), [...expectedModes].sort(), 'the pages of tiles hold every game once');
  // And back to the first page, by Previous.
  while (await page.locator('#mode-pager [data-direction="-1"]:enabled').count()) await page.locator('#mode-pager [data-direction="-1"]').click();
  await page.locator('#mode-list .game-tile').first().click();
  await page.locator('#game-preview:not([hidden])').waitFor();
  await check(page, 'home game details', width, height, { root: 'body', noScroll: true, controls: ['#game-preview .preview-actions [data-action="party"]', '#game-preview [data-action="close-preview"]'] });
  await page.locator('#game-preview [data-action="close-preview"]').click();
  await page.locator('.home-tab[data-tab="topics"]').click();
  await page.locator('#category-list .card').first().waitFor();
  await check(page, 'home quiz topics', width, height, { root: 'body', noScroll: true, controls: [...homeControls, '#topic-search', '#category-filters .topic-filter', '#category-list .card'] });
  await context.close();
  }
  if (only === 'home') continue;

  // 2. Host a party: the gathering screen, the room's game shelf (After Hours on and off), the game's lobby.
  const tv = await tvContext(width, height);
  await tv.page.goto(site + '/');
  await tv.page.locator('.brand-intro').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
  await tv.page.locator('.tv-home-go').click();
  await tv.page.locator('[data-gather-tv]').waitFor({ timeout: 15000 });
  const { code, key: host } = JSON.parse(await tv.page.evaluate(() => sessionStorage.getItem('quizmas-session')));
  for (const name of ['Ada', 'Bo', 'Maximilian-Alexander']) assert.equal((await api('/' + code + '/join', { name })).status, 201);
  await tv.page.locator('[data-gather-tv] .gather-players li').nth(2).waitFor();
  await check(tv.page, 'lobby gathering', width, height, { root: '#app', noScroll: true,
    controls: ['.room-code', '.qr', '[data-action="party-start"]', '.gather-players li'] });
  // Arrivals redraw the room without replaying its entrance.
  const entrance = () => tv.page.evaluate(() => document.querySelector('.game')?.classList.contains('phase-enter'));
  await tv.page.locator('[data-action="party-start"]').click();
  await tv.page.locator('[data-picker-tv]').waitFor({ timeout: 15000 });
  const onWall = await tv.page.locator('.picker-tile').evaluateAll(tiles => tiles.map(tile => tile.dataset.mode));
  assert.ok(onWall.length >= 16 && new Set(onWall).size === onWall.length, 'every playable game is on the wall once');
  await check(tv.page, 'lobby game shelf', width, height, { root: '#app', noScroll: true,
<<<<<<< HEAD
    controls: ['.picker-join .eyebrow', '.picker-join .room-code', '.picker-join .qr', ...onWall.map(mode => `.picker-tile[data-mode="${mode}"]`), '[data-action="picker-play"]', '[data-action="after-hours-night"]', '.picker-room .players li', '.picker-name'] });
=======
    controls: ['.picker-join .eyebrow', '.picker-join .room-code', '.picker-join .qr', '[data-action="picker-step"][data-direction="1"]', '[data-action="picker-play"]', ...(voicesOn ? ['[data-action="welcome-play"]'] : []), '[data-action="after-hours-night"]', '.picker-room .players li', '.picker-name'] });
  if (!voicesOn) assert.equal(await tv.page.locator('[data-action="welcome-play"]').count(), 0, 'no welcome film is offered while the voices are off');
>>>>>>> claude/question-only
  // After Hours for the night: the switch asks for the adults' declaration, then reads "On · adults only".
  await tv.page.locator('[data-action="after-hours-night"]').click();
  const declaration = tv.page.locator('.safety-confirmation');
  await declaration.waitFor();
  await check(tv.page, 'After Hours declaration', width, height, { root: '.safety-confirmation', controls: ['.safety-confirmation input[type=checkbox]', '.safety-confirmation button[type=submit]', '.safety-confirmation [data-safety-cancel]'] });
  await declaration.locator('input[type=checkbox]').check();
  await declaration.locator('button[type=submit]').click();
  await tv.page.locator('[data-action="after-hours-night"][aria-pressed="true"]').waitFor({ timeout: 5000 });
  await check(tv.page, 'lobby shelf 18+', width, height, { root: '#app', noScroll: true, controls: ['[data-action="after-hours-night"][aria-pressed="true"] strong', '[data-action="picker-play"]'] });
  await tv.page.locator('[data-action="after-hours-night"]').click();
  await tv.page.locator('[data-action="after-hours-night"][aria-pressed="false"]').waitFor({ timeout: 5000 });
  await api('/' + code + '/join', { name: 'Late' });
  await tv.page.waitForTimeout(700);
  assert.equal(await entrance(), false, 'a new arrival does not replay the shelf’s entrance');
  // Choosing a game opens its settings page: the same reading floor applies.
  await tv.page.locator('[data-action="picker-play"]').click();
  await settingsPage(tv.page);
  await check(tv.page, 'settings page', width, height, { root: '#dialog', noScroll: true,
    controls: ['.settings-head h2', '[data-settings-back]', '.settings-page select[name="category"]', '.settings-foot [type="submit"]'] });
  await playWithSettings(tv.page);
  await tv.page.locator('.host-screen[data-phase="lobby"] .ready-tv [data-action="advance"]').waitFor({ timeout: 15000 });
  await check(tv.page, 'lobby classic', width, height, { root: '#app', noScroll: true,
    controls: ['.ready-tv h1', '.ready-how', '.lobby-settings-line', '.ready-join .room-code', '.ready-join .qr', '.ready-join small', '[data-action="lobby-page"]', '[data-action="picker-open"]', '[data-action="configure"]', '[data-action="advance"]'] });
  await openMore(tv.page);
  await check(tv.page, 'lobby More page', width, height, { root: '#app', noScroll: true,
    controls: ['.more-tv h1', '.more-tv > header [data-action="lobby-page"]', '.more-game .lobby-game strong', '.more-game .facts-checked', '.night-panel [data-action="night"]'] });
<<<<<<< HEAD
=======
  // On a laptop's own address the Joining panel also carries its Wi-Fi advice, so its last button is a scroll away.
  await tv.page.locator('.more-join [data-action="copy"]').scrollIntoViewIfNeeded();
  await check(tv.page, 'More page, joining', width, height, { root: '.more-join', noScroll: true, controls: ['.more-join .join-url', '.more-join [data-action="copy"]'] });
>>>>>>> claude/question-only
  await tv.context.close();

  // 3. The fullest lobbies: Board Race for twelve, and an After Hours party game with its 18+ label.
  for (const [name, settings, players] of [['lobby board 12', { ...queuedSettings('board', 'club'), seenQuestions: [] }, 12], ['lobby after hours', { ...partySettings('tracks'), seconds: 0, afterDark: true, adultConfirmed: true }, 4]]) {
    const made = await api('', settings);
    assert.equal(made.status, 201, name);
    for (const player of ['Ada', 'Bo', 'Cy', 'Di', 'Eve', 'Flo', 'Gus', 'Hal', 'Ivy', 'Jo', 'Kit', 'Maximilian-Alexander'].slice(0, players)) await api('/' + made.body.code + '/join', { name: player, seenQuestions: [], adultConfirmed: true });
    const room = await tvContext(width, height);
    await room.context.addInitScript(({ code, key }) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: true })); sessionStorage.setItem('jambaloop-welcomed', code); }, { code: made.body.code, key: made.body.host });
    await room.page.goto(site + '/');
    await room.page.locator('.host-screen[data-phase="lobby"] .ready-tv [data-action="advance"]').waitFor({ timeout: 15000 });
    await check(room.page, name, width, height, { root: '#app', noScroll: true,
      controls: ['.ready-join .room-code', '[data-action="advance"]', '.ready-tv h1', '.ready-faces li .ready-name', ...(settings.afterDark ? ['.lobby-after-dark'] : [])] });
    await room.context.close();
  }
}

// 4. A laptop (not a TV) keeps its own sizes: the TV type scale never reaches it.
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  await context.addInitScript(() => localStorage.setItem('jambaloop-screen', 'computer'));
  const page = await context.newPage();
  await page.goto(site + '/');
  await page.locator('.home-tab[data-tab="games"]').waitFor();
  await page.locator('.brand-intro').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
  const sizesOnLaptop = await page.evaluate(() => ({
    tv: document.documentElement.classList.contains('tv-screen'),
    tab: getComputedStyle(document.querySelector('.home-tab')).fontSize,
    nav: getComputedStyle(document.querySelector('.header nav .text-button')).fontSize,
    note: getComputedStyle(document.querySelector('.home-tabs-note')).fontSize,
  }));
  assert.equal(sizesOnLaptop.tv, false, 'a laptop is not the TV');
  assert.deepEqual([sizesOnLaptop.tab, sizesOnLaptop.nav, sizesOnLaptop.note], ['12px', '13px', '10px'], 'the laptop home keeps its own type scale');
  await context.close();
}
} finally { await browser.close(); }
for (const line of table) if (!report) console.log(line);
for (const problem of problems) console.log('PROBLEM', problem.label + '\n   ' + problem.found.join('\n   '));
assert.equal(errors.length, 0, 'no browser JavaScript exceptions');
assert.equal(problems.length, 0, 'the home screen and the lobby are readable from the sofa');
console.log('PASS: home and lobby text is at the TV reading floor at ' + sizes.map(([w, h]) => `${w}x${h}`).join(' and ') + `, whole and unscrolled; the laptop keeps its own sizes (${Date.now() - started}ms)`);
