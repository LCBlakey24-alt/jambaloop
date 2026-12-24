// After Hours round (12 December 2026): a sharper batch for every After Hours deck, and the first
// After Hours list for Don't Look!. Everything stays adults-only: off by default, only on when the
// host switches After Hours on, labelled 18+, and never mixed with the Family decks.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import test from 'node:test';
import * as round from '../after-hours-round-2026-12-12.js';
import * as adult from '../after-hours.js';
import {afterDarkGood, afterDarkBad} from '../fork-after-dark.js';
import {familyForkGoodCards, familyForkBadCards, startForkRound, advanceFork, submitFork} from '../fork-game.js';
import {forkSentence} from '../public/fork-cards.js';
import {forkSentenceDecks, forkSentenceStages} from '../fork-sentence-cards.js';
import {publicFork} from '../fork-game.js';
import {afterHoursLookDecks, afterHoursActDecks} from '../dont-look-after-hours.js';
import {lookDecks} from '../dont-look-words.js';
import {advanceLook, lookRounds, publicLook, startLook, submitLook} from '../dont-look.js';
import {afterHoursModes} from '../public/game-config.js';
import {contentUpdatedLabel} from '../public/content-updates.js';
import {factsCheckedOn} from '../public/content-date.js';
import {bluffHint} from '../bluff-hints.js';
import {textSafetyIssue} from '../content-safety.js';
import {startParty, publicParty, familyBluffPrompts} from '../party-games.js';
import {familyPunchlinePrompts, familyBlankPrompts, familyReplyCards} from '../social-games.js';
import {samePagePrompts} from '../same-page.js';
import {debateScenarios} from '../debate-scenarios.js';
import {drawDebateScenario} from '../debate.js';
import {questionHistoryId} from '../public/question-history.js';

const normal = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// [mode, id prefix, pack entries, assembled After Hours bank, earlier size, pack size, floor after]
const banks = [
  ['punchline', 'punchline', round.roundPunchlineEntries, adult.afterHoursPunchlines, 324, 45, 369],
  ['cards', 'blank', round.roundBlankEntries, adult.afterHoursBlanks, 313, 44, 357],
  ['samepage', 'samepage', round.roundSamePageEntries, adult.afterHoursSamePage, 305, 38, 343],
  ['bluff', 'bluff', round.roundBluffEntries, adult.afterHoursBluffs, 316, 55, 371],
];
const cardPack = ['card', round.roundCardEntries, adult.afterHoursCards, 448, 76, 524];
const forkPacks = [
  ['fg', round.roundForkGoodEntries, afterDarkGood, 272, 26, 298],
  ['fb', round.roundForkBadEntries, afterDarkBad, 240, 27, 267],
];
const allParty = [...banks.flatMap(([, , entries]) => entries), ...round.roundCardEntries].map(row => row.text);
const allFork = forkPacks.flatMap(([, entries]) => entries.map(row => row.text));
const allLook = Object.values(afterHoursLookDecks).flat();
const keys = ['one', 'two', 'three', 'four'];
const roomFor = (mode, afterDark) => ({
  mode, afterDark, game: 1, index: 0, count: 4, host: 'tv', seen: new Set(),
  players: new Map(keys.map(id => [id, {id, name: id, score: 0, wins: 0}])),
  lastSeen: new Map(), liveConnections: new Map(keys.map(id => [id, {}])),
  teams: [{id: 0}, {id: 1}],
});

// The house rules, as a mechanical backstop to the written review: nothing sexually explicit,
// nothing about real atrocities, self-harm or minors in an adult context, and no slur-adjacent words.
const outOfBounds = /\b(?:sex|sexual|orgasm\w*|penis|vagina|genital\w*|nipples?|porn\w*|erection|aroused|horny|stripper|escort|brothel|rape\w*|grope\w*|suicid\w*|self-harm|overdose|holocaust|genocide|terroris\w*|nazis?|massacre|slave\w*|underage|schoolgirl|schoolboy|teenagers?|teens?)\b/i;

function seeded(t) {
  let seed = 0x12122026;
  const rng = t.mock.method(crypto, 'randomInt', bound => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 0x100000000 * bound);
  });
  syncBuiltinESMExports();
  t.after(() => { rng.mock.restore(); syncBuiltinESMExports(); });
}

