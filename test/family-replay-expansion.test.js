import assert from 'node:assert/strict';
import test from 'node:test';
import * as additions from '../family-replay-expansion.js';
import {familyPunchlinePrompts, familyBlankPrompts, familyReplyCards, startSocialRound} from '../social-games.js';
import {familyBluffPrompts, startParty, publicParty} from '../party-games.js';
import {samePagePrompts, startSamePageRound} from '../same-page.js';
import {topAnswersPrompts, chooseTopAnswersPrompt} from '../top-answers.js';
import {familyForkGoodCards, familyForkBadCards, startForkRound, advanceFork, publicFork} from '../fork-game.js';
import {forkSentence} from '../public/fork-cards.js';
import {lookDecks} from '../dont-look-words.js';
import {lookRounds} from '../dont-look.js';
import {sketchPrompts, normaliseSketchGuess, chooseSketchPrompt} from '../sketch-prompts.js';
import {afterHoursPunchlines, afterHoursBlanks, afterHoursCards, afterHoursBluffs, afterHoursSamePage} from '../after-hours.js';
import {afterDarkGood, afterDarkBad} from '../fork-after-dark.js';
import {forkSentenceDecks, forkSentenceStages} from '../fork-sentence-cards.js';
import {bluffHint} from '../bluff-hints.js';
import {questionHistoryId} from '../public/question-history.js';

const normalise = text => text.normalize('NFKC').toLocaleLowerCase('en-GB')
  .replace(/[\p{P}\p{S}]/gu, ' ').replace(/\s+/g, ' ').trim();
const quiet = () => {};

function distinct(values, label) {
  const seen = new Set();
  for (const value of values) {
    assert.equal(typeof value, 'string', label);
    assert.equal(value, value.trim(), label);
    assert.ok(value.length > 0, label);
    const key = normalise(value);
    assert.ok(!seen.has(key), `${label} repeats: ${value}`);
    seen.add(key);
  }
}

function roomFor(mode, size = 3) {
  const players = new Map(Array.from({length:size}, (_, i) => [`key-${i}`, {id:`player-${i}`, name:`Player ${i}`, score:0, wins:0}]));
  return {mode, game:1, host:'host', index:0, count:3, seen:new Set(), players,
    lastSeen:new Map([...players.keys()].map(key => [key, Date.now()])), liveConnections:new Map(),
    phase:'lobby', afterDark:false, teams:[{id:0}, {id:1}]};
}

test('assembled family banks have distinct playable entries and include this batch exactly once', () => {
  for (const [name, live, fresh, adult] of [
    ['Punchline', familyPunchlinePrompts, additions.familyReplayPunchlines, afterHoursPunchlines],
    ['Fill the Blank', familyBlankPrompts, additions.familyReplayBlanks, afterHoursBlanks],
    ['Same Page', samePagePrompts, additions.familyReplaySamePage, afterHoursSamePage],
    ['Spot the Bluff', familyBluffPrompts, additions.familyReplayBluffs, afterHoursBluffs],
  ]) {
    assert.ok(Object.isFrozen(live), name+' inventory is read-only');
    assert.ok(live.length >= 300, name+' replay target');
    distinct(live, name);
    const adultKeys = new Set(adult.map(normalise));
    for (const prompt of fresh) {
      assert.equal(live.filter(value => value === prompt).length, 1, prompt);
      assert.ok(!adultKeys.has(normalise(prompt)), 'Family addition entered the adult bank: '+prompt);
      assert.ok(prompt.length <= 150, prompt);
      assert.doesNotMatch(prompt, /<|>|\b(?:survey found|survey said|national average)\b/i);
    }
  }
  assert.equal(familyBlankPrompts.filter(prompt => prompt === "The magician's final trick involved ____.").length, 1,
    'The older v2/v3 duplicate must be removed without removing its playable sentence');
});

