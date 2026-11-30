import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act, createDeck, createGame, publicView, HEROES} from '../relic-riot-game.js';

const ordered = max => max - 1;
let sequence = 0;
const roster = count => Array.from({length:count}, (_, index) => ({id:`p${index + 1}`, name:`Player ${index + 1}`}));
const fixture = (count = 2) => createGame({gameId:'relic-test', players:roster(count)}, {randomInt:ordered});
const command = (state, type, extra = {}) => ({gameId:state.gameId, turnId:state.turnId,
  revision:state.revision, actionId:`request-${++sequence}`, type, ...extra});
function move(state, type, extra = {}, options = {}) {
  const result = act(state, options.actor ?? {role:'player', playerId:state.currentPlayerId},
    command(state, type, extra), {randomInt:options.randomInt ?? ordered,
      allowDisconnectedPass:options.allowDisconnectedPass ?? false});
  assert.equal(result.ok, true, result.error?.message);
  return result.state;
}
function hand(player, types) {
  const deck = createDeck(player.heroId);
  player.hand = types.map(type => {
    const index = deck.findIndex(card => card.type === type);
    assert.notEqual(index, -1, `Fixture has enough ${type} cards`);
    return deck.splice(index, 1)[0];
  });
  player.deck = deck;
  player.discard = [];
}
function play(state, type, targetId) {
  const player = state.players[state.activeIndex];
  const card = player.hand.find(item => item.type === type);
  assert.ok(card, `Fixture has a ${type} card`);
  return move(state, 'play', {cardId:card.id, ...(targetId ? {targetId} : {})});
}
function invariants(state) {
  for (const player of state.players) {
    const cards = [...player.hand, ...player.deck, ...player.discard];
    assert.deepEqual(cards.map(card => card.id).sort(), createDeck(player.heroId).map(card => card.id).sort());
    assert.ok(player.health >= 0 && player.health <= 12);
    assert.ok(player.shield >= 0 && player.shield <= 5);
    assert.ok(player.hand.length <= 7);
    assert.equal(player.eliminated, player.health === 0);
  }
  if (state.phase === 'playing') {
    assert.equal(state.players[state.activeIndex].id, state.currentPlayerId);
    assert.equal(state.players[state.activeIndex].eliminated, false);
    assert.ok(state.cardsPlayed < 3);
    assert.ok(state.playsRemaining > 0 && state.playsRemaining <= 3 - state.cardsPlayed);
  }
}
function random(seed) {
  let value = seed >>> 0;
  return max => {
    value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
    return (value >>> 0) % max;
  };
}

test('Relic Riot creates four distinct original 24-card decks and bounded starting resources', () => {
  const state = fixture(4);
  assert.equal(state.players.length, 4);
  assert.equal(new Set(state.players.map(player => player.heroId)).size, 4);
  assert.deepEqual(state.players.map(player => player.hand.length), [4, 3, 3, 3]);
  assert.equal(state.round, 1);
  assert.equal(state.currentPlayerId, 'p1');
  assert.equal(state.turnId, 'relic-test:1');
  for (const hero of HEROES) {
    const deck = createDeck(hero.id);
    assert.equal(deck.length, 24);
    assert.equal(new Set(deck.map(card => card.id)).size, 24);
    assert.equal(deck.filter(card => card.type === 'signature').length, 4);
  }
  invariants(state);
});

test('Relic Riot validates rosters and trusted random sources before creating a game', () => {
  for (const players of [roster(1), roster(5), [{id:'p', name:'A'}, {id:'p', name:'B'}],
    [{id:'p', name:'A'}, {id:'q', name:' '}], [{id:'p', name:'A'}, {id:'q', name:'X'.repeat(61)}]]) {
    assert.throws(() => createGame({gameId:'match', players}, {randomInt:ordered}));
  }
  assert.throws(() => createGame({gameId:'', players:roster(2)}, {randomInt:ordered}));
  assert.throws(() => createGame({gameId:'match', players:roster(2)}));
  assert.throws(() => createGame({gameId:'match', players:roster(2)}, {randomInt:max => max}));
  assert.throws(() => createDeck('unknown'));
});

