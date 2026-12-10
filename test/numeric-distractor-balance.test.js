import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {boardQuestion, choiceRowsForAudit, makeQuestions, specialistLevelQuestion} from '../questions.js';
import {gridQuestionCatalogue, makeGridBoard} from '../grid-gambit-bank.js';
import {numericDistractorRevisions, reviewedDistractors} from '../numeric-distractors-2026-11-30.js';
import {questionHistoryId} from '../public/question-history.js';
import {triviaFactId} from '../related-trivia-facts.js';

// An option is numeric when it is a number (digits, optional £/%/unit such as
// "10 feet" or "11th century") or a number word up to twenty. A question counts
// when all four options are numeric, share one unit and have distinct values.
const words = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
function parse(option) {
  const text = option.trim().toLowerCase();
  if (words.includes(text)) return {value: words.indexOf(text), unit: '#word'};
  const match = text.replace(/,/g, '').match(/^([£$€]?)(\d+(?:\.\d+)?)(%|\s*[a-z²³ .\-]*)$/);
  return match ? {value: Number(match[2]), unit: match[1] + '|' + match[3].trim()} : {value: NaN, unit: ''};
}
const numeric = options => {
  const parsed = options.map(parse);
  return parsed.every(({value}) => Number.isFinite(value)) && new Set(parsed.map(p => p.unit)).size === 1 &&
    new Set(parsed.map(p => p.value)).size === options.length;
};
const value = option => parse(option).value;
const byValue = options => [...options].sort((a, b) => value(a) - value(b));
const rankOf = (options, answer) => byValue(options).indexOf(answer);
const histogram = questions => questions.reduce((counts, {options, correct}) => {
  counts[rankOf(options, options[correct])]++;
  return counts;
}, [0, 0, 0, 0]);
// Picking the k-th smallest displayed value, using the actually shuffled buttons.
const fixedRankWins = (questions, k) =>
  questions.filter(({options, correct}) => options.indexOf(byValue(options)[k]) === correct).length;

const audit = choiceRowsForAudit();
const authoredNumeric = audit.filter(({row}) => numeric(row.slice(1)));

// Put one authored variant first in the selector's Fisher-Yates shuffle. This
// only resolves the random choice between eligible wordings of the same fact;
// history and tier eligibility still go through the actual selector.
function firstInShuffle(length, index, draw) {
  const original = Math.random;
  let position = length - 1;
  Math.random = () => {
    const current = position--;
    return current > 0 && current === index ? 0 : 1 - Number.EPSILON;
  };
  try { return draw(); }
  finally { Math.random = original; }
}

// Force every authored row through the selector that really serves it. Mark
// other fact families as played; marking an alias of the target also marks the
// target as played. Retain every exact wording in this numeric-choices audit.
function serve({from, category, edition, level, row}) {
  const [prompt] = row;
  const otherFact = item => triviaFactId(item.row[0]) !== triviaFactId(prompt);
  if (from === 'bank') {
    const tier = audit.filter(item => item.from === 'bank' && item.category === category && item.level === level);
    return firstInShuffle(tier.length, tier.findIndex(item => item.row[0] === prompt), () =>
      specialistLevelQuestion(category, 'choice', level, new Set(), tier.filter(otherFact).map(item => item.row[0])));
  }
  if (from === 'edition') {
    const pool = audit.filter(item => item.from === 'edition' && item.edition === edition);
    return firstInShuffle(pool.length, pool.findIndex(item => item.row[0] === prompt), () =>
      makeQuestions(category, 1, new Set(pool.filter(otherFact).map(item => item.row[0])), 'choice', true, edition)[0]);
  }
  const others = audit.filter(item => item.category === category && item.level === 6 && otherFact(item));
  // Board's authored expert row is its first candidate; keep that order when
  // choosing between any eligible expert wording and a reviewed counterpart.
  return firstInShuffle(0, 0, () => boardQuestion(category, 'choice', 6, new Set(others.map(item => item.row[0]))));
}
const served = authoredNumeric.map(item => ({item, question: serve(item)}));

