import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import {gridQuestionCatalogue, makeGridBoard} from '../grid-gambit-bank.js';
import {questionHistoryId} from '../public/question-history.js';
import {triviaHistoryRank} from '../related-trivia-facts.js';

function fixedShuffle(t) {
  const random = t.mock.method(crypto, 'randomInt', () => 0);
  syncBuiltinESMExports();
  t.after(() => { random.mock.restore(); syncBuiltinESMExports(); });
}
const wantedFor = category => [category, 'news', 'books', 'language', 'maths', 'animals'];
const otherTopics = wanted => gridQuestionCatalogue.filter(row => !wanted.includes(row.category)).map(row => row.historyId);
const tierFor = category => gridQuestionCatalogue.filter(row => row.category === category && row.difficulty === 1);

test('an exhausted Grid Gambit tier prefers its oldest fact over a recent sourced question', t => {
  fixedShuffle(t);
  const tier = tierFor('art'), wanted = wantedFor('art');
  const seen = new Set([...otherTopics(wanted), ...tier.map(row => row.historyId)]);
  const before = [...seen];
  const board = makeGridBoard(seen);
  assert.deepEqual(new Set(board.map(column => column.category)), new Set(wanted));
  const column = board.find(column => column.category === 'art');
  assert.equal(column.questions[0].historyId, tier[0].historyId);
  assert.deepEqual(column.questions.map(question => question.difficulty), [1, 2, 3, 4, 5, 6]);
  assert.equal(new Set(board.flatMap(column => column.questions.map(question => question.historyId))).size, 36);
  assert.deepEqual([...seen], before, 'preparing unused tiles never records them as asked');
});

test('the latest corrected or retired Grid stem controls its replay age', t => {
  fixedShuffle(t);
  const tier = tierFor('sports'), corrected = tier.find(row => row.replaces), wanted = wantedFor('sports');
  assert.ok(corrected);
  for (const key of [corrected.prompt, questionHistoryId(corrected.prompt), corrected.replaces, corrected.historyId]) {
    const seen = new Set([...otherTopics(wanted), corrected.historyId,
      ...tier.filter(row => row !== corrected).map(row => row.historyId)]);
    seen.delete(key);
    seen.add(key);
    const column = makeGridBoard(seen).find(column => column.category === 'sports');
    assert.ok(column);
    assert.equal(column.questions[0].historyId, tier[0].historyId);
  }
});

test('exhausted grid selection preserves distinct answers while preferring available older facts', t => {
  fixedShuffle(t);
  const seen = new Set([...gridQuestionCatalogue].reverse().map(row => row.historyId));
  const rank = triviaHistoryRank(seen);
  const board = makeGridBoard(seen), selected = board.flatMap(column => column.questions);
  const answerKey = value => {
    const normal = value.normalize('NFKC').trim().toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ').replace(/^(?:the|an?) /, '');
    const number = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ').indexOf(normal);
    return number < 0 ? normal : String(number);
  };
  const answers = new Set(selected.map(question => answerKey(question.options[question.correct])));
  assert.equal(answers.size, 36);
  for (const question of selected) {
    const row = gridQuestionCatalogue.find(row => row.category === question.category && row.prompt === question.prompt);
    const age = entry => Math.max(rank(entry.prompt), entry.replaces ? rank(entry.replaces) : -1);
    const older = gridQuestionCatalogue.filter(candidate => candidate.category === row.category &&
      candidate.difficulty === row.difficulty && age(candidate) < age(row));
    assert.ok(older.every(candidate => answers.has(answerKey(candidate.answer))),
      'A newer question may displace an older one only to preserve the board’s distinct answers');
  }
});