test('trusted shuffling varies the opening seat and hero assignment rather than rewarding join order', () => {
  const starts = new Set(), heroes = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const state = createGame({gameId:'match', players:roster(4)}, {randomInt:random(seed)});
    starts.add(state.currentPlayerId);
    heroes.add(state.players.find(player => player.id === 'p1').heroId);
  }
  assert.equal(starts.size, 4);
  assert.equal(heroes.size, 4);
});

test('the second duel seat gets one visible shield, while larger tables start without it', () => {
  assert.deepEqual(fixture(2).players.map(player => player.shield), [0, 1]);
  assert.deepEqual(publicView(fixture(2)).players.map(player => player.shield), [0, 1]);
  assert.deepEqual(fixture(3).players.map(player => player.shield), [0, 0, 0]);
});

test('public projections reveal only the viewer’s cards and public counts, never opponents or future draws', () => {
  const state = fixture(4);
  for (const viewerId of [null, 'stranger', ...state.players.map(player => player.id)]) {
    const view = publicView(state, viewerId);
    const json = JSON.stringify(view);
    assert.deepEqual(view.hand.map(card => card.id), state.players.find(player => player.id === viewerId)?.hand.map(card => card.id) ?? []);
    for (const player of state.players) {
      const hidden = [...player.deck, ...player.discard, ...(player.id === viewerId ? [] : player.hand)];
      for (const card of hidden) assert.ok(!json.includes('"' + card.id + '"'), `Hidden card ${card.id} leaked to ${viewerId}`);
      const publicPlayer = view.players.find(item => item.id === player.id);
      for (const field of ['hand', 'deck', 'discard', 'turnsTaken']) assert.equal(publicPlayer[field], undefined);
      assert.equal(publicPlayer.hero.id, player.heroId);
    }
    for (const field of ['receipts', 'activeIndex', 'turnDamage']) assert.equal(view[field], undefined);
    assert.equal(view.canEnd, false);
    if (viewerId !== state.currentPlayerId) assert.deepEqual(view.legalCardIds, []);
  }
  const view = publicView(state, 'p1');
  view.players[0].health = 1;
  view.players[0].hero.name = 'Changed';
  view.hand[0].label = 'Changed';
  view.latestEvent.message = 'Changed';
  assert.equal(state.players[0].health, 12);
  assert.equal(publicView(state, 'p1').players[0].hero.name, 'Luma Reed');
  assert.notEqual(publicView(state, 'p1').hand[0].label, 'Changed');
  assert.notEqual(state.latestEvent.message, 'Changed');
});

test('trusted actors cannot impersonate players, use another hand, or target themselves or eliminated heroes', () => {
  const state = fixture(4), before = structuredClone(state);
  const valid = command(state, 'play', {cardId:state.players[0].hand[0].id, targetId:'p2', playerId:'p1', role:'player'});
  for (const actor of [{role:'host'}, {role:'player', playerId:'p2'}, {role:'player', playerId:'missing'}, {role:'stranger'}]) {
    const result = act(state, actor, valid, {randomInt:ordered});
    assert.equal(result.ok, false);
    assert.deepEqual(state, before);
  }
  for (const targetId of ['p1', 'missing', null]) {
    assert.equal(act(state, {role:'player', playerId:'p1'}, {...valid, targetId}, {randomInt:ordered}).error.code, 'INVALID_TARGET');
  }
  assert.equal(act(state, {role:'player', playerId:'p1'}, {...valid, cardId:state.players[1].hand[0].id}, {randomInt:ordered}).error.code, 'CARD_UNAVAILABLE');
  state.players[1].eliminated = true;
  state.players[1].health = 0;
  assert.equal(act(state, {role:'player', playerId:'p1'}, valid, {randomInt:ordered}).error.code, 'INVALID_TARGET');
});

