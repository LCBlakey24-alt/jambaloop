// Turnbuckle Tussle · Main Event rules engine (stage 1): setup, Pick and Pack wheel, the D100 roll-off, turns,
// momentum, the move conditions, Defender reaction, knock-outs, Tag Team, the Final Bell, autopilot, exactly-once
// actions, views and pack privacy, plain-data state and determinism. Pure engine: no timers, no I/O.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {RULES, TEAM_SIZES, act, createGame, legalTargets, moveOptions, playerById, publicView, startingHp, stepTimer}
  from '../main-event-game.js';
import {WRESTLERS, moveDamage, wrestlerById} from '../main-event-roster.js';
import {FULL_HOUSE, playMatch} from '../scripts/main-event-sim.mjs';

let counter = 0;
const host = {role:'host'};
const as = id => ({role:'player', playerId:id});
const names = count => Array.from({length:count}, (_, index) => ({id:'p' + index, name:'P' + index}));
const command = (state, type, extra = {}) => ({gameId:state.gameId, turnId:state.turnId, actionId:'a' + (++counter), type, ...extra});

function send(state, actor, type, extra = {}) {
  const result = act(state, actor, command(state, type, extra));
  assert.equal(result.ok, true, result.error?.message);
  return result.state;
}
function refuse(state, actor, type, extra, code) {
  const result = act(state, actor, command(state, type, extra));
  assert.equal(result.ok, false);
  assert.equal(result.error.code, code);
  assert.equal(result.state, state);
  return result;
}

function newGame(count = 2, options = {}, testing = {}) {
  return createGame({gameId:'m1', players:names(count), seed:12345, ...options}, testing);
}

/** A match taken through selection (timeouts) and the roll-off, at the first turn. */
function atFirstTurn(count = 2, options = {}, testing = {}) {
  let state = newGame(count, options, testing);
  while (state.phase === 'pick') state = send(state, host, 'timeout');
  while (state.phase === 'pack') state = send(state, as(state.seatOrder[state.seatIndex]), 'spin');
  assert.equal(state.phase, 'rolloff');
  state = send(state, host, 'begin');
  assert.equal(state.phase, 'turn');
  return state;
}

/** Give a player a wrestler and numbers directly (state is plain data; tests set up positions this way). */
function setPlayer(state, id, fields) {
  const next = structuredClone(state);
  Object.assign(playerById(next, id), fields);
  return next;
}

const other = state => state.players.find(player => player.id !== state.activeId).id;

test('setup checks players, modes, seed and the house', () => {
  assert.throws(() => newGame(1), /2 to 8/);
  assert.throws(() => newGame(9), /2 to 8/);
  assert.throws(() => createGame({gameId:'m1', players:names(2)}), /seed/);
  assert.throws(() => createGame({gameId:'m1', players:[{id:'a', name:'A'}, {id:'a', name:'B'}], seed:1}), /unique/);
  assert.throws(() => newGame(3, {mode:'tag'}), /4 to 8/);
  assert.throws(() => newGame(4, {mode:'tag', teamFormat:'pairs'}), /pairs/);
  assert.throws(() => newGame(2, {mode:'cage'}), /Free-for-all/);
  const state = newGame(4);
  assert.equal(state.phase, 'pick');
  assert.equal(state.reaction, false, 'Defender reaction is off by default');
  assert.equal(state.selection, 'pick', 'Pick is the default');
  assert.equal(state.seatOrder.length, 4);
  assert.deepEqual(stepTimer(state), {kind:'pick', seconds:20});
  assert.deepEqual(stepTimer(newGame(2, {pace:'relaxed'})), {kind:'pick', seconds:30});
});

