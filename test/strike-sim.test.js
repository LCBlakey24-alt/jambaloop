import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {frameAt, LANE, laneFor, MAX_TICKS, rackPins, simulate, TICKS_PER_SECOND} from '../public/strike-sim.js';
import {aimAt, launchFor, pickPower, powerAt, shotFor, strikeStyles, zoneFor} from '../public/strike-meters.js';

const throwFor = ({seed = 7, frame = 1, ball = 1, aim = 0, power, style = 'standard'} = {}) => {
  const shot = shotFor(seed, frame, ball);
  const zone = zoneFor(shot.zoneCentre, style);
  return launchFor({spot: shot.spot, aim, power: power ?? zone.centre, zone});
};
const run = (launch, pins = rackPins(), extra = {}) => simulate({balls: [{id: 'p1', ...launch}], pins, lane: laneFor(4), ...extra});

test('the simulation is bit-identical over 1,000 runs of the same throw', () => {
  const launch = throwFor({aim: 0.13, power: 0.71});
  const first = JSON.stringify(run(launch));
  for (let i = 0; i < 1000; i++) assert.equal(JSON.stringify(run(launch)), first);
});

test('recording frames for the TV never changes the outcome, at any drawing rate', () => {
  const launch = throwFor({aim: -0.08, power: 0.66});
  const plain = run(launch);
  for (const record of [1, 2, 5, 16]) {
    const recorded = run(launch, rackPins(), {record});
    assert.deepEqual(recorded.pins, plain.pins);
    assert.equal(recorded.ticks, plain.ticks);
    // Whatever rate the TV draws at (25, 30, 60 or 144 frames a second), the last drawn frame is the rest state.
    for (const fps of [25, 30, 60, 144]) {
      const step = TICKS_PER_SECOND / fps;
      let frame;
      for (let tick = 0; tick <= recorded.ticks + step; tick += step) frame = frameAt(recorded.frames, tick);
      assert.deepEqual(frame.pins.map(pin => [pin[0], pin[1], Boolean(pin[2])]), plain.pins.map(pin => [pin.x, pin.y, pin.down]));
    }
  }
});

test('TV playback shows each fall at its exact simulation tick, even between sparse samples', () => {
  const launch = throwFor({seed: 34, aim: 0.13});
  const reference = run(launch, rackPins(), {record: 1});
  assert.ok(reference.pins.some(pin => pin.down));
  for (const record of [2, 3, 16]) {
    const {frames, ...result} = run(launch, rackPins(), {record});
    assert.deepEqual(result, run(launch), 'recording leaves the authoritative result unchanged');
    assert.ok(frames.every((frame, i) => !i || frame.t > frames[i - 1].t), 'only one frame per tick');
    reference.pins.forEach((pin, index) => {
      if (!pin.down) return;
      const hit = reference.frames.find(frame => frame.pins[index][2]).t;
      assert.equal(frames.find(frame => frame.pins[index][2]).t, hit, '3D tilt and live counts start on impact');
      assert.equal(frameAt(frames, hit - 0.01).pins[index][2], 0, 'standing until contact');
      assert.equal(frameAt(frames, hit).pins[index][2], 1);
    });
  }
});

test('every throw across the meters settles inside the hard cap', () => {
  let settled = 0, total = 0;
  for (let aim = -1; aim <= 1.0001; aim += 0.125) for (let power = 0; power <= 1.0001; power += 0.1) for (const frame of [1, 2, 3]) {
    const result = run(throwFor({frame, aim: Math.round(aim * 1000) / 1000, power: Math.round(power * 1000) / 1000}));
    total++;
    assert.ok(result.ticks <= MAX_TICKS);
    if (result.settled) settled++;
  }
  assert.equal(settled, total, 'every throw comes to rest before the cap');
});

test('a gutter ball touches no pins', () => {
  const launch = launchFor({spot: -0.38, aim: -1, power: 0.7, zone: zoneFor(0.7)});
  const result = run(launch);
  assert.equal(result.balls[0].gutter, true);
  assert.equal(result.balls[0].hits, 0);
  assert.equal(result.pins.filter(pin => pin.down).length, 0);
  assert.ok(result.pins.every(pin => pin.by.length === 0));
});

test('a perfect, central throw is a strike; standing pins carry into the second ball where they stood', () => {
  const zone = zoneFor(0.7);
  const pocket = run(launchFor({spot: 0.1, aim: -0.06, power: zone.centre, zone}));
  assert.ok(pocket.pins.filter(pin => pin.down).length >= 9, 'a pocket hit with perfect power takes most of the rack');
  // A thin hit leaves pins; the second ball faces exactly those pins at their final places.
  const thin = run(launchFor({spot: 0.29, aim: 0.1, power: zone.centre, zone}));
  const standing = thin.pins.filter(pin => !pin.down).map(({n, x, y}) => ({n, x, y}));
  assert.ok(standing.length > 0 && standing.length < 10, 'a thin hit leaves some pins up: ' + standing.length);
  const second = run(launchFor({spot: 0, aim: 0, power: zone.centre, zone}), standing);
  assert.equal(second.pins.length, standing.length);
  assert.deepEqual(second.pins.map(pin => pin.n), standing.map(pin => pin.n));
});

