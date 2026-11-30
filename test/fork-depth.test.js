import assert from 'node:assert/strict';
import test from 'node:test';
import * as depth from '../fork-depth-2026-11-30.js';
import {familyForkGoodCards, familyForkBadCards, startForkRound, advanceFork, submitFork, publicFork} from '../fork-game.js';
import {afterDarkGood, afterDarkBad} from '../fork-after-dark.js';
import {forkSentence} from '../public/fork-cards.js';
import {textSafetyIssue} from '../content-safety.js';

// Fork in the Tracks depth pack (30 November 2026). A game has one round per
// player; each round deals two good hands (6 cards each) and one bad hand.
const PLAYERS = 12;
const GOOD_PER_ROUND = 12;
const BAD_PER_ROUND = 6;

const editions = [
  {name:'Family', afterDark:false, good:familyForkGoodCards, bad:familyForkBadCards,
    packGood:depth.forkDepthFamilyGood, packBad:depth.forkDepthFamilyBad,
    entries:[depth.forkDepthFamilyGoodEntries, depth.forkDepthFamilyBadEntries]},
  {name:'After Hours', afterDark:true, good:afterDarkGood, bad:afterDarkBad,
    packGood:depth.forkDepthAfterHoursGood, packBad:depth.forkDepthAfterHoursBad,
    entries:[depth.forkDepthAfterHoursGoodEntries, depth.forkDepthAfterHoursBadEntries]},
];

const normal = text => text.normalize('NFKC').toLocaleLowerCase('en-GB').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const stop = new Set(('a an the of to in on for with and or at by from your you is it its that who which every all one only his her ' +
  'their them this into up out be has have are was just very what as than when after before about no not ever over').split(' '));
const stem = word => word.replace(/ies$/, 'y').replace(/(?:es|s)$/, '').replace(/(?:ing|ed)$/, '');
const words = text => new Set(normal(text).split(' ').filter(word => word && !stop.has(word)).map(stem));
const overlap = (x, y) => { let shared = 0; for (const word of x) if (y.has(word)) shared++; return shared / ((x.size + y.size - shared) || 1); };

function roomFor(afterDark, size = PLAYERS) {
  const keys = Array.from({length:size}, (_, i) => `key-${i}`);
  return {
    mode:'tracks', afterDark, game:1, index:0, count:size, host:'tv', phase:'lobby',
    players:new Map(keys.map((key, i) => [key, {id:`p${i}`, name:`Player ${i}`, score:0, wins:0}])),
    lastSeen:new Map(keys.map(key => [key, Date.now()])), liveConnections:new Map(),
    teams:[{id:0, name:'One'}, {id:1, name:'Two'}],
  };
}

