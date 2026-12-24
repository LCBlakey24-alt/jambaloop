// The launch splash and the ready-gated intro (owner report, 13 December 2026): on a Fire TV Stick the intro
// started while the app's scripts were still loading, stuttered and was cut short by its fixed timer. Now a
// static splash paints first, the intro waits until the page is ready, and then plays in full.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {launchCapMs, waitForLaunch} from '../public/launch-gate.js';
import {runLaunch} from '../public/launch-splash.js';
import {appReadyEvent, markAppReady, removeLaunchSplash} from '../public/launch-signal.js';
import {showBrandIntro} from '../public/brand-intro.js';

const tick = () => new Promise(resolve => setImmediate(resolve));
async function settle(times = 12) { for (let i = 0; i < times; i++) await tick(); }

function fakeElement(extra = {}) {
  const listeners = {};
  const classes = new Set();
  return {
    dataset:{}, attributes:new Map(), isConnected:true, removed:false,
    classList:{add:(...names) => names.forEach(name => classes.add(name)), remove:(...names) => names.forEach(name => classes.delete(name)),
      contains:name => classes.has(name)},
    set className(value) { classes.clear(); value.split(/\s+/).filter(Boolean).forEach(name => classes.add(name)); },
    get className() { return [...classes].join(' '); },
    setAttribute(name, value) { this.attributes.set(name, String(value)); },
    getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; },
    hasAttribute(name) { return this.attributes.has(name); },
    addEventListener(type, fn) { (listeners[type] ??= []).push(fn); },
    removeEventListener(type, fn) { listeners[type] = (listeners[type] ?? []).filter(item => item !== fn); },
    emit(type) { for (const fn of listeners[type] ?? []) fn({type}); },
    remove() { this.removed = true; this.isConnected = false; },
    ...extra,
  };
}

/**
 * A page with the launch splash. `images` are the intro's pictures: each has decode() that waits for
 * picture.load() or picture.fail(). Animation frames and idle callbacks run on the next turn.
 */
function fakePage({search = '', reduced = false, seen = false, splash = true, fonts} = {}) {
  const timers = [];
  const events = {};
  const html = fakeElement();
  const splashEl = splash ? fakeElement({id:'launch-splash'}) : null;
  const pictures = [];
  let panel;
  const picture = () => {
    let done, failed;
    const promise = new Promise((resolve, reject) => { done = resolve; failed = reject; });
    promise.catch(() => {});
    const element = fakeElement({decode:() => promise});
    element.load = () => done(); element.fail = () => failed(new Error('no picture'));
    pictures.push(element);
    return element;
  };
  const doc = {
    documentElement:html, activeElement:null, visibilityState:'visible',
    body:{append(element) { element.isConnected = true; }},
    fonts:{ready:fonts ?? Promise.resolve()},
    getElementById:id => id === 'launch-splash' && splashEl && !splashEl.removed ? splashEl : null,
    querySelector:selector => selector === 'dialog.brand-intro' && panel && !panel.removed ? panel : null,
    createElement() {
      const button = fakeElement();
      const wordmark = picture();
      const symbol = picture();
      panel = fakeElement({
        open:false,
        showModal() { this.open = true; },
        close() { this.open = false; },
        set innerHTML(value) { this.html = value; },
        querySelector:selector => selector === 'button' ? button : selector === '.brand-intro-wordmark' ? wordmark : fakeElement(),
        querySelectorAll:() => [wordmark, symbol],
        button,
      });
      return panel;
    },
    addEventListener() {}, removeEventListener() {},
  };
  let storage = seen ? 'seen' : null;
  const win = {
    document:doc, location:{search},
    performance:{now:() => performance.now(), mark() {}, getEntriesByName:() => []},
    sessionStorage:{getItem:() => storage, setItem:(key, value) => { storage = value; }},
    matchMedia:query => ({matches:reduced && query.includes('reduce')}),
    setTimeout(fn, ms) { const timer = {fn, ms, cleared:false}; timers.push(timer); // Short timers (the tests' own caps, the splash fade) run for real; long ones are only recorded.
      if (ms <= 400) timer.id = setTimeout(() => { if (!timer.cleared) fn(); }, ms); return timer; },
    clearTimeout(timer) { if (timer) { timer.cleared = true; clearTimeout(timer.id); } },
    requestAnimationFrame:fn => setImmediate(() => fn(performance.now())),
    requestIdleCallback:fn => setImmediate(() => fn({didTimeout:false, timeRemaining:() => 30})),
    addEventListener(type, fn) { (events[type] ??= []).push(fn); },
    removeEventListener(type, fn) { events[type] = (events[type] ?? []).filter(item => item !== fn); },
    dispatchEvent(event) { for (const fn of events[event.type] ?? []) fn(event); return true; },
    Event:class { constructor(type) { this.type = type; } },
  };
  return {win, doc, html, splash:splashEl, pictures, timers, get panel() { return panel; },
    loadPictures() { pictures.forEach(item => item.load()); },
    ready() { markAppReady(win); }};
}

