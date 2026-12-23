import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedThinCNovember30} from '../verified-thin-c-2026-11-30.js';
import {makeQuestions, questionLevelAudit, verifiedSourceFor} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {inQuestionBand} from '../public/play-controls.js';
import {servedRows} from './served-question-helpers.js';

const categories = ['sports', 'football', 'nba', 'nfl', 'nhl', 'f1', 'olympics', 'disney', 'superheroes'];
const bands = {easy: [1, 2], medium: [3, 4], hard: [5, 6]};
const bandOf = level => Object.entries(bands).find(([, [low, high]]) => level >= low && level <= high)[0];
const rows = Object.entries(reviewedThinCNovember30).flatMap(([category, entries]) => entries.map(row => ({...row, category})));
const deal = (category, type, band) => makeQuestions(category, Infinity, new Set(), type, false, 'standard', band);
const selectedAnswer = row => row.type === 'estimate' ? row.correct : row.correct.map(index => row.options[index]);

test('batch C covers only its nine categories with estimate and ordering records', () => {
  assert.deepEqual(Object.keys(reviewedThinCNovember30).sort(), [...categories].sort());
  assert.equal(rows.length, 127);
  for (const row of rows) assert.ok(['estimate', 'order'].includes(row.type), row.id);
});

test('every estimate and ordering cell in batch C categories now deals at least five questions per band', () => {
  for (const category of categories) {
    for (const type of ['estimate', 'order']) {
      for (const band of Object.keys(bands)) {
        const dealt = deal(category, type, band);
        assert.ok(dealt.length >= 5, `${category}/${type}/${band} has ${dealt.length}`);
        assert.ok(dealt.every(row => inQuestionBand(row.difficulty, band)), `${category}/${type}/${band}`);
        assert.equal(new Set(dealt.map(row => questionHistoryId(row.prompt))).size, dealt.length, `${category}/${type}/${band}`);
      }
    }
  }
});

test('every new record has provenance, scope, a stable unique id and a grade inside its band', () => {
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  assert.equal(new Set(rows.map(row => questionHistoryId(row.prompt))).size, rows.length);
  for (const row of rows) {
    assert.match(row.id, /^thin-c-[a-z0-9-]+$/, row.id);
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 6, row.id);
    const [low, high] = bands[bandOf(row.difficulty)];
    assert.ok(row.difficulty >= low && row.difficulty <= high, row.id);
    assert.equal(row.verifiedOn, '2026-11-30', row.id);
    assert.equal(row.reviewedOn, '2026-11-30', row.id);
    assert.ok(['verified', 'derived'].includes(row.status), row.id);
    if (row.status === 'derived') assert.ok(row.derivation, row.id);
    if (row.mayChange) assert.equal(row.asOf, '2026-11-30', row.id);
    assert.ok(row.evidence?.length > 15, row.id);
    assert.ok(row.factualScope?.length > 15, row.id);
    assert.ok(row.prompt.length <= 140, row.id);
    const sources = [row.source].flat();
    assert.ok(sources.length > 0, row.id);
    for (const url of sources) assert.equal(new URL(url).protocol, 'https:', row.id);
  }
  assert.deepEqual(questionLevelAudit(), []);
});

test('estimates have a unit and a sensible range; orders have four distinct items', () => {
  for (const row of rows.filter(row => row.type === 'estimate')) {
    assert.ok(Number.isFinite(row.answer), row.id);
    assert.ok(row.unit?.length > 0, row.id);
    assert.ok(row.min < row.answer && row.answer < row.max, row.id);
  }
  for (const row of rows.filter(row => row.type === 'order')) {
    assert.equal(row.answer.length, 4, row.id);
    assert.equal(new Set(row.answer).size, 4, row.id);
    assert.ok(row.answer.every(item => typeof item === 'string' && item.length > 0), row.id);
    assert.match(row.prompt, /order/i, row.id);
  }
});

test('each new record still drawn is reachable through the real selector with its authored answer, current grade and source', () => {
  const served = rows.flatMap(row => servedRows(row.category, [row]));
  assert.ok(served.length >= rows.length * 0.7, `${served.length} of ${rows.length} still drawn`);
  for (const row of served) {
    const pool = deal(row.category, row.type, bandOf(row.difficulty));
    const actual = pool.find(question => question.prompt === row.prompt);
    assert.ok(actual, row.id);
    assert.equal(actual.type, row.type, row.id);
    assert.equal(actual.difficulty, row.difficulty, row.id);
    assert.deepEqual(selectedAnswer(actual), row.answer, row.id);
    assert.deepEqual(verifiedSourceFor(actual.prompt), row.source, row.id);
    if (row.type === 'estimate') {
      assert.equal(actual.unit, row.unit, row.id);
      assert.equal(actual.min, row.min, row.id);
      assert.equal(actual.max, row.max, row.id);
    }
  }
});
