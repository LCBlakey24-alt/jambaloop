import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act, createGame, legalTargets, moveOptions, playerById, publicView, stepTimer} from '../main-event-game.js';
import {mainEventMove} from '../computer-players.js';
import {MOVE_MATCH, MATCH_MOVES} from '../move-match.js';
import {showBeatMs} from '../public/main-event-beats.js';
import {buildStage} from '../public/main-event-view.js';

const host = {role:'host'};
let actionNumber = 0;
const player = id => ({role:'player', playerId:id});
function send(state, actor, type, extra = {}) {
  const result = act(state, actor, {gameId:state.gameId, turnId:state.turnId, actionId:'action-' + (++actionNumber), type, ...extra});
  assert.equal(result.ok, true, result.error?.message);
  return result.state;
}
function start(count = 2, options = {}) {
  let s = createGame({gameId:'move-match', players:Array.from({length:count}, (_,i) => ({id:'p' + i, name:'Guest ' + i})),
    seed:183, ruleset:MOVE_MATCH, reaction:true, ...options});
  while (s.phase === 'pick' || s.phase === 'pack') s = send(s, host, 'timeout');
  if (s.phase === 'rolloff') s = send(s, host, 'begin');
  return s;
}
const strike = (s, a, b, moveId) => send(s, player(a), 'attack', {targetId:b, moveId});
const eventOf = (s, type) => s.lastTurn?.events.find(e => e.type === type);
function shot(s, a, b, id, hit) {
  s.privateRatings[a][id].attack = hit ? 90 : 1;
  s.privateRatings[b][id].defence = 75;
  return strike(s, a, b, id);
}

test('wrestling starts without questions, reactions, or any client-visible ratings', () => {
  const s = start(3);
  assert.equal(s.phase, 'turn');
  assert.equal(s.reaction, false);
  assert.deepEqual(stepTimer(s), {kind:'turn', seconds:20});
  assert.equal(stepTimer(start(2,{pace:'relaxed'})).seconds, 30);
  const a = s.activeId;
  assert.equal(legalTargets(s, a).length, 2, 'triple threats let the player choose either rival');
  const b = legalTargets(s, a)[0];
  const v = publicView(s, a);
  assert.equal(v.ruleset, MOVE_MATCH);
  assert.deepEqual(v.me.moves[b].map(m => m.id), MATCH_MOVES);
  assert.deepEqual(v.me.moves[b].slice(0,3).map(m => m.name), ['Clothesline','Dropkick','Top-rope attack']);
  for (const id of [a,b,null]) {
    const json = JSON.stringify(publicView(s,id));
    assert.doesNotMatch(json, /"(privateRatings|attack|defence|rng|seed|stats|question)"\s*:/);
  }
  for (const from of s.players) for (const to of s.players) if (from.id !== to.id) {
    assert.ok(MATCH_MOVES.slice(0,3).some(id => s.privateRatings[from.id][id].attack > s.privateRatings[to.id][id].defence));
  }
});

test('blocked and tied attacks cost no life; three landed hits unlock both charged moves', () => {
  let s = start();
  const a = s.activeId, b = legalTargets(s,a)[0];
  assert.equal(moveOptions(s,a,b).at(-1).ok, false);
  s.privateRatings[a]['basic-1'].attack = s.privateRatings[b]['basic-1'].defence;
  s = strike(s, a,b,'basic-1');
  assert.equal(eventOf(s,'attack').result, 'blocked');
  assert.equal(playerById(s,b).hp, 5);
  assert.equal(playerById(s,a).momentum, 0);
  s = shot(s,b,a,'basic-1',false);
  for (const id of MATCH_MOVES.slice(0,3)) {
    s = shot(s,a,b,id,true);
    assert.equal(eventOf(s,'attack').damage, 1);
    s = shot(s,b,a,'basic-1',false);
  }
  assert.equal(playerById(s,a).momentum, 3);
  assert.equal(playerById(s,b).momentum, 0, 'taking damage does not earn charge');
  assert.ok(moveOptions(s,a,b).slice(-2).every(m => m.ok));
  const almostGone = structuredClone(s);
  const before = new Map(s.players.map(p => [p.id,p]));
  let sig = shot(s,a,b,'signature',true);
  assert.equal(eventOf(sig,'attack').damage, 2);
  assert.equal(playerById(sig,b).hp, 0);
  assert.equal(eventOf(sig,'knockout').how, 'pin');
  assert.equal(sig.phase, 'finished');
  assert.equal(playerById(sig,a).momentum, 0);
  assert.ok(showBeatMs(sig.lastTurn.events) >= 6000);
  const tv = buildStage(publicView(sig), before, sig.lastTurn.events);
  assert.deepEqual(tv.captions.map(row => row.title).filter(title => /^[123]$/.test(title)), ['1','2','3']);
  playerById(almostGone,b).hp = 5;
  sig = shot(almostGone,a,b,'finisher',true);
  assert.equal(eventOf(sig,'attack').damage, 3);
  assert.equal(playerById(sig,b).hp, 2);
  assert.equal(playerById(sig,a).momentum, 0);
  assert.doesNotMatch(JSON.stringify(publicView(sig,a)), /"(privateRatings|attack|defence|base)"\s*:/);
});

test('Tag Team uses real partners and equal total lives, even with different team sizes', () => {
  let s = start(5, {mode:'tag'});
  const a = s.activeId, wrestler = playerById(s,a);
  const team = s.teams[wrestler.team];
  assert.equal(s.teams[0].startTotal, s.teams[1].startTotal);
  assert.ok(legalTargets(s,a).every(id => !team.members.includes(id)));
  const partnerId = team.members.find(id => id !== a);
  s = send(s, player(a), 'tag', {partnerId});
  assert.equal(playerById(s,partnerId).status, 'in');
  assert.equal(playerById(s,partnerId).momentum, 0);
});

test('Match formats all resolve through the real engine using the public bot view only', () => {
  for (const [count, options] of [[2,{}],[3,{}],[4,{mode:'tag'}],[8,{matchType:'battle-royal'}],[5,{matchType:'tournament'}]]) {
    let s = start(count, options);
    let sawPin = false;
    for (let n = 0; n < 260 && s.phase !== 'finished'; n++) {
      const ready = s.players.map(({id}) => publicView(s,id)).find(v => v.me.canAct);
      if (!ready) { s = send(s, host, 'timeout'); continue; }
      const pick = mainEventMove('hard', ready, null, () => 0.36);
      assert.equal(pick.type,'attack');
      s = strike(s,ready.me.id,pick.targetId,pick.moveId);
      sawPin ||= s.lastTurn.events.some(e => e.type === 'knockout' && e.how === 'pin');
    }
    assert.equal(s.phase, 'finished', JSON.stringify(options));
    assert.ok(sawPin, JSON.stringify(options));
    assert.ok(s.results.length > 0);
  }
});
