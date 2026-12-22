// Turnbuckle Tussle · Card Clash: how long the TV acts out each step's events (22 December 2026). Shared by the
// server (the next step's clock starts after the show) and the TV (it schedules the animation with the same numbers),
// so a phone's choice time never overlaps the cards still fighting on the TV.
const FAST = 0.72; // Battle Royal rounds act out every card's move, so each one plays quicker.

/** Milliseconds each event takes on the TV, in order; the beat is their sum (capped). */
export function eventBeats(events = []) {
  const brawl = events.some(event => event.type === 'round');
  return events.map(event => {
    switch (event.type) {
    case 'reveal': return 1400 + 350 * (event.cards?.length ?? 0);
    case 'bell': return 1500;
    case 'bout-start': return 2400;
    case 'round': return 500;
    case 'attack': {
      const base = event.tier === 'finisher' ? 4200 : event.tier === 'signature' ? 3400 : event.result === 'hit' ? 2300 : 2000;
      return Math.round(base * (brawl ? FAST : 1));
    }
    case 'unlock': return 900;
    case 'spent': return 500;
    case 'pin': return 3400;
    case 'redirect': case 'skipped': return 250;
    case 'bout-end': return 2600;
    case 'final-bell': return 1800;
    case 'winner': return 3200;
    default: return 0;
    }
  });
}
export const BEAT_CAP_MS = 24000;
export function showBeatMs(events = []) {
  return Math.min(BEAT_CAP_MS, eventBeats(events).reduce((sum, ms) => sum + ms, 0));
}
