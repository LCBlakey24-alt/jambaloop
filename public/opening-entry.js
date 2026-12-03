// Start independently of the game modules. The app can still initialise every
// entry route if this optional opening (or its artwork) fails to load.
import {showBrandIntro} from './brand-intro.js';
import {prepareTvScreen, readScreenChoice} from './device.js';
import {restoreRoomSession} from './room-session.js';

const screenCheck = readScreenChoice();
prepareTvScreen();
// Older WebViews may ignore blocking="render". If they have already painted
// the site, leave it in place instead of covering it with a late opening.
if (!performance.getEntriesByName?.('first-contentful-paint').length) {
  showBrandIntro({hasSession:Boolean(restoreRoomSession()), screenCheck});
}
