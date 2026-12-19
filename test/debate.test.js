import test from 'node:test';
import assert from 'node:assert/strict';
import {startDebate,voteDebate,advanceDebate,publicDebate,expireDebate,drawDebateScenario,debatePlan,DEBATE_TWICE_UP_TO} from '../debate.js';
import {maximumPlayers,capacityError} from '../public/game-config.js';
import {stopDeadline} from '../room-clock.js';
import {debateScenarios} from '../debate-scenarios.js';
import {afterHoursDebates} from '../after-hours.js';
import {debateView} from '../public/debate-view.js';

for(const size of [4,5,12])test('Floor Time rotates both speaking positions for '+size+' players',()=>{
 const keys=Array.from({length:size},(_,i)=>'seat'+i);
 const room={index:0,game:1,players:new Map(keys.map(name=>[name,{name,score:0,wins:0}])),
   lastSeen:new Map(keys.map(k=>[k,Date.now()])),seen:new Set()};
 const publish=()=>{};
 const ballot=(key,option,extra={})=>voteDebate(room,key,{action:'vote',index:room.index,game:1,option,...extra},publish)[0];
 const positions=[[],[]];
 const topics=new Set();
 try{
   startDebate(room,publish);
   for(let i=0;i<size;i++){
     const p=room.party;
     topics.add(p.scenario.id);
     const snapshot=publicDebate(room,'host');
     assert.deepEqual(snapshot.topic,[p.scenario.premise,...p.scenario.choices]);
     assert.equal(snapshot.scenario.choices.length,2);
     assert.equal(snapshot.votes,undefined);
     p.speakers.forEach((k,side)=>positions[side].push(k));
     assert.equal(room.ends-room.opened,60000);
     room.ends=Date.now()-1;expireDebate(room,publish);
     assert.equal(room.phase,'debate-second');
     advanceDebate(room,publish);
     assert.equal(ballot(p.speakers[0],0),403);
     const jury=keys.filter(k=>!p.speakers.includes(k));
     assert.equal(ballot(jury[0],2),400);
     assert.equal(ballot(jury[0],1,{index:i-1}),409);
     const before=room.players.get(p.speakers[0]).score;
     jury.forEach((k,j)=>{
       const side=size===12?(j<8?0:1):j%2;
       assert.equal(ballot(k,side),204);
       if(j===0){
         assert.equal(ballot(k,side),409);
         assert.equal(publicDebate(room,'host').counts,undefined);
       }
     });
     assert.equal(room.phase,'debate-reveal');
     assert.equal(room.players.get(p.speakers[0]).score-before,size===12?6:size%2);
     advanceDebate(room,publish);
   }
   assert.equal(room.phase,'finished');
   for(const side of positions)assert.deepEqual(side.sort(),[...keys].sort());
   assert.equal(topics.size,size);
 }finally{stopDeadline(room);}
});

// Big groups (19 December 2026): up to 30, everyone speaks once above twelve; an odd group's returning speaker is
// a guest whose side cannot score, so every player has exactly one speech that can.
for(const size of [13,29,30])test('Floor Time gives each of '+size+' players one scoring speech',()=>{
 assert.equal(maximumPlayers('debate'),30);
 assert.match(capacityError('debate','individual',31),/Floor Time supports up to 30 players; this room has 31/);
 const keys=Array.from({length:size},(_,i)=>'seat'+i);
 const room={index:0,game:1,players:new Map(keys.map(name=>[name,{name,score:0,wins:0}])),
   lastSeen:new Map(keys.map(k=>[k,Date.now()])),seen:new Set()};
 const publish=()=>{};
 const scoring=new Map(keys.map(k=>[k,0]));
 const guests=[];
 try{
   startDebate(room,publish);
   assert.equal(room.count,Math.ceil(size/2),'half as many debates as players');
   for(let i=0;i<room.count;i++){
     const p=room.party;
     p.speakers.forEach((k,side)=>{ if(p.guest===side) guests.push(k); else scoring.set(k,scoring.get(k)+1); });
     advanceDebate(room,publish); advanceDebate(room,publish);
     assert.equal(room.phase,'debate-vote');
     // Everyone in the audience backs the guest (if any), else the first speaker.
     const backed=p.guest ?? 0;
     for(const k of keys.filter(k=>!p.speakers.includes(k)))voteDebate(room,k,{action:'vote',index:room.index,game:1,option:backed},publish);
     assert.equal(room.phase,'debate-reveal');
     const winner=room.players.get(p.speakers[backed]);
     if(p.guest===backed){
       assert.equal(publicDebate(room,'host').guest,1);
       assert.match(debateView({...room,party:publicDebate(room,'host'),phase:room.phase,index:room.index,total:room.count,players:[]},{host:true,canControl:true,escape:String,icons:()=>''}),/guest speaker, no points/);
     }
     advanceDebate(room,publish);
     if(p.guest===backed)assert.equal(winner.wins,1,'a guest win adds nothing to the earlier speech');
   }
   assert.equal(room.phase,'finished');
   assert.deepEqual([...scoring.values()].filter(n=>n!==1),[],'exactly one scoring speech each');
   assert.equal(guests.length,size%2);
 }finally{stopDeadline(room);}
});

