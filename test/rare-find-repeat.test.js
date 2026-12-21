import assert from 'node:assert/strict';
import test from 'node:test';
import {answerMapFor, normaliseRare, panelBank, rareFindBank, selectRarePrompt} from '../rare-find-bank.js';
import {startRareRound, publicRare, submitRare, advanceRare} from '../rare-find.js';

const quiet = () => {};
const find = id => rareFindBank.find(p=>p.id===id);

test('Rare Find keeps currency, negative signs, percentages and musical accidentals distinct', () => {
  for (const [id, accepted, review] of [
    ['natural-notes', ['A','C!'], ['C#','F♭','B♯','D＃']],
    ['uk-everyday-coins', ['£ 2','£1 coin','2 pence'], ['$2','€2','2','£2p','£20p']],
    ['bank-of-england-note-values-2026', ['£ 20','Fiver'], ['€20','$10']],
    ['ecb-euro-banknote-values', ['€50','Five euros'], ['£50','$10']],
    ['square-numbers-to-one-hundred', ['4','SIXTY FOUR!'], ['−4','- 4','–4','4%','€4']],
  ]) {
    const map=answerMapFor(find(id));
    for (const text of accepted) assert.ok(map.has(normaliseRare(text)),text);
    for (const text of review) assert.ok(!map.has(normaliseRare(text)),text);
  }
});

test('unrecognised lookalikes need a TV decision, stay private and cannot dilute an accepted answer', () => {
  const players = new Map(['a','b','c'].map(id=>[id,{id,name:id,score:0,wins:0,misses:0,streak:0,bestStreak:0}]));
  const room = {mode:'rare',rareScoring:'room',host:'tv',index:0,count:3,players,
    lastSeen:new Map([...players.keys()].map(id=>[id,Date.now()])), liveConnections:new Map(),
    seen:new Set(rareFindBank.filter(p=>p.id!=='uk-everyday-coins').map(p=>p.historyId))};
  startRareRound(room,quiet);
  for(const [key,text] of [['a','£2'],['b','$2'],['c','€2']]) {
    assert.deepEqual(submitRare(room,key,{action:'write',index:0,text},quiet),[204]);
  }
  assert.equal(room.phase,'rare-review');
  assert.equal(publicRare(room,'a').reviews,undefined);
  const reviews=publicRare(room,'tv').reviews;
  assert.deepEqual(reviews.map(r=>r.answer),['$2','€2']);
  for(const row of reviews) {
    const data={action:'review',token:row.token,index:0,decision:'reject'};
    assert.equal(submitRare(room,'b',data,quiet)[0],403);
    assert.deepEqual(submitRare(room,'tv',data,quiet),[204]);
  }
  advanceRare(room,quiet);
  assert.deepEqual([...players.values()].map(p=>p.score),[200,0,0]);
  assert.equal(publicRare(room,'tv').audit.length,2);
  assert.equal(publicRare(room,'a').audit,undefined);
});

test('Rare Find recycles the oldest room or panel material across rematches and both generations of IDs', () => {
  for(const [rareScoring,bank] of [['room',rareFindBank],['panel',panelBank]]) {
    const seen=new Set(bank.map((q,i)=>i%2?q.historyId:'rarefind:'+q.id));
    // The older reference to the first prompt should not win over a more recent sighting.
    seen.add(bank[0].historyId);
    const room={seen,index:0,rareScoring};
    for(let i=1;i<=bank.length+2;i++) {
      startRareRound(room,quiet);
      assert.equal(room.party.prompt.id,bank[i%bank.length].id);
    }
  }
});

test('a fresh room round varies category unless it would require recycling a prompt', () => {
  const played = new Set(['solar-planets']);
  const remaining = new Set(['solar-inner','uk-countries']);
  const seen = new Set(rareFindBank.filter(q=>!remaining.has(q.id)).map(q=>q.historyId));
  assert.equal(selectRarePrompt(seen,'room',played).id,'uk-countries');
  seen.add(find('uk-countries').historyId);
  assert.equal(selectRarePrompt(seen,'room',played).id,'solar-inner');
});
