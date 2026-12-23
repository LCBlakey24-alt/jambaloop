import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedThinTopicsDecember8} from '../verified-thin-topics-2026-12-08.js';
import {boardQuestion, choiceRowsForAudit, makeQuestions, questionCategories, questionLevelAudit, verifiedSourceFor} from '../questions.js';
import {questionAudit, verifiedChoiceQuestions} from '../verified-questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {inQuestionBand} from '../public/play-controls.js';
import {factsCheckedOn} from '../public/content-date.js';
import {servedRows} from './served-question-helpers.js';
import {reviewedDistractors} from '../numeric-distractors-2026-11-30.js';

// Floors for the multiple-choice rows each deepened topic offers, counted the
// way the content audit counts them (choiceRowsForAudit). They only go up.
const floors = {christmas: 200, entertainment: 200, language: 200, technology: 200, news: 200};
const rows = Object.values(reviewedThinTopicsDecember8).flat();
const bands = ['easy', 'medium', 'hard'];
const bandOf = level => bands.find(band => inQuestionBand(level, band));
const normalise = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

test('deepened topics keep at least their floor of multiple-choice rows, spread across every band', () => {
  const counts = {};
  for (const {category, level} of choiceRowsForAudit()) {
    const topic = counts[category] ??= {all: 0, easy: 0, medium: 0, hard: 0};
    topic.all++;
    topic[bandOf(level)]++;
  }
  for (const [topic, floor] of Object.entries(floors)) {
    assert.ok(counts[topic].all >= floor, `${topic}: ${counts[topic].all} rows, floor ${floor}`);
    for (const band of bands) assert.ok(counts[topic][band] >= 30, `${topic}/${band}: ${counts[topic][band]}`);
  }
  assert.deepEqual(Object.keys(reviewedThinTopicsDecember8).sort(), Object.keys(floors).sort());
});

test('records carry ids, grades, provenance and scope', () => {
  const ids = new Set();
  for (const row of rows) {
    assert.match(row.id, /^thin8-[a-z0-9]+(?:-[a-z0-9]+)*$/, row.id);
    assert.ok(!ids.has(row.id), `duplicate id ${row.id}`);
    ids.add(row.id);
    assert.equal(row.type, 'choice', row.id);
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 5, row.id);
    assert.equal(row.status, 'verified', row.id);
    assert.equal(row.verifiedOn, '2026-12-08', row.id);
    assert.equal(row.reviewedOn, '2026-12-08', row.id);
    assert.equal(new URL(row.source).protocol, 'https:', row.id);
    assert.ok(!/wikipedia\.org/.test(row.source), `${row.id} must cite more than Wikipedia`);
    assert.ok(row.evidence.length > 20, row.id);
    assert.ok(row.factualScope.trim().length >= 3, row.id);
    assert.equal(typeof row.mayChange, 'boolean', row.id);
    assert.ok(Object.isFrozen(row), row.id);
  }
});

test('one correct answer among four distinct options, with no length giveaway', () => {
  for (const row of rows) {
    assert.ok(row.prompt.trim().endsWith('?'), row.id);
    assert.equal(row.distractors.length, 3, row.id);
    const options = [row.answer, ...row.distractors];
    assert.ok(options.every(option => typeof option === 'string' && option.trim()), row.id);
    assert.equal(new Set(options.map(normalise)).size, 4, `${row.id}: options must be distinct`);
    assert.ok(!options.some(option => /all of the above|none of the above/i.test(option)), row.id);
    const longest = Math.max(...row.distractors.map(option => option.length));
    assert.ok(row.answer.length <= Math.max(2 * longest, longest + 12), `${row.id}: answer stands out by length`);
  }
  for (const [topic, entries] of Object.entries(reviewedThinTopicsDecember8)) {
    for (const row of entries) assert.ok(verifiedChoiceQuestions[topic].includes(row), row.id);
  }
  assert.deepEqual(questionAudit(), []);
});

test('nothing is phrased as a current state: answers that could change are pinned to a year', () => {
  // The time-sensitive register (test/time-sensitive-recheck.test.js) dates its
  // re-check 1 December 2026, so these rows pin the year in the prompt instead.
  for (const row of rows) assert.equal(row.mayChange, false, row.id);
  for (const id of ['thin8-xmas-white-last', 'thin8-xmas-solstice-2026']) {
    assert.match(rows.find(row => row.id === id).prompt, /\b2026\b/, id);
  }
});

test('every record reaches its band in the live draw with its answer, level and citation', () => {
  for (const [category, entries] of Object.entries(reviewedThinTopicsDecember8)) {
    const dealt = {};
    for (const band of bands) {
      dealt[band] = new Map(makeQuestions(category, Infinity, new Set(), 'choice', true, 'standard', band)
        .map(question => [question.prompt, question]));
    }
    const served = servedRows(category, entries);
    assert.ok(served.length >= entries.length * 0.5, `${category}: ${served.length} of ${entries.length} still drawn`);
    for (const row of served) {
      const question = dealt[bandOf(row.difficulty)].get(row.prompt);
      assert.ok(question, `${row.id} reaches ${category}/${bandOf(row.difficulty)}`);
      assert.equal(question.difficulty, row.difficulty, row.id);
      assert.equal(question.options[question.correct], row.answer, row.id);
      assert.deepEqual([...question.options].sort(), [row.answer, ...reviewedDistractors(row.prompt, row.answer, row.distractors)].sort(), row.id);
      assert.equal(verifiedSourceFor(row.prompt), row.source, row.id);
    }
  }
  assert.deepEqual(questionLevelAudit(), []);
});

test('no record repeats a prompt already in any bank', () => {
  const own = new Set(rows.map(row => questionHistoryId(row.prompt)));
  assert.equal(own.size, rows.length, 'no duplicate prompts within the pack');
  const others = new Set();
  for (const category of questionCategories) {
    for (const format of ['choice', 'boolean', 'estimate', 'order']) {
      for (const question of makeQuestions(category, Infinity, new Set(), format, true, 'standard', 'mixed')) {
        const id = questionHistoryId(question.prompt);
        if (!own.has(id)) others.add(id);
      }
    }
  }
  for (const row of rows) assert.ok(!others.has(questionHistoryId(row.prompt)), `${row.id} duplicates an existing prompt`);
});

test('Board Race level 1 and level 6 pools fill a twelve-question board without a repeat', () => {
  // Until 23 December 2026 these pools were kept to twelve or fewer. The level
  // scale filled them out, so a board no longer has to show a whole pool.
  for (const category of Object.keys(reviewedThinTopicsDecember8)) {
    for (const level of [1, 6]) {
      const seen = new Set();
      for (let draw = 0; draw < 12; draw++) {
        const {prompt, difficulty} = boardQuestion(category, 'choice', level, seen);
        assert.equal(difficulty, level, prompt);
        assert.ok(!seen.has(prompt), `${category} level ${level} repeats after ${seen.size}: ${prompt}`);
        seen.add(prompt);
      }
    }
  }
});

test('this bounded pack does not move the whole-library facts-checked date', () => {
  assert.notEqual(factsCheckedOn, '2026-12-08');
});
