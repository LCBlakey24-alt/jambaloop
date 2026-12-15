// How Jambaloop opens on a slow Fire TV Stick (owner report, 13 December 2026: "it starts with a blue screen,
// then it skips most of the intro video and opens the main page; lots of lag and stutter").
//
// The Fire TV run uses a Fire TV user agent at 1280×720 and slows the CPU six times (Chrome DevTools
// Emulation.setCPUThrottlingRate) to stand in for a stick. It checks that:
//   - the static splash (logo on navy) is the first thing painted, before the opening's script runs;
//   - the intro waits, motionless, until the app says it is ready, and only then starts;
//   - the intro then plays its full length, and the home shelf takes the remote's first press;
//   - a phone gets the same order, and a QR join (?join=) gets the splash and no intro;
//   - the app still lifts the splash if the opening's script never arrives.
// Screens: browser-screenshots/launch-splash-*.png. Timings are printed for the record.
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const throttle = Number(process.env.LAUNCH_CPU_THROTTLE || 6);
const fireTvAgent = 'Mozilla/5.0 (Linux; Android 9; AFTSSS Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 JambaloopTV/1.5';
const phoneAgent = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox', '--disable-dev-shm-usage']});
const errors = [];
const report = {};

// Records the launch from inside the page: when the splash was parsed, when the opening's script took
// charge, what was animating when the app said it was ready, when the intro started and ended, and the
// main-thread frame gaps while it played.
function recorder() {
  const t = () => performance.now();
  const log = window.__launch = {frames:[]};
  new MutationObserver(() => {
    const html = document.documentElement;
    if (!log.splashAt && document.getElementById('launch-splash')) log.splashAt = t();
    if (!log.controllerAt && html.hasAttribute('data-launch-controller')) {
      log.controllerAt = t();
      log.paintedBeforeController = performance.getEntriesByType('paint').map(entry => entry.name);
    }
    const panel = document.querySelector('dialog.brand-intro');
    if (panel && !log.introAddedAt) { log.introAddedAt = t(); log.introWaiting = panel.classList.contains('is-waiting'); }
    if (panel?.classList.contains('is-playing') && !log.playingAt) {
      log.playingAt = t();
      const tick = () => {
        if (!document.querySelector('dialog.brand-intro')) return;
        log.frames.push(t());
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    if (!panel && log.introAddedAt && !log.introRemovedAt) log.introRemovedAt = t();
    if (!log.splashRemovedAt && log.splashAt && !document.getElementById('launch-splash')) log.splashRemovedAt = t();
  }).observe(document, {childList:true, subtree:true, attributes:true, attributeFilter:['class', 'data-launch-controller', 'data-app-ready']});
  window.addEventListener('jambaloop:app-ready', () => {
    log.appReadyAt = t();
    const panel = document.querySelector('dialog.brand-intro');
    log.atReady = {
      waiting:panel?.classList.contains('is-waiting') ?? null,
      splash:Boolean(document.getElementById('launch-splash')),
      // Only the waiting dots may move before the intro starts.
      animations:panel ? [...new Set(panel.getAnimations({subtree:true}).map(animation => animation.animationName))] : [],
    };
  });
}

async function slowPage(context, rate, {film = false} = {}) {
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(recorder);
  const cdp = await context.newCDPSession(page);
  if (rate > 1) await cdp.send('Emulation.setCPUThrottlingRate', {rate});
  if (film) {
    // Every frame the screen shows, as small JPEGs: what a viewer actually sees, in order.
    page.film = [];
    cdp.on('Page.screencastFrame', frame => {
      page.film.push(frame.data);
      cdp.send('Page.screencastFrameAck', {sessionId:frame.sessionId}).catch(() => {});
    });
    await cdp.send('Page.startScreencast', {format:'jpeg', quality:50, maxWidth:320, maxHeight:180});
    // Filming costs CPU: stop once the opening is up, so it does not slow the intro being measured.
    page.stopFilm = () => cdp.send('Page.stopScreencast').catch(() => {});
  }
  return page;
}

// Reads a filmed frame's brightness: overall, in the top band (where the site's header and logo sit) and in
// the middle band (where the splash logo sits). Decoded in a page of the same browser, so no extra packages.
async function frameLight(frames) {
  const probe = await browser.newPage();
  try {
    return await probe.evaluate(async list => Promise.all(list.map(async data => {
      const image = new Image();
      image.src = 'data:image/jpeg;base64,' + data;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), {width:image.width, height:image.height});
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      const band = (top, bottom) => {
        const {data:pixels} = context.getImageData(0, Math.floor(image.height * top), image.width, Math.max(1, Math.floor(image.height * (bottom - top))));
        let sum = 0, max = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const luma = .2126 * pixels[i] + .7152 * pixels[i + 1] + .0722 * pixels[i + 2];
          sum += luma; max = Math.max(max, luma);
        }
        return {mean:Math.round(sum / (pixels.length / 4)), max:Math.round(max)};
      };
      return {all:band(0, 1), top:band(0, .25), middle:band(.35, .65)};
    })), frames);
  } finally {
    await probe.close();
  }
}

