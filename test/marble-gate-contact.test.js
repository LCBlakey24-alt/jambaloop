import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {advanceHeat, courseModel, createHeatWorld, marbles, seededRandom, standings, stepMs} from '../public/marble-preview/heat.js';
import {stuckCapMs} from '../public/marble-preview/dynamics.js';

const field = n => marbles.slice(0,n).map(m => m.id);

test('Switchback retains the corrected trajectories on small, full single-deck and two-deck grids', () => {
  // Same per-second sampling as the legacy fingerprints in marble-courses.test.js.
  for (const [seed,n,expected] of [
    [3,4,'fd04dd31d5ddefff60cffa4846c3561a9dec055b2a55a3a7812f68d3f5e2e8d5'],
    [1,12,'528655d1504a69082d997eb4569e1951dd17243e82955b371959f5e171bff5da'],
    [5,24,'dc29c98705038d696df351f7e3caadad714e64d4563041be924e3ba6e51cb1bd'],
  ]) {
    const world = createHeatWorld(seededRandom(seed*7919),field(n),'switchback',{cutoffAfterMs:null});
    const digest = createHash('sha256');
    for (let t = 0; t <= 130000; t += 1000) {
      const rows = standings(world.racers,t);
      digest.update(JSON.stringify(rows.map(r => [r.id, r.stationMeters, r.lateralMeters, r.height, r.finish])));
    }
    assert.equal(digest.digest('hex'),expected,n+' marbles');
  }
});

test('a marble reversing after a pack collision gets to roll back downhill without a marshal teleport', () => {
  // At tick 1346 the marshal used to skip this marble past Sluice Spinner,
  // from 31.86 to 34.11 m, just as it changed direction under gravity.
  const world = createHeatWorld(seededRandom(2*104729),field(12),'cascade');
  const ball = world.bodies[6];
  advanceHeat(world.racers,1345*stepMs);
  const peak = ball.furthest;
  assert.ok(peak - ball.s > .4 && Math.abs(ball.vs) < .1);
  advanceHeat(world.racers,1450*stepMs);
  assert.ok(ball.s > peak && ball.vs > 0);
  assert.equal(ball.recoveries,0);
});

test('a rolled-back marble that really is wedged still gets rescued at the hard limit', () => {
  const {dynamics} = courseModel('cascade');
  const ball = dynamics.makeBody(0,2,() => .5);
  Object.assign(ball,{s:2, furthest:2.5, x:0, vs:0, vx:0, vy:0});
  dynamics.stepWorld([ball],stuckCapMs-stepMs,stepMs);
  assert.equal(ball.recoveries,0);
  dynamics.stepWorld([ball],stuckCapMs,stepMs);
  assert.equal(ball.lastRecovery?.reason,'stuck');
});

// A stopped leader and a chaser 1 cm clear, coming downhill at 5 m/s.
// The rest of the grid is still at the launch. Both shutters and the lock
// are closed during this 200 ms impact on Cascade Forks.
function impact(id, x, n, swap = false) {
  const {dynamics} = courseModel('cascade');
  const gate = dynamics.clockGates.find(g => g.id === id);
  const {bodies, racers} = createHeatWorld(seededRandom(74), field(n), 'cascade');
  const face = gate.s - bodies[0].radius - .04;
  for (let i = 0; i < 2; i++) {
    const s = face - .35*i;
    Object.assign(bodies[swap ? 1-i : i], {s, x, vs:5*i, vx:0, vy:0, y:0, grounded:true, furthest:s, nextFeature:gate.index});
  }
  advanceHeat(racers, 200);
  const [front, chaser] = swap ? [bodies[1],bodies[0]] : bodies;
  assert.ok(front.marbleContacts > 0);
  const clearance = bodies[0].clearedThrough;
  return {front, chaser, face, clearance, block:dynamics.gateBlock(gate,200,clearance)};
}

test('a rear impact cannot force a stopped leader through a closed panel and unlock the route for the pack', () => {
  for (const n of [2,12,13,24]) for (const [id, x, side] of [['sluice',0,'all'], ['shutters',-.6,-1], ['shortcut-gate',.6,1]]) {
    const {front, chaser, face, block, clearance} = impact(id,x,n,n === 2 || n === 24);
    assert.ok(front.s <= face + 1e-6, id + ' held the leader');
    if (n > 12) assert.ok(clearance <= face + 1e-6, id + ' did not register a crossing');
    assert.equal(block, side);
    assert.ok(chaser.s < front.s - .30, id + ' left space for the chaser');
    assert.equal(front.recoveries + chaser.recoveries, 0);
  }
});

test('the same shove through an open lane still clears the shutter for the pack', () => {
  for (const [id,x] of [['shutters',.6],['shortcut-gate',-.6]]) {
    const {front,face,block} = impact(id,x,24);
    assert.ok(front.s > face + .42);
    assert.equal(block,null);
  }
});

test('a lock reports a hit after the wait, while passing an open lock reports a clean run', () => {
  const gate = courseModel('cascade').dynamics.clockGates.find(g => g.id === 'sluice');
  for (const [start, end, outcome] of [[0,3500,'hit'],[2200,2400,'cleared']]) {
    const {bodies, racers} = createHeatWorld(seededRandom(74), field(2), 'cascade');
    advanceHeat(racers,start);
    const s = gate.s - .22;
    Object.assign(bodies[0], {s, x:0, vs:5, vx:0, vy:0, y:0, grounded:true, furthest:s, nextFeature:gate.index});
    advanceHeat(racers,end);
    assert.equal(bodies[0].lastHazard?.id,gate.id);
    assert.equal(bodies[0].lastHazard.outcome,outcome);
  }
});