test('starting hit points scale by player count, and odd Tag Team sizes share the same total', () => {
  for (const count of [2, 3, 4, 5, 6, 7, 8]) assert.equal(startingHp(count), RULES.hp[count]);
  for (const count of [4, 5, 6, 7, 8]) {
    const state = newGame(count, {mode:'tag'});
    const totals = state.teams.map(team => team.members.reduce((sum, id) => sum + playerById(state, id).baseHp, 0));
    const sizes = state.teams.map(team => team.members.length).sort();
    assert.deepEqual(sizes, [...TEAM_SIZES[count]['two-teams']].sort());
    // Equal totals, within the rounding to 5 per wrestler.
    assert.ok(Math.abs(totals[0] - totals[1]) <= 5 * Math.min(...sizes), `${count}: ${totals}`);
  }
  const five = newGame(5, {mode:'tag'});
  const big = five.teams.find(team => team.members.length === 3);
  const small = five.teams.find(team => team.members.length === 2);
  assert.equal(playerById(five, small.members[0]).baseHp, Math.round(RULES.tagHp[3] * 3 / 2 / 5) * 5);
  assert.equal(playerById(five, big.members[0]).baseHp, RULES.tagHp[3]);
  assert.equal(newGame(6, {mode:'tag', teamFormat:'pairs'}).teams.length, 3);
  assert.equal(newGame(8, {mode:'tag', teamFormat:'pairs'}).teams.length, 4);
  assert.throws(() => newGame(4, {mode:'tag', teams:[['p0', 'p1', 'p2'], ['p3']]}), /sizes/);
  const chosen = newGame(4, {mode:'tag', teams:[['p0', 'p3'], ['p1', 'p2']]});
  assert.deepEqual(chosen.teams.map(team => team.members), [['p0', 'p3'], ['p1', 'p2']]);
});

test('Pick: seat order, no duplicates, a timeout picks a random free wrestler, then the roll-off', () => {
  let state = newGame(3);
  const [first, second] = state.seatOrder;
  refuse(state, as(second), 'pick', {wrestlerId:'granite-gran'}, 'NOT_YOUR_TURN');
  refuse(state, as(first), 'pick', {wrestlerId:'rosa-valdera'}, 'INVALID_WRESTLER');
  state = send(state, as(first), 'pick', {wrestlerId:'granite-gran'});
  assert.equal(playerById(state, first).rarity, 'standard');
  refuse(state, as(second), 'pick', {wrestlerId:'granite-gran'}, 'TAKEN');
  assert.equal(publicView(state).pool.find(item => item.id === 'granite-gran').takenBy, first);
  state = send(state, host, 'timeout');
  state = send(state, host, 'timeout');
  assert.equal(state.phase, 'rolloff');
  const picked = state.players.map(player => player.wrestlerId);
  assert.equal(new Set(picked).size, 3);
  assert.ok(picked.every(id => state.pool.includes(id)));
});

test('pending Contenders are never offered unless a test asks for them', () => {
  const plain = newGame(2, {house:FULL_HOUSE});
  assert.ok(plain.pool.every(id => wrestlerById.get(id).clearance !== 'pending'));
  assert.equal(plain.pool.length, 26, '20 Showstoppers and 6 Hall of Famers');
  const testing = newGame(2, {house:FULL_HOUSE}, {includePending:true});
  assert.equal(testing.pool.length, 38);
  // A brand-new house still seats 8 players with no duplicates.
  const fresh = newGame(8);
  assert.equal(fresh.pool.length, 8);
  const done = atFirstTurn(8);
  assert.equal(new Set(done.players.map(player => player.wrestlerId)).size, 8);
});

test('Pack wheel: contents and rarity stay out of every view until the pack is opened', () => {
  let state = newGame(4, {selection:'pack', house:FULL_HOUSE}, {includePending:true});
  assert.equal(state.packs.length, 6, 'players + 2, between 6 and 10');
  const hidden = state.packs.map(pack => pack.wrestlerId);
  const leaks = view => {
    const text = JSON.stringify(view);
    return state.packs.filter(pack => !pack.opened).some(pack => text.includes('"' + pack.wrestlerId + '"'))
      || /"(foil|prism)"/.test(text) || /forId|"rng"|receipts/.test(text);
  };
  for (const viewer of [null, ...state.players.map(player => player.id)]) assert.equal(leaks(publicView(state, viewer)), false);
  const first = state.seatOrder[0];
  refuse(state, as(state.seatOrder[1]), 'spin', {}, 'NOT_YOUR_TURN');
  state = send(state, as(first), 'spin');
  const mine = playerById(state, first);
  const pack = state.packs.find(item => item.forId === first);
  assert.equal(mine.wrestlerId, pack.wrestlerId);
  assert.equal(mine.maxHp, RULES.hp[4] + RULES.rarityBonus[pack.rarity]);
  const view = publicView(state);
  assert.equal(view.packs.find(item => item.slot === pack.slot).wrestlerId, pack.wrestlerId);
  for (const other of state.packs.filter(item => !item.opened)) {
    assert.equal(JSON.stringify(view).includes('"' + other.wrestlerId + '"'), false);
    assert.deepEqual(Object.keys(view.packs.find(item => item.slot === other.slot)).sort(), ['opened', 'slot', 'wrapper']);
  }
  // The host's Spin for them opens the same stored pack.
  const nextSeat = state.seatOrder[1];
  const stored = state.packs.find(item => item.forId === nextSeat).wrestlerId;
  state = send(state, host, 'timeout');
  assert.equal(playerById(state, nextSeat).wrestlerId, stored);
  assert.ok(hidden.includes(stored));
});

