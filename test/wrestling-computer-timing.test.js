import assert from 'node:assert/strict';
import {test} from 'node:test';
import {planComputers} from '../computer-room.js';
import * as main from '../main-event-game.js';
import * as slam from '../slam-deck-game.js';

const now = 100_000;
const player = id => ({id, name: 'Player ' + id});
const bot = id => ['computer:' + id, {...player(id), computer: {level: 'hard'}}];
const human = id => ['human:' + id, player(id)];
const roomWith = (entries, settings) => ({
  mode: 'slamdeck', game: 1, players: new Map(entries), host: 'tv',
  waiting: new Set(), lastSeen: new Map(), computerSeed: 7, ...settings,
});

function plan(room, at = now) {
  planComputers(room, {}, at);
  clearTimeout(room.computerTimer);
  room.computerTimer = undefined;
  return room.computerPlans;
}

function mainState(entries, options = {}) {
  let counter = 0;
  let state = main.createGame({gameId: 'main-event-pace', players: entries.map(([, value]) => value), seed: 4242, ...options});
  const step = (type, actor = {role: 'host'}, extra = {}) => {
    const result = main.act(state, actor, {gameId: state.gameId, turnId: state.turnId, actionId: 'step-' + ++counter, type, ...extra});
    assert.equal(result.ok, true, result.error?.message);
    state = result.state;
  };
  while (state.phase === 'pick') step('timeout');
  if (state.phase === 'rolloff') step('begin');
  return {state, step, get next() { return state; }};
}

test('Main Event turns wait six to eight seconds after the TV beat without replacing a pending plan', () => {
  const entries = [bot('a'), bot('b')];
  const {state} = mainState(entries);
  assert.equal(state.phase, 'turn');
  const showUntil = now + 2500;
  const room = roomWith(entries, {phase: 'main-event', slamFormat: 'main-event', mainEvent: {state, showUntil, deadline: showUntil + 15_000}});
  const first = plan(room).get('computer:' + state.activeId);
  assert.ok(first.due >= showUntil + 6000 && first.due <= showUntil + 8000);
  assert.equal(plan(room, now + 1000).get('computer:' + state.activeId), first);
  assert.equal(room.computerPlans.size, 1);
});

test('Main Event Battle Royal bots lock in within one shared window and leave the human decision untouched', () => {
  const entries = [bot('a'), bot('b'), human('c')];
  const {state} = mainState(entries, {matchType: 'battle-royal'});
  assert.equal(state.phase, 'round');
  const showUntil = now + 2500;
  const room = roomWith(entries, {phase: 'main-event', slamFormat: 'main-event', mainEvent: {state, showUntil, deadline: showUntil + 20_000}});
  const plans = plan(room);
  assert.equal(plans.size, 2);
  assert.ok(!plans.has('human:c'));
  for (const {due} of plans.values()) assert.ok(due >= showUntil + 6000 && due <= showUntil + 8000);
});

test('Main Event reactions still have time before the short reaction deadline', () => {
  const entries = [bot('a'), bot('b')];
  const match = mainState(entries, {reaction: true});
  const view = main.publicView(match.state, match.state.activeId);
  const targetId = view.me.targets[0];
  const moveId = view.me.moves[targetId].find(item => item.ok).id;
  match.step('attack', {role: 'player', playerId: match.state.activeId}, {targetId, moveId});
  const state = match.next;
  assert.equal(state.phase, 'reaction');
  const showUntil = now + 1000;
  const deadline = showUntil + 4000;
  const room = roomWith(entries, {phase: 'main-event', slamFormat: 'main-event', mainEvent: {state, showUntil, deadline}});
  const {due} = plan(room).get('computer:' + targetId);
  assert.ok(due > showUntil && due <= deadline - 300 && due < showUntil + 6000);
});

test('Card Grab bot waits on the bell and still acts before shorter standard choice and Signature clocks', () => {
  const entries = [bot('a'), human('b')];
  const question = {prompt: 'What colour is grass?', options: ['Green', 'Blue'], correct: 0};
  const origin = slam.createGame({gameId: 'card-grab-pace', players: entries.map(([, value]) => value)}, {now, randomInt: () => 0});
  const state = slam.advance(origin, origin.deadline, {drawQuestion: () => question}).state;
  const at = state.phaseStarted;
  const room = roomWith(entries, {phase: 'slam', slamFormat: 'classic', slam: state});
  const due = plan(room, at).get('computer:a').due;
  assert.ok(due >= at + 6000 && due <= state.deadline - 300);
  for (const [phase, duration] of [['choose', 6000], ['signature', 5000]]) {
    room.slam = {...state, phase, chooserId: 'a', eligible: ['a'], deadline: at + duration};
    assert.equal(plan(room, at).get('computer:a').due, room.slam.deadline - 300);
    assert.ok(!room.computerPlans.has('human:b'));
  }
});
