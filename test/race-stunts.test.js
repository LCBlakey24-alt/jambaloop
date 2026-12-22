import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceQuizRace, createQuizRace, useRacePower, raceSpeed, publicRaceState, raceReplay } from '../quiz-race.js';
import { replayRacers } from '../public/race-replay.js';
import { raceStuntPose } from '../public/race-stunts.js';

function grid(reverse) {
  const pool = Array.from({length:30}, (_,i)=>({ type:'choice', prompt:'Question '+i, options:['A','B','C','D'], correct:0, category:'general' }));
  const racers = [['a',{id:'A',name:'Ada'}], ['b',{id:'B',name:'Bo'}], ['c',{id:'C',name:'Cy'}]];
  if (reverse) racers.reverse();
  const race = createQuizRace(racers,pool,{length:'short'},0);
  advanceQuizRace(race,4100);
  // Make Bo the only nearby racer in both arrangements.
  race.racers.get('c').distance += 10;
  return race;
}

test('TV shove follows the neighbour on either side and spins the actual victim twice',()=>{
  for (const reverse of [false,true]) {
    const race = grid(reverse);
    const time = race.time;
    assert.equal(useRacePower(race,'a','ram').target,'B');
    const result = publicRaceState(race,undefined,true);
    const ada = result.racers.find(r=>r.id==='A'), bo = result.racers.find(r=>r.id==='B');
    const side = reverse ? -1 : 1;
    assert.equal(Math.sign(raceStuntPose(ada.stunts,time+180).lateral),side);
    assert.equal(Math.sign(raceStuntPose(bo.stunts,time+180).lateral),side);
    assert.equal(raceStuntPose(ada.stunts,time+180).spin,0);
    assert.ok(Math.abs(raceStuntPose(bo.stunts,time+600).spin+side*2*Math.PI)<1e-9);
    assert.ok(Math.abs(raceStuntPose(bo.stunts,time+1199).spin+side*4*Math.PI)<.025);
    assert.equal(raceStuntPose(bo.stunts,time+1200).spin,0);
    assert.ok(raceSpeed(race.racers.get('b'),time)<.6);
    assert.equal(raceSpeed(race.racers.get('b'),time+1500),1);
    assert.deepEqual(raceStuntPose(bo.stunts,time+600,true),{hit:true,shoving:false,lateral:0,lunge:0,spin:0});
  }
});

test('a shield prevents the spin and a miss does not move another kart',()=>{
  const race=grid(false);
  useRacePower(race,'b','shield');
  assert.equal(useRacePower(race,'a','ram').blocked,true);
  const snapshot=()=>publicRaceState(race,undefined,true).racers;
  assert.ok(snapshot().find(r=>r.id==='A').stunts);
  assert.equal(snapshot().find(r=>r.id==='B').stunts,undefined);
  assert.equal(raceSpeed(race.racers.get('b'),race.time),1);
  assert.equal(useRacePower(race,'c','ram').missed,true);
  assert.equal(snapshot().find(r=>r.id==='C').stunts,undefined);
});

test('replay keeps the exact impact onset between samples and accepts older recordings',()=>{
  const race=grid(false);
  const time=race.time;
  useRacePower(race,'a','ram');
  advanceQuizRace(race,race.lastWall+1500);
  race.finished=true;
  const replay=raceReplay(race);
  const victimAt=(r,at)=>replayRacers(r,at).find(racer=>racer.id==='B');
  assert.equal(victimAt(replay,time-1).stunts,undefined);
  assert.deepEqual(victimAt(replay,time+1).stunts,[0,0,time,1]);
  assert.ok(Math.abs(raceStuntPose(victimAt(replay,time+600).stunts,time+600).spin+2*Math.PI)<1e-9);
  const legacy={...replay,frames:replay.frames.map(frame=>frame.map(racer=>racer.slice(0,4)))};
  assert.equal(victimAt(legacy,time+600).stunts,undefined);
});
