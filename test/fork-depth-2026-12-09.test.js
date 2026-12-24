import assert from 'node:assert/strict';
import test from 'node:test';
import * as depth from '../fork-depth-2026-12-09.js';
import {familyForkGoodCards, familyForkBadCards, startForkRound, advanceFork, submitFork} from '../fork-game.js';
import {afterDarkGood, afterDarkBad} from '../fork-after-dark.js';
import {forkSentenceDecks} from '../fork-sentence-cards.js';
import {forkSentence} from '../public/fork-cards.js';
import {textSafetyIssue} from '../content-safety.js';
import {factsCheckedOn} from '../public/content-date.js';

// Fork in the Tracks depth pack (9 December 2026). Each round deals two
// helpful hands (12 cards) and one nuisance hand (6 cards).
const GOOD_PER_ROUND = 12;
const BAD_PER_ROUND = 6;

const editions = [
  {name:'Family', afterDark:false, good:familyForkGoodCards, bad:familyForkBadCards, code:'f',
    packs:[[depth.forkDepth9FamilyGoodEntries, depth.forkDepth9FamilyGood, 100, 200], [depth.forkDepth9FamilyBadEntries, depth.forkDepth9FamilyBad, 50, 200]],
    floors:[300, 250]},
  {name:'After Hours', afterDark:true, good:afterDarkGood, bad:afterDarkBad, code:'a',
    packs:[[depth.forkDepth9AfterHoursGoodEntries, depth.forkDepth9AfterHoursGood, 72, 200], [depth.forkDepth9AfterHoursBadEntries, depth.forkDepth9AfterHoursBad, 40, 200]],
    floors:[272, 240]},
];

const normal = text => text.normalize('NFKC').toLocaleLowerCase('en-GB').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const stop = new Set(('a an the of to in on for with and or at by from your you is it its that who which every all one only his her ' +
  'their them this into up out be has have are was just very what as than when after before about no not ever over').split(' '));
const stem = word => word.replace(/ies$/, 'y').replace(/(?:es|s)$/, '').replace(/(?:ing|ed)$/, '');
const words = text => new Set(normal(text).split(' ').filter(word => word && !stop.has(word)).map(stem));
const overlap = (x, y) => { let shared = 0; for (const word of x) if (y.has(word)) shared++; return shared / ((x.size + y.size - shared) || 1); };

test('the helpful decks last at least four five-round games, and no deck can shrink', () => {
  for (const edition of editions) {
    const [goodFloor, badFloor] = edition.floors;
    assert.ok(edition.good.length >= goodFloor, `${edition.name} helpful: ${edition.good.length}`);
    assert.ok(edition.bad.length >= badFloor, `${edition.name} nuisance: ${edition.bad.length}`);
    // Five-round games before any helpful card can come back.
    assert.ok(Math.floor(edition.good.length / GOOD_PER_ROUND / 5) >= 4, edition.name);
    assert.ok(edition.bad.length / BAD_PER_ROUND >= edition.good.length / GOOD_PER_ROUND, 'nuisance cards outlast helpful cards');
  }
});

test('ids are stable and unique, and every card enters its live deck exactly once, after the earlier cards', () => {
  const ids = new Set();
  for (const edition of editions) {
    for (const [index, [entries, texts, size, before]] of edition.packs.entries()) {
      const live = index === 0 ? edition.good : edition.bad;
      const code = edition.code + 'gb'[index];
      assert.ok(Object.isFrozen(entries) && Object.isFrozen(texts) && Object.isFrozen(live));
      assert.equal(entries.length, size);
      assert.deepEqual(entries.map(entry => entry.text), [...texts]);
      assert.deepEqual(live.slice(before, before + size), [...texts], 'appended after the first 200, in order');
      entries.forEach((entry, at) => {
        assert.equal(entry.id, `fw-${code}-${String(at + 1).padStart(3, '0')}`, 'ids are appended in order, never renumbered');
        assert.ok(!ids.has(entry.id), entry.id);
        ids.add(entry.id);
        assert.equal(live.filter(card => card === entry.text).length, 1, entry.text);
      });
    }
  }
});

