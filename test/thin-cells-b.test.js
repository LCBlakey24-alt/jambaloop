import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedThinCellsB} from '../verified-thin-b-2026-11-30.js';
import {makeQuestions, questionLevelAudit, verifiedSourceFor} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {inQuestionBand} from '../public/play-controls.js';
import {servedRows} from './served-question-helpers.js';

const categories = ['books', 'technology', 'art', 'games', 'animals', 'space', 'language', 'maths'];
const bands = {easy: [1, 2], medium: [3, 4], hard: [5, 6]};
const band = level => level <= 2 ? 'easy' : level <= 4 ? 'medium' : 'hard';
const rows = Object.entries(reviewedThinCellsB).flatMap(([category, entries]) => entries.map(row => ({...row, category})));
const pool = (category, format, skill) => makeQuestions(category, Infinity, new Set(), format, false, 'standard', skill);
const selectedAnswer = row => row.type === 'estimate' ? row.correct : row.correct.map(index => row.options[index]);

test('batch B covers only its eight categories with 126 estimate and ordering records', () => {
  assert.deepEqual(Object.keys(reviewedThinCellsB).sort(), [...categories].sort());
  assert.equal(rows.length, 126);
  assert.ok(rows.every(row => row.type === 'estimate' || row.type === 'order'));
});

test('every estimate and ordering cell in these categories now holds at least five questions per band', () => {
  for (const category of categories) {
    for (const format of ['estimate', 'order']) {
      for (const skill of Object.keys(bands)) {
        const dealt = pool(category, format, skill);
        assert.ok(dealt.length >= 5, `${category}/${format}/${skill} has ${dealt.length}`);
        assert.ok(dealt.every(row => inQuestionBand(row.difficulty, skill)), `${category}/${format}/${skill} band leak`);
      }
    }
  }
});

test('each new record has provenance, scope, a grade inside its band and a unique id and prompt', () => {
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  assert.equal(new Set(rows.map(row => questionHistoryId(row.prompt))).size, rows.length);
  for (const row of rows) {
    assert.match(row.id, /^thin-b-/, row.id);
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 6, row.id);
    const [low, high] = bands[band(row.difficulty)];
    assert.ok(row.difficulty >= low && row.difficulty <= high, row.id);
    assert.ok(inQuestionBand(row.difficulty, band(row.difficulty)), row.id);
    assert.ok(row.prompt.length <= 140, row.id);
    assert.ok(row.evidence?.length > 15, row.id);
    assert.ok(row.factualScope?.length > 10, row.id);
    assert.equal(row.verifiedOn, '2026-11-30', row.id);
    assert.equal(row.reviewedOn, '2026-11-30', row.id);
    assert.ok(['verified', 'derived'].includes(row.status), row.id);
    if (row.status === 'derived') assert.ok(row.derivation?.length > 3, row.id);
    if (row.mayChange) assert.equal(row.asOf, '2026-11-30', row.id);
    const sources = [row.source].flat();
    assert.ok(sources.length > 0, row.id);
    for (const url of sources) assert.equal(new URL(url).protocol, 'https:', row.id);
    if (row.type === 'estimate') {
      assert.ok(Number.isFinite(row.answer), row.id);
      assert.ok(row.min < row.answer && row.answer < row.max, row.id);
      assert.equal(typeof row.unit, 'string', row.id);
    } else {
      assert.equal(row.answer.length, 4, row.id);
      assert.equal(new Set(row.answer).size, 4, row.id);
    }
  }
  assert.deepEqual(questionLevelAudit(), []);
});

test('every new record still drawn is reachable through the real selector with its answer, current grade and source', () => {
  const served = rows.flatMap(row => servedRows(row.category, [row]));
  assert.ok(served.length >= rows.length * 0.7, `${served.length} of ${rows.length} still drawn`);
  for (const row of served) {
    const dealt = pool(row.category, row.type, band(row.difficulty));
    const actual = dealt.find(question => question.prompt === row.prompt);
    assert.ok(actual, row.id);
    assert.equal(actual.type, row.type, row.id);
    assert.equal(actual.difficulty, row.difficulty, row.id);
    assert.deepEqual(selectedAnswer(actual), row.answer, row.id);
    assert.deepEqual(verifiedSourceFor(actual.prompt), row.source, row.id);
    if (row.type === 'estimate') {
      assert.equal(actual.unit, row.unit, row.id);
      assert.ok(actual.min < actual.correct && actual.correct < actual.max, row.id);
    }
    const seen = new Set(dealt.filter(question => question.prompt !== row.prompt).map(question => questionHistoryId(question.prompt)));
    assert.equal(pool(row.category, row.type, band(row.difficulty)).length, dealt.length, row.id);
    assert.equal(makeQuestions(row.category, 1, seen, row.type, false, 'standard', band(row.difficulty))[0].prompt, row.prompt, row.id);
  }
});
