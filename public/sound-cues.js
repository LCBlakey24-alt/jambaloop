import { modeStyle } from './mode-style.js';
import { soundOut } from './sound-out.js';

let cachedNoise;
let noiseContext;

function swoosh(context, start) {
  if (noiseContext !== context) {
    cachedNoise = context.createBuffer(1, Math.ceil(context.sampleRate * .24), context.sampleRate);
    const samples = cachedNoise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    noiseContext = context;
  }
  const noise = context.createBufferSource();
  noise.buffer = cachedNoise;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(500, start);
  filter.frequency.exponentialRampToValueAtTime(2200, start + .18);
  filter.Q.value = .8;
  const level = context.createGain();
  level.gain.setValueAtTime(.001, start);
  level.gain.exponentialRampToValueAtTime(.075 * lift, start + .085);
  level.gain.exponentialRampToValueAtTime(.001, start + .23);
  noise.connect(filter).connect(level).connect(soundOut(context));
  noise.start(start);
}

// How far every cue is raised so it is still heard over the music (louder since 22 December 2026).
const lift = 1.7;

export function playCue(context, mode, cue) {
  if (context?.state !== 'running') return;
  const { notes, wave } = modeStyle(mode);
  const start = context.currentTime + .01;
  if (cue === 'rolling' || cue === 'pass') swoosh(context, start);
  const melody = cue === 'estimate-opening' ? [notes[0]/2,notes[0]]
    : cue === 'estimate-guesses' ? [notes[1]]
    : cue === 'estimate-suspense' ? [notes[0]/2,notes[1]/2,notes[0]/2]
    : cue === 'estimate-actual' ? [notes[0],notes[1],notes[2]]
    : cue === 'estimate-winner' ? [...notes,notes[0]*2]
    : cue === 'finished' ? [...notes, notes[0] * 2]
    : ['reveal', 'party-reveal'].includes(cue) ? notes.slice(1)
    : cue === 'score-break' ? [notes[0] / 2, notes[1] / 2, notes[0]]
    : cue === 'party-vote' ? [notes[1], notes[0]]
    : cue === 'rolling' ? [] : [cue === 'pass' ? notes[2] : notes[0]];
  for (const [index, frequency] of melody.entries()) {
    const offset = start + index * .105;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.001, offset);
    gain.gain.exponentialRampToValueAtTime(.095 * lift, offset + .019);
    gain.gain.exponentialRampToValueAtTime(.001, offset + .21);
    oscillator.connect(gain).connect(soundOut(context));
    oscillator.start(offset);
    oscillator.stop(offset + .22);
  }
}

/** A short clock tick for Hot Potato; higher and sharper when time is short. */
export function playTick(context, urgent = false) {
  if (context?.state !== 'running') return;
  const start = context.currentTime + .005;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'square';
  oscillator.frequency.value = urgent ? 2100 : 1500;
  gain.gain.setValueAtTime(.0001, start);
  gain.gain.exponentialRampToValueAtTime((urgent ? .06 : .035) * lift, start + .004);
  gain.gain.exponentialRampToValueAtTime(.0001, start + .04);
  oscillator.connect(gain).connect(soundOut(context));
  oscillator.start(start);
  oscillator.stop(start + .05);
}

/**
 * One heartbeat, "lub-dub", `at` seconds from now. `tension` (0 to 1) makes it louder, higher and tighter; `quiet`
 * keeps it under a host's voice. The knock on top is what a television's small speakers can play.
 */
export function playHeartbeat(context, { at = 0, tension = 0, quiet = false } = {}) {
  if (context?.state !== 'running') return;
  const start = context.currentTime + Math.max(0.005, at);
  const strength = (0.7 + 0.3 * tension) * (quiet ? 0.25 : 1);
  const beat = (offset, wave, from, to, level, length) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(from, start + offset);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + offset + length);
    gain.gain.setValueAtTime(0.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(level * strength * lift, start + offset + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + length);
    oscillator.connect(gain).connect(soundOut(context));
    oscillator.start(start + offset);
    oscillator.stop(start + offset + length + 0.02);
  };
  const pitch = 1 + 0.35 * tension, gap = 0.18 - 0.07 * tension;
  beat(0, 'sine', 118 * pitch, 62 * pitch, 0.34, 0.13);
  beat(0, 'triangle', 420 * pitch, 180 * pitch, 0.07, 0.05);
  beat(gap, 'sine', 96 * pitch, 54 * pitch, 0.24, 0.12);
}

/** Soft measuring-wheel click; its caller owns opt-in and rate limiting. */
export function playRulerTick(context, landing = false) {
  if (context?.state !== 'running') return;
  const start = context.currentTime + .004;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(landing ? 1050 : 1450, start);
  oscillator.frequency.exponentialRampToValueAtTime(650, start + .025);
  gain.gain.setValueAtTime(.0001, start);
  gain.gain.exponentialRampToValueAtTime((landing ? .028 : .018) * lift, start + .003);
  gain.gain.exponentialRampToValueAtTime(.0001, start + .032);
  oscillator.connect(gain).connect(soundOut(context));
  oscillator.start(start);
  oscillator.stop(start + .035);
}

