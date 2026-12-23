import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedSupplyNovember30} from '../verified-supply-2026-11-30.js';
import {measurementsNovember30} from '../so-close-reviewed-2026-11-30.js';
import {comparisonsNovember30} from '../more-less-reviewed-2026-11-30.js';
import {rareReviewedNovember30} from '../rare-find-reviewed-2026-11-30.js';
import {boardQuestion, makeQuestions, makeRaceQuestions, makeSoCloseQuestions, questionLevelAudit, verifiedSourceFor} from '../questions.js';
import {questionAudit} from '../verified-questions.js';
import {gridQuestionCatalogue} from '../grid-gambit-bank.js';
import {soCloseAudit, soCloseSourceFor} from '../so-close-bank.js';
import {comparisons} from '../more-less-bank.js';
import {startMoreLess, advanceMoreLess, voteMoreLess, publicMoreLess} from '../more-less.js';
import {answerMapFor, normaliseRare, panelBank, rareFindBank, selectRarePrompt} from '../rare-find-bank.js';
import {questionHistoryId} from '../public/question-history.js';
import {isSpecialist} from '../public/game-config.js';
import {boardExpert} from '../board-questions.js';
import {factsCheckedOn} from '../public/content-date.js';
import {servedRows} from './served-question-helpers.js';

const band = level => level <= 2 ? 'easy' : level <= 4 ? 'medium' : 'hard';
const shared = Object.entries(reviewedSupplyNovember30).flatMap(([category, entries]) => entries.map(row => ({...row, category})));
// The shared rows still in the draw, at their level on the scale of 23 December 2026.
const served = shared.flatMap(row => servedRows(row.category, [row]));
const allNew = [...shared, ...measurementsNovember30, ...comparisonsNovember30, ...rareReviewedNovember30];
const noOp = () => {};
const selectedAnswer = row => row.type === 'estimate' ? row.correct
  : row.type === 'order' ? row.correct.map(index => row.options[index]) : row.options[row.correct];

test('the bounded factual batch has provenance, scoped answers and no blanket fact-check date change', () => {
  assert.equal(allNew.length, 106);
  assert.equal(new Set(allNew.map(row => row.id)).size, allNew.length);
  assert.equal(new Set(allNew.map(row => questionHistoryId(row.prompt))).size, allNew.length);
  const measurements = new Set(measurementsNovember30.map(row => row.id));
  for (const row of allNew) {
    assert.equal(row.reviewedOn, '2026-11-30', row.id);
    if (measurements.has(row.id)) {
      assert.equal(row.status, 'sourced', 'a bounded second review does not upgrade the entire measurement pack');
      assert.equal(row.verifiedOn, undefined, row.id);
    } else {
      assert.equal(row.verifiedOn, '2026-11-30', row.id);
      assert.ok(['verified', 'derived'].includes(row.status), row.id);
    }
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 6, row.id);
    assert.ok(row.evidence?.length > 15 && row.factualScope?.length > 15, row.id);
    assert.ok(row.prompt.length <= 140, row.id);
    for (const url of [row.source].flat()) assert.equal(new URL(url).protocol, 'https:', row.id);
    if (row.status === 'derived' || row.answerMethod === 'derived') assert.ok(row.derivation, row.id);
    if (row.mayChange) assert.equal(row.asOf, '2026-11-30', row.id);
  }
  assert.equal(factsCheckedOn, '2026-11-27');
  assert.deepEqual(questionLevelAudit(), []);
  assert.deepEqual(questionAudit(), []);
  assert.deepEqual(soCloseAudit(), []);
});

test('the shared additions still in the draw are reachable with their authored answer, format, level and source', () => {
  assert.equal(shared.length, 70);
  assert.ok(served.length >= 50, `${served.length} of 70 still drawn`);
  for (const row of served) {
    const pool = makeQuestions(row.category, Infinity, new Set(), row.type, false, 'standard', band(row.difficulty));
    const actual = pool.find(question => question.prompt === row.prompt);
    assert.ok(actual, row.id);
    assert.equal(actual.difficulty, row.difficulty, row.id);
    assert.equal(actual.type, row.type, row.id);
    assert.deepEqual(selectedAnswer(actual), row.answer, row.id);
    assert.deepEqual(verifiedSourceFor(actual.prompt), row.source, row.id);
    if (row.type === 'estimate') {
      assert.equal(actual.unit, row.unit, row.id);
      assert.ok(actual.min < actual.correct && actual.correct < actual.max, row.id);
    }
    const seen = new Set(pool.filter(question => question.prompt !== row.prompt).map(question => questionHistoryId(question.prompt)));
    assert.equal(makeQuestions(row.category, 1, seen, row.type, false, 'standard', band(row.difficulty))[0].prompt, row.prompt, row.id);
  }
});