test('the gate waits for the app, fonts, decoded pictures and a settled main thread, in any order', async () => {
  let fontsLoaded;
  const page = fakePage({fonts:new Promise(resolve => { fontsLoaded = resolve; })});
  const images = [page.doc.createElement().querySelector('.brand-intro-wordmark')];
  let result;
  waitForLaunch({win:page.win, images, capMs:5000}).then(value => { result = value; });
  await settle();
  assert.equal(result, undefined, 'nothing is ready yet');
  page.ready();
  await settle();
  assert.equal(result, undefined, 'the app alone is not enough');
  fontsLoaded();
  await settle();
  assert.equal(result, undefined, 'the pictures are still decoding');
  page.loadPictures();
  await settle();
  assert.equal(result?.status, 'ready');
  assert.deepEqual(Object.keys(result.steps).sort(), ['app', 'fonts', 'frames', 'pictures', 'settled']);
  assert.equal(launchCapMs, 15000, 'the safety cap is 15 seconds');
});

test('the gate also notices an app that was ready before it started listening', async () => {
  const page = fakePage();
  page.ready();
  assert.equal(page.html.hasAttribute('data-app-ready'), true);
  const result = await waitForLaunch({win:page.win, capMs:5000});
  assert.equal(result.status, 'ready');
});

test('the gate gives up at the cap instead of leaving anyone on the splash', async () => {
  const page = fakePage();
  const result = await waitForLaunch({win:page.win, capMs:20});
  assert.equal(result.status, 'timeout');
});

test('a picture that fails skips the intro as soon as the app is ready, without waiting for fonts', async () => {
  const page = fakePage({fonts:new Promise(() => {})});
  const images = [page.doc.createElement().querySelector('.brand-intro-wordmark')];
  let result;
  waitForLaunch({win:page.win, images, capMs:5000}).then(value => { result = value; });
  images[0].fail();
  await settle();
  assert.equal(result, undefined, 'still waiting for the app to draw its first screen');
  page.ready();
  await settle();
  assert.equal(result?.status, 'asset-error');
});

