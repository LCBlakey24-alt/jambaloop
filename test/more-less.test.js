import test from 'node:test';
import assert from 'node:assert/strict';
import {authoredComparisons,comparisons,restedComparisons} from '../more-less-bank.js';
import {questionHistoryId} from '../public/question-history.js';
import {startMoreLess,advanceMoreLess,voteMoreLess,publicMoreLess} from '../more-less.js';

const noop=()=>{};
const setup=(style='points')=>({
 mode:'moreless', moreLessStyle:style, phase:'lobby',index:0,count:3,game:7,seen:new Set(),
 players:new Map(['a','b','c'].map(key=>[key,{score:0,wins:0}])),
 // Every phone's live stream is open: a missed vote here is a miss, not a phone away (free miss, 5 December 2026).
 lastSeen:new Map(['a','b','c'].map(key=>[key,Date.now()])),liveConnections:new Map(['a','b','c'].map(key=>[key,{destroyed:false,writableEnded:false}])),
});
const correct=question => question.options.findIndex(option => question.direction==='less'
 ? option.value===Math.min(...question.options.map(o=>o.value))
 : option.value===Math.max(...question.options.map(o=>o.value)));

test('every comparison has distinct sourced values and a defined direction',()=>{
 assert.ok(comparisons.length>=10);
 assert.equal(new Set(comparisons.map(q=>q.id)).size,comparisons.length);
 for(const q of comparisons){
   assert.ok(['less','more'].includes(q.direction),q.id);
   assert.equal(q.options.length,2,q.id);
   assert.ok(q.options.every(option=>Number.isFinite(option.value)),q.id);
   assert.notEqual(q.options[0].value,q.options[1].value,q.id);
   const labels=q.options.map(option=>option.label?.trim().toLowerCase());
   assert.ok(labels.every(Boolean) && labels[0]!==labels[1],q.id);
   const sources=[q.source].flat();
   assert.ok(sources.length && sources.every(url=>typeof url==='string' && new URL(url).protocol==='https:'),q.id);
   assert.match(q.reviewedOn,/^\d{4}-\d{2}-\d{2}$/,q.id);
   assert.ok(q.unit && q.prompt,q.id);
 }
});

test('the source-to-mouth Ohio figure is labelled with its Allegheny headwaters',()=>{
 for(const id of ['river-arkansas-ohio','river-ohio-red']){
   const question=comparisons.find(q=>q.id===id);
   const ohio=question.options.find(option=>option.value===1310);
   assert.match(ohio.label,/Ohio.*Allegheny/);
   assert.match(question.prompt,/source-to-mouth/);
 }
});

test('total bridge length and main span give opposite results and distinct history',()=>{
 const quiz=id=>comparisons.find(q=>q.id===id);
 const overall=quiz('bridge-brooklyn-new-river');
 const main=quiz('bridge-main-span-brooklyn-new-river');
 assert.equal(overall.options[correct(overall)].label,'Brooklyn Bridge');
 assert.equal(main.options[correct(main)].label,'New River Gorge Bridge');
 assert.notEqual(questionHistoryId('moreless:'+main.id),questionHistoryId('moreless:'+overall.id));
});

test('both directions score correctly without revealing votes or values beforehand',()=>{
 for (const direction of ['less','more']) {
  const room=setup();
  startMoreLess(room,noop);
  room.party.question={...comparisons.find(q=>q.direction===direction)};
  const right=correct(room.party.question);
  const view=publicMoreLess(room,'b');
  assert.equal(view.correct,undefined);
  assert.equal(view.values,undefined);
  assert.equal(voteMoreLess(room,'a',{action:'vote',game:7,index:0,option:right},noop)[0],204);
  assert.equal(publicMoreLess(room,'b').ownVote,undefined);
  assert.equal(voteMoreLess(room,'a',{action:'vote',game:7,index:0,option:right},noop)[0],409);
  assert.equal(voteMoreLess(room,'b',{action:'vote',game:6,index:0,option:right},noop)[0],409);
  assert.equal(voteMoreLess(room,'b',{action:'vote',game:7,index:0,option:1-right},noop)[0],204);
  advanceMoreLess(room,noop);
  assert.equal(room.players.get('a').score,100);
  assert.equal(room.players.get('b').score,0);
  assert.equal(publicMoreLess(room,'b').correct,right);
  assert.equal(room.phase,'moreless-reveal');
 }
});