test('the round has stable IDs, is appended after every earlier batch and grows each After Hours deck', () => {
  const ids = [];
  for (const [mode, prefix, entries, live, before, size, floor] of banks) {
    assert.equal(entries.length, size, mode + ' pack size');
    entries.forEach((row, index) => {
      assert.equal(row.id, `ahr-${prefix}-${String(index + 1).padStart(3, '0')}`);
      assert.ok(Object.isFrozen(row), row.id);
      ids.push(row.id);
    });
    assert.deepEqual(live.slice(before, before + size), entries.map(row => row.text), mode + ' is appended after the earlier prompts');
    assert.ok(live.length >= floor, `${mode} After Hours has ${live.length}`);
    for (const {text} of entries) assert.equal(live.filter(item => item === text).length, 1, text);
  }
  for (const [prefix, entries, live, before, size, floor] of [cardPack, ...forkPacks]) {
    assert.equal(entries.length, size, prefix + ' pack size');
    entries.forEach((row, index) => {
      assert.equal(row.id, `ahr-${prefix}-${String(index + 1).padStart(3, '0')}`);
      assert.ok(Object.isFrozen(row), row.id);
      ids.push(row.id);
    });
    assert.deepEqual(live.slice(before, before + size), entries.map(row => row.text), prefix + ' is appended in order');
    assert.ok(live.length >= floor, `${prefix}: ${live.length}`);
    assert.ok(Object.isFrozen(live));
  }
  assert.equal(new Set(ids).size, ids.length, 'IDs are unique across the round');
  // Fill the Blank keeps at least one reply card per prompt, and six players get eleven fresh rounds of hands.
  assert.ok(adult.afterHoursCards.length >= adult.afterHoursBlanks.length);
  assert.ok(Math.floor(adult.afterHoursCards.length / 36) >= 14);
  // Fork still deals four five-round games of helpful cards before one comes back.
  assert.ok(Math.floor(afterDarkGood.length / 12 / 5) >= 4);
  assert.ok(afterDarkBad.length / 6 >= afterDarkGood.length / 12, 'nuisance cards outlast helpful cards');
  assert.deepEqual(round.roundPunchlines, round.roundPunchlineEntries.map(row => row.text));
  assert.deepEqual(round.roundBlanks, round.roundBlankEntries.map(row => row.text));
  assert.deepEqual(round.roundCards, round.roundCardEntries.map(row => row.text));
  assert.deepEqual(round.roundSamePage, round.roundSamePageEntries.map(row => row.text));
  assert.deepEqual(round.roundBluffs, round.roundBluffEntries.map(row => row.text));
  assert.deepEqual(round.roundForkGood, round.roundForkGoodEntries.map(row => row.text));
  assert.deepEqual(round.roundForkBad, round.roundForkBadEntries.map(row => row.text));
});

test('nothing repeats, rewords or crosses into the Family edition', () => {
  const adultTexts = [adult.afterHoursPunchlines, adult.afterHoursBlanks, adult.afterHoursCards, adult.afterHoursBluffs,
    adult.afterHoursSamePage, afterDarkGood, afterDarkBad].flat();
  const counts = new Map();
  for (const text of adultTexts) counts.set(normal(text), (counts.get(normal(text)) ?? 0) + 1);
  const family = [familyPunchlinePrompts, familyBlankPrompts, familyReplyCards, familyBluffPrompts, samePagePrompts,
    familyForkGoodCards, familyForkBadCards].flat();
  const familyKeys = new Set(family.map(normal));
  for (const text of [...allParty, ...allFork]) {
    assert.equal(counts.get(normal(text)), 1, 'once across the adult banks: ' + text);
    assert.ok(!familyKeys.has(normal(text)), 'already in Family: ' + text);
  }
  // Content-word overlap: two lines sharing most of their words are one idea twice.
  const stop = new Set(('a an the of to in on for with and or at by from your you is it its that who which every all one only his her ' +
    'their them this into up out be has have are was just very what as than when after before about no not ever over name something ' +
    'give would might could people do does did write my me i').split(' '));
  const stem = word => word.replace(/ies$/, 'y').replace(/(?:es|s)$/, '').replace(/(?:ing|ed)$/, '');
  const words = text => new Set(normal(text).split(' ').filter(word => word && !stop.has(word)).map(stem));
  const overlap = (x, y) => { let shared = 0; for (const word of x) if (y.has(word)) shared++; return shared / ((x.size + y.size - shared) || 1); };
  const fresh = new Set([...allParty, ...allFork]);
  const everything = [...new Set([...adultTexts, ...family])].map(text => [text, words(text)]);
  for (const text of fresh) {
    const mine = words(text);
    for (const [other, theirs] of everything) {
      if (other !== text) assert.ok(overlap(mine, theirs) < 0.6, `near-duplicate: "${text}" / "${other}"`);
    }
  }
  // The reply-card rule from the 9 December pack, applied to every new card.
  const cardStop = new Set('a an the of in on with for who that is at to and its it from by has only very own my'.split(' '));
  const cardWords = text => normal(text).split(' ').filter(word => !cardStop.has(word)).map(word => word.replace(/s$/, ''));
  for (const text of round.roundCards) {
    const mine = cardWords(text);
    for (const other of [...adult.afterHoursCards, ...familyReplyCards]) {
      if (other === text) continue;
      const theirs = cardWords(other);
      const shared = mine.filter(word => theirs.includes(word)).length;
      assert.ok(shared < 3 || shared / Math.min(mine.length, theirs.length) < 0.75, `${text} is too close to ${other}`);
    }
  }
  // Fork's own near-duplicate rule (fork-depth-2026-12-09) across both editions.
  const forkStop = new Set(('a an the of to in on for with and or at by from your you is it its that who which every all one only his her ' +
    'their them this into up out be has have are was just very what as than when after before about no not ever over').split(' '));
  const forkWords = text => new Set(normal(text).split(' ').filter(word => word && !forkStop.has(word)).map(stem));
  const forkAll = [...familyForkGoodCards, ...familyForkBadCards, ...afterDarkGood, ...afterDarkBad];
  for (const card of allFork) {
    for (const other of forkAll) if (other !== card) assert.ok(overlap(forkWords(card), forkWords(other)) < 0.5, `near-duplicate: "${card}" / "${other}"`);
  }
});