test('power outside the perfect zone costs pins smoothly and without randomness', () => {
  const zone = zoneFor(0.7);
  const knocked = power => run(launchFor({spot: 0.1, aim: -0.06, power, zone})).pins.filter(pin => pin.down).length;
  assert.ok(knocked(zone.centre) >= knocked(1), 'too hard is never better than perfect from the pocket');
  assert.ok(knocked(zone.centre) >= knocked(0.15), 'too soft is never better than perfect from the pocket');
  const soft = launchFor({spot: 0.1, aim: 0, power: 0.2, zone});
  const hard = launchFor({spot: 0.1, aim: 0, power: 1, zone});
  assert.ok(soft.speed < 8.2 && soft.drift > 0 && soft.carry === 1);
  assert.ok(hard.speed > 8.2 && hard.carry < 1 && hard.drift === 0);
  assert.equal(launchFor({spot: 0.1, aim: 0, power: zone.centre, zone}).perfect, true);
});

test('meters are pure functions of time, and styles change speed and zone width', () => {
  assert.equal(aimAt(0), 0, 'the arrow starts in the middle');
  assert.equal(powerAt(0), 0, 'the bar starts empty');
  assert.equal(aimAt(1234, 'standard'), aimAt(1234, 'standard'));
  assert.equal(powerAt(strikeStyles.standard.powerMs / 2), 1);
  assert.equal(powerAt(strikeStyles.steady.powerMs / 2, 'steady'), 1);
  assert.equal(strikeStyles.steady.powerMs, strikeStyles.standard.powerMs * 2, 'Steady is half speed');
  assert.ok(strikeStyles.pro.powerMs < strikeStyles.standard.powerMs);
  const widths = ['pro', 'standard', 'steady'].map(style => { const zone = zoneFor(0.7, style); return zone.hi - zone.lo; });
  assert.ok(widths[0] < widths[1] && widths[1] < widths[2]);
  const zone = zoneFor(0.7, 'pick');
  assert.equal(pickPower(zone, 'perfect'), zone.centre);
  assert.ok(pickPower(zone, 'gentle') < zone.lo && pickPower(zone, 'firm') > zone.hi);
});

test('the seeded start spot and perfect zone are the same for every bowler and differ by frame and ball', () => {
  const shots = [];
  for (let frame = 1; frame <= 10; frame++) for (let ball = 1; ball <= 3; ball++) {
    const shot = shotFor(4242, frame, ball);
    assert.deepEqual(shot, shotFor(4242, frame, ball));
    assert.ok(shot.zoneCentre >= 0.55 && shot.zoneCentre <= 0.85);
    assert.ok(Math.abs(shot.spot) < LANE.halfWidth);
    shots.push(shot.spot + '/' + shot.zoneCentre);
  }
  assert.ok(new Set(shots).size > 10, 'the shots vary through the match');
});

test('designed for later stages: several balls at once and a rack of about a hundred pins', () => {
  const zone = zoneFor(0.7);
  const volley = simulate({balls: [
    {id: 'a', ...launchFor({spot: -0.2, aim: 0.1, power: zone.centre, zone})},
    {id: 'b', ...launchFor({spot: 0.2, aim: -0.1, power: zone.centre, zone})},
  ], pins: rackPins()});
  assert.equal(volley.balls.length, 2);
  assert.ok(volley.pins.filter(pin => pin.down).length > 0);
  for (const pin of volley.pins.filter(pin => pin.down)) assert.ok(pin.by.every(id => ['a', 'b'].includes(id)));
  const rows = 13;
  const giant = rackPins({rows});
  assert.equal(giant.length, 91);
  const lane = laneFor(rows, {bumpers: true});
  const result = simulate({balls: [{id: 'g', ...launchFor({spot: 0, aim: 0, power: zone.centre, zone})}], pins: giant, lane});
  assert.ok(result.ticks <= MAX_TICKS);
  assert.ok(result.pins.filter(pin => pin.down).length > 0);
  assert.equal(JSON.stringify(result), JSON.stringify(simulate({balls: [{id: 'g', ...launchFor({spot: 0, aim: 0, power: zone.centre, zone})}], pins: giant, lane})));
});

test('the per-step simulation uses only exactly rounded arithmetic and Math.sqrt', () => {
  const source = readFileSync(new URL('../public/strike-sim.js', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const used = new Set([...source.matchAll(/Math\.(\w+)/g)].map(match => match[1]));
  // floor and ceil (stage 2's pin grid) return an exact whole number of an exact double: no rounding is involved.
  for (const name of used) assert.ok(['sqrt', 'min', 'max', 'abs', 'floor', 'ceil'].includes(name), 'Math.' + name + ' is not exactly rounded everywhere');
  assert.doesNotMatch(source, /Math\.random|Date\.now|performance/);
});