test('new writing prompts remain reachable with returning-player histories and do not select the other edition', () => {
  for (const [mode, live, fresh, adult] of [
    ['punchline', familyPunchlinePrompts, additions.familyReplayPunchlines, afterHoursPunchlines],
    ['cards', familyBlankPrompts, additions.familyReplayBlanks, afterHoursBlanks],
  ]) {
    for (const prompt of fresh) {
      const room = roomFor(mode, 0);
      room.seen = new Set(live.filter(value => value !== prompt).map(questionHistoryId));
      startSocialRound(room, quiet);
      assert.equal(room.party.prompt, prompt);
      assert.equal(room.party.historyId, questionHistoryId(prompt));
    }
    const room = roomFor(mode, 0);
    room.afterDark = true;
    room.seen = new Set([...live, ...adult.slice(1)].map(questionHistoryId));
    startSocialRound(room, quiet);
    assert.equal(room.party.prompt, adult[0]);
    assert.ok(!fresh.includes(room.party.prompt));
  }
  for (const prompt of additions.familyReplaySamePage) {
    const room = roomFor('samepage');
    room.seen = new Set(samePagePrompts.filter(value => value !== prompt).map(questionHistoryId));
    startSamePageRound(room, quiet);
    assert.equal(room.party.prompt, prompt);
  }
});

test('Fill additions use one complete noun-phrase gap and distinct standalone reply cards', () => {
  distinct(familyReplyCards, 'Family reply cards');
  const adult = new Set(afterHoursCards.map(normalise));
  for (const prompt of additions.familyReplayBlanks) {
    assert.equal((prompt.match(/____/g) ?? []).length, 1, prompt);
    assert.doesNotMatch(prompt, /\b(?:a|an) ____/, 'Replies already carry their own article: '+prompt);
    assert.equal(prompt.replace('____', additions.familyReplayReplies[0]).includes('____'), false);
  }
  for (const card of additions.familyReplayReplies) {
    assert.equal(familyReplyCards.filter(value => value === card).length, 1, card);
    assert.match(card, /^(?:a|an|the) [^.?!]+$/);
    assert.ok(card.length <= 50, card);
    assert.ok(!adult.has(normalise(card)), card);
  }
});

test('every new Bluff prompt has its intended vague answer shape and remains private during writing', () => {
  for (const [expectedHint, prompts] of Object.entries(additions.familyReplayBluffGroups)) {
    for (const prompt of prompts) {
      assert.equal(bluffHint(prompt), expectedHint, prompt);
      const room = roomFor('bluff');
      room.seen = new Set(familyBluffPrompts.filter(value => value !== prompt).map(questionHistoryId));
      startParty(room, quiet);
      assert.equal(room.party.prompt, prompt);
      const liar = room.party.liar;
      const informed = [...room.players.keys()].find(key => key !== liar);
      assert.equal(publicParty(room, liar).prompt, undefined);
      assert.equal(publicParty(room, liar).hint, expectedHint);
      assert.equal(publicParty(room, informed).prompt, prompt);
      assert.equal(publicParty(room, informed).hint, undefined);
      assert.equal(publicParty(room, room.host).prompt, undefined);
      assert.equal(publicParty(room, room.host).hint, undefined);
    }
  }
});

test('Top Answers additions have four distinct opinions and are reachable through the real draw', () => {
  assert.ok(topAnswersPrompts.length >= 300);
  distinct(topAnswersPrompts.map(row => row.prompt), 'All Top Answers prompts');
  for (const [prompt, ...options] of additions.familyReplayTopAnswers) {
    assert.equal(options.length, 4, prompt);
    distinct(options, prompt);
    assert.ok(options.every(option => option.length <= 36), prompt);
    const live = topAnswersPrompts.find(row => row.prompt === prompt);
    assert.deepEqual(live?.options, options);
    assert.equal(live.correct, undefined);
    assert.equal(live.percentages, undefined);
    const seen = new Set(topAnswersPrompts.filter(row => row !== live).map(row => row.historyId));
    assert.equal(chooseTopAnswersPrompt(seen).prompt, prompt);
  }
});

test('new Don’t Look clues fit their decks, phone length limit and actions-only eligibility', () => {
  const words = Object.values(lookDecks).flat();
  assert.ok(words.length >= 300);
  distinct(words, 'All Don’t Look clues');
  // Every older deck received family additions; the 6 December 2026 decks arrive complete on their own.
  for (const deck of Object.keys(additions.familyReplayLookDecks)) assert.ok(lookDecks[deck], deck);
  for (const [deck, fresh] of Object.entries(additions.familyReplayLookDecks)) {
    assert.ok(lookDecks[deck].length >= 36, deck);
    for (const word of fresh) {
      assert.equal(lookDecks[deck].filter(value => value === word).length, 1, word);
      assert.ok(word.length >= 3 && word.length <= 32, word);
    }
  }
  const actionDecks = lookRounds.find(round => round.id === 'act').decks;
  for (const deck of ['Backstage', 'Act it out', 'Animals', 'Jobs', 'Sport and games']) assert.ok(actionDecks.includes(deck), deck);
});