test('Pack wheel: no duplicates, rarity odds near 80/17/3, foil +5 and prism +10, open all together for 6+', () => {
  const counts = {standard:0, foil:0, prism:0};
  for (let seed = 1; seed <= 400; seed++) {
    const state = createGame({gameId:'g', players:names(8), seed, selection:'pack', house:FULL_HOUSE}, {includePending:true});
    assert.equal(new Set(state.packs.map(pack => pack.wrestlerId)).size, state.packs.length);
    assert.equal(state.packs.length, 10);
    for (const pack of state.packs) counts[pack.rarity]++;
  }
  const total = counts.standard + counts.foil + counts.prism;
  assert.ok(Math.abs(counts.standard / total - 0.80) < 0.03, JSON.stringify(counts));
  assert.ok(Math.abs(counts.foil / total - 0.17) < 0.03, JSON.stringify(counts));
  assert.ok(Math.abs(counts.prism / total - 0.03) < 0.015, JSON.stringify(counts));
  assert.deepEqual(RULES.rarityBonus, {standard:0, foil:5, prism:10});

  let six = createGame({gameId:'g', players:names(6), seed:3, selection:'pack', openAllTogether:true});
  assert.equal(six.packs.length, 8, 'a new house has 8 Showstoppers to offer, so the wheel holds 8');
  six = send(six, as(six.seatOrder[0]), 'spin');
  six = send(six, host, 'open-all');
  assert.equal(six.phase, 'rolloff');
  assert.ok(six.players.every(player => player.wrestlerId));
  assert.equal(new Set(six.players.map(player => player.wrestlerId)).size, 6);
  const four = createGame({gameId:'g', players:names(4), seed:3, selection:'pack', openAllTogether:true});
  assert.equal(four.openAllTogether, false, 'Open all together is for 6 or more players');
  refuse(four, host, 'open-all', {}, 'WRONG_PHASE');
});

test('D100 roll-off: highest first, ties roll again between the tied players only, order fixed', () => {
  let tied = null;
  for (let seed = 1; seed < 400 && !tied; seed++) {
    let state = createGame({gameId:'g', players:names(8), seed});
    while (state.phase === 'pick') state = send(state, host, 'timeout');
    if (state.rolloff.rounds.length > 1) tied = state;
  }
  assert.ok(tied, 'a seed with a tied roll exists');
  const [first, ...rerolls] = tied.rolloff.rounds;
  for (const round of [first, ...rerolls]) for (const value of Object.values(round.rolls)) assert.ok(value >= 1 && value <= 100);
  const reroll = rerolls[0];
  const value = first.rolls[reroll.ids[0]];
  assert.deepEqual([...reroll.ids].sort(), Object.keys(first.rolls).filter(id => first.rolls[id] === value).sort());
  // Everyone untied is ordered by their first roll, highest first.
  const order = tied.rolloff.order;
  for (let index = 1; index < order.length; index++) assert.ok(first.rolls[order[index - 1]] >= first.rolls[order[index]]);
  let state = send(tied, host, 'begin');
  assert.deepEqual(state.order, order);
  assert.equal(state.activeId, order[0]);
  // The order holds all match: turn n goes to order[(n − 1) mod players].
  for (let turn = 1; turn <= 10; turn++) {
    assert.equal(state.activeId, order[(turn - 1) % 8]);
    state = send(state, host, 'timeout');
  }
});