test('the fourteen formerly empty category/format/band cells stay well filled', () => {
  const cells = [
    ...['nba', 'nfl', 'nhl', 'f1', 'olympics', 'disney', 'superheroes'].map(topic => [topic, 'estimate', 'easy']),
    ...['disney', 'superheroes'].map(topic => [topic, 'order', 'easy']),
    ...['football', 'nba', 'f1', 'olympics', 'disney'].map(topic => [topic, 'order', 'medium']),
  ];
  for (const [topic, type, skill] of cells) {
    assert.equal(shared.filter(row => row.category === topic && row.type === type && band(row.difficulty) === skill).length, 3, `${topic}/${type}/${skill}`);
    const added = served.filter(row => row.category === topic && row.type === type && band(row.difficulty) === skill);
    // Later batches deepen these cells and the shared level scale moves rows
    // between them, so the whole cell is checked, not only these rows.
    const dealt = makeQuestions(topic, Infinity, new Set(), type, false, 'standard', skill);
    const prompts = new Set(dealt.map(row => row.prompt));
    assert.ok(added.every(row => prompts.has(row.prompt)), `${topic}/${type}/${skill}`);
    assert.ok(dealt.length >= 10, `${topic}/${type}/${skill}`);
    assert.ok(dealt.every(row => band(row.difficulty) === skill));
  }
});

test('everyday additions reach exact Board Race tiers, Quiz Race and the source-reviewed Grid catalogue', () => {
  assert.equal(shared.filter(row => !isSpecialist(row.category)).length, 28);
  const ordinary = served.filter(row => !isSpecialist(row.category));
  assert.ok(ordinary.length >= 20, `${ordinary.length} of 28 still drawn`);
  for (const row of ordinary) {
    const pool = makeQuestions(row.category, Infinity, new Set(), row.type);
    // The Board Race closing question and Challenge choices share its draw.
    const others = [...pool, {prompt: boardExpert[row.category][row.type][0]},
      ...(row.type === 'choice' ? makeQuestions('mixed', Infinity, new Set(), 'choice', true, 'challenge') : [])];
    const seen = new Set(others.filter(question => question.prompt !== row.prompt).map(question => questionHistoryId(question.prompt)));
    const board = boardQuestion(row.category, row.type, row.difficulty, seen);
    assert.equal(board.prompt, row.prompt, row.id);
    assert.equal(board.difficulty, row.difficulty, row.id);
    assert.deepEqual(selectedAnswer(board), row.answer, row.id);
    if (row.type !== 'choice') continue;
    const race = makeRaceQuestions(row.category, band(row.difficulty), false);
    assert.ok(race.some(question => question.prompt === row.prompt), row.id);
    const grid = gridQuestionCatalogue.find(question => question.id === row.id);
    assert.ok(grid, row.id);
    assert.equal(grid.reviewStatus, 'source-reviewed', row.id);
    assert.equal(grid.source, row.source, row.id);
    assert.equal(grid.answer, row.answer, row.id);
  }
  for (const curated of ['family', 'challenge']) {
    const prompts = new Set(makeQuestions('mixed', Infinity, new Set(), 'choice', true, curated).map(row => row.prompt));
    assert.ok(shared.every(row => !prompts.has(row.prompt)), curated + ' is intentionally unchanged');
  }
});

test('all twelve dedicated measurements survive the So Close/Way Off selector and its freshness ordering', () => {
  for (const row of measurementsNovember30) {
    const pool = makeSoCloseQuestions(row.category, Infinity, new Set(), false, band(row.difficulty));
    const actual = pool.find(question => question.prompt === row.prompt);
    assert.ok(actual, row.id);
    assert.equal(actual.correct, row.answer, row.id);
    assert.equal(actual.difficulty, row.difficulty, row.id);
    assert.equal(actual.unit, row.unit, row.id);
    assert.equal(soCloseSourceFor(actual.prompt), row.source, row.id);
    const seen = new Set(pool.filter(question => question.prompt !== row.prompt).map(question => questionHistoryId(question.prompt)));
    assert.equal(makeSoCloseQuestions(row.category, 1, seen, false, band(row.difficulty))[0].prompt, row.prompt, row.id);
  }
});

test('every new More/Less comparison is selectable, conceals its values and awards the mathematically correct side', () => {
  for (const row of comparisonsNovember30) {
    const room = {mode: 'moreless', moreLessStyle: 'points', moreLessDifficulty: band(row.difficulty),
      phase: 'lobby', index: 0, count: 3, game: 1,
      seen: new Set(comparisons.filter(question => question.id !== row.id).map(question => questionHistoryId('moreless:' + question.id))),
      players: new Map([['a', {score: 0, wins: 0}], ['b', {score: 0, wins: 0}]]),
      lastSeen: new Map([['a', Date.now()], ['b', Date.now()]]), liveConnections: new Map()};
    startMoreLess(room, noOp);
    assert.equal(room.party.question.id, row.id);
    const voting = publicMoreLess(room, 'a');
    for (const key of ['correct', 'values', 'source']) assert.equal(voting[key], undefined, row.id + '/' + key);
    const values = room.party.question.options.map(option => option.value);
    assert.deepEqual(new Set(values), new Set(row.options.map(option => option.value)), row.id);
    const correct = values.indexOf(row.direction === 'less' ? Math.min(...values) : Math.max(...values));
    assert.notEqual(values[0], values[1], row.id);
    assert.equal(voteMoreLess(room, 'a', {action: 'vote', game: 1, index: 0, option: correct}, noOp)[0], 204);
    advanceMoreLess(room, noOp);
    assert.equal(publicMoreLess(room, 'a').correct, correct, row.id);
    assert.equal(room.players.get('a').score, 100, row.id);
    assert.equal(room.players.get('b').score, 0, row.id);
  }
  const austen = comparisonsNovember30.find(row => row.id === 'books-narnia-austen-complete-novels');
  assert.doesNotMatch(austen.options[1].label, /six|\b6\b/i, 'comparison label does not give away the answer');
});

