import assert from 'node:assert/strict';
import {test} from 'node:test';
import {simulateWeightedThrow as run, PHYSICS} from './simulate.mjs';

const launch = x => ({x,vx:0,vy:8});
const directContacts = r => new Set(r.contacts.filter(c => c.a === 0).map(c => c.b));

test('gutter and zero-power throws touch no pins', async () => {
  for (const [input, gutter] of [[launch(0.55), true], [{...launch(0),vy:0}, false]]) {
    const r = await run({launch:input});
    assert.equal(r.gutter,gutter);
    assert.equal(r.knocked,0);
    assert.deepEqual(r.contacts,[]);
    assert.ok(r.settled);
  }
});
test('pocket, centre and glancing throws produce distinct results determined by contact', async () => {
  const [pocket, centre, glancing] = await Promise.all([0.095,0,0.36].map(x => run({launch:launch(x)})));
  assert.equal(pocket.knocked,10);
  assert.ok(centre.knocked < pocket.knocked && centre.knocked > glancing.knocked);
  assert.ok(glancing.knocked > 0);
  const direct = directContacts(pocket);
  assert.ok(direct.size < pocket.knocked);
  assert.ok(pocket.contacts.some(c => c.a > 0 && !direct.has(c.b)));
  for (const r of [pocket,centre,glancing]) {
    assert.ok(r.ticks <= PHYSICS.maxTicks);
    assert.equal(r.knocked,r.pins.filter(p => p.down).length);
  }
});
test('recorded physical poses show secondary impacts and end on the authoritative result', async () => {
  const input = {launch:launch(0.095)};
  const stable = await run(input);
  const {frames,...recorded} = await run({...input,recordEvery:4});
  assert.deepEqual(recorded,stable);
  assert.equal(frames.at(-1).t,stable.ticks);
  assert.deepEqual(frames.at(-1).pins, stable.pins.map(p => [p.x,p.h,p.y,...p.rotation]));
  const direct = directContacts(stable);
  const i = stable.pins.findIndex(p => !direct.has(p.n) && p.down);
  assert.ok(i >= 0);
  assert.ok(frames.slice(1,-1).some(f => {
    const [x,z] = [f.pins[i][3],f.pins[i][5]];
    return x*x+z*z > 0.02 && x*x+z*z < 0.4;
  }), 'a pin that the ball never hits tilts progressively');
  assert.ok(frames.every(f => [...f.ball,...f.pins.flat()].every(Number.isFinite)));
});
test('identical launch repeats, and the second ball only sees the remnant rack', async () => {
  const input = {launch:launch(0.36)};
  const first = await run(input);
  for (let i = 0; i < 8; i++) assert.deepEqual(await run(input),first);
  const pins = first.pins.filter(p=>!p.down).map(({n,x,y})=>({n,x,y}));
  const second = await run({launch:launch(0.095),pins});
  assert.ok(pins.length > 0 && pins.length < 10);
  assert.deepEqual(second.pins.map(p=>p.n), pins.map(p=>p.n));
  assert.ok(second.knocked <= pins.length);
});

test('off-axis and hard shots from the first balance sweep settle before scoring', async () => {
  const {launchFor, zoneFor} = await import('../../public/strike-meters.js');
  const zone = zoneFor(0.7);
  for (const [spot,aim,power] of [
    [-0.2,-0.25,1], [-0.2,1,0.7], [0,-0.4,0.4], [0,-0.125,0.4],
    [0.2,-1,0.7], [0.2,0.125,0.85], [0.2,0.25,1], [0.4,-0.125,0.55],
  ]) {
    const result = await run({launch:launchFor({spot,aim,power,zone})});
    assert.ok(result.settled, JSON.stringify({spot,aim,power,ticks:result.ticks}));
  }
});

test('legacy power metadata cannot change the physical mass of the ball', async () => {
  const input = {launch:launch(0.095)};
  const reference = await run(input);
  assert.deepEqual(await run({launch:{...input.launch,mass:3.2,carry:0.3}}),reference);
});
