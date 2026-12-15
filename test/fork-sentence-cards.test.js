import assert from 'node:assert/strict';
import test from 'node:test';
import {forkSentenceDecks, forkSentenceStages, forkSentence, validateForkSentenceDecks} from '../fork-sentence-cards.js';

test('each Fork in the Tracks edition has 800 unique cards for every sentence position',()=>{
  assert.deepEqual(validateForkSentenceDecks(),[]);
  for(const edition of Object.values(forkSentenceDecks)){
    assert.deepEqual(Object.fromEntries(Object.entries(edition).map(([slot,cards])=>[slot,cards.length])),
      {opening:800,continuation:800,twist:800});
    for(const cards of Object.values(edition)) assert.equal(new Set(cards).size,cards.length);
  }
});

test('all three positions use fixed grammatical connectors and assemble as one sentence',()=>{
  assert.deepEqual(forkSentenceStages.map(stage=>stage.kind),['opening','continuation','twist']);
  for(const edition of Object.values(forkSentenceDecks)){
    const {opening,continuation,twist}=edition;
    const samples=[0,1,7,19,39,79,159,319,639,799];
    for(const a of samples) for(const b of samples) for(const c of samples){
      const sentence=forkSentence([opening[a],continuation[b],twist[c]],'A');
      assert.match(sentence,/^Track A: A .+, but its .+, although the .+\.$/);
      assert.equal((sentence.match(/\./g)||[]).length,1);
      assert.doesNotMatch(sentence,/[!?]{2,}/);
    }
  }
});

test('a malformed or incomplete sentence cannot be assembled',()=>{
  assert.throws(()=>forkSentence(['opening','continuation'], 'A'),TypeError);
  assert.throws(()=>forkSentence(['opening',null,'twist'], 'B'),TypeError);
  assert.throws(()=>forkSentence(['A complete opening clause','; however, a broken continuation',' , although a final twist'], 'A'),TypeError);
});