test('authored drawing scenes add two difficulty levels without ambiguous accepted guesses or changing old IDs', () => {
  distinct(sketchPrompts.map(row => row.answer), 'All drawing answers');
  distinct(sketchPrompts.map(row => row.id), 'All drawing IDs');
  const accepted = new Map();
  for (const row of sketchPrompts) for (const guess of [row.answer, ...row.aliases]) {
    const key = normaliseSketchGuess(guess);
    assert.ok(!accepted.has(key) || accepted.get(key) === row.id, 'Ambiguous drawing guess: '+guess);
    accepted.set(key, row.id);
  }
  for (const difficulty of ['standard', 'challenge']) {
    const fresh = additions.familyReplaySketches.filter(row => row[0] === difficulty);
    assert.ok(fresh.length >= 15, difficulty+' needs genuinely authored scenes');
    for (const [, answer, ...aliases] of fresh) {
      const live = sketchPrompts.find(row => row.answer === answer);
      assert.equal(live?.difficulty, difficulty, answer);
      assert.ok(live.id.startsWith('replay-'), answer);
      assert.deepEqual(live.aliases, aliases);
      const ownGuesses = [answer, ...aliases].map(normaliseSketchGuess);
      assert.equal(new Set(ownGuesses).size, ownGuesses.length, 'Redundant drawing alias: '+answer);
      const seen = new Set(sketchPrompts.filter(row => row !== live).map(row => row.historyId));
      assert.equal(chooseSketchPrompt(seen, difficulty).id, live.id);
    }
  }
  assert.equal(sketchPrompts.find(row => row.answer === 'bicycle').id, 'object-0');
  assert.equal(sketchPrompts.find(row => row.answer === 'giraffe riding a bicycle').id, 'scene-0-0');
  assert.equal(sketchPrompts.find(row => row.answer === 'stage curtains').id, 'backstage-stage-curtains');
});

test('legacy Fork expansion remains archived while live play uses private three-stage sentence decks', () => {
  distinct([...familyForkGoodCards, ...familyForkBadCards], 'Legacy Family Fork archive');
  const adults = new Set([...afterDarkGood, ...afterDarkBad].map(normalise));
  for (const [live, fresh] of [[familyForkGoodCards, additions.familyReplayForkGood], [familyForkBadCards, additions.familyReplayForkBad]]) {
    assert.ok(Object.isFrozen(live));
    for (const card of fresh) {
      assert.equal(live.filter(value => value === card).length, 1, card);
      assert.match(card, /^(?:a|an|the) [^.?!]+$/);
      assert.ok(card.length <= 70, card);
      assert.ok(!adults.has(normalise(card)), card);
    }
  }
  for (const afterDark of [false, true]) {
    const room = roomFor('tracks', 5);
    room.afterDark = afterDark;
    const own = forkSentenceDecks[afterDark ? 'afterDark' : 'family'];
    const other = forkSentenceDecks[afterDark ? 'family' : 'afterDark'];
    startForkRound(room, quiet);
    assert.equal(room.phase, 'party-teams');
    advanceFork(room, quiet);
    for (let step = 0; step < forkSentenceStages.length; step++) {
      const kind = forkSentenceStages[step].kind;
      for (const card of room.party.hands.flat()) {
        assert.ok(own[kind].includes(card));
        assert.ok(!Object.values(other).some(bank => bank.includes(card)));
      }
      assert.equal(publicFork(room, room.host).hand, undefined);
      assert.equal(publicFork(room, room.party.driverKey).hand, undefined);
      // Lock the picks, then Track A's new prompt, then Track B's.
      if (step < 2) for (let press = 0; press < 3; press++) advanceFork(room, quiet);
    }
    clearTimeout(room.forkTimer);
  }
});
