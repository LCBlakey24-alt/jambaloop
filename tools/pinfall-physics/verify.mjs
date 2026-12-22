// node --test tools/pinfall-physics/verify.mjs (or: npm test --prefix tools/pinfall-physics). Needs the lab's own
// Rapier install (npm ci --prefix tools/pinfall-physics); deliberately not part of the root npm test.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {rackPins} from '../../public/strike-sim.js';
import {labLaunch, launchFromMeters} from './inputs.mjs';
import {houseFor, jitterRack, labLane, PHYSICS, simulateWeighted, simulateWeightedThrow as run, standingAfter} from './simulate.mjs';
import {shots, variation} from './shots.mjs';

const at = (target, power = 0.78, extra = {}) => labLaunch({spot: 0, aim: target / 0.5, power, ...extra});
const direct = r => new Set(r.contacts.filter(c => c.a < 0 && c.b > 0).map(c => c.b));
const housed = seed => {
  const house = houseFor(seed);
  return {pins: jitterRack(rackPins(), house.rackSeed), lane: {...labLane(), lean: house.lean}};
};
const lineAtHead = async launch => {
  const r = await simulateWeighted({balls: [launch], pins: [], recordHz: 960});
  return r.frames.find(f => f.balls[0][2] >= 18.288).balls[0];
};

test('gutter and zero-power throws touch no pins, and a gutter ball rides the trough with no rail', async () => {
  const gutter = await run({launch: labLaunch({spot: 0.38, aim: 0.64, power: 0.78}), recordHz: 30});
  assert.equal(gutter.gutter, true);
  assert.equal(gutter.knocked, 0);
  assert.deepEqual(direct(gutter), new Set());
  // It is in the channel (between the lane edge and the kickback), below the lane surface, all the way down.
  const lane = labLane();
  const late = gutter.frames.filter(f => f.balls[0][2] > 10 && f.balls[0][2] < lane.headY);
  assert.ok(late.length > 5 && late.every(f => Math.abs(f.balls[0][0]) > lane.halfWidth && Math.abs(f.balls[0][0]) < lane.halfWidth + lane.gutterWidth
    && f.balls[0][1] < 0.108));
  const still = await run({launch: labLaunch({power: 0})});
  assert.equal(still.knocked, 0);
  assert.deepEqual(still.contacts, []);
  assert.ok(still.settled);
});

test('pocket, centre and glancing throws give different racks, decided by pin-to-pin contact', async () => {
  const [pocket, centre, glancing] = await Promise.all([0.07, 0, 0.35].map(x => run({launch: at(x)})));
  assert.equal(pocket.knocked, 10);
  assert.ok(centre.knocked < 10 && centre.knocked > glancing.knocked && glancing.knocked > 0);
  const hit = direct(pocket);
  assert.ok(hit.size < 10, 'the ball itself touches only some of the pins');
  assert.ok(pocket.contacts.some(c => c.a > 0 && !hit.has(c.b)), 'pins knock pins the ball never touched');
  for (const r of [pocket, centre, glancing]) assert.equal(r.knocked, r.pins.filter(p => p.down).length);
});

test('a full-power head-on ball stays on the boards and takes out the 2 and 3 (seam and grazing regressions)', async () => {
  const frames = (await simulateWeighted({balls: [at(0, 1)], pins: [], recordHz: 120})).frames;
  const highest = Math.max(...frames.filter(f => f.balls[0][2] < 19).map(f => f.balls[0][1]));
  assert.ok(highest < 0.1085 + 0.002, `ball centre rose to ${highest}`);
  for (let seed = 1; seed <= 4; seed++) {
    const r = await run({launch: at(0, 1), ...housed(seed)});
    const left = r.pins.filter(p => !p.down).map(p => p.n);
    assert.ok(!left.includes(2) && !left.includes(3), `seed ${seed} left ${left}`);
    assert.ok(left.length > 0, 'a nose hit leaves a split or corner pins');
  }
});

test('a fast ball grazing a pin at the edge of reach always touches it; just outside, never', async () => {
  for (const [offset, touches] of [[0.16, true], [0.164, true], [0.175, false]]) {
    const r = await run({launch: at(0, 1), pins: [{n: 1, x: offset, y: 18.288}]});
    assert.equal(direct(r).has(1), touches, `offset ${offset}`);
  }
});

