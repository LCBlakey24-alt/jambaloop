// Start independently of the game modules. The app can still initialise every
// entry route if this optional opening (or its artwork) fails to load: app.js then
// lifts the launch splash by itself (launch-signal.js).
import {prepareTvScreen, readScreenChoice} from './device.js';
import {runLaunch} from './launch-splash.js';
import {restoreRoomSession} from './room-session.js';

const screenCheck = readScreenChoice();
prepareTvScreen();
// Joining a room and restoring a session always take priority over the opening:
// they keep the splash only until the page is ready, then go straight in.
runLaunch({hasSession:Boolean(restoreRoomSession()), screenCheck});