test('a turn: legal targets, damage from the card, momentum gained and spent', () => {
  let state = atFirstTurn(3);
  const attacker = state.activeId;
  const target = state.order[1];
  refuse(state, as(target), 'attack', {targetId:attacker, moveId:'basic-1'}, 'NOT_YOUR_TURN');
  refuse(state, as(attacker), 'attack', {targetId:attacker, moveId:'basic-1'}, 'INVALID_TARGET');
  refuse(state, as(attacker), 'attack', {targetId:target, moveId:'kick'}, 'INVALID_MOVE');
  refuse(state, as(attacker), 'attack', {targetId:target, moveId:'signature'}, 'MOVE_UNAVAILABLE');
  const wrestler = playerById(state, attacker).wrestlerId;
  const damage = moveDamage(wrestler, 'basic-1');
  const before = playerById(state, target).hp;
  state = send(state, as(attacker), 'attack', {targetId:target, moveId:'basic-1'});
  assert.equal(playerById(state, target).hp, before - damage);
  assert.equal(playerById(state, attacker).momentum, 1);
  assert.equal(playerById(state, target).momentum, 1);
  assert.equal(playerById(state, target).lastHitBy, attacker);
  const event = state.lastTurn.events[0];
  assert.deepEqual({type:event.type, attackerId:event.attackerId, targetId:event.targetId, damage:event.damage, tier:event.tier},
    {type:'attack', attackerId:attacker, targetId:target, damage, tier:'basic'});
  assert.equal(event.moveName, wrestlerById.get(wrestler).moves[0].name);
  assert.equal(state.activeId, target);
  assert.equal(state.turnNumber, 2);
  // Signature: costs 3, gains nothing for the attacker.
  state = setPlayer(state, state.activeId, {momentum:4});
  const sigDamage = moveDamage(playerById(state, state.activeId).wrestlerId, 'signature');
  const victim = legalTargets(state)[0];
  const victimHp = playerById(state, victim).hp;
  const actor = state.activeId;
  state = send(state, as(actor), 'attack', {targetId:victim, moveId:'signature'});
  assert.equal(playerById(state, actor).momentum, 1);
  assert.equal(playerById(state, victim).hp, victimHp - sigDamage);
  assert.ok(sigDamage >= 21 && sigDamage <= 28);
});

test('move conditions: Grapple specials, Aerial specials not two turns running, the Finisher', () => {
  let state = atFirstTurn(2);
  const a = state.activeId, b = other(state);
  state = setPlayer(state, a, {wrestlerId:'granite-gran'}); // Tea Tray Slam is a Grapple, Kerbside Elbow an Aerial
  state = setPlayer(state, b, {wrestlerId:'dot-dynamo', hp:RULES.hp[2], maxHp:RULES.hp[2]});
  const limit = Math.floor(RULES.hp[2] * RULES.grappleShare);
  let options = moveOptions(state, a, b);
  assert.equal(options.find(move => move.id === 'special-1').ok, false);
  assert.equal(options.find(move => move.id === 'special-1').reason, `Target must be at ${limit} HP or less`);
  assert.equal(options.find(move => move.id === 'signature').reason, 'Needs 3 momentum (you have 0)');
  assert.equal(options.find(move => move.id === 'finisher').reason, 'Needs full momentum and target at 35 HP or less');
  state = setPlayer(state, b, {hp:limit});
  assert.equal(moveOptions(state, a, b).find(move => move.id === 'special-1').ok, true);
  state = send(state, as(a), 'attack', {targetId:b, moveId:'special-2'});
  state = send(state, host, 'timeout'); // b's autopilot turn
  assert.equal(moveOptions(state, a, b).find(move => move.id === 'special-2').reason, 'Used last turn');
  refuse(state, as(a), 'attack', {targetId:b, moveId:'special-2'}, 'MOVE_UNAVAILABLE');
  state = send(state, as(a), 'attack', {targetId:b, moveId:'basic-1'});
  state = send(state, host, 'timeout');
  assert.equal(moveOptions(state, a, b).find(move => move.id === 'special-2').ok, true, 'ready again after a turn off');
  // Finisher: full momentum and the target at 35 or less, never below 35 damage, ends their match.
  state = setPlayer(state, a, {momentum:5});
  state = setPlayer(state, b, {hp:36});
  assert.equal(moveOptions(state, a, b).find(move => move.id === 'finisher').ok, false);
  state = setPlayer(state, b, {hp:35});
  assert.equal(moveOptions(state, a, b).find(move => move.id === 'finisher').ok, true);
  for (const wrestler of WRESTLERS) assert.ok(moveDamage(wrestler.id, 'finisher') >= 35);
  state = send(state, as(a), 'attack', {targetId:b, moveId:'finisher'});
  assert.equal(state.phase, 'finished');
  assert.deepEqual(state.winnerIds, [a]);
  assert.equal(state.endReason, 'knockout');
  const ko = state.lastTurn.events.find(event => event.type === 'knockout');
  assert.deepEqual({playerId:ko.playerId, finisher:ko.finisher, moveName:ko.moveName}, {playerId:b, finisher:true, moveName:'Kerbstone Drop'});
  assert.equal(playerById(state, a).momentum, 0);
  refuse(state, as(b), 'attack', {targetId:a, moveId:'basic-1'}, 'GAME_FINISHED');
});

