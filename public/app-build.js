// Keeping a phone's game files in step with the server after an update.
//
// Every room API response carries the server's build id (X-Jambaloop-Build). A new build means the server
// was redeployed and restarted. Rooms live in the server's memory (#41), so the old rooms are gone too.
// A phone or installed app that stays open across that restart is still running the old scripts. Those
// scripts may not match the new server, so the page reloads to fetch the new files, and the saved room
// session then rejoins or explains that the room has ended.
//
// Reload loops are prevented: a page reloads at most once for any one build, and at most `limit` times
// in a tab's session. Two servers answering in turn during a deploy cannot keep a phone reloading. If
// session storage is unavailable, nothing reloads, because the limit could not be kept.
export const BUILD_HEADER = 'x-jambaloop-build';
const KEY = 'jambaloop-build-reloads';

export function buildWatcher({ storage, reload = () => globalThis.location.reload(), limit = 3 } = {}) {
  let current;
  return function seen(build) {
    if (!build) return false;
    if (current === undefined || build === current) {
      current = build;
      return false;
    }
    let reloaded;
    try {
      // With cookies and site data blocked, reading window.sessionStorage itself throws. It is read here,
      // inside the guard, and not as this function's default: the watcher is created while app.js loads.
      storage ??= globalThis.sessionStorage;
      reloaded = JSON.parse(storage.getItem(KEY) || '[]');
      if (!Array.isArray(reloaded)) reloaded = [];
    } catch {
      return false;
    }
    if (reloaded.includes(build) || reloaded.length >= limit) {
      current = build;
      return false;
    }
    try {
      storage.setItem(KEY, JSON.stringify([...reloaded, build]));
    } catch {
      return false;
    }
    reload();
    return true;
  };
}

/** Note the build on a fetch Response from the room API. */
export const noteBuild = (watcher, response) => watcher(response?.headers?.get?.(BUILD_HEADER) ?? '');

/**
 * What the room's connection strip says while it is not connected. Offline, it says so plainly: games are
 * live, so nothing can be played until this phone is back online.
 */
export const connectionMessage = online => online === false
  ? 'No connection. Games are live, so reconnect to Wi-Fi or mobile data to keep playing.'
  : 'Reconnecting to this room…';