// Plays a whole game through the real engine, checking privacy at every deal.
function playWholeGame(edition) {
  const room = roomFor(edition.afterDark);
  const quiet = () => {};
  const dealt = {good:[], bad:[]};
  const otherBank = new Set(editions.find(other => other !== edition).good.concat(editions.find(other => other !== edition).bad));
  try {
    startForkRound(room, quiet);
    for (let round = 0; round < room.count; round++) {
      assert.equal(room.index, round);
      for (let step = 0; step < 3; step++) {
        assert.equal(room.phase, 'party-build');
        assert.equal(room.party.step, step);
        const kind = step === 1 ? 'bad' : 'good';
        const [handA, handB] = room.party.hands;
        assert.equal(handA.length, 3);
        assert.equal(handB.length, 3);
        dealt[kind].push(...handA, ...handB);
        for (const card of [...handA, ...handB]) {
          assert.ok(edition[kind].includes(card), `${edition.name} ${kind} deal came from its own bank: ${card}`);
          assert.ok(!otherBank.has(card), `${edition.name} deal never crosses editions: ${card}`);
        }
        // The TV and the Driver see neither hand; each team sees only its own.
        for (const key of [room.host, room.party.driverKey]) {
          const view = publicFork(room, key);
          assert.equal(view.hand, undefined);
          const json = JSON.stringify(view);
          for (const card of [...handA, ...handB]) assert.ok(!json.includes(card), 'unplayed card leaked to the TV or Driver: ' + card);
        }
        for (const [key, player] of room.players) {
          if (key === room.party.driverKey) continue;
          const view = publicFork(room, key);
          assert.deepEqual(view.hand, room.party.hands[player.team]);
          const json = JSON.stringify(view);
          for (const card of room.party.hands[1 - player.team]) assert.ok(!json.includes(card), 'the other team’s hand leaked: ' + card);
        }
        assert.equal(advanceFork(room, quiet), true); // lock the placement
        assert.equal(room.phase, 'party-placed');
        assert.equal(publicFork(room, room.host).hand, undefined);
        assert.equal(advanceFork(room, quiet), true); // move on from the reveal
      }
      assert.equal(room.phase, 'party-judge');
      for (const [index, cards] of room.party.placements.entries()) {
        const sentence = forkSentence(cards, 'AB'[index]);
        assert.equal(sentence, `If the trolley takes Track ${'AB'[index]}, it will hit ${cards[0]}, ${cards[1]}, and ${cards[2]}.`);
      }
      assert.deepEqual(submitFork(room, room.party.driverKey, {action:'judge', index:room.index, track:0}, quiet), [204]);
      assert.equal(advanceFork(room, quiet), true);
    }
    assert.equal(room.phase, 'finished');
  } finally {
    clearTimeout(room.forkTimer);
  }
  return dealt;
}

test('both editions have at least 180 helpful cards and nuisance cards that keep pace', () => {
  for (const edition of editions) {
    assert.ok(edition.good.length >= 180, `${edition.name} helpful: ${edition.good.length}`);
    assert.ok(edition.bad.length >= 150, `${edition.name} nuisance: ${edition.bad.length}`);
    assert.ok(edition.good.length >= PLAYERS * GOOD_PER_ROUND, 'a 12-player game never needs to recycle a helpful card');
    assert.ok(edition.bad.length >= PLAYERS * BAD_PER_ROUND * 2, 'two full 12-player games of nuisance cards');
  }
  assert.equal(depth.forkDepthFamilyGood.length, 50);
  assert.equal(depth.forkDepthFamilyBad.length, 32);
  assert.equal(depth.forkDepthAfterHoursGood.length, 66);
  assert.equal(depth.forkDepthAfterHoursBad.length, 33);
});

