import test from 'node:test';
import assert from 'node:assert/strict';
import {makeQuestions,makeSoCloseQuestions} from '../questions.js';
import {questionDifficulties,inQuestionBand,validatePhaseTimers,defaultCommonAnswerSeconds,phaseSeconds,answerDurations,durationsFor,questionTime,timerFieldsFor} from '../public/play-controls.js';
import {settingsOptions} from '../settings-options.js';
import {categories} from '../public/game-config.js';
import {queuedSettings} from '../public/game-night.js';
import {applyNightPace} from '../public/night-settings.js';
import {selectRarePrompt} from '../rare-find-bank.js';
import {chooseSketchPrompt,sketchPrompts} from '../sketch-prompts.js';
import {startParty,advanceParty,syncPartyTimer,expireParty,submitParty} from '../party-games.js';
import {startCatchUp,advanceCatchUp} from '../catch-up.js';
import {startLook,advanceLook} from '../dont-look.js';
import {startDebate,advanceDebate} from '../debate.js';
import {startBloodmoon,advanceBloodmoon} from '../bloodmoon.js';
import {startSketchRound,advanceSketch} from '../sketch-sprint.js';
import {clockExpired,stopDeadline,setClockPaused} from '../room-clock.js';
import {createQuizRace,advanceQuizRace,submitRaceAnswer,publicRaceState} from '../quiz-race.js';
import {encodeRoom,decodeRoom} from '../room-handover.js';

function table(mode,count=3,size=5) {
  const room={mode,game:1,index:0,count,phase:'lobby',phaseTimers:{},questionDifficulty:'easy',seen:new Set(),
    category:'mixed',format:'choice',includeChristmas:false,players:new Map(),waiting:new Map(),liveConnections:new Map(),
    lastSeen:new Map(),host:'host',clockVersion:0,pausedAt:0,ends:0,teams:[]};
  for(let i=0;i<size;i++) {room.players.set('k'+i,{id:'p'+i,name:'Player '+i,score:0,wins:0,streak:0});room.lastSeen.set('k'+i,Date.now());}
  return room;
}

test('strict bands apply before freshness, exhaustion and mixed-format interleaving',()=>{
  for(const [band] of questionDifficulties.filter(([id])=>id!=='mixed'))for(const format of ['choice','boolean','estimate','order','mixed','choice+boolean']) {
    const fresh=makeQuestions('mixed',10000,new Set(),format,false,'standard',band);
    assert.ok(fresh.length>=15,band+'/'+format);
    assert.ok(fresh.every(row=>inQuestionBand(row.difficulty,band)),band+'/'+format);
    const replay=makeQuestions('mixed',30,new Set(fresh.map(row=>row.prompt)),format,false,'standard',band);
    assert.ok(replay.length && replay.every(row=>inQuestionBand(row.difficulty,band)));
    assert.equal(new Set(replay.map(row=>row.prompt)).size,replay.length);
  }
  assert.equal(makeQuestions('mixed',15,new Set(),'choice',false,'family','hard').length,0,'no source substitution');
});