test('Defender reaction (host setting): brace, counter right and wrong, Signature and Finisher limits, privacy', () => {
  const setUp = () => {
    let state = atFirstTurn(2, {reaction:true});
    const a = state.activeId, b = other(state);
    state = setPlayer(state, a, {wrestlerId:'granite-gran', momentum:0});
    state = setPlayer(state, b, {wrestlerId:'dot-dynamo', momentum:0});
    return {state, a, b};
  };
  const forearm = moveDamage('granite-gran', 'basic-1');
  // Brace: a quarter less.
  let {state, a, b} = setUp();
  const start = playerById(state, b).hp;
  state = send(state, as(a), 'attack', {targetId:b, moveId:'basic-1'});
  assert.equal(state.phase, 'reaction');
  assert.deepEqual(stepTimer(state), {kind:'reaction', seconds:4});
  const tv = publicView(state);
  assert.deepEqual(tv.incoming, {attackerId:a, targetId:b});
  assert.equal(JSON.stringify(tv).includes('basic-1'), false, 'the TV does not see the move before it lands');
  assert.equal(JSON.stringify(publicView(state, b)).includes('basic-1'), false, 'nor does the target');
  assert.equal(publicView(state, a).me.pendingMoveId, 'basic-1');
  assert.equal(publicView(state, b).me.canReact, true);
  refuse(state, as(a), 'react', {reaction:'brace'}, 'NOT_TARGETED');
  state = send(state, as(b), 'react', {reaction:'brace'});
  assert.equal(playerById(state, b).hp, start - Math.round(forearm * 0.75));
  // Counter, right class: reversed, no damage, attacker loses 5.
  ({state, a, b} = setUp());
  const attackerHp = playerById(state, a).hp;
  state = send(state, as(a), 'attack', {targetId:b, moveId:'basic-1'});
  state = send(state, as(b), 'react', {reaction:'counter', cls:'strike'});
  assert.equal(playerById(state, b).hp, start);
  assert.equal(playerById(state, a).hp, attackerHp - RULES.reversalDamage);
  assert.equal(state.lastTurn.events[0].result, 'reversed');
  // Counter, wrong class: a quarter more.
  ({state, a, b} = setUp());
  state = send(state, as(a), 'attack', {targetId:b, moveId:'basic-1'});
  refuse(state, as(b), 'react', {reaction:'counter', cls:'kick'}, 'INVALID_CLASS');
  state = send(state, as(b), 'react', {reaction:'counter', cls:'aerial'});
  assert.equal(playerById(state, b).hp, start - Math.round(forearm * 1.25));
  // A Signature can be braced but not countered.
  ({state, a, b} = setUp());
  state = setPlayer(state, a, {momentum:3});
  state = send(state, as(a), 'attack', {targetId:b, moveId:'signature'});
  state = send(state, as(b), 'react', {reaction:'counter', cls:'grapple'});
  assert.equal(playerById(state, b).hp, start - moveDamage('granite-gran', 'signature'));
  assert.equal(state.lastTurn.events[0].reaction.applied, false);
  // A Finisher can be neither.
  ({state, a, b} = setUp());
  state = setPlayer(state, a, {momentum:5});
  state = setPlayer(state, b, {hp:30});
  state = send(state, as(a), 'attack', {targetId:b, moveId:'finisher'});
  state = send(state, as(b), 'react', {reaction:'brace'});
  assert.equal(state.phase, 'finished');
  // No answer: the timeout resolves with no reaction, exactly as with the setting off.
  ({state, a, b} = setUp());
  state = send(state, as(a), 'attack', {targetId:b, moveId:'basic-1'});
  state = send(state, host, 'timeout');
  assert.equal(playerById(state, b).hp, start - forearm);
  assert.equal(state.lastTurn.events[0].reaction, null);
});

