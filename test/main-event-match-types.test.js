// Turnbuckle Tussle · Main Event match types (17 December 2026): Battle Royal, Gauntlet and Tournament in the pure
// engine. Setup limits, private lock-ins and ringside calls, the round order, over-the-top eliminations, the Gauntlet's
// entrances and breathers, the Tournament bracket with triple threats instead of byes, placings, autopilot, plain data
// and determinism, and every type played to the end by every strategy at every player count it allows.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BRACKET_SIZES, MATCH_TYPE_PLAYERS, RULES, act, createGame, playerById, publicView, roundPending, stepTimer}
  from '../main-event-game.js';
import {wrestlerById} from '../main-event-roster.js';
import {FULL_HOUSE, playMatch} from '../scripts/main-event-sim.mjs';
import {STRATEGIES} from '../main-event-strategy.js';

let counter = 0;
const host = {role:'host'};
const as = id => ({role:'player', playerId:id});
const names = count => Array.from({length:count}, (_, index) => ({id:'p' + index, name:'P' + index}));
const command = (state, type, extra = {}) => ({gameId:state.gameId, turnId:state.turnId, actionId:'t' + (++counter), type, ...extra});

function send(state, actor, type, extra = {}) {
  const result = act(state, actor, command(state, type, extra));
  assert.equal(result.ok, true, result.error?.message);
  return result.state;
}
function refuse(state, actor, type, extra, code) {
  const result = act(state, actor, command(state, type, extra));
  assert.equal(result.ok, false, type + ' should be refused');
  assert.equal(result.error.code, code);
  return result;
}

const newGame = (count, matchType, testing = {}, options = {}) =>
  createGame({gameId:'mt', players:names(count), seed:4242, matchType, house:FULL_HOUSE, ...options}, testing);

/** Through the pick (timeouts) and, where there is one, the roll-off. */
function started(count, matchType, testing = {}, options = {}) {
  let state = newGame(count, matchType, testing, options);
  while (state.phase === 'pick') state = send(state, host, 'timeout');
  if (state.phase === 'rolloff') state = send(state, host, 'begin');
  return state;
}

/** Everyone still to lock in this round plays their first legal target with their first available move. */
function lockAll(state) {
  for (const id of roundPending(state)) {
    const view = publicView(state, id);
    const targetId = view.me.targets[0];
    const move = view.me.moves[targetId].find(item => item.ok);
    state = send(state, as(id), 'attack', {targetId, moveId:move.id});
  }
  return state;
}

const SECRET_FIELDS = /"(choices|moveId|targetId)"/;

test('match types: player counts, free-for-all only, and Standard stays the default', () => {
  assert.equal(newGame(2, undefined).matchType, 'standard');
  assert.deepEqual({...MATCH_TYPE_PLAYERS}, {standard:[2, 8], 'battle-royal':[3, 8], gauntlet:[3, 8], tournament:[4, 8]});
  assert.throws(() => newGame(2, 'battle-royal'), /3 to 8/);
  assert.throws(() => newGame(2, 'gauntlet'), /3 to 8/);
  assert.throws(() => newGame(3, 'tournament'), /4 to 8/);
  assert.throws(() => newGame(4, 'cage'), /Choose Standard, Battle Royal, Gauntlet or Tournament/);
  assert.throws(() => newGame(4, 'battle-royal', {}, {mode:'tag'}), /Free-for-all/);
  for (const type of ['battle-royal', 'gauntlet', 'tournament']) {
    const state = newGame(8, type);
    assert.equal(state.reaction, false, 'no Defender reaction in the new types');
    assert.equal(state.players.length, 8);
  }
});

