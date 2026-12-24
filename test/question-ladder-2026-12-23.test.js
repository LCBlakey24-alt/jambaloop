// The shared difficulty scale of 23 December 2026 (docs/QUESTION_LEVEL_GUIDE_2026-12-23.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {factsCheckedOn} from '../public/content-date.js';
import {challengeMixDecember23} from '../verified-ladder-mix-2026-12-23.js';
import {gridOnlyRows, gridQuestionCatalogue} from '../grid-gambit-bank.js';
import {levelMovesEditions} from '../question-levels-editions-2026-12-23.js';
import {levelMovesEveryday1} from '../question-levels-everyday-1-2026-12-23.js';
import {levelMovesEveryday2} from '../question-levels-everyday-2-2026-12-23.js';
import {levelMovesSpecialist} from '../question-levels-specialist-2026-12-23.js';
import {retiredEditionQuestions, retiredQuestions} from '../retired-questions-2026-12-23.js';
import {retiredQuestionList} from '../scripts/retired-question-list.mjs';
import {reviewedLadderDecember23} from '../verified-ladder-2026-12-23.js';
import {boardExpert} from '../board-questions.js';
import {authoredRowsForAudit, boardQuestion, levelled, makeQuestions, makeRaceQuestions, makeSoCloseQuestions, questionCategories, questionLevelAudit, specialistLevelQuestion} from '../questions.js';

const formats = ['choice', 'boolean', 'estimate', 'order'];
const levels = [1, 2, 3, 4, 5, 6];
const reasons = ['tooEasy', 'specialist', 'exactNumber', 'wording', 'repeat', 'noPage'];
const authored = authoredRowsForAudit();
const live = authored.filter(row => row.scope === 'bank' && !row.retired);
const keyOf = (scope, topic, format, prompt) => [scope, topic, format, prompt].join('|');
const authoredLevels = new Map();
for (const {scope, category, format, authoredLevel, row} of authored) {
  const key = keyOf(scope, category, format, row[0]);
  authoredLevels.set(key, (authoredLevels.get(key) ?? new Set()).add(authoredLevel));
}
for (const row of gridOnlyRows) authoredLevels.set(keyOf('grid', row.category, 'choice', row.prompt), new Set([row.difficulty]));

// Every [scope, topic, format, move, prompt] in the level data.
const moves = [
  ...[levelMovesEveryday1, levelMovesEveryday2, levelMovesSpecialist].flatMap(topics => Object.entries(topics)
    .flatMap(([topic, byFormat]) => Object.entries(byFormat).flatMap(([format, byMove]) => Object.entries(byMove)
      .flatMap(([move, prompts]) => prompts.map(prompt => ['bank', topic, format, move, prompt]))))),
  ...Object.entries(levelMovesEditions).flatMap(([edition, topics]) => Object.entries(topics)
    .flatMap(([topic, byMove]) => Object.entries(byMove)
      .flatMap(([move, prompts]) => prompts.map(prompt => [edition, topic, 'choice', move, prompt])))),
];
const retirements = [
  ...Object.entries(retiredQuestions).flatMap(([topic, byFormat]) => Object.entries(byFormat)
    .flatMap(([format, byReason]) => Object.entries(byReason)
      .flatMap(([reason, prompts]) => prompts.map(prompt => ['bank', topic, format, reason, prompt])))),
  ...Object.entries(retiredEditionQuestions).flatMap(([edition, topics]) => Object.entries(topics)
    .flatMap(([topic, byReason]) => Object.entries(byReason)
      .flatMap(([reason, prompts]) => prompts.map(prompt => [edition, topic, 'choice', reason, prompt])))),
];
const retiredIn = scope => new Set(retirements.filter(([where]) => where === scope)
  .map(([, topic, format, , prompt]) => [topic, format, prompt].join('|')));
const drawnKey = ({category, type, prompt}) => [category, type, prompt].join('|');

