import test from 'node:test';
import assert from 'node:assert/strict';
import {CIRCUIT_COLOURS, CIRCUIT_TURN_LIMIT, createDeck, createGame, act, publicView, shuffleDeck} from '../colour-circuit-game.js';

function seeded(seed) {
  let value = seed >>> 0;
  return max => {
    value += 0x6D2B79F5;
    let mixed = value;
    mixed = Math.imul(mixed ^ mixed >>> 15, mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61);
    return Math.floor(((mixed ^ mixed >>> 14) >>> 0) / 4294967296 * max);
  };
}
const players = count => Array.from({length:count}, (_, index) => ({id:`p${index + 1}`, name:`Player ${index + 1}`}));
const card = id => {
  const found = createDeck().find(card => card.id === id);
  assert.ok(found, id);
  return found;
};
const command = (state, extra = {}) => ({gameId:state.gameId, turnId:state.turnId,
  revision:state.revision, actionId:`action-${state.revision}`, ...extra});
const actor = state => ({role:'player', playerId:state.currentPlayerId});
function move(state, extra, options = {}) {
  const result = act(state, actor(state), command(state, extra), {randomInt:seeded(state.revision + 9), ...options});
  assert.equal(result.ok, true, JSON.stringify(result.error));
  return result.state;
}
function fixture({hands, top = 'coral-5-1', deck = ['violet-3-1'], active = 0, colour, direction = 1}) {
  const state = createGame({gameId:'fixture', players:players(hands.length)}, {randomInt:seeded(1)});
  state.players.forEach((player, index) => player.hand = hands[index].map(card));
  state.deck = deck.map(card);
  state.discard = [card(top)];
  state.activeIndex = active;
  state.currentPlayerId = state.players[active].id;
  state.direction = direction;
  state.activeColour = colour ?? card(top).colour;
  state.latestEvent = {type:'started'};
  state.log = [];
  return state;
}
function conserved(state) {
  const all = [...state.deck, ...state.discard, ...state.players.flatMap(player => player.hand)];
  assert.equal(all.length, 104);
  assert.equal(new Set(all.map(card => card.id)).size, 104);
  assert.deepEqual([...all.map(card => card.id)].sort(), createDeck().map(card => card.id).sort());
}

test('Colour Circuit defines an original, balanced-colour 104-card deck', () => {
  const deck = createDeck();
  assert.equal(deck.length, 104);
  assert.equal(new Set(deck.map(card => card.id)).size, 104);
  for (const {id} of CIRCUIT_COLOURS) {
    const group = deck.filter(card => card.colour === id);
    assert.equal(group.length, 24);
    assert.equal(group.filter(card => card.kind === 'number').length, 18);
    for (const kind of ['skip', 'reverse', 'draw2']) assert.equal(group.filter(card => card.kind === kind).length, 2);
  }
  assert.equal(deck.filter(card => card.kind === 'wild').length, 4);
  assert.equal(deck.filter(card => card.kind === 'draw4').length, 4);
  const changed = createDeck();
  changed[0].id = 'changed';
  assert.notEqual(createDeck()[0].id, 'changed');
});

test('2–8 players receive seven cards, a safe numbered opener and a random first seat', () => {
  const starts = new Set();
  for (let count = 2; count <= 8; count++) {
    for (let seed = 1; seed <= 15; seed++) {
      const state = createGame({gameId:`deal-${count}-${seed}`, players:players(count)}, {randomInt:seeded(seed)});
      assert.ok(state.players.every(player => player.hand.length === 7));
      assert.equal(state.discard[0].kind, 'number');
      assert.equal(state.deck.length, 104 - count * 7 - 1);
      conserved(state);
      if (count === 4) starts.add(state.activeIndex);
    }
  }
  assert.equal(starts.size, 4);
  assert.throws(() => createGame({gameId:'bad', players:players(1)}, {randomInt:seeded(1)}), /2–8/);
  assert.throws(() => createGame({gameId:'bad', players:players(9)}, {randomInt:seeded(1)}), /2–8/);
  assert.throws(() => createGame({gameId:'bad', players:[...players(2), players(1)[0]]}, {randomInt:seeded(1)}), /unique/);
  assert.throws(() => createGame({gameId:'bad', players:players(2)}), /randomInt/);
  assert.throws(() => shuffleDeck(createDeck(), () => -1), /outside/);
});