test('normal cards finish the turn, the next seat draws privately, and accepted actions leave the input intact', () => {
  const state = fixture(3), before = structuredClone(state), nextCard = state.players[1].deck[0].id;
  const next = play(state, 'rattle', 'p2');
  assert.deepEqual(state, before);
  assert.equal(next.currentPlayerId, 'p2');
  assert.equal(next.players[1].health, 10);
  assert.equal(next.players[1].hand.length, 4);
  assert.equal(next.revision, 1);
  assert.equal(next.latestEvent.type, 'played');
  assert.equal(next.latestEvent.playerId, 'p1');
  assert.equal(next.latestEvent.targetId, 'p2');
  assert.match(next.latestEvent.message, /Relic Rattle/);
  assert.ok(!JSON.stringify(publicView(next)).includes('"' + nextCard + '"'));
  invariants(next);
});

test('shield absorbs hits before health and hero tricks apply their independent bounded effects', () => {
  let state = fixture(4);
  state.round = 2;
  hand(state.players[0], ['signature']);
  state.players[1].shield = 2;
  state = play(state, 'signature', 'p2');
  assert.equal(state.players[1].shield, 0);
  assert.equal(state.players[1].health, 10);
  hand(state.players[1], ['signature']);
  state.players[1].shield = 4;
  state = play(state, 'signature', 'p3');
  assert.equal(state.players[1].shield, 4);
  assert.equal(state.players[2].health, 9);
  hand(state.players[2], ['signature']);
  state = play(state, 'signature', 'p4');
  assert.equal(state.players[2].health, 10);
  hand(state.players[3], ['signature', 'mend']);
  const expectedDraw = state.players[0].deck[0].id;
  state = play(state, 'signature', 'p1');
  assert.equal(state.players[3].hand.length, 3);
  assert.equal(state.currentPlayerId, 'p4');
  assert.equal(publicView(state, 'p4').canEnd, true);
  state = move(state, 'end');
  assert.ok(state.players[0].hand.some(card => card.id === expectedDraw));
  assert.ok(!JSON.stringify(publicView(state)).includes('"' + expectedDraw + '"'));
  invariants(state);
});

test('Bramble’s hero trick restores an empty shield without accumulating free protection', () => {
  for (const [shield, expected] of [[0, 1], [1, 1], [4, 4], [5, 5]]) {
    let state = fixture(4);
    state.activeIndex = 1;
    state.currentPlayerId = 'p2';
    state.round = 2;
    state.players[1].shield = shield;
    hand(state.players[1], ['signature']);
    state = play(state, 'signature', 'p3');
    assert.equal(state.players[1].shield, expected);
    assert.equal(state.players[2].health, 9);
    invariants(state);
  }
});

test('Mox’s two-card delivery respects hand capacity and the same three-card turn cap', () => {
  let state = fixture(4);
  state.activeIndex = 3;
  state.currentPlayerId = 'p4';
  state.round = 2;
  hand(state.players[3], ['signature', 'signature', 'signature', 'jab', 'jab', 'rattle', 'ward']);
  for (let index = 0; index < 3; index++) {
    state = play(state, 'signature', 'p1');
    assert.equal(state.players[3].hand.length, 7);
  }
  assert.equal(state.currentPlayerId, 'p1');
  assert.equal(state.players[0].health, 9);
  invariants(state);
});

test('health and shield gains cannot exceed their caps, including cards played while already full', () => {
  let state = fixture(2);
  hand(state.players[0], ['ward']);
  state.players[0].shield = 4;
  state = play(state, 'ward');
  assert.equal(state.players[0].shield, 5);
  hand(state.players[1], ['mend']);
  state.players[1].health = 11;
  state = play(state, 'mend');
  assert.equal(state.players[1].health, 12);
  hand(state.players[0], ['ward']);
  state = play(state, 'ward');
  assert.equal(state.players[0].shield, 5);
  const actor = {role:'player', playerId:state.currentPlayerId};
  hand(state.players[1], ['mend']);
  assert.equal(act(state, actor, command(state, 'play', {cardId:state.players[1].hand[0].id, targetId:'p1'}), {randomInt:ordered}).error.code, 'INVALID_TARGET');
});