test('So Close filters preferred measurements and fallback without escaping a thin specialist band',()=>{
  for(const band of ['easy','medium','hard']){
    const all=makeSoCloseQuestions('mixed',10000,new Set(),false,band);
    assert.ok(all.length>=40);
    assert.ok(all.every(row=>inQuestionBand(row.difficulty,band)));
    assert.ok(makeSoCloseQuestions('mixed',15,new Set(all.map(row=>row.prompt)),false,band).every(row=>inQuestionBand(row.difficulty,band)));
  }
  // The formerly empty NBA easy band holds reviewed estimates since the 30 November
  // thin-cell batch C (five) and depth batch 2 (ten). Asking for more than the live
  // supply must still stay in band, without duplicates.
  const nbaEasySupply=settingsOptions({mode:'soclose',category:'nba',format:'estimate',questionDifficulty:'easy'}).available;
  assert.ok(nbaEasySupply>=10,'the formerly empty band now holds at least ten reviewed estimates');
  const nbaEasy=makeSoCloseQuestions('nba',nbaEasySupply+5,new Set(),false,'easy');
  assert.equal(nbaEasy.length,nbaEasySupply,'the draw returns exactly the live supply');
  assert.ok(nbaEasy.every(row=>row.category==='nba'&&inQuestionBand(row.difficulty,'easy')));
  assert.equal(new Set(nbaEasy.map(row=>row.prompt)).size,nbaEasySupply,'asking for more must not duplicate or escape the band');
  const nbaReplay=makeSoCloseQuestions('nba',nbaEasySupply+5,new Set(nbaEasy.map(row=>row.prompt)),false,'easy');
  assert.deepEqual(new Set(nbaReplay.map(row=>row.prompt)),new Set(nbaEasy.map(row=>row.prompt)),'exhaustion stays in the same band');
  assert.deepEqual(settingsOptions({mode:'soclose',category:'sports',format:'estimate',questionDifficulty:'easy'}).counts,[5]);
  const nbaSettings=settingsOptions({mode:'soclose',category:'nba',format:'estimate',questionDifficulty:'easy'});
  assert.equal(nbaSettings.valid,true);
  assert.deepEqual(nbaSettings.counts,[5]);
  // A band smaller than the five-question round is offered only at its live size.
  const scarce=categories.filter(([id])=>id!=='mixed')
    .map(([category])=>settingsOptions({mode:'soclose',category,format:'estimate',questionDifficulty:'easy'}))
    .find(options=>options.available>0&&options.available<5);
  if(scarce)assert.deepEqual(scarce.counts,[scarce.available]);
  // General/order/hard holds ten reviewed rows since depth batch 1 (five since thin-cell batch A).
  // The offered supply is read live from the real selector, and counts stay capped to it.
  const generalOrderHard=settingsOptions({mode:'showdown',category:'general',format:'order',questionDifficulty:'hard'});
  const generalOrderHardSupply=makeQuestions('general',Infinity,new Set(),'order',false,'standard','hard').length;
  assert.ok(generalOrderHardSupply>=10);
  assert.equal(generalOrderHard.available,generalOrderHardSupply);
  assert.ok(generalOrderHard.counts.length>0&&generalOrderHard.counts.every(count=>count<=generalOrderHard.available));
  for(const mode of ['soclose','wayoff']){assert.equal(queuedSettings(mode).seconds,30);assert.equal(queuedSettings(mode).questionDifficulty,'easy');}
});

test('Rare Find preserves its reference and only offers supported tiers; Sketch uses authored drawing categories',()=>{
  // The research panel gained measured Hard categories on 6 December 2026.
  const panel=settingsOptions({mode:'rare',rareScoring:'panel',questionDifficulty:'hard'});
  assert.ok(panel.bands.find(row=>row.id==='hard').available>=10);
  for(let i=0;i<20;i++)assert.ok(inQuestionBand(selectRarePrompt(new Set(),'panel',new Set(),'hard').difficulty,'hard'));
  for(let i=0;i<20;i++)assert.ok(inQuestionBand(selectRarePrompt(new Set(),'room',new Set(),'hard').difficulty,'hard'));
  for(const difficulty of ['easy','standard','challenge']){
    const seen=new Set(sketchPrompts.map(row=>row.historyId));
    for(let i=0;i<10;i++)assert.equal(chooseSketchPrompt(seen,difficulty).difficulty,difficulty);
  }
});

test('phase timer settings reject unknown keys, non-numeric values and unsupported durations',()=>{
  for(const value of [null,[],{answer:1},{answer:'60'},{answer:Infinity},{guess:60}])assert.equal(validatePhaseTimers('moreless',value),undefined);
  assert.deepEqual(validatePhaseTimers('moreless',{answer:0}),{answer:0});
  assert.deepEqual(validatePhaseTimers('bloodmoon',{roles:0,night:120,discussion:180,vote:60}),{roles:0,night:120,discussion:180,vote:60});
});

test('optional phase clock arms once, refuses late input and scores only its normal transition once',()=>{
  const room=table('moreless');room.phaseTimers={answer:30};
  const publish=()=>syncPartyTimer(room,publish);
  startParty(room,publish);const deadline=room.ends;
  publish();publish();assert.equal(room.ends,deadline,'presence updates do not restart the clock');
  room.ends=Date.now()-1;
  assert.equal(submitParty(room,'k0',{game:1,index:0,action:'vote',choice:0},publish)[0],409);
  assert.equal(room.phase,'moreless-reveal');assert.equal(room.ends,0);
  const scores=[...room.players.values()].map(player=>player.score);
  expireParty(room,publish);assert.deepEqual([...room.players.values()].map(player=>player.score),scores);
  stopDeadline(room);
});