let clickBuffer;
let clickContext;
/**
 * Spin the Wheel's pointer clicking over each slice, `times` in milliseconds from now: a soft whirr while the wheel is
 * fast, then louder single clicks as it slows. Returns a function that silences whatever is still to come.
 */
export function playWheelTicks(context, times) {
  if (context?.state !== 'running' || !times.length) return () => {};
  if (clickContext !== context) {
    clickBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * .05), context.sampleRate);
    const samples = clickBuffer.getChannelData(0);
    for (let at = 0; at < samples.length; at++) {
      const time = at / context.sampleRate;
      samples[at] = (Math.sin(2 * Math.PI * 1500 * time) * .7 + Math.sin(2 * Math.PI * 620 * time) * .3) * Math.exp(-time * 130);
    }
    clickContext = context;
  }
  const out = context.createGain();
  out.connect(soundOut(context));
  const start = context.currentTime + .02;
  for (const [index, at] of times.entries()) {
    const click = context.createBufferSource();
    const level = context.createGain();
    const gap = at - (times[index - 1] ?? at - 45);
    level.gain.value = Math.min(1, (.1 + Math.min(.14, gap / 2600)) * lift);
    click.buffer = clickBuffer;
    click.connect(level).connect(out);
    click.start(start + at / 1000);
  }
  return () => out.disconnect();
}

/** The wheel stops: a low knock and three rising bells. */
export function playWheelLanding(context) {
  if (context?.state !== 'running') return;
  const start = context.currentTime + .01;
  for (const [frequency, at, length, amount, wave] of [[150, 0, .22, .16, 'sine'], [659, .04, .5, .075, 'triangle'], [831, .15, .5, .075, 'triangle'], [988, .26, .9, .085, 'triangle']]) {
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.type = wave;
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(.001, start + at);
    volume.gain.exponentialRampToValueAtTime(amount * lift, start + at + .015);
    volume.gain.exponentialRampToValueAtTime(.001, start + at + length);
    tone.connect(volume).connect(soundOut(context));
    tone.start(start + at);
    tone.stop(start + at + length + .02);
  }
}

export function playTowerImpact(context, hit) {
  if (context?.state !== 'running') return;
  const start = context.currentTime;
  const strength = [.092, .079, .076, .067, .088, .041][hit];
  const frequency = [410, 355, 310, 253, 202, 174][hit];
  for (const [pitch, amount] of [[frequency, strength], [frequency * 2.42, strength * .38]]) {
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(pitch, start);
    tone.frequency.exponentialRampToValueAtTime(pitch * .72, start + .065);
    volume.gain.setValueAtTime(amount * lift, start);
    volume.gain.exponentialRampToValueAtTime(.001, start + .078);
    tone.connect(volume).connect(soundOut(context));
    tone.start(start);
    tone.stop(start + .085);
  }
}

/** Original 8-bit cues for Knockout: a quick "hit" when a heart breaks and a
 *  falling "KO" jingle when a player is out. Square waves and a noise crunch,
 *  synthesised here, so there are no audio files or licences involved. */
export function playChiptune(context, kind) {
  if (context?.state !== 'running') return;
  const start = context.currentTime + .01;
  const blip = (frequency, at, length, type = 'square', level = .07, slideTo) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, at);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, at + length);
    gain.gain.setValueAtTime(level * lift, at);
    gain.gain.setValueAtTime(level * lift, at + length * .8);
    gain.gain.exponentialRampToValueAtTime(.001, at + length);
    oscillator.connect(gain).connect(soundOut(context));
    oscillator.start(at);
    oscillator.stop(at + length + .02);
  };
  const crunch = (at, length) => {
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
    const samples = buffer.getChannelData(0);
    // Coarse, stepped noise sounds like an 8-bit explosion.
    for (let i = 0, value = 0; i < samples.length; i++) { if (i % 24 === 0) value = Math.random() * 2 - 1; samples[i] = value; }
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    const gain = context.createGain();
    gain.gain.setValueAtTime(.09 * lift, at);
    gain.gain.exponentialRampToValueAtTime(.001, at + length);
    noise.connect(gain).connect(soundOut(context));
    noise.start(at);
  };
  if (kind === 'hit') {
    blip(880, start, .06);
    blip(440, start + .06, .1, 'square', .07, 220);
    crunch(start + .04, .22);
  } else if (kind === 'ko') {
    [784, 659, 523, 392, 330, 262].forEach((frequency, i) => blip(frequency, start + i * .11, .1));
    blip(196, start + .7, .55, 'square', .08, 65);
    crunch(start + .7, .5);
  }
}
