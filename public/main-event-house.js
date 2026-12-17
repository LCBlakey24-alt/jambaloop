// Turnbuckle Tussle · Main Event: the house collection, kept on the TV only (stage 2, 17 December 2026).
// One small record in the TV's own localStorage: how many matches this house has finished, the wrestlers and looks it
// has unlocked, and the rare cards pulled from the pack wheel (kept as trophies; in Pick they play as standard).
// No account and no server storage: the TV sends this record to its room before a match, the server checks it
// (main-event-roster.js sanitiseHouse) and hands back the next step of the unlock track when the match ends. Every
// storage call is wrapped, so a private window, a full disk or a blocked store simply plays as a new house.

export const HOUSE_KEY = 'jambaloop.mainEvent.collection';
/** Matches needed for each step of the track (public/main-event-roster.js UNLOCK_TRACK, after the new house). */
export const TRACK_STEPS = Object.freeze([1, 3, 5, 10, 20]);

const storeOf = storage => {
  try { return storage === undefined ? globalThis.localStorage : storage; } catch { return null; }
};

/** The stored record, or null for a new house (or when storage cannot be read). Never throws. */
export function loadHouse(storage) {
  try {
    const raw = storeOf(storage)?.getItem(HOUSE_KEY);
    if (!raw) return null;
    const house = JSON.parse(raw);
    if (!house || typeof house !== 'object' || Array.isArray(house)) return null;
    return {v:1, matches:Number.isInteger(house.matches) && house.matches >= 0 ? house.matches : 0,
      unlocked:Array.isArray(house.unlocked) ? house.unlocked.filter(id => typeof id === 'string') : [],
      rares:Array.isArray(house.rares) ? house.rares.filter(item => item && typeof item.id === 'string' && ['foil', 'prism'].includes(item.rarity)) : [],
      extras:Array.isArray(house.extras) ? house.extras.filter(id => typeof id === 'string') : [],
      ...(typeof house.lastGameId === 'string' && {lastGameId:house.lastGameId})};
  } catch { return null; }
}

/**
 * Keep what a finished match added. `unlocks` is the TV's own projection (unlocks.house is the whole new record);
 * `gameId` makes it exactly once: a second render of the same results, or a reload, changes nothing.
 * Returns {saved, house}.
 */
export function saveMatch(unlocks, gameId, storage) {
  const current = loadHouse(storage);
  if (!unlocks?.house || typeof gameId !== 'string') return {saved:false, house:current};
  if (current?.lastGameId === gameId) return {saved:false, house:current};
  const house = {v:1, matches:unlocks.house.matches, unlocked:[...unlocks.house.unlocked], rares:[...unlocks.house.rares],
    extras:[...unlocks.house.extras], lastGameId:gameId};
  try {
    storeOf(storage)?.setItem(HOUSE_KEY, JSON.stringify(house));
    return {saved:true, house};
  } catch { return {saved:false, house:current}; }
}

/** The next step of the track after `matches` finished matches, or null once the track is complete. */
export const nextStep = matches => TRACK_STEPS.find(step => step > (matches ?? 0)) ?? null;