test('untimed optional stages stay open, and sealed state retains both Off and an active clock marker',()=>{
  const room=table('moreless');room.phaseTimers={answer:0};
  const publish=()=>syncPartyTimer(room,publish);
  startParty(room,publish);room.opened=Date.now()-1000000;
  assert.equal(room.ends,0);assert.equal(room.deadline,undefined);assert.equal(clockExpired(room),false);
  const encoded=encodeRoom(room);const restored=decodeRoom(encoded.data,encoded.images);
  assert.equal(restored.phaseTimers.answer,0);assert.equal(restored.phaseClock,room.phaseClock);
  syncPartyTimer(restored,()=>{});assert.equal(restored.ends,0);assert.equal(restored.deadline,undefined);
  advanceParty(room,publish);assert.equal(room.phase,'moreless-reveal');
});

test('all existing timed turn games accept zero and retain their manual ending rules',()=>{
  const cases=[
    ['catchup','turn',startCatchUp,advanceCatchUp,'catch-leg','catch-ready'],
    ['dontlook','turn',startLook,advanceLook,'look-turn','look-result'],
    ['debate','speech',startDebate,advanceDebate,'debate-first','debate-second'],
    ['sketch','draw',startSketchRound,advanceSketch,'sketch-draw','sketch-reveal'],
    ['bloodmoon','roles',startBloodmoon,advanceBloodmoon,'blood-roles','blood-night'],
  ];
  for(const [mode,key,start,next,active,after] of cases){
    const room=table(mode);room.phaseTimers={[key]:0,night:0};
    start(room,()=>{});if(room.phase!==active)next(room,()=>{});
    assert.equal(room.phase,active,mode);assert.equal(room.ends,0,mode);assert.equal(room.deadline,undefined,mode);
    next(room,()=>{});assert.equal(room.phase,after,mode);stopDeadline(room);
  }
});

test('untimed Potato ends manually without a caught penalty, and timed play still counts one catch',()=>{
  for(const potatoSeconds of [0,60]){
    const room=table('potato',1);room.potatoSeconds=potatoSeconds;startParty(room,()=>{});
    if(potatoSeconds){room.ends=Date.now()-1;expireParty(room,()=>{});}else{assert.equal(room.deadline,undefined);advanceParty(room,()=>{});}
    assert.equal(room.phase,'finished');
    assert.equal([...room.party.catches.values()].reduce((sum,n)=>sum+n,0),potatoSeconds?1:0);
    stopDeadline(room);
  }
});

test('Floor Time native speech clocks survive optional vote clocks across multiple rounds',()=>{
  for(const vote of [0,15]){
    const room=table('debate');room.phaseTimers={speech:60,vote};
    const publish=()=>syncPartyTimer(room,publish);
    startDebate(room,publish);
    for(let round=0;round<2;round++){
      assert.equal(room.phase,'debate-first');assert.equal(room.ends-room.opened,60000);assert.ok(room.deadline);
      advanceDebate(room,publish);assert.equal(room.phase,'debate-second');assert.equal(room.ends-room.opened,60000);
      advanceDebate(room,publish);assert.equal(room.phase,'debate-vote');assert.equal(Boolean(room.ends),Boolean(vote));assert.ok(room.phaseClock);
      advanceDebate(room,publish);assert.equal(room.phase,'debate-reveal');assert.equal(room.ends,0);
      // An old optional owner may survive an older sealed snapshot; native entry owns the replacement.
      room.phaseClock='previous optional vote';
      advanceDebate(room,publish);
    }
    assert.equal(room.phase,'debate-first');assert.equal(room.ends-room.opened,60000);assert.ok(room.deadline);
    stopDeadline(room);
  }
});

test('race answer timer Off preserves physics and the same question, accepts a late answer/pass, with no speed-dependent bonus',()=>{
  const entries=[['a',{id:'a',name:'A'}],['b',{id:'b',name:'B'}]];
  for(const style of ['quiz','symbols']){
    const race=createQuizRace(entries,makeQuestions('mixed',5),{style,questionSeconds:0,length:'long'},0);
    advanceQuizRace(race,3100);const first=race.racers.get('a').question;
    advanceQuizRace(race,20000);
    assert.equal(race.racers.get('a').question,first);assert.equal(first.deadline,0);
    assert.equal(race.racers.get('a').timeouts,0);assert.ok(race.racers.get('a').distance>10);
    const result=submitRaceAnswer(race,'a',{questionId:first.id,option:first.item.correct},20000);
    assert.equal(result.status,204);
    const other=race.racers.get('b').question;
    assert.equal(submitRaceAnswer(race,'b',{questionId:other.id,pass:true},20000).status,204);
    assert.equal(publicRaceState(race,'a').questionSeconds,0);
    const slow=result.amount;
    advanceQuizRace(race,21000);const q=race.racers.get('a').question;
    assert.equal(submitRaceAnswer(race,'a',{questionId:q.id,option:q.item.correct},21000).amount,slow);
  }
});