const gridNumeric = gridQuestionCatalogue.filter(row => numeric([row.answer, ...row.distractors]))
  .map(row => ({prompt: row.prompt, options: [row.answer, ...row.distractors], correct: 0}));

function assertBalanced(questions, label) {
  const total = questions.length;
  const counts = histogram(questions);
  for (const [rank, count] of counts.entries()) {
    assert.ok(count / total >= 0.22 && count / total <= 0.28,
      `${label}: the correct value is rank ${rank + 1} of 4 in ${count}/${total} questions; each rank should be close to 25%`);
  }
  const middle = counts[1] + counts[2];
  assert.ok(middle / total <= 0.52,
    `${label}: ignoring the smallest and largest numbers leaves the answer in ${middle}/${total}, more than a coin flip between two`);
  return counts;
}

test('every numeric multiple-choice row in the shared bank is served by its real selector with its reviewed choices', () => {
  assert.ok(authoredNumeric.length >= 220, `found ${authoredNumeric.length} numeric rows`);
  for (const {item, question} of served) {
    const [prompt, answer, ...distractors] = item.row;
    assert.equal(question?.prompt, prompt, `forced draw for ${prompt}`);
    assert.equal(question.type, 'choice');
    assert.equal(question.options[question.correct], answer, prompt);
    assert.deepEqual([...question.options].sort(), [answer, ...reviewedDistractors(prompt, answer, distractors)].sort(), prompt);
  }
});

test('the correct value\'s rank is balanced in the shared bank as actually served, so no fixed rank or middle pair beats chance', () => {
  const questions = served.map(({question}) => question);
  const counts = assertBalanced(questions, 'shared bank');
  // The scan that found the shortcut: rank 2 or 3 of 4 was correct in ~89%.
  for (let k = 0; k < 4; k++) {
    const wins = fixedRankWins(questions, k);
    assert.equal(wins, counts[k], 'the shuffled button order does not change the value rank');
    assert.ok(wins / questions.length <= 0.28, `always choosing value rank ${k + 1} wins ${wins}/${questions.length}`);
  }
});

test('Grid Gambit\'s catalogue and the boards it deals use the same balanced numeric choices', () => {
  assert.ok(gridNumeric.length >= 90, `found ${gridNumeric.length} numeric Grid Gambit rows`);
  assertBalanced(gridNumeric, 'Grid Gambit');
  const catalogue = new Map(gridQuestionCatalogue.map(row => [row.prompt, row]));
  let numericTiles = 0;
  for (let board = 0; board < 25; board++) {
    for (const column of makeGridBoard(new Set(), {includeChristmas: true})) {
      for (const question of column.questions) {
        const row = catalogue.get(question.prompt);
        assert.deepEqual([...question.options].sort(), [row.answer, ...row.distractors].sort(), question.prompt);
        assert.equal(question.options[question.correct], row.answer);
        if (numeric(question.options)) numericTiles++;
      }
    }
  }
  assert.ok(numericTiles > 0, 'the sample of real boards dealt numeric tiles');
});

test('the numeric choices no longer give the answer away by even spacing, parity or closeness to the average', () => {
  for (const [label, questions] of [['shared bank', served.map(({question}) => question)], ['Grid Gambit', gridNumeric]]) {
    const total = questions.length;
    const even = questions.filter(({options}) => {
      const values = byValue(options).map(value);
      return values.every((v, i) => i < 2 || Math.abs((v - values[i - 1]) - (values[1] - values[0])) < 1e-9);
    });
    assert.ok(even.length / total < 0.1, `${label}: ${even.length}/${total} offer four evenly spaced values`);
    let parityWins = 0;
    let nearMeanWins = 0;
    for (const {options, correct} of questions) {
      const values = options.map(value);
      // "Pick the odd one out by parity" and "pick the value nearest the average", ties shared.
      for (const parity of [0, 1]) {
        const odd = values.flatMap((v, i) => Number.isInteger(v) && Math.abs(v % 2) === parity ? [i] : []);
        if (odd.length === 1 && odd[0] === correct) parityWins++;
      }
      const mean = values.reduce((a, b) => a + b) / values.length;
      const distance = values.map(v => Math.abs(v - mean));
      const nearest = distance.flatMap((d, i) => Math.abs(d - Math.min(...distance)) < 1e-9 ? [i] : []);
      if (nearest.includes(correct)) nearMeanWins += 1 / nearest.length;
    }
    assert.ok(parityWins / total <= 0.15, `${label}: the answer is the only odd or even value in ${parityWins}/${total}`);
    assert.ok(nearMeanWins / total <= 0.28, `${label}: the value nearest the average wins ${nearMeanWins.toFixed(1)}/${total}`);
  }
});

