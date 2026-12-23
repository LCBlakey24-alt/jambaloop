import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedDepthFour} from '../verified-depth-4-2026-12-01.js';
import {makeQuestions, questionLevelAudit, verifiedSourceFor} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {inQuestionBand} from '../public/play-controls.js';
import {servedRows} from './served-question-helpers.js';

// Depth batch 4 (1 December 2026): estimate and ordering cells deepened from
// five to ten questions per band, checked through the real selectors.
const finished = ['books', 'art', 'technology', 'music', 'entertainment', 'news', 'christmas'];
const bands = ['easy', 'medium', 'hard'];
const formats = ['estimate', 'order'];
const bandOf = level => level <= 2 ? 'easy' : level <= 4 ? 'medium' : 'hard';
const rows = Object.entries(reviewedDepthFour).flatMap(([category, entries]) => entries.map(row => ({...row, category})));
// The rows still in the draw, at their level on the shared scale.
const served = rows.flatMap(row => servedRows(row.category, [row]));
const deal = (topic, format, band) => makeQuestions(topic, Infinity, new Set(), format, topic === 'christmas', 'standard', band);
const selectedAnswer = row => row.type === 'estimate' ? row.correct : row.correct.map(index => row.options[index]);

test('depth batch 4 covers exactly its finished categories with estimate and ordering records', () => {
  assert.deepEqual(Object.keys(reviewedDepthFour).sort(), [...finished].sort());
  for (const row of rows) assert.ok(formats.includes(row.type), row.id);
});

test('every estimate and ordering cell in the finished categories deals at least ten questions per band', () => {
  for (const topic of finished) for (const format of formats) for (const band of bands) {
    const dealt = deal(topic, format, band);
    assert.ok(dealt.length >= 10, `${topic}/${format}/${band} has ${dealt.length}`);
    for (const question of dealt) assert.ok(inQuestionBand(question.difficulty, band), `${topic}/${format}/${band}: ${question.prompt}`);
  }
});

test('every new record is sourced, scoped, uniquely identified and graded inside a band', () => {
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  assert.equal(new Set(rows.map(row => questionHistoryId(row.prompt))).size, rows.length);
  for (const row of rows) {
    assert.match(row.id, /^depth4-[a-z0-9-]+$/, row.id);
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 6, row.id);
    assert.ok(row.prompt.length <= 140, row.id);
    assert.ok(row.evidence?.length > 15 && row.factualScope?.length > 10, row.id);
    const sources = [row.source].flat();
    assert.ok(sources.length >= 1, row.id);
    for (const url of sources) assert.equal(new URL(url).protocol, 'https:', row.id);
    assert.equal(row.reviewedOn, '2026-12-01', row.id);
    // Records citing only Wikipedia are 'sourced', not independently verified; the rest are verified.
    const wikiOnly = sources.every(url => url.startsWith('https://en.wikipedia.org/'));
    if (wikiOnly) {
      assert.equal(row.status, 'sourced', row.id);
      assert.equal(row.verifiedOn, undefined, row.id);
      assert.match(row.sourceNote, /re-check/, row.id);
    } else {
      assert.equal(row.status, 'verified', row.id);
      assert.equal(row.verifiedOn, '2026-12-01', row.id);
    }
    if (row.mayChange) assert.equal(row.asOf, '2026-12-01', row.id);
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

test('no new prompt shares its wording with another question in any bank', () => {
  // The live draw keeps one row per prompt identity, so a clash with any other
  // bank (in this topic or in Mixed Bag) would sometimes deal the other row.
  // Repeated shuffled draws make a hidden clash fail with near certainty.
  for (let draw = 0; draw < 12; draw++) {
    for (const format of formats) {
      const mixed = new Map(makeQuestions('mixed', Infinity, new Set(), format, true, 'standard', 'mixed').map(question => [question.prompt, question]));
      for (const row of served.filter(item => item.type === format)) {
        const own = deal(row.category, row.type, bandOf(row.difficulty)).find(question => question.prompt === row.prompt);
        assert.deepEqual(own && selectedAnswer(own), row.answer, row.id);
        const inMixed = mixed.get(row.prompt);
        if (inMixed) assert.deepEqual(selectedAnswer(inMixed), row.answer, row.id);
      }
    }
  }
});

test('each addition is reachable with its authored answer, grade, band and source', () => {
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
    assert.match(`${row.prompt} ${row.factualScope}`, /(19|20)\d\d/, row.id);
  }
});
