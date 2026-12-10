import assert from 'node:assert/strict';
import test from 'node:test';
import {lookDepthDecember10, sketchDepthDecember10, replyDepthDecember10AfterHours} from '../party-depth-2026-12-10.js';
import {lookDecks} from '../dont-look-words.js';
import {advanceLook, lookRounds, publicLook, startLook, submitLook} from '../dont-look.js';
import {sketchPrompts, normaliseSketchGuess, chooseSketchPrompt} from '../sketch-prompts.js';
import {afterHoursCards} from '../after-hours.js';
import {familyReplyCards} from '../social-games.js';
import {textSafetyIssue} from '../content-safety.js';

const words = Object.values(lookDepthDecember10).flat();
const sketches = sketchPrompts.filter(prompt => prompt.id.startsWith('depth10-'));
const fold = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

test('the expansion reaches the three thin pools and preserves their earlier entries', () => {
  assert.deepEqual([words.length, sketches.length, replyDepthDecember10AfterHours.length], [24,24,32]);
  for (const [deck, added] of Object.entries(lookDepthDecember10)) {
    const previous = deck === 'Backstage' ? 36 : 52;
    assert.deepEqual(lookDecks[deck].slice(previous, previous + added.length), [...added]);
    assert.ok(lookRounds.find(round => round.id === 'act').decks.includes(deck));
  }
  assert.deepEqual(sketchPrompts.slice(576, 600), sketches);
  assert.deepEqual(sketches.map(({category,answer,aliases}) => [category,answer,...aliases]), [...sketchDepthDecember10]);
  assert.deepEqual(afterHoursCards.slice(416,448), [...replyDepthDecember10AfterHours]);
  for (const card of replyDepthDecember10AfterHours) assert.ok(!familyReplyCards.includes(card));
});

test('new prompts fit a controller and do not duplicate a word, accepted guess or reply card', () => {
  for (const word of words) {
    assert.ok(word.length <= 32, word);
    assert.equal(textSafetyIssue(word), undefined, word);
    assert.match(word, /^[A-Z][a-z]+ing /, word);
    assert.equal(Object.values(lookDecks).flat().filter(value => fold(value) === fold(word)).length, 1, word);
  }
  const accepted = new Map();
  for (const prompt of sketchPrompts) for (const guess of [prompt.answer,...prompt.aliases]) {
    const key = normaliseSketchGuess(guess);
    assert.ok(!accepted.has(key) || accepted.get(key) === prompt.id, guess);
    accepted.set(key, prompt.id);
  }
  for (const prompt of sketches) {
    assert.ok(prompt.answer.length <= 35, prompt.answer);
    assert.equal(prompt.difficulty, 'challenge');
    assert.equal(textSafetyIssue(prompt.answer), undefined, prompt.answer);
    const guesses = [prompt.answer,...prompt.aliases].map(normaliseSketchGuess);
    assert.equal(new Set(guesses).size, guesses.length, 'redundant alias for ' + prompt.answer);
  }
  const replyDeck = [...afterHoursCards,...familyReplyCards];
  for (const card of replyDepthDecember10AfterHours) {
    assert.ok(card.length <= 60, card);
    assert.match(card, /^(?:a|an|the) [^.?!]+$/, card);
    assert.equal(textSafetyIssue(card, {family:false}), undefined, card);
    assert.equal(replyDeck.filter(other => fold(other) === fold(card)).length, 1, card);
  }
});

test('a returning Sketch group draws all twenty-four new scenes before repeating earlier ones', () => {
  const seen = new Set(sketchPrompts.filter(prompt => !prompt.id.startsWith('depth10-')).map(prompt => prompt.historyId));
  const drawn = new Set();
  for (let i = 0; i < sketches.length; i++) {
    const prompt = chooseSketchPrompt(seen, 'challenge');
    assert.ok(prompt.id.startsWith('depth10-'), prompt.id);
    assert.ok(!drawn.has(prompt.id));
    drawn.add(prompt.id);
    seen.add(prompt.historyId);
  }
  assert.equal(drawn.size, 24);
});

test('a returning actions-only team receives new charades while its guesser cannot see the word', () => {
  const room = {mode:'dontlook', game:1, phase:'lobby', host:'tv', index:0, ends:0, pausedAt:0,
    seen:new Set(Object.values(lookDecks).flat().filter(word => !words.includes(word)).map(word => 'look:'+word)),
    players:new Map(['a','b'].map(id => [id,{id,name:id,score:0,wins:0}])),
    liveConnections:new Map([['a',{}],['b',{}]]), lastSeen:new Map(), waiting:new Map()};
  const publish = () => {};
  startLook(room, publish);
  // Reach the silent round using the game's ordinary advance transitions.
  advanceLook(room, publish);
  advanceLook(room, publish);
  advanceLook(room, publish);
  advanceLook(room, publish);
  assert.equal(room.party.turns[room.party.turn].round, 1);
  const guesser = room.party.turns[room.party.turn].guesser;
  const helper = [...room.players.keys()].find(key => key !== guesser);
  const drawn = new Set();
  try {
    // The preceding speaking turn used one new word from the shared history.
    for (let i = 0; i < words.length - 1; i++) {
      const word = publicLook(room, 'tv').card.word;
      assert.ok(words.includes(word), word);
      assert.ok(!drawn.has(word));
      assert.equal(publicLook(room, guesser).card, undefined);
      assert.equal(publicLook(room, helper).card.word, word);
      drawn.add(word);
      assert.equal(submitLook(room, helper, {game:1, action:'mark', step:room.party.step, result:'correct'}, publish)[0], 204);
    }
    assert.equal(drawn.size, 23);
  } finally { clearTimeout(room.deadline); }
});
