import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedChoiceSports, reviewedChoicesSports} from '../verified-choice-sports-2026-12-01.js';
import {boardQuestion, makeQuestions, questionCategories, questionLevelAudit, verifiedSourceFor} from '../questions.js';
import {questionAudit, verifiedChoiceQuestions} from '../verified-questions.js';
import {settingsOptions} from '../settings-options.js';
import {questionHistoryId} from '../public/question-history.js';
import {inQuestionBand} from '../public/play-controls.js';
import {servedRows} from './served-question-helpers.js';

const bands = ['easy', 'medium', 'hard'];
const targets = {choice: 30, boolean: 15};
const rows = reviewedChoiceSports.sports;
const bandOf = level => bands.find(band => inQuestionBand(level, band));
const normalise = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

test('general sport offers 30 multiple-choice and 15 true/false questions in each band through the real selectors', () => {
  assert.deepEqual(Object.keys(reviewedChoiceSports), ['sports']);
  for (const [format, target] of Object.entries(targets)) {
    for (const band of bands) {
      for (const includeChristmas of [false, true]) {
        const {available, valid} = settingsOptions({mode: 'classic', category: 'sports', format, questionDifficulty: band,
          difficulty: 'standard', includeChristmas});
        assert.ok(valid, `sports/${format}/${band}`);
        assert.ok(available >= target, `sports/${format}/${band}: ${available} available, target ${target}`);
      }
    }
  }
});

test('records carry ids, grades, official provenance and scope', () => {
  const ids = new Set();
  for (const row of rows) {
    assert.match(row.id, /^mcs-[a-z0-9]+(?:-[a-z0-9]+)*$/, row.id);
    assert.ok(!ids.has(row.id), `duplicate id ${row.id}`);
    ids.add(row.id);
    assert.ok(['choice', 'boolean'].includes(row.type), row.id);
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 6, row.id);
    assert.equal(row.status, 'verified', row.id);
    assert.equal(row.verifiedOn, '2026-12-01', row.id);
    assert.equal(row.reviewedOn, '2026-12-01', row.id);
    assert.equal(new URL(row.source).protocol, 'https:', row.id);
    assert.ok(!/wikipedia\.org/.test(row.source), `${row.id} must cite more than Wikipedia to be verified`);
    assert.ok(row.evidence.length > 20, row.id);
    assert.ok(row.factualScope.trim().length >= 3, row.id);
    assert.equal(typeof row.mayChange, 'boolean', row.id);
    if (row.mayChange) assert.equal(row.asOf, '2026-12-01', `${row.id} needs an as-of date`);
    assert.ok(Object.isFrozen(row), row.id);
  }
  const count = (type, band) => rows.filter(row => row.type === type && bandOf(row.difficulty) === band).length;
  assert.deepEqual(bands.map(band => count('choice', band)), [6, 3, 17]);
  assert.deepEqual(bands.map(band => count('boolean', band)), [4, 4, 7]);
});

test('multiple choice has exactly one correct answer among four distinct options with no length giveaway', () => {
  const choices = rows.filter(row => row.type === 'choice');
  for (const row of choices) {
    assert.ok(row.prompt.trim().endsWith('?'), row.id);
    assert.equal(row.distractors.length, 3, row.id);
    const options = [row.answer, ...row.distractors];
    assert.ok(options.every(option => typeof option === 'string' && option.trim()), row.id);
    assert.equal(new Set(options.map(normalise)).size, 4, `${row.id}: options must be distinct`);
    assert.ok(!options.some(option => /all of the above|none of the above/i.test(option)), row.id);
    const longest = Math.max(...row.distractors.map(option => option.length));
    assert.ok(row.answer.length <= Math.max(2 * longest, longest + 12), `${row.id}: answer stands out by length`);
  }
  assert.deepEqual(reviewedChoicesSports.sports.map(row => row.id).sort(), choices.map(row => row.id).sort());
  for (const row of reviewedChoicesSports.sports) assert.ok(verifiedChoiceQuestions.sports.includes(row), row.id);
  assert.deepEqual(questionAudit(), []);
});

