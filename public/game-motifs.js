// Short tunes made in code, in each game's own notes and voice (mode-style.js), so the same moment sounds different in
// every game. Nothing to download: a few oscillators each. Only the TV loads this, with the everyday sounds.
import { modeStyle } from './mode-style.js';
import { createLimit, soundOut } from './sound-out.js';

// A note is [step, at, length, level, slideToStep]. Steps climb the game's three notes: 0, 1, 2, then 3, 4, 5 an octave
// up and -3, -2, -1 an octave down. `air` is a rush of noise: [at, length, level, fromHz, toHz]. `thump` is a low knock:
// [at, level]. `wave` overrides the game's own.
export const motifs = Object.freeze({
  // In the lobby
  picked: { notes: [[0, 0, .12, .11], [1, .09, .12, .11], [2, .18, .34, .14]] },
  allready: { notes: [[0, 0, .1, .12], [1, .09, .1, .12], [2, .18, .1, .13], [3, .27, .5, .15], [1, .27, .5, .07]], thump: [[.27, .2]] },
  leave: { notes: [[1, 0, .13, .1], [0, .11, .3, .11]] },
  open: { notes: [[0, 0, .09, .12], [2, .07, .2, .13]] },
  close: { notes: [[2, 0, .09, .12], [0, .07, .2, .12]] },
  // The start of a game without a recorded sting of its own
  start: { notes: [[-3, 0, .3, .13], [0, .22, .18, .12], [1, .38, .18, .12], [2, .54, .18, .13], [3, .72, .2, .14], [2, .94, .14, .1],
    [0, 1.1, 1.3, .12], [1, 1.1, 1.3, .1], [3, 1.1, 1.3, .15], [4, 1.24, 1.1, .05]], air: [[.86, .26, .12, 400, 4200]], thump: [[0, .22], [1.1, .3]] },
  // Rounds and questions
  question: { notes: [[0, 0, .13, .12], [2, .11, .28, .13]] },
  turn: { notes: [[2, 0, .09, .11], [1, .1, .09, .1], [2, .2, .24, .12]] },
  final: { notes: [[0, 0, .14, .14], [0, .17, .14, .14], [0, .34, .7, .13], [1, .34, .7, .11], [2, .34, .7, .12], [3, .34, .7, .06]], thump: [[0, .22], [.17, .22], [.34, .32]] },
  // Answers
  wait: { notes: [[-3, 0, .5, .055], [1, 0, .24, .03]], thump: [[0, .12]] },
  // Between the moments (quietMoment in everyday-sounds.js): a clock while people think, a sparkle over a result, and
  // footsteps close behind in a chase.
  tock: { notes: [[3, 0, .06, .06], [1, .5, .07, .06]] },
  sparkle: { notes: [[3, 0, .3, .035], [4, .13, .3, .035], [5, .26, .7, .04]] },
  pulse: { notes: [[-3, 0, .18, .07], [-3, .24, .18, .05]], thump: [[0, .16], [.24, .11]] },
  answers: { notes: [[1, 0, .08, .11], [2, .07, .08, .11], [4, .14, .3, .13]] },
  lock: { notes: [[3, 0, .1, .12]] },
  allin: { notes: [[2, 0, .08, .12], [2, .09, .08, .12], [3, .18, .3, .15]], thump: [[.18, .2]] },
  timeup: { wave: 'square', notes: [[-3, 0, .15, .08], [-3, .2, .42, .09, -4]], thump: [[0, .18], [.2, .24]] },
  // Results
  riser: { notes: [[-3, 0, .5, .1, 3]], air: [[0, .5, .1, 300, 3600]] },
  right: { notes: [[0, 0, .08, .1], [1, .08, .08, .1], [2, .16, .08, .11], [3, .24, .42, .15]] },
  wrong: { notes: [[1, 0, .16, .13, 0], [0, .16, .42, .14, -3]], thump: [[.16, .16]] },
  points: { notes: [[0, 0, .05, .08], [1, .06, .05, .08], [2, .12, .05, .09], [3, .18, .05, .09], [4, .24, .22, .11]] },
  loss: { notes: [[4, 0, .05, .08], [3, .06, .05, .08], [2, .12, .05, .09], [1, .18, .05, .09], [-3, .24, .3, .12]] },
  scores: { notes: [[-3, 0, .2, .13], [0, .18, .2, .12], [2, .36, .6, .13], [1, .36, .6, .08]] },
  out: { notes: [[2, 0, .55, .15, -3], [-3, .5, .5, .15, -5]], thump: [[.5, .34]] },
  // Something out of the ordinary
  twist: { notes: [[0, 0, .08, .11], [2, .08, .08, .11], [0, .16, .08, .11], [2, .24, .08, .12], [4, .32, .44, .13]] },
  danger: { wave: 'sawtooth', notes: [[-3, 0, .2, .1], [-2, .22, .2, .1], [-3, .44, .2, .1], [-2, .66, .4, .11]], thump: [[0, .22], [.44, .22]] },
  power: { notes: [[-3, 0, .3, .12, 3], [3, .28, .1, .12], [4, .36, .1, .12], [5, .44, .34, .11]], air: [[0, .32, .08, 500, 4200]] },
  // The end
  podium: { notes: [[1, 0, .12, .12], [2, .12, .12, .12], [3, .24, .6, .14], [1, .24, .6, .07]], thump: [[.24, .24]] },
  winner: { notes: [[0, 0, .13, .13], [1, .13, .13, .13], [2, .26, .13, .13], [3, .39, 1.1, .15], [1, .39, 1.1, .09], [2, .39, 1.1, .09], [4, .6, .8, .05]], thump: [[0, .2], [.39, .34]] },
  award: { notes: [[3, 0, .08, .1], [4, .07, .08, .1], [5, .14, .1, .1], [4, .24, .5, .1], [3, .24, .5, .07]] },
  pause: { notes: [[1, 0, .12, .1], [-3, .12, .36, .12]] },
  resume: { notes: [[-3, 0, .1, .1], [1, .1, .3, .12]] },
  // One game's own
  spotlight: { notes: [[-3, .05, .9, .07], [4, .05, .9, .06], [5, .12, .8, .05]], thump: [[0, .3]] },
  horn: { wave: 'sawtooth', notes: [[0, 0, .22, .07], [1, 0, .22, .06], [2, 0, .22, .06], [0, .3, .7, .08], [1, .3, .7, .07], [2, .3, .7, .07]] },
  lever: { wave: 'square', notes: [[-2, 0, .04, .1], [-3, .12, .05, .12]], thump: [[.12, .36]] },
  chase: { notes: [[1, 0, .16, .12], [2, .18, .16, .12], [1, .36, .16, .12], [2, .54, .16, .12], [3, .72, .34, .14]], thump: [[0, .2], [.36, .2], [.72, .28]] },
  ladder: { notes: [[-3, 0, .1, .1], [-2, .1, .1, .1], [-1, .2, .1, .1], [0, .3, .1, .11], [1, .4, .1, .11], [2, .5, .34, .13]] },
  stomp: { notes: [], thump: [[0, .3], [.12, .22], [.36, .3], [.48, .22]] },
  buoy: { wave: 'sine', notes: [[3, 0, 1.3, .13], [5, 0, .8, .05], [3, .55, 1.4, .12], [5, .55, .8, .04]] },
});

