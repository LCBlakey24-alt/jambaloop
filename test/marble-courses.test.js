// Several Marble Race courses (7 December 2026). Each course is a definition in
// public/marble-preview/courses.js. Switchback Circuit must keep exactly the
// results it had before courses became data; every course must be
// deterministic, fair by grid cell and registration slot, and free of
// permanent stuck spots. The record is docs/MARBLE_RACE_COURSES_2026-12-07.md.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {
  advanceHeat, courseIds, courseModel, createHeatWorld, heatCourse, marbles, resolveCourse,
  seededRandom, standings, stepMs,
} from '../public/marble-preview/heat.js';
import {courseChoices, courses, defaultCourseId} from '../public/marble-preview/courses.js';

const allIds = marbles.map(marble => marble.id);

test('Switchback Circuit keeps exactly the results recorded for its chaos rebuild', () => {
  // Updated deliberately on 8 December 2026: the owner approved rebuilding
  // Switchback for more lead changes (spinners, five locks, a pegged hairpin
  // lane, a chicane, a timed shortcut, a steeper hillside and a staggered start).
  // The figures before that were captured from main (64c3e88) before courses
  // became data; these are captured from the rebuilt course. Seeds k × 7919,
  // twelve marbles except every third heat, which races four.
  const digest = createHash('sha256');
  const sample = {};
  for (let seed = 1; seed <= 30; seed++) {
    const field = seed % 3 ? allIds : [5,0,9,2];
    const world = seed % 2 ? createHeatWorld(seededRandom(seed*7919), field) : createHeatWorld(seededRandom(seed*7919), field, 'switchback');
    for (let t = 0; t <= 130000; t += 1000) {
      const rows = standings(world.racers, t);
      digest.update(JSON.stringify(rows.map(r => [r.id, r.stationMeters, r.lateralMeters, r.height, r.finish])));
    }
    if (seed <= 3) sample[seed] = world.racers.map(r => [r.id, r.body.finish]);
    assert.equal(world.course, 'switchback');
  }
  assert.deepEqual(sample[1], [[0,62369.792986206485],
    [1,64520.66405888636],
    [2,54047.31584466384],
    [3,65862.84770815479],
    [4,50436.584576832654],
    [5,55384.804664983894],
    [6,66662.13621107064],
    [7,59422.36129285173],
    [8,74101.08623355762],
    [9,78782.38976420352],
    [10,55234.21060465908],
    [11,62252.84876420085]]);
  assert.deepEqual(sample[3], [[5,68739.39396304757],[0,60808.00845316258],[9,65620.66405888635],[2,64835.482784222426]]);
  assert.equal(digest.digest('hex'), '02815ead60dd28f9ee9c46cccf2f3501e72b522f8f85cf6e35fe4b4a483d4a8e');
});

test('course choices: Random first, every course named, unknown ids fall back to Switchback', () => {
  assert.equal(defaultCourseId, 'switchback');
  assert.deepEqual(courseChoices, ['random', ...courseIds]);
  assert.ok(courseIds.length >= 3, 'at least three courses');
  assert.equal(new Set(courses.map(c => c.name)).size, courses.length);
  assert.equal(courseModel('nowhere').id, 'switchback');
  assert.equal(createHeatWorld(seededRandom(4), [0,1], 'nowhere').course, 'switchback');
  for (const id of courseIds) assert.equal(resolveCourse(id, () => { throw new Error('no draw for a named course'); }), id);
  const drawn = new Set();
  for (let i = 0; i < 60; i++) drawn.add(resolveCourse('random', seededRandom(i*31+1)));
  assert.deepEqual([...drawn].sort(), [...courseIds].sort(), 'Random can land on every course');
  // A world from before courses existed has no course field and runs on Switchback.
  const legacy = createHeatWorld(seededRandom(9), [0,1]);
  delete legacy.course;
  assert.equal(heatCourse(legacy.racers), 'switchback');
});

