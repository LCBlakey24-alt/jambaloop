import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act, createDeck, createGame, describeCard, publicView, shuffleDeck} from './engine.js';
import {createScenario, fixedDeckFactory, scenarios} from './scenarios.js';

const p1 = {role:'player', playerId:'p1'};
const p2 = {role:'player', playerId:'p2'};
const host = {role:'host'};
const players = [{id:'p1', name:'Alex'}, {id:'p2', name:'Sam'}];
let sequence = 0;
const command = (state, type, extra = {}) => ({
  gameId:state.gameId, turnId:state.turnId, revision:state.revision,
  actionId:'test-' + (++sequence), type, ...extra,
});
function game(prefix = ['clubs-2', 'diamonds-4', 'hearts-6'], options = {}) {
  const jokerCount = options.jokerCount ?? 2;
  const deckFactory = fixedDeckFactory(prefix, jokerCount);
  return {state:createGame({gameId:'match-1', players, target:20, jokerCount, ...options}, {deckFactory}), deckFactory};
}
function step(state, type, extra = {}, actor = p1, options) {
  const result = act(state, actor, command(state, type, extra), options);
  assert.equal(result.ok, true, result.error?.message);
  return result.state;
}
const predict = (state, direction = 'higher', actor = p1) => step(state, 'predict', {direction}, actor);
const clone = value => structuredClone(value);

test('the deck contains 52 distinct ordinary cards, Ace low, and an explicit provisional Joker count', () => {
  assert.throws(() => createDeck(), /explicitly/);
  for (const count of [0, 3, '2', 1.5]) assert.throws(() => createDeck({jokerCount:count}));
  for (const jokerCount of [1, 2]) {
    const deck = createDeck({jokerCount});
    assert.equal(deck.length, 52 + jokerCount);
    assert.equal(new Set(deck.map(card => card.id)).size, deck.length);
    assert.equal(deck.filter(card => card.suit === 'joker').length, jokerCount);
    for (const suit of ['clubs', 'diamonds', 'hearts', 'spades']) {
      assert.deepEqual(deck.filter(card => card.suit === suit).map(card => card.rank), Array.from({length:13}, (_, i) => i + 1));
    }
    assert.equal(describeCard(deck.find(card => card.id === 'clubs-1')), 'Ace of clubs');
    assert.equal(describeCard(deck.find(card => card.id === 'spades-13')), 'King of spades');
    assert.equal(describeCard(deck.at(-1)), 'Joker');
  }
});

test('shuffle uses a caller-supplied bounded random source and preserves each card exactly once', () => {
  const deck = createDeck({jokerCount:2});
  const snapshot = clone(deck);
  const limits = [];
  const shuffled = shuffleDeck(deck, max => { limits.push(max); return 0; });
  assert.deepEqual(deck, snapshot);
  assert.notDeepEqual(shuffled, deck);
  assert.deepEqual(shuffled.map(card => card.id).sort(), deck.map(card => card.id).sort());
  assert.deepEqual(limits, Array.from({length:53}, (_, i) => 54 - i));
  assert.throws(() => shuffleDeck(deck));
  for (const draw of [-1, 54, 0.5, NaN]) assert.throws(() => shuffleDeck(deck, () => draw));
});

test('setup rejects unsupported targets, malformed players, missing settings and incomplete or duplicated decks', () => {
  const deckFactory = () => createDeck({jokerCount:2});
  const options = {gameId:'match-1', players, target:20, jokerCount:2};
  for (const target of [15, 25, 50, '20']) assert.throws(() => createGame({...options, target}, {deckFactory}));
  assert.throws(() => createGame({...options, jokerCount:undefined}, {deckFactory}));
  assert.throws(() => createGame({...options, gameId:'<script>'}, {deckFactory}));
  assert.throws(() => createGame({...options, players:[players[0]]}, {deckFactory}));
  assert.throws(() => createGame({...options, players:[players[0], players[0]]}, {deckFactory}));
  assert.throws(() => createGame({...options, players:[players[0], {id:'p2', name:''}]}, {deckFactory}));
  assert.throws(() => createGame(options));
  assert.throws(() => createGame(options, {deckFactory:() => deckFactory().slice(1)}));
  assert.throws(() => createGame(options, {deckFactory:() => { const deck = deckFactory(); deck[1] = deck[0]; return deck; }}));
  assert.throws(() => createGame(options, {deckFactory:() => { const deck = deckFactory(); deck[0].rank = 13; return deck; }}));
});