test('every line passes the safety checks, stays inside the house rules and fits a TV and a 320px phone', () => {
  const debateTexts = round.adultDebateRound12.flatMap(scene => [scene.premise, ...scene.choices]);
  for (const text of [...allParty, ...allFork, ...debateTexts, ...allLook]) {
    assert.equal(textSafetyIssue(text, {family: false}), undefined, text);
    assert.equal(textSafetyIssue(text), undefined, 'no strong language either: ' + text);
    assert.doesNotMatch(text, outOfBounds, 'outside the After Hours house rules: ' + text);
    assert.doesNotMatch(text, /[<>"]|\s{2}|^\s|\s$/, text);
    assert.doesNotMatch(text, /trending|viral|most popular|everyone agrees/i, 'no invented popularity claims: ' + text);
  }
  for (const [, , entries] of banks) for (const {text} of entries) assert.ok(text.length >= 20 && text.length <= 110, text);
});

test('each prompt keeps the shape its game relies on', () => {
  for (const {text} of round.roundBlankEntries) {
    assert.equal(text.split('____').length, 2, text);
    assert.doesNotMatch(text, /_____|(?<!_)_{1,3}(?!_)/, 'only the four-underscore gap: ' + text);
    assert.ok(!text.startsWith('____'), text);
    assert.ok(!/\b(?:a|an|the|these|those|much|many|my|our|your|some) ____/i.test(text), 'gap accepts a full noun phrase: ' + text);
    assert.ok(!/____ (?:is|are|was|were|has|have)\b/i.test(text), 'nothing after the gap depends on number: ' + text);
  }
  for (const {text} of round.roundCardEntries) {
    assert.match(text, /^(?:a|an|the) [^.!?]+$/, text);
    assert.ok(text.length <= 60, text);
    // No brand names or real people: nothing after the first word is capitalised except plain words.
    for (const word of text.slice(1).match(/\b[A-Z][a-z]+/g) ?? []) assert.ok(['I'].includes(word), `${word} in ${text}`);
  }
  for (const {text} of round.roundSamePageEntries) assert.match(text, /^Name (?:a|an|the|something) .+\.$/, text);
  for (const {text, hint} of round.roundBluffEntries) assert.equal(bluffHint(text), hint, text);
  assert.ok(new Set(round.roundBluffEntries.map(row => row.hint)).size >= 13, 'every answer shape is used');
  for (const card of allFork) {
    assert.ok(card.length >= 8 && card.length <= 64, card);
    assert.doesNotMatch(card, /[,;:"'<>]|[.!?…]$/, card);
    if (!/^\p{Lu}/u.test(card)) assert.match(card, /^(?:a|an|the|your) /, card);
    const sentence = forkSentence([card, card, card], 'A');
    assert.equal((sentence.match(/,/g) ?? []).length, 3, sentence);
  }
  for (const card of round.roundForkGood) assert.match(card, /^\p{Ll}/u, 'only nuisance villains are named: ' + card);
});

test('the Floor Time scenes are arguable, displayable, adult-only and appended after batch D', () => {
  const scenes = round.adultDebateRound12;
  assert.equal(scenes.length, 24);
  assert.deepEqual(adult.afterHoursDebates.slice(200, 224), [...scenes]);
  const all = [...debateScenarios, ...adult.afterHoursDebates];
  for (const scene of scenes) {
    assert.ok(Object.isFrozen(scene) && Object.isFrozen(scene.choices), scene.id);
    assert.match(scene.id, /^ah-round12-[a-z0-9-]+$/);
    assert.equal(all.filter(other => other.id === scene.id).length, 1, scene.id);
    assert.equal(all.filter(other => normal(other.premise) === normal(scene.premise)).length, 1, scene.premise);
    assert.match(scene.premise, /\?$/);
    assert.ok(scene.premise.length >= 30 && scene.premise.length <= 120, scene.premise);
    assert.ok(scene.choices.length >= 2 && scene.choices.length <= 3, scene.id);
    assert.equal(new Set(scene.choices.map(normal)).size, scene.choices.length, scene.id);
    for (const choice of scene.choices) assert.ok(choice.length > 0 && choice.length <= 44, choice);
  }
});

test('real round draws reach every new prompt and card in After Hours and never in Family', t => {
  seeded(t);
  const fresh = new Set(allParty.map(normal));
  for (const [mode, , entries, adultBank] of banks) {
    for (const afterDark of [false, true]) {
      const room = roomFor(mode, afterDark);
      const prompts = new Set(), cards = new Set();
      for (let turn = 0; turn < 2000; turn++) {
        startParty(room, () => {});
        const prompt = room.party.prompt;
        if (prompts.has(prompt)) break;
        prompts.add(prompt);
        if (!afterDark) assert.ok(!fresh.has(normal(prompt)), 'leaked to Family: ' + prompt);
        if (mode === 'cards') for (const key of keys) for (const card of publicParty(room, key).hand) {
          assert.equal(adult.afterHoursCards.includes(card), afterDark, card);
          cards.add(card);
        }
        if (mode === 'bluff') assert.equal(publicParty(room, room.party.liar).prompt, undefined, 'the bluffer never sees the prompt');
        room.index++;
      }
      for (const {text} of entries) assert.equal(prompts.has(text), afterDark, text);
      if (afterDark) assert.deepEqual(prompts, new Set(adultBank));
      if (mode === 'cards') for (const {text} of round.roundCardEntries) assert.equal(cards.has(text), afterDark, text);
    }
  }
});

test('Fork sentence stages use separate Family and After Hours decks', () => {
  for (const afterDark of [false, true]) {
    const room = {mode:'tracks',afterDark,game:1,index:0,count:1,host:'tv',phase:'lobby',
      players:new Map(keys.map((key,index) => [key,{id:'p'+index,name:'Player '+index,score:0,wins:0}])),
      lastSeen:new Map(keys.map(key => [key,Date.now()])),liveConnections:new Map(),teams:[{id:0},{id:1}]};
    const own = forkSentenceDecks[afterDark ? 'afterDark' : 'family'];
    const other = forkSentenceDecks[afterDark ? 'family' : 'afterDark'];
    try {
      startForkRound(room,() => {});
      assert.equal(room.phase,'party-teams');
      advanceFork(room,()=>{});
      for (let step=0; step<forkSentenceStages.length; step++) {
        const kind=forkSentenceStages[step].kind;
        assert.equal(room.party.step,step);
        for (const card of room.party.hands.flat()) {
          assert.ok(own[kind].includes(card));
          assert.ok(!Object.values(other).some(bank=>bank.includes(card)));
        }
        assert.equal(publicFork(room,room.host).hand,undefined);
        assert.equal(publicFork(room,room.party.driverKey).hand,undefined);
        // Lock the picks, then Track A's new prompt, then Track B's.
        if(step<2)for(let press=0;press<3;press++)advanceFork(room,()=>{});
      }
    } finally {clearTimeout(room.forkTimer);}
  }
});

test('After Hours Floor Time serves the new scenes to returning rooms first; Family never draws them', () => {
  const wanted = new Set(round.adultDebateRound12.map(scene => scene.id));
  const historyIds = scenes => scenes.flatMap(s => s.choices.flatMap((_, left) => s.choices.slice(left + 1)
    .map((__, offset) => questionHistoryId('debate:pair:' + s.id + ':' + left + '-' + (left + 1 + offset)))));
  const seen = new Set(historyIds(adult.afterHoursDebates.filter(scene => !wanted.has(scene.id))));
  const reached = new Set();
  let played;
  for (let index = 0; index < wanted.size; index++) {
    if (index % 12 === 0) played = new Set();
    const scene = drawDebateScenario(seen, played, true);
    assert.ok(wanted.has(scene.id), 'an unseen new scene comes before any old matchup');
    reached.add(scene.id);
  }
  assert.equal(reached.size, wanted.size);
  const familySeen = new Set();
  for (let turn = 0; turn < 400; turn++) assert.ok(!drawDebateScenario(familySeen, new Set(), false).id.startsWith('ah-'));
});

test('the Don’t Look! After Hours list is separate, original, describable and mimeable where it must be', () => {
  assert.ok(afterHoursModes.includes('dontlook'), 'Don’t Look! is an After Hours game');
  assert.ok(Object.isFrozen(afterHoursLookDecks) && Object.values(afterHoursLookDecks).every(Object.isFrozen));
  assert.ok(allLook.length >= 200, `${allLook.length} After Hours words`);
  for (const deck of afterHoursActDecks) assert.ok(afterHoursLookDecks[deck].length >= 40, deck);
  for (const words of Object.values(afterHoursLookDecks)) assert.ok(words.length >= 24);
  const familyWords = new Set(Object.values(lookDecks).flat().map(normal));
  assert.equal(new Set(allLook.map(normal)).size, allLook.length, 'no repeated word');
  for (const word of allLook) {
    assert.ok(!familyWords.has(normal(word)), 'shares its history key with a Family word: ' + word);
    assert.ok(word.length <= 32, word);
    assert.match(word, /^\p{Lu}/u, word);
  }
  for (const deck of afterHoursActDecks) for (const word of afterHoursLookDecks[deck]) assert.match(word, /^[A-Z][a-z]+ing /, 'a mime: ' + word);
  // The Family decks are untouched: no After Hours word reaches them.
  for (const word of allLook) assert.ok(!Object.values(lookDecks).flat().includes(word));
  assert.equal(contentUpdatedLabel({mode: 'dontlook', afterDark: true}), 'Clues updated 12 December 2026');
});

function lookRoom(afterDark) {
  const players = ['a', 'b', 'c', 'd'];
  return {mode: 'dontlook', afterDark, game: 1, phase: 'lobby', host: 'tv', index: 0, ends: 0, pausedAt: 0, seen: new Set(),
    players: new Map(players.map(id => [id, {id, name: id, score: 0, wins: 0}])),
    liveConnections: new Map(players.map(id => [id, {}])), lastSeen: new Map(), waiting: new Map()};
}

test('Don’t Look! draws only After Hours words when switched on, only Family words otherwise, and hides each from its guesser', () => {
  const adultWords = new Map(Object.entries(afterHoursLookDecks).flatMap(([deck, words]) => words.map(word => [word, deck])));
  const familyWords = new Set(Object.values(lookDecks).flat());
  for (const afterDark of [false, true, undefined]) {
    const room = lookRoom(afterDark);
    const publish = () => {};
    startLook(room, publish);
    const byRound = lookRounds.map(() => new Set());
    try {
      while (room.phase !== 'finished') {
        advanceLook(room, publish); // look-ready -> look-turn
        const {round, guesser, team} = room.party.turns[room.party.turn];
        const helper = room.party.teams[team].keys.find(key => key !== guesser);
        for (let mark = 0; mark < 15 && room.phase === 'look-turn'; mark++) {
          const card = publicLook(room, 'tv').card;
          assert.equal(publicLook(room, guesser).card, undefined, 'the guesser never sees the word');
          assert.deepEqual(publicLook(room, helper).card, card);
          byRound[round].add(card.word);
          if (afterDark === true) {
            assert.ok(adultWords.has(card.word), 'After Hours room drew a Family word: ' + card.word);
            assert.equal(card.deck, adultWords.get(card.word));
            if (lookRounds[round].decks) assert.ok(afterHoursActDecks.includes(card.deck), 'Actions only stays mimeable: ' + card.word);
          } else {
            assert.ok(familyWords.has(card.word), 'a Family room drew an After Hours word: ' + card.word);
            assert.ok(!adultWords.has(card.word));
          }
          assert.deepEqual(submitLook(room, helper, {game: 1, action: 'mark', step: room.party.step, result: mark % 4 ? 'correct' : 'pass'}, publish), [204]);
        }
        advanceLook(room, publish); // look-turn -> look-result
        advanceLook(room, publish); // look-result -> next turn or finished
      }
    } finally { clearTimeout(room.deadline); }
    assert.ok(byRound.every(words => words.size >= 15), 'every round dealt words');
  }
});

test('this creative round does not move the fact-check date', () => {
  assert.equal(factsCheckedOn, '2026-12-23');
});