test('opening-lap protection caps a whole chain at two health damage per target and ends after the first lap', () => {
  let state = fixture(4);
  for (const player of state.players.slice(0, 3)) hand(player, ['jab', 'jab', 'signature']);
  for (const id of ['p1', 'p2', 'p3']) {
    assert.equal(state.currentPlayerId, id);
    const healthBefore = state.players[3].health;
    state = play(state, 'jab', 'p4');
    state = play(state, 'jab', 'p4');
    state = play(state, 'signature', 'p4');
    assert.equal(healthBefore - state.players[3].health, 2);
  }
  assert.equal(state.currentPlayerId, 'p4');
  assert.equal(state.players[3].health, 6);
  assert.equal(state.players[3].eliminated, false);
  hand(state.players[3], ['ward']);
  state = play(state, 'ward');
  assert.equal(state.round, 2);
  hand(state.players[0], ['signature']);
  const next = play(state, 'signature', 'p2');
  assert.equal(state.players[1].health - next.players[1].health, 3); // Bramble retained 1 shield from its trick.
  assert.equal(publicView(next).openingProtection, false);
});

test('Chain cards grant at most three plays, never an endless combo, and full hands never exceed seven', () => {
  let state = fixture(2);
  hand(state.players[0], ['idea', 'idea', 'idea', 'jab', 'jab', 'rattle', 'ward']);
  for (let index = 0; index < 3; index++) {
    state = play(state, 'idea');
    assert.equal(state.players[0].hand.length, 7);
    if (index < 2) {
      assert.equal(state.currentPlayerId, 'p1');
      assert.equal(state.cardsPlayed, index + 1);
      assert.equal(publicView(state, 'p1').canEnd, true);
    }
  }
  assert.equal(state.currentPlayerId, 'p2');
  invariants(state);
});

test('a player must play a card first, then can decline the rest of a chain', () => {
  let state = fixture(2);
  assert.equal(act(state, {role:'player', playerId:'p1'}, command(state, 'end'), {randomInt:ordered}).error.code, 'PLAY_REQUIRED');
  hand(state.players[0], ['jab', 'rattle']);
  state = play(state, 'jab', 'p2');
  assert.equal(state.currentPlayerId, 'p1');
  assert.equal(publicView(state, 'p1').canEnd, true);
  const retained = state.players[0].hand.map(card => card.id);
  state = move(state, 'end');
  assert.deepEqual(state.players[0].hand.map(card => card.id), retained);
  assert.equal(state.currentPlayerId, 'p2');
});

test('discard recycling conserves cards and excludes the card currently resolving from its own draw', () => {
  let state = fixture(2);
  const player = state.players[0], deck = createDeck(player.heroId);
  player.hand = [deck.find(card => card.type === 'idea')];
  player.deck = [];
  player.discard = deck.filter(card => card.id !== player.hand[0].id);
  const played = player.hand[0].id;
  state = play(state, 'idea');
  assert.equal(state.players[0].hand.length, 1);
  assert.notEqual(state.players[0].hand[0].id, played);
  assert.deepEqual(state.players[0].discard.map(card => card.id), [played]);
  assert.equal(state.currentPlayerId, 'p1');
  invariants(state);
});

test('a failed trusted shuffle cannot partially remove a card or damage an opponent', () => {
  const state = fixture(2), player = state.players[0], deck = createDeck(player.heroId);
  player.hand = [deck.find(card => card.type === 'idea')];
  player.deck = [];
  player.discard = deck.filter(card => card.id !== player.hand[0].id);
  const before = structuredClone(state);
  const result = act(state, {role:'player', playerId:'p1'}, command(state, 'play', {cardId:player.hand[0].id}),
    {randomInt:() => { throw new Error('rng unavailable'); }});
  assert.equal(result.error.code, 'DECK_UNAVAILABLE');
  assert.deepEqual(state, before);
});

