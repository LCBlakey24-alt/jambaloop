import test from 'node:test';
import assert from 'node:assert/strict';
import { verifiedNovember28 } from '../verified-pack-2026-11-28.js';
import { verifiedChoiceQuestions, questionAudit } from '../verified-questions.js';
import { makeQuestions, boardQuestion, verifiedSourceFor } from '../questions.js';
import { questionHistoryId } from '../public/question-history.js';
import { boardExpert } from '../board-questions.js';
import {servedRows} from './served-question-helpers.js';

test('the November collection has a complete review record for each new question', () => {
  assert.deepEqual(questionAudit(), []);
  assert.deepEqual(Object.keys(verifiedNovember28).sort(), ['art', 'books', 'entertainment', 'geography', 'music', 'space']);
  const ids = new Set();
  for (const [category, entries] of Object.entries(verifiedNovember28)) {
    assert.equal(entries.length, 4, category);
    for (const entry of entries) {
      assert.ok(verifiedChoiceQuestions[category].includes(entry));
      assert.equal(typeof entry.id, 'string');
      assert.ok(!ids.has(entry.id), entry.id);
      ids.add(entry.id);
      assert.equal(entry.status, 'verified');
      assert.equal(entry.verifiedOn, '2026-11-28');
      assert.equal(entry.mayChange, false);
      assert.ok(entry.evidence.trim());
      assert.ok(Number.isInteger(entry.difficulty) && entry.difficulty >= 1 && entry.difficulty <= 6);
    }
  }
  assert.equal(ids.size, 24);
});

test('each reviewed fact can be the unseen quiz or board draw, with the reviewed scoring key and citation', () => {
  for (const [category, entries] of Object.entries(verifiedNovember28)) {
    // The Challenge mix and the board's closing question share the Board Race draw.
    const topic = [...makeQuestions(category, 10000, new Set(), 'choice'), {prompt: boardExpert[category].choice[0]},
      ...makeQuestions('mixed', 10000, new Set(), 'choice', true, 'challenge')];
    for (const entry of servedRows(category, entries)) {
      const seen = new Set(topic.filter(q => q.prompt !== entry.prompt).map(q => questionHistoryId(q.prompt)));
      const [quiz] = makeQuestions(category, 1, seen, 'choice');
      const board = boardQuestion(category, 'choice', entry.difficulty, seen);
      for (const question of [quiz, board]) {
        assert.equal(question.prompt, entry.prompt);
        assert.equal(question.options[question.correct], entry.answer);
        assert.deepEqual(new Set(question.options), new Set([entry.answer, ...entry.distractors]));
        assert.equal(verifiedSourceFor(question.prompt), entry.source);
      }
      assert.equal(board.difficulty, entry.difficulty);
      for (const otherLevel of [1, 2, 3, 4, 5, 6].filter(level => level !== entry.difficulty)) {
        assert.notEqual(boardQuestion(category, 'choice', otherLevel, seen).prompt, entry.prompt,
          `${entry.id} must not enter level ${otherLevel}`);
      }
    }
  }
});

test('catalogue QA rejects malformed sources, dates, distractors and incomplete records without crashing', () => {
  const record = verifiedNovember28.books[0];
  const audit = edits => questionAudit({ books: [{ ...record, ...edits }] });
  assert.match(audit({ prompt: null }).join(' '), /Missing prompt/);
  assert.match(audit({ source: 'https://' }).join(' '), /Unverified/);
  assert.match(audit({ verifiedOn: '2026-02-31' }).join(' '), /Unverified/);
  assert.match(audit({ distractors: [' ', 'Blue', 'Green'] }).join(' '), /Invalid answer options/);
  assert.match(audit({ distractors: [3, 'Blue', 'Green'] }).join(' '), /Invalid answer options/);
  assert.match(audit({ distractors: [record.answer.toUpperCase(), 'Blue', 'Green'] }).join(' '), /Invalid answer options/);
  assert.match(audit({ difficulty: 7 }).join(' '), /Incomplete review record/);
  assert.match(audit({ evidence: '' }).join(' '), /Incomplete review record/);
  const errors = questionAudit({ books: [record, { ...record, prompt: record.prompt.toUpperCase().replaceAll(' ', '  ') }] });
  assert.ok(errors.some(error => error.startsWith('Duplicate prompt')));
  assert.ok(errors.some(error => error.startsWith('Duplicate question ID')));
});
