import assert from 'node:assert/strict';
import test from 'node:test';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {placementRanks, survivalOrder} from '../result-ranks.js';
import {estimates} from '../extra-questions.js';
import {soCloseBank} from '../so-close-bank.js';

const points = (a, b) => (b.lives ?? 0) - (a.lives ?? 0) || b.score - a.score;
const compare = survivalOrder(points);

test('survival placings reward later elimination and share a simultaneous knockout', () => {
  const rows = [
    {id:'early',lives:0,outAt:0,score:900},
    {id:'later-a',lives:0,outAt:4,score:100},
    {id:'winner',lives:1,score:0},
    {id:'later-b',lives:0,outAt:4,score:500},
  ].sort(compare);
  assert.deepEqual(rows.map(row=>row.id),['winner','later-a','later-b','early']);
  assert.deepEqual(Object.fromEntries(placementRanks(rows,compare)),{winner:1,'later-a':2,'later-b':2,early:4});
  assert.equal(compare({lives:0,score:100},{lives:0,score:0}),0,'missing old elimination data does not invent an order');
});

test('the existing live-player comparison still determines a surviving winner', () => {
  const rows = [{id:'one-heart',lives:1,score:900},{id:'two-hearts',lives:2,score:0}].sort(compare);
  assert.deepEqual(rows.map(row=>row.id),['two-hearts','one-heart']);
});

async function roomFor(t) {
  const child=spawn(process.execPath,['server.js'],{cwd:new URL('..',import.meta.url).pathname,
    env:{...process.env,PORT:'0',PUBLIC_URL:''},stdio:['ignore','pipe','inherit']});
  t.after(()=>child.kill());
  const [line]=await once(child.stdout,'data');
  const origin=String(line).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin);
  const call=async(path,key,body,status=200)=>{
    const response=await fetch(origin+'/api/rooms'+path,{method:body===undefined?'GET':'POST',
      headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},body:JSON.stringify(body)});
    const result=response.status===204?undefined:await response.json();
    assert.equal(response.status,status,JSON.stringify(result));
    return result;
  };
  const {code,host}=await call('',null,{mode:'wayoff',category:'mixed',format:'estimate',count:5,seconds:0},201);
  const base='/'+code;
  const players=[];
  for(const name of ['Ada','Bo','Cy','Di'])players.push(await call(base+'/join',null,{name},201));
  const state=(key=host)=>call(base,key);
  const advance=async()=>{const s=await state();await call(base+'/advance',host,{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion},204);};
  const answers=new Map([...Object.values(estimates).flat().map(row=>[row[0],row[1]]),...soCloseBank.map(row=>[row.prompt,row.answer])]);
  const round=async offsets=>{
    const s=await state();
    const answer=answers.get(s.question.prompt);
    assert.ok(Number.isSafeInteger(answer));
    // A null is a phone that is awake (it fetches the round) but does not guess. A phone away for the whole round
    // would have one free miss instead (owner, 5 December 2026; test/fair-absent-free-miss.test.js).
    for(const [index,offset] of offsets.entries())if(offset!==null)await call(base+'/answer',players[index].key,{game:s.game,index:s.index,option:answer+offset},204);
      else await state(players[index].key);
    await advance();
    const reveal=await state();
    await call(base+'/estimate-reveal-skip',host,{game:reveal.game,index:reveal.index},204);
    await advance();
    return state();
  };
  await advance();
  const places=async()=>Object.fromEntries(await Promise.all(players.map(async player=>{
    const view=await state(player.key);return [view.player.name,view.rank];
  })));
  return {round,places};
}

test('Way Off HTTP result and Game Night stars follow survival rather than early points',async t=>{
  const room=await roomFor(t);
  await room.round([0,1,2,100]);
  await room.round([100,2,1,null]);
  const finished=await room.round([null,2,0,null]);
  assert.equal(finished.phase,'finished');
  assert.deepEqual(finished.players.map(player=>player.name),['Cy','Bo','Ada','Di']);
  assert.ok(finished.players.find(player=>player.name==='Ada').score>finished.players.find(player=>player.name==='Bo').score,
    'the earlier elimination really did earn more quiz points');
  assert.deepEqual(finished.players.map(player=>player.rank),[1,2,3,4],'the TV receives authoritative places');
  assert.deepEqual(await room.places(),{Ada:3,Bo:2,Cy:1,Di:4});
  assert.deepEqual(finished.night.standings.map(player=>[player.name,player.stars]),[['Cy',3],['Bo',2],['Ada',1],['Di',0]]);
});

test('Way Off HTTP simultaneous missed guesses share the same survival place and stars',async t=>{
  const room=await roomFor(t);
  await room.round([0,1,2,100]);
  const finished=await room.round([null,0,null,null]);
  assert.equal(finished.phase,'finished');
  assert.deepEqual(finished.players.map(player=>player.rank),[1,2,2,4],'the TV keeps the joint elimination placing');
  assert.deepEqual(await room.places(),{Ada:2,Bo:1,Cy:2,Di:4});
  assert.deepEqual(finished.night.standings.map(player=>[player.name,player.stars]),[['Bo',3],['Ada',2],['Cy',2],['Di',0]]);
});
