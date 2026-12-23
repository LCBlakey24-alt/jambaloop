// Question bank batch 1 (issue #255), 16 December 2026.
// Record: docs/QUESTION_BANK_BATCH_1_2026-12-16.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewedAnimalsDecember16 } from '../verified-animals-2026-12-16.js';
import { reviewedNbaDecember16 } from '../verified-nba-2026-12-16.js';
import { formatRowsForAudit, choiceRowsForAudit, makeQuestions, boardQuestion, specialistLevelQuestion, verifiedSourceFor } from '../questions.js';
import { triviaFactId, hasSeenTriviaFact } from '../related-trivia-facts.js';
import { buildQuestionTargetInventory, LEVELS } from '../scripts/question-target-inventory.mjs';
import { buildLedger } from '../scripts/fact-check-ledger.mjs';
import { factsCheckedOn } from '../public/content-date.js';
import { questionHistoryId } from '../public/question-history.js';
import { servedRows } from './served-question-helpers.js';

const packs = [
  ['animals', 'animals16-', reviewedAnimalsDecember16],
  ['nba', 'nba16-', reviewedNbaDecember16],
];
const rows = packs.flatMap(([topic, prefix, pack]) => pack[topic].map(row => ({topic, prefix, row})));
// The batch rows still in the draw, at their level on the scale of 23 December 2026.
const served = packs.flatMap(([topic, , pack]) => servedRows(topic, pack[topic]).map(row => ({topic, row})));
const normalise = text => text.normalize('NFKC').toLocaleLowerCase('en-GB').replace(/[\p{P}\p{S}]/gu, ' ').replace(/\s+/g, ' ').trim();

test('batch 1 adds 85 Animals and 48 NBA rows, each with a complete source record', () => {
  assert.equal(reviewedAnimalsDecember16.animals.length, 85);
  assert.equal(reviewedNbaDecember16.nba.length, 48);
  assert.deepEqual(Object.keys(reviewedAnimalsDecember16), ['animals']);
  assert.deepEqual(Object.keys(reviewedNbaDecember16), ['nba']);
  const ids = new Set();
  for (const {prefix, row} of rows) {
    assert.ok(row.id.startsWith(prefix) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.id), row.id);
    assert.ok(!ids.has(row.id), `duplicate id ${row.id}`);
    ids.add(row.id);
    assert.ok(['choice', 'boolean', 'estimate'].includes(row.type), row.id);
    assert.ok(LEVELS.includes(row.difficulty), row.id);
    assert.equal(row.status, 'verified', row.id);
    assert.equal(row.verifiedOn, '2026-12-16', row.id);
    assert.equal(new URL(row.source).protocol, 'https:', row.id);
    assert.ok(!/wikipedia\.org$/.test(new URL(row.source).hostname), `${row.id} needs a non-Wikipedia source`);
    assert.ok(typeof row.evidence === 'string' && row.evidence.length > 30, row.id);
    assert.ok(typeof row.factualScope === 'string' && row.factualScope.trim(), row.id);
    assert.equal(typeof row.mayChange, 'boolean', row.id);
    // Anything that can change says when it was true.
    if (row.mayChange) assert.equal(row.asOf, '2026-12-16', row.id);
    if (row.type === 'choice') {
      assert.ok(row.prompt.endsWith('?'), row.id);
      const options = [row.answer, ...row.distractors];
      assert.equal(options.length, 4, row.id);
      assert.equal(new Set(options.map(normalise)).size, 4, row.id);
    } else if (row.type === 'boolean') {
      assert.equal(typeof row.answer, 'boolean', row.id);
      assert.ok(row.prompt.endsWith('.'), row.id);
    } else {
      assert.ok(Number.isFinite(row.answer) && row.min <= row.answer && row.answer <= row.max, row.id);
      assert.ok(typeof row.unit === 'string' && row.unit, row.id);
    }
  }
  // Animals facts do not change. Time-sensitive NBA rows name their season or
  // date in the question itself, whether or not they also carry mayChange.
  assert.ok(reviewedAnimalsDecember16.animals.every(row => !row.mayChange));
  const timeSensitive = /record|most|titles|championships|MVP awards|based in|shares/i;
  for (const row of reviewedNbaDecember16.nba.filter(item => item.mayChange || timeSensitive.test(item.prompt))) {
    assert.match(row.prompt, /\b(?:19|20)\d\d\b/, row.id);
  }
});

