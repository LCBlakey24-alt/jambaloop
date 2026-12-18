// The Fire TV remote on the home screen (owner report, 29 November 2026). Left and right used to spin the game
// shelf wherever the highlight was, so the Topics, My quizzes and Styles tabs and Host a party could not be
// reached. Now left and right turn the shelf only while a game on it is highlighted, and move between the
// tabs and buttons everywhere else. And browsing the shelf keeps the Jambaloop home background for every game:
// a game's own design starts once it is opened.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const agent = 'Mozilla/5.0 (Linux; Android 9; AFTSSS Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 JambaloopTV/1.2';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [];
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, userAgent: agent })).newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site + '/');
  await page.locator('.carousel-card[aria-current="true"]').waitFor();
  await page.locator('.brand-intro').waitFor({state:'detached'});
  assert.ok(await page.evaluate(() => document.documentElement.classList.contains('tv-screen')), 'the Fire TV app is the TV');
  const centre = () => page.evaluate(() => document.querySelector('.carousel-card[aria-current="true"]')?.dataset.mode);
  const focused = () => page.evaluate(() => {
    const element = document.activeElement;
    return element === document.body ? '' : (element.dataset.mode ? 'game:' + element.dataset.mode : element.textContent.trim().replace(/\s+/g, ' ').slice(0, 30));
  });
  const press = async key => { await page.keyboard.press(key); await page.waitForTimeout(120); };

  // The first press only shows the highlight, on the centre game.
  const first = await centre();
  await press('ArrowRight');
  assert.equal(await focused(), 'game:' + first, 'the first press highlights the centre game');
  assert.equal(await centre(), first, 'and does not turn the shelf');

  // On the shelf, left and right turn it.
  await press('ArrowRight');
  const second = await centre();
  assert.notEqual(second, first, 'right turns the shelf while a game is highlighted');
  assert.equal(await focused(), 'game:' + second, 'the highlight stays on the centre game');
  await press('ArrowLeft');
  assert.equal(await centre(), first, 'left turns it back');

  // Up to the header navigation. Spatial focus may land on Games or Topics depending on
  // the centred carousel card; from there right follows the visible header controls in order.
  const navLabels = await page.locator('.header nav button').evaluateAll(elements =>
    elements.filter(element => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return box.width > 0 && box.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
    }).map(element => element.textContent.trim().replace(/\\s+/g, ' ').slice(0, 30))
  );
  for (let i = 0; i < 6 && !navLabels.includes(await focused()); i++) await press('ArrowUp');
  const startIndex = navLabels.indexOf(await focused());
  assert.ok(startIndex >= 0, 'up reaches the visible header navigation: ' + await focused());
  const visited = [await focused()];
  const expected = navLabels.slice(startIndex + 1, startIndex + 5);
  for (let i = 0; i < expected.length; i++) { await press('ArrowRight'); visited.push(await focused()); }
  assert.deepEqual(visited, [navLabels[startIndex], ...expected], 'right moves along the visible header controls');
  assert.equal(await centre(), first, 'the shelf did not move');
  await press('ArrowLeft');
  assert.equal(await focused(), visited.at(-2), 'left moves back');

  // Host a party can be reached with the arrows alone.
  let host = false;
  for (const key of ['ArrowRight', 'ArrowDown']) {
    await press(key);
    if (/Host a party/.test(await focused())) { host = true; break; }
  }
  assert.ok(host, 'Host a party is reachable: ' + await focused());
  assert.equal(await centre(), first, 'still without turning the shelf');
  // Every game keeps the Jambaloop home background and colours while it is centred.
  const look = async () => page.evaluate(() => {
    const shell = document.querySelector('[data-home-shell]');
    return { style: shell.getAttribute('style'), scheme: shell.dataset.carouselScheme, theme: getComputedStyle(document.querySelector('.carousel-theme')).backgroundImage };
  });
  const home = await look();
  assert.equal(home.scheme, 'dark');
  assert.equal(home.theme, 'none', 'no per-game background over the home artwork');
  const total = await page.locator('.carousel-count').textContent().then(text => Number(text.match(/(\d+)\s*$/)?.[1])).catch(() => 0);
  const seen = new Set();
  await page.locator('.carousel-card[aria-current="true"]').focus();
  // Track DOM work in the actual WebView layout. Counts, unlike elapsed
  // milliseconds, remain comparable on busy CI runners.
  await page.evaluate(() => {
    const track = document.querySelector('#game-carousel .carousel-track');
    const changed = new Set();
    const observer = new MutationObserver(records => {
      for (const record of records) if (record.target.matches('.carousel-card')) changed.add(record.target);
    });
    observer.observe(track, { attributes:true, subtree:true });
    window.shelfStep = () => {
      const current = track.querySelector('[aria-current="true"]');
      const marked = track.querySelectorAll('[aria-label$=" (selected)"]');
      const stats = {
        named: marked.length === 1 && marked[0] === current,
        focused: document.activeElement === current,
        rendered: [...track.children].filter(card => card.getClientRects().length).length,
        changed: changed.size,
      };
      changed.clear();
      return stats;
    };
    window.stopWatchingShelf = () => observer.disconnect();
  });
  for (let i = 0; i < (total || 30); i++) {
    seen.add(await centre());
    assert.deepEqual(await look(), home, (await centre()) + ' keeps the home look');
    await press('ArrowRight');
    const step = await page.evaluate(() => window.shelfStep());
    assert.ok(step.named && step.focused, 'only the highlighted game is announced as selected');
    assert.equal(step.rendered, 9, 'seven visible cards and one transparent arrival slot on each side');
    assert.ok(step.changed <= 10, 'a single step also parks the outgoing card, leaving distant cards untouched');
  }
  await page.evaluate(() => window.stopWatchingShelf());
  assert.ok(seen.size >= 20, 'checked every game on the shelf (' + seen.size + ')');
  await page.screenshot({ path: 'browser-screenshots/tv-home-remote.png' });
  // And OK on Host a party opens a party room, as on any other screen.
  for (let i = 0; i < 6 && !navLabels.includes(await focused()); i++) await press('ArrowUp');
  const currentNavIndex = navLabels.indexOf(await focused());
  const joinIndex = navLabels.findIndex(label => /Join game/i.test(label));
  assert.ok(currentNavIndex >= 0 && joinIndex > currentNavIndex, 'the header can reach Join game from the carousel');
  for (let i = currentNavIndex; i < joinIndex; i++) await press('ArrowRight');
  // Down from Join game aligns with the Join a party button; left then selects
  // the adjacent Host a party action, matching the visible two-button layout.
  await press('ArrowDown');
  if (/Join a party/.test(await focused())) await press('ArrowLeft');
  assert.match(await focused(), /Host a party/, 'back on Host a party');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 15000 });
  assert.deepEqual(errors, [], 'no page errors');
  console.log(`PASS: on the TV, left/right turn the shelf only on a game; tabs and Host a party are reachable; ${seen.size} games keep the home background`);
} finally {
  await browser.close();
}
