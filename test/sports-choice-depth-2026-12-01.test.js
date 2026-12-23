import test from 'node:test';
import assert from 'node:assert/strict';
import {settingsOptions} from '../settings-options.js';
import {reviewedSportsDecember1} from '../verified-sports-2026-12-01.js';
import {makeQuestions, questionCategories, packSourceFor, questionLevelAudit} from '../questions.js';
import {questionAudit, verifiedChoiceQuestions} from '../verified-questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {inQuestionBand} from '../public/play-controls.js';
import {servedRows} from './served-question-helpers.js';

// This regression first failed in five cells on 12f8f2a. The original Sports
// pack arrived upstream during the review; retain the real selector floor.
for (const [format, minimum] of [['choice', 30], ['boolean', 15]]) {
  for (const questionDifficulty of ['easy', 'medium', 'hard']) {
    test(`Sports ${format}/${questionDifficulty} offers at least ${minimum} distinct questions`, () => {
      const options = settingsOptions({mode: 'classic', category: 'sports', format,
        questionDifficulty, difficulty: 'standard'});
      assert.equal(options.valid, true);
      assert.ok(options.available >= minimum,
        `${format}/${questionDifficulty}: ${options.available} available, need ${minimum}`);
      assert.ok(options.counts.includes(15), 'a full 15-question match is available');
    });
  }
}

const rows = reviewedSportsDecember1.sports;
const normalise = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

test('Sports additions have primary evidence and one defensible answer each', () => {
  assert.equal(rows.length, 32);
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  assert.equal(rows.filter(row => row.type === 'choice').length, 20);
  assert.equal(rows.filter(row => row.type === 'boolean' && row.answer).length, 6);
  assert.equal(rows.filter(row => row.type === 'boolean' && !row.answer).length, 6);
  for (const row of rows) {
    assert.equal(row.status, 'verified', row.id);
    assert.equal(row.verifiedOn, '2026-12-01', row.id);
    assert.equal(new URL(row.source).protocol, 'https:');
    assert.ok(!row.source.includes('wikipedia.org'), row.id);
    assert.ok(row.evidence.length > 15 && row.factualScope.length > 5, row.id);
    assert.ok(row.prompt.length <= 160, row.id);
    if (row.mayChange) {
      assert.equal(row.asOf, '2026-12-01', row.id);
      assert.match(row.prompt, /20\d{2}/, `${row.id} names the relevant edition or year`);
    }
    if (row.type === 'choice') {
      const options = [row.answer, ...row.distractors];
      assert.equal(options.length, 4, row.id);
      assert.equal(new Set(options.map(normalise)).size, 4, row.id);
      assert.ok(verifiedChoiceQuestions.sports.includes(row), `${row.id} reaches the reviewed catalogue`);
    }
  }
  assert.deepEqual(questionAudit(), []);
  assert.deepEqual(questionLevelAudit(), []);
});

// Rows still in the draw, at their level on the scale of 23 December 2026.
const served = servedRows('sports', rows);

test('every Sports addition reaches its real difficulty selector with the correct answer and source', () => {
  for (const format of ['choice', 'boolean']) {
    for (const band of ['easy', 'medium', 'hard']) {
      const dealt = makeQuestions('sports', Infinity, new Set(), format, false, 'standard', band);
      const byPrompt = new Map(dealt.map(question => [question.prompt, question]));
      for (const row of served.filter(row => row.type === format && inQuestionBand(row.difficulty, band))) {
        const question = byPrompt.get(row.prompt);
        assert.ok(question, row.id);
        assert.equal(question.difficulty, row.difficulty, row.id);
        assert.equal(format === 'boolean' ? question.correct === 0 : question.options[question.correct], row.answer, row.id);
        assert.equal(packSourceFor(row.prompt), row.source, row.id);
        if (format === 'choice') assert.deepEqual([...question.options].sort(), [row.answer, ...row.distractors].sort(), row.id);
      }
    }
  }
});

test('Sports additions preserve unique replay identities across all quiz categories and formats', () => {
  assert.equal(new Set(rows.map(row => questionHistoryId(row.prompt))).size, rows.length);
  const mine = new Set(served.map(row => questionHistoryId(row.prompt)));
  const occurrences = new Map([...mine].map(id => [id, []]));
  for (const category of questionCategories) {
    if (category === 'mixed') continue; // Mixed Bag intentionally reuses named topics.
    for (const format of ['choice', 'boolean', 'estimate', 'order']) {
      for (const question of makeQuestions(category, Infinity, new Set(), format, true, 'standard', 'mixed')) {
        occurrences.get(questionHistoryId(question.prompt))?.push({category, format, prompt: question.prompt});
      }
    }
  }
  assert.ok(served.length >= rows.length * 0.75, `${served.length} of ${rows.length} still drawn`);
  for (const row of served) {
    assert.deepEqual(occurrences.get(questionHistoryId(row.prompt)),
      [{category: 'sports', format: row.type, prompt: row.prompt}], row.id);
    if (row.type === 'choice') {
      const authored = Object.values(verifiedChoiceQuestions).flat().filter(question =>
        questionHistoryId(question.prompt) === questionHistoryId(row.prompt));
      assert.equal(authored.length, 1, `${row.id} is authored only once, before draw deduplication`);
    }
  }
});