test('retries are idempotent and action IDs cannot be reused for a different target or command', () => {
  const state = fixture(3), actor = {role:'player', playerId:'p1'};
  const body = command(state, 'play', {cardId:state.players[0].hand[0].id, targetId:'p2'});
  const accepted = act(state, actor, body, {randomInt:ordered});
  assert.equal(accepted.ok, true);
  const after = structuredClone(accepted.state);
  const retry = act(accepted.state, actor, body, {randomInt:() => { throw new Error('Retry must not shuffle'); }});
  assert.equal(retry.ok, true);
  assert.equal(retry.duplicate, true);
  assert.deepEqual(retry.state, after);
  assert.equal(act(accepted.state, actor, {...body, targetId:'p3'}, {randomInt:ordered}).error.code, 'ACTION_ID_REUSED');
  assert.equal(act(accepted.state, actor, {...body, actionId:'late-copy'}, {randomInt:ordered}).error.code, 'STALE_ACTION');
  assert.equal(act(accepted.state, {role:'player', playerId:'p2'}, body, {randomInt:ordered}).error.code, 'STALE_ACTION');
  assert.deepEqual(accepted.state, after);
});

test('game, turn and revision are all mandatory and malformed action IDs are rejected', () => {
  const state = fixture(2), actor = {role:'player', playerId:'p1'};
  const body = command(state, 'play', {cardId:state.players[0].hand[0].id, targetId:'p2'});
  for (const change of [{gameId:'previous'}, {turnId:'previous'}, {revision:-1}, {revision:'0'}]) {
    assert.equal(act(state, actor, {...body, ...change}, {randomInt:ordered}).error.code, 'STALE_ACTION');
  }
  for (const actionId of [null, '', 'a'.repeat(97), '<script>']) {
    assert.equal(act(state, actor, {...body, actionId}, {randomInt:ordered}).error.code, 'INVALID_ACTION');
  }
  assert.equal(act(state, actor, {...body, type:'draw'}, {randomInt:ordered}).error.code, 'INVALID_ACTION');
});

test('knockouts are immediate, eliminated seats are skipped, and final placements follow actual elimination', () => {
  let state = fixture(4);
  state.round = 2;
  state.players[1].health = 1;
  state = play(state, 'rattle', 'p2');
  assert.equal(state.players[1].rank, 4);
  assert.equal(state.currentPlayerId, 'p3');
  state.players[3].health = 1;
  state = play(state, 'rattle', 'p4');
  assert.equal(state.players[3].rank, 3);
  assert.equal(state.currentPlayerId, 'p1');
  state.players[2].health = 1;
  state = play(state, 'rattle', 'p3');
  assert.equal(state.phase, 'finished');
  assert.deepEqual(state.winnerIds, ['p1']);
  assert.deepEqual(publicView(state).results.map(player => [player.id, player.rank]), [['p1', 1], ['p3', 2], ['p4', 3], ['p2', 4]]);
  assert.equal(publicView(state, 'p1').canEnd, false);
  assert.deepEqual(publicView(state, 'p1').legalCardIds, []);
  assert.equal(act(state, {role:'player', playerId:'p1'}, command(state, 'play', {cardId:state.players[0].hand[0].id, targetId:'p3'}), {randomInt:ordered}).error.code, 'GAME_FINISHED');
  invariants(state);
});

test('simultaneous final storm knockouts share first place and shield never cancels storm damage', () => {
  let state = fixture(2);
  state.round = 8;
  state.activeIndex = 1;
  state.currentPlayerId = 'p2';
  for (const player of state.players) { player.health = 1; player.shield = 5; }
  hand(state.players[1], ['ward']);
  state = play(state, 'ward');
  assert.equal(state.round, 9);
  assert.equal(state.phase, 'finished');
  assert.equal(state.finishReason, 'storm-draw');
  assert.deepEqual(state.winnerIds, ['p1', 'p2']);
  assert.deepEqual(publicView(state).results.map(player => player.rank), [1, 1]);
  assert.ok(state.log.some(event => event.type === 'storm' && event.damage === 1));
  invariants(state);
});

test('simultaneous non-final knockouts have equal placement while remaining heroes continue', () => {
  let state = fixture(4);
  state.round = 8;
  state.activeIndex = 3;
  state.currentPlayerId = 'p4';
  state.players.forEach((player, index) => { player.health = index < 2 ? 1 : 3; });
  hand(state.players[3], ['ward']);
  state = play(state, 'ward');
  assert.equal(state.phase, 'playing');
  assert.equal(state.currentPlayerId, 'p3');
  assert.deepEqual(state.players.map(player => player.rank), [3, 3, null, null]);
  assert.deepEqual(state.players.map(player => player.health), [0, 0, 2, 2]);
  invariants(state);
});

