import { hasTouchscreen, isTvScreen, prepareTvScreen, readScreenChoice } from '../device.js';
import { enableRemote } from '../tv-remote.js';

// These pages live outside app.js, so they need the same TV setup as the
// launcher. A touchscreen following a room invitation is still a phone,
// including one that was temporarily used as the TV in an earlier game.
export function prepareMarbleScreen({ roomCode, isHost = () => false } = {}, env = globalThis) {
  readScreenChoice(env.location?.search ?? '');
  const joiningPhone = Boolean(roomCode) && !isHost() && hasTouchscreen(env.navigator, env);
  const tv = () => !joiningPhone && isTvScreen(env);
  if (!joiningPhone) prepareTvScreen(env.document, env);
  enableRemote(() => isHost() || tv(), env.window ?? env);
}
