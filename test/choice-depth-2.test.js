import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedChoiceDepth2} from '../verified-choice-2-2026-12-01.js';
import {settingsOptions} from '../settings-options.js';
import {makeQuestions, questionCategories, questionLevelAudit, verifiedSourceFor} from '../questions.js';
import {verifiedChoiceQuestions, questionAudit} from '../verified-questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {inQuestionBand} from '../public/play-controls.js';
import {servedRows} from './served-question-helpers.js';

// Multiple-choice and true/false depth, pack 2 (1 December 2026). Supply is
// read live through the real selectors, so later packs only ever add to it.
const topics = ['books', 'technology', 'art', 'games', 'animals', 'space', 'language', 'maths',
  'football', 'nba', 'nfl', 'nhl', 'f1', 'olympics', 'disney', 'superheroes'];
const bands = ['easy', 'medium', 'hard'];
const targets = {choice: 30, boolean: 15};
const records = Object.entries(reviewedChoiceDepth2).flatMap(([topic, rows]) => rows.map(row => ({topic, row})));
const sources = row => [row.source].flat();
const normalise = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
const answerOf = question => question.type === 'boolean' ? question.correct === 0 : question.options[question.correct];

test('every finished topic holds at least 30 multiple-choice and 15 true/false questions in each band', () => {
  assert.deepEqual(Object.keys(reviewedChoiceDepth2), topics);
  for (const category of topics) {
    for (const format of ['choice', 'boolean']) {
      for (const band of bands) {
        const {available, valid} = settingsOptions({mode: 'classic', category, format, questionDifficulty: band, difficulty: 'standard'});
        assert.ok(valid, `${category}/${format}/${band}`);
        assert.ok(available >= targets[format], `${category}/${format}/${band} has ${available}; target ${targets[format]}`);
      }
    }
  }
});

test('each record carries its provenance: source, evidence, scope and a verified or derived status', () => {
  assert.equal(records.length, 344);
  assert.equal(new Set(records.map(({row}) => row.id)).size, records.length, 'ids are unique');
  for (const {topic, row} of records) {
    assert.match(row.id, /^mc2-[a-z0-9]+(?:-[a-z0-9]+)*$/, row.id);
    assert.ok(['choice', 'boolean'].includes(row.type), row.id);
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 6, row.id);
    assert.ok(sources(row).length >= 1, row.id);
    for (const url of sources(row)) assert.equal(new URL(url).protocol, 'https:', row.id);
    assert.ok(row.evidence?.length > 15, row.id);
    assert.ok(row.factualScope?.length > 3, row.id);
    assert.equal(row.verifiedOn, '2026-12-01', row.id);
    assert.equal(row.reviewedOn, '2026-12-01', row.id);
    assert.equal(typeof row.mayChange, 'boolean', row.id);
    if (row.mayChange) assert.match(row.asOf ?? '', /^2026-1[12]-\d{2}$/, `${row.id} needs an as-of date`);
    if (row.status === 'derived') {
      assert.equal(topic, 'maths', `${row.id}: only original maths calculations are derived`);
      assert.ok(row.derivation?.length > 3, row.id);
      assert.match(row.evidence, /^Original calculation/, row.id);
    } else {
      assert.equal(row.status, 'verified', row.id);
    }
    assert.ok(row.prompt.length >= 12 && row.prompt.length <= 160, row.id);
    if (row.type === 'choice') assert.ok(row.prompt.endsWith('?'), `${row.id} is a question`);
    else assert.ok(row.prompt.endsWith('.') && !row.prompt.includes('?'), `${row.id} is a statement`);
  }
  // Every maths row is an original calculation with its working shown.
  assert.ok(reviewedChoiceDepth2.maths.every(row => row.status === 'derived'));
});

test('multiple-choice rows have exactly one correct answer and three distinct, same-kind distractors', () => {
  for (const {row} of records.filter(({row}) => row.type === 'choice')) {
    const options = [row.answer, ...row.distractors];
    assert.equal(options.length, 4, row.id);
    assert.ok(options.every(option => typeof option === 'string' && option.trim()), row.id);
    assert.equal(new Set(options.map(normalise)).size, 4, `${row.id} has four distinct options`);
    assert.ok(!row.distractors.map(normalise).includes(normalise(row.answer)), row.id);
    // No length giveaway: the answer is never more than twice as long as the longest distractor.
    assert.ok(row.answer.length <= 2 * Math.max(...row.distractors.map(option => option.length)), `${row.id} answer length`);
  }
  // Source-verified choices join the reviewed catalogue (and Grid Gambit); derived maths does not.
  const catalogue = new Set(Object.values(verifiedChoiceQuestions).flat().map(row => row.id));
  for (const {row} of records.filter(({row}) => row.type === 'choice')) {
    assert.equal(catalogue.has(row.id), row.status === 'verified', row.id);
  }
  assert.deepEqual(questionAudit(), []);
  assert.deepEqual(questionLevelAudit(), []);
});