test('no batch 1 prompt repeats an existing prompt anywhere in the trivia bank', () => {
  const mine = new Set(rows.map(({row}) => row.prompt));
  const existing = new Map();
  for (const entry of formatRowsForAudit()) if (!mine.has(entry.row[0])) existing.set(normalise(entry.row[0]), entry.row[0]);
  for (const entry of choiceRowsForAudit()) if (!mine.has(entry.row[0])) existing.set(normalise(entry.row[0]), entry.row[0]);
  const seen = new Set();
  for (const {row} of rows) {
    const key = normalise(row.prompt);
    assert.ok(!existing.has(key), `${row.id} repeats “${existing.get(key)}”`);
    assert.ok(!seen.has(key), `${row.id} repeated inside the batch`);
    seen.add(key);
  }
});

test('each batch 1 row is served in its topic, format and level, with its source as the citation', () => {
  const live = new Map(formatRowsForAudit().map(entry => [`${entry.category}|${entry.format}|${entry.row[0]}`, entry]));
  assert.ok(served.length >= rows.length * 0.75, `${served.length} of ${rows.length} batch rows are in the draw`);
  for (const {topic, row} of served) {
    const entry = live.get(`${topic}|${row.type}|${row.prompt}`);
    assert.ok(entry, `${row.id} is not in the ${topic} ${row.type} pool`);
    assert.equal(entry.level, row.difficulty, row.id);
    if (row.type === 'choice') assert.equal(entry.row[1], row.answer, row.id);
    if (row.type === 'boolean') assert.equal(entry.row[1], row.answer, row.id);
    if (row.type === 'estimate') assert.deepEqual(entry.row.slice(1), [row.answer, row.unit, row.min, row.max], row.id);
    assert.equal(verifiedSourceFor(row.prompt), row.source, row.id);
  }
  for (const [topic] of packs) {
    for (const type of ['choice', 'boolean', 'estimate']) {
      const deck = makeQuestions(topic, Infinity, new Set(), type);
      for (const {row} of served.filter(item => item.topic === topic && item.row.type === type)) {
        const question = deck.find(item => item.prompt === row.prompt);
        assert.ok(question, `${row.id} missing from the ${topic} ${type} deck`);
        assert.equal(question.difficulty, row.difficulty, row.id);
        assert.equal(question.category, topic, row.id);
      }
    }
  }
});

test('batch 1 rows obey strict level bands and stay out of the Family and Challenge editions', () => {
  const bands = {easy: [1, 2], medium: [3, 4], hard: [5, 6]};
  for (const [topic] of packs) {
    for (const [band, [min, max]] of Object.entries(bands)) {
      const deck = makeQuestions(topic, Infinity, new Set(), 'choice', true, 'standard', band);
      assert.ok(deck.every(question => question.difficulty >= min && question.difficulty <= max), `${topic} ${band}`);
      const prompts = new Set(deck.map(question => question.prompt));
      for (const {row} of served.filter(item => item.topic === topic && item.row.type === 'choice')) {
        assert.equal(prompts.has(row.prompt), row.difficulty >= min && row.difficulty <= max, `${row.id} in ${band}`);
      }
    }
    // Board Race serves everyday topics; specialist Knockout rungs serve exact tiers.
    for (const level of LEVELS) {
      const question = topic === 'animals' ? boardQuestion(topic, 'choice', level, new Set())
        : specialistLevelQuestion(topic, 'choice', level, new Set(), new Set());
      assert.equal(question.difficulty, level, `${topic} level ${level}`);
    }
  }
  const mine = new Set(rows.map(({row}) => row.prompt));
  for (const edition of ['family', 'challenge']) {
    const deck = makeQuestions('mixed', Infinity, new Set(), 'choice', true, edition);
    assert.ok(deck.length > 0);
    assert.ok(deck.every(question => !mine.has(question.prompt)), edition);
  }
});

