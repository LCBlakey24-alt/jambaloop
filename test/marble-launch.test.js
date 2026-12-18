import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {advanceHeat, courseIds, courseModel, createHeatWorld, marbles, seededRandom} from '../public/marble-preview/heat.js';

test('original two-to-twelve launch positions and velocities remain byte-for-byte reproducible', () => {
  // Taken from main at 1298502. The existing course tests also check the full
  // trajectories of four- and twelve-marble Switchback races.
  const digest = createHash('sha256');
  for (const id of ['switchback', 'whirlpool', 'cascade']) {
    const {dynamics} = courseModel(id);
    const random = seededRandom(289);
    for (let n = 2; n <= 12; n++) for (let slot = 0; slot < n; slot++) {
      const {s, x, y, vs, vx, vy, radius, grounded} = dynamics.makeBody(slot, n, random);
      digest.update(JSON.stringify([id, slot, n, s, x, y, vs, vx, vy, radius, grounded]));
    }
  }
  assert.equal(digest.digest('hex'), '836438566d2e89fcd5f32098ca194c111cc474cefec399337c500745112bad9e');
});

test('both hopper lips clear the walls and all other spheres at every larger field size', () => {
  for (const id of courseIds) for (let n = 13; n <= 24; n++) {
    const {dynamics, profile} = courseModel(id);
    const field = Array.from({length:n}, (_, slot) => dynamics.makeBody(slot, n, () => .5));
    assert.equal(field.filter(b => b.grounded).length, Math.ceil(n / 2));
    assert.equal(field.filter(b => !b.grounded && b.y > 2 * b.radius).length, Math.floor(n / 2));
    for (const [i, a] of field.entries()) {
      const width = profile.roadProfile(a.s / profile.courseLength).width;
      assert.ok(a.s >= 0 && Math.abs(a.x) + a.radius < width / 2);
      for (const b of field.slice(0, i)) {
        // Require separation even in the flat view, without using the height difference.
        assert.ok(Math.hypot(a.s - b.s, a.x - b.x) > a.radius + b.radius, id + ' ' + n);
      }
    }
  }
});

test('only the 20-racer Switchback field uses the gentler upper launch', () => {
  for (const id of courseIds) for (let n = 13; n <= 24; n++) {
    const {dynamics} = courseModel(id);
    const firstUpper = Math.ceil(n / 2);
    const extra = id === 'switchback' && n === 20 ? .70 : .84;
    // Matched draws isolate the launch impulse from the seeded speed spread.
    for (const draw of [0, .25, .99]) {
      const lower = dynamics.makeBody(0, n, () => draw);
      const upper = dynamics.makeBody(firstUpper, n, () => draw);
      assert.ok(Math.abs(upper.vs - lower.vs - extra) < 1e-10, id + ' ' + n);
      assert.equal(upper.vx, lower.vx);
    }
  }
});

test('both rows can pass one another on the shared run-in before the first peg board', () => {
  // This is an early-contact regression, separate from the full-heat audit.
  for (const id of courseIds) for (const n of [13, 18, 20, 24]) {
    const ids = marbles.slice(0, n).map(m => m.id);
    let ahead = 0, pairs = 0;
    for (const seed of [8, 11, 124, 333, 499]) {
      const world = createHeatWorld(seededRandom(seed), ids, id);
      const front = world.bodies.filter(body => body.grounded);
      const back = world.bodies.filter(body => !body.grounded);
      advanceHeat(world.racers, 1100);
      for (const a of front) for (const b of back) {
        if (b.s > a.s) ahead++;
        pairs++;
      }
    }
    assert.ok(ahead > .25 * pairs && ahead < .75 * pairs, id + ' ' + n + ': ' + ahead + '/' + pairs);
  }
});
