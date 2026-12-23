// Owner, 22 December 2026: "All games need music, it's too quiet."
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {releasedGameIds} from '../released-games.js';
import {musicFor} from '../public/game-media.js';
import {createMarbleSound} from '../public/marble-preview/room-audio.js';
import {wakeSound} from '../public/device.js';

const tracks = [];
globalThis.Audio = class {
  constructor(src) { this.src = src; this.paused = false; this.on = {}; tracks.push(this); }
  play() { return Promise.resolve(); }
  pause() { this.paused = true; }
  addEventListener(type, run) { this.on[type] = run; }
};
const {playMusic, duckMusic, playSfx} = await import('../public/sfx.js');
const playing = () => tracks.at(-1);

test('every released game has a music track of its own, and it can be heard while the game is played', () => {
  assert.ok(releasedGameIds.length >= 34);
  for (const id of releasedGameIds) {
    const track = musicFor(id);
    assert.equal(track, 'game-' + id);
    assert.ok(existsSync(new URL(`../public/audio/music/${track}.mp3`, import.meta.url)), track);
    playMusic(track);
    const lobby = playing().volume;
    playMusic(track, {quiet: true});
    assert.ok(playing().volume >= 0.5 && playing().volume <= 1, `${id} plays at ${playing().volume}`);
    assert.ok(playing().volume < lobby && lobby <= 1, `${id} steps back a little once play starts`);
    assert.equal(playing().loop, true);
    duckMusic(true);
    assert.ok(playing().volume <= 0.17, `${id} stays under the voice`);
    duckMusic(false);
  }
});

test('the four quieter recordings are lifted to match the rest', () => {
  const level = id => { playMusic('game-' + id, {quiet: true}); return playing().volume; };
  const usual = level('classic');
  for (const id of ['offer', 'slamdeck', 'edge', 'strike']) assert.ok(level(id) > usual * 1.5, id);
});

test('music follows the winners\u2019 theme, so the results are not silent', () => {
  playMusic('finale', {loop: false, then: 'lobby'});
  const finale = playing();
  assert.equal(finale.loop, false);
  finale.on.ended();
  assert.match(playing().src, /lobby\.mp3/);
  assert.equal(playing().loop, true);
  // A finale that was already replaced does not bring the lobby back over the next game.
  playMusic('finale', {loop: false, then: 'lobby'});
  const replaced = playing();
  playMusic('game-brain');
  replaced.on.ended();
  assert.match(playing().src, /game-brain\.mp3/);
});

test('Marble Race has music in the lobby, during the race and on the result', () => {
  const node = () => ({connect: next => next, disconnect() {}, start() {}, stop() { this.stopped = true; }});
  const param = () => ({value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}});
  const loops = [];
  const context = {state: 'running', currentTime: 0, sampleRate: 8000, destination: {},
    createBuffer: (_, size) => ({getChannelData: () => new Float32Array(size)}),
    createBufferSource: () => { loops.push(node()); return loops.at(-1); },
    createOscillator: () => ({...node(), frequency: param()}), createGain: () => ({...node(), gain: param()})};
  const heard = [];
  const sound = createMarbleSound({play: name => heard.push(name), silence: () => heard.push('-')});
  const lobby = {phase: 'lobby', heat: 0}, racing = {phase: 'racing', heat: 1}, finished = {phase: 'finished', heat: 1};
  sound.update(context, null, lobby);
  assert.equal(loops.length, 1);
  sound.update(context, lobby, racing);
  assert.equal(loops[0].stopped, true);
  assert.equal(heard.at(-1), 'game-quizrace');
  sound.update(context, racing, finished);
  assert.equal(heard.at(-1), 'finale');
  sound.update(null, finished, finished);
  assert.equal(heard.at(-1), '-', 'Sound off is silent');
  // Sound switched on, or a refresh, while the result is already showing.
  sound.update(context, null, finished);
  assert.equal(heard.at(-1), 'lobby');
});

test('effects rise with the music and never past full volume', async () => {
  const gains = [];
  globalThis.fetch = async () => ({arrayBuffer: async () => new ArrayBuffer(1)});
  const context = {state: 'running', currentTime: 0, destination: {}, decodeAudioData: async () => ({}),
    createBufferSource: () => ({connect: next => next, start() {}}),
    createGain: () => { const gain = {gain: {value: 0}, connect: next => next}; gains.push(gain.gain); return gain; }};
  await playSfx(context, 'correct', {volume: 0.5});
  context.currentTime = 1; // the same effect twice in one breath is only heard once (sound-out.js)
  await playSfx(context, 'correct', {volume: 0.9});
  assert.ok(gains[0].value > 0.6);
  assert.equal(gains[1].value, 1);
});

test('Sound chosen earlier in the visit wakes by itself, or on the next press, but not on the Sound button', async () => {
  const listeners = new Map();
  const env = {addEventListener: (type, run) => listeners.set(type, run), removeEventListener: type => listeners.delete(type)};
  const context = {};
  let resumes = 0, done = 0;
  let release;
  const waiting = new Promise(resolve => { release = resolve; });
  context.resume = () => { resumes++; if (resumes > 1) release(); return waiting; };
  const woken = wakeSound(context, () => { done++; }, env);
  assert.equal(done, 0);
  listeners.get('pointerup')({target: {closest: () => ({})}});
  assert.equal(resumes, 1, 'the Sound button does its own work');
  listeners.get('keydown')({target: {closest: () => null}});
  await woken;
  assert.deepEqual([done, resumes, listeners.size], [1, 2, 0]);
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(current\.host\) restoreSound\(\);/, 'only the TV');
});
