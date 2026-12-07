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

test('Switchback Circuit keeps exactly the results it had before courses became data', () => {
  // Captured from main (64c3e88) before the refactor: seeds k × 7919, twelve
  // marbles except every third heat, which races four.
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
  assert.deepEqual(sample[1], [[0,47975.5119597922],[1,56775.98173342998],[2,53320.24731046859],[3,59535.00810472611],[4,71767.2030507702],
    [5,44564.06720424168],[6,64876.089166468424],[7,54780.730670758894],[8,57200.88957602348],[9,54535.105680222936],[10,50668.51132407202],[11,53542.47271321072]]);
  assert.deepEqual(sample[3], [[5,69340.49463162285],[0,49720.507560408805],[9,61930.534506412514],[2,66829.17006398701]]);
  assert.equal(digest.digest('hex'), '087f0ec0ad3e84ff4d4360868d4c466200fc8ba24cff3e4c79e189dab538666c');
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

const newCourses = courseIds.filter(id => id !== 'switchback');

for (const id of newCourses) {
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
    assert.ok(changes/heats >= 2.5, `lead changes per heat ${(changes/heats).toFixed(2)}`);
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
  for (const id of newCourses) {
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
  // Switchback has no clock gates and no gate field in its snapshot.
  const [row] = standings(createHeatWorld(seededRandom(3), [0, 1], 'switchback').racers, 5000);
  assert.equal('gates' in row, false);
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
