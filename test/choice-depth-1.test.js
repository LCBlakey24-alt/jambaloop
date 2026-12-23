import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedChoiceDepthOne, reviewedChoicesDepthOne} from '../verified-choice-1-2026-12-01.js';
import {boardQuestion, makeQuestions, questionCategories, questionLevelAudit, verifiedSourceFor} from '../questions.js';
import {questionAudit, verifiedChoiceQuestions} from '../verified-questions.js';
import {settingsOptions} from '../settings-options.js';
import {questionHistoryId} from '../public/question-history.js';
import {triviaFactId} from '../related-trivia-facts.js';
import {difficultyQuestions} from '../difficulty-questions.js';
import {inQuestionBand} from '../public/play-controls.js';
import {servedPack, servedRows} from './served-question-helpers.js';

const topics = ['general', 'history', 'news', 'christmas', 'entertainment', 'geography', 'science', 'food', 'music'];
const bands = ['easy', 'medium', 'hard'];
const targets = {choice: 30, boolean: 15};
const rows = Object.values(reviewedChoiceDepthOne).flat();
const bandOf = level => bands.find(band => inQuestionBand(level, band));
const normalise = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

test('every finished topic offers 30 multiple-choice and 15 true/false questions in each band through the real selectors', () => {
  assert.deepEqual(Object.keys(reviewedChoiceDepthOne).sort(), [...topics].sort());
  for (const category of topics) {
    for (const [format, target] of Object.entries(targets)) {
      for (const band of bands) {
        for (const includeChristmas of [false, true]) {
          const {available, valid} = settingsOptions({mode: 'classic', category, format, questionDifficulty: band,
            difficulty: 'standard', includeChristmas});
          assert.ok(valid, `${category}/${format}/${band}`);
          assert.ok(available >= target, `${category}/${format}/${band}: ${available} available, target ${target}`);
        }
      }
    }
  }
});

test('records carry ids, grades, provenance and scope', () => {
  const ids = new Set();
  for (const row of rows) {
    assert.match(row.id, /^mc1-[a-z0-9]+(?:-[a-z0-9]+)*$/, row.id);
    assert.ok(!ids.has(row.id), `duplicate id ${row.id}`);
    ids.add(row.id);
    assert.ok(['choice', 'boolean'].includes(row.type), row.id);
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 6, row.id);
    assert.equal(row.status, 'verified', row.id);
    assert.equal(row.verifiedOn, '2026-12-01', row.id);
    assert.equal(row.reviewedOn, '2026-12-01', row.id);
    assert.equal(typeof row.source, 'string', row.id);
    assert.equal(new URL(row.source).protocol, 'https:', row.id);
    assert.ok(!/wikipedia\.org/.test(row.source), `${row.id} must cite more than Wikipedia to be verified`);
    assert.ok(row.evidence.length > 20, row.id);
    assert.ok(row.factualScope.trim().length >= 3, row.id);
    assert.equal(typeof row.mayChange, 'boolean', row.id);
    if (row.mayChange) assert.equal(row.asOf, '2026-12-01', `${row.id} needs an as-of date`);
    assert.ok(Object.isFrozen(row), row.id);
  }
  assert.ok(rows.length >= 350, `${rows.length} records`);
});

test('multiple choice has exactly one correct answer among four distinct, same-kind options', () => {
  const choices = rows.filter(row => row.type === 'choice');
  for (const row of choices) {
    assert.ok(row.prompt.trim().endsWith('?'), row.id);
    assert.equal(row.distractors.length, 3, row.id);
    const options = [row.answer, ...row.distractors];
    assert.ok(options.every(option => typeof option === 'string' && option.trim()), row.id);
    assert.equal(new Set(options.map(normalise)).size, 4, `${row.id}: options must be distinct`);
    assert.ok(!row.distractors.map(normalise).includes(normalise(row.answer)), row.id);
    assert.ok(!options.some(option => /all of the above|none of the above/i.test(option)), row.id);
    // No length giveaway: the answer is never more than twice as long as the longest wrong answer.
    const longest = Math.max(...row.distractors.map(option => option.length));
    assert.ok(row.answer.length <= Math.max(2 * longest, longest + 12), `${row.id}: answer stands out by length`);
  }
  // Only the multiple-choice records join the verified catalogue, and it stays valid.
  assert.deepEqual(Object.values(reviewedChoicesDepthOne).flat().map(row => row.id).sort(), choices.map(row => row.id).sort());
  for (const [topic, entries] of Object.entries(reviewedChoicesDepthOne)) {
    for (const row of entries) assert.ok(verifiedChoiceQuestions[topic].includes(row), row.id);
  }
  assert.deepEqual(questionAudit(), []);
});

