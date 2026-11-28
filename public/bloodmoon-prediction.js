// A spectator's guess is local to this tab. Keep a single seat ID, with no
// session credential, role, score or history. Storage can be unavailable.
const storageKey = 'jambaloop-bloodmoon-prediction';
export const nobody = 'nobody';

export function predictionStore(getStorage) {
  let memory;
  function write(record) {
    memory = record;
    try {
      if (record) getStorage().setItem(storageKey, JSON.stringify(record));
      else getStorage().removeItem(storageKey);
    } catch { /* In-memory play still works when browser storage is unavailable. */ }
  }
  function context(state) {
    if (!state?.code || !state.player?.id || !state.party?.night) return undefined;
    return JSON.stringify([state.code, state.game, state.party.night, state.player.id]);
  }
  function get(state) {
    let record = memory;
    if (!record) {
      try { record = JSON.parse(getStorage().getItem(storageKey)); } catch { return undefined; }
    }
    if (!record) return undefined;
    if (state.phase === 'finished' || record.context !== context(state) || typeof record.id !== 'string') {
      write(undefined);
      return undefined;
    }
    return record.id;
  }
  function choose(state, id, game, night) {
    const scope = context(state);
    if (!scope || state.phase !== 'blood-night' || state.party.you?.alive !== false
      || game !== state.game || night !== state.party.night || get(state)) return false;
    if (id !== nobody && !state.party.seats.some(seat => seat.alive && seat.id === id)) return false;
    write({ context: scope, id });
    return true;
  }
  return { get, choose };
}

export const predictions = predictionStore(() => window.sessionStorage);

export function predictionResult(id, dawn) {
  if (!id || !dawn) return undefined;
  if (dawn.victim === null) return id === nobody;
  if (typeof dawn.victim?.id === 'string') return id === dawn.victim.id;
  return undefined;
}
