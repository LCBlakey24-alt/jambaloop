import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewedRound3December12, familyMixRound3December12 } from '../verified-round3-2026-12-12.js';
import { choiceRowsForAudit, formatRowsForAudit, makeQuestions, verifiedSourceFor } from '../questions.js';
import { inQuestionBand } from '../public/play-controls.js';
import { servedRows } from './served-question-helpers.js';
import { triviaFactId } from '../related-trivia-facts.js';
import { factsCheckedOn } from '../public/content-date.js';

const shared = Object.entries(reviewedRound3December12).flatMap(([topic, rows]) => rows.map(row => ({ ...row, topic })));
const all = [...shared, ...familyMixRound3December12];
const bandOf = level => ['easy', 'medium', 'hard'].find(band => inQuestionBand(level, band));
const answerOf = q => q.type === 'order' ? q.correct.map(index => q.options[index])
  : q.type === 'boolean' ? q.options[q.correct] === 'True' : q.correct;

test('every ported or new row is checked, cited and honestly labelled', () => {
  assert.equal(new Set(all.map(row => row.id)).size, all.length);
  assert.equal(new Set(all.map(row => row.prompt)).size, all.length);
  for (const row of all) {
    assert.match(row.id, /^(r3|new12)-[a-z0-9-]+$/);
    assert.equal(row.status, 'verified', row.id);
    assert.equal(row.verifiedOn, '2026-12-12', row.id);
    assert.equal(row.mayChange, false, row.id);
    for (const url of [row.source, ...(row.sources ?? [])]) assert.equal(new URL(url).protocol, 'https:', row.id);
    assert.ok(row.evidence.length >= 20, row.id);
    if (row.answerMethod) {
      assert.equal(row.answerMethod, 'derived', row.id);
      assert.ok(row.derivation.length > 0, row.id);
    }
    if (row.type === 'estimate') {
      assert.ok([row.answer, row.min, row.max].every(Number.isFinite), row.id);
      assert.ok(row.min <= row.answer && row.answer <= row.max, row.id);
    }
    if (row.type === 'order') {
      assert.equal(row.answer.length, 4, row.id);
      assert.equal(new Set(row.answer).size, 4, row.id);
    }
    if (row.type === 'choice') {
      assert.equal(row.distractors.length, 3, row.id);
      assert.ok(!row.distractors.includes(row.answer), row.id);
    }
  }
  // New rows fill Easy estimate cells.
  for (const row of all.filter(row => row.id.startsWith('new12-'))) {
    assert.equal(row.type, 'estimate', row.id);
    assert.ok([1, 2].includes(row.difficulty), row.id);
  }
});

test('shared rows are served in their own topic, format and difficulty band, with their citation', () => {
  for (const row of shared.flatMap(item => servedRows(item.topic, [item]))) {
    const pool = makeQuestions(row.topic, 100000, new Set(), row.type, row.topic === 'christmas', 'standard', bandOf(row.difficulty));
    const served = pool.find(q => q.prompt === row.prompt);
    assert.ok(served, row.id);
    assert.deepEqual(answerOf(served), row.answer, row.id);
    assert.equal(verifiedSourceFor(row.prompt), row.source, row.id);
  }
});

test('Family mix rows join the Family mix pool and only that curated pool', () => {
  const family = makeQuestions('general', 100000, new Set(), 'choice', true, 'family', 'mixed').map(q => q.prompt);
  const challenge = makeQuestions('general', 100000, new Set(), 'choice', true, 'challenge', 'mixed').map(q => q.prompt);
  for (const row of familyMixRound3December12) {
    assert.ok(['language', 'maths', 'technology'].includes(row.category), row.id);
    assert.ok([1, 2, 3].includes(row.difficulty), row.id);
    assert.ok(family.includes(row.prompt), row.id);
    assert.ok(!challenge.includes(row.prompt), row.id);
  }
  // The review of PR #224 asked for a non-overlapping distractor set on the triangle row.
  const triangle = familyMixRound3December12.find(row => row.id === 'r3-mix-equilateral');
  assert.ok(!triangle.distractors.includes('Isosceles'));
});

test('no ported or new row repeats a prompt or related fact the library already asks', () => {
  const mine = new Set(all.map(row => row.prompt));
  const others = [
    ...formatRowsForAudit().map(({ row }) => row[0]),
    ...choiceRowsForAudit().map(({ row }) => row[0]),
  ].filter(prompt => !mine.has(prompt));
  const otherIds = new Set(others.map(triviaFactId));
  for (const row of all) assert.ok(!otherIds.has(triviaFactId(row.prompt)), row.id);
  // Facts the PR #224 review found repeated under new ids stay out.
  for (const dropped of [/leap year/i, /First World War (begin|start)/i, /Second World War end/i, /Winter Olympics.*(gap|apart)/i]) {
    assert.ok(!all.some(row => dropped.test(row.prompt)), String(dropped));
  }
});

test('a bounded content batch leaves the whole-library fact-check date alone', () => {
  assert.equal(factsCheckedOn, '2026-11-27');
});
