// Computer players, phase 1: the decision rules on their own (no server). Accuracy against the brief's table,
// think times, Bank and Colour Circuit choices made only from the seat's own projection, and the Game Night
// ledger. The record is docs/COMPUTER_PLAYERS_BUILD_2026-12-13.md.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDeck } from '../bank-game.js';
import { publicBank, startBank } from '../bank-room.js';
import * as circuit from '../colour-circuit-game.js';
import { publicCardTable } from '../card-table-room.js';
import {
  COMPUTER_ACCURACY, COMPUTER_LEVELS, MIN_THINK_MS, NO_TIMER_CAP_MS, answerDelay, bankMove, chooseAnswer, circuitMove,
  computerName, estimateGuess, isComputerKey, randomSource, symbolTap, timeScale,
} from '../computer-players.js';
import { computerTurn } from '../computer-room.js';
import { recordNightResult } from '../game-night-results.js';
import { isConnected, presentDuringQuestion, responseTarget } from '../room-presence.js';

const seeded = seed => randomSource({ computerSeed: seed });
const deepFreeze = value => { if (value && typeof value === 'object') { Object.freeze(value); for (const item of Object.values(value)) deepFreeze(item); } return value; };

test('accuracy matches the brief\'s table for every bot level and question level', () => {
  const random = seeded(2026);
  const trials = 4000;
  for (const level of COMPUTER_LEVELS) {
    for (let questionLevel = 1; questionLevel <= 6; questionLevel++) {
      for (const type of ['choice', 'boolean']) {
        const question = { type, difficulty: questionLevel, prompt: 'Which?', options: type === 'boolean' ? ['True', 'False'] : ['A', 'B', 'C', 'D'], correct: 1 };
        let right = 0;
        for (let trial = 0; trial < trials; trial++) if (chooseAnswer(level, question, random) === question.correct) right++;
        const expected = COMPUTER_ACCURACY[level][questionLevel - 1];
        assert.ok(Math.abs(right / trials - expected) < 0.03, `${level} L${questionLevel} ${type}: ${right / trials} vs ${expected}`);
      }
    }
  }
});

test('ordering questions: right at the table\'s rate, otherwise one adjacent swap (two for Easy); estimates sit around the answer', () => {
  const random = seeded(7);
  const question = { type: 'order', difficulty: 2, prompt: 'Order these', options: ['a', 'b', 'c', 'd'], correct: [2, 0, 3, 1] };
  for (const level of COMPUTER_LEVELS) {
    let right = 0;
    for (let trial = 0; trial < 3000; trial++) {
      const answer = chooseAnswer(level, question, random);
      assert.deepEqual([...answer].sort(), [0, 1, 2, 3], 'always a full, valid ordering');
      if (answer.every((item, index) => item === question.correct[index])) right++;
    }
    assert.ok(Math.abs(right / 3000 - COMPUTER_ACCURACY[level][1]) < 0.035, level + ' ordering accuracy');
  }
  const estimate = { type: 'estimate', difficulty: 3, prompt: 'How many?', correct: 1000, min: 0, max: 5000 };
  const spread = level => {
    const guesses = Array.from({ length: 2000 }, () => estimateGuess(level, estimate, random));
    assert.ok(guesses.every(Number.isSafeInteger));
    return guesses.reduce((sum, guess) => sum + Math.abs(Math.log(Math.max(1, guess) / 1000)), 0) / guesses.length;
  };
  assert.ok(spread('hard') < spread('medium') && spread('medium') < spread('easy'), 'Hard guesses closer than Medium, Medium than Easy');
});

test('wrong answers lean towards the closest numeric distractor', () => {
  const random = seeded(11);
  const question = { type: 'choice', difficulty: 6, prompt: 'Year?', options: ['1900', '1969', '1972', '2010'], correct: 1 };
  const counts = [0, 0, 0, 0];
  for (let trial = 0; trial < 6000; trial++) counts[chooseAnswer('easy', question, random)]++;
  assert.ok(counts[2] > counts[0] && counts[2] > counts[3], 'the nearest wrong year is picked most');
});

test('think time: never under 1.8 s, never past the deadline, capped at 12 s with no clock, slower for Easy', () => {
  const random = seeded(3);
  const long = { prompt: Array.from({ length: 60 }, () => 'word').join(' '), options: ['a', 'b'] };
  const short = { prompt: 'Yes?', options: ['a', 'b'] };
  const median = level => {
    const values = Array.from({ length: 801 }, () => answerDelay(level, short, random)).sort((a, b) => a - b);
    return values[400];
  };
  for (const level of COMPUTER_LEVELS) {
    for (let trial = 0; trial < 500; trial++) {
      const none = answerDelay(level, long, random);
      assert.ok(none >= MIN_THINK_MS && none <= NO_TIMER_CAP_MS);
      const timed = answerDelay(level, long, random, { window: 10_000 });
      assert.ok(timed >= MIN_THINK_MS && timed <= 10_000 - 400);
      assert.ok(answerDelay(level, short, random) >= MIN_THINK_MS);
    }
  }
  assert.ok(median('easy') > median('medium') && median('medium') > median('hard'));
  assert.equal(timeScale(undefined), 1, 'production runs at full speed');
  assert.equal(timeScale('5'), 1, 'the test speed-up can only shorten');
});

