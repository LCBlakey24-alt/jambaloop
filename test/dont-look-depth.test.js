import assert from 'node:assert/strict';
import test from 'node:test';
import {lookDecks} from '../dont-look-words.js';
import {lookDecksDecember06, lookTopUpsDecember06} from '../dont-look-depth-2026-12-06.js';
import {lookRounds} from '../dont-look.js';

const fold = word => word.toLocaleLowerCase('en-GB').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// 9 decks and 324 words before 6 December 2026; 14 decks and 516 words after.
test('Don’t Look! keeps at least 14 decks of 36 words, with no word repeated anywhere', () => {
  assert.ok(Object.keys(lookDecks).length >= 14, Object.keys(lookDecks).join(', '));
  const words = Object.values(lookDecks).flat();
  assert.ok(words.length >= 516, `${words.length} words`);
  for (const [deck, list] of Object.entries(lookDecks)) assert.ok(list.length >= 36, `${deck}: ${list.length}`);
  const folded = words.map(fold);
  const repeats = folded.filter((word, at) => folded.indexOf(word) !== at);
  assert.deepEqual(repeats, [], 'no word appears in two decks, even with different punctuation or case');
});

test('the 6 December decks are complete, short and suit describe-and-guess', () => {
  assert.ok(Object.keys(lookDecksDecember06).length >= 4);
  for (const [deck, words] of Object.entries(lookDecksDecember06)) {
    assert.equal(words.length, 36, deck);
    assert.deepEqual([...lookDecks[deck]], [...words], `${deck} is served exactly as written`);
    for (const word of words) {
      assert.ok(word.length >= 3 && word.length <= 32, word);
      assert.match(word, /^[A-Z]/, `${word} starts with a capital`);
      // Three words at most keeps a card readable at a glance on a 320px phone.
      assert.ok(word.split(/\s+/).length <= 3, word);
    }
  }
  for (const [deck, words] of Object.entries(lookTopUpsDecember06)) {
    for (const word of words) assert.equal(lookDecks[deck].filter(value => value === word).length, 1, word);
  }
});

test('new decks join the speaking and anything-goes rounds, and the actions round is unchanged', () => {
  const act = lookRounds.find(round => round.id === 'act');
  assert.deepEqual([...act.decks].sort(), ['Act it out', 'Animals', 'Backstage', 'Jobs', 'Sport and games']);
  for (const round of lookRounds.filter(row => row.id !== 'act')) assert.equal(round.decks, undefined, round.id);
});
