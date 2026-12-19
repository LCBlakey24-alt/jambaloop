import assert from 'node:assert/strict';
import test from 'node:test';
import {startParty,publicParty,submitParty} from '../party-games.js';
import {encodeRoom,decodeRoom} from '../room-handover.js';
import {triviaFactId} from '../related-trivia-facts.js';

const quiet=()=>{};
function makeRoom(mode) {
  const keys=['a','b','c','d'];
  return {mode,game:1,index:0,count:3,host:'tv',potatoSeconds:0,seen:new Set(),
    players:new Map(keys.map(id=>[id,{id,name:id,score:0}])),
    lastSeen:new Map(keys.map(id=>[id,Date.now()])),liveConnections:new Map()};
}
function restore(room) {
  const copy=encodeRoom(room);
  assert.deepEqual(copy.skipped,[]);
  const restored=decodeRoom(copy.data,copy.images);
  restored.liveConnections=new Map();
  return restored;
}

test('Spot the Bluff cycles roles and changes hint shapes across rematches and room restore', () => {
  for(const afterDark of [false,true]) {
    let room={...makeRoom('bluff'),afterDark};
    let previous,previousHint;
    for(let cycle=0; cycle<4; cycle++) {
      const roles=new Set();
      for(let i=0;i<room.players.size;i++) {
        room.index=i;
        startParty(room,quiet);
        const liar=room.party.liar;
        const own=publicParty(room,liar);
        assert.notEqual(liar,previous);
        assert.ok(own.hint);
        assert.notEqual(own.hint,previousHint);
        assert.equal(own.prompt,undefined);
        assert.equal(publicParty(room,'tv').hint,undefined);
        roles.add(liar);
        previous=liar;
        previousHint=own.hint;
      }
      assert.equal(roles.size,room.players.size);
      room=restore(room);
    }
  }
});

test('Hot Potato uses a bounded queue, deals fresh questions after restore and passes only on a correct answer', () => {
  let room=makeRoom('potato');
  startParty(room,quiet);
  const dealt=new Set();
  assert.ok(room.party.pool.length<100);
  const batchSize=room.party.pool.length+1;
  for(let i=0;i<batchSize*2+2;i++){
    if(i===batchSize-1) room=restore(room);
    const {holder,step,question}=room.party;
    const id=triviaFactId(question.prompt);
    assert.ok(!dealt.has(id),question.prompt);
    dealt.add(id);
    assert.equal(publicParty(room,'tv').question,undefined);
    assert.equal(publicParty(room,holder).question.correct,undefined);
    const input={action:'skip',game:room.game,step};
    if(i===batchSize-1) Object.assign(input,{action:'answer',option:question.correct});
    if(i===batchSize) Object.assign(input,{action:'answer',option:(question.correct+1)%question.options.length});
    assert.deepEqual(submitParty(room,holder,input,quiet),[204]);
    if(i===batchSize-1) assert.notEqual(room.party.holder,holder);
    else assert.equal(room.party.holder,holder);
    assert.equal(submitParty(room,holder,input,quiet)[0],409);
  }
  assert.equal(room.party.passes,1);
});
