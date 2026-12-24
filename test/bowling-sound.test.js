import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import test from 'node:test';
import { bowlingBeat, bowlingClip, callClip, playBowling } from '../public/bowling-sound.js';
import { momentsOf } from '../public/everyday-sounds.js';
import { gameSfx } from '../public/moment-calls.js';

test('early throws rumble; joining mid-throw is quiet and starts from visible pins', () => {
  assert.equal(bowlingBeat(null, {id:'fresh',tick:11,down:0}).cue, 'roll');
  const late = bowlingBeat(null, {id:'late',tick:600,down:2});
  assert.equal(late.cue, null);
  assert.equal(bowlingBeat(late.next, {id:'late',tick:601,down:2}).cue, null);
  assert.equal(bowlingBeat(late.next, {id:'late',tick:640,down:3}).first, false, 'the main crash was before they joined');
});

test('new falls clack once, impacts are throttled and repeated frames are silent', () => {
  let r = bowlingBeat(null, {id:'x',tick:10,down:0});
  r = bowlingBeat(r.next, {id:'x',tick:315,down:2});
  assert.equal(r.cue, 'pins');
  assert.equal(r.count, 2);
  assert.equal(r.first, true);
  assert.equal(bowlingBeat(r.next, {id:'x',tick:315,down:2}).cue, null);
  r = bowlingBeat(r.next, {id:'x',tick:319,down:3});
  assert.equal(r.cue, null);
  r = bowlingBeat(r.next, {id:'x',tick:341,down:4});
  assert.equal(r.cue, 'pins');
  assert.equal(r.first, false);
});

test('a ball that drops in the gutter is heard once', () => {
  let r = bowlingBeat(null, {id:'g',tick:10,down:0,gutters:0});
  r = bowlingBeat(r.next, {id:'g',tick:200,down:0,gutters:1});
  assert.equal(r.cue, 'gutter');
  assert.equal(bowlingBeat(r.next, {id:'g',tick:210,down:0,gutters:1}).cue, null);
});

test('the first crash is as big as the throw; a lone pin is one knock; every recording is ready and small', () => {
  assert.equal(bowlingClip({cue:'pins',count:1,first:true}, 10)[0], 'bowl-strike');
  assert.equal(bowlingClip({cue:'pins',count:1,first:true}, 5)[0], 'bowl-pins');
  assert.match(bowlingClip({cue:'pins',count:1,first:true}, 1)[0], /^bowl-pin(-2)?$/);
  assert.match(bowlingClip({cue:'pins',count:1,first:false}, 10)[0], /^bowl-pin(-2)?$/, 'later falls are only themselves');
  assert.equal(bowlingClip({cue:null}), undefined);
  const clips = [{cue:'roll'},{cue:'gutter'},{cue:'pins',count:1},{cue:'pins',count:2},{cue:'pins',count:4},{cue:'pins',count:9}].map(pulse => bowlingClip(pulse)[0]);
  assert.deepEqual([...clips].sort(), [...gameSfx.strike].sort());
  assert.ok(clips.reduce((total, name) => total + statSync(new URL(`../public/audio/sfx/${name}.mp3`, import.meta.url)).size, 0) < 220_000);
});

test('a strike is cheered, a spare is good news and a miss is not', () => {
  assert.equal(callClip({call:'strike'})[0], 'cheer');
  assert.equal(callClip({call:'rack'})[0], 'cheer');
  assert.equal(callClip({call:'spare'})[0], 'correct');
  assert.equal(callClip({call:'gutter'})[0], 'wrong');
  assert.equal(callClip({call:'pins'})[0], 'reveal');
  assert.equal(callClip(undefined), undefined);
});

test('no playback work while sound is disabled or the AudioContext is suspended', () => {
  assert.doesNotThrow(() => playBowling(null, ['bowl-roll', .5], {rolls:true}));
  assert.doesNotThrow(() => playBowling({state:'suspended'}, ['bowl-pins', .5]));
});

test('the TV sounds each new bowler, each ball locked in, and the last frame or throw once', () => {
  const at = strike => ({code:'1', game:1, mode:'strike', phase:'strike-' + strike.phase, index:0, strike});
  const moves = (was, now) => momentsOf(at(was), at(now)).map(([moment]) => moment);
  const roll = {phase:'roll', frames:3}, aim = (id, frame, ball, last) => ({phase:'aim', frames:3, active:{id, frame, ball}, last});
  assert.deepEqual(moves(roll, aim('b', 1, 1, {id:'a', frame:1})), ['turn']);
  assert.deepEqual(moves(roll, aim('a', 1, 2, {id:'a', frame:1})), [], 'a second ball is the same turn');
  assert.deepEqual(moves(roll, aim('a', 3, 1, {id:'b', frame:2})), ['final-round']);
  assert.deepEqual(moves(roll, aim('b', 3, 1, {id:'a', frame:3})), ['turn'], 'the last frame is announced once');
  assert.deepEqual(moves(aim('a', 1, 1), aim('a', 1, 1)), []);
  assert.deepEqual(moves(aim('a', 1, 1), roll), [], 'the ball is heard rolling instead');
  const volley = (throwNo, ...locked) => ({phase:'aim', mode:'storm', target:3, volley:{throwNo, bowlers:locked.map(value => ({locked:value}))}});
  assert.deepEqual(moves(volley(1, false, false), volley(1, true, false)), ['lock-in']);
  assert.deepEqual(moves(volley(1, true, false), volley(1, true, false)), []);
  assert.deepEqual(moves({phase:'roll', mode:'storm'}, volley(2, false)), ['next-round']);
  assert.deepEqual(moves({phase:'roll', mode:'storm'}, volley(3, false)), ['final-round']);
});
