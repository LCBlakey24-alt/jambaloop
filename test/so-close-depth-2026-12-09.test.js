import assert from 'node:assert/strict';
import test from 'node:test';
import {soCloseBank, soCloseAudit, soCloseSourceFor} from '../so-close-bank.js';
import {measurementsDecember09} from '../so-close-depth-2026-12-09.js';
import {makeSoCloseQuestions} from '../questions.js';
import {categories} from '../public/game-config.js';
import {questionHistoryId} from '../public/question-history.js';
import {factsCheckedOn} from '../public/content-date.js';

const pool = (category, band) => makeSoCloseQuestions(category, 100000, new Set(), category === 'christmas', band);

// Before 9 December 2026 every topic had exactly ten or eleven Easy estimates.
test('So Close keeps its Easy depth: ten per topic everywhere, more where the pack landed', () => {
  assert.ok(soCloseBank.length >= 98, `${soCloseBank.length} dedicated measurements`);
  for (const [category] of categories.filter(([id]) => id !== 'mixed')) {
    for (const band of ['easy', 'medium', 'hard']) assert.ok(pool(category, band).length >= 10, `${category} ${band}`);
  }
  assert.ok(pool('space', 'easy').length >= 15);
  assert.ok(pool('animals', 'easy').length >= 12);
  assert.ok(pool('geography', 'easy').length >= 14);
  assert.ok(pool('mixed', 'easy').length >= 184);
});

test('each 9 December measurement is sourced, scoped and inside a fair range', () => {
  assert.ok(measurementsDecember09.length >= 14);
  assert.deepEqual(soCloseAudit(), []);
  assert.equal(new Set(measurementsDecember09.map(row => row.id)).size, measurementsDecember09.length);
  for (const row of measurementsDecember09) {
    assert.ok(soCloseBank.includes(row), row.id);
    assert.ok(['space', 'animals', 'geography'].includes(row.category), row.id);
    assert.ok(row.difficulty >= 1 && row.difficulty <= 3, `${row.id} is Easy or Medium`);
    assert.match(row.source, /^https:\/\/(?:science\.nasa\.gov|www\.nasa\.gov|www\.nhm\.ac\.uk|www\.nationalgeographic\.com|www\.nationalparks\.uk|oceanservice\.noaa\.gov|www\.lakedistrict\.gov\.uk)\//, row.id);
    assert.equal(soCloseSourceFor(row.prompt), row.source);
    assert.equal(row.status, 'sourced');
    // One row took a dropped row's place when every source was read again.
    assert.equal(row.reviewedOn, row.id === 'space-station-orbit-minutes' ? '2026-12-24' : '2026-12-09');
    assert.ok(row.evidence.length >= 30 && row.factualScope.length >= 15, row.id);
    assert.ok(row.prompt.endsWith('?') && row.prompt.length <= 120, row.id);
    assert.ok(row.min === 0 || row.min < row.answer, row.id);
    // The answer must not sit in the middle of the range, where a blind guess would land.
    assert.notEqual(row.answer * 2, row.min + row.max, row.id);
    assert.ok(row.max - row.min >= 5, row.id);
  }
  // Questions that could change name their year.
  for (const row of measurementsDecember09.filter(item => /National Parks/.test(item.prompt))) assert.match(row.prompt, /^In 2026, /, row.id);
});

test('no new measurement repeats a question already in its topic', () => {
  const fresh = new Set(measurementsDecember09.map(row => row.prompt));
  for (const category of ['space', 'animals', 'geography']) {
    const all = pool(category, 'mixed');
    assert.equal(new Set(all.map(row => questionHistoryId(row.prompt))).size, all.length, category);
    const old = all.filter(row => !fresh.has(row.prompt));
    for (const row of all.filter(item => fresh.has(item.prompt))) {
      // Same number and same unit in one topic would be the same fact asked twice.
      const twins = old.filter(other => other.correct === row.correct && other.unit === row.unit);
      assert.deepEqual(twins.map(other => other.prompt), [], row.prompt);
    }
  }
});

test('a family on one topic and Easy gets three games of five in space before a repeat', () => {
  const seen = new Set();
  const served = [];
  for (let game = 0; game < 3; game++) {
    const round = makeSoCloseQuestions('space', 5, seen, false, 'easy');
    assert.equal(round.length, 5);
    for (const question of round) {
      assert.ok(question.difficulty <= 2, question.prompt);
      seen.add(questionHistoryId(question.prompt));
      served.push(question.prompt);
    }
  }
  assert.equal(new Set(served).size, 15);
  const fresh = new Set(measurementsDecember09.filter(row => row.category === 'space' && row.difficulty <= 2).map(row => row.prompt));
  assert.equal(served.filter(prompt => fresh.has(prompt)).length, fresh.size, 'every new Easy space question is reached');
});

test('a bounded pack does not move the full-library fact-check date', () => {
  assert.equal(factsCheckedOn, '2026-12-23');
});
