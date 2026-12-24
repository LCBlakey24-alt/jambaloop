// Pinfall Party's sounds: recordings of a real bowling alley (public/audio/sfx/bowl-*.mp3, all CC0; see
// docs/BRANDING_ASSETS.md). The TV works out what to play from the roll it is drawing, so the crash lands with the
// ball. Nothing plays for a roll that is over, or for the slow replay.
import { playSfx } from './sfx.js';

const QUIET_TICKS = 20; // a twelfth of a second: pins falling together are one crash

/**
 * What to sound for this picture of the roll. `frame` is {id, tick, down, total, gutters, balls}: pins down so far, how
 * many will be down at the end, balls in the gutter so far and balls thrown. Returns {next, cue, count, first}.
 */
export function bowlingBeat(previous, frame) {
  const gutters = frame.gutters ?? 0;
  if (previous?.id !== frame.id) {
    return {next: {...frame, gutters, clacked: -Infinity, hit: frame.down > 0}, cue: frame.tick < 45 ? 'roll' : null};
  }
  if (frame.tick <= previous.tick) return {next: previous, cue: null};
  const count = Math.max(0, frame.down - previous.down);
  const impact = count > 0 && frame.tick - previous.clacked >= QUIET_TICKS;
  const next = {...frame, gutters, clacked: impact ? frame.tick : previous.clacked, hit: previous.hit || impact};
  if (impact) return {next, cue: 'pins', count, first: !previous.hit};
  return {next, cue: gutters > previous.gutters ? 'gutter' : null};
}

/** The recording for a cue, and how loud. The first crash is as big as the whole throw; the rest are pins catching pins. */
export function bowlingClip({cue, count = 0, first = false}, total = count) {
  if (cue === 'roll') return ['bowl-roll', .5];
  if (cue === 'gutter') return ['bowl-gutter', .55];
  if (cue !== 'pins') return undefined;
  const size = first ? Math.max(total, count) : count;
  if (size >= 8) return ['bowl-strike', first ? .75 : .5];
  if (size >= 3) return ['bowl-pins', first ? .65 : .4];
  return [count % 2 ? 'bowl-pin' : 'bowl-pin-2', first ? .5 : .32];
}

/** How the room hears the throw once it is over. */
export function callClip(last) {
  if (!last) return undefined;
  if (['strike', 'rack', 'touch'].includes(last.call)) return ['cheer', .5];
  if (last.call === 'spare') return ['correct', .5];
  if (['gutter', 'miss', 'mark', 'out'].includes(last.call)) return ['wrong', .35];
  return ['reveal', .4];
}

let rolling;
/** The rumble stops as the ball reaches the pins, drops in the gutter, or the roll is skipped. */
export function hushRoll(seconds = .12) {
  rolling?.then(sound => sound?.fade(seconds));
  rolling = undefined;
}

export function playBowling(context, clip, {rolls = false} = {}) {
  if (!clip || context?.state !== 'running') return;
  const [name, volume] = clip;
  const sound = playSfx(context, name, {volume});
  if (rolls) { hushRoll(); rolling = sound; }
}