test('Battle Royal: everyone in at the bell; lock-ins stay private until the round plays in a fresh D100 order', () => {
  let state = started(5, 'battle-royal');
  assert.equal(state.phase, 'round');
  assert.equal(state.round, 1);
  assert.equal(stepTimer(state).kind, 'round');
  assert.ok(state.players.every(player => player.status === 'in' && player.maxHp === RULES.brawlHp[5] + RULES.rarityBonus[player.rarity]));
  assert.deepEqual(roundPending(state), state.players.map(player => player.id));
  const [a, b] = state.players.map(player => player.id);
  const before = publicView(state, a).me;
  assert.equal(before.canAct, true);
  const moveId = before.moves[b].find(item => item.ok).id;
  state = send(state, as(a), 'attack', {targetId:b, moveId});
  // Only the owner sees what they locked in; the TV and the other phones see who has locked in, never the choice.
  assert.deepEqual(publicView(state, a).me.locked, {targetId:b, moveId});
  assert.equal(publicView(state, a).me.canAct, false);
  assert.deepEqual(publicView(state).lockedIn, [a]);
  for (const viewer of [null, b, 'p4']) {
    const text = JSON.stringify(publicView(state, viewer));
    assert.equal(text.includes('"locked":{'), false, 'no one else sees the lock-in');
    assert.doesNotMatch(text, /"choices"/);
  }
  refuse(state, as(a), 'attack', {targetId:b, moveId}, 'LOCKED_IN');
  state = lockAll(state);
  const events = state.lastTurn.events;
  assert.equal(events[0].type, 'round-order');
  assert.equal(events[0].round, 1);
  assert.deepEqual([...events[0].order].sort(), state.players.map(player => player.id).sort());
  const attacks = events.filter(event => event.type === 'attack');
  assert.ok(attacks.length >= 1 && attacks.every(event => event.brawl === true && event.round === 1));
  assert.equal(state.round, 2);
  assert.deepEqual(state.choices, {}, 'choices are cleared once played');
  assert.equal(state.phase, 'round');
});

test('Battle Royal: eliminations go over the top rope, an out wrestler cannot lock in, last one standing wins', () => {
  let state = started(3, 'battle-royal');
  const [a, b, c] = state.players.map(player => player.id);
  const next = structuredClone(state);
  playerById(next, c).hp = 1;
  state = next;
  // Everyone hits c with a basic: c goes over the top rope during the round.
  for (const id of [a, b]) state = send(state, as(id), 'attack', {targetId:c, moveId:'basic-1'});
  state = send(state, as(c), 'attack', {targetId:a, moveId:'basic-1'});
  const knockout = state.lastTurn.events.find(event => event.type === 'knockout');
  assert.equal(knockout.playerId, c);
  assert.equal(knockout.how, 'over-the-top');
  assert.equal(playerById(state, c).status, 'out');
  refuse(state, as(c), 'attack', {targetId:a, moveId:'basic-1'}, 'NOT_IN_RING');
  assert.deepEqual(roundPending(state).sort(), [a, b]);
  for (let guard = 0; guard < 200 && state.phase !== 'finished'; guard++) state = send(state, host, 'timeout');
  assert.equal(state.phase, 'finished');
  assert.equal(state.winnerIds.length, 1);
  assert.equal(state.results[0].place, 1);
  assert.equal(new Set(state.results.map(item => item.playerId)).size, 3);
});

test('round timeout: autopilot locks in for anyone still choosing, then the round plays', () => {
  let state = started(4, 'battle-royal');
  const [a, b] = state.players.map(player => player.id);
  state = send(state, as(a), 'attack', {targetId:b, moveId:'basic-1'});
  state = send(state, host, 'timeout');
  assert.equal(state.round, 2);
  assert.ok(state.players.filter(player => player.id !== a).every(player => player.autopilotTurns === 1));
  assert.equal(playerById(state, a).autopilotTurns, 0);
});

