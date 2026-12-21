import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RACE_MAX, createQuizRace, advanceQuizRace, submitRaceAnswer, raceMovement, raceSpeed, boostEffect, setRacePaused, publicRaceState, racePlacings } from '../quiz-race.js';
import { capacityError, maximumPlayers, minimumPlayers, modes } from '../public/game-config.js';
import { kartPlacement } from '../public/race-course.js';
import { quizRaceView } from '../public/quiz-race-view.js';

const sample = [
  { type:'choice', category:'general', prompt:'Which planet is red?', options:['Venus','Mars','Saturn','Jupiter'], correct:1 },
  { type:'choice', category:'general', prompt:'How many?', options:['One','Two','Three','Four'], correct:3 },
];
const players = [ ['key-a', {id:'a',name:'Alex'}], ['key-b',{id:'b',name:'Blake'}] ];
const make = (now=0, options={}) => createQuizRace(players,sample,options,now);
const start = () => {const race=make();advanceQuizRace(race,3100);return race;};

test('race finish shows a simple personal phone result but full standings on TV', () => {
  const state = {
    phase:'finished',playStyle:'individual',player:{id:'a',team:0},playerCount:2,isCaptain:false,
    race:{track:'neon',length:70,racers:[
      {id:'b',name:'Blake',color:'#1dd9be',position:1,distance:70,finishedAt:55_000},
      {id:'a',name:'Alex',color:'#ffbd43',position:2,distance:70,finishedAt:58_000},
    ],own:{position:2,distance:70}},
    teams:[],teamWinners:[],
  };
  const controls = {canControl:false,icons:()=>'',sending:false,replayButtons:()=>''};
  const phone = quizRaceView(state,{...controls,host:false});
  assert.match(phone,/Your Quiz Race result/);
  assert.match(phone,/YOUR POSITION/);
  assert.match(phone,/#2/);
  assert.match(phone,/View full results without a TV/);
  assert.doesNotMatch(phone,/class="race-track-wrap"/);
  assert.doesNotMatch(phone,/class="race-finish-panel"/);
  const tv = quizRaceView(state,{...controls,host:true});
  assert.match(tv,/race-finish-panel/);
  assert.match(tv,/race-track-wrap/);
  assert.match(tv,/Blake wins Quiz Race/);

  const team = {...state,playStyle:'teams',teams:[
    {id:0,name:'Blue'},{id:1,name:'Red'}],teamWinners:[0],
    raceTeams:[{id:0,name:'Blue',distance:70,color:'#1dd9be'},{id:1,name:'Red',distance:70,color:'#ffbd43'}]};
  assert.match(quizRaceView(team,{...controls,host:false}),/Your team wins!/);
});

test('Quiz Race is a distinct registered mode needing two players', () => {
  assert.ok(modes.some(([id])=>id==='quizrace'));
  assert.equal(minimumPlayers('quizrace'),2);
  assert.throws(()=>createQuizRace(players.slice(0,1),sample), /2 to 30/);
  assert.throws(()=>createQuizRace(players,[],{}),/question pool/);
});

test('all racers start stationary then move and receive independent questions', () => {
  const race=make();
  advanceQuizRace(race,2500);
  assert.equal(race.racers.get('key-a').distance,0);
  assert.equal(race.racers.get('key-a').question,null);
  advanceQuizRace(race,3050);
  assert.ok(race.racers.get('key-a').distance>0);
  assert.equal(race.racers.get('key-a').question.id,1);
  assert.equal(race.racers.get('key-b').question.id,1);
});

test('faster correct answers create stronger boosts than slower correct answers', () => {
  assert.ok(boostEffect('correct',2).amount > boostEffect('correct',10).amount);
  const a=start();
  const b=start();
  assert.equal(submitRaceAnswer(a,'key-a',{questionId:1,option:1},5000).status,204);
  assert.equal(submitRaceAnswer(b,'key-a',{questionId:1,option:1},12000).status,204);
  assert.ok(a.racers.get('key-a').effect.amount > b.racers.get('key-a').effect.amount);
  assert.equal(a.racers.get('key-a').correct,1);
});

test('wrong, pass and timeout are different recoverable slowdowns', () => {
  assert.equal(boostEffect('wrong').amount,-.45);
  assert.equal(boostEffect('pass').amount,-.30);
  assert.equal(boostEffect('timeout').amount,-.60);
  const r=start();
  assert.equal(submitRaceAnswer(r,'key-a',{questionId:1,option:0},r.time).status,204);
  assert.equal(submitRaceAnswer(r,'key-b',{questionId:1,pass:true},r.time).status,204);
  assert.equal(r.racers.get('key-a').wrong,1);
  assert.equal(r.racers.get('key-b').passed,1);
  assert.ok(raceSpeed(r.racers.get('key-a'),r.time)<raceSpeed(r.racers.get('key-b'),r.time));
  assert.equal(raceSpeed(r.racers.get('key-a'),r.time+5000),1);
  const t=start();
  advanceQuizRace(t,t.racers.get('key-a').question.deadline + 20);
  assert.ok(t.racers.get('key-a').timeouts>=1);
});

test('duplicate, stale and malformed submissions are refused', () => {
  const r=start();
  assert.equal(submitRaceAnswer(r,'key-a',{questionId:99,option:1}).status,409);
  assert.equal(submitRaceAnswer(r,'key-a',{questionId:1,option:13}).status,400);
  assert.equal(submitRaceAnswer(r,'key-a',{questionId:1,pass:true,option:1}).status,400);
  assert.equal(submitRaceAnswer(r,'key-a',{questionId:1,option:1}).status,204);
  assert.equal(submitRaceAnswer(r,'key-a',{questionId:1,option:1}).status,409);
  assert.equal(submitRaceAnswer(r,'key-a',{questionId:1,pass:true}).status,409);
});

test('effects integrate exact time and never move backwards', () => {
  const r=start(),a=r.racers.get('key-a');
  const slow={...a,effect:{...boostEffect('timeout'),start:3100}};
  assert.ok(raceMovement(slow,3100,6100)>0);
  assert.equal(raceSpeed(slow,3100),.4);
  assert.equal(raceSpeed(slow,6100),1);
  assert.ok(raceMovement({...slow,effect:{...boostEffect('correct',0),start:3100}},3100,6100)>3);
});

test('paused racing freezes movement, deadlines, and effects until resumed', () => {
  const r=start();
  const dist=r.racers.get('key-a').distance;
  assert.ok(setRacePaused(r,true,4000));
  const frozen=r.time;
  const pausedDistance=r.racers.get('key-a').distance;
  advanceQuizRace(r,30000);
  assert.equal(r.time,frozen);
  assert.equal(r.racers.get('key-a').distance,pausedDistance);
  assert.ok(setRacePaused(r,false,30000));
  advanceQuizRace(r,31000);
  assert.ok(r.time>frozen);
  assert.ok(r.racers.get('key-a').distance>dist);
});

test('first crossing time wins independent of player array order', () => {
  const r=start();
  const a=r.racers.get('key-a'),b=r.racers.get('key-b');
  a.distance=r.length-.15;b.distance=r.length-.20;
  a.effect={...boostEffect('wrong'),start:r.time};
  b.effect={...boostEffect('correct',0),start:r.time};
  advanceQuizRace(r,3500);
  assert.equal(r.results[0].id,'b');
  assert.equal(racePlacings(r)[0].id,'b');
  assert.equal(publicRaceState(r,'key-a',true).winner,'b');
});

test('private question answers are not exposed to the TV or other players', () => {
  const r=start();
  const host=publicRaceState(r,'host',true);
  const a=publicRaceState(r,'key-a',false);
  assert.equal(host.own,undefined);
  assert.equal(a.own.question.prompt,sample[0].prompt);
  assert.equal(a.own.question.correct,undefined);
  assert.equal(JSON.stringify(host).includes('Which planet'),false);
  assert.equal(JSON.stringify(host).includes('Mars'),false);
});

test('Quiz Race takes thirty racers: each kart has its own number and grid slot, the TV lists the top eight live and everyone at the finish', () => {
  assert.equal(RACE_MAX, 30);
  assert.equal(maximumPlayers('quizrace'), 30);
  assert.equal(capacityError('quizrace', 'individual', 30), undefined);
  assert.match(capacityError('quizrace', 'individual', 31), /up to 30 players/);
  const field = Array.from({length:30}, (_, i) => ['key-'+i, {id:'p'+i, name:'Racer '+i}]);
  assert.throws(()=>createQuizRace([...field, ['key-x',{id:'x',name:'Extra'}]], sample), /2 to 30/);
  const race = createQuizRace(field, sample, {}, 0);
  advanceQuizRace(race, 3100);
  const tvState = publicRaceState(race, undefined, true);
  assert.equal(tvState.racers.length, 30);
  assert.deepEqual(new Set(tvState.racers.map(r => r.marker)).size, 30, 'every kart keeps its own grid number');
  for (const [key] of field) assert.ok(publicRaceState(race, key, false).own.question, 'every phone gets its own question');
  // Thirty karts form five rows of six, and no two karts share a grid slot.
  const grid = Array.from({length:30}, (_, i) => kartPlacement({marker:i+1, distance:0, speed:1}, 30, 100, 90, 0));
  assert.equal(new Set(grid.map(k => k.lane)).size, 6);
  assert.equal(new Set(grid.map(k => k.u.toFixed(5)+'/'+k.lane.toFixed(5))).size, 30);
  for (let marker = 1; marker <= 30; marker++)
    assert.equal(kartPlacement({marker, distance:100, speed:1, finishedAt:90000}, 30, 100, 90, 320).u, 0, 'every slot reaches the finish arch at the server finish');
  const racers = tvState.racers.map((r, i) => ({...r, position:i+1, distance:10}));
  const controls = {canControl:false, icons:()=>'', sending:false, replayButtons:()=>''};
  const live = quizRaceView({phase:'race', playStyle:'individual', playerCount:30, teams:[], race:{...tvState, racers}}, {...controls, host:true});
  assert.equal((live.match(/class="race-rank-row"/g) ?? []).length, 30, 'every row is there for the live reorder');
  assert.equal((live.match(/data-off>/g) ?? []).length, 22, 'only the top eight show live');
  assert.match(live, /data-crowd/);
  assert.match(live, /\+22 more racing/);
  const done = quizRaceView({phase:'finished', playStyle:'individual', playerCount:30, teams:[], teamWinners:[], race:{...tvState, racers}}, {...controls, host:true});
  assert.equal((done.match(/<div><strong>#/g) ?? []).length, 30, 'the TV results list everyone');
  assert.doesNotMatch(done, /race-track-wrap/, 'a thirty-kart result gives the whole screen to the names');
  const twelve = quizRaceView({phase:'race', playStyle:'individual', playerCount:12, teams:[], race:{...tvState, racers:racers.slice(0, 12)}}, {...controls, host:true});
  assert.doesNotMatch(twelve, /data-off|data-crowd|more racing/, 'twelve or fewer are all listed, as before');
});