test('the opening card earns zero; the first correct prediction earns one and enables banking', () => {
  const {state} = game();
  assert.equal(state.phase, 'opening');
  assert.equal(state.turnId, 'match-1:1');
  assert.equal(state.revision, 0);
  assert.equal(publicView(state, 'p1').combined, 0);
  assert.equal(publicView(state, 'p1').availableActions.includes('bank'), false);
  assert.equal(act(state, p1, command(state, 'bank')).error.code, 'BANK_UNAVAILABLE');
  const next = predict(state);
  assert.equal(next.run, 1);
  assert.equal(next.players[0].bank, 0);
  assert.equal(next.phase, 'playing');
  assert.equal(publicView(next, 'p1').availableActions.includes('bank'), true);
  assert.equal(next.currentCard.id, 'diamonds-4');
  assert.equal(state.currentCard.id, 'clubs-2', 'successful actions leave their input snapshot unchanged');
});

test('keeping a normal starter does not add a point or consume the next card', () => {
  const {state} = game();
  const next = step(state, 'keep');
  assert.equal(next.run, 0);
  assert.equal(next.cursor, 1);
  assert.deepEqual(next.currentCard, state.currentCard);
  assert.equal(predict(next).currentCard.id, 'diamonds-4');
});

test('one opening replacement earns nothing, is final and cannot be used after a guess', () => {
  let {state} = game();
  state = step(state, 'replace');
  assert.equal(state.currentCard.id, 'diamonds-4');
  assert.equal(state.run, 0);
  assert.equal(state.phase, 'playing');
  assert.equal(act(state, p1, command(state, 'replace')).error.code, 'REPLACEMENT_USED');
  assert.equal(predict(state).run, 1);
  const guessed = predict(game().state);
  assert.equal(act(guessed, p1, command(guessed, 'replace')).error.code, 'REPLACEMENT_USED');
});

test('Ace is lower than King and face ranks compare numerically', () => {
  let {state} = game(['spades-1', 'clubs-13', 'diamonds-12', 'hearts-11', 'clubs-1']);
  for (const direction of ['higher', 'lower', 'lower', 'lower']) state = predict(state, direction);
  assert.equal(state.run, 4);
  assert.equal(state.phase, 'playing');
});

test('a wrong ordinary prediction loses the run but preserves every previously banked point', () => {
  let {state} = createScenario('wrong-guess', {jokerCount:2});
  state = predict(state, 'higher');
  assert.equal(state.phase, 'turn-result');
  assert.equal(state.run, 0);
  assert.equal(state.players[0].bank, 9);
  assert.deepEqual({...state.latestEvent, card:undefined}, {type:'wrong', playerId:'p1', card:undefined, runLost:2, bankLost:0, bank:9,
    direction:'higher', previousCard:{id:'hearts-6', rank:6, suit:'hearts', label:'6 of hearts'}});
});

test('an equal rank ends the run without a point for either Higher or Lower', () => {
  for (const direction of ['higher', 'lower']) {
    const {state} = createScenario('pair', {jokerCount:2});
    const next = predict(state, direction);
    assert.equal(next.phase, 'turn-result');
    assert.equal(next.run, 0);
    assert.equal(next.players[0].bank, 9);
    assert.equal(next.latestEvent.type, 'pair');
    assert.equal(next.latestEvent.runLost, 2);
  }
});

test('a Joker during prediction wipes both saved bank and current run, including at nineteen', () => {
  for (const direction of ['higher', 'lower']) {
    const {state} = createScenario('joker-at-19', {jokerCount:2});
    assert.equal(publicView(state).combined, 19);
    const next = predict(state, direction);
    assert.equal(next.phase, 'turn-result');
    assert.equal(next.run, 0);
    assert.equal(next.players[0].bank, 0);
    assert.equal(next.latestEvent.bankLost, 15);
    assert.equal(next.latestEvent.runLost, 4);
    assert.equal(next.latestEvent.type, 'joker');
  }
});

