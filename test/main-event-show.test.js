// Turnbuckle Tussle: give the TV the same public events a match sends, then
// sample the shared 3D/flat timeline. No rendering device or timers required.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act, createGame, legalTargets, playerById, publicView} from '../main-event-game.js';
import TT from '../public/main-event-show.js';
import {buildStage} from '../public/main-event-view.js';

function defend(reaction, hp = 23) {
  const players = [{id:'a', name:'Ari'}, {id:'b', name:'Blair'}];
  let state = createGame({gameId:'test-ring', players, seed:12345, reaction:true});
  function send(playerId, type, fields = {}) {
    const actor = playerId ? {role:'player', playerId} : {role:'host'};
    const response = act(state, actor, {gameId:state.gameId, turnId:state.turnId,
      actionId:'step-' + state.revision, type, ...fields});
    assert.ok(response.ok, response.error?.message);
    state = response.state;
  }
  while (state.phase === 'pick') send(null, 'timeout');
  send(null, 'begin');
  const a = state.activeId, [b] = legalTargets(state);
  // Set up a late-match position where a reversal can also knock the attacker out.
  Object.assign(playerById(state, a), {hp, momentum:2});
  Object.assign(playerById(state, b), {hp:61, momentum:1});
  send(a, 'attack', {targetId:b, moveId:'basic-1'});
  const pending = publicView(state);
  const before = new Map(pending.players.map(p => [p.id, p]));
  const warning = buildStage(pending, before, pending.lastTurn.events);
  assert.equal(warning.flashes.length, 0, 'no public move hint before defence');
  send(b, 'react', reaction);
  const view = publicView(state);
  const S = buildStage(view, before, view.lastTurn.events);
  return {S, a:S.index.get(a), b:S.index.get(b), event:view.lastTurn.events[0], view};
}

test('a successful counter knocks the attacker back, with no damage or false momentum for the defender', () => {
  for (const start of [23, 3]) {
    const {S, a, b, event, view} = defend({reaction:'counter', cls:'strike'}, start);
    assert.equal(event.result, 'reversed');
    const contact = S.flashes.find(f => f.word === 'COUNTER!');
    assert.ok(contact);
    assert.equal(TT.hpAt(S, a, 0), start, 'the plate never jumps to full HP at the start of a turn');
    assert.equal(TT.hpAt(S, a, contact.t + .6), event.attackerHp);
    assert.equal(TT.hpAt(S, b, contact.t + .6), 61);
    assert.ok(S.cards[a].keys.some(k => k.hit > 0));
    assert.ok(S.cards[b].keys.every(k => k.hit === 0));
    assert.ok(S.mom.every(m => m.n === (m.card === a ? 2 : 1)));
    for (const reduced of [false, true]) {
      assert.equal(TT.poseAt(S.cards[a], S.duration, reduced).ko, Number(event.attackerHp === 0));
      assert.equal(TT.poseAt(S.cards[b], S.duration, reduced).ko, 0);
    }
    const restored = buildStage(view, null, view.lastTurn.events);
    assert.equal(restored.flashes.length, 0, 'a reconnect never replays the hit');
    assert.equal(TT.hpAt(restored, a, 0), event.attackerHp);
  }
});

test('brace and wrong counter use the exact resolved damage from the server', () => {
  for (const reaction of [{reaction:'brace'}, {reaction:'counter', cls:'aerial'}]) {
    const {S, a, b, event} = defend(reaction);
    const brace = reaction.reaction === 'brace';
    assert.equal(S.flashes.filter(f => f.word === 'BRACE!').length, Number(brace));
    assert.equal(event.result, 'hit');
    const impact = S.flashes.at(-1).t;
    assert.equal(TT.hpAt(S, b, impact + .6), event.targetHp);
    assert.equal(TT.hpAt(S, a, impact + .6), event.attackerHp);
  }
});

test('all named moves leave defeated cards face up and dimmed in motion and in the reduced-motion still', () => {
  for (const fighter of Object.values(TT.WRESTLERS)) for (const moveObj of fighter.moves) {
    const B = TT.createStage('tag', {sc:.72});
    const a = B.wrestler(fighter.id, 'foil', {base:{x:1.5}});
    const b = B.wrestler(fighter.id === 'dot-dynamo' ? 'sir-scone' : 'dot-dynamo', 'standard', {base:{x:-1.5}});
    B.hpSet(b, 0, 1);
    TT.perform(B, a, b, .25, {moveObj, dmg:10, ko:true});
    const S = B.finish();
    for (const reduced of [false, true]) {
      const pose = TT.poseAt(S.cards[b], S.duration, reduced);
      assert.equal(pose.ko, 1, moveObj.name);
      assert.equal(pose.hit, 0, moveObj.name);
      assert.ok(Math.sin(pose.spinX) < -.99 && pose.cy < .05, moveObj.name + ' lands face up on the canvas');
      assert.equal(TT.hpAt(S, b, S.duration, reduced), 0);
      assert.equal(TT.momAt(S, b, S.duration), 0, 'no momentum awarded after a knockout');
    }
  }
});

test('the contact hold is local to the two fighters and ends within the original timeline', () => {
  const {S, a, b} = defend({reaction:'counter', cls:'strike'});
  const t = S.flashes[0].t;
  assert.ok(TT.sweepAt(S, b, t - .1) > 0);
  assert.equal(TT.sweepAt(S, a, t - .1), -1);
  for (const card of S.cards) {
    assert.deepEqual(TT.poseAt(card, t + .04), TT.poseAt(card, t + .09));
    assert.notDeepEqual(TT.poseAt(card, t + .04), TT.poseAt(card, t + .48));
    assert.equal(TT.poseAt(card, S.duration).x, card.base.x);
  }
  assert.equal(TT.sweepAt(S, b, S.duration), -1);
  assert.deepEqual(TT.shakeAt(S, t + .05, true), {x:0, y:0});
});
