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
  // Match types (17 December 2026): a round's D100 order, a Gauntlet entrance, a lost move, a Tournament bout's result.
  'round-order':1400,
  entrance:2600,
  missed:500,
  bracket:2400,
  'bout-winner':3200,
  // Big groups (19 December 2026): the crowd's favourite gets its pop before a round's moves.
  crowd:1300,
});
/**
 * A Battle Royal or Gauntlet round plays every wrestler's move in one update, so each move is shown faster, and the
 * whole round may take longer than one turn (MAX_ROUND_BEAT) because it replaces up to eight separate turns.
 */
export const BRAWL_ATTACK = 1700;
export const BRAWL_KNOCKOUT = 1600;
export const MAX_ROUND_BEAT = 16000;
/** Extra time for the big moments: a Signature, a Finisher and a rare card's reveal. */
export const EXTRA = Object.freeze({signature:900, finisher:2200, foil:1200, prism:1800});
/** The longest a single update may hold the next step back. */
export const MAX_BEAT = 9000;

export function beatFor(event) {
  if (!event || typeof event.type !== 'string') return 0;
  if (event.type === 'attack' && event.result === 'blocked') return 1500;
  if (event.type === 'knockout' && event.how === 'pin') return 3400;
  if (event.type === 'attack' && event.brawl) return BRAWL_ATTACK + Math.round((EXTRA[event.tier] ?? 0) / 2);
  if (event.type === 'knockout' && event.how === 'over-the-top') return BRAWL_KNOCKOUT;
  let ms = BEATS[event.type] ?? 0;
  if (event.type === 'attack') ms += EXTRA[event.tier] ?? 0;
  if (event.type === 'pack-opened') ms += EXTRA[event.rarity] ?? 0;
  return ms;
}

/** The whole beat for one update's events (the engine's lastTurn.events). */
export function showBeatMs(events) {
  const list = Array.isArray(events) ? events : [];
  const total = list.reduce((sum, event) => sum + beatFor(event), 0);
  return Math.min(list.some(event => event?.type === 'round-order') ? MAX_ROUND_BEAT : MAX_BEAT, total);
}
