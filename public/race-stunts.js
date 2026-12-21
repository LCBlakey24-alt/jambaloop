// The event is based on the race clock, so pause and replay preserve the pose.
const SHOVE_MS = 540;
const SPIN_MS = 1200;
const playing = (at, start, length) => Number.isFinite(start) && at >= start && at < start + length;

export function activeRaceStunts(racer, at) {
  const shove = playing(at, racer.shoveAt, SHOVE_MS) ? racer.shoveAt : 0;
  const hit = playing(at, racer.hitAt, SPIN_MS) ? racer.hitAt : 0;
  return shove || hit ? [shove, shove ? racer.shoveSide : 0, hit, hit ? racer.hitSide : 0] : undefined;
}

export function raceStuntPose(stunts, at, reduced = false) {
  const [shoveAt, shoveSide, hitAt, hitSide] = stunts ?? [];
  const shoving = shoveAt > 0 && playing(at, shoveAt, SHOVE_MS);
  const hit = hitAt > 0 && playing(at, hitAt, SPIN_MS);
  const s = shoving ? (at - shoveAt) / SHOVE_MS : 0;
  const h = hit ? (at - hitAt) / SPIN_MS : 0;
  // A quick lunge, a clearly visible contact beat, then settle back into the lane.
  const bump = Math.sin(Math.PI * s) ** 1.35 * (1.30 - .55 * s);
  const slide = Math.sin(Math.PI * h) ** .8;
  const turns = h + .07 * Math.sin(Math.PI * 2 * h);
  return {
    hit, shoving,
    lateral: reduced ? 0 : .88 * shoveSide * bump + .54 * hitSide * slide || 0,
    lunge: reduced ? 0 : -.33 * shoveSide * bump || 0,
    spin: reduced ? 0 : -hitSide * 4 * Math.PI * turns || 0,
  };
}

// Replay rows are sampled at 4 Hz. Use the original timestamp from the next
// sample if the impact has already happened between those two snapshots.
export function replayRaceStunts(before, after, at) {
  const pick = i => after?.[i] > 0 && after[i] <= at ? [after[i], after[i+1]] : [before?.[i] ?? 0, before?.[i+1] ?? 0];
  const [shoveAt, shoveSide] = pick(0);
  const [hitAt, hitSide] = pick(2);
  return activeRaceStunts({shoveAt:shoveAt || undefined,shoveSide,hitAt:hitAt || undefined,hitSide},at);
}
