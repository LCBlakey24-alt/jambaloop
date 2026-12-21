import assert from 'node:assert/strict';
import test from 'node:test';
import { bowlingBeat, playBowlingSound } from '../public/bowling-sound.js';

test('early throws rumble; joining mid-throw is quiet and starts from visible pins', () => {
  assert.equal(bowlingBeat(null, {id:'fresh',tick:11,down:0}).cue, 'roll');
  const late = bowlingBeat(null, {id:'late',tick:600,down:2});
  assert.equal(late.cue, null);
  assert.equal(bowlingBeat(late.next, {id:'late',tick:601,down:2}).cue, null);
});

test('new falls clack once, impacts are throttled and repeated frames are silent', () => {
  let r = bowlingBeat(null, {id:'x',tick:10,down:0});
  r = bowlingBeat(r.next, {id:'x',tick:315,down:2});
  assert.equal(r.cue, 'pins');
  assert.equal(r.count, 2);
  assert.equal(bowlingBeat(r.next, {id:'x',tick:315,down:2}).cue, null);
  r = bowlingBeat(r.next, {id:'x',tick:319,down:3});
  assert.equal(r.cue, null);
  assert.equal(bowlingBeat(r.next, {id:'x',tick:341,down:4}).cue, 'pins');
});

test('no playback work while sound is disabled or the AudioContext is suspended', () => {
  assert.doesNotThrow(() => playBowlingSound(null, 'roll'));
  assert.doesNotThrow(() => playBowlingSound({state:'suspended'}, 'pins'));
});