test('bot keys use the reserved prefix; bots are always present and counted in the response target', () => {
  assert.equal(isComputerKey('computer:abc'), true);
  assert.equal(isComputerKey('a'.repeat(36)), false);
  const room = { players: new Map([['computer:x', { id: 'x' }], ['human', { id: 'h' }]]), lastSeen: new Map(), liveConnections: new Map(), questionPresence: new Set(), answers: new Map() };
  assert.equal(isConnected(room, 'computer:x', 0), true);
  assert.equal(isConnected(room, 'human'), false);
  assert.equal(presentDuringQuestion(room, 'computer:x'), true, 'never a free miss for a bot');
  assert.equal(responseTarget(room), 1, 'the auto-reveal waits for the bot');
  assert.equal(computerName(['Bolt', 'widget']), 'Sprocket');
});

test('Bank: decisions come from the bot\'s own projection only (a frozen public view is all it needs)', () => {
  const random = seeded(5);
  const view = card => deepFreeze({ phase: 'playing', currentPlayerId: 'b', target: 20, bank: 0, run: 2, combined: 2, finalBankDecision: false,
    currentCard: { rank: card, suit: 'clubs' }, availableActions: ['higher', 'lower', 'bank'], players: [{ id: 'b', bank: 0 }, { id: 'h', bank: 4 }] });
  for (const level of COMPUTER_LEVELS) {
    assert.deepEqual(bankMove('hard', view(2), random), { type: 'predict', direction: 'higher' }, 'a low card: higher');
    const move = bankMove(level, view(12), random);
    assert.ok(move.type === 'bank' || move.direction === 'lower' || level === 'easy', 'a high card: lower or bank');
  }
  // The final banking chance is taken unless a rival is one turn from winning.
  const finalChance = rivalBank => deepFreeze({ phase: 'playing', currentPlayerId: 'b', target: 20, bank: 13, run: 2, combined: 15, finalBankDecision: true,
    currentCard: { rank: 7, suit: 'hearts' }, availableActions: ['higher', 'lower', 'bank'], players: [{ id: 'b', bank: 13 }, { id: 'h', bank: rivalBank }] });
  assert.equal(bankMove('medium', finalChance(5), random).type, 'bank');
  assert.equal(bankMove('medium', finalChance(18), random).type, 'predict');
  // An opening Joker is always changed.
  assert.deepEqual(bankMove('easy', deepFreeze({ phase: 'opening', currentCard: { rank: 0, suit: 'joker' }, availableActions: ['replace', 'keep'], players: [] }), random), { type: 'replace' });
});

function bankRoom(deckOrder) {
  const players = new Map([['human-key', { id: 'h', name: 'Ada' }], ['computer:b', { id: 'b', name: 'Bolt', computer: { level: 'hard' } }]]);
  const room = { mode: 'bank', playStyle: 'individual', game: 1, host: 'tv', players, waiting: new Map(), lastSeen: new Map(), liveConnections: new Map(),
    bankTarget: 20, bankJokerCount: 1, computerSeed: 99 };
  const deckFactory = ({ jokerCount }) => {
    const deck = createDeck({ jokerCount });
    const first = deck.splice(deck.findIndex(card => card.id === 'clubs-3'), 1)[0];
    return [first, ...(deckOrder === 'up' ? deck : deck.reverse())];
  };
  // The second seat goes first with this seat order.
  startBank(room, () => {}, { deckFactory, gameId: 'bank-test', seatRandomInt: () => 0 });
  return room;
}

test('Bank: the bot\'s move is the same whatever the hidden deck holds, and its phone view never holds the deck', () => {
  const up = bankRoom('up'), down = bankRoom('down');
  assert.equal(up.bank.currentPlayerId, 'b');
  const view = publicBank(up, 'computer:b');
  assert.equal('deck' in view || 'cursor' in view, false);
  assert.deepEqual(view, publicBank(down, 'computer:b'), 'the two rooms look the same from the bot\'s seat');
  const hooks = { publish: () => {} };
  computerTurn(up, 'computer:b', hooks);
  computerTurn(down, 'computer:b', hooks);
  const signature = room => room.bank.receipts.at(-1).signature;
  assert.equal(signature(up), signature(down), 'the same command, though the next card differs');
  assert.notDeepEqual(up.bank.currentCard, down.bank.currentCard, 'the hidden decks really were different');
});

