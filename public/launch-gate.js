// Waits until the page is genuinely ready before the intro plays (owner report, 13 December 2026).
//
// On a Fire TV Stick the intro used to start at the same moment as the app's heavy scripts. The stick's main
// thread was busy parsing them, so the animation stuttered, its fixed timer ran out part-way through and the
// home screen appeared. Now the splash holds until all of these are true:
//   1. the app has drawn its first screen (markAppReady in app.js),
//   2. for an intro only, the page's fonts have loaded (document.fonts.ready),
//   3. the intro's pictures are decoded (img.decode()),
//   4. the main thread has settled: two animation frames, then an idle moment with time to spare.
// Only then does the intro start, so it plays smoothly and in full.
//
// Routes with no intro (join, restored room, repeat visit) skip the font wait and idle period:
// two frames after app readiness are enough to reveal the usable screen.
//
// Never stuck: after `capMs` the answer is 'timeout' whatever is still outstanding, and the caller goes straight
// in without the intro. If a picture fails to load the answer is 'asset-error' as soon as the app is ready
// (the caller skips the intro), without waiting on fonts or idle time.
import {appIsReady, appReadyEvent} from './launch-signal.js';

export const launchCapMs = 15000;
/** How long one idle check may wait, and how many it makes, before settling regardless. */
const idleTimeoutMs = 400;
const idleTries = 4;
/** An idle moment counts as settled when this much of it is left over. */
const idleSpareMs = 8;

function whenAppReady(win) {
  if (appIsReady(win.document)) return Promise.resolve();
  return new Promise(resolve => win.addEventListener(appReadyEvent, () => resolve(), {once:true}));
}

function fontsReady(win) {
  const ready = win.document?.fonts?.ready;
  return ready && typeof ready.then === 'function' ? Promise.resolve(ready).then(() => {}, () => {}) : Promise.resolve();
}

/** Resolves when every picture is decoded; rejects if any fails. */
function picturesDecoded(images) {
  return Promise.all(images.filter(Boolean).map(image => {
    if (typeof image.decode === 'function') return image.decode();
    if (image.complete) return image.naturalWidth === 0 ? Promise.reject(new Error('picture failed')) : undefined;
    return new Promise((resolve, reject) => {
      image.addEventListener('load', resolve, {once:true});
      image.addEventListener('error', () => reject(new Error('picture failed')), {once:true});
    });
  }));
}

function frame(win) {
  return new Promise(resolve => {
    if (typeof win.requestAnimationFrame === 'function') win.requestAnimationFrame(() => resolve());
    else win.setTimeout(resolve, 16);
  });
}

function idle(win) {
  return new Promise(resolve => {
    if (typeof win.requestIdleCallback === 'function') win.requestIdleCallback(resolve, {timeout:idleTimeoutMs});
    else win.setTimeout(() => resolve(undefined), 50);
  });
}

/** Two animation frames: the first screen has been styled, laid out and painted. */
async function twoFrames(win) {
  await frame(win);
  await frame(win);
}

/** Idle checks until one has time to spare (or the tries run out). */
async function idleMoment(win) {
  for (let tries = 0; tries < idleTries; tries++) {
    const deadline = await idle(win);
    if (!deadline || (!deadline.didTimeout && deadline.timeRemaining() >= idleSpareMs)) return;
  }
}

/**
 * @param {object} options
 * @param {Window} options.win
 * @param {HTMLImageElement[]} [options.images] pictures the intro shows (decoded before it starts)
 * @param {number} [options.capMs] give up and go straight in after this long
 * @param {boolean} [options.intro] an intro will play: also wait for fonts and an idle moment, so it starts smoothly.
 *   Without one (a join, a resumed room, a repeat visit) two frames after the first screen are enough:
 *   the splash lifts as soon as the page is usable, with no font or idle wait.
 * @returns {Promise<{status:'ready'|'timeout'|'asset-error', ms:number, steps:object}>} `steps` says when
 *   (ms after the start) each signal arrived, for the record.
 */
export function waitForLaunch({win = globalThis.window, images = [], capMs = launchCapMs, intro = true} = {}) {
  const now = () => win.performance?.now?.() ?? Date.now();
  const started = now();
  return new Promise(resolve => {
    let finished = false;
    const steps = {};
    const step = name => value => { steps[name] = Math.round(now() - started); return value; };
    const finish = status => {
      if (finished) return;
      finished = true;
      win.clearTimeout(cap);
      resolve({status, ms:Math.round(now() - started), steps});
    };
    const cap = win.setTimeout(() => finish('timeout'), capMs);
    const appReady = whenAppReady(win).then(step('app'));
    const pictures = picturesDecoded(images).then(step('pictures'));
    const fonts = intro ? fontsReady(win).then(step('fonts')) : Promise.resolve();
    pictures.catch(() => appReady.then(() => finish('asset-error')));
    Promise.all([appReady, fonts, pictures])
      .then(() => twoFrames(win)).then(step('frames'))
      .then(() => intro ? idleMoment(win) : undefined).then(step('settled'))
      .then(() => finish('ready'), () => {});
  });
}
