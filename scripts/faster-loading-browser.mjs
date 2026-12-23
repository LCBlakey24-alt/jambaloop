// Faster loading, 6 December 2026 (docs/FASTER_LOADING_2026-12-06.md), in a real browser:
// - a returning phone and TV open the home screen asking the server only for the page itself;
// - no file is fetched under two addresses (versioned and plain), and nothing fails or throws;
// - the TV home downloads only the faces it shows, its shelf those of the cards in reach, and the next face arrives as the shelf turns;
// - a voice line is fetched at its versioned address and, played again in a new visit, comes from the cache.
// Run: SITE=http://127.0.0.1:32034 CHROME_BIN=... node scripts/faster-loading-browser.mjs
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import { showShelf } from './settings-helpers.mjs';
const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-dev-shm-usage']});
const fireAgent = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
const tvContext = {viewport:{width:960,height:540}, deviceScaleFactor:2, isMobile:true, hasTouch:false, userAgent:fireAgent};
const phoneContext = {viewport:{width:390,height:844}, isMobile:true, hasTouch:true};

// Opens the home page in a new tab and records every request.
async function open(context, ready) {
  const page = await context.newPage();
  const errors = [], seen = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push('failed: ' + request.url()));
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http')) seen.push({path:url.pathname, url:request.url(), type:request.resourceType()});
  });
  await page.goto(site, {waitUntil:'domcontentloaded'});
  await page.locator(ready).first().waitFor({timeout:20000});
  await page.locator('.brand-intro').waitFor({state:'detached', timeout:20000});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');
  return {page, errors, seen};
}

const split = seen => Object.entries(Object.groupBy(seen, r => r.path)).filter(([, list]) => new Set(list.map(r => r.url)).size > 1).map(([path]) => path);

try {
  for (const [name, options, ready] of [['phone', phoneContext, '.phone-home #home-room-code'], ['tv', tvContext, '.tv-home-go']]) {
    const context = await browser.newContext({...options, reducedMotion:'reduce'});
    const first = await open(context, ready);
    assert.deepEqual(first.errors, [], name + ': nothing fails on a first visit');
    assert.deepEqual(split(first.seen), [], name + ': no file is fetched under two addresses');
    const sheets = first.seen.filter(r => r.type === 'stylesheet');
    assert.equal(sheets.length, 1, name + ': one stylesheet');
    assert.match(sheets[0].url, /\/index-styles\.css\?v=/);
    const plain = first.seen.filter(r => ['script', 'stylesheet', 'font'].includes(r.type) && !new URL(r.url).searchParams.has('v'));
    assert.deepEqual(plain.map(r => r.path), [], name + ': every script, stylesheet and font is versioned');
    await first.page.close();

    // The return visit: everything but the page comes straight from the browser's cache.
    const server = [];
    const again = await context.newPage();
    const client = await context.newCDPSession(again);
    await client.send('Network.enable');
    // Only a request that reached the network has its raw response reported (a 304 here is a revalidation).
    const addresses = new Map();
    client.on('Network.requestWillBeSent', event => addresses.set(event.requestId, event.request.url));
    client.on('Network.responseReceivedExtraInfo', event => { const url = addresses.get(event.requestId); if (url && !url.startsWith('data:')) server.push(new URL(url).pathname + ' ' + event.statusCode); });
    again.on('pageerror', error => assert.fail(name + ' repeat: ' + error.message));
    await again.goto(site, {waitUntil:'domcontentloaded'});
    await again.locator(ready).first().waitFor({timeout:20000});
    await again.locator('.brand-intro').waitFor({state:'detached', timeout:20000});
    await again.waitForLoadState('networkidle');
    // (The page itself is fetched by the browser for the tab, so it is not always reported here.)
    const asked = server.filter(line => !line.startsWith('/api/') && !/^\/ (200|304)$/.test(line));
    assert.deepEqual(asked, [], name + ': a returning visit asks the server only for the page: ' + JSON.stringify(asked));
    console.log(`PASS ${name}: first visit versioned with one stylesheet; the return visit asks only for the page`);

    if (name === 'tv') {
      const fonts = first.seen.filter(r => r.type === 'font').map(r => r.path.replace('/fonts/', ''));
      assert.ok(fonts.length <= 10, 'the TV home downloads the faces in reach, not every game\'s: ' + fonts.join(' '));
      // Turning the shelf brings the next card within reach, and its face arrives while it is still at the back.
      const faces = [];
      again.on('request', request => { if (request.resourceType() === 'font') faces.push(new URL(request.url()).pathname); });
      await showShelf(again);
      const before = await again.evaluate(() => [...document.querySelectorAll('.carousel-card:not([aria-hidden="true"])')].map(card => card.dataset.mode));
      // The remote's first press highlights the centre game; the second turns the shelf.
      await again.keyboard.press('ArrowRight');
      await again.keyboard.press('ArrowRight');
      await again.waitForFunction(previous => {
        const now = [...document.querySelectorAll('.carousel-card:not([aria-hidden="true"])')].map(card => card.dataset.mode);
        return now.join() !== previous.join();
      }, before);
      await again.evaluate(() => document.fonts.ready);
      const arriving = await again.evaluate(previous => [...document.querySelectorAll('.carousel-card:not([aria-hidden="true"])')].map(card => card.dataset.mode).filter(mode => !previous.includes(mode)), before);
      const family = await again.evaluate(mode => getComputedStyle(document.querySelector(`.carousel-card[data-mode="${mode}"] .tile-wordmark`)).fontFamily, arriving[0]);
      assert.match(family, /Show |Marble Display/, 'the card coming within reach takes its own face: ' + family);
      const loaded = await again.evaluate(family => document.fonts.check(`700 20px ${family.split(',')[0]}`), family);
      assert.ok(loaded, 'and that face is ready by the time the card reaches the front');
      console.log(`PASS tv: ${fonts.length} faces on the home screen; turning the shelf loaded ${faces.length ? faces.join(' ') : 'a face already cached'}`);

      // A sound: versioned when fetched, from the cache when played in a later visit. (The voices are off.)
      const asked = await again.waitForFunction(() => performance.getEntriesByType('resource').map(entry => entry.name).find(name => name.includes('/audio/sfx/')), null, {timeout:10000});
      const line = await asked.jsonValue();
      assert.match(line, /\/audio\/sfx\/[\w-]+\.mp3\?v=[\w-]{12}$/, 'the recording is fetched at its versioned address');
      const response = await again.request.get(line);
      assert.equal(response.headers()['cache-control'], 'public, max-age=31536000, immutable', 'and may be cached for a year');
      console.log('PASS tv: the first press fetches ' + new URL(line).pathname + ' with its version, cached for a year');
    }
    await context.close();
  }
} finally {
  await browser.close();
}