test('only the owner receives their hand, legal actions and drawn-card decision', () => {
  let state = fixture({hands:[['coral-1-1', 'teal-4-1'], ['amber-7-1']], deck:['coral-8-1']});
  const host = publicView(state);
  const other = publicView(state, 'p2');
  assert.equal('hand' in host, false);
  assert.equal('drawnCardId' in host, false);
  assert.deepEqual(host.legalCardIds, []);
  assert.equal(host.canDraw, false);
  assert.equal(host.players.some(player => 'hand' in player), false);
  assert.deepEqual(other.hand.map(card => card.id), ['amber-7-1']);
  assert.deepEqual(other.legalCardIds, []);
  assert.ok(other.hand.every(card => !card.legal));
  for (const key of ['deck', 'discard', 'receipts']) assert.equal(key in host, false);
  const owner = publicView(state, 'p1');
  assert.deepEqual(owner.legalCardIds, ['coral-1-1']);
  owner.hand[0].label = 'changed';
  owner.players[0].name = 'changed';
  assert.notEqual(publicView(state, 'p1').hand[0].label, 'changed');
  assert.notEqual(state.players[0].name, 'changed');
  state = move(state, {type:'draw'});
  assert.equal(publicView(state, 'p1').drawnCardId, 'coral-8-1');
  assert.equal(publicView(state, 'p1').canKeep, true);
  assert.equal('drawnCardId' in publicView(state), false);
  assert.equal('drawnCardId' in publicView(state, 'p2'), false);
  assert.ok(!JSON.stringify(publicView(state)).includes('coral-8-1'));
});

test('colour, number and action matches are server validated', () => {
  const state = fixture({hands:[['coral-9-1', 'amber-5-1', 'teal-1-1', 'wild-1'], ['violet-2-1']]});
  assert.deepEqual(publicView(state, 'p1').legalCardIds, ['coral-9-1', 'amber-5-1', 'wild-1']);
  const original = structuredClone(state);
  assert.equal(act(state, actor(state), command(state, {type:'play', cardId:'teal-1-1'})).error.code, 'ILLEGAL_CARD');
  assert.equal(act(state, actor(state), command(state, {type:'play', cardId:'violet-2-1'})).error.code, 'INVALID_CARD');
  assert.equal(act(state, actor(state), command(state, {type:'play', cardId:'wild-1', colour:'blue'})).error.code, 'INVALID_COLOUR');
  assert.deepEqual(state, original);
  const actionState = fixture({hands:[['violet-skip-1', 'amber-1-1'], ['violet-2-1']], top:'coral-skip-1'});
  assert.ok(publicView(actionState, 'p1').legalCardIds.includes('violet-skip-1'));
  assert.equal(move(state, {type:'play', cardId:'wild-1', colour:'teal'}).activeColour, 'teal');
});

test('draw one: only that playable card may be played, or it can be kept', () => {
  let state = fixture({hands:[['coral-9-1', 'amber-1-1'], ['violet-2-1']], deck:['coral-8-1']});
  state = move(state, {type:'draw'});
  assert.equal(state.currentPlayerId, 'p1');
  assert.equal(state.completedTurns, 0);
  assert.deepEqual(publicView(state, 'p1').legalCardIds, ['coral-8-1']);
  assert.equal(act(state, actor(state), command(state, {type:'play', cardId:'coral-9-1'})).error.code, 'ILLEGAL_CARD');
  assert.equal(act(state, actor(state), command(state, {type:'draw'})).error.code, 'ALREADY_DREW');
  const kept = move(state, {type:'keep'});
  assert.equal(kept.currentPlayerId, 'p2');
  assert.equal(kept.players[0].hand.length, 3);
  const played = move(state, {type:'play', cardId:'coral-8-1'});
  assert.equal(played.currentPlayerId, 'p2');
  assert.equal(played.players[0].hand.length, 2);
  assert.equal(played.discard.at(-1).id, 'coral-8-1');
  let unplayable = fixture({hands:[['amber-1-1'], ['violet-2-1']], deck:['teal-3-1']});
  unplayable = move(unplayable, {type:'draw'});
  assert.equal(unplayable.currentPlayerId, 'p2');
  assert.equal(unplayable.drawnCardId, null);
});

