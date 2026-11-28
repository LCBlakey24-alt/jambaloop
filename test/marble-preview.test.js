import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHeat, finishTime, inGate, planOpponents, progressAt, standings, useBoost} from '../public/marble-preview/heat.js';

test('every racer starts level and crosses exactly once, including after an off-gate or late boost', () => {
  for (const when of [null, 0, 3750, 18999]) {
    const racers = createHeat(() => 0.5);
    for (const racer of racers) {
      if (when !== null) assert.ok(useBoost(racer, when));
      assert.equal(progressAt(racer, 0), 0);
      const finish = finishTime(racer);
      assert.ok(progressAt(racer, finish - 1) < 1);
      assert.equal(progressAt(racer, finish + 0.001), 1);
    }
  }
});

test('a gate-centred boost is stronger and can overtake, each racer gets only one charge', () => {
  const racers = createHeat(() => 0.5);
  const [player, opponent] = racers;
  const centre = player.splits[4] * 0.2;
  assert.equal(inGate(progressAt(player, centre)), true);
  assert.equal(inGate(0.36), false);
  assert.ok(useBoost(opponent, 0));
  assert.ok(useBoost(player, centre));
  assert.equal(useBoost(player, centre + 5), false);
  assert.ok(player.boost.gain > opponent.boost.gain);
  assert.equal(standings(racers, 1500)[0].id, opponent.id);
  assert.equal(standings(racers, 30000)[0].id, player.id);
  assert.equal(useBoost(racers[2], racers[2].splits[4]), false);
});

test('opponent inputs and ordering are stable across skipped frames and replays receive fresh charges', () => {
  const racers = createHeat(() => 0.45);
  planOpponents(racers, () => 0.5);
  assert.equal(racers[0].boost, null);
  for (const racer of racers.slice(1)) {
    assert.ok(racer.boost.at > 0);
    assert.equal(progressAt(racer, 500), progressAt(racers[0], 500));
  }
  const before = standings(racers, 30000);
  for (let time = 0; time < 30000; time += 17) standings(racers, time);
  assert.deepEqual(standings(racers, 30000), before);
  assert.ok(before.slice(0, 3).every(row => row.finish === before[0].finish));
  assert.ok(createHeat().every(racer => racer.boost === null));
});