test('a fresh home visit: the intro waits motionless, starts only once ready, and then its full timer runs', async () => {
  const page = fakePage();
  const launch = runLaunch({win:page.win, capMs:5000});
  assert.ok(page.panel, 'the opening is on screen, in its waiting state');
  assert.equal(page.panel.classList.contains('is-waiting'), true);
  assert.equal(page.panel.classList.contains('is-playing'), false);
  assert.equal(page.html.getAttribute('data-launch'), 'waiting');
  assert.equal(page.html.hasAttribute('data-launch-controller'), true, 'app.js leaves the splash to the opening');
  assert.deepEqual(page.timers.map(timer => timer.ms), [5000], 'only the safety cap: no intro timer yet');
  page.loadPictures();
  await settle();
  assert.equal(page.panel.classList.contains('is-playing'), false, 'still waiting for the app');
  assert.equal(page.splash.removed, false, 'the splash stays up');
  page.ready();
  const result = await launch;
  assert.equal(result.intro, 'played');
  assert.equal(page.panel.classList.contains('is-playing'), true);
  assert.equal(page.panel.classList.contains('is-waiting'), false);
  assert.deepEqual(page.timers.filter(timer => !timer.cleared).map(timer => timer.ms), [2250], 'the close timer starts with the intro');
  assert.equal(page.splash.removed, true, 'the splash under the intro is dropped at once');
  assert.equal(page.html.getAttribute('data-launch'), 'intro');
  page.panel.button.emit('click');
  assert.equal(page.panel.removed, true, 'Skip still closes it');
  assert.equal(page.html.getAttribute('data-launch'), 'done');
});

test('reduced motion: the same wait, then a brief static card', async () => {
  const page = fakePage({reduced:true});
  const launch = runLaunch({win:page.win, capMs:5000});
  page.loadPictures();
  page.ready();
  await launch;
  assert.deepEqual(page.timers.filter(timer => !timer.cleared).map(timer => timer.ms), [450]);
});

test('Skip while waiting: no intro later, and the splash lifts once the page is ready', async () => {
  const page = fakePage();
  const launch = runLaunch({win:page.win, capMs:5000});
  page.panel.button.emit('click');
  assert.equal(page.panel.removed, true);
  assert.equal(page.splash.removed, false, 'the page behind is not ready yet');
  page.loadPictures();
  page.ready();
  const result = await launch;
  assert.equal(result.intro, 'skipped');
  assert.equal(page.splash.classList.contains('is-leaving'), true, 'the splash fades away');
});

test('joining, a saved room, the screen check and repeat visits keep the splash until ready, with no intro', async () => {
  for (const [options, launchOptions] of [
    [{search:'?join=123456'}, {}], [{search:'?room=123456'}, {}], [{}, {hasSession:true}],
    [{}, {screenCheck:true}], [{seen:true}, {}],
  ]) {
    const page = fakePage(options);
    const launch = runLaunch({win:page.win, capMs:5000, ...launchOptions});
    assert.equal(page.panel, undefined, JSON.stringify(options) + ' has no intro');
    await settle();
    assert.equal(page.splash.removed || page.splash.classList.contains('is-leaving'), false, 'splash held until the page is ready');
    page.ready();
    const result = await launch;
    assert.equal(result.intro, 'none');
    assert.equal(result.status, 'ready');
    assert.equal(page.splash.classList.contains('is-leaving'), true, 'then straight in');
    assert.equal(page.html.getAttribute('data-launch'), 'done');
  }
});

test('the cap and a failed picture both go straight in without the intro', async () => {
  const stalled = fakePage();
  const capped = await runLaunch({win:stalled.win, capMs:20});
  assert.equal(capped.status, 'timeout');
  assert.equal(capped.intro, 'skipped');
  assert.equal(stalled.panel.removed, true, 'the waiting intro is closed, never played');
  assert.equal(stalled.panel.classList.contains('is-playing'), false);
  assert.equal(stalled.splash.classList.contains('is-leaving'), true);

  const broken = fakePage();
  const launch = runLaunch({win:broken.win, capMs:5000});
  broken.pictures[0].fail();
  broken.ready();
  const result = await launch;
  assert.equal(result.status, 'asset-error');
  assert.equal(broken.panel.classList.contains('is-playing'), false);
  assert.equal(broken.splash.classList.contains('is-leaving'), true);
});

