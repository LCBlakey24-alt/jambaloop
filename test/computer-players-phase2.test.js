// Computer players, phase 2: the decision rules on their own (no server). Danger passes from confidence only,
// Dice Rally's bank-or-ride from public scores only, More or Less and Brain Ladder accuracy against the table,
// Grid Gambit's square from the board a phone sees (never the questions), and the closest-number error model.
// The record is docs/COMPUTER_PLAYERS_BUILD_2026-12-13.md.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  COMPUTER_ACCURACY, COMPUTER_LEVELS, accuracyFor, brainAnswer, brainQuestionLevel, computerModes, dangerPass, diceChoice,
  estimateGuess, gridPick, moreLessVote, randomSource, twoWayAccuracy,
} from '../computer-players.js';
import { shownScores } from '../computer-room.js';
import { drawBrainPuzzle } from '../brain-ladder.js';
import { makeGridBoard } from '../grid-gambit-bank.js';
import { startGridGambit, publicGridGambit } from '../grid-gambit.js';
import { releasedGameIds } from '../released-games.js';

const seeded = seed => randomSource({ computerSeed: seed });
const deepFreeze = value => { if (value && typeof value === 'object') { Object.freeze(value); for (const item of Object.values(value)) deepFreeze(item); } return value; };

test('phase 2 adds exactly the brief\'s question and choice games, all of them released games', () => {
  for (const mode of ['wheel', 'dice', 'soclose', 'wayoff', 'moreless', 'brain', 'gridgambit']) assert.ok(computerModes.includes(mode), mode);
  for (const mode of computerModes) assert.ok(releasedGameIds.includes(mode), mode + ' is a released game');
  // The social, creative and deduction games stay benched by design.
  for (const mode of ['punchline', 'cards', 'bluff', 'bloodmoon', 'dontlook', 'debate', 'samepage', 'sketch', 'shade', 'tracks', 'topanswers', 'spotlight', 'potato', 'catchup', 'showdown', 'rare', 'relicriot'])
    assert.ok(!computerModes.includes(mode), mode + ' stays benched');
});

test('Danger: a bot passes more on harder questions, Easy boldest, and the choice never depends on the answer key', () => {
  const rate = (level, difficulty, correct = 0) => {
    const random = seeded(99);
    let passes = 0;
    for (let trial = 0; trial < 3000; trial++) if (dangerPass(level, { difficulty, correct, options: ['a', 'b', 'c', 'd'] }, random)) passes++;
    return passes / 3000;
  };
  for (const level of COMPUTER_LEVELS) {
    assert.equal(rate(level, 1), 0, level + ' never passes an easy question');
    assert.ok(rate(level, 6) >= rate(level, 4) && rate(level, 4) >= rate(level, 2), level + ' passes more as questions get harder');
    // Same seed, different correct option: the identical sequence of passes.
    for (const difficulty of [3, 5, 6]) assert.equal(rate(level, difficulty, 0), rate(level, difficulty, 3), level + ' ignores the answer key');
  }
  assert.ok(rate('hard', 6) > 0.1, 'Hard holds back on the hardest questions it is likely to miss (52%)');
  assert.equal(rate('hard', 5), 0, 'Hard answers whenever it is more likely right than wrong');
  assert.ok(rate('easy', 6) < rate('medium', 6), 'Easy is bolder than its accuracy suggests');
  assert.ok(rate('easy', 6) > 0 && rate('easy', 6) <= 0.9);
});

