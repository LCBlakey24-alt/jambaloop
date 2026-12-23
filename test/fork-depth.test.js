import assert from 'node:assert/strict';
import test from 'node:test';
import * as depth from '../fork-depth-2026-11-30.js';
import {startForkRound, advanceFork, submitFork, publicFork, familyForkGoodCards, familyForkBadCards} from '../fork-game.js';
import {forkSentenceDecks, forkSentenceStages, forkSentence, validateForkSentenceDecks} from '../fork-sentence-cards.js';
import {textSafetyIssue} from '../content-safety.js';

const PLAYERS = 12;
const STAGES = ['opening','continuation','twist'];
const editions = [
  {name:'Family', afterDark:false, key:'family'},
  {name:'After Hours', afterDark:true, key:'afterDark'},
];
function roomFor(afterDark, size=PLAYERS) {
  const keys=Array.from({length:size},(_,i)=>'key-'+i);
  return {mode:'tracks',afterDark,game:1,index:0,count:size,host:'tv',phase:'lobby',
    players:new Map(keys.map((key,i)=>[key,{id:'p'+i,name:'Player '+i,score:0,wins:0}])),
    lastSeen:new Map(keys.map(key=>[key,Date.now()])),liveConnections:new Map(),
    teams:[{id:0,name:'One'},{id:1,name:'Two'}]};
}
const quiet=()=>{};

test('the archived November depth pack remains immutable and retains its stable inventory',()=>{
  assert.equal(depth.forkDepthFamilyGood.length,50);
  assert.equal(depth.forkDepthFamilyBad.length,32);
  assert.equal(depth.forkDepthAfterHoursGood.length,66);
  assert.equal(depth.forkDepthAfterHoursBad.length,33);
  for(const entries of [depth.forkDepthFamilyGoodEntries,depth.forkDepthFamilyBadEntries,
    depth.forkDepthAfterHoursGoodEntries,depth.forkDepthAfterHoursBadEntries]) {
    assert.ok(Object.isFrozen(entries));
    assert.ok(entries.every(entry=>Object.isFrozen(entry)&&entry.id&&entry.text));
  }
});

test('both live editions contain 800 unique cards per sentence position with no crossover',()=>{
  assert.deepEqual(validateForkSentenceDecks(),[]);
  const family=new Set(Object.values(forkSentenceDecks.family).flat());
  const adult=new Set(Object.values(forkSentenceDecks.afterDark).flat());
  assert.equal(family.size,2400);
  assert.equal(adult.size,2400);
  for(const card of adult) assert.ok(!family.has(card),card);
  for(const card of family) assert.equal(textSafetyIssue(card,{family:true}),undefined,card);
  for(const card of adult) assert.equal(textSafetyIssue(card,{family:false}),undefined,card);
});

test('a complete 12-player game uses all three sentence stages, protects hands and never repeats a tile',()=>{
  for(const edition of editions) {
    const room=roomFor(edition.afterDark);
    const own=forkSentenceDecks[edition.key];
    const other=forkSentenceDecks[edition.afterDark?'family':'afterDark'];
    const dealt=Object.fromEntries(STAGES.map(stage=>[stage,[]]));
    try {
      startForkRound(room,quiet);
      for(let round=0;round<room.count;round++) {
        assert.equal(room.index,round);
        assert.equal(room.phase,'party-teams','each round opens with the teams');
        assert.equal(advanceFork(room,quiet),true);
        for(let step=0;step<forkSentenceStages.length;step++) {
          const kind=STAGES[step];
          assert.equal(room.phase,'party-build');
          assert.equal(room.party.step,step);
          const [handA,handB]=room.party.hands;
          assert.equal(handA.length,3);
          assert.equal(handB.length,3);
          dealt[kind].push(...handA,...handB);
          for(const card of [...handA,...handB]) {
            assert.ok(own[kind].includes(card),edition.name+' '+kind+' from correct bank');
            assert.ok(!Object.values(other).some(bank=>bank.includes(card)),'no cross-edition leak');
          }
          for(const key of [room.host,room.party.driverKey]) {
            const view=publicFork(room,key);
            assert.equal(view.hand,undefined);
            const wire=JSON.stringify(view);
            for(const card of [...handA,...handB]) assert.ok(!wire.includes(card),'unplayed cards stay private');
          }
          for(const [key,player] of room.players) {
            if(key===room.party.driverKey) continue;
            const view=publicFork(room,key);
            assert.deepEqual(view.hand,room.party.hands[player.team]);
            const wire=JSON.stringify(view);
            for(const card of room.party.hands[1-player.team]) assert.ok(!wire.includes(card),'rival hand stays private');
          }
          assert.equal(advanceFork(room,quiet),true);
          assert.equal(room.phase,'party-placed');
          assert.equal(advanceFork(room,quiet),true);
          assert.equal(room.phase,'party-placed','then Track B has the TV to itself');
          assert.equal(advanceFork(room,quiet),true);
        }
        assert.equal(room.phase,'party-judge');
        for(const [index,cards] of room.party.placements.entries()) {
          assert.equal(cards.length,3);
          const sentence=forkSentence(cards,'AB'[index]);
          assert.ok(sentence.startsWith('Track ') && sentence.includes(', but its ') && sentence.includes(', although the ') && sentence.endsWith('.'));
          assert.equal(sentence.split('.').length,2);
        }
        assert.deepEqual(submitFork(room,room.party.driverKey,{action:'judge',index:room.index,track:0},quiet),[204]);
        assert.equal(advanceFork(room,quiet),true);
      }
      assert.equal(room.phase,'finished');
    } finally {clearTimeout(room.forkTimer);}
    for(const stage of STAGES) {
      assert.equal(dealt[stage].length,PLAYERS*6);
      assert.equal(new Set(dealt[stage]).size,PLAYERS*6,edition.name+' '+stage+' repeats in one game');
    }
  }
});

