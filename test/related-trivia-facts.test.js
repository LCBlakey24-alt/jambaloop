import assert from 'node:assert/strict';
import test from 'node:test';
import { questionHistoryId, validQuestionHistoryId } from '../public/question-history.js';
import { hasSeenTriviaFact, triviaFactId, reviewedFactSourceFor, reviewedChessSourceFor } from '../related-trivia-facts.js';
import { boardQuestion, makeQuestions, makeRaceQuestions, verifiedSourceFor } from '../questions.js';
import { extraChoiceQuestions } from '../question-expansion-v2.js';

const families = [
  ['Which chess piece moves in an L shape?', 'Which chess piece moves in an L-shape?',
    'In chess, which piece moves in an L shape?', 'A knight in chess moves in an L shape.'],
  ['In chess, which piece moves only diagonally?', 'Which chess piece can only ever move diagonally?',
    'Which chess piece slides diagonally and can never move along a rank or file?',
    'In chess, which piece can move diagonally any number of unobstructed squares?'],
  ['In chess, what is the special move involving the king and a rook called?',
    'What is the chess move called in which the king and a rook move in the same turn?'],
];

test('old, revised and saved question IDs still count for the three reviewed chess facts', () => {
  assert.equal(new Set(families.map(([first]) => triviaFactId(first))).size, 3);
  for (const prompts of families) {
    const canonical = questionHistoryId(prompts[0]);
    assert.ok(validQuestionHistoryId(canonical));
    for (const earlier of prompts) {
      for (const played of [earlier, questionHistoryId(earlier), canonical]) {
        for (const prompt of prompts) {
          assert.equal(triviaFactId(prompt), canonical);
          assert.ok(hasSeenTriviaFact(new Set([played]), prompt));
        }
        for (const prompt of ['Which chess piece looks like a horse’s head?', 'In FIDE chess notation, what move does 0-0-0 record?']) {
          assert.equal(triviaFactId(prompt), questionHistoryId(prompt));
          assert.ok(!hasSeenTriviaFact(new Set([played]), prompt));
        }
      }
    }
  }
});

test('each reviewed fact occupies one slot across choice and true/false, including the race pools', () => {
  for (const deck of [
    makeQuestions('games', 1000, new Set(), 'choice'),
    makeQuestions('games', 1000, new Set(), 'choice+boolean'),
  ]) {
    for (const prompts of families) assert.equal(deck.filter(q => prompts.includes(q.prompt)).length, 1);
  }
  // A race samples at most 160 rows, so growing banks need not include every
  // family on every draw. Any family that is sampled must still appear once.
  const race = makeRaceQuestions('games', 'mixed', true);
  for (const prompts of families) assert.ok(race.filter(q => prompts.includes(q.prompt)).length <= 1);
});

test('an old wording from a phone or a restored raw room history waits behind all available unseen questions', () => {
  const types = 'choice+boolean';
  const total = makeQuestions('games', 1000, new Set(), types).length;
  for (const prompts of families) {
    for (const played of [prompts.at(-1), questionHistoryId(prompts.at(-1))]) {
      const seen = new Set([played]);
      const fresh = makeQuestions('games', total - 1, seen, types);
      assert.equal(fresh.length, total - 1);
      assert.ok(fresh.every(q => !prompts.includes(q.prompt)));
      for (const [level, type] of [[1, 'choice'], [2, 'boolean'], [3, 'choice'], [4, 'choice']]) {
        assert.ok(!prompts.includes(boardQuestion('games', type, level, seen).prompt));
      }
      const exhausted = makeQuestions('games', total, seen, types);
      assert.ok(prompts.includes(exhausted.at(-1).prompt));
    }
  }
});

