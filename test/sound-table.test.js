// Owner, 23 December 2026: "Big thing is sound, and sound effects on every game." Every open game (and Fork in the Tracks,
// which opens soon) has a sound for every moment, or a written reason why it has no such moment.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { sharedFinales } from '../public/ceremony.js';
import { openGameIds } from '../public/game-config.js';
import { musicFor } from '../public/game-media.js';
import { motifLength, motifs, pitch, playMotif, voiceOf } from '../public/game-motifs.js';
import { createLimit } from '../public/sound-out.js';
import { dipFor, gameMoments, pageMoments, recordingsFor, soundsFor, tableEntry, without } from '../public/sound-plan.js';

const games = [...openGameIds, 'tracks'];
const source = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const isReal = ([name, volume, wait]) => {
  assert.ok(volume > 0 && volume <= 1 && wait >= 0 && wait < 4, `${name} at ${volume} after ${wait}`);
  if (name[0] === '@') assert.ok(motifs[name.slice(1)], name + ' is a tune we have');
  else assert.ok(existsSync(new URL(`../public/audio/sfx/${name}.mp3`, import.meta.url)), name + ' is a recording we have');
};

test('all eighteen open games and Fork in the Tracks are in the table', () => assert.equal(new Set(games).size, 19));

for (const mode of games) {
  test(mode + ' has a sound for every moment', () => {
    for (const [moment, words] of Object.entries(gameMoments)) {
      const { none, by, sounds } = tableEntry(mode, moment);
      if (none !== undefined) { assert.ok(none.length > 12, `${mode}: ${words} needs a reason`); continue; }
      if (by) assert.match(source('app.js') + source('strike-view.js'), new RegExp(`\\b${by}\\(`), `${mode}: ${words} is made by ${by}`);
      else assert.ok(sounds.length, `${mode}: ${words} is silent`);
      sounds.forEach(isReal);
    }
    // Hot Potato has the fewest: no scores, no countdown and no answer to show.
    const lead = ['lead', 'answers-in'], missing = Object.keys(without[mode] ?? {}).filter(moment => !lead.includes(moment));
    assert.ok(missing.length <= 9, mode + ' has most of the moments');
    // Every game that shows its question alone first (question-lead.js) has the beat under it and the answers' cue.
    for (const moment of lead) assert.equal(Boolean(without[mode]?.[moment]), ['potato', 'catchup', 'tracks', 'strike', 'quizrace'].includes(mode), mode + ' ' + moment);
    for (const moment of Object.keys(without[mode] ?? {})) assert.ok(gameMoments[moment], moment);
    // Music under every page: its own track in play, and the house music before and after.
    assert.equal(musicFor(mode), 'game-' + mode);
    assert.ok(existsSync(new URL(`../public/audio/music/game-${mode}.mp3`, import.meta.url)));
  });
}

test('the games that share the quizzes\u2019 podium have its sounds too', () => {
  for (const mode of sharedFinales) for (const moment of ['finish', 'podium', 'winner'])
    assert.deepEqual(tableEntry(mode, moment).sounds.map(([name]) => name), soundsFor('classic', moment).map(([name]) => name), mode + ' ' + moment);
});

test('the pages round the games have a sound for every moment too', () => {
  for (const moment of Object.keys(pageMoments)) {
    assert.ok(soundsFor(undefined, moment).length, moment);
    soundsFor(undefined, moment).forEach(isReal);
  }
});

test('every moment the TV can reach is in the plan', () => {
  const reached = [...source('everyday-sounds.js').matchAll(/['?:] ?'([a-z0-9-]+)'(?=, [\d.a]|, l| : '|\], \.)/g)].map(match => match[1]);
  // These belong to some games only, so somebody must have them; every other moment must sound in every game.
  const some = { hurt: ['brain'], safe: ['knockout', 'catchup'], review: ['rare'], place: ['edge', 'tracks'], danger: ['wheel'] };
  assert.ok(reached.length > 20, 'the moments were found');
  for (const moment of new Set(['drop', 'build-up', 'loss', 'rise', 'turn', ...Object.keys(some), ...reached.filter(name => gameMoments[name] || pageMoments[name])]))
    for (const mode of some[moment] ?? games) assert.ok(soundsFor(mode, moment).length, `${mode}: ${moment}`);
  for (const [, moment] of source('app.js').matchAll(/playMoment\([^,]+, '([a-z-]+)'/g))
    assert.ok(moment === 'safe' ? soundsFor('knockout', moment).length : games.every(mode => soundsFor(mode, moment).length), moment);
});

