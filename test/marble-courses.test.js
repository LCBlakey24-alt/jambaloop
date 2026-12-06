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