// More or Less borrows Classic Quiz's look and Fork in the Tracks shares Tumble Tray's notes, so these two have their own.
// Pinfall Party has no notes in the styles, and would sound like Tumble Tray.
const voices = { moreless: { notes: [349, 466, 587], wave: 'triangle' }, tracks: { notes: [233, 294, 392], wave: 'triangle' },
  strike: { notes: [262, 330, 440], wave: 'triangle' } };
/** A game's three notes and the wave that plays them. */
export const voiceOf = mode => voices[mode] ?? modeStyle(mode);

/** The step `degree` of a game's three notes in hertz, kept where a television's small speakers can play it. */
export function pitch(notes, degree) {
  let frequency = notes[((degree % 3) + 3) % 3] * 2 ** Math.floor(degree / 3);
  while (frequency > 2100) frequency /= 2;
  while (frequency < 98) frequency *= 2;
  return frequency;
}

/** How long a tune lasts, in seconds. */
export const motifLength = name => {
  const { notes = [], air = [], thump = [] } = motifs[name];
  return Math.max(...notes.map(([, at, length]) => at + length), ...air.map(([at, length]) => at + length), ...thump.map(([at]) => at + .2));
};

const limit = createLimit({ gap: .12, same: 2, all: 6 });
// The same lift as the other cues made in code (sound-cues.js), so they are heard over the music.
const lift = 1.7;
let hiss;
let hissContext;

