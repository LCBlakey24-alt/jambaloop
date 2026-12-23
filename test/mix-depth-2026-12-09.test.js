import test from 'node:test';
import assert from 'node:assert/strict';
import {mixDepthDecember9} from '../verified-mix-depth-2026-12-09.js';
import {difficultyQuestions} from '../difficulty-questions.js';
import {boardQuestion, levelled, makeQuestions, makeRaceQuestions, questionCategories, questionLevelAudit} from '../questions.js';
import {triviaFactId} from '../related-trivia-facts.js';
import {questionHistoryId} from '../public/question-history.js';
import {factsCheckedOn} from '../public/content-date.js';
import {verifiedChoiceQuestions} from '../verified-questions.js';
import {buildLedger} from '../scripts/fact-check-ledger.mjs';
import {correctedRow} from '../question-levels.js';
import {sameFactPrompts} from '../same-fact-prompts-2026-12-23.js';
import {servedRows} from './served-question-helpers.js';

// The Family and Challenge mixes are whole pools of their own: a room on
// either mix is served nothing else. These floors only go up.
const floors = {family: 98, challenge: 65};
const added = {family: 66, challenge: 37};
const levels = {family: [1, 2, 3], challenge: [4, 5]};
const all = Object.values(mixDepthDecember9).flat();
// The rows still in each mix, at their level on the scale of 23 December 2026.
const served = mix => mixDepthDecember9[mix].flatMap(row => servedRows(row.category, [row], undefined, mix));
const normalise = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
const draw = (mix, seen = new Set(), count = Infinity) => makeQuestions('mixed', count, seen, 'choice', true, mix);

test('the curated mixes keep their floors and the hand-written rows keep their positions', () => {
  for (const [mix, floor] of Object.entries(floors)) {
    assert.equal(mixDepthDecember9[mix].length, added[mix], mix);
    assert.ok(difficultyQuestions[mix].length >= floor, `${mix}: ${difficultyQuestions[mix].length} rows, floor ${floor}`);
    assert.ok(draw(mix).length >= floor, `${mix}: served ${draw(mix).length}`);
    const before = floor - added[mix];
    assert.deepEqual(difficultyQuestions[mix].slice(before, floor).map(row => row[1]), mixDepthDecember9[mix].map(row => row.prompt),
      'appended after the hand-written rows, in order');
  }
  assert.equal(difficultyQuestions.family[0][1], 'What does a caterpillar become when it grows into an adult?');
  assert.equal(difficultyQuestions.challenge[0][1], 'Which empire did Mansa Musa rule?');
});

test('records carry ids, grades, provenance and scope', () => {
  const ids = new Set();
  for (const [mix, rows] of Object.entries(mixDepthDecember9)) {
    for (const row of rows) {
      assert.match(row.id, /^mix9-[a-z0-9]+(?:-[a-z0-9]+)*$/, row.id);
      assert.ok(!ids.has(row.id), `duplicate id ${row.id}`);
      ids.add(row.id);
      assert.equal(row.type, 'choice', row.id);
      assert.ok(questionCategories.includes(row.category), row.id);
      assert.ok(levels[mix].includes(row.difficulty), `${row.id}: level ${row.difficulty} in ${mix}`);
      assert.equal(row.status, 'verified', row.id);
      assert.equal(row.verifiedOn, '2026-12-09', row.id);
      assert.equal(row.reviewedOn, '2026-12-09', row.id);
      assert.equal(new URL(row.source).protocol, 'https:', row.id);
      assert.ok(!/wikipedia\.org/.test(row.source), `${row.id} must cite more than Wikipedia`);
      assert.ok(row.evidence.length > 20, row.id);
      assert.ok(row.factualScope.trim().length >= 3, row.id);
      assert.equal(row.mayChange, false, row.id);
      assert.ok(Object.isFrozen(row) && Object.isFrozen(row.distractors), row.id);
    }
  }
});