test('a perfect release rolls straight; early curves left, late right, more for a bigger miss, within a limit', async () => {
  const straight = await lineAtHead(at(0.07));
  assert.ok(Math.abs(straight[0] - 0.07) < 0.002, `straight ball at ${straight[0]}`);
  const xs = [];
  for (const release of [-1, -0.5, -0.2, 0, 0.2, 0.5, 1]) xs.push((await lineAtHead(at(0, 0.78, {release})))[0]);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] > xs[i - 1], `curve not monotonic: ${xs}`);
  assert.ok(xs[0] < -0.2 && xs[6] > 0.2 && Math.abs(xs[0]) < 0.4 && Math.abs(xs[6]) < 0.4, `limits: ${xs}`);
  assert.deepEqual(at(0, 0.78, {release: 5}), at(0, 0.78, {release: 1}), 'release is clamped');
  await assert.rejects(run({launch: {...at(0), hook: 1.5}}), TypeError);
  // A faster ball has less time on the dry boards, so the same miss curves less.
  const fast = (await lineAtHead(at(0, 1, {release: 1})))[0];
  assert.ok(fast > 0.1 && fast < xs[6]);
  // The proposed meter mapping: inside the zone is a perfect, straight release; the top of the bar is late.
  const zone = {centre: 0.7, lo: 0.63, hi: 0.77};
  assert.equal(launchFromMeters({spot: 0, aim: 0, power: 0.7, zone}).hook, 0);
  assert.ok(launchFromMeters({spot: 0, aim: 0, power: 1, zone}).hook > 0.6);
  assert.ok(launchFromMeters({spot: 0, aim: 0, power: 0.3, zone}).hook < -0.6);
});

test('the same inputs give identical pins, in this process and in a fresh one, recorded or not', async () => {
  const input = {launch: at(0.09, 0.9, {release: 0.2}), ...housed(5)};
  const first = await run(input);
  for (let i = 0; i < 4; i++) assert.deepEqual(await run(input), first);
  const {frames, ...recorded} = await run({...input, recordHz: 30});
  assert.deepEqual(recorded, first);
  assert.deepEqual(frames.at(-1).pins, first.pins.map(p => [p.x, p.h, p.y, ...p.rotation]));
  assert.ok(frames.every(f => [...f.balls.flat(), ...f.pins.flat()].every(Number.isFinite)));
  const digest = JSON.stringify(first.pins);
  const child = execFileSync(process.execPath, ['--input-type=module', '-e', `
    import {simulateWeightedThrow, houseFor, jitterRack, labLane} from ${JSON.stringify(new URL('./simulate.mjs', import.meta.url).href)};
    import {labLaunch} from ${JSON.stringify(new URL('./inputs.mjs', import.meta.url).href)};
    import {rackPins} from ${JSON.stringify(new URL('../../public/strike-sim.js', import.meta.url).href)};
    const house = houseFor(5);
    const r = await simulateWeightedThrow({launch: labLaunch({spot: 0, aim: 0.18, power: 0.9, release: 0.2}),
      pins: jitterRack(rackPins(), house.rackSeed), lane: {...labLane(), lean: house.lean}});
    process.stdout.write(JSON.stringify(r.pins));`], {cwd: fileURLToPath(new URL('.', import.meta.url))}).toString();
  assert.equal(createHash('sha256').update(child).digest('hex'), createHash('sha256').update(digest).digest('hex'));
});

test('the second ball sees only the standing pins, re-spotted where they stood', async () => {
  const first = await run({launch: at(0.3)});
  const standing = standingAfter(first);
  assert.ok(standing.length > 0 && standing.length < 10);
  for (const pin of standing) {
    const was = first.pins.find(p => p.n === pin.n);
    assert.deepEqual([pin.x, pin.y], [was.x, was.y]);
  }
  const second = await run({launch: at(-0.05), pins: standing});
  assert.deepEqual(second.pins.map(p => p.n), standing.map(p => p.n));
  assert.ok(second.knocked <= standing.length);
  // A fresh rack for the next frame is the ten spots again, whatever happened before.
  assert.equal((await run({launch: labLaunch({power: 0})})).pins.length, 10);
});

test('every batch shot ends inside the bounds, ending early never changes the pins, and nothing levitates', async () => {
  for (const [index, shot] of shots.entries()) {
    if (index % 3) continue; // a third of the batch keeps this test under a minute
    const {pins, lane, ...inputs} = variation(shot, index, 1);
    const launch = labLaunch(inputs);
    const r = await run({launch, pins, lane});
    assert.ok(r.seconds <= PHYSICS.maxSeconds);
    assert.ok(r.firstContact < 0 || r.seconds - r.firstContact <= PHYSICS.sweepSeconds + 1e-9, shot.label);
    const full = await run({launch, pins, lane, quietSeconds: 99});
    assert.deepEqual(r.pins.map(p => p.down), full.pins.map(p => p.down), shot.label);
    for (const p of r.pins) {
      if (!p.gone) assert.ok(p.h > -0.02, `${shot.label}: pin ${p.n} sank to ${p.h}`);
      if (!p.down) assert.ok(p.h < 0.03, `${shot.label}: standing pin ${p.n} at ${p.h}`);
      assert.ok(p.peak < 1.2, `${shot.label}: pin ${p.n} flew to ${p.peak}`);
    }
  }
});

test('a perfect pocket ball strikes often but not always across house variations', async () => {
  let strikes = 0;
  const seeds = 16;
  for (let seed = 1; seed <= seeds; seed++) strikes += Number((await run({launch: at(0.07), ...housed(seed * 7477 + 3)})).knocked === 10);
  assert.ok(strikes >= seeds / 2 && strikes < seeds, `${strikes}/${seeds}`);
});

test('legacy power metadata cannot change the physical mass of the ball', async () => {
  const reference = await run({launch: at(0.07)});
  assert.deepEqual(await run({launch: {...at(0.07), mass: 3.2, carry: 0.3}}), reference);
});