test('an initial Joker defers its penalty until kept and can be replaced once before any bank is lost', () => {
  const {state} = createScenario('opening-joker', {jokerCount:2});
  assert.equal(state.players[0].bank, 8);
  assert.deepEqual(publicView(state, 'p1').availableActions, ['replace', 'keep']);
  assert.equal(act(state, p1, command(state, 'predict', {direction:'higher'})).error.code, 'OPENING_JOKER');
  const kept = step(state, 'keep');
  assert.equal(kept.players[0].bank, 0);
  assert.equal(kept.phase, 'turn-result');
  const replaced = step(state, 'replace');
  assert.equal(replaced.players[0].bank, 8);
  assert.equal(replaced.currentCard.id, 'clubs-7');
  assert.equal(replaced.run, 0);
  assert.equal(replaced.phase, 'playing');
});

test('a Joker on the one allowed replacement ends the turn and cannot itself be replaced', () => {
  for (const prefix of [['clubs-7', 'joker-1'], ['joker-1', 'joker-2']]) {
    const {state} = game(prefix);
    state.players[0].bank = 11;
    const next = step(state, 'replace');
    assert.equal(next.players[0].bank, 0);
    assert.equal(next.run, 0);
    assert.equal(next.phase, 'turn-result');
    assert.equal(next.latestEvent.bankLost, 11);
    assert.equal(act(next, p1, command(next, 'replace')).error.code, 'WRONG_PHASE');
  }
});

test('BANK moves the whole earned run, never a client-provided amount', () => {
  let {state} = game();
  state.players[0].bank = 7;
  state = predict(predict(state));
  const next = step(state, 'bank', {amount:999});
  assert.equal(next.players[0].bank, 9);
  assert.equal(next.run, 0);
  assert.equal(next.phase, 'turn-result');
  assert.equal(next.latestEvent.banked, 2);
  assert.equal(act(next, p1, command(next, 'bank')).error.code, 'WRONG_PHASE');
});

for (const target of [20, 30, 40]) {
  test('target ' + target + ': the last Bank is exactly target minus five; later totals cannot bank', () => {
    let {state} = game(undefined, {target});
    state.players[0].bank = target - 6;
    state = predict(state);
    assert.equal(publicView(state, 'p1').combined, target - 5);
    assert.equal(publicView(state, 'p1').finalBankDecision, true);
    assert.equal(publicView(state, 'p1').availableActions.includes('bank'), true);
    const banked = step(state, 'bank');
    assert.equal(banked.players[0].bank, target - 5);
    const pushed = predict(state);
    assert.equal(publicView(pushed, 'p1').combined, target - 4);
    assert.equal(publicView(pushed, 'p1').finalStretch, true);
    assert.equal(publicView(pushed, 'p1').availableActions.includes('bank'), false);
    const refused = act(pushed, p1, command(pushed, 'bank'));
    assert.equal(refused.error.code, 'BANK_UNAVAILABLE');
    assert.equal(refused.state, pushed);
  });

  test('target ' + target + ': combined total wins immediately, without an impossible final Bank action', () => {
    let {state} = game(['clubs-1', 'diamonds-2', 'hearts-3', 'spades-4', 'clubs-5', 'diamonds-6'], {target});
    state.players[0].bank = target - 5;
    for (let i = 0; i < 5; i++) state = predict(state);
    assert.equal(state.phase, 'finished');
    assert.equal(state.winnerId, 'p1');
    assert.equal(publicView(state, 'p1').combined, target);
    assert.equal(state.run, 5, 'winning score preserves its actual bank/run accounting');
    assert.equal(state.players[0].bank, target - 5);
    assert.deepEqual(publicView(state, 'p1').availableActions, []);
    assert.equal(state.latestEvent.type, 'won');
    assert.equal(act(state, host, command(state, 'advance')).error.code, 'GAME_FINISHED');
  });
}

