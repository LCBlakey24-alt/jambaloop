// How heavy the first and the repeat visit are, on a phone and on the TV (faster loading, 6 December 2026).
//
// For each screen: a fresh browser (empty cache) opens the home page, then a second tab in the same browser opens it
// again, as a returning visit does. The network is throttled to Chrome DevTools' "Fast 3G" (562.5 ms round trip,
// 1.44 Mbit/s down) so request count and bytes both show up as time. Prints one JSON line per visit:
//   requests      every request the page made (the page itself included)
//   bytes         bytes over the wire (headers included; a local server sends files uncompressed)
//   revalidated   requests answered "304 Not Modified" (a round trip that downloads nothing)
//   cached        requests answered from the browser cache with no network at all
//   viaWorker     requests answered through the service worker (the phone's page): not throttled here, so add
//                 one round trip (0.56 s) to the phone's times for the page itself
//   fonts         font files fetched or taken from cache
//   readyMs       from navigation to the home screen's main control being on screen
//   homeMs        the same, and the opening (shown for 0.45 s with reduced motion) gone
//   idleMs        from navigation to the last request finishing
//   split         files fetched under two different addresses (should be none)
// Usage: SITE=http://127.0.0.1:32034 CHROME_BIN=... node scripts/load-measure-browser.mjs [--no-throttle]
import {chromium} from 'playwright';
const site = process.env.SITE || 'http://127.0.0.1:32000';
const throttle = !process.argv.includes('--no-throttle');
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-dev-shm-usage']});
const fireAgent = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
const screens = {
  phone: {context:{viewport:{width:390,height:844}, isMobile:true, hasTouch:true}, ready:'.phone-home #home-room-code'},
  tv: {context:{viewport:{width:960,height:540}, deviceScaleFactor:2, isMobile:true, hasTouch:false, userAgent:fireAgent}, ready:'.carousel-card'},
};

async function visit(context, ready) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  if (throttle) await cdp.send('Network.emulateNetworkConditions', {offline:false, latency:562.5, downloadThroughput:180000, uploadThroughput:84375});
  const requests = new Map();
  let last = Date.now();
  cdp.on('Network.requestWillBeSent', event => { requests.set(event.requestId, {url:event.request.url, type:event.type}); last = Date.now(); });
  cdp.on('Network.requestServedFromCache', event => { const r = requests.get(event.requestId); if (r) r.cached = true; });
  cdp.on('Network.responseReceived', event => {
    const r = requests.get(event.requestId);
    if (!r) return;
    r.status = event.response.status;
    if (event.response.fromDiskCache) r.cached = true;
    // On a phone the page goes through the service worker, which fetches it itself: outside this throttle.
    if (event.response.fromServiceWorker) r.worker = true;
    r.type = event.type;
  });
  // The raw status: a revalidation reaches the page as the cached 200, but went over the wire as a 304.
  cdp.on('Network.responseReceivedExtraInfo', event => { const r = requests.get(event.requestId); if (r) r.wire = event.statusCode; });
  cdp.on('Network.loadingFinished', event => { const r = requests.get(event.requestId); if (r) r.bytes = event.encodedDataLength; last = Date.now(); });
  cdp.on('Network.loadingFailed', event => { const r = requests.get(event.requestId); if (r) r.failed = true; last = Date.now(); });
  const start = Date.now();
  await page.goto(site, {waitUntil:'commit', timeout:120000});
  await page.locator(ready).first().waitFor({state:'visible', timeout:120000});
  const readyMs = Date.now() - start;
  await page.locator('.brand-intro').waitFor({state:'detached', timeout:120000});
  const homeMs = Date.now() - start;
  // The last request: nothing new for two seconds.
  await page.waitForFunction(() => true);
  while (Date.now() - last < 2000) await new Promise(resolve => setTimeout(resolve, 250));
  const idleMs = last - start;
  const all = [...requests.values()].filter(r => !r.url.startsWith('data:'));
  const result = {
    requests: all.length,
    bytes: all.reduce((sum, r) => sum + (r.cached || r.worker ? 0 : r.bytes || 0), 0),
    revalidated: all.filter(r => r.wire === 304 || r.status === 304).length,
    ...(process.env.DEBUG_LOAD ? {revalidatedUrls: all.filter(r => r.wire === 304 || r.status === 304).map(r => r.url), document: all.filter(r => r.type === 'Document').map(r => [r.url, r.status, r.wire, r.cached])} : {}),
    cached: all.filter(r => r.cached).length,
    viaWorker: all.filter(r => r.worker).length,
    scripts: all.filter(r => r.type === 'Script').length,
    styles: all.filter(r => r.type === 'Stylesheet').length,
    fonts: all.filter(r => r.type === 'Font').length,
    // The same file fetched under two addresses (one versioned, one not): a cache split to avoid.
    split: Object.entries(Object.groupBy(all, r => new URL(r.url).pathname)).filter(([, list]) => new Set(list.map(r => r.url)).size > 1).map(([name]) => name),
    errors,
    readyMs, homeMs, idleMs,
  };
  await page.close();
  return result;
}

try {
  for (const [name, {context: options, ready}] of Object.entries(screens)) {
    const context = await browser.newContext({...options, reducedMotion:'reduce'});
    console.log(JSON.stringify({screen:name, visit:'first', throttle, ...await visit(context, ready)}));
    console.log(JSON.stringify({screen:name, visit:'repeat', throttle, ...await visit(context, ready)}));
    await context.close();
  }
} finally {
  await browser.close();
}