test('Dice Rally: bots lean towards riding (worth about ×1.25), ride more when behind, and bank more when ahead late', () => {
  const rate = (level, scores) => {
    const random = seeded(5);
    let rides = 0;
    for (let trial = 0; trial < 4000; trial++) if (diceChoice(level, scores, random) === 'ride') rides++;
    return rides / 4000;
  };
  assert.ok(Math.abs(rate('easy', { own: 0, best: 500, left: 2 }) - 0.5) < 0.04, 'Easy is a coin flip whatever the scores');
  for (const level of ['medium', 'hard']) {
    const level_ = rate(level, { own: 500, best: 500, left: 10 });
    assert.ok(level_ > 0.5, level + ' rides more often than not when level');
    assert.ok(rate(level, { own: 100, best: 600, left: 5 }) > level_, level + ' rides more when behind');
    assert.ok(rate(level, { own: 900, best: 400, left: 2 }) < level_, level + ' banks more when ahead near the end');
  }
  assert.ok(['bank', 'ride'].includes(diceChoice('medium', undefined, seeded(1))), 'no scores: still a legal choice');
});

test('Dice Rally and Grid Gambit read only the scores the TV shows the room (checkpoint scores while hidden)', () => {
  const players = new Map([['computer:a', { id: 'a', score: 900 }], ['p1', { id: 'b', score: 300 }], ['p2', { id: 'c', score: 1200 }]]);
  const lastScoreBreak = new Map([['a', { row: { score: 200 } }], ['b', { row: { score: 100 } }], ['c', { row: { score: 400 } }]]);
  const room = { players, lastScoreBreak, teams: [], mode: 'dice', count: 10, index: 3, phase: 'ready', scoreInterval: 1 };
  assert.deepEqual(shownScores(room, 'computer:a'), { own: 900, best: 1200, left: 7 }, 'live scores while the TV shows them');
  room.scoreInterval = 3;
  assert.deepEqual(shownScores(room, 'computer:a'), { own: 200, best: 400, left: 7 }, 'only the last checkpoint while scores are hidden');
});

test('More or Less: never worse than a coin; right with the table\'s chance of knowing plus half the rest', () => {
  for (const level of COMPUTER_LEVELS) {
    for (let difficulty = 1; difficulty <= 6; difficulty++) {
      const random = seeded(level.length * 10 + difficulty);
      const question = { difficulty };
      let right = 0;
      for (let trial = 0; trial < 4000; trial++) if (moreLessVote(level, question, difficulty % 2, random) === difficulty % 2) right++;
      const known = COMPUTER_ACCURACY[level][difficulty - 1];
      assert.ok(Math.abs(right / 4000 - (known + (1 - known) / 2)) < 0.03, `${level} L${difficulty}`);
      assert.ok(twoWayAccuracy(level, question) >= 0.5);
    }
  }
});

test('Brain Ladder: rungs map onto the six levels and accuracy follows the table, wrong answers among the other options', () => {
  assert.deepEqual(Array.from({ length: 10 }, (_, index) => brainQuestionLevel(index + 1)), [1, 2, 2, 3, 3, 4, 5, 5, 6, 6]);
  for (const level of COMPUTER_LEVELS) {
    for (const rung of [1, 5, 10]) {
      const random = seeded(rung * 31);
      let right = 0;
      for (let trial = 0; trial < 3000; trial++) {
        const puzzle = drawBrainPuzzle(rung);
        const option = brainAnswer(level, puzzle, random);
        assert.ok(Number.isInteger(option) && option >= 0 && option < puzzle.options.length);
        if (option === puzzle.correct) right++;
      }
      const expected = accuracyFor(level, { difficulty: brainQuestionLevel(rung) });
      assert.ok(Math.abs(right / 3000 - expected) < 0.035, `${level} rung ${rung}: ${right / 3000} vs ${expected}`);
    }
  }
});