test('Jump and Turnaround both give the player another turn with two seats', () => {
  for (const kind of ['skip', 'reverse']) {
    let state = fixture({hands:[[`coral-${kind}-1`, 'amber-1-1'], ['violet-2-1']]});
    state = move(state, {type:'play', cardId:`coral-${kind}-1`});
    assert.equal(state.currentPlayerId, 'p1');
    assert.equal(state.turnNumber, 2);
    assert.equal(state.direction, kind === 'reverse' ? -1 : 1);
    assert.equal(state.latestEvent.lastCard, true);
  }
});

test('Turnaround and Jump choose correct neighbours with three seats and either direction', () => {
  let state = fixture({hands:[['coral-reverse-1', 'amber-1-1'], ['violet-2-1'], ['teal-2-1']]});
  state = move(state, {type:'play', cardId:'coral-reverse-1'});
  assert.equal(state.currentPlayerId, 'p3');
  assert.equal(state.direction, -1);
  state = fixture({hands:[['coral-skip-1', 'amber-1-1'], ['violet-2-1'], ['teal-2-1']], direction:-1});
  state = move(state, {type:'play', cardId:'coral-skip-1'});
  assert.equal(state.currentPlayerId, 'p2');
  assert.equal(state.latestEvent.skippedPlayerId, 'p3');
});

test('draw penalties resolve immediately, cannot stack and count before a final-card result', () => {
  let state = fixture({hands:[['coral-draw2-1'], ['amber-draw2-1']], deck:['teal-1-1', 'violet-1-1']});
  state = move(state, {type:'play', cardId:'coral-draw2-1'});
  assert.equal(state.phase, 'finished');
  assert.equal(state.players[1].hand.length, 3);
  assert.equal(state.latestEvent.drawn, 2);
  assert.deepEqual(state.winnerIds, ['p1']);
  assert.deepEqual(state.results.map(player => [player.id, player.handCount, player.rank]), [['p1',0,1], ['p2',3,2]]);
  const again = act(state, {role:'player',playerId:'p2'}, command(state, {type:'play', cardId:'amber-draw2-1'}));
  assert.equal(again.error.code, 'GAME_FINISHED');
  state = fixture({hands:[['coral-draw2-1', 'amber-1-1'], ['amber-draw2-1'], ['violet-2-1']], deck:['teal-1-1', 'violet-1-1']});
  state = move(state, {type:'play', cardId:'coral-draw2-1'});
  assert.equal(state.currentPlayerId, 'p3');
  assert.equal(state.players[1].hand.length, 3);
});

test('Surge is disallowed with the active colour, but a number-only match does not forbid it', () => {
  const forbidden = fixture({hands:[['draw4-1', 'coral-9-1'], ['amber-1-1']]});
  const original = structuredClone(forbidden);
  const denied = act(forbidden, actor(forbidden), command(forbidden, {type:'play', cardId:'draw4-1', colour:'violet'}));
  assert.equal(denied.error.code, 'ILLEGAL_CARD');
  assert.match(denied.error.message, /coral/);
  assert.deepEqual(forbidden, original);
  let allowed = fixture({hands:[['draw4-1', 'amber-5-1'], ['amber-1-1'], ['violet-1-1']],
    deck:['teal-1-1', 'teal-2-1', 'teal-3-1', 'teal-4-1']});
  allowed = move(allowed, {type:'play', cardId:'draw4-1', colour:'violet'});
  assert.equal(allowed.players[1].hand.length, 5);
  assert.equal(allowed.currentPlayerId, 'p3');
  assert.equal(allowed.activeColour, 'violet');
  assert.equal(allowed.latestEvent.penalty, 4);
  let final = fixture({hands:[['draw4-1'], ['amber-1-1']], deck:['teal-1-1', 'teal-2-1', 'teal-3-1', 'teal-4-1']});
  final = move(final, {type:'play', cardId:'draw4-1', colour:'amber'});
  assert.equal(final.phase, 'finished');
  assert.equal(final.results[1].handCount, 5);
});