// Every course, Switchback included since its rebuild (8 December 2026).
for (const id of courseIds) {
  const model = courseModel(id);
  const {courseLength, roadProfile} = model.profile;

  test(`${model.name}: a fixed seed gives the same race whatever the frame rate or reconnect gaps`, () => {
    function run(seed, mode) {
      const world = createHeatWorld(seededRandom(seed), allIds, id);
      if (mode === 'dense') for (let t = 0; t < 130000; t += 16.7) standings(world.racers, t);
      else if (mode === 'sparse') for (let t = 0; t < 130000; t += 1234) advanceHeat(world.racers, t);
      else if (mode === 'gaps') for (const t of [450, 9000, 9001, 31234, 60000, 90000]) advanceHeat(world.racers, t);
      const rows = standings(world.racers, 130000);
      assert.ok(rows.every(r => r.finished), 'every marble finishes');
      assert.equal(heatCourse(world.racers), id);
      return rows.map(r => [r.id, r.finish]);
    }
    const once = run(11, 'skip');
    for (const mode of ['skip', 'dense', 'sparse', 'gaps']) assert.deepEqual(run(11, mode), once, mode);
    assert.notDeepEqual(run(2026, 'skip').map(r => r[0]), once.map(r => r[0]), 'different seeds give different races');
  });

  test(`${model.name}: fair by cell and slot, winners in the 35–70 s window, every heat finishes, plenty of overtaking`, () => {
    // A quick sample; scripts/marble-fairness.mjs runs 600 heats per course with a chi-squared test.
    const heats = 48, wins = new Array(12).fill(0), place = new Array(12).fill(0), slotPlace = new Array(12).fill(0);
    let winner = 0, changes = 0;
    for (let seed = 1; seed <= heats; seed++) {
      const world = createHeatWorld(seededRandom(seed*104729), allIds, id);
      let leader = null;
      for (let t = 3000; t <= 140000; t += 400) {
        const [top] = standings(world.racers, t);
        if (top.finished) break;
        if (leader !== null && top.id !== leader) changes++;
        leader = top.id;
      }
      standings(world.racers, 140000);
      const order = [...world.racers].sort((a, b) => a.body.finish - b.body.finish);
      assert.ok(order.every(r => r.body.finish != null), `heat ${seed} finishes`);
      winner += order[0].body.finish;
      wins[order[0].body.cell]++;
      order.forEach((r, i) => { place[r.body.cell] += i + 1; slotPlace[r.slot] += i + 1; });
    }
    const meanWinner = winner/heats/1000;
    assert.ok(meanWinner > 35 && meanWinner < 70, `mean winner ${meanWinner.toFixed(1)} s`);
    assert.ok(Math.max(...wins) <= 13, 'no cell dominates: ' + wins);
    for (const totals of [place, slotPlace]) for (const total of totals) assert.ok(total/heats > 4.6 && total/heats < 8.4, 'mean place: ' + totals.map(v => (v/heats).toFixed(2)));
    // More chaos (8 December 2026): scripts/marble-fairness.mjs holds every course to 4.5 over 600 heats.
    assert.ok(changes/heats >= 4, `lead changes per heat ${(changes/heats).toFixed(2)}`);
  });

  test(`${model.name}: the stuck marshal frees a wedged marble, and a marble off the track is put back`, () => {
    const pegs = model.layout.hazards.find(h => h.kind === 'bumpers' || h.kind === 'pegs');
    const world = createHeatWorld(seededRandom(5), [3, 7], id);
    const {body} = world.racers[0];
    const pocket = pegs.from*courseLength + .4;
    let t = 0;
    while (!body.recoveries && t < 8000) {
      Object.assign(body, {s:pocket, x:.21, vs:0, vx:0, vy:0, y:0});
      t += stepMs;
      advanceHeat(world.racers, t);
    }
    assert.equal(body.lastRecovery?.reason, 'stuck');
    assert.ok(body.s > pocket && Math.abs(body.x) <= roadProfile(body.s/courseLength).width/2 - body.radius, 'placed on the road further on');
    assert.ok(standings(world.racers, 140000).every(r => r.finished), 'the trapped marble still finishes');

    const fallen = createHeatWorld(seededRandom(8), [2, 4], id);
    const marble = fallen.racers[0].body, s = courseLength*.4, half = roadProfile(.4).width/2;
    Object.assign(marble, {s, furthest:s, x:half + .5, vx:1, vs:3, y:-.3, vy:-2, grounded:false});
    t = 0;
    while (!marble.recoveries && t < 3000) { t += 50; standings(fallen.racers, t); }
    assert.equal(marble.lastRecovery?.reason, 'fall');
    assert.ok(marble.s >= s && Math.abs(marble.x) <= roadProfile(marble.s/courseLength).width/2);
    assert.ok(standings(fallen.racers, 140000).every(r => r.finished));
  });
}