test('numeric options spread the answer across ranks and are never evenly spaced', () => {
  const value = option => Number(option.match(/^\d+/)?.[0]);
  const numeric = rows.filter(row => row.type === 'choice' && [row.answer, ...row.distractors].every(option => /^\d/.test(option)));
  assert.ok(numeric.length >= 5, `${numeric.length} numeric rows`);
  const ranks = new Set();
  for (const row of numeric) {
    const values = [row.answer, ...row.distractors].map(value).sort((a, b) => a - b);
    ranks.add(values.indexOf(value(row.answer)));
    const gaps = values.slice(1).map((v, i) => v - values[i]);
    assert.ok(new Set(gaps).size > 1, `${row.id}: evenly spaced options`);
    const mean = values.reduce((a, b) => a + b) / 4;
    const distance = values.map(v => Math.abs(v - mean));
    const nearest = distance.flatMap((d, i) => Math.abs(d - Math.min(...distance)) < 1e-9 ? [values[i]] : []);
    assert.ok(!(nearest.length === 1 && nearest[0] === value(row.answer)), `${row.id}: the answer alone is nearest the average`);
    const parity = values.filter(v => v % 2 === value(row.answer) % 2);
    assert.ok(parity.length > 1, `${row.id}: the answer is the only odd or even value`);
  }
  assert.equal(ranks.size, 4, 'the answer takes every rank somewhere in the pack');
});

test('true/false statements are plain, balanced and undated only where the fact cannot change', () => {
  const statements = rows.filter(row => row.type === 'boolean');
  const trueShare = statements.filter(row => row.answer === true).length / statements.length;
  assert.ok(trueShare >= 0.4 && trueShare <= 0.6, `${Math.round(trueShare * 100)}% true`);
  for (const band of bands) {
    const inBand = statements.filter(row => bandOf(row.difficulty) === band);
    assert.ok(inBand.some(row => row.answer) && inBand.some(row => !row.answer), `${band}: both answers occur`);
  }
  for (const row of statements) {
    assert.equal(typeof row.answer, 'boolean', row.id);
    assert.ok(row.prompt.trim().endsWith('.'), `${row.id} is a statement`);
    assert.ok(!/\bnot\b.*\bnot\b|\bnever\b.*\bno\b/i.test(row.prompt), `${row.id}: no double negatives`);
    assert.ok(row.prompt.length <= 140, row.id);
  }
});

test('every record reaches its band in the live draw with its answer, level and citation', () => {
  const dealt = {};
  for (const format of ['choice', 'boolean']) for (const band of bands) {
    dealt[format + band] = new Map(makeQuestions('sports', Infinity, new Set(), format, true, 'standard', band)
      .map(question => [question.prompt, question]));
  }
  for (const row of servedRows('sports', rows)) {
    const question = dealt[row.type + bandOf(row.difficulty)].get(row.prompt);
    assert.ok(question, `${row.id} reaches sports/${row.type}/${bandOf(row.difficulty)}`);
    assert.equal(question.difficulty, row.difficulty, row.id);
    if (row.type === 'choice') {
      assert.equal(question.options[question.correct], row.answer, row.id);
      assert.deepEqual([...question.options].sort(), [row.answer, ...row.distractors].sort(), row.id);
    } else {
      assert.equal(question.correct, row.answer ? 0 : 1, row.id);
    }
    assert.equal(verifiedSourceFor(row.prompt), row.source, row.id);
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

test('Board Race deals a full board of level 1 or level 6 sport questions without a repeat', () => {
  for (const format of ['choice', 'boolean']) for (const level of [1, 6]) {
    const seen = new Set();
    for (let draw = 0; draw < 60; draw++) {
      const {prompt} = boardQuestion('sports', format, level, seen);
      if (seen.has(prompt)) break;
      seen.add(prompt);
    }
    // Level 6 true/false is the smallest pool in the sport topic.
    assert.ok(seen.size >= (format === 'boolean' && level === 6 ? 3 : 10), `sports ${format} level ${level}: ${seen.size} distinct rows`);
  }
});
