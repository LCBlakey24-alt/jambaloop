import assert from 'node:assert/strict';
import {test} from 'node:test';
import {courseIds, createHeatWorld, marbles, seededRandom, standings} from '../public/marble-preview/heat.js';

test('Lagoon, Apricot and Onyx retain their original identities', () => {
  assert.deepEqual([0,1,8].map(id => marbles.find(m => m.id === id)), [
    {id:0,name:'Lagoon',color:'#54ecd2',pattern:'wave',mark:'≈'},
    {id:1,name:'Apricot',color:'#ffad66',pattern:'stripe',mark:'//'},
    {id:8,name:'Onyx',color:'#97a8bb',pattern:'diamond',mark:'◆'},
  ]);
});

test('swapping artwork in full heats cannot change cells, finishes or cutoff placings', () => {
  const ids = marbles.map(m => m.id);
  for (const course of courseIds) {
    const race = () => createHeatWorld(seededRandom(9821),ids,course);
    const baseline = race(), changed = race();
    for (const [i,racer] of changed.racers.entries()) {
      const {color,pattern,mark} = marbles[(i+1)%ids.length];
      Object.assign(racer,{color,pattern,mark});
    }
    const order = world => standings(world.racers,130000)
      .map(({id,finish,stationMeters}) => [id,finish,stationMeters]);
    assert.deepEqual(order(changed),order(baseline),course);
    assert.deepEqual(changed.bodies,baseline.bodies,course);
  }
});