function circuitRoom(variant) {
  let seed = 41;
  const randomInt = max => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % max; };
  const state = circuit.createGame({ gameId: 'circuit-test', players: [{ id: 'h', name: 'Ada' }, { id: 'b', name: 'Bolt' }, { id: 'c', name: 'Cog' }] }, { randomInt });
  state.activeIndex = 1;
  state.currentPlayerId = 'b';
  if (variant === 'swapped') {
    // Other hands and the draw pile change, card counts stay: nothing the bot's seat can see is different.
    const human = state.players[0];
    const taken = human.hand.splice(0);
    human.hand.push(...state.deck.splice(0, taken.length));
    state.deck.push(...taken);
    state.deck.reverse();
  }
  const players = new Map([['human-key', { id: 'h', name: 'Ada' }], ['computer:b', { id: 'b', name: 'Bolt', computer: { level: 'hard' } }], ['computer:c', { id: 'c', name: 'Cog', computer: { level: 'easy' } }]]);
  return { mode: 'colourcircuit', phase: 'card-table', playStyle: 'individual', game: 1, host: 'tv', players, waiting: new Map(), lastSeen: new Map(), liveConnections: new Map(), cardTable: state, computerSeed: 5 };
}

test('Colour Circuit: the bot plays legal cards from its own hand view, unaffected by other hands or the deck', () => {
  const plain = circuitRoom('plain'), swapped = circuitRoom('swapped');
  const view = publicCardTable(plain, 'computer:b');
  assert.equal(view.players.every(player => !('hand' in player)), true, 'other hands are counts only');
  assert.deepEqual(view, publicCardTable(swapped, 'computer:b'));
  const random = seeded(9);
  for (const level of COMPUTER_LEVELS) {
    const move = circuitMove(level, deepFreeze(structuredClone(view)), random);
    if (move.type === 'play') assert.ok(view.legalCardIds.includes(move.cardId), level + ' plays a legal card');
    else assert.equal(move.type, view.canDraw ? 'draw' : 'keep');
  }
  const hooks = { publish: () => {} };
  computerTurn(plain, 'computer:b', hooks);
  computerTurn(swapped, 'computer:b', hooks);
  assert.equal(plain.cardTable.receipts.at(-1).signature, swapped.cardTable.receipts.at(-1).signature);
  // Hard hits a rival low on cards with an action card when it can.
  const low = deepFreeze({ hand: [{ id: 'n', kind: 'number', value: 9, colour: 'teal', legal: true }, { id: 's', kind: 'skip', colour: 'teal', legal: true }],
    players: [{ id: 'b', handCount: 2 }, { id: 'h', handCount: 1 }], currentPlayerId: 'b', direction: 1, canDraw: true, canKeep: false });
  assert.equal(circuitMove('hard', low, random).cardId, 's');
});

test('symbol race: the bot finds the target on its own grid and occasionally misses', () => {
  const random = seeded(4);
  const symbols = { target: 'let:K', tiles: ['let:A', 'let:K', 'let:B', 'let:C'] };
  let right = 0;
  for (let trial = 0; trial < 2000; trial++) if (symbolTap('easy', symbols, random) === 1) right++;
  assert.ok(right / 2000 > 0.8 && right / 2000 < 0.9);
});

test('Game Night: bots are never in the ledger; one person with bots is practice; people are placed among people', () => {
  const people = [{ id: 'ada', name: 'Ada' }, { id: 'bea', name: 'Bea' }];
  const bots = [{ id: 'bolt', name: 'Bolt', computer: { level: 'hard' } }, { id: 'cog', name: 'Cog', computer: { level: 'easy' } }];
  const roomWith = list => ({ code: '123456', game: 1, mode: 'classic', phase: 'finished', players: new Map(list.map(player => [player.id, player])), waiting: new Map(), night: undefined });
  const solo = roomWith([people[0], ...bots]);
  recordNightResult(solo, { ranks: new Map([['bolt', 1], ['ada', 2], ['cog', 3]]) });
  assert.deepEqual(solo.night.results[0].outcome, { kind: 'unscored', practice: true });
  assert.deepEqual(solo.night.results[0].participants.map(player => player.id), ['ada']);
  assert.deepEqual(solo.night.standings, []);
  assert.ok(!solo.night.participants.some(player => player.id === 'bolt'));
  const pair = roomWith([...people, ...bots]);
  recordNightResult(pair, { ranks: new Map([['bolt', 1], ['bea', 2], ['cog', 3], ['ada', 4]]) });
  const placing = Object.fromEntries(pair.night.results[0].participants.map(player => [player.id, player.placing]));
  assert.deepEqual(placing, { ada: 2, bea: 1 }, 'Bea beat Ada; the bots ahead of them do not count');
  assert.deepEqual(pair.night.standings.map(entry => [entry.id, entry.stars]), [['bea', 3], ['ada', 2]]);
});
