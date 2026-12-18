// The launch splash and the "app is ready" signal (owner report, 13 December 2026).
//
// index.html paints a static splash (#launch-splash: the logo on navy) before any script runs. The opening
// (opening-entry.js → launch-splash.js) holds it until the app has drawn its first screen, then plays the
// intro or simply lifts the splash. app.js says when that first screen is drawn by calling markAppReady().
//
// The signal lives on the page itself (an attribute plus an event), not in a shared module, so it works even
// when the two scripts arrive with different addresses, and so app.js can still lift the splash by itself if
// the opening's script never arrived.
export const appReadyEvent = 'jambaloop:app-ready';
const splashId = 'launch-splash';

export function appIsReady(doc = globalThis.document) {
  return Boolean(doc?.documentElement?.hasAttribute('data-app-ready'));
}

/** The opening has taken charge of the splash: app.js leaves it alone. */
export function claimLaunchSplash(doc = globalThis.document) {
  doc?.documentElement?.setAttribute('data-launch-controller', '');
}

/** app.js: the first screen (home shelf, join form, room) is in the page. */
export function markAppReady(win = globalThis.window) {
  const doc = win?.document;
  if (!doc?.documentElement || appIsReady(doc)) return;
  doc.documentElement.setAttribute('data-app-ready', '');
  try { win.performance?.mark?.('jambaloop:app-ready'); } catch {}
  try { win.dispatchEvent(new win.Event(appReadyEvent)); } catch {}
  // Nobody is holding the splash (the opening's script failed to load): lift it now.
  if (!doc.documentElement.hasAttribute('data-launch-controller')) removeLaunchSplash(doc, {win});
}

/**
 * Lifts the splash. With `fade`, it fades out over a fifth of a second (opacity only, so it costs the main
 * thread nothing) and stops catching taps at once.
 */
export function removeLaunchSplash(doc = globalThis.document, {fade = true, win = globalThis.window} = {}) {
  const splash = doc?.getElementById?.(splashId);
  doc?.documentElement?.setAttribute('data-launch', 'done');
  if (!splash || splash.dataset.leaving === 'true') return;
  splash.dataset.leaving = 'true';
  try { win?.performance?.mark?.('jambaloop:splash-lifted'); } catch {}
  if (!fade) { splash.remove(); return; }
  splash.classList.add('is-leaving');
  // The fade lasts 0.22 s; the element goes once it is over (a timer, as a hidden tab sends no transition events).
  (win?.setTimeout ?? setTimeout)(() => splash.remove(), 320);
}
