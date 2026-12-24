// An original chiptune loop in the lobby, the house racing theme while the marbles run, the race's own noises over it
// (race-sounds.js), and two synth cues.
import { playMusic, stopMusic } from '../sfx.js';
import { courseModel } from './heat.js';
import { createRaceNoises, raceEvents, rollOf } from './race-sounds.js';
export function marbleCue(before, next) {
  if (!before || !next) return null;
  if (before.phase === 'lobby' && next.phase === 'racing') return 'start';
  if (before.heat === next.heat && before.phase === 'racing' && next.phase === 'finished') return 'finish';
  return null;
}
const tune = [60,64,67,72,67,64,62,67, 59,62,67,71,67,62,60,55];
const hertz = midi => 440 * 2 ** ((midi - 69) / 12);
const beat = .31;

function makeLoop(ctx) {
  const rate = Math.min(ctx.sampleRate, 22050);
  const unit = Math.round(rate * beat);
  const buffer = ctx.createBuffer(1, unit * tune.length, rate);
  const data = buffer.getChannelData(0);
  for (const [step, midi] of tune.entries()) {
    const top = hertz(midi);
    const bass = hertz(step < 8 ? 36 : 43);
    for (let i = 0; i < unit; i++) {
      const t = i / rate;
      // Every beat eases to and from zero, including the loop seam.
      const env = Math.min(1, t / .02, (unit - i - 1) / (rate * .045)) * Math.exp(-7 * t);
      const phase = 2 * Math.PI * t;
      data[step * unit + i] = env * (.11 * Math.sin(phase * top) + .025 * Math.sin(phase * top * 2) + (step % 2 ? 0 : .07 * Math.sin(phase * bass)));
    }
  }
  return buffer;
}

export function createMarbleSound({ play = playMusic, silence = stopMusic } = {}) {
  let ctx, bus, loop, buffer, noises, memory = {}, heard = null;
  function stopLoop() {
    if (!loop) return;
    loop.stop();
    loop.disconnect();
    loop = undefined;
  }
  function stop() {
    stopLoop();
    noises?.stop();
    silence();
    bus?.disconnect();
    bus = undefined;
  }
  function update(context, before, next) {
    if (context?.state !== 'running' || !next) { stop(); return; }
    if (ctx !== context) { stop(); ctx = context; buffer = undefined; noises = undefined; }
    if (!bus) { bus = ctx.createGain(); bus.gain.value = .9; bus.connect(ctx.destination); }
    if (next.phase === 'lobby') {
      if (!loop) {
        buffer ??= makeLoop(ctx);
        loop = ctx.createBufferSource();
        loop.buffer = buffer;
        loop.loop = true;
        loop.connect(bus);
        loop.start();
        silence();
      }
    } else {
      stopLoop();
      if (next.phase === 'racing') play('game-quizrace');
      else if (next.phase === 'finished' && before?.phase === 'racing') play('finale', { loop: false, then: 'lobby' });
      else if (next.phase === 'finished' && before?.phase !== 'finished') play('lobby', { quiet: true });
    }
    if (next.racers) {
      if (heard !== next.heat) { heard = next.heat; memory = {}; }
      const gates = next.course ? courseModel(next.course).dynamics.clockGates : [];
      noises ??= createRaceNoises(ctx);
      noises.update(raceEvents(before, next, gates, memory), rollOf(next));
    }
    const cue = marbleCue(before, next);
    if (!cue) return;
    // A visible starting gate and final result, not leading-marble or player information.
    const notes = cue === 'start' ? [64, 72] : [67, 72, 76, 79];
    notes.forEach((note, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + i * .11;
      osc.type = 'triangle';
      osc.frequency.value = hertz(note);
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(.18, at + .025);
      gain.gain.exponentialRampToValueAtTime(.0001, at + .21);
      osc.connect(gain).connect(bus);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(at);
      osc.stop(at + .21);
    });
  }
  return { update, stop };
}
