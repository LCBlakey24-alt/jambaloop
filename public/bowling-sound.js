// Original synthesized bowling cues. No playback for stale or replayed throws.
export function bowlingBeat(previous, frame) {
  if (previous?.id !== frame.id) {
    return {next: {...frame, clacked: -Infinity}, cue: frame.tick < 45 ? 'roll' : null};
  }
  if (frame.tick <= previous.tick) return {next: previous, cue: null};
  const count = Math.max(0, frame.down - previous.down);
  const impact = count > 0 && frame.tick - previous.clacked >= 20;
  return {next: {...frame, clacked: impact ? frame.tick : previous.clacked}, cue: impact ? 'pins' : null, count};
}

const noises = new WeakMap();
export function playBowlingSound(context, cue, count = 1) {
  if (context?.state !== 'running') return;
  let noise = noises.get(context);
  if (!noise) {
    noise = context.createBuffer(1, Math.ceil(context.sampleRate * .6), context.sampleRate);
    const samples = noise.getChannelData(0);
    let seed = 18123;
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      samples[i] = seed / 2147483648 - 1;
    }
    noises.set(context, noise);
  }
  const start = context.currentTime + .01;
  const roll = cue === 'roll';
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const level = context.createGain();
  source.buffer = noise;
  filter.type = roll ? 'lowpass' : 'bandpass';
  filter.frequency.value = roll ? 180 : 1350;
  filter.Q.value = roll ? .7 : 1.2;
  level.gain.setValueAtTime(.001, start);
  level.gain.exponentialRampToValueAtTime(roll ? .19 : Math.min(.31, .11 + count * .045), start + (roll ? .055 : .005));
  const end = start + (roll ? .56 : .19);
  level.gain.exponentialRampToValueAtTime(.001, end);
  source.connect(filter).connect(level).connect(context.destination);
  source.start(start);
  source.stop(end);
}