test('only an authenticated TV host with confirmed disconnected context may pass an active turn', () => {
  const state = fixture(3), body = command(state, 'pass'), before = structuredClone(state);
  assert.equal(act(state, {role:'player', playerId:'p1'}, body, {randomInt:ordered, allowDisconnectedPass:true}).error.code, 'FORBIDDEN');
  assert.equal(act(state, {role:'host'}, body, {randomInt:ordered}).error.code, 'PLAYER_CONNECTED');
  assert.deepEqual(state, before);
  const next = act(state, {role:'host'}, body, {randomInt:ordered, allowDisconnectedPass:true}).state;
  assert.equal(next.currentPlayerId, 'p2');
  assert.deepEqual(next.players[0].hand, state.players[0].hand);
  assert.equal(next.players[0].health, 12);
  assert.equal(next.players[1].hand.length, 4);
  assert.equal(next.latestEvent.reason, 'disconnected');
  invariants(next);
});

test('JSON recovery retains private hands and action receipts without changing replay or public results', () => {
  const state = fixture(2);
  const actor = {role:'player', playerId:'p1'};
  const body = command(state, 'play', {cardId:state.players[0].hand[0].id, targetId:'p2'});
  const accepted = act(state, actor, body, {randomInt:ordered});
  const restored = JSON.parse(JSON.stringify(accepted.state));
  assert.deepEqual(publicView(restored, 'p1'), publicView(accepted.state, 'p1'));
  assert.equal(act(restored, actor, body, {randomInt:ordered}).duplicate, true);
  invariants(restored);
});

test('prototype-shaped public IDs cannot break opening-lap damage accounting', () => {
  let state = createGame({gameId:'prototype-safe', players:[{id:'first', name:'First'}, {id:'__proto__', name:'Second'}]}, {randomInt:ordered});
  hand(state.players[0], ['jab', 'jab', 'signature']);
  state = play(state, 'jab', '__proto__');
  state = play(state, 'jab', '__proto__');
  state = play(state, 'signature', '__proto__');
  assert.equal(state.players[1].health, 10);
  invariants(state);
});

test('even a table of disconnected seats reaches a finite shared result through the announced storm', () => {
  let state = fixture(4), actions = 0;
  while (state.phase !== 'finished' && actions < 100) {
    state = move(state, 'pass', {}, {actor:{role:'host'}, allowDisconnectedPass:true});
    actions++;
    invariants(state);
  }
  assert.equal(state.phase, 'finished');
  assert.equal(state.round, 13);
  assert.equal(actions, 48);
  assert.deepEqual(state.winnerIds, ['p1', 'p2', 'p3', 'p4']);
  assert.ok(state.log.length <= 8);
});

test('deterministic complete 2/3/4-player matches conserve every card, bound every resource and terminate', () => {
  for (const count of [2, 3, 4]) for (let seed = 1; seed <= 24; seed++) {
    const rng = random(seed * 71 + count);
    let state = createGame({gameId:`simulation-${count}-${seed}`, players:roster(count)}, {randomInt:rng});
    let actions = 0;
    while (state.phase === 'playing' && actions < 240) {
      const view = publicView(state, state.currentPlayerId);
      const selected = view.hand[rng(view.hand.length)];
      state = move(state, 'play', {cardId:selected.id,
        ...(selected.requiresTarget ? {targetId:view.targetIds[rng(view.targetIds.length)]} : {})}, {randomInt:rng});
      actions++;
      invariants(state);
      assert.ok(state.receipts.length <= 128);
    }
    assert.equal(state.phase, 'finished', `Seed ${seed}, ${count} seats did not finish`);
    assert.ok(state.round <= 20);
    assert.ok(state.winnerIds.length >= 1);
    assert.ok(publicView(state).results.every(player => Number.isInteger(player.rank) && player.rank >= 1 && player.rank <= count));
  }
});