/** Play a tune in `mode`'s notes, `at` seconds from now. */
export function playMotif(context, mode, name, { volume = 1, at = 0 } = {}) {
  const motif = motifs[name];
  if (!motif || context?.state !== 'running') return false;
  const start = context.currentTime + .01 + at;
  if (!limit.allows(name, context.currentTime, start, start + motifLength(name))) return false;
  const { notes, wave } = voiceOf(mode);
  const out = soundOut(context);
  context.playing = name; // scripts/sound-check-browser.mjs reads it to say which tune it heard
  const level = context.createGain();
  level.gain.value = volume * lift;
  level.connect(out);
  let last;
  const voice = (type, from, to, begins, length, loud) => {
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, begins);
    if (to) oscillator.frequency.exponentialRampToValueAtTime(to, begins + length);
    gain.gain.setValueAtTime(.0001, begins);
    gain.gain.exponentialRampToValueAtTime(loud, begins + Math.min(.015, length / 3));
    gain.gain.exponentialRampToValueAtTime(.0001, begins + length);
    oscillator.connect(gain).connect(level);
    oscillator.start(begins);
    oscillator.stop(begins + length + .02);
    if (!last || begins + length > last.ends) last = { ends: begins + length, node: oscillator };
  };
  const type = motif.wave ?? wave;
  // Square and sawtooth carry much further than a sine at the same level, and a triangle a little.
  const even = { square: .95, sawtooth: 1.1, triangle: 1.65, sine: 1.5 }[type] ?? 1;
  for (const [degree, begins, length, loud, slide] of motif.notes ?? [])
    voice(type, pitch(notes, degree), slide === undefined ? 0 : pitch(notes, slide), start + begins, length, loud * even);
  for (const [begins, loud] of motif.thump ?? []) voice('sine', 165, 62, start + begins, .17, loud);
  for (const [begins, length, loud, from, to] of motif.air ?? []) {
    if (hissContext !== context) {
      hiss = context.createBuffer(1, Math.ceil(context.sampleRate * .6), context.sampleRate);
      const samples = hiss.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      hissContext = context;
    }
    const source = context.createBufferSource(), band = context.createBiquadFilter(), gain = context.createGain();
    source.buffer = hiss;
    band.type = 'bandpass';
    band.Q.value = .8;
    band.frequency.setValueAtTime(from, start + begins);
    band.frequency.exponentialRampToValueAtTime(to, start + begins + length);
    gain.gain.setValueAtTime(.0001, start + begins);
    gain.gain.exponentialRampToValueAtTime(loud, start + begins + length * .8);
    gain.gain.exponentialRampToValueAtTime(.0001, start + begins + length);
    source.connect(band).connect(gain).connect(level);
    source.start(start + begins);
    source.stop(start + begins + length);
  }
  if (last) last.node.onended = () => level.disconnect();
  context.playing = undefined;
  return true;
}