test('clock gates hold the front-runners on the race clock alone, and a held queue is never marshalled', () => {
  for (const id of courseIds) {
    const {dynamics, layout, profile} = courseModel(id);
    const locks = dynamics.clockGates.filter(g => g.kind === 'lock');
    assert.ok(locks.length >= 2, `${id} has locks`);
    for (const gate of locks) {
      const closedAt = (gate.period - (gate.offset ?? 0)) % gate.period;
      assert.equal(dynamics.gateBlock(gate, closedAt), 'all');
      assert.equal(dynamics.gateBlock(gate, closedAt + gate.closed + 1), null);
      assert.equal(dynamics.gateBlock(gate, closedAt + gate.period), 'all', 'the cycle repeats');
      assert.ok(gate.closed <= 3500, 'a lock never holds the field for more than 3.5 s');
      assert.ok(layout.hazards.some(h => h.id === gate.id));
    }
    // The renderers read the gates from the first row of the snapshot.
    const world = createHeatWorld(seededRandom(3), [0, 1, 2], id);
    const rows = standings(world.racers, 5000);
    const first = rows.find(r => r.slot === 0);
    assert.deepEqual(first.gates.map(g => g.id), dynamics.clockGates.map(g => g.id));
    assert.ok(rows.filter(r => r.slot !== 0).every(r => !('gates' in r)));
    // Twelve marbles reach the first lock: nobody waiting behind a closed gate is put back by the marshal.
    const heat = createHeatWorld(seededRandom(41), allIds, id);
    const gate = locks[0];
    let held = 0;
    for (let t = 0; t <= 140000; t += 100) {
      advanceHeat(heat.racers, t);
      for (const r of heat.racers) if (r.body.heldAt > t - 100) held++;
      if (heat.racers.every(r => r.body.finish != null)) break;
    }
    assert.ok(held > 0, `${id}: marbles wait at the gates`);
    assert.ok(heat.racers.every(r => r.body.finish != null));
    assert.ok(profile.courseLength > gate.s);
  }
});

test('spinners turn on the race clock alone, ride on the first row, and the marshal never drops a marble into one', () => {
  for (const id of courseIds) {
    const {dynamics, layout, profile} = courseModel(id);
    assert.ok(dynamics.spinners.length >= 2, `${id} has spinners`);
    const world = createHeatWorld(seededRandom(6), allIds, id);
    const rows = standings(world.racers, 7000);
    const first = rows.find(r => r.slot === 0);
    assert.deepEqual(first.spinners.map(s => s.id), dynamics.spinners.map(s => s.id));
    assert.ok(rows.filter(r => r.slot !== 0).every(r => !('spinners' in r)));
    for (const spinner of dynamics.spinners) {
      const angle = first.spinners.find(s => s.id === spinner.id).angle;
      assert.equal(angle, dynamics.spinnerAngle(spinner, world.tick * stepMs), 'the angle depends on the clock alone');
      // The bar's tips leave a marble's width at both curbs.
      const half = profile.roadProfile(spinner.at).width / 2;
      assert.ok(half - Math.abs(spinner.x) - spinner.arm - spinner.thick > 2 * .17, `${id} ${spinner.id} leaves room at the curbs`);
      assert.ok(layout.hazards.some(h => h.id === spinner.id));
    }
    // A marble stuck just before a spinner is put back clear of its sweep.
    const spinner = dynamics.spinners[0];
    const heat = createHeatWorld(seededRandom(9), [3, 7], id);
    const {body} = heat.racers[0];
    let t = 0;
    while (!body.recoveries && t < 8000) {
      Object.assign(body, {s:spinner.s - spinner.arm - .3, x:.3, vs:0, vx:0, vy:0, y:0});
      t += stepMs;
      advanceHeat(heat.racers, t);
    }
    assert.equal(body.lastRecovery?.reason, 'stuck');
    assert.ok(Math.abs(body.s - spinner.s) > spinner.arm + .17, `${id}: restored clear of the spinner`);
    assert.ok(standings(heat.racers, 150000).every(r => r.finished));
  }
});

test('one-sided shutters guard a single lane: a timed shortcut', () => {
  const shortcuts = courseIds.flatMap(id => courseModel(id).dynamics.clockGates.filter(g => g.side).map(g => [id, g]));
  assert.ok(shortcuts.length >= 2, 'at least two timed shortcuts');
  for (const [id, gate] of shortcuts) {
    const {dynamics, layout} = courseModel(id);
    const blocks = new Set();
    for (let t = 0; t < gate.period; t += 50) blocks.add(dynamics.gateBlock(gate, t));
    assert.deepEqual([...blocks].sort(), [gate.side, null].sort(), `${id} ${gate.id} closes only its own lane`);
    assert.ok(layout.splits.some(split => split.from <= gate.from && split.to >= gate.to), `${id} ${gate.id} sits in a split`);
  }
});

test('every new course fits one TV view and drops all the way down', () => {
  for (const id of courseIds) {
    const {profile} = courseModel(id);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i <= 600; i++) {
      const f = profile.roadPlan(i/600);
      x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z);
    }
    assert.ok(x1 - x0 < 46 && z1 - z0 < 25, `${id} footprint ${(x1 - x0).toFixed(1)} × ${(z1 - z0).toFixed(1)} m`);
    assert.ok(profile.courseLength > 100 && profile.courseLength < 170, `${id} length ${profile.courseLength.toFixed(0)} m`);
    assert.ok(profile.roadProfile(0).elevation > profile.roadProfile(1).elevation + 4, `${id} runs downhill`);
  }
});