test('new Rare Find sets deal in their authored band, accept normal aliases and reject out-of-scope answers', () => {
  const boundaryCases = [
    ['narnia-seven-original-books', 'Dawn Treader', 'The Voyage of the Dawn Treader', 'The Hobbit'],
    ['austen-six-completed-novels', 'Persuasion', 'Persuasion', 'Lady Susan'],
    ['orchestra-four-main-families', 'Woodwinds', 'Woodwind', 'Piano'],
    ['orchestra-bowed-string-types', 'Basses', 'Double bass', 'Harp'],
    ['catan-base-resource-types', 'Clay', 'Brick', 'Gold'],
    ['classic-clue-suspect-surnames', 'Miss Scarlett', 'Scarlet', 'Dr Orchid'],
    ['single-digit-prime-numbers', 'Seven', '7', 'One'],
    ['triangle-side-classification', 'Scalene triangle', 'Scalene', 'Obtuse'],
    ['un-general-assembly-official-languages-2026', 'Mandarin', 'Chinese', 'German'],
    ['english-four-sentence-types', 'Exclamatory', 'Exclamative', 'Compound'],
    ['tennis-four-grand-slam-tournaments', 'French Open', 'Roland-Garros', 'ATP Finals'],
    ['fie-three-fencing-weapons', 'Saber', 'Sabre', 'Rapier'],
  ];
  for (const [id, alias, canonical, outsider] of boundaryCases) {
    const added = rareReviewedNovember30.find(row => row.id === id);
    const history = new Set(rareFindBank.filter(row => row.id !== id).map(row => row.historyId));
    const dealt = selectRarePrompt(history, 'room', new Set(), band(added.difficulty));
    assert.equal(dealt.id, id);
    assert.equal(dealt.difficulty, added.difficulty);
    const map = answerMapFor(dealt);
    for (const answer of dealt.answers) assert.equal(map.get(normaliseRare(answer)), answer);
    assert.equal(map.get(normaliseRare(alias)), canonical, id);
    assert.equal(map.get(normaliseRare(outsider)), undefined, id);
    assert.ok(!panelBank.some(row => row.id === id), id + ' is not empirical panel data');
    assert.equal(dealt.counts, undefined);
    assert.equal(dealt.panelSize, undefined);
  }
});

test('original arithmetic questions agree with independently enumerated groups, permutations and prime membership', () => {
  const combinations = (n, k) => {
    let count = 0;
    for (let mask = 0; mask < 2 ** n; mask++) if ([...mask.toString(2)].filter(bit => bit === '1').length === k) count++;
    return count;
  };
  assert.equal(shared.find(row => row.id === 'eleven-players-three-person-group-count').answer, combinations(11, 3));
  const groupComparison = comparisonsNovember30.find(row => row.id === 'math-choose-three-six-versus-two-seven');
  assert.deepEqual(groupComparison.options.map(row => row.value), [combinations(6, 3), combinations(7, 2)]);
  const permutations = values => values.length ? values.flatMap((value, index) => permutations(values.filter((_, position) => position !== index)).map(rest => [value, ...rest])) : [[]];
  const patterns = new Set(Array.from({length: 32}, (_, index) => index.toString(2).padStart(5, '0')));
  assert.deepEqual(comparisonsNovember30.find(row => row.id === 'math-four-book-orders-five-coin-patterns').options.map(row => row.value), [permutations([0, 1, 2, 3]).length, patterns.size]);
  const primes = Array.from({length: 9}, (_, index) => index + 1).filter(number =>
    Array.from({length: number}, (_, index) => index + 1).filter(divisor => number % divisor === 0).length === 2);
  assert.deepEqual(rareReviewedNovember30.find(row => row.id === 'single-digit-prime-numbers').answers.map(Number), primes);
  assert.equal(measurementsNovember30.find(row => row.id === 'guernica-width-nearest-cm').answer, Math.round(776.6));
  assert.equal(measurementsNovember30.find(row => row.id === 'ascii-seven-bit-code-count').answer, new Set(Array.from({length: 128}, (_, index) => index.toString(2).padStart(7, '0'))).size);
  assert.deepEqual(comparisonsNovember30.find(row => row.id === 'math-percent-of-different-totals').options.map(row => row.value), [80 * 30 / 100, 100 * 25 / 100]);
  assert.deepEqual(comparisonsNovember30.find(row => row.id === 'math-cube-versus-cuboid-volume').options.map(row => row.value), [4 * 4 * 4, 3 * 4 * 5]);
});
