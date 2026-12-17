// Turnbuckle Tussle · Main Event: how long the TV shows each thing that happened (stage 2, 17 December 2026).
// Shared by the server, which adds this show beat to the next step's deadline so nobody loses thinking time while the
// ring acts a move out, and by the TV, which fits its animation into the same beat. Phones show their controls at
// once; a computer player waits for the beat to end before it chooses. Plain data only.

/** Milliseconds per event type at normal speed. Anything not listed takes no time of its own. */
export const BEATS = Object.freeze({
  picked:1200,
  'pack-opened':3200,
  rolloff:3800,
  'opening-bell':2400,
  incoming:900,
  attack:3400,
  knockout:2400,
  'final-bell':3000,
  tag:2200,
  'climb-in':1200,
  withdrawn:600,
});
/** Extra time for the big moments: a Signature, a Finisher and a rare card's reveal. */
export const EXTRA = Object.freeze({signature:900, finisher:2200, foil:1200, prism:1800});
/** The longest a single update may hold the next step back. */
export const MAX_BEAT = 9000;

export function beatFor(event) {
  if (!event || typeof event.type !== 'string') return 0;
  let ms = BEATS[event.type] ?? 0;
  if (event.type === 'attack') ms += EXTRA[event.tier] ?? 0;
  if (event.type === 'pack-opened') ms += EXTRA[event.rarity] ?? 0;
  return ms;
}

/** The whole beat for one update's events (the engine's lastTurn.events). */
export function showBeatMs(events) {
  const total = (Array.isArray(events) ? events : []).reduce((sum, event) => sum + beatFor(event), 0);
  return Math.min(MAX_BEAT, total);
}