test('a final penalty with exhausted supply draws only existing cards and reports the partial amount', () => {
  let state = fixture({hands:[['coral-draw2-1'], ['amber-1-1']], deck:[]});
  state = move(state, {type:'play', cardId:'coral-draw2-1'});
  assert.equal(state.phase, 'finished');
  assert.equal(state.latestEvent.penalty, 2);
  assert.equal(state.latestEvent.drawn, 1, 'only the former top discard can be recycled');
  assert.match(state.latestEvent.message, /drew 1 of 2 penalty cards/);
  assert.equal(state.players[1].hand.length, 2);
  assert.equal(state.discard.length, 1);
  assert.equal(state.discard[0].id, 'coral-draw2-1');
  assert.equal(state.deck.length, 0);
  assert.equal(new Set([...state.players.flatMap(player => player.hand), ...state.discard].map(card => card.id)).size, 3);
});

test('empty draw piles recycle only older discards, keeping the current colour and top card', () => {
  let state = fixture({hands:[['amber-1-1'], ['violet-2-1']], deck:[], top:'wild-1', colour:'teal'});
  state.discard.unshift(card('teal-7-1'), card('coral-2-1'));
  state = move(state, {type:'draw'});
  assert.equal(state.discard.length, 1);
  assert.equal(state.discard[0].id, 'wild-1');
  assert.equal(state.activeColour, 'teal');
  assert.equal(state.deck.length, 1);
  assert.equal(state.players[0].hand.length, 2);
  const original = fixture({hands:[['amber-1-1'], ['violet-2-1']], deck:[]});
  original.discard.unshift(card('teal-7-1'), card('coral-2-1'));
  const before = structuredClone(original);
  const fail = act(original, actor(original), command(original, {type:'draw'}), {randomInt:() => -1});
  assert.equal(fail.error.code, 'DECK_UNAVAILABLE');
  assert.deepEqual(original, before);
});

test('a full circuit with no drawable cards ends with fewest cards and honest shared places', () => {
  let state = fixture({hands:[['amber-1-1'], ['teal-2-1'], ['violet-3-1', 'violet-4-1']], deck:[]});
  for (let count = 0; count < 3; count++) state = move(state, {type:'draw'});
  assert.equal(state.phase, 'finished');
  assert.equal(state.finishReason, 'stalled');
  assert.deepEqual(state.winnerIds, ['p1', 'p2']);
  assert.deepEqual(state.results.map(player => player.rank), [1,1,3]);
});

test('the announced turn cap finishes rather than looping forever, with ties preserved', () => {
  let state = fixture({hands:[['amber-1-1'], ['teal-2-1']], deck:['coral-2-1']});
  state.completedTurns = CIRCUIT_TURN_LIMIT - 1;
  state.turnNumber = CIRCUIT_TURN_LIMIT;
  state.turnId = `${state.gameId}:${state.turnNumber}`;
  state = move(state, {type:'draw'});
  assert.equal(state.phase, 'playing');
  state = move(state, {type:'play', cardId:'coral-2-1'});
  assert.equal(state.phase, 'finished');
  assert.equal(state.finishReason, 'turn-limit');
  assert.deepEqual(state.winnerIds, ['p1', 'p2']);
});

