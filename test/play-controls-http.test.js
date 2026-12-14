import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {settingsOptions} from '../settings-options.js';
import {categories} from '../public/game-config.js';
import {makeQuestions} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';

const secret='play-controls-test-seal-0123456789';
async function server(){
  const child=spawn(process.execPath,['server.js'],{cwd:new URL('..',import.meta.url).pathname,
    env:{...process.env,PORT:'0',PUBLIC_URL:'',ROOM_SEAL_KEY:secret},stdio:['ignore','pipe','inherit']});
  const [output]=await once(child.stdout,'data');child.stdout.resume();
  const origin=String(output).match(/http:\/\/localhost:\d+/)?.[0];assert.ok(origin);
  const request=async(path,key,body,status=200)=>{
    const response=await fetch(origin+'/api/rooms'+path,{method:body===undefined?'GET':'POST',
      headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},body:JSON.stringify(body)});
    const data=response.status===204?undefined:await response.json();
    assert.equal(response.status,status,JSON.stringify(data));return data;
  };
  return {origin,request,stop:async()=>{if(child.exitCode===null){child.kill();await once(child,'exit');}}};
}
const base={mode:'classic',category:'mixed',format:'choice',count:5,seconds:0};
async function create(api,settings,size=3){
  const room=await api('',null,{...base,...settings},201);const path='/'+room.code;
  const players=[];for(let i=0;i<size;i++)players.push(await api(path+'/join',null,{name:'Player '+i},201));
  const state=key=>api(path,key??room.host);
  const advance=async()=>{const {game,index,phase}=await state();await api(path+'/advance',room.host,{game,index,phase},204);};
  return {...room,path,players,state,advance};
}

test('HTTP validates strict bands and timer fields, publishes honest supply, and retains untimed estimate rematches',async()=>{
  const service=await server();const api=service.request;
  try{
    for(const questionDifficulty of [null,'Easy',1,{},['easy']])await api('',null,{...base,questionDifficulty},400);
    for(const phaseTimers of [null,[],{answer:'60'},{answer:1},{other:60}])await api('',null,{...base,mode:'moreless',count:3,phaseTimers},400);
    for(const seconds of [60,90,120])await api('',null,{...base,seconds},201);
    await api('',null,{...base,seconds:180},400);
    // NBA easy estimates were filled to five by the 30 November thin-cell batch C, so a
    // five-question round is now honest there; a count above the offered round is not.
    await api('',null,{...base,mode:'soclose',category:'nba',format:'estimate',questionDifficulty:'easy',count:10},400);
    const scarce=categories.filter(([id])=>id!=='mixed').map(([category])=>({category,...settingsOptions({mode:'soclose',category,format:'estimate',questionDifficulty:'easy'})}))
      .find(options=>options.available>0&&options.available<5);
    if(scarce)await api('',null,{...base,mode:'soclose',category:scarce.category,format:'estimate',questionDifficulty:'easy'},400);
    // The research panel gained measured Hard categories on 6 December 2026, so a Hard panel room now opens.
    await api('',null,{...base,mode:'rare',count:3,rareScoring:'panel',questionDifficulty:'hard'},201);
    const options=await fetch(service.origin+'/api/settings-options?mode=soclose&category=sports&format=estimate&questionDifficulty=easy').then(r=>r.json());
    // Live supply (ten since depth batch 2); the offered round length stays capped by it.
    const sportsEasy=settingsOptions({mode:'soclose',category:'sports',format:'estimate',questionDifficulty:'easy'});
    assert.deepEqual(options.counts,sportsEasy.counts);assert.equal(options.available,sportsEasy.available);
    assert.ok(options.available>=5);assert.ok(options.counts.every(count=>count<=options.available));assert.ok(options.counts.includes(5));
    assert.ok(!JSON.stringify(options).includes('correct'));
    const room=await create(api,{mode:'soclose',category:'sports',format:'estimate',count:5,questionDifficulty:'easy'});
    for(let i=0;i<5;i++){
      await room.advance();const current=await room.state();
      assert.equal(current.phase,'question');assert.equal(current.ends,0);assert.equal(current.scoring.bonus,0);
      assert.ok([1,2].includes(current.question.difficulty));assert.equal(current.question.correct,undefined);
      await room.advance();const reveal=await room.state();
      await api(room.path+'/estimate-reveal-skip',room.host,{game:reveal.game,index:reveal.index},204);
    }
    await room.advance();assert.equal((await room.state()).phase,'finished');
    const finished=await room.state();await api(room.path+'/rematch',room.host,{sameGame:true,game:finished.game},204);
    const rematch=await room.state();assert.equal(rematch.seconds,0);assert.equal(rematch.questionDifficulty,'easy');assert.equal(rematch.total,5);
    const privateRoom=await create(api,{mode:'showdown',questionDifficulty:'hard',privateQuestions:true});
    await privateRoom.advance();
    for(const player of privateRoom.players){const view=await privateRoom.state(player.key);assert.ok([5,6].includes(view.question.difficulty));assert.equal(view.question.correct,undefined);}
  }finally{await service.stop();}
});

