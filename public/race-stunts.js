// Loaded only by a race view, not the launcher/replay data path.
import {SHOVE_MS, SPIN_MS, playing} from './race-replay.js';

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