test('Gauntlet: the roll-off draws the entry order, two start, the next enters every two rounds with a breather', () => {
  let state = newGame(5, 'gauntlet');
  while (state.phase === 'pick') state = send(state, host, 'timeout');
  assert.equal(state.phase, 'rolloff');
  assert.equal(state.lastTurn.events.at(-1).purpose, 'entry');
  const drawn = [...state.rolloff.order];
  state = send(state, host, 'begin');
  assert.equal(state.phase, 'round');
  assert.deepEqual(state.entryOrder, drawn);
  const statuses = drawn.map(id => playerById(state, id).status);
  assert.deepEqual(statuses, ['in', 'in', 'waiting', 'waiting', 'waiting']);
  // Earlier entrants start with a little more health: +early for each entrant after them (the first two alike).
  const early = RULES.gauntletEarly;
  const base = drawn.map(id => playerById(state, id).baseHp);
  assert.deepEqual(base, [100 + 3 * early, 100 + 3 * early, 100 + 2 * early, 100 + early, 100]);
  const entrances = state.lastTurn.events.filter(event => event.type === 'entrance');
  assert.deepEqual(entrances.map(event => event.playerId), drawn.slice(0, 2));
  // A waiting wrestler cannot lock in and is not a target.
  refuse(state, as(drawn[2]), 'attack', {targetId:drawn[0], moveId:'basic-1'}, 'NOT_IN_RING');
  refuse(state, as(drawn[0]), 'attack', {targetId:drawn[2], moveId:'basic-1'}, 'INVALID_TARGET');
  assert.deepEqual(roundPending(state).sort(), drawn.slice(0, 2).sort());
  assert.equal(publicView(state).gauntlet.nextId, drawn[2]);
  assert.equal(publicView(state).gauntlet.nextIn, RULES.gauntletEvery);
  state = lockAll(state);
  assert.equal(state.round, 2);
  assert.equal(playerById(state, drawn[2]).status, 'waiting');
  state = lockAll(state);
  assert.equal(state.round, 3);
  const events = state.lastTurn.events;
  const entrance = events.find(event => event.type === 'entrance');
  assert.equal(entrance.playerId, drawn[2]);
  assert.equal(entrance.number, 3);
  // Those already in the ring caught their breath (never above their start).
  for (const event of events.filter(item => item.type === 'recover')) {
    assert.ok(event.gained > 0 && event.gained <= RULES.gauntletRecover);
    assert.ok(event.hp <= playerById(state, event.playerId).maxHp);
  }
  const recoverAt = events.findIndex(item => item.type === 'recover');
  if (recoverAt >= 0) assert.ok(recoverAt < events.indexOf(entrance), 'the breather comes with the entrance');
  assert.equal(playerById(state, drawn[2]).status, 'in');
  for (let guard = 0; guard < 400 && state.phase !== 'finished'; guard++) state = send(state, host, 'timeout');
  assert.equal(state.phase, 'finished');
  assert.equal(state.entered, 5, 'everyone gets an entrance');
  assert.equal(state.winnerIds.length <= 1 || state.draw, true);
});

test('Gauntlet: the ring never drops below two while entrants are still waiting', () => {
  let state = started(4, 'gauntlet');
  const [first, second, third] = state.entryOrder;
  const next = structuredClone(state);
  playerById(next, second).hp = 1;
  state = next;
  state = send(state, as(first), 'attack', {targetId:second, moveId:'basic-1'});
  state = send(state, as(second), 'attack', {targetId:first, moveId:'basic-1'});
  if (playerById(state, second).status === 'out') {
    assert.equal(playerById(state, third).status, 'in', 'the next entrant comes straight in');
    assert.ok(state.lastTurn.events.some(event => event.type === 'entrance' && event.playerId === third));
  }
});

test('Tournament: the bracket has a triple threat instead of a bye for odd fields, and everyone fights in round one', () => {
  for (const count of [4, 5, 6, 7, 8]) {
    let state = newGame(count, 'tournament');
    while (state.phase === 'pick') state = send(state, host, 'timeout');
    assert.equal(state.phase, 'rolloff');
    const first = state.bracket.rounds[0].bouts;
    assert.deepEqual(first.map(bout => bout.players.length), [...BRACKET_SIZES[count]]);
    assert.deepEqual(first.flatMap(bout => bout.players).sort(), state.players.map(player => player.id).sort());
    assert.equal(state.bracket.rounds.at(-1).name, 'Final');
    assert.ok(state.lastTurn.events.some(event => event.type === 'bracket'));
    const bout = first[0];
    assert.deepEqual([...state.rolloff.order].sort(), [...bout.players].sort(), 'the roll-off is for the bout only');
  }
});