test('no repeats or near-duplicates within an edition, and the editions never share a card', () => {
  const family = [...familyForkGoodCards, ...familyForkBadCards];
  const adult = [...afterDarkGood, ...afterDarkBad];
  for (const [name, bank] of [['Family', family], ['After Hours', adult]]) {
    assert.equal(new Set(bank.map(normal)).size, bank.length, name + ' has a repeated card');
  }
  const familyKeys = new Set(family.map(normal));
  for (const card of adult) assert.ok(!familyKeys.has(normal(card)), 'in both editions: ' + card);
  // Two cards sharing half their content words are almost always one idea twice.
  const all = [...family, ...adult].map(text => [text, words(text)]);
  const added = new Set(editions.flatMap(edition => edition.packs.flatMap(([, texts]) => [...texts])));
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      if (!added.has(all[i][0]) && !added.has(all[j][0])) continue;
      assert.ok(overlap(all[i][1], all[j][1]) < 0.5, `near-duplicate: "${all[i][0]}" / "${all[j][0]}"`);
    }
  }
});

test('every new card reads correctly in the TV sentence, fits a 320px phone and suits its edition', () => {
  const adultThemes = /\b(?:pints?|wine|hangover|vap\w*|divorce|hitman|funeral|crematorium|drunk|sober|prosecco|exes|ex|stag|hen-do|overdraft|bodies|pub|wake|redundancy)\b/i;
  for (const edition of editions) {
    for (const [index, [, texts]] of edition.packs.entries()) {
      for (const card of texts) {
        assert.equal(card, card.trim());
        assert.ok(card.length >= 8 && card.length <= 64, 'length: ' + card);
        assert.doesNotMatch(card, /[,;:"'<>]/, 'no internal list punctuation, straight quotes or markup: ' + card);
        assert.doesNotMatch(card, /[.!?…]$/, 'no closing punctuation mid-sentence: ' + card);
        assert.doesNotMatch(card, / {2}/, card);
        if (!/^\p{Lu}/u.test(card)) assert.match(card, /^(?:a|an|the|your) /, 'a noun phrase the trolley can hit: ' + card);
        if (!edition.afterDark || index === 0) assert.match(card, /^\p{Ll}/u, 'only After Hours villains are named: ' + card);
        assert.equal(textSafetyIssue(card, {family:!edition.afterDark}), undefined, card);
        if (!edition.afterDark) assert.doesNotMatch(card, adultThemes, 'the Family pack stays family: ' + card);
        const sentence = forkSentence([card, card, card], 'A');
        assert.equal((sentence.match(/,/g) ?? []).length, 3, sentence);
        assert.equal((sentence.match(/\./g) ?? []).length, 1, sentence);
      }
    }
  }
});

test('each sentence position exhausts its unused cards before any card repeats',()=>{
  for(const edition of editions){
    const keys=['one','two','three','four'];
    const deck=forkSentenceDecks[edition.afterDark?'afterDark':'family'];
    const slotNames=['opening','continuation','twist'];
    const selected=Object.fromEntries(slotNames.map(slot=>[slot,deck[slot].slice(0,18)]));
    const room={mode:'tracks',afterDark:edition.afterDark,game:1,index:0,count:3,host:'tv',phase:'lobby',
      players:new Map(keys.map((key,index)=>[key,{id:'p'+index,name:'Player '+index,score:0,wins:0}])),
      lastSeen:new Map(keys.map(key=>[key,Date.now()])),liveConnections:new Map(),teams:[{id:0},{id:1}],
      forkUsed:Object.fromEntries(slotNames.map(slot=>[slot,new Set(deck[slot].filter(card=>!selected[slot].includes(card)))]))};
    const dealt=Object.fromEntries(slotNames.map(slot=>[slot,[]]));
    const quiet=()=>{};
    try{
      startForkRound(room,quiet);
      for(let round=0;round<3;round++){
        advanceFork(room,quiet); // everyone is in place
        for(let step=0;step<3;step++){
          const slot=slotNames[step];
          dealt[slot].push(...room.party.hands.flat());
          advanceFork(room,quiet);
          advanceFork(room,quiet); // Track A's prompt, then Track B's
          advanceFork(room,quiet);
        }
        assert.deepEqual(submitFork(room,room.party.driverKey,{action:'judge',index:room.index,track:0},quiet),[204]);
        advanceFork(room,quiet);
      }
    }finally{clearTimeout(room.forkTimer);}
    for(const slot of slotNames){
      assert.equal(dealt[slot].length,18,edition.name+' '+slot+' cards dealt');
      assert.equal(new Set(dealt[slot]).size,18,edition.name+' '+slot+' no repeats');
      for(const card of dealt[slot]) assert.ok(selected[slot].includes(card),edition.name+' '+slot+' drew outside its unused pool: '+card);
    }
  }
});

test('this creative pack does not move the fact-check date', () => {
  assert.equal(factsCheckedOn, '2026-12-23');
});