const launch = page => page.evaluate(() => {
  const log = window.__launch;
  const gaps = log.frames.slice(1).map((at, index) => at - log.frames[index]).sort((a, b) => a - b);
  const mark = name => performance.getEntriesByName(name)[0]?.startTime;
  return {...log, frames:undefined,
    marks:{appReady:mark('jambaloop:app-ready'), introStart:mark('jambaloop:intro-start'), splashLifted:mark('jambaloop:splash-lifted')},
    // Paint timing entries can be delivered after the controller mutation. Compare their
    // actual startTime to the controller timestamp rather than snapshotting an empty list.
    paintedBeforeController:performance.getEntriesByType('paint')
      .filter(entry => entry.startTime <= log.controllerAt).map(entry => entry.name),
    fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
    firstPaint:performance.getEntriesByName('first-paint')[0]?.startTime,
    frameCount:gaps.length + 1,
    medianGap:gaps[Math.floor(gaps.length / 2)], p95Gap:gaps[Math.floor(gaps.length * .95)], longFrames:gaps.filter(gap => gap > 50).length,
    launchState:document.documentElement.getAttribute('data-launch'), gate:window.__jambaloopLaunch};
});
const round = value => value === undefined ? undefined : Math.round(value);

await mkdir('browser-screenshots', {recursive:true});
try {
  // ---- Fire TV Stick: 1280×720, six times slower CPU ----
  const fire = await browser.newContext({viewport:{width:1280, height:720}, userAgent:fireTvAgent});
  const tv = await slowPage(fire, throttle, {film:true});
  const navigated = Date.now();
  await tv.goto(site + '/', {waitUntil:'commit'});
  await tv.locator('#launch-splash').waitFor({state:'attached'});
  await tv.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0);
  await tv.screenshot({path:'browser-screenshots/launch-splash-tv-splash.png'});
  // The intro dialog appears in its waiting state: the same logo, nothing moving but the dots.
  await tv.locator('dialog.brand-intro[open]').waitFor({timeout:30000});
  await tv.stopFilm();
  assert.ok(await tv.locator('dialog.brand-intro').evaluate(panel => panel.classList.contains('is-waiting')
    || window.__launch.playingAt), 'the opening waits before it plays');
  await tv.waitForFunction(() => window.__launch.playingAt, null, {timeout:30000});
  await tv.waitForTimeout(1100);
  await tv.screenshot({path:'browser-screenshots/launch-splash-tv-intro.png'});
  await tv.locator('dialog.brand-intro').waitFor({state:'detached', timeout:15000});
  await tv.locator('.carousel-card[aria-current="true"]').waitFor();
  const tvLog = await launch(tv);
  report.fireTv = {wallMs:Date.now() - navigated, firstPaint:round(tvLog.firstPaint), fcp:round(tvLog.fcp), splashParsed:round(tvLog.splashAt),
    openingScript:round(tvLog.controllerAt), appReady:round(tvLog.marks.appReady), introStart:round(tvLog.marks.introStart),
    introEnd:round(tvLog.introRemovedAt), introMs:round(tvLog.introRemovedAt - tvLog.playingAt),
    readyToIntroMs:round(tvLog.marks.introStart - tvLog.marks.appReady), gate:tvLog.gate,
    frames:{count:tvLog.frameCount, medianGap:round(tvLog.medianGap), p95Gap:round(tvLog.p95Gap), over50ms:tvLog.longFrames}};
  assert.ok(tvLog.splashAt <= tvLog.controllerAt, 'the splash is in the page before the opening script runs');
  // What the viewer saw first: skip the browser's own blank (white) frames; the first frame the page painted
  // must be the splash: dark all over, nothing bright in the top band where the site's header would be.
  const light = await frameLight(tv.film.slice(0, 40));
  const firstPainted = light.findIndex(frame => frame.all.mean < 200);
  assert.ok(firstPainted >= 0, 'the page painted');
  const first = light[firstPainted];
  report.fireTv.firstFrameSeen = first;
  await writeFile('browser-screenshots/launch-splash-tv-first-frame.jpg', Buffer.from(tv.film[firstPainted], 'base64'));
  assert.ok(first.all.mean < 60 && first.top.max < 120, 'the first painted frame is the dark splash, not the site: ' + JSON.stringify(first));
  // first-paint is the splash itself (its navy and dots; the logo joins it as soon as its bytes are decoded).
  assert.ok(tvLog.paintedBeforeController.includes('first-paint'),
    'the splash was painted before any module script ran: ' + JSON.stringify(tvLog.paintedBeforeController));
  assert.equal(tvLog.introWaiting, true, 'the opening starts in its waiting state');
  assert.deepEqual(tvLog.atReady.animations.filter(name => name !== 'launch-dot'), [],
    'no part of the intro animates before the app is ready');
  assert.equal(tvLog.atReady.waiting, true, 'the intro is still waiting when the app reports ready');
  assert.ok(tvLog.marks.introStart > tvLog.marks.appReady, 'the intro starts only after the app is ready');
  assert.ok(tvLog.introRemovedAt - tvLog.playingAt >= 2150, 'the whole intro plays: ' + report.fireTv.introMs + ' ms');
  assert.equal(tvLog.launchState, 'done');
  assert.equal(await tv.locator('#launch-splash').count(), 0, 'the splash is gone');
  await tv.screenshot({path:'browser-screenshots/launch-splash-tv-home.png'});
  const centre = await tv.locator('.carousel-card[aria-current="true"]').getAttribute('data-mode');
  await tv.keyboard.press('ArrowRight');
  await tv.waitForTimeout(150);
  assert.equal(await tv.evaluate(() => document.activeElement?.dataset.mode), centre,
    'the remote\'s first press lands on the shelf\'s centre game');
  // A reload in the same session: no intro, the splash lifts once the page is ready.
  await tv.reload({waitUntil:'commit'});
  await tv.locator('.carousel-card[aria-current="true"]').waitFor();
  await tv.waitForFunction(() => document.documentElement.getAttribute('data-launch') === 'done');
  assert.equal(await tv.evaluate(() => Boolean(window.__launch.introAddedAt)), false, 'a reload does not repeat the intro');
  await fire.close();

  // ---- Phone: same order, no artificial waits ----
  const handset = await browser.newContext({viewport:{width:390, height:844}, userAgent:phoneAgent, isMobile:true, hasTouch:true});
  const phone = await slowPage(handset, Math.min(throttle, 2));
  await phone.goto(site + '/', {waitUntil:'commit'});
  await phone.waitForFunction(() => window.__launch.playingAt, null, {timeout:30000});
  await phone.waitForTimeout(900);
  await phone.screenshot({path:'browser-screenshots/launch-splash-phone-intro.png'});
  await phone.locator('dialog.brand-intro').waitFor({state:'detached', timeout:15000});
  const phoneLog = await launch(phone);
  report.phone = {firstPaint:round(phoneLog.firstPaint), fcp:round(phoneLog.fcp), appReady:round(phoneLog.marks.appReady), introStart:round(phoneLog.marks.introStart),
    introMs:round(phoneLog.introRemovedAt - phoneLog.playingAt), readyToIntroMs:round(phoneLog.marks.introStart - phoneLog.marks.appReady), gate:phoneLog.gate};
  assert.ok(phoneLog.marks.introStart > phoneLog.marks.appReady, 'the phone intro starts after the app is ready');
  assert.ok(phoneLog.introRemovedAt - phoneLog.playingAt >= 2150, 'the phone plays the whole intro');
  assert.ok(phoneLog.marks.introStart - phoneLog.marks.appReady < 4000, 'a phone is not held long after it is ready');
  await phone.screenshot({path:'browser-screenshots/launch-splash-phone-home.png'});

  // ---- QR join: the splash until the join form is ready, then straight in ----
  const joiner = await slowPage(handset, Math.min(throttle, 2));
  await joiner.goto(site + '/?join=123456', {waitUntil:'commit'});
  await joiner.locator('#launch-splash').waitFor({state:'attached'});
  await joiner.waitForFunction(() => document.documentElement.getAttribute('data-launch') === 'done', null, {timeout:30000});
  await joiner.locator('#dialog[open]').waitFor();
  const joinLog = await launch(joiner);
  report.join = {firstPaint:round(joinLog.firstPaint), fcp:round(joinLog.fcp), appReady:round(joinLog.marks.appReady), splashLifted:round(joinLog.marks.splashLifted), gate:joinLog.gate};
  assert.equal(joinLog.introAddedAt, undefined, 'a QR join never shows the intro');
  assert.ok(joinLog.marks.splashLifted >= joinLog.marks.appReady, 'the splash stays until the page is ready');
  await joiner.waitForFunction(() => !document.getElementById('launch-splash'));
  await joiner.screenshot({path:'browser-screenshots/launch-splash-join.png'});
  await handset.close();

  // ---- The opening's script never arrives: app.js lifts the splash by itself ----
  const bare = await browser.newContext({viewport:{width:1280, height:720}});
  const missing = await slowPage(bare, 1);
  await missing.route('**/opening-entry.js*', route => route.abort());
  await missing.goto(site + '/', {waitUntil:'domcontentloaded'});
  await missing.locator('.carousel-card[aria-current="true"]').waitFor();
  await missing.waitForFunction(() => !document.getElementById('launch-splash'));
  assert.equal(await missing.locator('.brand-intro').count(), 0);
  await bare.close();

  assert.deepEqual(errors, [], 'no page errors');
  console.log(JSON.stringify(report, null, 2));
  console.log(`PASS: splash first, intro only after the app is ready and played in full at ${throttle}x CPU throttling; phone, QR join and missing-opening paths go straight in.`);
} finally {
  await browser.close();
}
