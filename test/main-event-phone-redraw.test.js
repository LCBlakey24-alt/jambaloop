// Turnbuckle Tussle · Main Event: a phone is rebuilt only when what it shows changes (17 December 2026). In CI the
// match-type browser check timed out tapping a phone's move button that kept being replaced. Two causes are covered:
// every update carried a send-time clock (serverNow), so screens rebuilt for updates that changed nothing; and in a
// Battle Royal or Gauntlet round every other wrestler's lock-in rebuilt the buttons of the phones still choosing.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act, createGame, publicView, roundPending} from '../main-event-game.js';
import {DEFAULT_MAIN_EVENT_RULES, publicMainEvent} from '../main-event-room.js';
import {mainEventPhoneKey} from '../public/main-event-view.js';
import {FULL_HOUSE} from '../scripts/main-event-sim.mjs';

let counter = 0;
const host = {role:'host'};
const as = id => ({role:'player', playerId:id});
function send(state, actor, type, extra = {}) {
  const result = act(state, actor, {gameId:state.gameId, turnId:state.turnId, actionId:'r' + (++counter), type, ...extra});
  assert.equal(result.ok, true, result.error?.message);
  return result.state;
}
function started(count, matchType) {
  let state = createGame({gameId:'redraw', players:Array.from({length:count}, (_, n) => ({id:'p' + n, name:'P' + n})), seed:77,
    matchType, house:FULL_HOUSE});
  while (state.phase === 'pick') state = send(state, host, 'timeout');
  if (state.phase === 'rolloff') state = send(state, host, 'begin');
  return state;
}
function lockIn(state, id) {
  const me = publicView(state, id).me;
  const targetId = me.targets[0];
  return send(state, as(id), 'attack', {targetId, moveId:me.moves[targetId].find(move => move.ok).id});
}
/** The room state a phone receives, as app.js holds it. */
const phoneState = (state, id, extra = {}) => ({mode:'slamdeck', game:'g1', phase:'main-event', isCaptain:false,
  mainEvent:{...publicView(state, id), stepAt:1000, showUntil:1000, deadline:9000, ...extra}});
const ctx = (now = 2000) => ({host:false, canControl:false, now, icons:() => '', escape:value => String(value)});

test('the room projection carries no send-time clock: the same match gives the same update at any moment', () => {
  const state = started(3, 'standard');
  const keys = new Map([['tv', {id:'tv'}], ['k0', {id:'p0', name:'P0'}], ['k1', {id:'p1', name:'P1'}], ['k2', {id:'p2', name:'P2'}]]);
  const room = {mode:'slamdeck', slamFormat:'main-event', host:'tv', waiting:new Set(), mainEventRules:DEFAULT_MAIN_EVENT_RULES,
    players:new Map([...keys].filter(([key]) => key !== 'tv')), lastSeen:new Map([...keys.keys()].map(key => [key, 5000])),
    liveConnections:new Map(), mainEvent:{state, turnId:state.turnId, stepAt:4000, showUntil:4500, deadline:9000}};
  for (const key of ['tv', 'k0']) {
    const early = publicMainEvent(room, key, 6000);
    const later = publicMainEvent(room, key, 6400);
    assert.equal('serverNow' in early, false, 'no serverNow field');
    assert.deepEqual(later, early, key + ': an update with nothing new is identical');
  }
});

test('Battle Royal: another wrestler locking in does not change a choosing phone, its own lock-in does', () => {
  let state = started(4, 'battle-royal');
  assert.equal(state.phase, 'round');
  assert.deepEqual([...roundPending(state)].sort(), ['p0', 'p1', 'p2', 'p3']);
  const revision = state.revision;
  const before = mainEventPhoneKey(phoneState(state, 'p0'), ctx());
  assert.match(before, /data-action="me-target"/, 'p0 is choosing a target');
  state = lockIn(state, 'p1');
  state = lockIn(state, 'p2');
  const after = phoneState(state, 'p0');
  assert.notEqual(after.mainEvent.revision, revision, 'the match did move on');
  assert.deepEqual(after.mainEvent.lockedIn.sort(), ['p1', 'p2']);
  assert.equal(mainEventPhoneKey(after, ctx()), before, 'two lock-ins elsewhere leave the choosing phone as it was');
  // Somebody else dropping their connection is for the TV, not this phone.
  const away = {...after, mainEvent:{...after.mainEvent, players:after.mainEvent.players.map(p => p.id === 'p3' ? {...p, away:true} : p)}};
  assert.equal(mainEventPhoneKey(away, ctx()), before);
  // The phone's clock ticks in place; it is not a reason to rebuild.
  assert.equal(mainEventPhoneKey(after, ctx(5000)), before);
  // A phone that has locked in shows the count it is waiting for, so its own lock-in and the next ones change it.
  const locked = lockIn(state, 'p0');
  const mine = mainEventPhoneKey(phoneState(locked, 'p0'), ctx());
  assert.notEqual(mine, before);
  assert.match(mine, /Waiting for 1 more/);
});

test('Standard match: the step on screen is in the key, so a send always uses the turn being shown', () => {
  const state = started(3, 'standard');
  const watcher = ['p0', 'p1', 'p2'].find(id => id !== state.activeId);
  const now = mainEventPhoneKey(phoneState(state, watcher), ctx());
  const next = send(state, host, 'timeout');
  assert.notEqual(next.turnId, state.turnId);
  assert.notEqual(mainEventPhoneKey(phoneState(next, watcher), ctx()), now);
  assert.equal(mainEventPhoneKey(phoneState(state, watcher), {...ctx(), host:true}), undefined, 'the TV is compared as before');
});