test('app.js lifts the splash itself only when the opening never took charge of it', () => {
  const alone = fakePage();
  markAppReady(alone.win);
  assert.equal(alone.splash.classList.contains('is-leaving'), true, 'opening script missing: the app lifts it');
  const held = fakePage();
  held.html.setAttribute('data-launch-controller', '');
  let heard = false;
  held.win.addEventListener(appReadyEvent, () => { heard = true; });
  markAppReady(held.win);
  assert.equal(heard, true, 'the opening hears the app is ready');
  assert.equal(held.splash.classList.contains('is-leaving'), false, 'and lifts the splash itself');
  removeLaunchSplash(held.doc, {win:held.win, fade:false});
  assert.equal(held.splash.removed, true);
});

test('called directly, the opening still plays at once, as before', () => {
  const page = fakePage({splash:false});
  const intro = showBrandIntro({win:page.win});
  assert.equal(page.panel.classList.contains('is-playing'), true);
  assert.deepEqual(page.timers.map(timer => timer.ms), [2250]);
  intro.close();
  const waiting = fakePage({splash:false});
  const held = showBrandIntro({win:waiting.win, waiting:true});
  assert.deepEqual(waiting.timers, [], 'a waiting opening starts no timer');
  assert.equal(held.play(), true);
  assert.equal(held.play(), false, 'play starts it only once');
  assert.deepEqual(waiting.timers.map(timer => timer.ms), [2250]);
  held.close();
});

test('the static splash is the first thing in the page, styled inline before any stylesheet or script', () => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const style = head.indexOf('<style id="launch-splash-style">');
  assert.ok(style > 0, 'the splash has its own inline style');
  assert.ok(style < head.indexOf('<link rel="stylesheet"'), 'ahead of every stylesheet');
  assert.ok(style < head.search(/<script\b/), 'ahead of every script');
  assert.doesNotMatch(head, /blocking="render"/, 'nothing holds the first paint back for a script');
  const inline = head.slice(style, head.indexOf('</style>', style));
  assert.doesNotMatch(inline, /url\(|@import/, 'the splash needs no other file to paint');
  const body = html.slice(html.indexOf('>', html.indexOf('<body')) + 1).trimStart();
  assert.match(body, /^<div id="launch-splash" role="status">/, 'the splash is the first element in the body');
  const splash = body.slice(0, body.indexOf('</div></div>') + 12);
  assert.match(splash, /<img src="\/branding\/jambaloop-logo-white\.webp"/, 'it shows the preloaded logo');
  assert.match(splash, /class="launch-splash-text">Jambaloop</, 'with a text fallback if the logo is slow or missing');
  assert.match(head, /<link rel="preload" as="image" href="\/branding\/jambaloop-logo-white\.webp">/);
  // Only opacity animates in the splash: it runs on the compositor while scripts load.
  for (const [, frames] of inline.matchAll(/@keyframes [\w-]+\{([^@]*?\})\}/g)) {
    for (const [, property] of frames.matchAll(/([a-z-]+):/g)) assert.ok(['opacity', 'visibility', 'pointer-events'].includes(property), property);
  }
  assert.match(inline, /prefers-reduced-motion:reduce\)\{\.launch-dots i\{animation:none/, 'reduced motion: the dots hold still');
  assert.match(inline, /animation:launch-splash-giveup \.3s 30s forwards/, 'a no-script fallback lifts the splash');
});

test('the intro animates only transform and opacity, and only once it is playing', () => {
  const css = readFileSync(new URL('../public/brand-intro.css', import.meta.url), 'utf8');
  const motion = css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference)'));
  for (const [, name, body] of motion.matchAll(/@keyframes ([\w-]+) \{([\s\S]*?\})\s*\}/g)) {
    for (const [, property] of body.matchAll(/([a-z-]+):/g)) assert.ok(['transform', 'opacity'].includes(property), name + ' animates ' + property);
  }
  for (const rule of motion.matchAll(/^\s*([^@{}\n][^{}]*)\{animation: opening/gm)) {
    assert.match(rule[1], /\.is-playing/, 'gated on .is-playing: ' + rule[1].trim());
  }
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /clip-path/, 'no per-frame repaint for the title');
});