test('one correct answer among four distinct options, with no length giveaway', () => {
  for (const row of all) {
    assert.ok(row.prompt.trim().endsWith('?'), row.id);
    assert.ok(row.prompt.length <= 130, row.id);
    assert.equal(row.distractors.length, 3, row.id);
    const options = [row.answer, ...row.distractors];
    assert.ok(options.every(option => typeof option === 'string' && option.trim() && option.length <= 44), row.id);
    assert.equal(new Set(options.map(normalise)).size, 4, `${row.id}: options must be distinct`);
    assert.ok(!options.some(option => /all of the above|none of the above/i.test(option)), row.id);
    const longest = Math.max(...row.distractors.map(option => option.length));
    assert.ok(row.answer.length <= Math.max(2 * longest, longest + 12), `${row.id}: answer stands out by length`);
  }
});

test('every record is served by its own mix, and only that mix, with its answer and level', () => {
  for (const [mix, rows] of Object.entries(mixDepthDecember9)) {
    const dealt = new Map(draw(mix).map(question => [question.prompt, question]));
    const other = new Set(draw(mix === 'family' ? 'challenge' : 'family').map(question => question.prompt));
    const standard = new Set(questionCategories.flatMap(category => makeQuestions(category, Infinity, new Set(), 'choice', true).map(question => question.prompt)));
    assert.ok(served(mix).length >= rows.length - 1, mix);
    for (const row of served(mix)) {
      const question = dealt.get(row.prompt);
      assert.ok(question, `${row.id} reaches the ${mix} mix`);
      assert.equal(question.category, row.category, row.id);
      assert.equal(question.difficulty, row.difficulty, row.id);
      assert.equal(question.options[question.correct], row.answer, row.id);
      assert.deepEqual([...question.options].sort(), [row.answer, ...row.distractors].sort(), row.id);
      assert.ok(!other.has(row.prompt), `${row.id} stays out of the other mix`);
      assert.ok(!standard.has(row.prompt), `${row.id} stays out of the standard bank`);
    }
  }
  assert.deepEqual(questionLevelAudit(), []);
});

test('no record repeats a prompt or a fact already in any bank', () => {
  const own = new Set(all.map(row => questionHistoryId(row.prompt)));
  assert.equal(own.size, all.length, 'no duplicate prompts within the pack');
  assert.equal(new Set(all.map(row => triviaFactId(row.prompt))).size, all.length, 'no duplicate facts within the pack');
  const linked = new Set(sameFactPrompts.flat());
  const asked = row => correctedRow(row.category, 'choice', row.prompt)?.[0] ?? row.prompt;
  const prompts = new Set();
  const facts = new Set();
  for (const category of questionCategories) {
    for (const format of ['choice', 'boolean', 'estimate', 'order']) {
      for (const question of makeQuestions(category, Infinity, new Set(), format, true, 'standard', 'mixed')) {
        prompts.add(questionHistoryId(question.prompt));
        facts.add(triviaFactId(question.prompt));
      }
    }
  }
  const hand = new Set(Object.entries(difficultyQuestions).flatMap(([mix, rows]) => rows.slice(0, floors[mix] - added[mix]).map(row => questionHistoryId(row[1]))));
  for (const row of all) {
    assert.ok(!prompts.has(questionHistoryId(row.prompt)), `${row.id} duplicates an existing prompt`);
    // Since 23 December 2026 a mix may ask a fact the shared bank also asks, as long as the
    // two are listed as one fact, so a group that has met one is not dealt the other.
    assert.ok(!facts.has(triviaFactId(row.prompt)) || linked.has(asked(row)), `${row.id} duplicates an existing fact`);
    assert.ok(!hand.has(questionHistoryId(row.prompt)), `${row.id} duplicates a hand-written mix row`);
  }
});