test('one uninterrupted forty-point run completes from a real full deck without exhaustion or partial banking', () => {
  const deckFactory = () => createDeck({jokerCount:2});
  let state = createGame({gameId:'long-run', players, target:40, jokerCount:2}, {deckFactory});
  for (let i = 0; i < 40; i++) {
    const direction = state.deck[state.cursor].rank > state.currentCard.rank ? 'higher' : 'lower';
    state = predict(state, direction);
  }
  assert.equal(state.winnerId, 'p1');
  assert.equal(state.players[0].bank, 0);
  assert.equal(state.run, 40);
  assert.equal(state.cursor, 41);
});

test('only the active authenticated player can play; the TV cannot make their decisions', () => {
  const {state} = game();
  const snapshot = clone(state);
  for (const actor of [p2, host, {role:'spectator'}, {role:'player', playerId:'not-in-room'}, null]) {
    const result = act(state, actor, command(state, 'predict', {direction:'higher'}));
    assert.equal(result.ok, false);
    assert.equal(result.state, state);
  }
  assert.deepEqual(state, snapshot);
  assert.deepEqual(publicView(state).availableActions, []);
  assert.deepEqual(publicView(state, 'p2').availableActions, []);
  assert.deepEqual(publicView(state, 'missing').availableActions, []);
});

test('game, turn and revision tokens reject stale or competing taps before a card is consumed', () => {
  const {state} = game();
  for (const changed of [{gameId:'old-match'}, {turnId:'old-turn'}, {revision:-1}]) {
    assert.equal(act(state, p1, command(state, 'predict', {direction:'higher', ...changed})).error.code, 'STALE_ACTION');
  }
  const first = command(state, 'predict', {direction:'higher'});
  const competing = command(state, 'predict', {direction:'higher'});
  const next = act(state, p1, first).state;
  assert.equal(act(next, p1, competing).error.code, 'STALE_ACTION');
  assert.equal(next.cursor, 2);
  assert.equal(next.run, 1);
});

test('retries acknowledge the same action without drawing, scoring or replaying a next turn twice', () => {
  let {state, deckFactory} = game();
  const request = command(state, 'predict', {direction:'higher'});
  state = act(state, p1, request).state;
  const duplicate = act(state, p1, request);
  assert.equal(duplicate.ok, true);
  assert.equal(duplicate.duplicate, true);
  assert.equal(duplicate.state, state);
  assert.equal(state.run, 1);
  assert.equal(act(state, p1, {...request, direction:'lower'}).error.code, 'ACTION_ID_REUSED');
  state = step(state, 'bank');
  let calls = 0;
  const factory = args => { calls++; return deckFactory(args); };
  const advance = command(state, 'advance');
  state = act(state, host, advance, {deckFactory:factory}).state;
  assert.equal(calls, 1);
  assert.equal(act(state, host, advance, {deckFactory:factory}).duplicate, true);
  assert.equal(calls, 1);
  assert.equal(act(state, p1, request).duplicate, true, 'late retries return current state with the old acknowledgement');
  assert.equal(state.currentPlayerId, 'p2');
});

test('receipt identities cannot collide across players whose public IDs contain colons', () => {
  let {state, deckFactory} = game(undefined, {players:[{id:'a', name:'A'}, {id:'a:b', name:'B'}]});
  const firstActor = {role:'player', playerId:'a'};
  state = step(state, 'predict', {direction:'higher', actionId:'b:c'}, firstActor);
  state = step(state, 'bank', {}, firstActor);
  state = step(state, 'advance', {}, host, {deckFactory});
  const result = act(state, {role:'player', playerId:'a:b'}, command(state, 'predict', {direction:'higher', actionId:'c'}));
  assert.equal(result.ok, true);
  assert.equal(result.duplicate, false);
  assert.equal(result.state.run, 1);
});

