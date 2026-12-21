// The line a driver takes is visible to the room but confers no advantage.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advanceQuizRace, createQuizRace, publicRaceState, raceReplay, setRacePaused, steerRace, submitRaceAnswer} from '../quiz-race.js';
import {kartPlacement, ROAD_HALF} from '../public/race-course.js';
import {createSteeringQueue, quizRaceView} from '../public/quiz-race-view.js';
import {replayRacers} from '../public/race-replay.js';

function heat(style = 'quiz', count = 2) {
  const players = new Map(Array.from({length:count}, (_, i) => [i + 'key', {id:i + 'kart', name:'Driver ' + i}]));
  const race = createQuizRace([...players], [{type:'choice', prompt:'Private question', options:['A','B','C','D'], correct:0}],
    {length:'short', scale:.2, style});
  advanceQuizRace(race, 3100);
  return {game:2, mode:'quizrace', phase:'race', players, race};
}
const command = steer => ({game:2, raceRound:0, steer});
const phone = room => ({...room, player:room.players.get('0key'), race:publicRaceState(room.race,'0key',false)});
const tv = room => publicRaceState(room.race, 'host', true);

test('steering is seat-bound, pause-safe and scoped to the game and league race', () => {
  const room = heat(), racer = room.race.racers.get('0key');
  const send = steer => steerRace(room,'0key',command(steer));
  for (const key of ['host','spectator','absent']) assert.equal(steerRace(room,key,command(-1)),403);
  for (const steer of [2, -2, .5, NaN, undefined, null, '1', true, {}]) assert.equal(send(steer),400);
  for (const body of [undefined, {}, {game:1, raceRound:0, steer:1}, {game:2, steer:1}]) assert.equal(steerRace(room,'0key',body),409);
  assert.equal(racer.steer, undefined);
  room.phase='race-countdown';
  assert.equal(send(-1),409);
  room.phase='race';
  assert.equal(send(-1),204);
  assert.equal(send(-1),204);
  assert.equal(racer.steer, -1);
  assert.equal(room.race.racers.get('1key').steer, undefined);
  assert.equal(tv(room).racers[0].steer,-1);
  assert.doesNotMatch(JSON.stringify(tv(room)), /Private question|0key|1key|correct|option/i);
  advanceQuizRace(room.race,3350);
  assert.equal(racer.wheel,-.5);
  setRacePaused(room.race,true,3350);
  assert.equal(send(1),409);
  advanceQuizRace(room.race,5350);
  assert.equal(racer.wheel,-.5);
  setRacePaused(room.race,false,5350);
  room.league={round:1};
  assert.equal(send(0),409);
  assert.equal(steerRace(room,'0key',{...command(0),raceRound:1}),204);
  advanceQuizRace(room.race,5600);
  assert.equal(racer.wheel,0);
  racer.finishedAt=5700;
  assert.equal(steerRace(room,'0key',{...command(1),raceRound:1}),409);
});

for (const style of ['quiz','symbols']) test(style + ' progress, streaks and finish times stay identical while one driver steers', () => {
  const room = heat(style), {race} = room;
  const [first,second] = [...race.racers.values()];
  assert.equal(steerRace(room,'0key',command(1)),204);
  for (let at=3200; !race.finished && at<40_000; at+=100) {
    advanceQuizRace(race,at);
    for (const [key, racer] of race.racers) {
      if (racer.question) submitRaceAnswer(race,key,{questionId:racer.question.id,option:racer.question.item.correct});
    }
    assert.equal(first.speed,second.speed);
    assert.equal(first.distance,second.distance);
    assert.equal(first.streak,second.streak);
  }
  assert.ok(race.finished && first.correct>0);
  assert.equal(first.finishedAt,second.finishedAt);
  const replay=raceReplay(race);
  assert.equal(replayRacers(replay,3000)[0].wheel,0);
  assert.equal(replayRacers(replay,4000)[0].wheel,1);
  assert.equal(replayRacers(replay,4000)[1].wheel,0);
  assert.doesNotMatch(JSON.stringify(replay), /Private question|0key|1key|correct|option/i);
});

test('at every field size an open road allows more steering and facing drivers share the gap', () => {
  for(let n=2;n<=12;n++){
    const field=tv(heat('symbols',n)).racers;
    const place = (r, wheel, pack=field) => kartPlacement({...r,wheel},n,70,70,0,pack);
    for (const racer of field) {
      const centre=place(racer,0);
      const left=place(racer,-1), right=place(racer,1);
      assert.equal(right.u,centre.u);
      assert.equal(left.u,centre.u);
      assert.ok(left.lane<centre.lane && right.lane>centre.lane);
      assert.ok(left.lane>=-ROAD_HALF+.35*left.scale && right.lane<=ROAD_HALF-.35*left.scale);
    }
    const first=place(field[0],1), second=place(field[1],-1);
    assert.ok(second.lane-first.lane >= first.scale*.619);
    assert.ok(place(field[0],1,[]).lane > first.lane);
  }
});

test('only a live driver gets controls, and the retained driver view follows the server', () => {
  const room=heat();
  const render = (s,host=false) => quizRaceView(s,{host,icons:()=>'',canControl:false});
  let s=phone(room);
  assert.match(render(s),/data-motion="tilt"/);
  assert.equal((render(s).match(/data-action="race-steer"/g)||[]).length,2);
  for (const state of [{...s,pausedAt:1},{...s,phase:'race-countdown'},{...s,race:tv(room)}]) assert.doesNotMatch(render(state),/data-motion="tilt"|data-steer=/);
  assert.doesNotMatch(render(s,true),/data-steer=/);
  steerRace(room,'0key',command(-1));
  assert.match(render(phone(room)), /data-steer="-1"[^>]*aria-pressed="true"/);
});

test('one request at a time, four per second at most, coalesced steering drops stale follow-up after a rematch', async () => {
  const state=phone(heat()), session={code:'C',key:'test'};
  let time=0, release;
  const sent=[];
  const queue=createSteeringQueue(()=>time,async ms=>{time+=ms;});
  const live={state,session};
  const options={state,session,current:()=>live,api:async(path, body)=>{
    sent.push([path,body,time]);
    if(sent.length===1||sent.length===3) await new Promise(ok=>{release=ok;});
  }};
  const first=queue(1,options);
  for(const steer of [0,1,0,1,-1]) await queue(steer,options);
  assert.equal(sent.length,1);
  release(); await first;
  assert.deepEqual(sent,[['/C/race-steer',command(1),0],['/C/race-steer',command(-1),250]]);
  state.race.racers[0].steer=-1;
  const next=queue(-1,{...options,toggle:true});
  await Promise.resolve(); // Complete the 250ms pacing wait before queuing a fourth command.
  await queue(1,options);
  assert.deepEqual(sent[2],['/C/race-steer',command(0),500]);
  live.state={...state,game:3};
  release(); await next;
  assert.equal(sent.length,3);
});