test('optional clocks support authority, pause, sealed restart and manual completion; untimed Potato earns no stars',async()=>{
  let service=await server();let api=service.request;
  try{
    const room=await create(api,{mode:'moreless',count:3,phaseTimers:{answer:60}});
    await room.advance();let current=await room.state();
    assert.equal(current.phase,'moreless-vote');assert.ok(current.ends-current.opened===60000);
    const clock={game:current.game,index:current.index,phase:current.phase,clockVersion:current.clockVersion,paused:true};
    await api(room.path+'/pause',room.players[1].key,clock,403);
    await api(room.path+'/pause',room.host,clock,204);
    current=await room.state();assert.ok(current.pausedAt);
    await api(room.path+'/party',room.players[0].key,{game:current.game,index:current.index,action:'vote',choice:0},409);
    const copy=await api(room.path+'/keep',room.host);const remaining=current.ends-current.pausedAt;
    await service.stop();service=await server();api=service.request;
    await api('/restore',room.host,copy,201);
    current=await api(room.path,room.host);assert.equal(current.phaseTimers.answer,60);assert.ok(current.pausedAt);
    assert.equal(current.ends-current.pausedAt,remaining);
    await api(room.path+'/pause',room.host,{game:current.game,index:current.index,phase:current.phase,clockVersion:current.clockVersion,paused:false},204);
    current=await api(room.path,room.host);assert.equal(current.phase,'moreless-vote');assert.ok(current.ends>Date.now());
    await api(room.path+'/advance',room.host,{game:current.game,index:current.index,phase:current.phase},204);
    assert.equal((await api(room.path,room.host)).phase,'moreless-reveal');
    const practice=await create(api,{mode:'potato',count:5,potatoSeconds:0,potatoRounds:1});
    await practice.advance();current=await practice.state();assert.equal(current.ends,0);assert.equal(current.party.practice,true);
    await practice.advance();current=await practice.state();assert.equal(current.phase,'finished');
    assert.deepEqual(current.night.standings,[]);
    assert.equal(current.night.results.length,1);
    assert.equal(current.night.results[0].scored,false);
    assert.deepEqual(current.night.results[0].winners,[]);
    assert.deepEqual(current.night.results[0].outcome,{kind:'unscored',practice:true});
    const recap=await api(practice.path+'/recap',practice.players[0].key);
    assert.ok(recap.night.results[0].participants.every(player=>player.stars===0 && player.placing===null));
    assert.ok(current.party.seats.every(seat=>seat.catches===0));
    assert.equal((await practice.state(practice.players[0].key)).rank,undefined);
    const chase=await create(api,{mode:'catchup',count:1,phaseTimers:{turn:60}});
    await chase.advance();await chase.advance();
    const first=await chase.state();
    await chase.advance();await chase.advance();
    const second=await chase.state();
    assert.equal(first.phase,second.phase);assert.equal(first.index,second.index);
    assert.ok(second.clockVersion>first.clockVersion,'Each leg has a fresh clock token');
    await api(chase.path+'/pause',chase.host,{game:first.game,index:first.index,phase:first.phase,clockVersion:first.clockVersion,paused:true},409);
    await api(chase.path+'/advance',chase.host,{game:first.game,index:first.index,phase:first.phase,clockVersion:first.clockVersion},204);
    assert.equal((await chase.state()).party.leg,second.party.leg,'A delayed end-leg tap cannot close the next leg');
    assert.equal((await chase.state()).phase,'catch-leg');
  }finally{await service.stop();}
});


test('settings-options POST reports unseen counts from bounded opaque browser history',async()=>{
  const service=await server();
  try {
    const settings={mode:'classic',category:'animals',format:'choice',difficulty:'standard',
      questionDifficulty:'easy',rareScoring:'panel',includeChristmas:false,privateQuestions:false};
    const rows=makeQuestions('animals',10000,new Set(),'choice',false,'standard','easy');
    const seen=rows.slice(0,-3).map(question=>questionHistoryId(question.prompt));
    const response=await fetch(service.origin+'/api/settings-options',{method:'POST',
      headers:{'content-type':'application/json'},body:JSON.stringify({...settings,seenQuestions:seen})});
    assert.equal(response.status,200);
    const result=await response.json();
    assert.equal(result.available,rows.length);
    assert.equal(result.unseen,3);
    assert.equal(result.warning,true);
    assert.equal(JSON.stringify(result).includes(rows[0].prompt),false,'Supply endpoint exposes counts, never question text');
    const invalid=await fetch(service.origin+'/api/settings-options',{method:'POST',
      headers:{'content-type':'application/json'},body:JSON.stringify({...settings,seenQuestions:['raw question text']})});
    assert.equal(invalid.status,400);
  } finally { await service.stop(); }
});
