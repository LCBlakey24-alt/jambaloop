import assert from 'node:assert/strict';
import test from 'node:test';
import {reviewedDepthDecember10} from '../verified-depth-2026-12-10.js';
import {questionAudit} from '../verified-questions.js';
import {boardQuestion, makeQuestions, verifiedSourceFor} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {boardExpert} from '../board-questions.js';
import {difficultyQuestions} from '../difficulty-questions.js';
import {servedRows} from './served-question-helpers.js';

const rows = Object.values(reviewedDepthDecember10).flat();
const formats = ['choice', 'estimate', 'order'];
const answerTo = q => q.type === 'order' ? q.correct.map(i => q.options[i])
  : q.type === 'estimate' ? q.correct : q.options[q.correct];

test('December 10 questions carry complete bounded reviews and valid choices', () => {
  assert.equal(rows.length, 26);
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  assert.deepEqual(questionAudit(), []);
  for (const row of rows) {
    assert.equal(row.reviewStatus, 'approved');
    assert.equal(row.verifiedOn, '2026-12-10');
    assert.equal(row.reviewedOn, '2026-12-10');
    assert.equal(row.mayChange, false);
    assert.match(row.source, /^https:\/\/(philharmonia.co.uk|www.woodlandtrust.org.uk)\//);
    assert.equal(verifiedSourceFor(row.prompt), row.source);
    assert.ok(row.evidence.length > 60);
    assert.ok(row.difficulty >= 1 && row.difficulty <= 6);
  }
});

test('every added question reaches normal quiz and dice-level board draws with the reviewed answer', () => {
  for (const [category, entries] of Object.entries(reviewedDepthDecember10)) {
    for (const type of formats) {
      const pool = makeQuestions(category, 10000, new Set(), type);
      const extra = [boardExpert[category][type][0]];
      if (type === 'choice') extra.push(...difficultyQuestions.challenge.filter(([topic]) => topic === category).map(([,prompt]) => prompt));
      for (const entry of servedRows(category, entries).filter(row => row.type === type)) {
        const seen = new Set([...pool.map(q => q.prompt), ...extra]
          .filter(prompt => prompt !== entry.prompt).map(questionHistoryId));
        for (const q of [makeQuestions(category, 1, seen, type)[0], boardQuestion(category, type, entry.difficulty, seen)]) {
          assert.equal(q.prompt, entry.prompt, entry.id);
          assert.equal(q.difficulty, entry.difficulty, entry.id);
          assert.deepEqual(answerTo(q), entry.answer, entry.id);
          if (type === 'choice') assert.deepEqual(new Set(q.options), new Set([entry.answer, ...entry.distractors]));
          if (type === 'estimate') assert.deepEqual([q.min,q.max,q.unit], [entry.min,entry.max,entry.unit]);
        }
        seen.add(questionHistoryId(entry.prompt));
        // An exhausted category may reuse content; when another new fact exists it wins instead.
        const alternative = pool.find(q => q.prompt !== entry.prompt);
        seen.delete(questionHistoryId(alternative.prompt));
        assert.notEqual(makeQuestions(category, 1, seen, type)[0].prompt, entry.prompt);
      }
    }
  }
});
