// How Jambaloop opens (owner report, 13 December 2026: "show an image and wait for everything to load, and
// once everything's loaded, start the intro, then open the games").
//
// 1. index.html paints the static splash (logo on navy, three slowly pulsing dots) before any script runs.
// 2. On a fresh home visit the opening dialog appears on top of it in its waiting state, which looks the same.
// 3. launch-gate.js waits until the app has drawn its first screen, fonts and pictures are ready and the main
//    thread has settled. Then the intro plays in full (its timer starts only now), and the home screen is
//    underneath when it ends.
// 4. Joining a room, resuming a session, ?join, ?room, the screen check and repeat visits have no intro: the
//    splash simply lifts as soon as the page is ready.
// Never stuck: after 15 s, or if a picture fails, the intro is skipped and the splash lifts (once the app is
// ready, or at the cap). A CSS fallback in index.html also lifts the splash if no script runs at all.
import {showBrandIntro} from './brand-intro.js';
import {launchCapMs, waitForLaunch} from './launch-gate.js';
import {claimLaunchSplash, removeLaunchSplash} from './launch-signal.js';

/**
 * @returns {Promise<{status:string, ms:number, intro:'played'|'skipped'|'none'}>|undefined}
 */
export function runLaunch({win = window, hasSession = false, screenCheck = false, capMs = launchCapMs} = {}) {
  const doc = win.document;
  if (!doc.getElementById('launch-splash')) {
    // A page from before the splash. If it has already painted the site, leave it in place
    // instead of covering it with a late opening.
    if (!win.performance?.getEntriesByName?.('first-contentful-paint').length) showBrandIntro({win, hasSession, screenCheck});
    return undefined;
  }
  claimLaunchSplash(doc);
  const html = doc.documentElement;
  let intro;
  // data-launch on <html>: waiting → intro (while it plays) → done. Tests and the TV app can read it.
  const introClosed = () => { if (html.getAttribute('data-launch') === 'intro') html.setAttribute('data-launch', 'done'); };
  try { intro = showBrandIntro({win, hasSession, screenCheck, waiting:true, onClose:introClosed}); } catch { intro = undefined; }
  html.setAttribute('data-launch', 'waiting');
  return waitForLaunch({win, images:intro?.images ?? [], capMs, intro:Boolean(intro)}).then(result => {
    let outcome = intro ? 'skipped' : 'none';
    if (intro && !intro.closed) {
      if (result.status === 'ready' && intro.play()) {
        outcome = 'played';
        try { win.performance?.mark?.('jambaloop:intro-start'); } catch {}
      } else intro.close();
    }
    // Under a playing intro the splash is already hidden: drop it at once so the intro's
    // closing dissolve shows the home screen. Otherwise fade it away.
    removeLaunchSplash(doc, {win, fade:outcome !== 'played'});
    if (outcome === 'played') html.setAttribute('data-launch', 'intro');
    const record = {...result, intro:outcome};
    win.__jambaloopLaunch = record;
    return record;
  });
}