test('pack ids are stable and unique, and every pack card enters its live bank exactly once', () => {
  const ids = new Set();
  for (const edition of editions) {
    for (const [entries, texts, live, code] of [
      [edition.entries[0], edition.packGood, edition.good, edition.afterDark ? 'ag' : 'fg'],
      [edition.entries[1], edition.packBad, edition.bad, edition.afterDark ? 'ab' : 'fb'],
    ]) {
      assert.ok(Object.isFrozen(entries) && Object.isFrozen(texts) && Object.isFrozen(live));
      assert.deepEqual(entries.map(entry => entry.text), [...texts]);
      entries.forEach((entry, index) => {
        assert.match(entry.id, new RegExp(`^fd-${code}-\\d{2}$`));
        assert.equal(entry.id, `fd-${code}-${String(index + 1).padStart(2, '0')}`, 'ids are appended in order, never renumbered');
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
  // A cheap lexical guard: two cards sharing half their content words are almost always one idea twice.
  const all = [...family, ...adult].map(text => [text, words(text)]);
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      assert.ok(overlap(all[i][1], all[j][1]) < 0.5, `near-duplicate: "${all[i][0]}" / "${all[j][0]}"`);
    }
  }
});

test('every card reads correctly in the TV sentence and fits a 320px phone', () => {
  for (const edition of editions) {
    for (const card of [...edition.good, ...edition.bad]) {
      assert.equal(card, card.trim());
      assert.ok(card.length >= 8 && card.length <= 70, 'length: ' + card);
      // A comma inside a card reads as an extra item in "it will hit A, B, and C."
      assert.doesNotMatch(card, /[,;:"'<>]/, 'no internal list punctuation, straight quotes or markup: ' + card);
      assert.doesNotMatch(card, /[.!?…]$/, 'no closing punctuation mid-sentence: ' + card);
      assert.doesNotMatch(card, /^(?:A|An|The|Your|Some) /, 'mid-sentence cards start in lower case: ' + card);
      if (!edition.afterDark) assert.match(card, /^\p{Ll}/u, 'family cards start with a lower-case word: ' + card);
      const sentence = forkSentence([card, card, card], 'A');
      assert.equal((sentence.match(/,/g) ?? []).length, 3, sentence);
      assert.equal((sentence.match(/\./g) ?? []).length, 1, sentence);
    }
    for (const card of [...edition.packGood, ...edition.packBad]) {
      assert.ok(card.length <= 64, 'new cards stay short: ' + card);
      if (!/^\p{Lu}/u.test(card)) assert.match(card, /^(?:a|an|the|your) /, 'a noun phrase the trolley can hit: ' + card);
    }
    for (const card of edition.packGood) assert.doesNotMatch(card, /^\p{Lu}/u, 'helpful cards are not named people: ' + card);
  }
});

test('Family cards pass the family filter; After Hours cards pass the adult filter', () => {
  const adultThemes = /\b(?:pint|wine|hangover|vap\w*|divorce|hitman|funeral|crematorium|drunk|sober|prosecco|exes|ex’s|stag|hen-do|overdraft|bodies)\b/i;
  for (const card of [...familyForkGoodCards, ...familyForkBadCards]) {
    assert.equal(textSafetyIssue(card, {family:true}), undefined, card);
  }
  for (const card of [...depth.forkDepthFamilyGood, ...depth.forkDepthFamilyBad]) {
    assert.doesNotMatch(card, adultThemes, 'family pack stays family: ' + card);
  }
  for (const card of [...afterDarkGood, ...afterDarkBad]) {
    assert.equal(textSafetyIssue(card, {family:false}), undefined, card);
  }
});

test('a fresh 12-player game deals 144 distinct helpful cards before any recycles, in both editions', () => {
  for (const edition of editions) {
    for (let game = 0; game < 3; game++) {
      const dealt = playWholeGame(edition);
      assert.equal(dealt.good.length, PLAYERS * GOOD_PER_ROUND);
      assert.equal(new Set(dealt.good).size, PLAYERS * GOOD_PER_ROUND, `${edition.name}: a helpful card repeated within one game`);
      assert.equal(dealt.bad.length, PLAYERS * BAD_PER_ROUND);
      assert.equal(new Set(dealt.bad).size, PLAYERS * BAD_PER_ROUND, `${edition.name}: a nuisance card repeated within one game`);
    }
  }
});

test('dealing recycles only once fewer than six unseen cards remain', () => {
  const room = roomFor(false, 4);
  const quiet = () => {};
  // Leave exactly six unseen helpful cards: the deal must use those six.
  const fresh = familyForkGoodCards.slice(-6);
  room.forkUsed = {good:new Set(familyForkGoodCards.slice(0, -6)), bad:new Set()};
  try {
    startForkRound(room, quiet);
    assert.deepEqual(new Set(room.party.hands.flat()), new Set(fresh));
    // Now every helpful card has been seen; the next helpful deal starts a fresh cycle.
    advanceFork(room, quiet); advanceFork(room, quiet);
    advanceFork(room, quiet); advanceFork(room, quiet);
    assert.equal(room.party.step, 2);
    assert.equal(room.forkUsed.good.size, 6, 'the cycle restarted with just this deal');
    assert.equal(new Set(room.party.hands.flat()).size, 6);
  } finally {
    clearTimeout(room.forkTimer);
  }
});