test('every topic has a ladder without an empty or very thin step', () => {
  for (const topic of questionCategories) {
    const count = Object.fromEntries(formats.map(format => [format, levels.map(level =>
      new Set(live.filter(row => row.category === topic && row.format === format && row.level === level).map(row => row.row[0])).size)]));
    for (const format of formats) {
      const floor = format === 'choice' ? 12 : 4;
      count[format].forEach((amount, index) =>
        assert.ok(amount >= floor, `${topic} ${format} level ${index + 1} has ${amount}, wants ${floor}`));
    }
    const steps = levels.map((level, index) => formats.reduce((sum, format) => sum + count[format][index], 0));
    // No step is under a quarter of the fullest one, and the middle of the ladder,
    // where most games are played, never doubles or halves from one level to the next.
    assert.ok(Math.min(...steps) * 4 >= Math.max(...steps), `${topic} is lopsided: ${steps.join(' / ')}`);
    for (const lower of [1, 2, 3]) {
      const [a, b] = [steps[lower], steps[lower + 1]];
      assert.ok(Math.max(a, b) <= 2 * Math.min(a, b), `${topic} jumps between levels ${lower + 1} and ${lower + 2}: ${steps.join(' / ')}`);
    }
    assert.ok(Math.min(...steps.slice(1, 4)) >= 35, `${topic} is thin in the middle: ${steps.join(' / ')}`);
  }
});

test('every level change points at a real question and its original level', () => {
  const seen = new Map();
  for (const [scope, topic, format, move, prompt] of moves) {
    const match = /^([1-6]) to ([1-6])$/.exec(move);
    assert.ok(match && match[1] !== match[2], `${topic} ${format}: "${move}" is not a level change`);
    const key = keyOf(scope, topic, format, prompt);
    assert.ok(authoredLevels.get(key)?.has(Number(match[1])), `No ${scope} question at level ${match[1]}: ${topic} / ${format} / ${prompt}`);
    // A prompt written into two packs at different grades may be listed twice, but it ends up at one level.
    assert.ok(!seen.has(key) || seen.get(key) === match[2], `Two new levels for ${prompt}`);
    seen.set(key, match[2]);
  }
  assert.ok(seen.size > 4000);
  assert.deepEqual(questionLevelAudit(), []);
});

test('every retired question is a real one, listed once with a known reason', () => {
  const moved = new Set(moves.map(([scope, topic, format, , prompt]) => keyOf(scope, topic, format, prompt)));
  const seen = new Set();
  for (const [scope, topic, format, reason, prompt] of retirements) {
    const key = keyOf(scope, topic, format, prompt);
    assert.ok(reasons.includes(reason), `Unknown reason ${reason}`);
    assert.ok(authoredLevels.has(key), `No such ${scope} question: ${topic} / ${format} / ${prompt}`);
    assert.ok(!seen.has(key), `Retired twice: ${prompt}`);
    assert.ok(!moved.has(key), `Both moved and retired: ${prompt}`);
    seen.add(key);
  }
});

test('the readable list of retired questions matches the data', () => {
  const page = readFileSync(new URL('../docs/QUESTIONS_RETIRED_2026-12-23.md', import.meta.url), 'utf8');
  assert.equal(page, retiredQuestionList(), 'run node scripts/retired-question-list.mjs');
  for (const [, , , , prompt] of retirements) assert.ok(page.includes(prompt), prompt);
});