test('the speaking plan: twice each up to twelve, once each above',()=>{
 assert.equal(DEBATE_TWICE_UP_TO,12);
 assert.deepEqual(debatePlan(12).order.length,12);
 assert.deepEqual(debatePlan(13),{order:[0,2,4,6,8,10,12],guestAt:12});
 assert.deepEqual(debatePlan(30).order.length,15);
 assert.equal(debatePlan(30).guestAt,-1);
});

const pairId = ({id,choices}) => id+'|'+[...choices].sort().join('|');

test('the requested everyday arguments retain their exact two sides and remember a complete matchup',()=>{
 for(const id of ['dinner-pizza-burger','takeaway-mcdonalds-kfc','closed-door-on-off']){
   const expected=debateScenarios.find(s=>s.id===id);
   assert.ok(expected,id);
   assert.equal(expected.choices.length,2);
   const seen=new Set(),played=new Set(debateScenarios.filter(s=>s.id!==id).map(s=>s.id));
   const drawn=drawDebateScenario(seen,played);
   assert.equal(drawn.id,id);
   assert.deepEqual([...drawn.choices].sort(),[...expected.choices].sort());
   assert.ok(seen.has(drawn.historyId));
   assert.ok(played.has(id));
 }
});

test('every situation has a distinct premise and two to five distinct, displayable choices',()=>{
 const ids=new Set(), premises=new Set();
 for(const {id,premise,choices} of debateScenarios){
   assert.match(id,/^[a-z0-9-]+$/);
   assert.ok(!ids.has(id)&&!premises.has(premise)); ids.add(id); premises.add(premise);
   assert.match(premise,/\?$/);
   assert.ok(premise.length>=30&&premise.length<=120,premise);
   assert.ok(choices.length>=2&&choices.length<=5,premise);
   assert.equal(new Set(choices.map(s=>s.trim().toLowerCase())).size,choices.length);
   assert.ok(choices.every(choice=>choice===choice.trim()&&choice.length>0&&choice.length<=44));
 }
});

test('repeat games in the same room exhaust all distinct matchups before recycling; old history remains bounded',()=>{
 const seen=new Set(['other game entry']), used=new Set();
 const capacity=debateScenarios.reduce((n,s)=>n+s.choices.length*(s.choices.length-1)/2,0);
 let played;
 for(let turn=0;turn<capacity;turn++){
   if(turn%12===0)played=new Set();
   const scenario=drawDebateScenario(seen,played);
   assert.equal(played.size,turn%12+1,'a situation appeared twice in one game');
   assert.equal(scenario.choices.length,2);
   assert.notEqual(scenario.choices[0],scenario.choices[1]);
   assert.ok(!used.has(pairId(scenario)),'repeated an existing matchup');
   used.add(pairId(scenario));
 }
 assert.equal(used.size,capacity);
 const size=seen.size;
 const previous=[...used].at(-1);
 const next=drawDebateScenario(seen,new Set());
 assert.notEqual(pairId(next),previous);
 assert.equal(seen.size,size);
 assert.ok(seen.has('other game entry'));
});