test('new game defaults are 30 seconds on discrete question phases, not on other turn clocks', () => {
  const shared = ['classic','dice','wheel','showdown','knockout','board','soclose','wayoff'];
  for (const mode of shared) {
    assert.equal(defaultCommonAnswerSeconds(mode), 30, mode);
    assert.equal(queuedSettings(mode).seconds, 30, mode);
  }
  for (const [mode, id] of [['rare','write'],['moreless','answer'],['edge','answer'],['edge','pot'],
    ['spotlight','advice'],['spotlight','answer'],['brain','answer'],['gridgambit','answer'],
    ['topanswers','poll'],['topanswers','guess']]) {
    assert.equal(phaseSeconds({mode},id), 30, mode+'/'+id);
    assert.equal(phaseSeconds({mode,phaseTimers:{[id]:0}},id), 0);
    assert.equal(phaseSeconds({mode,phaseTimers:{[id]:45}},id), 45);
  }
  for (const [mode,id,seconds] of [['catchup','turn',60],['dontlook','turn',60],['sketch','draw',90],['debate','speech',60],['edge','drop',20],['punchline','vote',0]]) {
    assert.equal(phaseSeconds({mode},id),seconds,mode+'/'+id);
  }
});

test('Grid Gambit starts a default answer clock only after a tile is picked; expiry reveals once and awards zero', () => {
  const room = table('gridgambit');
  const publish = () => syncPartyTimer(room,publish);
  startParty(room,publish);
  assert.equal(room.phase,'grid-pick');
  assert.equal(room.ends,0);
  const tile = room.party.columns[0].category + ':1';
  const key = room.party.active;
  assert.equal(submitParty(room,key,{game:1,index:0,turn:1,action:'pick',tile},publish)[0],204);
  assert.equal(room.ends-room.opened,30000);
  room.ends = Date.now()-1;
  expireParty(room,publish);
  assert.equal(room.phase,'grid-reveal');
  assert.equal(room.party.result.timedOut,true);
  assert.equal(room.party.result.points,0);
  assert.equal(submitParty(room,key,{game:1,index:0,turn:1,action:'answer',tile,option:0},publish)[0],409,'late answer cannot alter the reveal');
  assert.equal(room.ends,0);
  expireParty(room,publish);
  assert.equal(room.party.used.size,1);
  stopDeadline(room);
});

test('Quiz Race starts independent 30s quiz clocks, with no change to Symbol Dash’s four seconds', () => {
  const entries = [['a',{id:'a',name:'A'}],['b',{id:'b',name:'B'}]];
  for (const [style,seconds] of [['quiz',30],['symbols',4]]) {
    const race = createQuizRace(entries,makeQuestions('mixed',5),{style,length:'long'},0);
    advanceQuizRace(race, 3010);
    const q = race.racers.get('a').question;
    assert.equal(q.deadline-q.started,seconds*1000);
    assert.equal(publicRaceState(race,'a').questionSeconds,seconds);
  }
});

test('no question gives less than 30 seconds: shorter times are not offered, and saved ones are lifted', () => {
  assert.equal(Math.min(...answerDurations), 30);
  assert.deepEqual([questionTime(0), questionTime(15), questionTime(20), questionTime(30), questionTime(90)], [0, 30, 30, 30, 90], 'Off stays off');
  for (const mode of ['rare','moreless','edge','spotlight','brain','gridgambit','topanswers']) for (const field of timerFieldsFor(mode)) {
    if (field.id === 'drop') continue; // choosing a chute is not a question
    assert.equal(field.question, true, mode + '/' + field.id);
    assert.equal(Math.min(...durationsFor(field)), 30, mode + '/' + field.id);
    assert.deepEqual(validatePhaseTimers(mode, {[field.id]: 15}), {[field.id]: 30}, 'an old playlist still loads');
    assert.equal(phaseSeconds({mode, phaseTimers: {[field.id]: 20}}, field.id), 30, 'a room already open is lifted too');
  }
  // Stages that are not questions keep the times their host chose.
  assert.deepEqual(validatePhaseTimers('punchline', {vote: 15}), {vote: 15});
  assert.deepEqual(validatePhaseTimers('edge', {drop: 15}), {drop: 15});
  // Neither of the shared paces can go below it.
  assert.equal(applyNightPace(queuedSettings('classic'), 'brisk').seconds, 30);
  assert.equal(applyNightPace(queuedSettings('spotlight'), 'brisk').phaseTimers.advice, 30);
});