test('each reviewed revision still matches its authored row and keeps one correct answer with three distinct, wrong, same-unit choices', () => {
  assert.equal(numericDistractorRevisions.length, 141);
  const authored = [
    ...audit.map(({row}) => row),
    ...gridQuestionCatalogue.map(row => [row.prompt, row.answer, ...(row.distractors)]),
  ];
  for (const {prompt, answer, previous, revised} of numericDistractorRevisions) {
    // The revision is not orphaned: some authored row still carries exactly the reviewed previous choices.
    const source = audit.map(({row}) => row).filter(row => row[0] === prompt && row[1] === answer);
    const gridRow = gridQuestionCatalogue.find(row => row.prompt === prompt && row.answer === answer);
    assert.ok(source.length || gridRow, `no authored row for ${prompt}`);
    for (const row of source) assert.deepEqual([...row.slice(2)].sort(), [...previous].sort(), `source row changed: ${prompt}`);
    if (gridRow) assert.deepEqual([...gridRow.distractors].sort(), [...revised].sort(), `Grid Gambit serves ${prompt}`);
    assert.ok(authored.some(row => row[0] === prompt));

    const options = [answer, ...revised];
    assert.equal(new Set(options).size, 4, prompt);
    assert.ok(numeric(options), `${prompt}: all four choices share the answer's unit`);
    assert.ok(options.every(option => value(option) > 0), `${prompt}: no zero or negative choices`);
    assert.notDeepEqual([...revised].sort(), [...previous].sort(), prompt);
    if (/how many|what is|which number/i.test(prompt) && !/\.\d/.test(answer)) {
      assert.ok(revised.every(option => Number.isInteger(value(option))), `${prompt}: whole-number counts stay whole`);
    }
  }
});

test('numeric revisions preserve every identity apart from the exact reviewed violin-history migration', () => {
  const revised = new Set(numericDistractorRevisions.map(({prompt, answer}) => prompt + '\0' + answer));
  const identity = [
    ...served.filter(({question}) => revised.has(question.prompt + '\0' + question.options[question.correct]))
      .map(({item, question}) => ['shared', item.from, item.category, question.difficulty, question.prompt,
        question.options[question.correct], questionHistoryId(question.prompt)]),
    ...gridQuestionCatalogue.filter(row => revised.has(row.prompt + '\0' + row.answer))
      .map(row => ['grid', row.category, row.difficulty, row.prompt, row.answer, row.historyId, row.id ?? null]),
  ].map(entry => JSON.stringify(entry)).sort();
  assert.equal(identity.length, 204, 'revised rows as served: shared-bank occurrences plus Grid Gambit tiles');
  // Compared all 204 identities with main 39e2bed. The only later change is
  // Grid Gambit's violin row adopting its reviewed related-fact history ID.
  // Preserve the original golden, permitting only this exact tuple migration.
  const before = ['grid', 'music', 1, 'How many strings does a violin have?', 'Four', 'q1-c44731de', null];
  const after = ['grid', 'music', 1, 'How many strings does a violin have?', 'Four', 'q1-6d0b3b05', null];
  const afterKey = JSON.stringify(after);
  assert.equal(identity.filter(entry => entry === afterKey).length, 1, 'the reviewed history migration must occur exactly once');
  const originalIdentity = identity.map(entry => entry === afterKey ? JSON.stringify(before) : entry).sort();
  assert.equal(createHash('sha256').update(JSON.stringify(originalIdentity)).digest('hex'),
    '601ed7d8fe281ee7ff378dd94c41840387762c08696be9c71d09b0c5ba88dc77');
});
