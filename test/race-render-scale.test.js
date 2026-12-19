import {test} from 'node:test';
import assert from 'node:assert/strict';
import {raceRenderScale} from '../public/race-render-scale.js';

const run = (q, frames, ms) => Array.from({length:frames}, () => q.sample(ms)).filter(v => v !== undefined);

test('full quality is capped, brief spikes and reset intervals do not change the drawing buffer', () => {
  const quality = raceRenderScale(3);
  assert.equal(quality.scale,1.5);
  for (const ms of [750,17,750,200,0,900,900,Infinity,900,900]) assert.equal(quality.sample(ms),undefined);
  quality.reset();
  assert.deepEqual(run(quality,9,70),[]);
  assert.deepEqual(run(quality,20,32),[]);
  assert.equal(quality.scale,1.5);
});

test('sustained overload drops one step at a time, then recovers only with stable headroom', () => {
  const quality = raceRenderScale(1.5);
  assert.deepEqual(run(quality,10,72),[1]);
  assert.deepEqual(run(quality,3,260),[.75]);
  assert.deepEqual(run(quality,120,70),[]);
  assert.deepEqual(run(quality,239,17),[]);
  assert.equal(quality.sample(45),undefined);
  assert.deepEqual(run(quality,480,17),[1,1.5]);
  assert.deepEqual(run(quality,240,17),[]);
});

test('standard density loses at most one step, and low-density screens never get upscaled', () => {
  assert.deepEqual(run(raceRenderScale(1),36,220),[.75]);
  const low = raceRenderScale(.7);
  assert.deepEqual(run(low,36,220),[]);
  assert.equal(low.scale,.7);
});

test('a 30 Hz TV can return to native resolution after a heavy scene', () => {
  const tv = raceRenderScale(1);
  assert.deepEqual(run(tv,12,90),[.75]);
  assert.deepEqual(run(tv,240,1000/30),[1]);
  assert.equal(tv.scale,1);
});