test('autopilot: the strongest basic on the rival who last hit them, else a seeded rival', () => {
  // Free targeting (the opening exchange has its own test below).
  let state = atFirstTurn(3, {}, {opening:false});
  const [first, second, third] = state.order;
  state = send(state, as(first), 'attack', {targetId:second, moveId:'basic-1'});
  assert.equal(state.activeId, second);
  state = send(state, host, 'timeout');
  const event = state.lastTurn.events[0];
  const wrestler = playerById(state, second).wrestlerId;
  const strongest = moveDamage(wrestler, 'basic-2') > moveDamage(wrestler, 'basic-1') ? 'basic-2' : 'basic-1';
  assert.deepEqual({targetId:event.targetId, moveId:event.moveId, autopilot:event.autopilot}, {targetId:first, moveId:strongest, autopilot:true});
  // Nobody has hit the third wrestler: a seeded rival, the same every time from the same state.
  const a = send(structuredClone(state), host, 'timeout').lastTurn.events[0].targetId;
  const b = send(structuredClone(state), host, 'timeout').lastTurn.events[0].targetId;
  assert.equal(a, b);
  assert.ok([first, second].includes(a));
  assert.equal(state.activeId, third);
});

test('exactly once: a repeated action changes nothing, a stale or reused one is refused, input is never mutated', () => {
  const state = atFirstTurn(2);
  const frozen = JSON.stringify(state);
  const cmd = command(state, 'attack', {targetId:other(state), moveId:'basic-1'});
  const once = act(state, as(state.activeId), cmd);
  assert.equal(once.ok, true);
  assert.equal(JSON.stringify(state), frozen, 'the input state is untouched');
  const again = act(once.state, as(state.activeId), cmd);
  assert.deepEqual({ok:again.ok, duplicate:again.duplicate}, {ok:true, duplicate:true});
  assert.equal(again.state, once.state);
  // The same move with a new action id answers a turn that has gone.
  const stale = act(once.state, as(state.activeId), {...cmd, actionId:'fresh-1'});
  assert.equal(stale.error.code, 'STALE_ACTION');
  assert.equal(stale.state, once.state);
  // A reused action id with a different request.
  const reused = act(once.state, as(state.activeId), {...cmd, moveId:'basic-2'});
  assert.equal(reused.error.code, 'ACTION_ID_REUSED');
  // A timer from an old step cannot fire twice.
  const timer = act(once.state, host, {gameId:state.gameId, turnId:state.turnId, actionId:'t-old', type:'timeout'});
  assert.equal(timer.error.code, 'STALE_ACTION');
  assert.equal(act(state, {role:'player', playerId:'stranger'}, cmd).error.code, 'FORBIDDEN');
  assert.equal(act(state, host, command(state, 'attack', {targetId:other(state), moveId:'basic-1'})).error.code, 'INVALID_ACTION');
});

test('Tag Team: legal wrestlers, tags use the turn, apron recovery, climb-in, a team loses when all are out', () => {
  let state = atFirstTurn(4, {mode:'tag', teams:[['p0', 'p1'], ['p2', 'p3']]});
  const team = id => state.teams[playerById(state, id).team];
  const active = state.activeId;
  const myTeam = team(active);
  const partner = myTeam.members.find(id => id !== active);
  const rivalTeam = state.teams.find(item => item !== myTeam);
  const rivalLegal = rivalTeam.members.find(id => playerById(state, id).status === 'in');
  assert.equal(playerById(state, partner).status, 'apron');
  assert.deepEqual(legalTargets(state), [rivalLegal], 'only the other team’s legal wrestler can be attacked');
  assert.deepEqual(publicView(state, active).me.tagPartners, [partner]);
  refuse(state, as(active), 'tag', {partnerId:rivalLegal}, 'INVALID_PARTNER');
  // Hurt the partner on the apron, then tag: it uses the turn and gives the incoming partner +1 momentum.
  state = setPlayer(state, partner, {hp:playerById(state, partner).maxHp - 10, momentum:2});
  state = send(state, as(active), 'tag', {partnerId:partner});
  assert.equal(playerById(state, partner).status, 'in');
  assert.equal(playerById(state, partner).momentum, 3);
  assert.equal(playerById(state, active).status, 'apron');
  assert.equal(state.activeId, rivalLegal, 'the turn passes to the other team');
  assert.equal(state.lastTurn.events[0].type, 'tag');
  // The rival team acts; then at the start of our team's turn the apron partner recovers 3, never above the start.
  state = setPlayer(state, active, {hp:playerById(state, active).maxHp - 2});
  state = send(state, host, 'timeout');
  assert.equal(playerById(state, active).hp, playerById(state, active).maxHp);
  const recovery = state.lastTurn.events.find(event => event.type === 'apron-recovery');
  assert.deepEqual({playerId:recovery.playerId, gained:recovery.gained}, {playerId:active, gained:2});
  // Knock the rival legal wrestler out: their partner climbs in. Then knock that one out: the team is out.
  const rivalPartner = rivalTeam.members.find(id => id !== rivalLegal);
  state = setPlayer(state, rivalLegal, {hp:1});
  state = send(state, as(partner), 'attack', {targetId:rivalLegal, moveId:'basic-1'});
  assert.equal(playerById(state, rivalLegal).status, 'out');
  assert.equal(playerById(state, rivalPartner).status, 'in');
  assert.ok(state.lastTurn.events.some(event => event.type === 'climb-in' && event.playerId === rivalPartner));
  assert.equal(state.activeId, rivalPartner);
  state = send(state, host, 'timeout');
  state = setPlayer(state, rivalPartner, {hp:1});
  state = send(state, as(partner), 'attack', {targetId:rivalPartner, moveId:'basic-1'});
  assert.equal(state.phase, 'finished');
  assert.equal(state.winningTeam, myTeam.id);
  assert.deepEqual([...state.winnerIds].sort(), [...myTeam.members].sort());
  assert.equal(state.results[0].teamId, myTeam.id);
});

