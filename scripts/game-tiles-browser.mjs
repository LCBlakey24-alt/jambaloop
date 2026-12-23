// Every game's tile (owner, 23 December 2026: one minimal design, each game keeping its own colours and typeface), at
// every size the site draws one. No name may be cut off, wrap or split; the symbol and the name must not collide; and
// the tile must still work with a keyboard, a remote and reduced motion.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { tileFit } from './tile-fit.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [];
await mkdir('browser-screenshots', { recursive: true });
const open = async (options, path = '/', storage = {}) => {
  const context = await browser.newContext(options);
  await context.addInitScript(values => { try { for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value); } catch {} }, storage);
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site + path, { waitUntil: 'domcontentloaded' });
  await page.locator('.brand-intro').waitFor({ state: 'detached' });
  await page.evaluate(() => document.fonts.ready);
  return page;
};
const check = (tiles, where) => {
  assert.ok(tiles.length, where + ' shows tiles');
  assert.deepEqual(tiles.filter(tile => tile.cut || tile.wrapped || tile.font < 11), [], 'every name is whole, on its own lines and readable: ' + where);
};
try {
  // 1. Every game, open and Coming Soon, in its own font, from the smallest tile with a name to the largest.
  const bench = await open({ viewport: { width: 1280, height: 900 } });
  for (const width of [100, 125, 139, 150, 180, 214, 280, 420]) {
    const result = await bench.evaluate(async width => {
      const { homeLauncherModes, launcherVariables, tileArt } = await import('/home-launcher.js');
      document.getElementById('tile-bench')?.remove();
      const bench = Object.assign(document.createElement('div'), { id: 'tile-bench' });
      bench.style.cssText = `position:fixed;inset:0;z-index:99999;overflow:auto;display:grid;gap:8px;grid-template-columns:repeat(auto-fill,${width}px);background:#101226`;
      const status = tileArt('classic').includes('data-soon') ? '' : '<span class="tile-release-status"><svg viewBox="0 0 24 24"></svg>Coming Soon</span>';
      bench.innerHTML = homeLauncherModes().map(([id]) => {
        const art = tileArt(id);
        // Both states of every tile, so a game that locks or opens later is already known to fit.
        const other = art.includes('data-soon') ? art.replace('data-soon ', '').replace(/<span class="tile-release-status">[\s\S]*?<\/span>/, '<span class="tile-players">12–30 players</span>')
          : art.replace(' aria-hidden', ' data-soon aria-hidden').replace(/<span class="tile-players">.*?<\/span>/, status);
        return [art, other].map(html => `<span class="game-tile" style="width:${width}px;height:${width}px;${launcherVariables(id)}">${html}</span>`).join('');
      }).join('');
      document.body.append(bench);
      await document.fonts.ready;
      await Promise.all([...bench.querySelectorAll('.tile-wordmark')].map(name => document.fonts.load(getComputedStyle(name).font, name.textContent)));
      return homeLauncherModes().length;
    }, width);
    const tiles = await bench.evaluate(tileFit, '#tile-bench > .game-tile');
    assert.equal(tiles.length, result * 2);
    const unreadable = tiles.filter(tile => tile.cut || tile.wrapped || (width >= 139 && tile.font < 13.5));
    assert.deepEqual(unreadable, [], `every name fits a ${width}px tile`);
    if (width === 150) await bench.screenshot({ path: 'browser-screenshots/game-tiles-150.png' });
  }
  const faces = await bench.evaluate(tileFit, '#tile-bench > .game-tile');
  assert.ok(new Set(faces.map(tile => tile.family)).size >= 20, 'games keep their own typefaces');
  assert.equal(new Set(faces.map(tile => tile.symbol)).size, faces.length / 2, 'and their own symbols');
  await bench.context().close();
  console.log('PASS: every game’s name is whole on tiles from 100 to 420 pixels, open or Coming Soon');

  // 2. The real pages that show tiles: phone, laptop, and TV as a grid.
  for (const [name, options, path, storage] of [
    ['phone 320x568', { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }, '/', {}],
    ['phone 390x844', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, '/', {}],
    ['laptop 1280x800', { viewport: { width: 1280, height: 800 } }, '/', { 'jambaloop-home-view': 'grid' }],
    ['TV 960x540', { viewport: { width: 960, height: 540 } }, '/?tv', { 'jambaloop-home-view': 'grid' }],
    ['TV 1280x720', { viewport: { width: 1280, height: 720 } }, '/?tv', { 'jambaloop-home-view': 'grid' }],
    ['TV 1920x1080', { viewport: { width: 1920, height: 1080 } }, '/?tv', { 'jambaloop-home-view': 'grid' }],
  ]) {
    const page = await open(options, path, storage);
    if (options.isMobile) await page.locator('[data-action="phone-browse"]').tap();
    await page.locator('.game-tile').first().waitFor();
    for (let number = 1; ; number++) {
      await page.evaluate(() => Promise.all([...document.querySelectorAll('.game-tile .tile-wordmark')].map(name => document.fonts.load(getComputedStyle(name).font, name.textContent))));
      // A new page of tiles slides in by a few pixels first.
      await page.waitForFunction(() => !document.querySelector('.mode-list').getAnimations({ subtree: true }).some(motion => motion.playState === 'running'));
      check(await page.evaluate(tileFit), `${name}, page ${number}`);
      // Nothing on the page may cover or cut a tile either.
      const covered = await page.evaluate(() => [...document.querySelectorAll('.game-tile')].filter(tile => {
        const box = tile.getBoundingClientRect();
        return box.width > 0 && [[box.left + box.width / 2, box.bottom - 4], [box.left + box.width / 2, box.top + 4]].some(([x, y]) => !tile.contains(document.elementFromPoint(x, y)));
      }).map(tile => tile.dataset.mode));
      assert.deepEqual(covered, [], `whole tiles on screen: ${name}, page ${number}`);
      if (number === 1) await page.screenshot({ path: `browser-screenshots/game-tiles-${name.replace(/ /g, '-')}.png` });
      const next = page.locator('#mode-pager:visible button:has-text("Next"):enabled');
      if (!await next.count()) break;
      await next.click();
    }
    if (!options.isMobile) {
      // A keyboard or a remote's focus is a clear ring that no neighbour hides.
      await page.locator('.game-tile').first().focus();
      await page.keyboard.press('Tab');
      const ring = await page.evaluate(() => { const style = getComputedStyle(document.activeElement); return { tile: document.activeElement.classList.contains('game-tile'), style: style.outlineStyle, width: parseFloat(style.outlineWidth), colour: style.outlineColor }; });
      assert.deepEqual([ring.tile, ring.style, ring.width >= 3], [true, 'solid', true], name + ' focus ring: ' + JSON.stringify(ring));
    }
    await page.context().close();
  }
  console.log('PASS: phone, laptop and TV grids show whole tiles, with a clear focus ring');

  // 3. The shelf: every card as it comes to the centre, by the remote's right key.
  for (const [width, height] of [[1280, 720], [1920, 1080]]) {
    const page = await open({ viewport: { width, height }, reducedMotion: 'reduce' }, '/?tv');
    const cards = page.locator('#game-carousel .carousel-card');
    await cards.first().waitFor();
    const count = await cards.count();
    // On a TV the first press lands on the chosen game; the next one moves.
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => document.activeElement.matches('.carousel-card[aria-current="true"]'));
    const seen = [];
    for (let step = 0; step < count; step++) {
      const id = await page.locator('.carousel-card[aria-current="true"]').getAttribute('data-mode');
      seen.push(id);
      await page.evaluate(() => { const name = document.querySelector('.carousel-card[aria-current="true"] .tile-wordmark'); return document.fonts.load(getComputedStyle(name).font, name.textContent); });
      check(await page.evaluate(tileFit, '.carousel-card[aria-current="true"]'), `${id} on the ${width}x${height} shelf`);
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(before => document.querySelector('.carousel-card[aria-current="true"]').dataset.mode !== before, id, { timeout: 5000 });
    }
    assert.equal(new Set(seen).size, count, 'the right key reaches every game');
    assert.equal(await page.locator('.carousel-card').first().evaluate(card => getComputedStyle(card).transitionDuration), '0s', 'nothing glides with reduced motion');
    await page.context().close();
  }
  console.log('PASS: the TV shelf shows each name whole, and the remote reaches every game');
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