test('legacy dated topics count as played scenes and matchups when a room continues',()=>{
 const scenario=debateScenarios.find(s=>s.id==='long-weekend');
 const seen=new Set(['debate:'+scenario.legacy]);
 const others=debateScenarios.filter(s=>s!==scenario);
 const next=drawDebateScenario(seen,new Set());
 assert.notEqual(next.id,scenario.id);
 const constrained=drawDebateScenario(seen,new Set(others.map(s=>s.id)));
 assert.equal(constrained.id,scenario.id);
 assert.notEqual(pairId(constrained),pairId({id:scenario.id,choices:scenario.choices.slice(0,2)}));
 const oldParty={type:'debate',topic:['One free ticket','A concert','A cup final'],speakers:['a','b'],votes:new Map()};
 const snapshot=publicDebate({party:oldParty,players:new Map([['a',{name:'A'}],['b',{name:'B'}]])},'a');
 assert.deepEqual(snapshot.scenario,{premise:'One free ticket',choices:['A concert','A cup final']});
 assert.deepEqual(snapshot.topic,oldParty.topic);
});

test('TV, each speaker, the jury and its locked phones receive the right presentation',()=>{
 const topic=['Where should your family go?','A theme park','A beach house'];
 const speakers=['Alex','Morgan'];
 const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const view=(host,phase,mySide,locked=false,old=false)=>debateView({
   party:{...(old?{topic}:{scenario:{id:'long-weekend',premise:topic[0],choices:topic.slice(1)}}),
     speakers,mySide,locked,voted:1,counts:phase==='debate-reveal'?[2,0]:undefined},
   phase,index:0,total:4,
 },{host,escape});
 for(const old of [false,true]){
   const tv=view(true,'debate-first',-1,false,old);
   for(const text of [...topic,...speakers])assert.ok(tv.includes(text));
   const waiting=view(false,'debate-first',1,false,old);
   assert.match(waiting,/Your side|Prepare your case/);
   assert.match(waiting,/A beach house/);
   assert.ok(!waiting.includes('A theme park')&&!waiting.includes('data-action="advance"'));
   const listening=view(false,'debate-second',-1,false,old);
   assert.match(listening,/A beach house/);
   assert.ok(!listening.includes('A theme park'));
   assert.match(view(false,'debate-first',0,false,old),/Make the case for your side/);
   const ballot=view(false,'debate-vote',-1,false,old);
   assert.equal((ballot.match(/data-action="debate-vote"/g)??[]).length,2);
   assert.ok(!view(false,'debate-vote',0,false,old).includes('data-action="debate-vote"'));
   const locked=view(false,'debate-vote',-1,true,old);
   assert.match(locked,/Vote locked/);
   assert.ok(!locked.includes('data-action="debate-vote"'));
   assert.match(view(false,'debate-reveal',1,false,old),/Alex wins 2 points/);
 }
});

test('After Hours debates follow the same rules and are never mixed with the family debates',()=>{
 const familyIds=new Set(debateScenarios.map(s=>s.id)), familyPremises=new Set(debateScenarios.map(s=>s.premise));
 const ids=new Set(), premises=new Set();
 assert.ok(afterHoursDebates.length>=24,'enough grown-up debates for several games');
 for(const {id,premise,choices} of afterHoursDebates){
   assert.match(id,/^ah-[a-z0-9-]+$/,'After Hours ids stay apart from family ids in a room’s history');
   assert.ok(!familyIds.has(id)&&!familyPremises.has(premise));
   assert.ok(!ids.has(id)&&!premises.has(premise)); ids.add(id); premises.add(premise);
   assert.match(premise,/\?$/);
   assert.ok(premise.length>=30&&premise.length<=120,premise);
   assert.ok(choices.length>=2&&choices.length<=5,premise);
   assert.equal(new Set(choices.map(c=>c.trim().toLowerCase())).size,choices.length);
   assert.ok(choices.every(choice=>choice===choice.trim()&&choice.length>0&&choice.length<=44));
 }
 const seen=new Set();
 for(let game=0;game<6;game++){
   const played=new Set();
   for(let turn=0;turn<12;turn++){
     const adult=drawDebateScenario(seen,played,true);
     assert.ok(ids.has(adult.id),'an After Hours room only draws After Hours debates');
   }
   const family=drawDebateScenario(seen,new Set(),false);
   assert.ok(familyIds.has(family.id),'a family room never draws an After Hours debate');
 }
});