test('Final Bell after the lap limit: most hit points wins; equal hit points and damage is a draw', () => {
  let state = atFirstTurn(2);
  const [a, b] = state.order;
  // Chip at each other with basics only (no knock-out) until the bell.
  state = setPlayer(state, a, {hp:10000, maxHp:10000});
  state = setPlayer(state, b, {hp:10000, maxHp:10000});
  let turns = 0;
  while (state.phase !== 'finished') {
    state = send(state, as(state.activeId), 'attack', {targetId:other(state), moveId:'basic-1'});
    turns++;
  }
  assert.equal(turns, RULES.finalBellLaps * 2);
  assert.equal(state.endReason, 'final-bell');
  assert.ok(state.lastTurn.events.some(event => event.type === 'final-bell'));
  const winner = state.players.reduce((top, player) => player.hp > top.hp ? player : top);
  if (playerById(state, a).hp !== playerById(state, b).hp) assert.deepEqual(state.winnerIds, [winner.id]);

  // A draw: identical hit points and damage at the bell.
  let even = atFirstTurn(2);
  const [x, y] = even.order;
  even = setPlayer(even, x, {wrestlerId:'granite-gran', hp:10000, maxHp:10000, momentum:0});
  even = setPlayer(even, y, {wrestlerId:'polite-yeti', hp:10000, maxHp:10000, momentum:0});
  // Granite Gran's Forearm Smash and the Yeti's Big Boot both do 14.
  assert.equal(moveDamage('granite-gran', 'basic-1'), moveDamage('polite-yeti', 'basic-1'));
  while (even.phase !== 'finished') even = send(even, as(even.activeId), 'attack', {targetId:other(even), moveId:'basic-1'});
  assert.equal(even.draw, true);
  assert.deepEqual([...even.winnerIds].sort(), [x, y].sort());
  assert.deepEqual(even.results.map(row => row.place), [1, 1]);
});

test('Free-for-all placings, knock-outs skip the order, withdraw by the host', () => {
  let state = atFirstTurn(4);
  const [p1, p2, p3, p4] = state.order;
  state = setPlayer(state, p2, {hp:1});
  state = send(state, as(p1), 'attack', {targetId:p2, moveId:'basic-1'});
  assert.equal(playerById(state, p2).status, 'out');
  assert.equal(state.activeId, p3, 'a knocked-out wrestler is skipped');
  assert.equal(legalTargets(state).includes(p2), false);
  refuse(state, as(p3), 'withdraw', {playerId:p4}, 'INVALID_ACTION');
  state = send(state, host, 'withdraw', {playerId:p4});
  assert.equal(playerById(state, p4).status, 'withdrawn');
  assert.equal(state.activeId, p3);
  state = send(state, host, 'withdraw', {playerId:p3});
  assert.equal(state.phase, 'finished');
  assert.deepEqual(state.winnerIds, [p1]);
  assert.deepEqual(state.results.map(row => row.playerId), [p1, p2], 'withdrawn players take no placing');
});

