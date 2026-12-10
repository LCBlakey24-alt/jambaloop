import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedRound3December10, familyMixRound3} from '../verified-round3-2026-12-10.js';
import {mixDepthDecember9} from '../verified-mix-depth-2026-12-09.js';
import {difficultyQuestions} from '../difficulty-questions.js';
import {makeQuestions, makeSoCloseQuestions, questionCategories, questionLevelAudit, verifiedSourceFor} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {inQuestionBand} from '../public/play-controls.js';
import {factsCheckedOn} from '../public/content-date.js';
import {buildLedger} from '../scripts/fact-check-ledger.mjs';

// Content round three (10 December 2026): Easy estimates for every topic,
// single-topic put-in-order and true/false depth, and Family mix rows for
// language, maths and technology. These floors only go up.
const rows = Object.entries(reviewedRound3December10).flatMap(([category, entries]) => entries.map(row => ({...row, category})));
const bandOf = level => level <= 2 ? 'easy' : level <= 4 ? 'medium' : 'hard';
const deal = (topic, format, band) => makeQuestions(topic, Infinity, new Set(), format, topic === 'christmas', 'standard', band);
const topics = questionCategories.filter(topic => topic !== 'mixed');

test('So Close deals at least fifteen Easy questions on every topic', () => {
  for (const topic of topics) {
    const easy = makeSoCloseQuestions(topic, Infinity, new Set(), topic === 'christmas', 'easy');
    assert.ok(easy.length >= 15, `${topic}: ${easy.length} Easy So Close questions`);
    for (const question of easy) assert.ok(inQuestionBand(question.difficulty, 'easy'), `${topic}: ${question.prompt}`);
  }
});

test('every record is sourced honestly, scoped, uniquely identified and well formed', () => {
  const all = [...rows, ...familyMixRound3];
  assert.equal(new Set(all.map(row => row.id)).size, all.length);
  assert.equal(new Set(all.map(row => questionHistoryId(row.prompt))).size, all.length);
  for (const row of all) {
    assert.match(row.id, /^r3-[a-z0-9-]+$/, row.id);
    assert.ok(row.prompt.length <= 140, row.id);
    assert.ok(row.evidence?.length > 15 && row.factualScope?.length > 3, row.id);
    for (const url of [row.source, row.secondSource].filter(Boolean)) assert.equal(new URL(url).protocol, 'https:', row.id);
    assert.equal(row.reviewedOn, '2026-12-10', row.id);
    // Written from reference knowledge, so never claimed as verified.
    assert.equal(row.status, 'sourced', row.id);
    assert.equal(row.verifiedOn, undefined, row.id);
    assert.match(row.sourceNote, /re-check/, row.id);
    assert.equal(row.mayChange, false, row.id);
    if (row.answerMethod === 'derived') assert.ok(row.derivation, row.id);
  }
  for (const row of rows) {
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 6, row.id);
    if (row.type === 'order') {
      assert.equal(row.answer.length, 4, row.id);
      assert.equal(new Set(row.answer).size, 4, row.id);
    } else if (row.type === 'estimate') {
      assert.ok(Number.isFinite(row.answer) && row.min < row.answer && row.answer < row.max, row.id);
      assert.equal(typeof row.unit, 'string', row.id);
      assert.ok(row.difficulty <= 2, `${row.id}: this round's estimates are all Easy`);
    } else {
      assert.equal(row.type, 'boolean', row.id);
      assert.equal(typeof row.answer, 'boolean', row.id);
    }
  }
  assert.deepEqual(questionLevelAudit(), []);
});

test('each trivia addition is reachable in its own topic and band, with its grade and source', () => {
  for (const row of rows) {
    const actual = deal(row.category, row.type, bandOf(row.difficulty)).find(question => question.prompt === row.prompt);
    assert.ok(actual, row.id);
    assert.equal(actual.difficulty, row.difficulty, row.id);
    assert.equal(actual.type, row.type, row.id);
    if (row.type === 'estimate') assert.equal(actual.correct, row.answer, row.id);
    if (row.type === 'order') assert.deepEqual(actual.correct.map(index => actual.options[index]), row.answer, row.id);
    assert.equal(verifiedSourceFor(row.prompt), row.source, row.id);
  }
});

test('the Family mix serves the new language, maths and technology rows, appended after the earlier ones', () => {
  const family = difficultyQuestions.family;
  const start = family.length - familyMixRound3.length;
  assert.deepEqual(family.slice(start).map(row => row[1]), familyMixRound3.map(row => row.prompt));
  assert.deepEqual(family.slice(start - mixDepthDecember9.family.length, start).map(row => row[1]), mixDepthDecember9.family.map(row => row.prompt));
  assert.ok(family.length >= 133, `family mix has ${family.length} rows`);
  for (const subject of ['language', 'maths', 'technology']) {
    assert.ok(familyMixRound3.filter(row => row.category === subject).length >= 10, subject);
  }
  const dealt = new Map(makeQuestions('mixed', Infinity, new Set(), 'choice', true, 'family').map(question => [question.prompt, question]));
  for (const row of familyMixRound3) {
    assert.ok([1, 2, 3].includes(row.difficulty), row.id);
    assert.ok(row.prompt.endsWith('?') && row.prompt.length <= 130, row.id);
    const options = [row.answer, ...row.distractors];
    assert.equal(new Set(options.map(option => option.toLowerCase())).size, 4, row.id);
    assert.ok(options.every(option => option.length <= 44 && !/\d/.test(option)), row.id);
    const longest = Math.max(...row.distractors.map(option => option.length));
    assert.ok(row.answer.length <= Math.max(2 * longest, longest + 12), row.id);
    const question = dealt.get(row.prompt);
    assert.ok(question, `${row.id} reaches the Family mix`);
    assert.equal(question.options[question.correct], row.answer, row.id);
  }
});

test('the fact-check ledger lists every new row as not yet checked, and the facts-checked date does not move', () => {
  const ledger = new Map(buildLedger().filter(row => row.bank === 'verified-round3-2026-12-10.js').map(row => [row.id, row]));
  for (const row of rows) {
    const entry = ledger.get(row.id);
    assert.ok(entry, `${row.id} is in the ledger`);
    assert.equal(entry.class, 'weak', `${row.id} is not counted as officially checked`);
  }
  // A bounded addition, not a full library review.
  assert.equal(factsCheckedOn, '2026-11-27');
});