test('true/false rows are a balanced mix, with both answers in every topic that has several', () => {
  const booleans = records.filter(({row}) => row.type === 'boolean');
  const trues = booleans.filter(({row}) => row.answer === true).length;
  assert.ok(booleans.every(({row}) => typeof row.answer === 'boolean'));
  assert.ok(trues / booleans.length >= 0.4 && trues / booleans.length <= 0.6, `${trues}/${booleans.length} true`);
  for (const topic of topics) {
    const rows = reviewedChoiceDepth2[topic].filter(row => row.type === 'boolean');
    if (rows.length >= 4) {
      assert.ok(rows.some(row => row.answer) && rows.some(row => !row.answer), `${topic} has both answers`);
    }
  }
});

test('each record is served by the real selector in its own band, with its answer and citation', () => {
  for (const topic of topics) {
    for (const format of ['choice', 'boolean']) {
      for (const band of bands) {
        const dealt = makeQuestions(topic, Infinity, new Set(), format, false, 'standard', band);
        const byPrompt = new Map(dealt.map(question => [question.prompt, question]));
        for (const row of servedRows(topic, reviewedChoiceDepth2[topic]).filter(item => item.type === format && inQuestionBand(item.difficulty, band))) {
          const question = byPrompt.get(row.prompt);
          assert.ok(question, `${row.id} reaches ${topic}/${format}/${band}`);
          assert.equal(question.difficulty, row.difficulty, row.id);
          assert.equal(answerOf(question), row.answer, row.id);
          if (format === 'choice') {
            assert.deepEqual([...question.options].sort(), [row.answer, ...row.distractors].sort(), row.id);
            assert.equal(question.options.filter(option => option === row.answer).length, 1, row.id);
          }
          assert.deepEqual(verifiedSourceFor(row.prompt), row.source, row.id);
        }
      }
    }
  }
});

test('no record repeats or rewords a prompt already in any live bank', () => {
  const mine = new Set(records.map(({row}) => questionHistoryId(row.prompt)));
  assert.equal(mine.size, records.length, 'no duplicate inside the pack');
  const others = new Set();
  for (const category of questionCategories) {
    for (const format of ['choice', 'boolean', 'estimate', 'order']) {
      for (const question of makeQuestions(category, Infinity, new Set(), format, true, 'standard', 'mixed')) {
        if (!records.some(({row}) => row.prompt === question.prompt)) others.add(questionHistoryId(question.prompt));
      }
    }
  }
  for (const {row} of records) assert.ok(!others.has(questionHistoryId(row.prompt)), `${row.id} duplicates a live prompt`);
});

test('time-sensitive wording is dated or flagged, and numeric choices do not leak the answer by position', () => {
  const datedPrompt = /\b(1[0-9]{3}|20[0-9]{2})\b|\bas of\b/i;
  const currentHolder = /\b(current|currently|reigning|incumbent|latest|newest|nowadays|so far|to date|all-time|world record|won (?:the )?most|holds? the [^?.]*record|last (?:win|won))/i;
  for (const {row} of records.filter(({row}) => currentHolder.test(row.prompt))) {
    assert.ok(datedPrompt.test(row.prompt) || (row.mayChange && row.asOf), `${row.id} needs a date`);
  }
  const words = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
  const parse = option => {
    const text = option.trim().toLowerCase();
    if (words.includes(text)) return {value: words.indexOf(text), unit: '#word'};
    const match = text.replace(/,/g, '').match(/^([£$€]?)(\d+(?:\.\d+)?)(%|\s*[a-z²³ .\-]*)$/);
    return match ? {value: Number(match[2]), unit: match[1] + '|' + match[3].trim()} : {value: NaN, unit: ''};
  };
  const numeric = records.filter(({row}) => row.type === 'choice').map(({row}) => [row.answer, ...row.distractors])
    .filter(options => {
      const parsed = options.map(parse);
      return parsed.every(({value}) => Number.isFinite(value)) && new Set(parsed.map(({unit}) => unit)).size === 1
        && new Set(parsed.map(({value}) => value)).size === 4;
    });
  assert.ok(numeric.length >= 30, `${numeric.length} numeric rows`);
  const ranks = [0, 0, 0, 0];
  for (const options of numeric) {
    const values = options.map(option => parse(option).value);
    const sorted = [...values].sort((a, b) => a - b);
    ranks[sorted.indexOf(values[0])]++;
    const step = sorted[1] - sorted[0];
    assert.ok(!(sorted[2] - sorted[1] === step && sorted[3] - sorted[2] === step), `${options[0]}: evenly spaced options`);
  }
  for (const count of ranks) assert.ok(count / numeric.length >= 0.18 && count / numeric.length <= 0.32, `value ranks ${ranks.join('/')}`);
});
