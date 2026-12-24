// What a race sounds like on the TV. raceEvents() reads two of the snapshots every screen is sent and says what
// happened between them, near the front of the race, where the picture is. createRaceNoises() plays it: marbles
// clicking, pegs, walls, gates, drops, a new leader, each marble home, and a soft roll underneath that never stops
// while the race runs. Every sound is made here from tones and noise; nothing is recorded, bought or downloaded.
import { createLimit, soundOut } from '../sound-out.js';

/** How far behind the leader a marble can still be heard, in metres: about what the picture shows. */
export const earshot = 9;
/** Snapshots further apart than this are a screen catching up (a hidden tab, a reconnection): it does not replay them. */
export const longestGap = 1500;
const small = new Set(['click', 'peg', 'wall', 'land']);
const leadHold = 1500;     // a lead changed twice within this many milliseconds is one scramble, not two changes
const settled = 1500;      // nobody "takes the lead" while the grid is still tumbling out of the gate

/**
 * The sounds between two snapshots of the same heat, oldest first: `{kind, after, force}`, with `after` in
 * milliseconds from the earlier one. `memory` is the caller's own object for one heat ({} to begin with).
 */
export function raceEvents(before, next, gates = [], memory = {}) {
  if (!before || !next || before.heat !== next.heat || before.phase !== 'racing' || next.phase === 'lobby') return [];
  const from = before.elapsed, span = next.elapsed - from;
  if (!(span > 0) || span > longestGap) return [];
  const was = new Map(before.racers.map(row => [row.id, row])), running = next.racers.filter(row => !row.finished);
  const front = Math.max(-Infinity, ...running.map(row => row.stationMeters)), events = [], met = new Set();
  const near = metres => metres <= front + 4 && front - metres <= earshot;
  const say = (kind, atMs, force = 1) => events.push({kind, after:Math.min(span, Math.max(0, atMs - from)), force});

  for (const row of next.racers) {
    const old = was.get(row.id), hit = row.lastCollision;
    if (row.finished) { if (old && !old.finished) say('home', row.finish ?? next.elapsed, next.racers.indexOf(row) + 1); continue; }
    if (!near(row.stationMeters)) continue;
    if (hit && hit.timeMs > from && hit.timeMs !== old?.lastCollision?.timeMs) {
      const pair = hit.otherId == null ? '' : [row.id, hit.otherId].sort((a, b) => a - b).join();   // both marbles carry one knock
      if (!pair || !met.has(pair)) say({marble:'click', peg:'peg', track:'land'}[hit.type] ?? 'wall', hit.timeMs, Math.min(1, hit.impulse / 3));
      if (pair) met.add(pair);
    }
    const passed = row.lastHazard;
    if (passed?.kind === 'drop' && passed.timeMs > from && passed.timeMs !== old?.lastHazard?.timeMs) say('drop', passed.timeMs);
  }
  const shut = snapshot => new Map(snapshot.racers.find(row => row.gates)?.gates.map(gate => [gate.id, gate.block !== null]) ?? []);
  const shutBefore = shut(before);
  for (const [id, closed] of shut(next)) {
    const gate = gates.find(entry => entry.id === id);
    if (gate && near(gate.s) && shutBefore.has(id) && shutBefore.get(id) !== closed) say(closed ? 'gate-shut' : 'gate-open', next.elapsed);
  }
  const leader = running[0]?.id ?? null;
  if (leader !== null && running.length === next.racers.length) {        // once somebody is home the lead is settled
    if (memory.leader != null && memory.leader !== leader && next.elapsed > settled && next.elapsed - (memory.ledAt ?? -Infinity) > leadHold) {
      say('lead', next.elapsed); memory.ledAt = next.elapsed;
    }
    memory.leader = leader;
  }
  // A full grid knocks together ten times a second. The hardest two are heard; everything else that happens always is.
  const knocks = events.filter(event => small.has(event.kind)).sort((a, b) => b.force - a.force);
  const heard = new Set([knocks[0], knocks.find(event => event.kind !== knocks[0].kind)]);
  return events.filter(event => !small.has(event.kind) || heard.has(event)).sort((a, b) => a.after - b.after);
}

/** How fast the front of the race is rolling, 0 to 1, for the sound underneath it. */
export function rollOf(snapshot) {
  const speeds = (snapshot?.phase === 'racing' ? snapshot.racers : []).filter(row => !row.finished).slice(0, 3).map(row => Math.abs(row.velocity?.forward ?? 0));
  return speeds.length ? Math.min(1, speeds.reduce((sum, speed) => sum + speed, 0) / speeds.length / 6) : 0;
}

