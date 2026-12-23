import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceQuizRace, createQuizRace, publicRaceState, raceStyles, submitRaceAnswer, symbolEffect, symbolKinds, symbolRace, symbolRound, useRacePower } from '../quiz-race.js';
import { raceSymbols, symbolGridSize, symbolMarkup, tileMarkup, tileName } from '../public/race-symbols.js';
import { quizRaceView } from '../public/quiz-race-view.js';

const players = ['a', 'b', 'c'].map((key, i) => [key, { id: key.toUpperCase(), name: ['Ada', 'Bo', 'Cy'][i] }]);
const start = (difficulty = 'easy') => {
  const race = createQuizRace(players, [], { length: 'short', style: 'symbols', difficulty }, 0);
  advanceQuizRace(race, 3200);
  return race;
};
const tap = (race, key, right = true, at = race.time) => {
  const racer = race.racers.get(key);
  const { correct, options } = racer.question.item;
  return submitRaceAnswer(race, key, { questionId: racer.question.id, option: right ? correct : (correct + 1) % options.length }, at);
};

test('twenty symbols, each with its own shape and its own colour', () => {
  assert.equal(raceSymbols.length, 20);
  for (const field of ['id', 'name', 'colour', 'path']) assert.equal(new Set(raceSymbols.map(symbol => symbol[field])).size, 20, field + ' is unique');
  assert.match(symbolMarkup('star', true), /aria-label="star"/);
  assert.deepEqual(['easy', 'medium', 'hard', 'expert'].map(level => symbolGridSize(level)), [6, 9, 12, 16]);
  assert.deepEqual([0, .3, .6, .9].map(progress => symbolGridSize('mixed', progress)), [6, 9, 12, 16], 'mixed grows as the race goes on');
});

test('a grid has one right square among different tiles, the target changes every time, and grids come in four kinds', () => {
  assert.deepEqual(symbolKinds, ['shapes', 'numbers', 'letters', 'mixed']);
  let previous;
  const kinds = new Set();
  for (let i = 0; i < 400; i++) {
    const round = symbolRound([9, 12, 16][i % 3], previous);
    kinds.add(round.kind);
    assert.equal(new Set(round.tiles).size, round.tiles.length, 'no tile appears twice');
    assert.equal(round.tiles[round.correct], round.target);
    assert.notEqual(round.target, previous, 'never the same target twice running');
    assert.equal(round.prompt, 'Tap the ' + round.options[round.correct]);
    for (const tile of round.tiles) assert.match(tile, /^(shape:[a-z]+|num:([1-9]|[1-9][0-9])|let:[A-HJ-NP-Z])$/);
    if (round.kind === 'shapes') assert.ok(round.tiles.every(tile => tile.startsWith('shape:')));
    if (round.kind === 'numbers') assert.ok(round.tiles.every(tile => tile.startsWith('num:')));
    if (round.kind === 'letters') assert.ok(round.tiles.every(tile => tile.startsWith('let:')));
    if (round.kind === 'mixed') assert.equal(new Set(round.tiles.map(tile => tile.split(':')[0])).size, 3, 'a mixed grid has all three');
    previous = round.target;
  }
  assert.equal(kinds.size, 4, 'every kind turns up at random');
  // Letters that look like numbers (I and O) are left out, so a mixed grid is never ambiguous.
  for (let i = 0; i < 100; i++) assert.ok(!symbolRound(12, undefined, 'letters').tiles.some(tile => /let:[IO]$/.test(tile)));
  assert.equal(tileName('shape:star'), 'star');
  assert.equal(tileName('num:42'), 'number 42');
  assert.equal(tileName('let:K'), 'letter K');
  assert.match(tileMarkup('num:42'), />42</);
  assert.match(tileMarkup('let:K'), />K</);
  assert.equal(tileMarkup('let:<b>'), tileMarkup('let:b').replace('>b<', '><'), 'only digits and capitals are ever drawn');
});

test('the symbol race needs no questions, deals a grid to every phone, and never sends which square is right', () => {
  assert.deepEqual(raceStyles, ['quiz', 'symbols']);
  assert.throws(() => createQuizRace(players, [], { style: 'quiz' }, 0), /question pool/);
  assert.throws(() => createQuizRace(players, [], { style: 'other' }, 0), /Invalid race setup/);
  const race = start('medium');
  const own = publicRaceState(race, 'a', false).own;
  assert.equal(own.question.symbols.tiles.length, 9);
  assert.ok(own.question.symbols.tiles.includes(own.question.symbols.target));
  assert.equal(own.question.correct, undefined);
  assert.equal(own.question.deadline - race.time <= symbolRace.window, true);
  const tv = publicRaceState(race, undefined, true);
  assert.equal(tv.style, 'symbols');
  assert.equal(tv.own, undefined);
  assert.equal(JSON.stringify(tv).includes('tiles'), false, 'the TV never gets anybody\'s grid');
  assert.equal(race.issued.size, 0, 'symbol prompts are not remembered as seen questions');
});