test('fifteen-question quizzes: six Family games and four Challenge games before any question repeats', () => {
  for (const [mix, games] of [['family', 6], ['challenge', 4]]) {
    const seen = new Set();
    for (let game = 0; game < games; game++) {
      const questions = draw(mix, seen, 15);
      assert.equal(questions.length, 15, mix);
      for (const question of questions) {
        assert.ok(!seen.has(question.prompt), `${mix} game ${game + 1} repeated: ${question.prompt}`);
        seen.add(question.prompt);
      }
    }
  }
});

test('the four all-number rows put the right answer at each rank once, so no rank is favoured', () => {
  const words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'];
  const value = option => words.indexOf(option.toLowerCase());
  const numeric = all.filter(row => [row.answer, ...row.distractors].every(option => value(option) >= 0));
  assert.equal(numeric.length, 4);
  const ranks = numeric.map(row => [row.answer, ...row.distractors].map(value).sort((a, b) => a - b).indexOf(value(row.answer)));
  assert.deepEqual(ranks.sort(), [0, 1, 2, 3]);
  // Every other row with a number in its answer mixes units or wording, so it is not a pure number pick.
  for (const row of all.filter(row => !numeric.includes(row))) {
    assert.ok(![row.answer, ...row.distractors].every(option => /^\d[\d,.]*%?$/.test(option.trim())), row.id);
  }
});

test('Board Race serves its growing level-6 pool before repeating, and Quiz Race gains the rows by band', () => {
  assert.ok(mixDepthDecember9.challenge.every(row => row.difficulty < 6));
  for (const category of new Set(all.map(row => row.category))) {
    const expected = new Set([
      ...(levelled[category]?.choice?.[6] ?? []).map(([prompt]) => triviaFactId(prompt)),
      ...servedRows(category, verifiedChoiceQuestions[category] ?? []).filter(row => row.difficulty === 6).map(row => triviaFactId(row.prompt)),
    ]);
    // A new hard question must not be downgraded to satisfy an old size cap.
    const bound = makeQuestions(category, Infinity, new Set(), 'choice').length + difficultyQuestions.challenge.length + 1;
    const seen = new Set();
    let exhausted = false;
    for (let turn = 0; turn <= bound; turn++) {
      const question = boardQuestion(category, 'choice', 6, seen);
      assert.equal(question.difficulty, 6);
      const id = triviaFactId(question.prompt);
      if (seen.has(id)) { exhausted = true; break; }
      seen.add(id);
    }
    assert.ok(exhausted, `${category}: a finite tier must eventually repeat`);
    assert.ok([...expected].every(id => seen.has(id)), `${category}: all authored/reviewed level-6 facts must precede repetition`);
  }
  // Challenge rows join Quiz Race. Family rows are graded for ages 8+, so since
  // 23 December 2026 they are kept for the Family mix.
  const raceRow = served('challenge').find(item => item.difficulty === 5);
  const racePool = new Set();
  for (let pass = 0; pass < 6; pass++) for (const question of makeRaceQuestions(raceRow.category, 'hard', true, racePool)) racePool.add(question.prompt);
  assert.ok(racePool.has(raceRow.prompt), `${raceRow.id} reaches Quiz Race hard`);
  const familyRow = served('family').find(item => item.difficulty === 1);
  assert.ok(makeRaceQuestions(familyRow.category, 'easy', true).every(question => question.prompt !== familyRow.prompt));
});

test('the fact-check ledger classes every new row as checked against an official page', () => {
  const ledger = buildLedger().filter(row => row.bank === 'verified-mix-depth-2026-12-09.js');
  assert.equal(ledger.length, all.length);
  for (const row of ledger) {
    assert.equal(row.class, 'official', row.prompt);
    assert.equal(row.checkDate, '2026-12-09', row.prompt);
  }
});

test('this bounded pack does not move the whole-library facts-checked date', () => {
  assert.equal(factsCheckedOn, '2026-11-27');
});