test('a retired question never comes out of any draw', () => {
  const bank = retiredIn('bank'), challenge = retiredIn('challenge'), family = retiredIn('family'), grid = retiredIn('grid');
  const check = (questions, retired, from) => {
    assert.ok(questions.length, `${from} drew nothing`);
    for (const question of questions) assert.ok(!retired.has(drawnKey(question)), `${from}: ${question.prompt}`);
  };
  for (const topic of questionCategories) {
    // Asking for every question of a kind makes the draw complete, not a sample.
    for (const format of formats) check(makeQuestions(topic, Infinity, new Set(), format), bank, `${topic} ${format}`);
    check(makeSoCloseQuestions(topic, 2000), bank, `So Close ${topic}`);
    for (const band of ['easy', 'medium', 'hard']) check(makeRaceQuestions(topic, band, true), bank, `Quiz Race ${topic} ${band}`);
    for (const format of formats) for (const level of levels) {
      const seen = new Set(), drawn = [];
      for (let turn = 0; turn < 12; turn++) {
        const question = boardExpert[topic] ? boardQuestion(topic, format, level, seen) : specialistLevelQuestion(topic, format, level, seen);
        seen.add(question.prompt);
        drawn.push(question, specialistLevelQuestion(topic, format, level, seen));
      }
      check(drawn, bank, `Board and Knockout ${topic} ${format} ${level}`);
      assert.ok(drawn.every(question => question.difficulty === level));
    }
    for (const format of ['choice', 'boolean']) for (const level of levels) {
      for (const [prompt] of levelled[topic]?.[format][level] ?? []) assert.ok(!bank.has([topic, format, prompt].join('|')), prompt);
    }
  }
  check(makeQuestions('mixed', Infinity, new Set(), 'choice', true, 'challenge'), challenge, 'Challenge mix');
  // The Family edition is for younger children: it may keep openers the main bank has dropped.
  check(makeQuestions('mixed', Infinity, new Set(), 'choice', true, 'family'), family, 'Family mix');
  const catalogue = gridQuestionCatalogue.map(row => ({...row, type: 'choice'}));
  check(catalogue, bank, 'Grid Gambit');
  check(catalogue, grid, 'Grid Gambit');
});

test('the new ladder questions are complete, sourced and new', () => {
  const ladder = Object.entries(reviewedLadderDecember23).flatMap(([topic, rows]) => rows.map(row => ({...row, topic})));
  const all = [...ladder, ...challengeMixDecember23.map(row => ({...row, topic: row.category, mix: true}))];
  assert.equal(new Set(all.map(row => row.id)).size, all.length);
  assert.equal(new Set(all.map(row => row.prompt)).size, all.length);
  assert.ok(ladder.length >= 1200 && challengeMixDecember23.length === 10);
  const uses = new Map();
  for (const {row: [prompt]} of authored) uses.set(prompt, (uses.get(prompt) ?? 0) + 1);
  for (const row of all) {
    assert.match(row.id, /^lad-/);
    assert.ok(questionCategories.includes(row.topic), row.id);
    assert.ok(levels.includes(row.difficulty), row.id);
    assert.equal(uses.get(row.prompt), 1, `Asked elsewhere: ${row.prompt}`);
    for (const url of [row.source, ...(row.sources ?? [])]) assert.match(url, /^https:\/\//, row.id);
    assert.ok(row.evidence.length >= 20 && row.verifiedOn === '2026-12-23' && row.status === 'verified', row.id);
    if (row.answerMethod === 'derived') assert.ok(row.derivation?.length > 10, row.id);
    if (row.type === 'choice') {
      const options = [row.answer, ...row.distractors];
      assert.equal(new Set(options.map(option => option.toLowerCase())).size, 4, row.id);
      assert.match(row.prompt, /\?$/, row.id);
    } else if (row.type === 'estimate') assert.ok(row.min < row.answer && row.answer < row.max, row.id);
    else if (row.type === 'order') assert.equal(new Set(row.answer).size, 4, row.id);
    else assert.equal(typeof row.answer, 'boolean', row.id);
  }
  const statements = ladder.filter(row => row.type === 'boolean');
  const share = statements.filter(row => row.answer).length / statements.length;
  assert.ok(share > 0.35 && share < 0.65, `${Math.round(share * 100)}% of the new statements are true`);
});

test('the levels stay on the server, and the fact-check date is the one the review wrote up', () => {
  assert.ok(existsSync(new URL('../docs/QUESTION_LEVEL_GUIDE_2026-12-23.md', import.meta.url)));
  const published = readdirSync(new URL('../public/', import.meta.url), {recursive: true}).map(String);
  assert.deepEqual(published.filter(file => /question-levels|retired-questions|verified-ladder/.test(file)), []);
  assert.equal(factsCheckedOn, '2026-12-23');
});
