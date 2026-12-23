// Rare Find's reveal, shared by the server (which decides when) and the screens (which draw it).
// The answers come up one at a time, the most common first and the rarest last (owner, 23 December 2026:
// give enough time for a dramatic reveal). A big room sees its twelve rarest this way; the rest are counted.
export const RARE_SHOWN = 12;
const LEAD = 1600, HUSH = 1500, SETTLE = 1800;

/** When each of `count` answers appears, and when the scores follow, in milliseconds from the start. */
export function rareRevealPlan(count) {
  const steps = Math.min(RARE_SHOWN, Math.max(0, count));
  const gap = steps ? Math.max(1000, Math.min(2400, Math.round(14000 / steps))) : 0;
  const at = Array.from({length: steps}, (_, step) => LEAD + step * gap + (steps > 1 && step === steps - 1 ? HUSH : 0));
  return {at, duration: steps ? at.at(-1) + SETTLE : 0};
}

/** How many answers are up after `elapsed` milliseconds, and whether the reveal is over. */
export function rareRevealAt(count, elapsed) {
  const {at, duration} = rareRevealPlan(count);
  return {up: at.filter(time => time <= elapsed).length, done: elapsed >= duration, next: [...at, duration].find(time => time > elapsed)};
}
