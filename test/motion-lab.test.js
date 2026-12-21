import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, duration, games, makeHeat, sensorType, standings, strike, target } from '../public/motion-lab/engine.js';

test('all six trials give each player the same course, without back-to-back target repeats', () => {
  assert.equal(Object.keys(games).length,6);
  assert.throws(()=>makeHeat('missing',0));
  for (const id of Object.keys(games)) {
    const a=makeHeat(id,94), b=makeHeat(id,94);
    assert.deepEqual(a,b);
    assert.notDeepEqual(makeHeat(id,95).sequence,b.sequence);
    assert.ok(a.sequence.every((x,i)=>x!==a.sequence[i-1] && [-1,0,1].includes(x)));
    advance(a,45);
    assert.equal(a.time,duration);
    assert.ok(Number.isFinite(a.score) && a.score>=0);
    assert.ok(Number.isFinite(target(a).next));
    assert.equal(b.time,0);
    const ended={...a};
    strike(a);
    advance(a,1);
    assert.deepEqual(a,ended);
  }
});

test('a beat only counts one action even if a sensor, repeat and tap all fire', () => {
  for (const id of ['shake','sound']) {
    const s=makeHeat(id,45);
    const period=id==='shake'?1.45:1.2;
    strike(s); // Early. The entire beat is consumed.
    advance(s,period*.7);
    strike(s);
    assert.equal(s.score,0);
    advance(s,period);
    strike(s);strike(s);
    assert.equal(s.score,1);
    advance(s,period);
    strike(s);
    assert.equal(s.score,2);
  }
  assert.equal(sensorType('sound'),'mic');
  assert.equal(sensorType('shake'),'shake');
});

test('incoming Dodgeball and throw targets are distinct and score separately', () => {
  const s=makeHeat('dodge',66);
  s.lane=target(s).next;
  advance(s,.65);
  strike(s);strike(s);
  assert.equal(s.score,1);
  advance(s,.5);
  assert.equal(s.score,2);
  advance(s,.5);
  strike(s);
  advance(s,.65);
  assert.equal(s.score,2);
});

test('slow frames score only gates crossed, and marble steering has inertia', () => {
  for(const id of ['turbo','slalom']){
    const s=makeHeat(id,40);
    assert.equal(sensorType(id),'tilt');
    s.lane=target(s).lane;
    advance(s,.1);
    if(id==='slalom')assert.ok(Math.abs(s.x)<.3);
    else assert.ok(Math.abs(s.x)>.65);
    advance(s,2.2);
    assert.equal(s.score,1);
    assert.equal(target(s).index,2);
    strike(s);
    assert.equal(s.score,1);
  }
});

test('Steady Hands rewards time inside the centre. Scores use tied competition ranks', () => {
  const s=makeHeat('steady',5);
  advance(s,.1);
  assert.ok(Math.abs(s.score-1)<1e-5);
  s.x=1;advance(s,.1);
  assert.ok(Math.abs(s.score-1)<1e-5);
  assert.deepEqual(standings([0,5,5,2]).map(x=>[x.rank,x.player]),[[1,2],[1,3],[3,4],[4,1]]);
});

test('Dodgeball offers exactly 13 full targets, with no split-second bonus throw', () => {
  const s=makeHeat('dodge',123);
  advance(s,14.96);
  assert.equal(target(s).index,13);
  s.x=target(s).next;
  const before=s.score;
  strike(s);
  assert.equal(s.score,before);
  assert.equal(s.used,false);
});
