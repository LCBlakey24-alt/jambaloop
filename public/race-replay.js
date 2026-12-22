// The action replay after a race: the TV plays the recorded race back on the same 3D track.
// Shared by the server (which works out how long the replay runs, so every screen agrees when it ends)
// and the TV (which draws it). Presentation only: the recording holds what the TV showed live, nothing more.

// The event is based on the race clock, so pause and replay preserve the pose.
export const SHOVE_MS = 540;
export const SPIN_MS = 1200;
export const playing = (at, start, length) => Number.isFinite(start) && at >= start && at < start + length;

export function activeRaceStunts(racer, at) {
  const shove = playing(at, racer.shoveAt, SHOVE_MS) ? racer.shoveAt : 0;
  const hit = playing(at, racer.hitAt, SPIN_MS) ? racer.hitAt : 0;
  return shove || hit ? [shove, shove ? racer.shoveSide : 0, hit, hit ? racer.hitSide : 0] : undefined;
}

// Replay rows are sampled at 4 Hz. Use the original timestamp from the next
// sample if the impact has already happened between those two snapshots.
export function replayRaceStunts(before, after, at) {
  const pick = i => after?.[i] > 0 && after[i] <= at ? [after[i], after[i+1]] : [before?.[i] ?? 0, before?.[i+1] ?? 0];
  const [shoveAt, shoveSide] = pick(0);
  const [hitAt, hitSide] = pick(2);
  return activeRaceStunts({shoveAt:shoveAt || undefined,shoveSide,hitAt:hitAt || undefined,hitSide},at);
}

const HOLD_START = 1200;   // a moment on the grid before the karts move
const HOLD_END = 2500;     // the finishing order held on screen at the end
// Keep replay at the recorded race speed. The TV and server share this clock;
// only the short grid and results holds are outside race time.
export function replayTimeline(replay) {
  const from = replay.from;
  const end = from + Math.max(0, replay.frames.length - 1) * replay.step;
  const finishes = replay.racers.map(racer => racer.finishedAt).filter(at => Number.isFinite(at));
  const first = finishes.length ? Math.min(...finishes) : end;
  const duration = HOLD_START + (end - from) + HOLD_END;
  return {
    duration, first, end,
    at(play) {
      const at = Math.max(from, Math.min(end, from + play - HOLD_START));
      return { at, slow: false, done: play >= duration };
    },
  };
}

/** Every kart at one moment of the recorded race, in the same shape as the live race state, so the track draws it as usual. */
export function replayRacers(replay, at) {
  const frames = replay.frames;
  if (!frames.length) return [];
  const index = Math.max(0, Math.min(frames.length - 1, (at - replay.from) / replay.step));
  const low = Math.floor(index);
  const high = Math.min(frames.length - 1, low + 1);
  const mix = index - low;
  const racers = replay.racers.map((racer, i) => {
    const a = frames[low][i] ?? [0, '', 0];
    const b = frames[high][i] ?? a;
    const finished = Number.isFinite(racer.finishedAt) && racer.finishedAt <= at;
    const distance = finished ? replay.length : a[0] + (b[0] - a[0]) * mix;
    // Speed is how far the kart went in the moment around this one: 1 is cruising.
    const before = frames[Math.max(0, low - 1)][i]?.[0] ?? a[0];
    const after = frames[Math.min(frames.length - 1, high + 1)][i]?.[0] ?? b[0];
    const span = (Math.min(frames.length - 1, high + 1) - Math.max(0, low - 1)) * replay.step / 1000;
    const speed = finished ? 1 : span > 0 ? Math.max(.3, Math.min(2.8, (after - before) / span)) : 1;
    const flags = a[2] ?? 0;
    return { id: racer.id, name: racer.name, color: racer.color, marker: racer.marker, distance: +distance.toFixed(3), speed: +speed.toFixed(3),
      wheel: ((a[3] ?? 0) * (1 - mix) + (b[3] ?? 0) * mix) / 100,
      finishedAt: finished ? racer.finishedAt : undefined, power: a[1] || undefined,
      stunts: replayRaceStunts(a[4], b[4], at),
      fire: Boolean(flags & 1) || undefined, shield: Boolean(flags & 2) || undefined, armed: Boolean(flags & 4) || undefined };
  });
  // Places as they stood at that moment: finishers in finishing order, then the rest by distance.
  const order = [...racers].sort((p, q) => (p.finishedAt !== undefined && q.finishedAt !== undefined) ? p.finishedAt - q.finishedAt
    : p.finishedAt !== undefined ? -1 : q.finishedAt !== undefined ? 1 : q.distance - p.distance || p.marker - q.marker);
  order.forEach((racer, place) => { racer.position = place + 1; });
  return racers;
}