test('Tournament: ringside calls are private until the bout is over, once each, and not for the fighters', () => {
  let state = newGame(4, 'tournament');
  while (state.phase === 'pick') state = send(state, host, 'timeout');
  const bout = state.bracket.rounds[0].bouts[0];
  const [x, y] = bout.players;
  const watchers = state.players.map(player => player.id).filter(id => !bout.players.includes(id));
  assert.equal(publicView(state, watchers[0]).me.canCall, true);
  assert.equal(publicView(state, x).me.canCall, false);
  refuse(state, as(x), 'call', {winnerId:x}, 'IN_BOUT');
  refuse(state, as(watchers[0]), 'call', {winnerId:watchers[1]}, 'INVALID_TARGET');
  state = send(state, as(watchers[0]), 'call', {winnerId:x});
  state = send(state, as(watchers[1]), 'call', {winnerId:y});
  refuse(state, as(watchers[0]), 'call', {winnerId:y}, 'CALLED');
  assert.equal(publicView(state, watchers[0]).me.call, x);
  for (const viewer of [null, x, y, watchers[1]]) {
    const view = publicView(state, viewer);
    assert.equal(view.bracket.rounds[0].bouts[0].calls, 2, 'a count only');
    assert.equal(view.bracket.rounds[0].bouts[0].calledRight, null);
    assert.equal(JSON.stringify(view).includes(`"${watchers[0]}":"${x}"`), false, 'no one sees another call');
  }
  state = send(state, host, 'begin');
  for (let guard = 0; guard < 400 && state.phase !== 'bout-end' && state.phase !== 'finished'; guard++) state = send(state, host, 'timeout');
  assert.equal(state.phase, 'bout-end');
  const done = publicView(state).bracket.rounds[0].bouts[0];
  assert.equal(done.status, 'done');
  const right = done.winnerId === x ? [watchers[0]] : [watchers[1]];
  assert.deepEqual(done.calledRight, right);
  assert.equal(playerById(state, right[0]).calls, 1);
  const winner = state.lastTurn.events.find(event => event.type === 'bout-winner');
  assert.equal(winner.calls, 2);
  // Calls close after the first lap; the next bout opens them again for its own watchers.
  state = send(state, host, 'begin');
  assert.equal(state.phase, 'rolloff');
  assert.equal(publicView(state).boutId, 'b2');
});

test('Tournament: bouts reset hit points, a triple-threat winner carries the survivor bonus, placings are complete', () => {
  const result = playMatch({players:5, matchType:'tournament', seed:31, strategy:'greedy'});
  const view = result.view;
  assert.equal(view.phase, 'finished');
  const champion = view.winnerIds[0];
  const final = view.bracket.rounds.at(-1).bouts[0];
  assert.equal(final.winnerId, champion);
  assert.deepEqual(view.results.map(item => item.playerId).sort(), view.players.map(player => player.id).sort());
  assert.equal(view.results[0].playerId, champion);
  assert.equal(view.results[0].reached, 'Champion');
  assert.ok(view.results.slice(1).every(item => item.reached && item.reached !== 'Champion'));
  // The triple threat's winner went into the final with the bonus (plus any rarity bonus).
  const triple = view.bracket.rounds[0].bouts.find(bout => bout.players.length === 3);
  const tripleWinner = view.players.find(player => player.id === triple.winnerId);
  const hpFinal = RULES.tournamentHp[2] + RULES.survivorBonus + RULES.rarityBonus[tripleWinner.rarity];
  assert.equal(tripleWinner.maxHp, hpFinal);
});

