import assert from 'node:assert/strict';
import test from 'node:test';
import { questionHistoryId, validQuestionHistoryId } from '../public/question-history.js';
import { hasSeenTriviaFact, triviaFactId } from '../related-trivia-facts.js';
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
    makeRaceQuestions('games', 'mixed', true),
  ]) {
    for (const prompts of families) assert.equal(deck.filter(q => prompts.includes(q.prompt)).length, 1);
  }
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