test('a stage recycles only when fewer than six unseen tiles remain',()=>{
  const room=roomFor(false,4);
  const bank=forkSentenceDecks.family.opening;
  const fresh=bank.slice(-6);
  room.forkUsed={opening:new Set(bank.slice(0,-6))};
  try {
    startForkRound(room,quiet);
    assert.deepEqual(new Set(room.party.hands.flat()),new Set(fresh));
    advanceFork(room,quiet);
    for(let step=0;step<3;step++) {
      advanceFork(room,quiet); advanceFork(room,quiet); advanceFork(room,quiet);
    }
    assert.equal(room.phase,'party-judge');
    submitFork(room,room.party.driverKey,{action:'judge',index:0,track:0},quiet);
    advanceFork(room,quiet);
    assert.equal(room.index,1);
    assert.equal(room.forkUsed.opening.size,6,'the exhausted stage starts a fresh cycle with one new deal');
    assert.equal(room.party.step,0);
    assert.equal(room.party.hands.flat().length,6);
    assert.equal(new Set(room.party.hands.flat()).size,6);
  } finally {clearTimeout(room.forkTimer);}
});


test('the last two unseen cards are dealt before a cycle restarts',()=>{
  const room=roomFor(false,4);
  const bank=forkSentenceDecks.family.opening;
  room.forkUsed={opening:new Set(bank.slice(0,-2))};
  startForkRound(room,quiet);
  const offered=room.party.hands.flat();
  assert.equal(new Set(offered).size,6);
  assert.ok(bank.slice(-2).every(card=>offered.includes(card)));
});

test('a restored older round keeps its original grammar until the Driver changes',async()=>{
  const {afterDarkGood,afterDarkBad}=await import('../fork-after-dark.js');
  for (const afterDark of [false,true]) {
    const room=roomFor(afterDark,4);
    const good=afterDark?afterDarkGood:familyForkGoodCards;
    const bad=afterDark?afterDarkBad:familyForkBadCards;
    startForkRound(room,quiet);
    delete room.party.sentenceChain;
    room.party.hands=[good.slice(0,3),good.slice(3,6)];
    room.forkUsed={good:new Set(good.slice(0,6)),bad:new Set()};
    try {
      advanceFork(room,quiet);
      for (const bank of [good,bad,good]) {
        assert.equal(publicFork(room,room.host).sentenceChain,false);
        assert.ok(room.party.hands.flat().every(card=>bank.includes(card)));
        advanceFork(room,quiet);
        advanceFork(room,quiet);
        advanceFork(room,quiet);
      }
      assert.equal(room.phase,'party-judge');
      submitFork(room,room.party.driverKey,{action:'judge',index:0,track:0},quiet);
      advanceFork(room,quiet);
      assert.equal(publicFork(room,room.host).sentenceChain,true);
      assert.equal(publicFork(room,room.host).stage,null,'no step yet while the new teams find their seats');
      advanceFork(room,quiet);
      assert.equal(publicFork(room,room.host).stage.kind,'opening');
    } finally {clearTimeout(room.forkTimer);}
  }
});