test('elimination finishes on a sole survivor but a shared opening miss gets a reprieve',()=>{
 for(const bothWrong of [false,true]) {
  const room=setup('elimination');
  startMoreLess(room,noop);
  const right=correct(room.party.question);
  voteMoreLess(room,'a',{action:'vote',game:7,index:0,option:bothWrong?1-right:right},noop);
  voteMoreLess(room,'b',{action:'vote',game:7,index:0,option:1-right},noop);
  voteMoreLess(room,'c',{action:'vote',game:7,index:0,option:1-right},noop);
  assert.equal(room.phase,'moreless-reveal');
  assert.equal(room.moreLessAlive.size,bothWrong?3:1);
  assert.equal(publicMoreLess(room,'a').reprieve,bothWrong);
  advanceMoreLess(room,noop);
  assert.equal(room.phase,bothWrong?'moreless-vote':'finished');
 }
});

test('shared misses keep the same survivors, score nothing and finish at the chosen round cap',()=>{
 const room=setup('elimination');
 startMoreLess(room,noop);
 const seen=new Set();
 for(let index=0;index<room.count;index++) {
  assert.equal(room.index,index);
  assert.equal(publicMoreLess(room,'a').reprieve,undefined,'the result stays hidden before reveal');
  assert.equal(publicMoreLess(room,'a').sharedFinish,undefined);
  assert.ok(!seen.has(room.party.question.id),'reprieves use a fresh scheduled question');
  seen.add(room.party.question.id);
  const wrong=1-correct(room.party.question);
  for(const key of room.players.keys())voteMoreLess(room,key,{action:'vote',game:7,index,option:wrong},noop);
  assert.equal(room.moreLessAlive.size,3);
  assert.deepEqual([...room.players.values()].map(player=>player.score),[0,0,0]);
  const view=publicMoreLess(room,'a');
  assert.equal(view.reprieve,index+1<room.count);
  assert.equal(view.sharedFinish,index+1===room.count);
  advanceMoreLess(room,noop);
 }
 assert.equal(room.phase,'finished');
 assert.equal(room.index,room.count-1,'the reprieve never silently adds extra rounds');
});

test('reprieves never revive eliminated players or accept another vote in a revealed round',()=>{
 const room=setup('elimination');
 startMoreLess(room,noop);
 let right=correct(room.party.question);
 for(const [index,key] of [...room.players.keys()].entries())voteMoreLess(room,key,{action:'vote',game:7,index:0,option:index===2?1-right:right},noop);
 assert.deepEqual([...room.moreLessAlive],['a','b']);
 advanceMoreLess(room,noop);
 right=correct(room.party.question);
 for(const key of ['a','b'])voteMoreLess(room,key,{action:'vote',game:7,index:1,option:1-right},noop);
 assert.equal(room.party.reprieve,true);
 assert.deepEqual([...room.moreLessAlive],['a','b']);
 assert.equal(voteMoreLess(room,'a',{action:'vote',game:7,index:1,option:right},noop)[0],409);
 advanceMoreLess(room,noop);
 assert.equal(voteMoreLess(room,'c',{action:'vote',game:7,index:2,option:0},noop)[0],403);
});

test('host can advance stalled rounds and missed votes cannot arrive after reveal',()=>{
 const room=setup('elimination');
 startMoreLess(room,noop);
 const right=correct(room.party.question);
 voteMoreLess(room,'a',{action:'vote',game:7,index:0,option:right},noop);
 advanceMoreLess(room,noop);
 assert.equal(room.moreLessAlive.size,1);
 assert.equal(voteMoreLess(room,'b',{action:'vote',game:7,index:0,option:right},noop)[0],403);
});

