import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedDepth2December1} from '../verified-depth-2-2026-12-01.js';
import {makeQuestions, questionLevelAudit, verifiedSourceFor} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {inQuestionBand} from '../public/play-controls.js';
import {isLevelData, servedRows} from './served-question-helpers.js';

// Categories whose estimate and ordering cells this batch brought to ten per band.
const finished = ['maths', 'nba', 'nfl', 'nhl', 'f1', 'football', 'space', 'sports', 'language'];
const bands = {easy: [1, 2], medium: [3, 4], hard: [5, 6]};
const bandOf = level => Object.entries(bands).find(([, [low, high]]) => level >= low && level <= high)[0];
const rows = Object.entries(reviewedDepth2December1).flatMap(([category, entries]) => entries.map(row => ({...row, category})));
// The rows still in the draw, at their level on the shared scale.
const served = rows.flatMap(row => servedRows(row.category, [row]));
const deal = (category, type, band) => makeQuestions(category, Infinity, new Set(), type, false, 'standard', band);
const selectedAnswer = row => row.type === 'estimate' ? row.correct : row.correct.map(index => row.options[index]);

test('depth batch 2 adds only estimate and ordering records to finished categories', () => {
  assert.deepEqual(Object.keys(reviewedDepth2December1).sort(), [...finished].sort());
  for (const row of rows) assert.ok(['estimate', 'order'].includes(row.type), row.id);
});

test('every estimate and ordering cell in a finished category deals at least ten questions per band', () => {
  for (const category of finished) {
    for (const type of ['estimate', 'order']) {
      for (const band of Object.keys(bands)) {
        const dealt = deal(category, type, band);
        assert.ok(dealt.length >= 10, `${category}/${type}/${band} has ${dealt.length}`);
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
    assert.match(row.id, /^depth2-[a-z0-9-]+$/, row.id);
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 6, row.id);
    assert.equal(row.verifiedOn, '2026-12-01', row.id);
    assert.equal(row.reviewedOn, '2026-12-01', row.id);
    assert.ok(['verified', 'derived'].includes(row.status), row.id);
    if (row.status === 'derived') assert.ok(row.derivation?.length > 3, row.id);
    if (row.mayChange) assert.equal(row.asOf, '2026-12-01', row.id);
    assert.ok(row.evidence?.length > 15, row.id);
    assert.ok(row.factualScope?.length > 10, row.id);
    assert.ok(row.prompt.length <= 140, row.id);
    const sources = [row.source].flat();
    assert.ok(sources.length > 0, row.id);
    for (const url of sources) assert.equal(new URL(url).protocol, 'https:', row.id);
  }
  assert.deepEqual(questionLevelAudit(), []);
});

test('new prompts do not repeat any prompt already in the shared bank', () => {
  const mine = new Set(rows.map(row => questionHistoryId(row.prompt)));
  for (const category of finished) {
    for (const type of ['estimate', 'order']) {
      const ids = deal(category, type, 'mixed').map(row => questionHistoryId(row.prompt));
      assert.equal(new Set(ids).size, ids.length, `${category}/${type}`);
    }
  }
  // Each new record is the only row with its wording in its own category and format.
  for (const row of served) {
    const same = deal(row.category, row.type, 'mixed').filter(question => questionHistoryId(question.prompt) === questionHistoryId(row.prompt));
    assert.equal(same.length, 1, row.id);
  }
  assert.ok(mine.size === rows.length);
});

test('estimates have a unit and a sensible range; orders have four distinct items with a direction', () => {
  for (const row of rows.filter(row => row.type === 'estimate')) {
    assert.ok(Number.isFinite(row.answer), row.id);
    assert.equal(typeof row.unit, 'string', row.id);
    assert.ok(row.min < row.answer && row.answer < row.max, row.id);
  }
  for (const row of rows.filter(row => row.type === 'order')) {
    assert.equal(row.answer.length, 4, row.id);
    assert.equal(new Set(row.answer).size, 4, row.id);
    assert.ok(row.answer.every(item => typeof item === 'string' && item.length > 0), row.id);
    assert.match(row.prompt, /order|arrange/i, row.id);
    assert.match(row.prompt, /first|smallest to largest|earliest to latest|shortest to longest|lowest to highest/i, row.id);
  }
});

test('each new record is reachable through the real selector with its authored answer, grade and source', () => {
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

test('no new prompt repeats the exact wording of a prompt in any other bank file', async () => {
  const {readdirSync, readFileSync} = await import('node:fs');
  const root = new URL('../', import.meta.url);
  const files = readdirSync(root).filter(name => name.endsWith('.js') && name !== 'verified-depth-2-2026-12-01.js' && !isLevelData(name));
  const corpus = files.map(name => readFileSync(new URL(name, root), 'utf8')).join('\n');
  for (const row of rows) assert.ok(!corpus.includes(row.prompt), row.id);
});