// Each sound: its length in seconds, how loud it is (what happens all the time is quiet, what matters is not), and its wave at `t` seconds. `noise()` is -1 to 1.
const ring = (t, hertz, fall) => Math.sin(2 * Math.PI * hertz * t) * Math.exp(-fall * t);
const recipes = {
  click:{ seconds:.09, volume:.3, wave:(t, noise) => .6 * ring(t, 2350, 70) + .35 * ring(t, 3710, 95) + .25 * noise() * Math.exp(-400 * t) },
  peg:{ seconds:.2, volume:.3, wave:t => .6 * ring(t, 740, 22) + .3 * ring(t, 1480, 34) },
  wall:{ seconds:.12, volume:.2, wave:(t, noise) => .8 * ring(t, 190, 38) + .15 * noise() * Math.exp(-120 * t) },
  land:{ seconds:.16, volume:.28, wave:(t, noise) => .8 * ring(t, 128, 26) + .2 * noise() * Math.exp(-90 * t) },
  drop:{ seconds:.34, volume:.6, wave:t => .7 * Math.sin(2 * Math.PI * (760 * t - 850 * t * t)) * Math.min(1, t / .02) * Math.exp(-7 * t) },
  'gate-open':{ seconds:.3, volume:.6, wave:(t, noise) => .5 * ring(t, 520, 16) + .4 * (t > .08 ? ring(t - .08, 780, 16) : 0) + .12 * noise() * Math.exp(-60 * t) },
  'gate-shut':{ seconds:.26, volume:.34, wave:(t, noise) => .7 * ring(t, 240, 20) + .3 * ring(t, 1130, 45) + .3 * noise() * Math.exp(-130 * t) },
  lead:{ seconds:.36, volume:.7, wave:t => .5 * ring(t, 784, 9) * Math.min(1, t / .008) + .5 * (t > .1 ? ring(t - .1, 1175, 10) : 0) },
  home:{ seconds:.5, volume:.62, wave:t => .6 * ring(t, 1047, 8) + .3 * ring(t, 2094, 12) + .15 * ring(t, 3141, 18) },
};
const rollVolume = .22;                       // well under the music: felt more than heard
const scale = [12, 9, 7, 4, 2, 0, -3, -5];     // first home rings highest, the rest step down

function record(ctx, seconds, wave) {
  const rate = Math.min(ctx.sampleRate, 32000), frames = Math.round(rate * seconds), buffer = ctx.createBuffer(1, frames, rate), data = buffer.getChannelData(0);
  let seed = 7;
  const noise = () => { seed = seed * 16807 % 2147483647; return seed / 1073741823.5 - 1; };
  for (let i = 0; i < frames; i++) data[i] = wave(i / rate, noise) * Math.min(1, (frames - 1 - i) / (rate * .01));
  return buffer;
}
/** Three seconds of a marble rolling: soft low noise that swells a little, joined end to end without a click. */
function rolling(ctx) {
  const rate = Math.min(ctx.sampleRate, 22050), frames = rate * 3, join = Math.round(rate * .25), raw = new Float32Array(frames + join);
  let seed = 11, low = 0, high = 0;
  for (let i = 0; i < raw.length; i++) {
    seed = seed * 16807 % 2147483647;
    low += (seed / 1073741823.5 - 1 - low) * .09; high += (low - high) * .012;
    raw[i] = (low - high) * (1 + .3 * Math.sin(2 * Math.PI * 7 * i / rate));
  }
  const buffer = ctx.createBuffer(1, frames, rate), data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = i < join ? raw[i] * (i / join) + raw[frames + i] * (1 - i / join) : raw[i];
  return buffer;
}

/** Plays a race for one AudioContext. update() with each snapshot; stop() is silence at once. */
export function createRaceNoises(ctx, out = soundOut(ctx)) {
  const made = new Map(), limit = createLimit({gap:.05, same:4, all:12});
  let bed, level;
  function play(kind, {at = 0, force = 1, pitch = 1} = {}) {
    const recipe = recipes[kind], start = ctx.currentTime + at;
    if (!recipe || !limit.allows(kind, ctx.currentTime, start, start + recipe.seconds)) return false;
    if (!made.has(kind)) made.set(kind, record(ctx, recipe.seconds, recipe.wave));
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = made.get(kind);
    source.playbackRate.value = pitch;
    gain.gain.value = recipe.volume * (.35 + .65 * force);
    source.connect(gain).connect(out);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start(start);
    return true;
  }
  function stop() {
    bed?.stop(); bed?.disconnect(); level?.disconnect();
    bed = level = undefined;
  }
  function roll(amount) {
    if (!amount) { stop(); return; }
    if (!bed) {
      bed = ctx.createBufferSource(); level = ctx.createGain();
      bed.buffer = made.get('roll') ?? made.set('roll', rolling(ctx)).get('roll'); bed.loop = true;
      level.gain.value = .0001;
      bed.connect(level).connect(out); bed.start();
    }
    level.gain.setTargetAtTime(rollVolume * (.35 + .65 * amount), ctx.currentTime, .25);
    bed.playbackRate.setTargetAtTime(.7 + .7 * amount, ctx.currentTime, .3);
  }
  function update(events, amount) {
    roll(amount);
    for (const [index, {kind, after, force}] of events.entries()) {
      // The same knock is never quite the same twice; a marble home rings lower the later it is.
      const pitch = kind === 'home' ? 2 ** ((scale[force - 1] ?? -5) / 12) : ['click', 'peg'].includes(kind) ? .92 + (Math.round(after) * 7 + index * 5) % 17 / 100 : 1;
      play(kind, {at:after / 1000, force:kind === 'home' ? 1 : force, pitch});
    }
  }
  return {update, stop, play};
}