test('withdrawing mid-bout and mid-round keeps every type going', () => {
  let state = started(4, 'battle-royal');
  const quitter = state.players[0].id;
  state = send(state, host, 'withdraw', {playerId:quitter});
  assert.equal(playerById(state, quitter).status, 'withdrawn');
  assert.equal(roundPending(state).includes(quitter), false);
  let gauntlet = started(5, 'gauntlet');
  const waiting = gauntlet.entryOrder.at(-1);
  gauntlet = send(gauntlet, host, 'withdraw', {playerId:waiting});
  for (let guard = 0; guard < 400 && gauntlet.phase !== 'finished'; guard++) gauntlet = send(gauntlet, host, 'timeout');
  assert.equal(gauntlet.phase, 'finished');
  let cup = newGame(6, 'tournament');
  while (cup.phase === 'pick') cup = send(cup, host, 'timeout');
  const later = cup.bracket.rounds[0].bouts[1].players[0];
  cup = send(cup, host, 'withdraw', {playerId:later});
  for (let guard = 0; guard < 800 && cup.phase !== 'finished'; guard++) cup = send(cup, host, cup.phase === 'bout-end' ? 'begin' : 'timeout');
  assert.equal(cup.phase, 'finished');
  assert.equal(cup.results.some(item => item.playerId === later), false);
});

test('plain data mid-round and mid-bracket: a JSON round trip plays on identically', () => {
  for (const type of ['battle-royal', 'gauntlet', 'tournament']) {
    let state = started(6, type);
    for (let index = 0; index < 5; index++) state = send(state, host, state.phase === 'bout-end' ? 'begin' : 'timeout');
    const json = JSON.parse(JSON.stringify(state));
    assert.deepEqual(json, state);
    let a = state, b = json;
    for (let index = 0; index < 40 && a.phase !== 'finished'; index++) {
      const cmd = {gameId:a.gameId, turnId:a.turnId, actionId:'rt' + type + index, type:a.phase === 'bout-end' ? 'begin' : 'timeout'};
      a = act(a, host, cmd).state;
      b = act(b, host, cmd).state;
    }
    assert.deepEqual(b, a, type);
  }
});

test('every match type plays to a result with every strategy at every player count, deterministically', () => {
  for (const matchType of ['battle-royal', 'gauntlet', 'tournament']) {
    const [low, high] = MATCH_TYPE_PLAYERS[matchType];
    for (let players = low; players <= high; players++) {
      for (const strategy of STRATEGIES) {
        const row = playMatch({players, matchType, strategy, seed:players * 31 + STRATEGIES.indexOf(strategy)});
        assert.equal(row.view.phase, 'finished', `${matchType} ${players} ${strategy}`);
        assert.ok(row.view.winnerIds.length >= 1 || row.view.draw);
        assert.equal(row.view.results.length, players);
        assert.ok(row.seats.every(seat => wrestlerById.has(seat.wrestlerId)));
        assert.equal(new Set(row.seats.map(seat => seat.wrestlerId)).size, players, 'no duplicate wrestlers');
      }
    }
    const one = playMatch({players:6, matchType, seed:77});
    assert.deepEqual(playMatch({players:6, matchType, seed:77}), one);
  }
});

test('no lock-in ever reaches the shared log or the TV view before its round plays', () => {
  let state = started(6, 'battle-royal');
  const strip = view => { const {lockedIn, revision, turnId, timer, ...rest} = view; return rest; };
  for (let round = 0; round < 3 && state.phase === 'round'; round++) {
    const [first, ...rest] = roundPending(state);
    const before = publicView(state);
    const view = publicView(state, first);
    state = send(state, as(first), 'attack', {targetId:view.me.targets[0], moveId:'basic-1'});
    const after = publicView(state);
    assert.deepEqual(after.lockedIn, [first]);
    assert.deepEqual(strip(after), strip(before), 'the TV learns only who has locked in');
    for (const id of rest) assert.deepEqual(strip(publicView(state, id)), strip(publicView({...state, choices:{}}, id)));
    assert.ok(rest.length);
    state = send(state, host, 'timeout');
  }
});