test('an asked batch 1 question waits behind every unseen question in its pool', () => {
  const row = reviewedAnimalsDecember16.animals.find(item => item.id === 'animals16-okapi-giraffe-relative');
  const total = makeQuestions('animals', Infinity, new Set(), 'choice').length;
  for (const played of [row.prompt, questionHistoryId(row.prompt)]) {
    const fresh = makeQuestions('animals', total - 1, new Set([played]), 'choice');
    assert.ok(fresh.every(question => question.prompt !== row.prompt));
    assert.equal(makeQuestions('animals', total, new Set([played]), 'choice').at(-1).prompt, row.prompt);
  }
});

// The penguin and zebra families that were also listed here left the draw on
// 23 December 2026 as too easy, with every wording.
test('same-level Animals rewordings count once and share question history', () => {
  const families = [
    ['What is a group of lions called?', 'What is a family group of lions called?',
      'What is a group of lions commonly called?', 'What is the collective name commonly used for a group of lions?'],
    ['Which is the only mammal capable of true flight?', 'Which is the only mammal capable of true powered flight?',
      'What is the only group of mammals capable of sustained powered flight?'],
  ];
  const deck = makeQuestions('animals', Infinity, new Set(), 'choice');
  for (const prompts of families) {
    assert.equal(new Set(prompts.map(triviaFactId)).size, 1, prompts[0]);
    assert.equal(triviaFactId(prompts[0]), questionHistoryId(prompts[0]));
    for (const prompt of prompts) assert.ok(hasSeenTriviaFact(new Set([questionHistoryId(prompts.at(-1))]), prompt));
    assert.equal(deck.filter(question => prompts.includes(question.prompt)).length, 1, prompts[0]);
  }
});

test('the inventory still shows Animals at its topic target and NBA no smaller than batch 1 left it', () => {
  const report = buildQuestionTargetInventory();
  const animals = report.topics.find(topic => topic.id === 'animals');
  assert.ok(animals.total >= 300, `animals ${animals.total}`);
  assert.equal(animals.meetsTopicTarget, true);
  const nba = report.topics.find(topic => topic.id === 'nba');
  assert.ok(nba.total >= 274, `nba ${nba.total}`);
  // The even 50 per level went with the level scale of 23 December 2026.
  for (const topic of [animals, nba]) for (const level of LEVELS) assert.ok(topic.byLevel[level] >= 15, `${topic.id} level ${level}`);
  assert.equal(report.totals.levelConflicts, 0);
  assert.equal(report.totals.ungraded, 0);
  for (const topic of report.topics) {
    for (const format of Object.keys(topic.byFormat)) {
      const levelled = Object.values(topic.byFormatAndLevel[format]).reduce((sum, count) => sum + count, 0);
      assert.ok(levelled <= topic.byFormat[format], `${topic.id} ${format}`);
    }
  }
});

test('the ledger classes every batch 1 row as an official dated check, and the library date does not move', () => {
  const files = new Set(['verified-animals-2026-12-16.js', 'verified-nba-2026-12-16.js']);
  const ledger = buildLedger().filter(row => files.has(row.bank));
  assert.equal(ledger.length, rows.length);
  for (const row of ledger) {
    assert.equal(row.class, 'official', row.prompt);
    assert.equal(row.checkDate, '2026-12-16', row.prompt);
  }
  assert.equal(factsCheckedOn, '2026-11-27');
});
