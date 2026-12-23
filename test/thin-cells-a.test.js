import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedThinCellsA} from '../verified-thin-a-2026-11-30.js';
import {makeQuestions, questionLevelAudit, verifiedSourceFor} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {inQuestionBand} from '../public/play-controls.js';
import {servedRows} from './served-question-helpers.js';

// Thin-cell batch A (30 November 2026): estimate and ordering supply for nine
// everyday topics, checked through the real selectors rather than raw arrays.
const topics = ['general', 'history', 'news', 'christmas', 'entertainment', 'geography', 'science', 'food', 'music'];
const bands = ['easy', 'medium', 'hard'];
const formats = ['estimate', 'order'];
const bandOf = level => level <= 2 ? 'easy' : level <= 4 ? 'medium' : 'hard';
const rows = Object.entries(reviewedThinCellsA).flatMap(([category, entries]) => entries.map(row => ({...row, category})));
const deal = (topic, format, band) => makeQuestions(topic, Infinity, new Set(), format, topic === 'christmas', 'standard', band);
const selectedAnswer = row => row.type === 'estimate' ? row.correct : row.correct.map(index => row.options[index]);

test('batch A covers only its nine topics with 155 estimate and ordering records', () => {
  assert.deepEqual(Object.keys(reviewedThinCellsA).sort(), [...topics].sort());
  assert.equal(rows.length, 155);
  for (const row of rows) assert.ok(formats.includes(row.type), row.id);
});

test('every estimate and ordering cell in the nine topics now deals at least five questions per band', () => {
  for (const topic of topics) for (const format of formats) for (const band of bands) {
    const dealt = deal(topic, format, band);
    assert.ok(dealt.length >= 5, `${topic}/${format}/${band} has ${dealt.length}`);
    for (const question of dealt) assert.ok(inQuestionBand(question.difficulty, band), `${topic}/${format}/${band}: ${question.prompt}`);
  }
});

test('every new record is sourced, scoped, uniquely identified and graded inside a band', () => {
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  assert.equal(new Set(rows.map(row => questionHistoryId(row.prompt))).size, rows.length);
  for (const row of rows) {
    assert.match(row.id, /^thin-a-[a-z0-9-]+$/, row.id);
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 6, row.id);
    assert.ok(row.prompt.length <= 140, row.id);
    assert.ok(row.evidence?.length > 15 && row.factualScope?.length > 10, row.id);
    const sources = [row.source].flat();
    assert.ok(sources.length >= 1, row.id);
    for (const url of sources) assert.equal(new URL(url).protocol, 'https:', row.id);
    assert.equal(row.reviewedOn, '2026-11-30', row.id);
    assert.equal(row.verifiedOn, '2026-11-30', row.id);
    if (row.mayChange) assert.equal(row.asOf, '2026-11-30', row.id);
    if (row.answerMethod === 'derived') assert.ok(row.derivation, row.id);
    if (row.type === 'order') {
      assert.equal(row.answer.length, 4, row.id);
      assert.equal(new Set(row.answer).size, 4, row.id);
    } else {
      assert.ok(Number.isFinite(row.answer) && row.min < row.answer && row.answer < row.max, row.id);
      assert.equal(typeof row.unit, 'string', row.id);
    }
  }
  assert.deepEqual(questionLevelAudit(), []);
});

test('each addition still drawn is reachable with its authored answer, current grade, band and source', () => {
  const served = rows.flatMap(row => servedRows(row.category, [row]));
  assert.ok(served.length >= rows.length * 0.7, `${served.length} of ${rows.length} still drawn`);
  for (const row of served) {
    const pool = deal(row.category, row.type, bandOf(row.difficulty));
    const actual = pool.find(question => question.prompt === row.prompt);
    assert.ok(actual, row.id);
    assert.equal(actual.difficulty, row.difficulty, row.id);
    assert.equal(actual.type, row.type, row.id);
    assert.deepEqual(selectedAnswer(actual), row.answer, row.id);
    assert.deepEqual(verifiedSourceFor(actual.prompt), row.source, row.id);
    if (row.type === 'estimate') {
      assert.equal(actual.unit, row.unit, row.id);
      assert.ok(actual.min < actual.correct && actual.correct < actual.max, row.id);
    }
  }
});

test('news additions name the year or edition they describe', () => {
  for (const row of rows.filter(item => item.category === 'news')) {
    assert.match(`${row.prompt} ${row.factualScope}`, /20[12]\d/, row.id);
  }
});
