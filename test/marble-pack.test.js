// The flight deck is shared by 13–24 racers. A gate stays down after
// the first full crossing so the back row is not repeatedly left waiting.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {attachHeatWorld, courseModel, createHeatWorld, marbles, seededRandom, standings, stepMs} from '../public/marble-preview/heat.js';
import {broadcastPack, fitBroadcast, packSize} from '../public/marble-preview/camera-fit.js';

const field = n => createHeatWorld(seededRandom(312), marbles.slice(0,n).map(m=>m.id), 'cascade');
const block = (world,id,t) => standings(world.racers,t).find(row=>row.gates).gates.find(g=>g.id===id).block;

test('a two-deck gate cycles until the first marble clears its far side, then stays open only in this heat', () => {
  const {dynamics} = courseModel('cascade');
  const gate = dynamics.clockGates[0];
  assert.equal(dynamics.gateBlock(gate,0),'all');
  assert.equal(dynamics.gateBlock(gate,0,gate.s+.2),'all','the trailing edge is still in the gate');
  assert.equal(dynamics.gateBlock(gate,0,gate.s+.22),null);
  const world = field(13), other = field(24);
  assert.equal(block(world,gate.id,0),'all');
  // Neither the colour nor the registration slot of the leader matters.
  const leader = world.bodies.at(-1);
  Object.assign(leader,{s:gate.s+.25, x:0, y:0, vs:1, vx:0, vy:0});
  assert.equal(block(world,gate.id,stepMs),null);
  assert.equal(block(other,gate.id,stepMs),'all','the model is shared, the latch is not');
  assert.equal(block(world,dynamics.clockGates[1].id,stepMs),dynamics.gateBlock(dynamics.clockGates[1],stepMs));
  leader.s = 20;
  assert.equal(block(world,gate.id,stepMs*2),null,'rolling back does not close the gate');
  const restored = structuredClone(world);
  attachHeatWorld(restored);
  assert.deepEqual(standings(restored.racers,500),standings(world.racers,500));
});

test('an opened gate lets a chaser through, while small fields and legacy handovers keep their original clock', () => {
  const gate=courseModel('cascade').dynamics.clockGates[0];
  for (const n of [12,13,24]) {
    const world=field(n);
    const chaser=world.bodies[2];
    Object.assign(chaser,{s:gate.s-.22, x:0, y:0, vs:2, vx:0, vy:0});
    if (n===24) delete world.bodies[0].clearedThrough; // sealed before the latch was introduced
    if (n===13) world.bodies[0].clearedThrough=gate.s+1;
    assert.equal(block(world,gate.id,200),n===13?null:'all');
    assert.equal(chaser.s>gate.s,n===13,'a closed panel still stops the marble');
  }
});

test('the chase pack stays in shot when the most recent finisher is too far ahead', () => {
  const lead={x:0,y:0,pad:.75}, road={x:3,y:0,pad:.5}, rival={x:-2,y:0,pad:.75};
  const distant={x:28,y:1,pad:.75,crossed:true}, photo={...distant,x:4};
  assert.deepEqual(broadcastPack([lead,road,distant,rival],16/9,5.5),[lead,road,rival]);
  assert.deepEqual(broadcastPack([lead,road,photo,rival],16/9,5.5),[lead,road,photo,rival]);
  assert.deepEqual(broadcastPack([photo,distant],16/9,5.5),[photo]);
  assert.deepEqual(broadcastPack([],16/9,5.5),[]);
});

test('the single-pass camera fit agrees with fitting each prefix on phones and TVs', () => {
  const random=seededRandom(3851);
  for(const aspect of [390/844,1,16/9]) for(let i=0;i<50;i++){
    const points=Array.from({length:24},(_,j)=>({x:j*random(),y:j*random(),pad:.1+random()}));
    let count=1;
    while(count<points.length&&fitBroadcast(points.slice(0,count+1),aspect,null,1,0).halfY<=5.5) count++;
    assert.equal(packSize(points,aspect,5.5),count);
  }
});
