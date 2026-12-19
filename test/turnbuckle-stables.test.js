// Turnbuckle Tussle big groups (19 December 2026): the stable draw and vote rule, and the engine's crowd cheer.
// Record: docs/BIG_GROUPS_TURNBUCKLE_2026-12-19.md.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {MAX_PEOPLE, STABLE_LOOKS, STABLE_SEATS, captainOf, drawStables, leading, needsStables, ranked, settled, stableOf} from '../turnbuckle-stables.js';
import {RULES, act, createGame, playerById, publicView, roundPending} from '../main-event-game.js';
import {FULL_HOUSE} from '../scripts/main-event-sim.mjs';
import {maximumPlayers} from '../public/game-config.js';

const people = count => Array.from({length:count}, (_, index) => ({id:'p' + index, name:'P' + index}));
const vote = (voterId, key) => ({voterId, key});

test('stables: up to eight play alone; nine to thirty are dealt into eight stables that differ by at most one', () => {
  assert.equal(MAX_PEOPLE, 30);
  assert.equal(STABLE_SEATS, 8);
  assert.equal(needsStables(8), false);
  assert.equal(needsStables(9), true);
  assert.equal(maximumPlayers('slamdeck'), 30, 'the lobby and tile say 2–30');
  for (let count = 9; count <= MAX_PEOPLE; count++) {
    const stables = drawStables(people(count));
    assert.equal(stables.length, 8);
    const sizes = stables.map(stable => stable.members.length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, `sizes at ${count}: ${sizes}`);
    assert.equal(sizes.reduce((a, b) => a + b, 0), count);
    const all = stables.flatMap(stable => stable.members);
    assert.equal(new Set(all).size, count, 'everyone is in exactly one stable');
    for (const person of people(count)) assert.equal(stableOf(stables, person.id).members.includes(person.id), true);
    assert.deepEqual(JSON.parse(JSON.stringify(stables)), stables, 'plain data for the sealed handover');
  }
  // Names are plain colour words, not real stable names.
  for (const look of STABLE_LOOKS) assert.match(look.name, /^[A-Z][a-z]+ Stable$/);
});

test('stables: the draw is a fair shuffle, so join order does not decide who shares with whom', () => {
  // Who joins first should land in each stable equally often, and the first two joiners together about 1 in 7 times at 16.
  const runs = 8000;
  const firstIn = new Array(8).fill(0);
  let together = 0;
  for (let run = 0; run < runs; run++) {
    const stables = drawStables(people(16));
    firstIn[stables.findIndex(stable => stable.members.includes('p0'))]++;
    if (stableOf(stables, 'p0') === stableOf(stables, 'p1')) together++;
  }
  for (const count of firstIn) assert.ok(Math.abs(count / runs - 1 / 8) < 0.02, `first joiner by stable: ${firstIn}`);
  assert.ok(Math.abs(together / runs - 1 / 15) < 0.015, `first two together ${together / runs}`);
});

test('stables: plurality wins, a tie goes to the captain (else the first choice voted), and a vote settles once it cannot change', () => {
  assert.equal(leading([]), null);
  assert.equal(leading([vote('a', 'x'), vote('b', 'y'), vote('c', 'y')]).key, 'y');
  assert.equal(leading([vote('a', 'x'), vote('b', 'y')]).key, 'x', 'a tie goes to the choice voted first');
  assert.deepEqual(ranked([vote('a', 'x'), vote('b', 'y'), vote('c', 'y'), vote('d', 'z')]).map(item => item.key), ['y', 'x', 'z']);
  // The captain breaks a tie when their choice is one of the tied ones, never against a plurality.
  assert.equal(leading([vote('a', 'x'), vote('b', 'y')], 'b').key, 'y', 'a tie goes to the captain');
  assert.equal(leading([vote('a', 'x'), vote('b', 'y'), vote('c', 'z')], 'c').key, 'z');
  assert.equal(leading([vote('a', 'x'), vote('b', 'x'), vote('c', 'y')], 'c').key, 'x', 'the captain cannot outvote a plurality');
  assert.equal(leading([vote('a', 'x'), vote('b', 'y'), vote('c', 'y'), vote('d', 'x')], 'z').key, 'x', 'an absent captain: the first vote');
  assert.deepEqual(ranked([vote('a', 'x'), vote('b', 'y'), vote('c', 'z')], 'b').map(item => item.key), ['y', 'x', 'z']);
  assert.equal(captainOf({members:['p4', 'p1']}), 'p4', 'the captain is the first member of the random draw');
  // Four present: one vote is not settled; three for one choice is a majority; four different votes are all in.
  assert.equal(settled([], 4), false);
  assert.equal(settled([vote('a', 'x')], 4), false);
  assert.equal(settled([vote('a', 'x'), vote('b', 'x')], 4), false, 'half is not more than half');
  assert.equal(settled([vote('a', 'x'), vote('b', 'x'), vote('c', 'x')], 4), true);
  assert.equal(settled([vote('a', 'x'), vote('b', 'y'), vote('c', 'z'), vote('d', 'w')], 4), true);
  // Away members do not count, so one present member settles their stable alone.
  assert.equal(settled([vote('a', 'x')], 1), true);
  assert.equal(settled([vote('a', 'x')], 0), true);
});