test('the revised bishop clue excludes the queen and recognises the retired wording in saved history', () => {
  const retired = 'In chess, which piece can move diagonally any number of unobstructed squares?';
  const revised = 'Which chess piece slides diagonally and can never move along a rank or file?';
  const row = extraChoiceQuestions.games.find(([prompt]) => prompt === revised);
  assert.deepEqual(row.slice(1), ['Bishop', 'Pawn', 'Knight', 'King']);
  assert.equal(row.difficulty, 3);
  assert.ok(!extraChoiceQuestions.games.some(([prompt]) => prompt === retired));
  for (const seen of [new Set([retired]), new Set([questionHistoryId(retired)])]) {
    assert.ok(hasSeenTriviaFact(seen, revised));
    assert.equal(triviaFactId(revised), triviaFactId(retired));
  }
  assert.equal(verifiedSourceFor(revised), 'https://handbook.fide.com/chapter/E012023');
  assert.equal(verifiedSourceFor('An unreviewed chess question'), undefined);
});

const musicFamilies = [
  ['How many strings does a standard violin have?', 'How many strings does a violin have?',
    'A standard violin has how many strings?'],
  ['Who composed The Four Seasons?', 'Which composer wrote The Four Seasons?',
    'Which Italian composer wrote the set of violin concertos known as The Four Seasons?'],
  ['Which singer fronted the rock band Queen until his death in 1991?', 'Who was the lead singer of Queen?'],
  ['Which English city did the Beatles come from?', 'In which city were the Beatles formed?'],
];

test('reviewed music rewordings recognise every previously issued ID without grouping different facts', () => {
  assert.equal(new Set(musicFamilies.map(([first]) => triviaFactId(first))).size, 4);
  for (const prompts of musicFamilies) {
    assert.match(reviewedFactSourceFor(prompts[0]), /^https:\/\//);
    assert.equal(reviewedChessSourceFor(prompts[0]), undefined);
    for (const earlier of prompts) {
      for (const played of [earlier, questionHistoryId(earlier)]) {
        for (const prompt of prompts) {
          assert.equal(triviaFactId(prompt), questionHistoryId(prompts[0]));
          assert.ok(hasSeenTriviaFact(new Set([played]), prompt));
        }
        // Same artist/answer/instrument does not mean the same fact.
        for (const other of ['Which singer was originally named Farrokh Bulsara?',
          'Which band was nicknamed “the Fab Four”?',
          'Arrange a standard violin’s open strings from lowest pitch to highest.']) {
          assert.equal(triviaFactId(other), questionHistoryId(other));
          assert.ok(!hasSeenTriviaFact(new Set([played]), other));
        }
      }
    }
  }
});

test('music decks do not repeat reviewed facts, and old phone/room history survives mode changes', () => {
  const full = makeQuestions('music', 10000, new Set(), 'choice');
  for (const prompts of musicFamilies) assert.equal(full.filter(q => prompts.includes(q.prompt)).length, 1);
  // A growing Music bank may exceed the race's 160-row sample. Full quizzes
  // exercise every family; sampled races must never repeat a sampled family.
  const race = makeRaceQuestions('music', 'mixed', true);
  for (const prompts of musicFamilies) assert.ok(race.filter(q => prompts.includes(q.prompt)).length <= 1);
  for (const prompts of musicFamilies) {
    for (const earlier of prompts) {
      for (const played of [earlier, questionHistoryId(earlier)]) {
        const seen = new Set([played]);
        const quiz = makeQuestions('music', full.length - 1, seen, 'choice');
        assert.equal(quiz.length, full.length - 1);
        assert.ok(quiz.every(q => !prompts.includes(q.prompt)));
        // Board Race shares the history even though it chooses a dice difficulty.
        for (const level of [1, 2, 3, 4, 5, 6]) {
          assert.ok(!prompts.includes(boardQuestion('music', 'choice', level, seen).prompt));
        }
        const exhausted = makeQuestions('music', full.length, seen, 'choice');
        assert.ok(prompts.includes(exhausted.at(-1).prompt));
      }
    }
  }
});