test('HTTP points and elimination games keep answers private and reach final results',async()=>{
 const {spawn}=await import('node:child_process');
 const {once}=await import('node:events');
 const child=spawn(process.execPath,['server.js'],{cwd:new URL('..',import.meta.url).pathname,
   env:{...process.env,PORT:'0',PUBLIC_URL:''},stdio:['ignore','pipe','pipe']});
 try {
  const [line]=await once(child.stdout,'data');
  const origin=String(line).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin);
  const request=async(path,key,data,status=200)=>{
   const response=await fetch(origin+'/api/rooms'+path,{method:data===undefined?'GET':'POST',headers:{
     'content-type':'application/json',...(key?{'x-game-key':key}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})});
   const body=response.status===204?null:await response.json();
   assert.equal(response.status,status,JSON.stringify(body));
   return body;
  };
  const created=await request('',null,{mode:'moreless',moreLessStyle:'points',category:'mixed',format:'choice',count:3,seconds:0},201);
  const base='/'+created.code;
  const keys=[];
  for(const name of ['Alex','Bailey','Charlie'])keys.push((await request(base+'/join',null,{name},201)).key);
  let state=await request(base,created.host);
  assert.equal(state.total,3);
  assert.equal(state.moreLessStyle,'points');
  await request(base+'/advance',created.host,{game:state.game,index:state.index,phase:state.phase},204);
  for(let round=0;round<3;round++) {
   state=await request(base,created.host);
   assert.equal(state.phase,'moreless-vote');
   assert.equal(state.party.correct,undefined);
   assert.equal(state.party.values,undefined);
   const q=comparisons.find(item=>item.id===state.party.id);
   const selected=q.options[correct(q)].label;
   const right=state.party.options.indexOf(selected);
   for(const key of keys)await request(base+'/party',key,{game:state.game,index:state.index,action:'vote',option:right},204);
   state=await request(base,created.host);
   assert.equal(state.phase,'moreless-reveal');
   assert.equal(state.party.correct,right);
   await request(base+'/advance',created.host,{game:state.game,index:state.index,phase:state.phase},204);
  }
  state=await request(base,created.host);
  assert.equal(state.phase,'finished');
  assert.deepEqual(state.players.map(player=>player.score),[300,300,300]);

  const eliminated=await request('',null,{mode:'moreless',moreLessStyle:'elimination',category:'mixed',format:'choice',count:5,seconds:0},201);
  const path='/'+eliminated.code;
  const players=[];
  for(const name of ['Drew','Eden','Finn'])players.push((await request(path+'/join',null,{name},201)).key);
  state=await request(path,eliminated.host);
  assert.equal(state.moreLessStyle,'elimination');
  assert.equal(state.total,5);
  await request(path+'/advance',eliminated.host,{game:state.game,index:state.index,phase:state.phase},204);
  state=await request(path,eliminated.host);
  const q=comparisons.find(item=>item.id===state.party.id);
  const right=state.party.options.indexOf(q.options[correct(q)].label);
  for(const [i,key] of players.entries())await request(path+'/party',key,{game:state.game,index:state.index,action:'vote',option:i?1-right:right},204);
  state=await request(path,eliminated.host);
  assert.equal(state.phase,'moreless-reveal');
  await request(path+'/advance',eliminated.host,{game:state.game,index:state.index,phase:state.phase},204);
  state=await request(path,eliminated.host);
  assert.equal(state.phase,'finished');
  assert.equal(state.players[0].name,'Drew');
  assert.equal(state.players[0].score,100);
 } finally { child.kill(); }
});

test('seen comparisons are avoided until their pool is exhausted',()=>{
 const room=setup();
 const last=comparisons.at(-1);
 room.moreLessDifficulty=last.difficulty<=2?'easy':last.difficulty<=4?'medium':'hard';
 for(const q of comparisons.slice(0,-1))room.seen.add(questionHistoryId('moreless:'+q.id));
 startMoreLess(room,noop);
 assert.equal(room.party.question.id,comparisons.at(-1).id);
 assert.equal(publicMoreLess(room,'a').historyId,questionHistoryId('moreless:'+comparisons.at(-1).id));
});

test('a rested comparison is a real one, and leaves the game without leaving its pack', () => {
  assert.equal(new Set(restedComparisons).size, restedComparisons.length);
  for (const id of restedComparisons) assert.ok(authoredComparisons.some(row => row.id === id), id);
  assert.equal(comparisons.length, authoredComparisons.length - restedComparisons.length);
  assert.ok(comparisons.length >= 300);
});