let counter = 0;
const host = {role:'host'};
const as = id => ({role:'player', playerId:id});
const command = (state, type, extra = {}) => ({gameId:state.gameId, turnId:state.turnId, actionId:'st' + (++counter), type, ...extra});
function send(state, actor, type, extra = {}) {
  const result = act(state, actor, command(state, type, extra));
  assert.equal(result.ok, true, result.error?.message);
  return result.state;
}
function started(count, matchType) {
  let state = createGame({gameId:'cheer-test', players:people(count), seed:99, matchType, house:FULL_HOUSE});
  while (state.phase === 'pick') state = send(state, host, 'timeout');
  if (state.phase === 'rolloff') state = send(state, host, 'begin');
  return state;
}
function lockAll(state) {
  for (const id of roundPending(state)) {
    const me = publicView(state, id).me;
    const targetId = me.targets[0];
    state = send(state, as(id), 'attack', {targetId, moveId:me.moves[targetId].find(item => item.ok).id});
  }
  return state;
}

test('crowd: the favourite gets one momentum when the round plays, stays private until then, and a tie gives nothing', () => {
  const plain = started(4, 'battle-royal');
  assert.equal(plain.phase, 'round');
  const favourite = plain.players[2].id;
  // The crowd does not move the step on, and nobody's view shows it before the round plays.
  const cheered = send(plain, host, 'crowd', {playerId:favourite, cheers:3});
  assert.equal(cheered.turnId, plain.turnId);
  assert.equal(cheered.phase, 'round');
  for (const player of plain.players) assert.doesNotMatch(JSON.stringify(publicView(cheered, player.id)), /"crowd"/);
  assert.doesNotMatch(JSON.stringify(publicView(cheered)), /"crowd"/);
  const before = playerById(cheered, favourite).momentum;
  const withCrowd = lockAll(cheered);
  const without = lockAll(plain);
  const pop = withCrowd.lastTurn.events.find(event => event.type === 'crowd');
  assert.ok(pop, 'the round shows the crowd pop');
  assert.deepEqual({playerId:pop.playerId, cheers:pop.cheers}, {playerId:favourite, cheers:3});
  assert.equal(pop.momentum, Math.min(RULES.momentumMax, before + RULES.crowdMomentum));
  assert.equal(without.lastTurn.events.some(event => event.type === 'crowd'), false);
  assert.equal(withCrowd.crowd, null, 'the crowd clears for the next round');
  // A null crowd clears it (the room's tie); a knocked-out or unknown wrestler cannot be the favourite.
  const cleared = send(send(plain, host, 'crowd', {playerId:favourite, cheers:2}), host, 'crowd', {playerId:null, cheers:0});
  assert.equal(cleared.crowd, null);
  assert.equal(act(plain, host, command(plain, 'crowd', {playerId:'nobody', cheers:1})).ok, false);
  assert.equal(act(plain, as(favourite), command(plain, 'crowd', {playerId:favourite, cheers:1})).ok, false, 'only the room sends the crowd');
});

test('crowd: only Battle Royal and Gauntlet rounds have one', () => {
  const standard = started(3, 'standard');
  assert.notEqual(standard.phase, 'round');
  assert.equal(act(standard, host, command(standard, 'crowd', {playerId:standard.players[0].id, cheers:1})).ok, false);
  const gauntlet = started(4, 'gauntlet');
  assert.equal(gauntlet.phase, 'round');
  assert.equal(act(gauntlet, host, command(gauntlet, 'crowd', {playerId:roundPending(gauntlet)[0], cheers:1})).ok, true);
});
