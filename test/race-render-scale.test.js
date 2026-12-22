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

test('a Fire TV-class screen draws at most one buffer pixel per layout pixel and has one more step', () => {
  const tv = raceRenderScale(1.5, {tv:true});
  assert.equal(tv.scale,1);
  assert.deepEqual(run(tv,40,220),[.75,.6]);
  assert.equal(tv.scale,.6);
  assert.equal(raceRenderScale(2, {tv:false}).scale,1.5,'phones and laptops keep their sharper ceiling');
});

test('detail drops once, only after the smallest buffer is still slow, and never comes back', () => {
  const tv = raceRenderScale(1, {tv:true});
  assert.deepEqual(run(tv,20,70),[.75,.6]);
  assert.equal(tv.detail,'full','the buffer steps come first');
  run(tv,30,70);
  assert.equal(tv.detail,'low');
  run(tv,2000,17);
  assert.equal(tv.detail,'low','decorative work stays off for this race');
});

test('a level that proved too slow after recovering is not tried again, so quality never see-saws', () => {
  const quality = raceRenderScale(1.5);
  assert.deepEqual(run(quality,10,72),[1]);
  assert.deepEqual(run(quality,240,17),[1.5]);
  assert.deepEqual(run(quality,10,72),[1],'too slow again at full quality');
  const changes = [];
  // Alternate long fast and slow spells: at most one more drop, never another climb to 1.5.
  for (let spell = 0; spell < 6; spell++) changes.push(...run(quality,300,17), ...run(quality,10,72));
  assert.ok(!changes.includes(1.5),'never climbs back to the level that failed twice: '+changes);
  const climbs = changes.filter((value, i) => i && value > changes[i-1]).length;
  assert.ok(climbs <= 1,'at most one more recovery: '+changes);
});
