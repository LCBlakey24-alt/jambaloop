// Both TV pages hold opaque, authenticated room copies. A phone only waits
// while the TV hands its saved copy to the replacement server.
import { clearRoomKeep, roomKeep, saveRoomKeep } from './room-session.js';

export function createRoomKeeper(getSession, onResponse = () => {}) {
  let held, askedFor, askedAt = 0, unsupported, supported, restoring;
  let retrySession, retryAt = 0;
  const heldFor = code => held?.code === code ? held : roomKeep(code);

  function hold(code, body) {
    if (!body?.room || body.code !== code || getSession()?.code !== code || !getSession()?.host) return;
    const previous = heldFor(code);
    // A slow poll can complete after the final copy delivered over the TV stream.
    if (previous && previous.revision > body.revision) return;
    held = { code, room:body.room, revision:body.revision, digest:body.digest,
      faces:body.faces ?? (previous?.digest === body.digest ? previous.faces : undefined) };
    saveRoomKeep(held);
  }

  async function ask() {
    const current = getSession();
    if (!current?.host || unsupported === current) return false;
    if (askedFor === current && Date.now() - askedAt < 4000) return supported === current;
    askedFor = current;
    askedAt = Date.now();
    const previous = heldFor(current.code);
    const query = new URLSearchParams({ revision:String(previous?.revision ?? ''), faces:previous?.faces ? previous.digest : '' });
    try {
      const response = await fetch('/api/rooms/' + current.code + '/keep?' + query, {
        headers:{'x-game-key':current.key}, signal:AbortSignal.timeout(8000), cache:'no-store',
      });
      if (current !== getSession()) return;
      if (response.status === 404) unsupported = current;
      if (response.status === 200) hold(current.code, await response.json());
      if (response.ok) supported = current;
    } catch { /* The next poll retries. */ }
    return supported === current;
  }

  function restore(current, onResult) {
    if (!current?.host || current !== getSession()) return false;
    const copy = heldFor(current.code);
    if (!copy) return false;
    if (restoring === current || (retrySession === current && Date.now() < retryAt)) return true;
    restoring = current;
    let retryDelay = 2000;
    fetch('/api/rooms/restore', {
      method:'POST', headers:{'content-type':'application/json','x-game-key':current.key},
      body:JSON.stringify({room:copy.room,faces:copy.faces}), signal:AbortSignal.timeout(15000),
    }).then(response => {
      if (current !== getSession()) return;
      if (response.ok) { unsupported = undefined; askedAt = 0; onResponse(response); return 'restored'; }
      if ([400,403,404,409,410].includes(response.status)) {
        held = undefined;
        clearRoomKeep();
        return 'expired';
      }
      const seconds = Number(response.headers.get('retry-after'));
      if (Number.isFinite(seconds) && seconds > 0) retryDelay = Math.max(retryDelay, seconds * 1000);
      return 'retry';
    }).catch(() => 'retry').then(result => {
      if (result === 'retry' && current === getSession()) {
        retrySession = current;
        retryAt = Date.now() + retryDelay;
      }
      if (restoring === current) restoring = undefined;
      if (current === getSession()) onResult(result);
    });
    return true;
  }

  return {hold, ask, restore};
}

// The standard room and the Marble TV share the same newline-delimited stream.
// Empty heartbeats keep the connection fresh and can split at any byte.
export async function readRoomStream(response, active, onFrame, onChunk) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (active()) {
    const {value, done} = await reader.read();
    if (done || !active()) return;
    onChunk?.();
    buffer += decoder.decode(value, {stream:true});
    let at;
    while ((at = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0,at);
      buffer = buffer.slice(at+1);
      if (line) onFrame(JSON.parse(line));
    }
  }
}