test('games do not all sound the same', () => {
  // A few moments as heard: the recordings, and the notes (to the nearest semitone) and voice of each tune.
  const heard = (mode, moment) => JSON.stringify(soundsFor(mode, moment).map(([name]) => name[0] === '@'
    ? [voiceOf(mode).wave, ...motifs[name.slice(1)].notes.map(([step]) => Math.round(12 * Math.log2(pitch(voiceOf(mode).notes, step))))] : name));
  for (const moment of ['start', 'next-round', 'right', 'winner', 'picked'])
    assert.equal(new Set(games.map(mode => heard(mode, moment))).size, games.length, moment);
});

test('no tune is too low or too high for a television, too long, or silent', () => {
  for (const [name, motif] of Object.entries(motifs)) {
    assert.ok(motif.notes.length || motif.thump?.length, name);
    assert.ok(motifLength(name) > .04 && motifLength(name) < 3, `${name} lasts ${motifLength(name)}`);
    for (const mode of games) for (const [step] of motif.notes) {
      const frequency = pitch(voiceOf(mode).notes, step);
      assert.ok(frequency >= 98 && frequency <= 2100, `${name} in ${mode}: ${frequency}`);
    }
  }
});

test('a whole room answering together is a few clicks, not a roar', () => {
  const limit = createLimit();
  let played = 0;
  for (let phone = 0; phone < 300; phone++) if (limit.allows('lockin', phone / 1000, phone / 1000, phone / 1000 + .3)) played++;
  assert.ok(played >= 2 && played <= 4, `${played} clicks in a third of a second`);
  assert.ok(limit.allows('lockin', 5, 5, 5.3), 'and it is heard again a moment later');
  const crowd = createLimit({ all: 4 });
  assert.equal(['a', 'b', 'c', 'd', 'e', 'f'].filter(name => crowd.allows(name, 0, 0, 1)).length, 4);
});

/** An audio context that writes down the notes it is asked for. */
function fakeContext(state = 'running') {
  const started = [];
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = more => ({ connect: next => next, disconnect() {}, stop() {}, ...more });
  return { started, state, currentTime: 1, sampleRate: 100, destination: {},
    createGain: () => node({ gain: param() }), createBiquadFilter: () => node({ frequency: param(), Q: param() }),
    createBuffer: () => ({ getChannelData: () => new Float32Array(60) }),
    createBufferSource: () => node({ start(at) { started.push(['air', at]); } }),
    createOscillator: () => node({ frequency: param(), start(at) { started.push(['note', at]); } }) };
}

test('a tune plays on the TV in that game\'s notes, and not at all while the sound is off', () => {
  const on = fakeContext();
  assert.equal(playMotif(on, 'classic', 'right', { at: .5 }), true);
  assert.equal(on.started.length, motifs.right.notes.length);
  assert.ok(on.started.every(([, at]) => at >= 1.5));
  assert.equal(playMotif(fakeContext('suspended'), 'classic', 'right'), false);
  assert.equal(playMotif(undefined, 'classic', 'right'), false);
  assert.equal(playMotif(on, 'classic', 'nothing of the kind'), false);
});

test('the music steps back for an answer and comes up again by itself', async () => {
  globalThis.Audio = class { constructor() { this.paused = false; } play() { return Promise.resolve(); } pause() { this.paused = true; } addEventListener() {} };
  const made = [];
  const Track = globalThis.Audio;
  globalThis.Audio = class extends Track { constructor(...args) { super(...args); made.push(this); } };
  try {
    const { dipMusic, playMusic, stopMusic } = await import('../public/sfx.js');
    playMusic('game-classic', { quiet: true });
    const usual = made[0].volume;
    dipMusic(.3);
    await new Promise(done => setTimeout(done, 200));
    assert.ok(made[0].volume < usual * .6 && made[0].volume > .15, `${made[0].volume} is lower and still there`);
    await new Promise(done => setTimeout(done, 1200));
    assert.equal(made[0].volume, usual);
    stopMusic();
  } finally { delete globalThis.Audio; }
  assert.ok(dipFor('reveal') > 1 && dipFor('winner') > dipFor('award') && dipFor('press') === 0);
});

test('a television keeps few and small files ready for a game', () => {
  for (const mode of games) {
    const files = recordingsFor(mode);
    assert.ok(files.length <= 22, `${mode}: ${files.length}`);
    const bytes = files.reduce((total, name) => total + statSync(new URL(`../public/audio/sfx/${name}.mp3`, import.meta.url)).size, 0);
    assert.ok(bytes < 700_000, `${mode}: ${bytes}`);
  }
});
