import assert from 'node:assert/strict';
import test from 'node:test';
import { nobody, predictionResult, predictionStore } from '../public/bloodmoon-prediction.js';

const state = () => ({ code:'SPOT', game:2, phase:'blood-night', player:{ id:'fallen' }, party:{
  night:3, you:{ alive:false }, seats:[{ id:'left',alive:true },{ id:'fallen',alive:false }],
} });
const tab = () => {
  const rows = new Map();
  return { getItem:key => rows.get(key), setItem:(key,val) => rows.set(key,val), removeItem:key => rows.delete(key), rows };
};

test('a private prediction is immutable, scoped to one seat/game/night, and refreshable', () => {
  const storage = tab(), store = predictionStore(() => storage), s = state();
  assert.equal(store.choose(s,'left',2,3),true);
  assert.equal(store.choose(s,nobody,2,3),false);
  assert.equal(predictionStore(() => storage).get(s),'left');
  assert.equal(predictionStore(() => tab()).get(s),undefined);
  for (const changed of [{ ...s, game:3 }, { ...s, player:{ id:'new' } }, { ...s, code:'NEXT' }, { ...s, party:{ ...s.party, night:4 } }, { ...s, phase:'finished' }]) {
    assert.equal(store.get(changed),undefined);
    assert.equal(storage.rows.size,0);
    assert.equal(store.choose(s,nobody,2,3),true);
    assert.equal(storage.rows.size,1);
  }
});

test('only an already fallen owner can guess from the current public names without browser storage', () => {
  const store = predictionStore(() => { throw new Error('unavailable'); }), s = state();
  assert.equal(store.choose(s,'fallen',2,3),false);
  assert.equal(store.choose(s,'left',2,2),false);
  assert.equal(store.choose(s,'left',1,3),false);
  assert.equal(store.choose({...s,phase:'blood-dawn'},'left',2,3),false);
  for (const you of [undefined,{alive:true}]) assert.equal(store.choose({...s,party:{...s.party,you}},'left',2,3),false);
  assert.equal(store.choose(s,nobody,2,3),true);
  assert.equal(store.get(s),nobody);
});

test('dawn resolves only a saved guess against a published victim or an explicit safe night', () => {
  assert.equal(predictionResult(undefined,{victim:null}),undefined);
  assert.equal(predictionResult(nobody,{}),undefined);
  assert.equal(predictionResult(nobody,{victim:{}}),undefined);
  assert.equal(predictionResult(nobody,{victim:null}),true);
  assert.equal(predictionResult('left',{victim:null}),false);
  assert.equal(predictionResult('left',{victim:{id:'left'}}),true);
  assert.equal(predictionResult(nobody,{victim:{id:'left'}}),false);
});