test('stale, wrong-seat, spoofed and repeated actions cannot move or duplicate cards', () => {
  const state = fixture({hands:[['coral-1-1', 'amber-1-1'], ['violet-2-1']]});
  const body = command(state, {type:'play', cardId:'coral-1-1'});
  const before = structuredClone(state);
  assert.equal(act(state, {role:'player',playerId:'p2'}, {...body, playerId:'p1'}).error.code, 'NOT_YOUR_TURN');
  assert.equal(act(state, {role:'player',playerId:'intruder'}, body).error.code, 'FORBIDDEN');
  assert.equal(act(state, actor(state), {...body, turnId:'old'}).error.code, 'STALE_ACTION');
  assert.equal(act(state, actor(state), {...body, gameId:'old'}).error.code, 'STALE_ACTION');
  assert.equal(act(state, actor(state), {...body, revision:99}).error.code, 'STALE_ACTION');
  assert.deepEqual(state, before);
  const played = act(state, actor(state), body);
  assert.equal(played.ok, true);
  const snapshot = structuredClone(played.state);
  const retried = act(played.state, {role:'player',playerId:'p1'}, body);
  assert.equal(retried.duplicate, true);
  assert.equal(retried.state, played.state);
  assert.deepEqual(played.state, snapshot);
  assert.equal(act(played.state, {role:'player',playerId:'p1'}, {...body, cardId:'amber-1-1'}).error.code, 'ACTION_ID_REUSED');
  assert.equal(act(played.state, {role:'player',playerId:'p2'}, body).error.code, 'STALE_ACTION');
});

test('host pass needs trusted dropout permission and never draws again after a playable draw', () => {
  let state = fixture({hands:[['amber-1-1'], ['violet-2-1']], deck:['coral-2-1', 'coral-3-1']});
  const host = {role:'host'};
  const body = command(state, {type:'pass'});
  assert.equal(act(state, host, body).error.code, 'PLAYER_CONNECTED');
  assert.equal(act(state, actor(state), body, {allowDisconnectedPass:true}).error.code, 'FORBIDDEN');
  const passed = act(state, host, body, {allowDisconnectedPass:true});
  assert.equal(passed.ok, true);
  assert.equal(passed.state.currentPlayerId, 'p2');
  assert.equal(passed.state.players[0].hand.length, 2);
  state = move(state, {type:'draw'});
  const drawn = state.drawnCardId;
  const afterDraw = act(state, host, command(state, {type:'pass'}), {allowDisconnectedPass:true});
  assert.equal(afterDraw.ok, true);
  assert.equal(afterDraw.state.players[0].hand.length, 2);
  assert.ok(afterDraw.state.players[0].hand.some(card => card.id === drawn));
  assert.equal(afterDraw.state.deck.length, 1);
  assert.equal(afterDraw.state.latestEvent.drawn, 0);
  assert.equal(afterDraw.state.currentPlayerId, 'p2');
});

test('seeded full games preserve all 104 cards, privacy and a finite result at 2, 4 and 8 seats', () => {
  for (const count of [2, 4, 8]) for (let seed = 1; seed <= 30; seed++) {
    const randomInt = seeded(seed * 131 + count);
    let state = createGame({gameId:`simulation-${count}-${seed}`, players:players(count)}, {randomInt});
    let actions = 0;
    while (state.phase === 'playing') {
      const own = publicView(state, state.currentPlayerId);
      const chosen = own.hand.filter(card => card.legal);
      let request;
      if (chosen.length) {
        const choice = chosen[randomInt(chosen.length)];
        const colourCounts = CIRCUIT_COLOURS.map(colour => ({id:colour.id, count:own.hand.filter(card => card.colour === colour.id).length}));
        colourCounts.sort((a, b) => b.count - a.count);
        request = {type:'play', cardId:choice.id, ...(['wild','draw4'].includes(choice.kind) ? {colour:colourCounts[0].id} : {})};
      } else request = {type:own.canKeep ? 'keep' : 'draw'};
      const result = act(state, actor(state), command(state, request), {randomInt});
      assert.equal(result.ok, true, `seed ${seed}, count ${count}: ${JSON.stringify(result.error)}`);
      state = result.state;
      conserved(state);
      const table = publicView(state);
      assert.equal('hand' in table, false);
      assert.equal('deck' in table, false);
      assert.ok(table.players.every(player => !('hand' in player)));
      assert.ok(++actions <= CIRCUIT_TURN_LIMIT * 2);
      assert.ok(state.receipts.length <= 128);
      assert.ok(state.log.length <= 8);
    }
    assert.ok(state.winnerIds.length >= 1);
    assert.equal(state.results.length, count);
    assert.ok(state.completedTurns <= CIRCUIT_TURN_LIMIT);
    assert.ok(state.results.every(player => Number.isInteger(player.rank) && player.rank >= 1 && player.rank <= count));
  }
});