test('the right symbol speeds you up (faster for a quick tap), the wrong one slows you, and a new grid follows at once', () => {
  assert.ok(symbolEffect('correct', .4).amount > symbolEffect('correct', 2).amount);
  assert.ok(symbolEffect('correct', 5).amount > 0);
  assert.ok(symbolEffect('wrong').amount < 0 && symbolEffect('timeout').amount < 0);
  const race = start();
  const [ada, bo] = ['a', 'b'].map(key => race.racers.get(key));
  assert.equal(tap(race, 'a', true).outcome, 'correct');
  assert.equal(tap(race, 'b', false).outcome, 'wrong');
  assert.ok(ada.speed > 1.4 && bo.speed < .7);
  assert.equal(submitRaceAnswer(race, 'c', { questionId: race.racers.get('c').question.id, pass: true }).status, 400, 'there is no pass in the symbol race');
  const first = ada.questionIndex;
  advanceQuizRace(race, race.lastWall + symbolRace.wait + 120);
  assert.equal(ada.question.id, first + 1, 'the grid reshuffles straight away');
  // Leaving a grid alone times out, slows you, and deals another.
  const cy = race.racers.get('c');
  advanceQuizRace(race, race.lastWall + symbolRace.window + 200);
  assert.equal(cy.timeouts, 1);
  assert.ok(cy.speed < 1);
});

test('streaks are longer in the symbol race: a boost at ten in a row, on fire at fifteen; nudges and the armed boost still work', () => {
  const race = start();
  const ada = race.racers.get('a');
  const next = () => advanceQuizRace(race, race.lastWall + symbolRace.wait + 120);
  const boosts = ada.boosts;
  for (let i = 0; i < 9; i++) { tap(race, 'a'); next(); }
  assert.equal(ada.boosts, boosts, 'nine is not enough');
  assert.equal(publicRaceState(race, undefined, true).racers.find(r => r.id === 'A').fire, undefined);
  tap(race, 'a'); next();
  assert.equal(ada.boosts, boosts + 1);
  assert.equal(publicRaceState(race, 'a', false).own.turboStreak, 10);
  for (let i = 0; i < 5; i++) { tap(race, 'a'); next(); }
  assert.equal(publicRaceState(race, undefined, true).racers.find(r => r.id === 'A').fire, true);
  assert.equal(useRacePower(race, 'a', 'boost').armed, true);
  const result = tap(race, 'a');
  assert.ok(result.amount > symbolRace.correct.fast, 'the armed boost doubles the tap');
  assert.equal(ada.effect.duration, symbolRace.correct.duration * 2, 'and lasts twice as long');
  const [bo, cy] = ['b', 'c'].map(key => race.racers.get(key));
  bo.distance = cy.distance;
  assert.equal(useRacePower(race, 'b', 'ram').target, 'C');
});

test('the phone shows the target, a grid of symbol buttons and the racers next to you; the quiz has the same strip and its answers', () => {
  const race = start('hard');
  const base = { phase: 'race', mode: 'quizrace', playerCount: 3, player: { id: 'A' }, teams: [] };
  const kit = { host: false, canControl: false, icons: () => '', replayButtons: () => '', sending: false };
  const state = { ...base, race: publicRaceState(race, 'a', false) };
  const html = quizRaceView(state, kit);
  assert.match(html, /YOUR PLACE/);
  assert.match(html, /TAP THE/);
  assert.equal((html.match(/data-action="race-answer"/g) ?? []).length, 12);
  assert.match(html, /data-size="12"/);
  assert.doesNotMatch(html, /race-pass/);
  for (const id of state.race.own.question.symbols.tiles) assert.ok(html.includes(`aria-label="${tileName(id)}"`), 'every square is named for a screen reader');
  assert.match(html, /class="dash-near"[\s\S]*data-near="A" data-own/, 'the racers next to you sit alongside the grid');
  const tv = quizRaceView({ ...base, race: publicRaceState(race, undefined, true) }, { ...kit, host: true, canControl: true });
  assert.match(tv, /Tap the matching symbol!/);
  assert.equal((tv.match(/data-dash="/g) ?? []).length, 3, 'a lane each');
  const quiz = createQuizRace(players, [{ type: 'choice', prompt: 'Q?', options: ['a', 'b', 'c', 'd'], correct: 0, category: 'General' }], { length: 'short' }, 0);
  advanceQuizRace(quiz, 3200);
  const quizHtml = quizRaceView({ ...base, race: publicRaceState(quiz, 'a', false) }, kit);
  assert.match(quizHtml, /QUIZ RACE/);
  assert.match(quizHtml, /race-pass/);
  assert.match(quizHtml, /class="dash-near"/);
  assert.doesNotMatch(quizHtml, /race-symbol-grid/);
  assert.doesNotMatch(tv, /class="dash-near"/);
});