test('true/false statements are plain statements with a balanced mix of answers in every topic', () => {
  for (const [topic, entries] of Object.entries(reviewedChoiceDepthOne)) {
    const statements = entries.filter(row => row.type === 'boolean');
    assert.ok(statements.length >= 12, topic);
    const trueShare = statements.filter(row => row.answer === true).length / statements.length;
    assert.ok(trueShare >= 0.35 && trueShare <= 0.65, `${topic}: ${Math.round(trueShare * 100)}% true`);
    for (const row of statements) {
      assert.equal(typeof row.answer, 'boolean', row.id);
      assert.ok(row.prompt.trim().endsWith('.'), `${row.id} is a statement`);
      assert.ok(!/\bnot\b.*\bnot\b|\bnever\b.*\bno\b/i.test(row.prompt), `${row.id}: no double negatives`);
      assert.ok(row.prompt.length <= 140, row.id);
    }
  }
});

test('every record reaches its band in the live draw with its answer, level and citation', () => {
  for (const [category, entries] of Object.entries(servedPack(reviewedChoiceDepthOne))) {
    const dealt = {};
    for (const format of ['choice', 'boolean']) for (const band of bands) {
      dealt[format + band] = new Map(makeQuestions(category, Infinity, new Set(), format, true, 'standard', band)
        .map(question => [question.prompt, question]));
    }
    for (const row of entries) {
      const question = dealt[row.type + bandOf(row.difficulty)].get(row.prompt);
      assert.ok(question, `${row.id} reaches ${category}/${row.type}/${bandOf(row.difficulty)}`);
      assert.equal(question.difficulty, row.difficulty, row.id);
      if (row.type === 'choice') {
        assert.equal(question.options[question.correct], row.answer, row.id);
        assert.deepEqual([...question.options].sort(), [row.answer, ...row.distractors].sort(), row.id);
      } else {
        assert.equal(question.correct, row.answer ? 0 : 1, row.id);
      }
      assert.equal(verifiedSourceFor(row.prompt), row.source, row.id);
    }
  }
  assert.deepEqual(questionLevelAudit(), []);
});

test('no record repeats or rewords a prompt already in any bank', () => {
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

test('Board Race serves every reviewed level 1 and 6 fact before repeating as its pools grow', () => {
  const served = servedPack(reviewedChoiceDepthOne);
  for (const category of Object.keys(reviewedChoiceDepthOne).filter(id => id !== 'news')) {
    for (const format of ['choice', 'boolean']) for (const level of [1, 6]) {
      const expected = new Set((format === 'choice' ? servedRows(category, verifiedChoiceQuestions[category]) : served[category])
        .filter(row => (row.type ?? 'choice') === format && row.difficulty === level).map(row => triviaFactId(row.prompt)));
      // The shared topic bank plus all challenge rows and the expert fallback
      // bound the draw without imposing a permanent twelve-question content cap.
      const bound = makeQuestions(category, Infinity, new Set(), format).length + difficultyQuestions.challenge.length + 1;
      const seen = new Set();
      let exhausted = false;
      for (let draw = 0; draw <= bound; draw++) {
        const question = boardQuestion(category, format, level, seen);
        assert.equal(question.difficulty, level);
        const id = triviaFactId(question.prompt);
        if (seen.has(id)) { exhausted = true; break; }
        seen.add(id);
      }
      assert.ok(exhausted, `${category}/${format}/${level}: finite pool must eventually repeat`);
      assert.ok([...expected].every(id => seen.has(id)), `${category}/${format}/${level}: every reviewed fact precedes repetition`);
    }
  }
});