test('views: whitelist only, per-player actions, and a finished match reports its unlocks', () => {
  let state = atFirstTurn(3, {}, {opening:false});
  const view = publicView(state);
  for (const key of ['rng', 'receipts', 'pending', 'house', 'seq']) assert.equal(key in view, false, key);
  assert.equal(view.me, undefined);
  const mine = publicView(state, state.activeId).me;
  assert.equal(mine.canAct, true);
  assert.equal(mine.targets.length, 2);
  assert.equal(mine.moves[mine.targets[0]].length, 6);
  const waiting = publicView(state, state.order[1]).me;
  assert.deepEqual({canAct:waiting.canAct, targets:waiting.targets}, {canAct:false, targets:[]});
  while (state.phase !== 'finished') state = send(state, host, 'timeout');
  const done = publicView(state);
  assert.equal(done.unlocks.house.matches, 1);
  assert.deepEqual(done.unlocks.newlyUnlocked.slice(0, 2), ['neon-nightjar', 'hailstorm-hattie']);
  assert.equal(done.results.length, 3);
});

test('opening exchange (stage 2): in the first lap each wrestler must hit the next one in the order, then targets are free', () => {
  let state = atFirstTurn(4);
  assert.equal(state.opening, true);
  const order = [...state.order];
  for (let index = 0; index < 4; index++) {
    const next = order[(index + 1) % 4];
    assert.deepEqual(legalTargets(state, order[index]), [next], 'lap one: only the next wrestler');
    const mine = publicView(state, order[index]).me;
    assert.deepEqual(mine.targets, [next]);
    const wrong = order.find(id => id !== order[index] && id !== next);
    refuse(state, as(order[index]), 'attack', {targetId:wrong, moveId:'basic-1'}, 'INVALID_TARGET');
    state = send(state, as(order[index]), 'attack', {targetId:next, moveId:'basic-1'});
  }
  // Everyone has dealt one hit and taken one.
  for (const player of state.players) assert.ok(player.hp < player.maxHp && player.damageDealt > 0, player.id);
  assert.equal(state.lap, 2);
  assert.equal(legalTargets(state).length, 3, 'from lap two, any rival');
  // Autopilot in the opening lap also hits the next wrestler; Tag Team and two players never use it.
  let auto = atFirstTurn(3);
  auto = send(auto, host, 'timeout');
  assert.equal(auto.lastTurn.events[0].targetId, auto.order[1]);
  assert.equal(atFirstTurn(2).opening, false);
  assert.equal(atFirstTurn(4, {mode:'tag'}).opening, false);
  // A knocked-out next wrestler is skipped: the next one standing is the target.
  let ko = atFirstTurn(3);
  ko = setPlayer(ko, ko.order[1], {status:'out', hp:0});
  assert.deepEqual(legalTargets(ko, ko.order[0]), [ko.order[2]]);
});

test('state is plain data: a JSON round trip mid-match plays on identically', () => {
  let state = atFirstTurn(4, {reaction:true});
  for (let index = 0; index < 7; index++) state = send(state, host, 'timeout');
  const json = JSON.parse(JSON.stringify(state));
  assert.deepEqual(json, state);
  const walk = value => {
    if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) return;
    assert.ok(Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype, 'plain objects and arrays only');
    Object.values(value).forEach(walk);
  };
  walk(state);
  let a = state, b = json;
  for (let index = 0; index < 20 && a.phase !== 'finished'; index++) {
    const cmd = {gameId:a.gameId, turnId:a.turnId, actionId:'rt' + index, type:'timeout'};
    a = act(a, host, cmd).state;
    b = act(b, host, cmd).state;
  }
  assert.deepEqual(b, a);
});

test('deterministic from the seed: the same seed plays the same match, another seed differs', () => {
  const one = playMatch({players:4, seed:99, selection:'pack'});
  const two = playMatch({players:4, seed:99, selection:'pack'});
  assert.deepEqual(two, one);
  const three = playMatch({players:4, seed:100, selection:'pack'});
  assert.notDeepEqual(three.seats, one.seats);
  const tag = playMatch({players:6, mode:'tag', seed:7, reaction:true});
  assert.deepEqual(playMatch({players:6, mode:'tag', seed:7, reaction:true}), tag);
});