test('Grid Gambit: the square comes from the public board only; Easy takes cheap squares, Hard reaches higher when behind', () => {
  const board = makeGridBoard();
  const room = { players: new Map([['computer:a', { id: 'a', name: 'Bolt', score: 0 }], ['p', { id: 'p', name: 'Ada', score: 0 }]]),
    seen: new Set(), includeChristmas: false, lastSeen: new Map(), host: 'tv' };
  // Two boards with the same squares but different questions: the bot's pick must not change.
  const view = columns => {
    startGridGambit(room, () => {});
    room.party.columns = columns;
    room.party.active = 'computer:a';
    return deepFreeze(publicGridGambit(room, 'computer:a'));
  };
  const first = view(board);
  const swapped = view(board.map(column => ({ ...column, questions: column.questions.map(question => ({ ...question, correct: (question.correct + 1) % question.options.length, prompt: question.prompt + '?' })) })));
  assert.equal(first.question, undefined, 'no question is shown before a square is chosen');
  for (const level of COMPUTER_LEVELS) {
    for (let seed = 1; seed <= 40; seed++) assert.equal(gridPick(level, first.board, {}, seeded(seed)), gridPick(level, swapped.board, {}, seeded(seed)), level + ' ignores the hidden questions');
  }
  const meanLevel = (level, scores) => {
    const random = seeded(17);
    let total = 0;
    for (let trial = 0; trial < 3000; trial++) total += Number(gridPick(level, first.board, scores, random).split(':').at(-1));
    return total / 3000;
  };
  assert.ok(meanLevel('easy', {}) < 2.6, 'Easy mostly takes the cheap squares');
  assert.ok(meanLevel('easy', {}) < meanLevel('medium', {}) && meanLevel('medium', {}) < meanLevel('hard', {}), 'each level reaches higher');
  assert.ok(meanLevel('hard', { own: 0, best: 1500, left: 20 }) >= meanLevel('hard', { own: 1500, best: 0, left: 4 }), 'Hard plays safer when well ahead near the end');
  // Used squares are never chosen.
  const used = first.board.map(column => ({ ...column, tiles: column.tiles.map(tile => ({ ...tile, used: tile.level !== 3 || column.category !== first.board[2].category })) }));
  for (const level of COMPUTER_LEVELS) assert.equal(gridPick(level, used, {}, seeded(3)), first.board[2].category + ':3');
  assert.equal(gridPick('hard', used.map(column => ({ ...column, tiles: column.tiles.map(tile => ({ ...tile, used: true })) })), {}, seeded(3)), undefined);
});

test('So Close and Way Off: guesses are whole numbers around the answer, tighter for Hard and wider for harder questions', () => {
  const answer = 2400;
  // Median |log(guess / answer)| for a log-normal error is 0.674σ: check the spread each level is meant to have.
  const sigma = { easy: 0.55, medium: 0.32, hard: 0.18 };
  const medianError = (level, difficulty) => {
    const random = seeded(difficulty * 7 + level.length);
    const errors = Array.from({ length: 4001 }, () => {
      const guess = estimateGuess(level, { type: 'estimate', difficulty, correct: answer, min: 0 }, random, 1_000_000_000);
      assert.ok(Number.isSafeInteger(guess) && guess >= 0);
      return Math.abs(Math.log(Math.max(1, guess) / answer));
    }).sort((a, b) => a - b);
    return errors[2000];
  };
  for (const level of COMPUTER_LEVELS) {
    for (const difficulty of [1, 4, 6]) {
      const expected = 0.674 * sigma[level] * (1 + 0.15 * (difficulty - 1));
      const measured = medianError(level, difficulty);
      assert.ok(Math.abs(measured - expected) < expected * 0.12, `${level} L${difficulty}: ${measured.toFixed(3)} vs ${expected.toFixed(3)}`);
    }
  }
  // Head to head on the same question, Hard is closer than Easy most of the time.
  const random = seeded(4);
  let hardCloser = 0;
  for (let trial = 0; trial < 2000; trial++) {
    const question = { type: 'estimate', difficulty: 3, correct: answer, min: 0 };
    if (Math.abs(estimateGuess('hard', question, random) - answer) < Math.abs(estimateGuess('easy', question, random) - answer)) hardCloser++;
  }
  assert.ok(hardCloser / 2000 > 0.7, 'Hard beats Easy to the answer about three times in four');
});