test('only the host advances a finished turn, returning all cards and preserving the saved banks', () => {
  let {state, deckFactory} = game();
  assert.equal(act(state, host, command(state, 'advance'), {deckFactory}).error.code, 'WRONG_PHASE');
  state = step(predict(state), 'bank');
  assert.equal(act(state, p1, command(state, 'advance'), {deckFactory}).error.code, 'FORBIDDEN');
  state = step(state, 'advance', {}, host, {deckFactory});
  assert.equal(state.currentPlayerId, 'p2');
  assert.equal(state.turnNumber, 2);
  assert.equal(state.cursor, 1);
  assert.equal(state.deck.length, 54);
  assert.equal(state.run, 0);
  assert.equal(state.players[0].bank, 1);
  state = step(predict(state, 'higher', p2), 'bank', {}, p2);
  state = step(state, 'advance', {}, host, {deckFactory});
  assert.equal(state.currentPlayerId, 'p1');
  assert.equal(state.turnNumber, 3);
  assert.deepEqual(state.players.map(player => player.bank), [1, 1]);
});

test('an unavailable new deck does not lose the finished turn or advance the player', () => {
  let {state} = game();
  state = step(predict(state), 'bank');
  const snapshot = clone(state);
  for (const options of [{}, {deckFactory:() => []}, {deckFactory:() => { throw new Error('private server failure'); }}]) {
    const result = act(state, host, command(state, 'advance'), options);
    assert.equal(result.error.code, 'DECK_UNAVAILABLE');
    assert.equal(result.state, state);
    assert.equal(JSON.stringify(result.error).includes('private server failure'), false);
  }
  assert.deepEqual(state, snapshot);
});

test('invalid commands do not alter a turn or consume its opening replacement', () => {
  const {state} = game();
  for (const request of [null, command(state, 'unknown'), command(state, 'predict', {direction:'sideways'}), command(state, 'keep', {actionId:''})]) {
    const result = act(state, p1, request);
    assert.equal(result.ok, false);
    assert.equal(result.state, state);
  }
  assert.equal(step(state, 'replace').currentCard.id, 'diamonds-4');
});

test('state survives JSON round-trips, including the remaining draw and duplicate-action protection', () => {
  let {state} = game();
  const request = command(state, 'predict', {direction:'higher'});
  state = act(state, p1, request).state;
  const restored = JSON.parse(JSON.stringify(state));
  assert.deepEqual(publicView(restored, 'p1'), publicView(state, 'p1'));
  assert.equal(act(restored, p1, request).duplicate, true);
  const following = command(state, 'predict', {direction:'higher'});
  assert.deepEqual(act(restored, p1, following).state, act(state, p1, following).state);
});

test('every projection hides the future deck, cursor and request receipts, and is detached from private state', () => {
  const {state} = game(['clubs-2', 'hearts-13', 'spades-8']);
  for (const viewer of [null, 'p1', 'p2', 'unknown']) {
    const view = publicView(state, viewer);
    const serial = JSON.stringify(view);
    for (const hidden of ['deck', 'cursor', 'receipts', 'hearts-13', 'spades-8']) assert.equal(serial.includes(hidden), false, hidden);
    view.players[0].bank = 999;
    view.currentCard.rank = 13;
    view.latestEvent.card.rank = 12;
    assert.equal(state.players[0].bank, 0);
    assert.equal(state.currentCard.rank, 2);
    assert.equal(state.latestEvent.card.rank, 2);
  }
});

test('all labelled review scenarios use a legal full deck and preserve their advertised public state', () => {
  assert.equal(new Set(scenarios.map(item => item.id)).size, scenarios.length);
  assert.throws(() => createScenario('unknown', {jokerCount:2}));
  for (const jokerCount of [1, 2]) for (const {id} of scenarios) {
    const {state, deckFactory} = createScenario(id, {jokerCount});
    assert.equal(state.deck.length, 52 + jokerCount);
    assert.equal(new Set(deckFactory().map(card => card.id)).size, 52 + jokerCount);
    assert.equal(publicView(state).winnerId, null);
  }
  assert.equal(publicView(createScenario('last-bank', {jokerCount:2}).state).combined, 15);
  assert.equal(publicView(createScenario('forced-finish', {jokerCount:2}).state).combined, 16);
  assert.equal(publicView(createScenario('joker-at-19', {jokerCount:2}).state).combined, 19);
  assert.equal(predict(createScenario('winning-card', {jokerCount:2}).state).winnerId, 'p1');
});
