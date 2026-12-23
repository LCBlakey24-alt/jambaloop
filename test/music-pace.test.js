// Hot Potato's tense music (owner, 22 December 2026: "tense music that pitches up and speeds up as the timer ticks
// down"): the track's own speed and pitch, and the heartbeat in the last thirty seconds. No new recordings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heartbeats, tensionRate } from '../public/sfx.js';
import { playHeartbeat } from '../public/sound-cues.js';

function fakeAudio(extra = {}) {
  const tracks = [];
  globalThis.Audio = class {
    constructor(src) { Object.assign(this, { src, paused: false, playbackRate: 1, preservesPitch: true, webkitPreservesPitch: true }, extra); tracks.push(this); }
    play() { return Promise.resolve(); }
    pause() { this.paused = true; }
    addEventListener() {}
  };
  return tracks;
}

test('the track speeds up with its pitch, keeps ducking under a voice, and goes back to normal', async () => {
  const tracks = fakeAudio();
  const { duckMusic, musicIsDucked, paceMusic, playMusic, stopMusic } = await import('../public/sfx.js');
  try {
    paceMusic(1.4); // nothing playing: nothing happens, and the next track is not affected
    playMusic('game-potato', { quiet: true });
    assert.equal(tracks[0].playbackRate, 1);
    assert.equal(tracks[0].preservesPitch, true, 'an ordinary track is left alone');
    paceMusic(1.3);
    assert.equal(tracks[0].playbackRate, 1.3);
    assert.deepEqual([tracks[0].preservesPitch, tracks[0].webkitPreservesPitch], [false, false], 'the pitch climbs with the speed');
    assert.equal('mozPreservesPitch' in tracks[0], false, 'nothing is invented on a browser without it');
    paceMusic(1.301);
    assert.equal(tracks[0].playbackRate, 1.3, 'a step nobody could hear is left until it adds up');
    paceMusic(1.306);
    assert.equal(tracks[0].playbackRate, 1.306);

    const loud = tracks[0].volume;
    duckMusic(true);
    assert.equal(musicIsDucked(), true);
    assert.equal(tracks[0].volume, 0.1);
    paceMusic(1.5);
    assert.deepEqual([tracks[0].volume, tracks[0].playbackRate], [0.1, 1.5], 'still under the voice while it speeds up');
    duckMusic(false);
    assert.equal(tracks[0].volume, loud);
    assert.equal(musicIsDucked(), false);

    paceMusic(1.002);
    paceMusic(1);
    assert.equal(tracks[0].playbackRate, 1, 'normal is exactly normal');
    paceMusic(1.6);
    playMusic('game-potato', { quiet: true });
    assert.equal(tracks.length, 1, 'the same track carries on');
    playMusic('finale');
    assert.equal(tracks[1].playbackRate, 1, 'a new track starts at its own speed');
    paceMusic(1.6);
    assert.equal(tracks[1].playbackRate, 1.6, 'and can be paced itself');
    for (const [asked, given] of [[9, 2], [0.1, 0.5], [NaN, 1], [undefined, 1]]) { paceMusic(asked); assert.equal(tracks[1].playbackRate, given); }
  } finally { duckMusic(false); stopMusic(); delete globalThis.Audio; }
});

test('the speed starts at normal, never drops, and does most of its climbing in the last third', () => {
  assert.equal(tensionRate(0), 1);
  assert.equal(tensionRate(1), 1.6);
  assert.deepEqual([tensionRate(-1), tensionRate(2), tensionRate(1, 1.2)], [1, 1.6, 1.2]);
  let last = 1;
  for (let spent = 0; spent <= 1; spent += 0.01) { const rate = tensionRate(spent); assert.ok(rate >= last); last = rate; }
  assert.ok(tensionRate(1 / 3) < 1.03, 'hardly noticeable for the first third');
  assert.ok(tensionRate(1) - tensionRate(2 / 3) > (1.6 - 1) * 2 / 3, 'most of the rise is at the end');
});

test('the heartbeat starts thirty seconds from the end and quickens to about three a second', () => {
  assert.deepEqual(heartbeats(300, 30.5), []);
  const beats = heartbeats(300, 0);
  const gaps = beats.slice(1).map((left, i) => beats[i] - left);
  assert.ok(Math.abs(beats[0] - 30) < 1e-6);
  assert.ok(gaps[0] > 0.95 && gaps[0] <= 1);
  assert.ok(gaps.at(-1) > 0.29 && gaps.at(-1) < 0.33);
  assert.ok(gaps.every((gap, i) => !i || gap < gaps[i - 1]), 'every gap is shorter than the one before');
  // Asked a little at a time, as the TV's clock does, it is the same heartbeat: no beat twice, none missing.
  const pieces = [];
  for (let from = 31, to; from > 0; from = to) { to = from - 0.15; pieces.push(...heartbeats(from, to)); }
  assert.deepEqual(pieces, beats);
});

test('one heartbeat is two thumps, softer under a voice, and silent until sound can play', () => {
  const peaks = [], starts = [];
  const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime(value) { peaks.push(value); } });
  const node = () => ({ connect: next => next, start: at => starts.push(at), stop() {}, frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, gain: param() });
  const context = { state: 'running', currentTime: 10, destination: {}, createOscillator: node, createGain: node };
  playHeartbeat({ ...context, state: 'suspended' });
  assert.deepEqual(starts, []);
  playHeartbeat(context, { at: 0.2, tension: 1 });
  const loud = Math.max(...peaks);
  assert.equal(new Set(starts).size, 2);
  assert.ok(Math.min(...starts) === 10.2);
  peaks.length = 0;
  playHeartbeat(context, { at: 0.2, tension: 1, quiet: true });
  assert.ok(Math.max(...peaks) < loud / 3);
});

test('the TV paces its music only for a live, timed potato', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const tension = app.slice(app.indexOf('function potatoTension()'), app.indexOf('function updateTimer()'));
  assert.match(tension, /state\?\.phase !== 'party-potato' \|\| !state\.ends\) \{[^}]*return paceMusic\(1\)/, 'untimed practice, the break, the result and other games play at normal speed');
  assert.match(tension, /state\.pausedAt \|\| Date\.now\(\)/, 'a pause holds the speed where it was');
  assert.match(app, /if \(session\?\.host && soundEnabled\) \{ potatoTension\(\);/, 'on the TV, with Sound on');
  assert.equal(app.match(/paceMusic\(/g).length, 2, 'nothing else changes the speed of the music');
});
