// Both TV pages hold opaque, authenticated room copies. A phone only waits
// while the TV hands its saved copy to the replacement server.
import { clearRoomKeep, roomKeep, saveRoomKeep } from './room-session.js';

export function createRoomKeeper(getSession, onResponse = () => {}, confirmAdultAccess) {
  let held, askedFor, askedAt = 0, unsupported, supported, restoring;
  let retrySession, retryAt = 0;
  let confirmationPause, adultApproval;
  const heldFor = code => held?.code === code ? held : roomKeep(code);

  function hold(code, body) {
    if (!body?.room || body.code !== code || getSession()?.code !== code || !getSession()?.host) return;
    const previous = heldFor(code);
    // A slow poll can complete after the final copy delivered over the TV stream.
    if (previous && previous.revision > body.revision) return;
    held = { code, room:body.room, revision:body.revision, digest:body.digest,
      faces:body.faces ?? (previous?.digest === body.digest ? previous?.faces : undefined) };
    saveRoomKeep(held);
  }

  async function ask() {
    const current = getSession();
    if (!current?.host || unsupported === current) return false;
    if (askedFor === current && Date.now() - askedAt < 4000) return supported === current;
    askedFor = current;
    askedAt = Date.now();
    const previousPause = confirmationPause;
    const previous = heldFor(current.code);
    const query = new URLSearchParams({ revision:String(previous?.revision ?? ''), faces:previous?.faces ? previous.digest : '' });
    try {
      const response = await fetch('/api/rooms/' + current.code + '/keep?' + query, {
        headers:{'x-game-key':current.key}, signal:AbortSignal.timeout(8000), cache:'no-store',
      });
      if (current !== getSession()) return;
      if (response.status === 404) unsupported = current;
      if (response.status === 200) {
        const body = await response.json();
        if (current !== getSession()) return;
        hold(current.code, body);
      }
      // A successful room poll can resume after another TV restored the room.
      // Only release a pause that already existed when this keep request began.
      if ((response.ok || response.status === 304) && previousPause?.session === current && confirmationPause === previousPause) confirmationPause = undefined;
      if (response.ok) supported = current;
    } catch { /* The next poll retries. */ }
    return supported === current;
  }

  function restore(current, onResult) {
    if (!current?.host || current !== getSession()) return false;
    const copy = heldFor(current.code);
    if (!copy) return false;
    if (confirmationPaused(current)) { onResult('confirmation-required'); return true; }
    if (restoring === current || (retrySession === current && Date.now() < retryAt)) return true;
    restoring = current;
    let retryDelay = 2000;
    const active = () => current === getSession() && heldFor(current.code)?.room === copy.room;
    const approved = () => adultApproval?.session === current && adultApproval.room === copy.room;
    const send = adultConfirmed => fetch('/api/rooms/restore', {
      method:'POST', headers:{'content-type':'application/json','x-game-key':current.key},
      body:JSON.stringify({room:copy.room,faces:copy.faces,...(adultConfirmed ? {adultConfirmed:true} : {})}),
      signal:AbortSignal.timeout(15000),
    });
    const pauseConfirmation = () => {
      confirmationPause = {session:current};
      adultApproval = undefined;
      return 'confirmation-required';
    };
    async function attempt(adultConfirmed = approved()) {
      const response = await send(adultConfirmed);
      if (!active()) return;
      if (response.ok) {
        unsupported = undefined;
        askedAt = 0;
        confirmationPause = undefined;
        adultApproval = undefined;
        onResponse(response);
        return 'restored';
      }
      if (response.status === 409) {
        // An old After Hours copy needs a new, explicit declaration. This is
        // different from an expired/conflicting copy: declining must retain it.
        let problem;
        try { problem = await response.json(); }
        catch { return 'retry'; }
        if (!active()) return;
        if (problem?.adultConfirmationRequired) {
          const scope = problem.adultConfirmationRequired;
          if (adultConfirmed || typeof confirmAdultAccess !== 'function' || !['group','player'].includes(scope)) return pauseConfirmation();
          let accepted = false;
          try { accepted = await confirmAdultAccess(scope); } catch { /* Keep the copy if confirmation cannot open. */ }
          if (!active()) return;
          if (accepted !== true) return pauseConfirmation();
          // Consent belongs only to this session and this exact sealed copy.
          // Retain it for a temporary network retry, never for a newer copy.
          adultApproval = {session:current,room:copy.room};
          return attempt(true);
        }
      }
      if ([400,403,404,409,410].includes(response.status)) {
        held = undefined;
        clearRoomKeep();
        adultApproval = undefined;
        return 'expired';
      }
      const seconds = Number(response.headers.get('retry-after'));
      if (Number.isFinite(seconds) && seconds > 0) retryDelay = Math.max(retryDelay, seconds * 1000);
      return 'retry';
    }
    attempt().catch(() => 'retry').then(result => {
      if (result === 'retry' && active()) {
        retrySession = current;
        retryAt = Date.now() + retryDelay;
      }
      if (restoring === current) restoring = undefined;
      // A newer copy or another room may have arrived during either request or
      // the confirmation dialog. Never apply this attempt's result to it.
      const latest = heldFor(current.code);
      if (result && current === getSession() && (!latest || latest.room === copy.room)) onResult(result);
    });
    return true;
  }

  function confirmationPaused(current = getSession()) {
    return Boolean(current && current === getSession() && confirmationPause?.session === current);
  }

  function retryConfirmation(current = getSession()) {
    if (!confirmationPaused(current)) return false;
    confirmationPause = undefined;
    retrySession = undefined;
    retryAt = 0;
    return true;
  }

  return {hold, ask, restore, confirmationPaused, retryConfirmation};
}

// The standard room and the Marble TV share the same newline-delimited stream.
// Empty heartbeats keep the connection fresh and can split at any byte.
// A frame the screen cannot draw is not a network failure. With onFrameFault it is reported there and the
// stream carries on with the next frame; a line that is not JSON still ends the read, so the caller reconnects.
export async function readRoomStream(response, active, onFrame, onChunk, onFrameFault) {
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
      if (!line) continue;
      const frame = JSON.parse(line);
      if (!onFrameFault) onFrame(frame);
      else try { onFrame(frame); } catch (error) { onFrameFault(error); }
    }
  }
}
