import assert from 'node:assert/strict';
import test from 'node:test';
import {lookDecks} from '../dont-look-words.js';
import {lookTopUpsDecember09} from '../dont-look-depth-2026-12-09.js';
import {lookRounds} from '../dont-look.js';
import {textSafetyIssue} from '../content-safety.js';
import {factsCheckedOn} from '../public/content-date.js';

const fold = word => word.toLocaleLowerCase('en-GB').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const actDecks = lookRounds.find(round => round.id === 'act').decks;
const actWords = () => actDecks.flatMap(deck => lookDecks[deck]);

// Before 9 December 2026 the silent actions round drew on 188 of 516 words.
test('the actions-only round keeps at least 240 words to mime, out of at least 568', () => {
  assert.ok(actWords().length >= 240, `${actWords().length} words to mime`);
  assert.ok(Object.values(lookDecks).flat().length >= 568);
  const floors = {'Act it out': 52, Animals: 52, Jobs: 52, 'Sport and games': 48, Backstage: 36};
  for (const [deck, floor] of Object.entries(floors)) {
    assert.ok(actDecks.includes(deck), deck);
    assert.ok(lookDecks[deck].length >= floor, `${deck}: ${lookDecks[deck].length}`);
  }
});

test('every 9 December word goes to a deck the actions round uses, exactly once, after the earlier words', () => {
  assert.ok(Object.values(lookTopUpsDecember09).flat().length >= 52);
  for (const [deck, words] of Object.entries(lookTopUpsDecember09)) {
    assert.ok(actDecks.includes(deck), `${deck} is mimed`);
    assert.ok(words.length >= 12, deck);
    const originalStart = {'Act it out':36, Animals:40, Jobs:40, 'Sport and games':36}[deck];
    assert.deepEqual(lookDecks[deck].slice(originalStart, originalStart + words.length), [...words], `${deck} keeps its original position`);
  }
  const folded = Object.values(lookDecks).flat().map(fold);
  assert.deepEqual(folded.filter((word, at) => folded.indexOf(word) !== at), [], 'no word repeats in any deck');
});

test('the new words are short, family-safe and can be acted without speaking', () => {
  for (const [deck, words] of Object.entries(lookTopUpsDecember09)) for (const word of words) {
    assert.ok(word.length >= 3 && word.length <= 32, word);
    assert.match(word, /^[A-Z]/, `${word} starts with a capital`);
    assert.ok(word.split(/\s+/).length <= 4, word);
    assert.ok(!textSafetyIssue(word), word);
    // An action card is a doing phrase; the other decks are single things to become.
    if (deck === 'Act it out') assert.match(word, /^[A-Z][a-z]+ing /, word);
    else assert.ok(word.split(/\s+/).length <= 2, word);
  }
});

test('two things that look the same when mimed are not both in the round', () => {
  const fresh = Object.values(lookTopUpsDecember09).flat();
  for (const word of fresh.filter(value => !/\s/.test(value))) {
    // A one-word card (Duck, Bull) must not also be the subject of an action card (Feeding the ducks).
    const forms = [fold(word), fold(word) + 's'];
    const clash = actWords().filter(other => other !== word && fold(other).split(' ').some(part => forms.includes(part)));
    assert.deepEqual(clash, [], word);
  }
});

test('charades words are not quiz facts, so the facts-checked date does not move', () => {
  assert.equal(factsCheckedOn, '2026-11-27');
});
