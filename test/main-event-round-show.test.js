// Exercise the public TV timeline across a whole round or a change of bout.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act, createGame, currentBout, playerById, publicView} from '../main-event-game.js';
import TT from '../public/main-event-show.js';
import {buildStage} from '../public/main-event-view.js';

function send(state, type, playerId, fields = {}) {
  const actor = playerId ? {role:'player', playerId} : {role:'host'};
  const result = act(state, actor, {gameId:state.gameId, turnId:state.turnId,
    actionId:'step-' + state.revision, type, ...fields});
  assert.ok(result.ok, result.error?.message);
  return result.state;
}

function picked(matchType, count) {
  const players = Array.from({length:count}, (_, i) => ({id:'p' + i, name:'P' + i}));
  let state = createGame({gameId:'round-show', players, matchType, seed:4242});
  while (state.phase === 'pick') state = send(state, 'timeout');
  return state;
}

const snapshot = state => new Map(publicView(state).players.map(p => [p.id, p]));

test('Battle Royal: two hits on one card only announce and animate the knockout on the decisive hit', () => {
  let state = picked('battle-royal', 3);
  // Survive either attack alone, but not both together, regardless of the roll order.
  const damage = id => publicView(state, id).me.moves.p2.find(move => move.id === 'basic-1').damage;
  playerById(state, 'p2').hp = 1 + Math.max(damage('p0'), damage('p1'));
  const before = snapshot(state);
  for (const id of ['p0', 'p1', 'p2']) {
    state = send(state, 'attack', id, {targetId:id === 'p2' ? 'p0' : 'p2', moveId:'basic-1'});
  }
  const view = publicView(state);
  const hits = view.lastTurn.events.filter(e => e.type === 'attack' && e.targetId === 'p2');
  assert.equal(hits.length, 2);
  assert.ok(hits[0].targetHp > 0);
  assert.equal(hits[1].targetHp, 0);
  const S = buildStage(view, before, view.lastTurn.events);
  const i = S.index.get('p2');
  const downs = S.captions.filter(c => c.sub === 'P2 is down!');
  assert.equal(downs.length, 1);
  assert.ok(S.captions.some(c => c.sub.includes('P2 −' + hits[0].damage + ' HP') && c.t0 < downs[0].t0));
  assert.ok(S.cards[i].keys.every(k => k.t >= downs[0].t0 || !k.ko));
  assert.equal(TT.hpAt(S, i, downs[0].t0 - .1), hits[0].targetHp);
  for (const reduced of [false, true]) {
    assert.equal(TT.poseAt(S.cards[i], S.duration, reduced).show, 0, 'eliminated over the top rope');
    assert.equal(TT.hpAt(S, i, S.duration, reduced), 0);
  }
});

test('Tournament: only the new bout is seated, with reset meters, and winners stay visible through the bell', () => {
  let state = picked('tournament', 5);
  const sizes = [];
  for (let step = 0; step < 200 && state.phase !== 'finished'; step++) {
    const before = snapshot(state);
    state = send(state, ['rolloff', 'bout-end'].includes(state.phase) ? 'begin' : 'timeout');
    if (!['rolloff', 'bout-end', 'finished'].includes(state.phase)) continue;
    const view = publicView(state);
    const bout = currentBout(state);
    const S = buildStage(view, before, view.lastTurn.events);
    assert.deepEqual(new Set(S.seatIds), new Set(bout.players));
    if (view.phase === 'rolloff') {
      for (const id of bout.players) {
        const i = S.index.get(id);
        assert.equal(TT.poseAt(S.cards[i], 0).show, 1, 'new bout starts with both cards visible');
        assert.equal(TT.hpAt(S, i, 0), playerById(state, id).maxHp);
        assert.equal(TT.momAt(S, i, 0), 0);
      }
    } else {
      sizes.push(S.cards.length);
      for (const stage of [S, buildStage(view, null, view.lastTurn.events)]) {
        const winner = stage.cards[stage.index.get(bout.winnerId)];
        assert.equal(TT.poseAt(winner, 0).show, 1, 'winner is present for the deciding move');
        assert.equal(TT.poseAt(winner, stage.duration, true).show, 1, 'winner stays in the settled frame');
      }
    }
  }
  assert.equal(state.phase, 'finished');
  assert.deepEqual(sizes, [3, 2, 2]);
});

test('Gauntlet: the opening bell sets entry-order HP immediately and only the first pair enter', () => {
  const rolloff = picked('gauntlet', 8);
  const view = publicView(send(rolloff, 'begin'));
  const S = buildStage(view, snapshot(rolloff), view.lastTurn.events);
  assert.equal(view.players.filter(p => p.status === 'in').length, 2);
  for (const player of view.players) {
    const i = S.index.get(player.id);
    assert.equal(TT.hpAt(S, i, 0), player.hp);
    assert.equal(TT.hpAt(S, i, S.duration), player.hp);
    for (const reduced of [false, true]) {
      assert.equal(TT.poseAt(S.cards[i], S.duration, reduced).show, Number(player.status === 'in'));
    }
  }
});
