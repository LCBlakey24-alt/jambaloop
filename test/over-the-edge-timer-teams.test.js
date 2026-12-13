// Over the Edge, second pass (13 December 2026): the drop timer that stops an idle dropper holding the game, and
// the Teams setting (pooled-by-share team counters, a rotating team dropper, team scores).
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {EDGE_DEFAULT_CHUTE, advanceEdge, countersFor, edgeAdvanceRefusal, expireEdge, publicEdge, startEdge, submitEdge} from '../edge-room.js';
import {teamAssignments} from '../public/team-play.js';
import {phaseTimerField} from '../public/play-controls.js';

function table(size, {teams = 0, seed = 'timer-teams-seed', count = 6, difficulty = 'easy', phaseTimers} = {}) {
  const now = Date.now();
  const room = {mode: 'edge', game: 1, phase: 'lobby', category: 'mixed', includeChristmas: false, seen: new Set(), count,
    questionDifficulty: difficulty, players: new Map(), lastSeen: new Map(), liveConnections: new Map(), waiting: new Map(),
    host: 'host', pausedAt: 0, ends: 0, index: 0, clockVersion: 0, playStyle: teams ? 'teams' : 'individual', teams: [], phaseTimers};
  for (let i = 0; i < size; i++) { room.players.set('k' + i, {id: 'p' + i, name: 'Player ' + i, score: 0, wins: 0}); room.lastSeen.set('k' + i, now); }
  if (teams) {
    const allocation = teamAssignments(room.players, 'edge', 'teams', teams);
    room.teams = allocation.groups;
    for (const [key, player] of room.players) player.team = allocation.ids.get(key);
  }
  const publish = () => {};
  startEdge(room, publish, {seed});
  const party = room.party;
  const submit = (key, data) => submitEdge(room, key, {game: room.game, index: room.index, ...data}, publish);
  const answer = (key, right = true) => submit(key, {action: 'answer', option: right ? party.question.correct : (party.question.correct + 1) % party.question.options.length});
  let ids = 0;
  const drop = (key, chute = 1, extra = {}) => submit(key, {action: 'drop', chute, drop: party.dropIndex, dropId: 'tdrop-' + (++ids), ...extra});
  const go = () => advanceEdge(room, publish);
  const skip = () => { if (room.phase === 'edge-watch') go(); };
  const expire = () => { room.ends = Date.now() - 1; expireEdge(room, publish); };
  const away = key => room.lastSeen.set(key, Date.now() - 60_000);
  const stop = () => { clearTimeout(room.edgeTimer); clearTimeout(room.deadline); };
  return {room, party, publish, submit, answer, drop, go, skip, expire, away, stop};
}

// ---------- The drop timer ----------

test('the drop timer is a 20-second phase setting, on by default, and opens the room clock for each drop', () => {
  const field = phaseTimerField('edge', 'edge-drop');
  assert.equal(field.id, 'drop');
  assert.equal(field.seconds, 20);
  assert.equal(field.optional, false, 'it is the game’s own clock, not an optional extra');
  const t = table(2);
  const {room, party} = t;
  t.answer('k0'); t.answer('k1');
  const before = Date.now();
  t.go();
  assert.equal(room.phase, 'edge-drop');
  assert.ok(room.ends >= before + 20_000 && room.ends <= Date.now() + 20_000, 'twenty seconds from now');
  assert.ok(room.deadline, 'and armed');
  const view = publicEdge(room, party.dropper);
  assert.deepEqual(view.dropClock, {autoChute: EDGE_DEFAULT_CHUTE, seconds: 20});
  assert.deepEqual(publicEdge(room, 'host').dropClock, view.dropClock, 'the TV shows the same countdown');
  assert.match(edgeAdvanceRefusal(room), /drop timer/);
  t.stop();
});

test('when the timer runs out the server drops once for an idle dropper, down chute 2 and later their own last chute', () => {
  const t = table(2);
  const {room, party} = t;
  t.answer('k0'); t.answer('k1');
  t.go();
  const idle = party.dropper;
  const index = party.dropIndex;
  t.expire();
  assert.equal(room.phase, 'edge-watch');
  assert.equal(party.dropIndex, index + 1);
  assert.equal(party.last.key, idle);
  assert.equal(party.last.chute, EDGE_DEFAULT_CHUTE);
  assert.equal(party.last.auto, true);
  assert.equal(room.ends, 0, 'the clock stops with the drop');
  assert.equal(publicEdge(room, 'host').replay.auto, true, 'the TV says time ran out');
  // A second expiry, or the phone's late tap, never drops again.
  expireEdge(room, t.publish);
  assert.equal(party.dropIndex, index + 1);
  const late = t.drop(idle, 4, {drop: index});
  assert.equal(late[0], 409);
  assert.match(late[1], /Time ran out/);
  assert.equal(party.dropIndex, index + 1);
  t.skip();
  // The next player chooses chute 4 themselves; next round, when their own timer runs out, chute 4 is used again.
  const chooser = party.dropper;
  assert.notEqual(chooser, idle);
  assert.ok(room.ends > Date.now() + 19_000, 'the timer starts afresh for every drop');
  assert.deepEqual(t.drop(chooser, 4), [204]);
  t.skip();
  assert.equal(room.phase, 'edge-question');
  t.answer('k0'); t.answer('k1');
  t.go();
  while (party.dropper !== chooser) { t.drop(party.dropper, 1); t.skip(); }
  assert.equal(publicEdge(room, chooser).dropClock.autoChute, 4);
  t.expire();
  assert.equal(party.last.chute, 4);
  assert.equal(party.last.auto, true);
  t.stop();
});

test('a dropper who drops in time is never dropped for again; the clock resets for their second counter', async () => {
  const t = table(2, {difficulty: 'hard'});
  const {room, party} = t;
  assert.equal(countersFor(party.question), 2);
  t.answer('k0'); t.answer('k1', false);
  t.go();
  assert.equal(party.dropper, 'k0');
  assert.deepEqual(t.drop('k0', 3), [204]);
  const after = party.dropIndex;
  expireEdge(room, t.publish);
  assert.equal(party.dropIndex, after, 'the stopped clock cannot drop');
  const version = room.clockVersion;
  t.skip();
  assert.equal(room.phase, 'edge-drop');
  assert.equal(party.dropper, 'k0', 'their second counter');
  assert.ok(room.clockVersion > version, 'a new clock for the new drop');
  assert.ok(room.ends > Date.now() + 19_000);
  // The real timer (shortened for the test) fires by itself, exactly once.
  process.env.EDGE_DROP_SCALE = '0.005';
  try {
    // Drop the second counter, then let the next round's drop time out on the shortened clock.
    assert.deepEqual(t.drop('k0', 1), [204]);
    t.skip();
    assert.equal(room.phase, 'edge-question');
    t.answer('k0', false); t.answer('k1');
    t.go();
    assert.equal(room.phase, 'edge-drop');
    assert.ok(room.ends - Date.now() <= 150, 'shortened clock');
    const index = party.dropIndex;
    await new Promise(resolve => setTimeout(resolve, 400));
    assert.equal(party.dropIndex, index + 1, 'the timer dropped by itself');
    assert.equal(party.last.auto, true);
    assert.equal(room.phase, 'edge-watch');
  } finally { delete process.env.EDGE_DROP_SCALE; t.stop(); }
});

test('an away dropper is not dropped for: the timer moves their drop to the end, then keeps their counters', () => {
  const t = table(3);
  const {room, party} = t;
  for (const key of ['k0', 'k1', 'k2']) t.answer(key);
  t.go();
  const gone = party.dropper;
  t.away(gone);
  const score = room.players.get(gone).score;
  t.expire();
  assert.equal(room.phase, 'edge-drop', 'nothing dropped; the next player is up');
  assert.notEqual(party.dropper, gone);
  assert.equal(party.order.at(-1), gone);
  assert.equal(party.dropIndex, 0);
  while (party.dropper !== gone) { t.drop(party.dropper, 2); t.skip(); }
  t.expire();
  assert.equal(room.phase, 'edge-question', 'their counters wait for next round');
  assert.equal(party.carry.get(gone), 1);
  assert.equal(room.players.get(gone).score, score);
  t.stop();
});

test('a paused clock never drops, and the host can switch the drop timer off', () => {
  const t = table(2);
  const {room, party} = t;
  t.answer('k0'); t.answer('k1');
  t.go();
  room.pausedAt = Date.now();
  room.ends = Date.now() - 1;
  expireEdge(room, t.publish);
  assert.equal(room.phase, 'edge-drop', 'paused');
  assert.equal(party.dropIndex, 0);
  t.stop();
  const off = table(2, {phaseTimers: {drop: 0}});
  off.answer('k0'); off.answer('k1');
  off.go();
  assert.equal(off.room.phase, 'edge-drop');
  assert.equal(off.room.ends, 0);
  assert.equal(publicEdge(off.room, 'host').dropClock, undefined);
  assert.match(edgeAdvanceRefusal(off.room), /Let them drop later/);
  off.stop();
});

// ---------- Teams ----------

test('Teams: half a team right earns 1 counter, all of it 2 (doubled at Hard), and teams drop in rotating order', () => {
  const t = table(9, {teams: 3});
  const {room, party} = t;
  assert.equal(party.squads.length, 3);
  assert.deepEqual(party.squads.map(squad => squad.keys.length), [3, 3, 3]);
  // Team 0 (k0 k3 k6): all right. Team 1 (k1 k4 k7): two of three. Team 2 (k2 k5 k8): one of three.
  const right = new Set(['k0', 'k3', 'k6', 'k1', 'k4', 'k2']);
  for (const key of room.players.keys()) t.answer(key, right.has(key));
  assert.equal(room.phase, 'edge-reveal');
  assert.deepEqual(party.teamResults.map(row => [row.id, row.right, row.here, row.counters]), [[0, 3, 3, 2], [1, 2, 3, 1], [2, 1, 3, 0]]);
  assert.deepEqual(party.order, ['team:0', 'team:1']);
  const phone = publicEdge(room, 'k4');
  assert.equal(phone.teamPlay, true);
  assert.equal(phone.yourTeam.id, 1);
  assert.equal(phone.yourTeam.name, room.teams[1].name);
  assert.ok(phone.order.every(row => row.isTeam));
  assert.doesNotMatch(JSON.stringify(phone), /"keys"|"k\d"/, 'player keys never leave the server');
  // Hard questions double it.
  assert.equal(countersFor({difficulty: 5}) * 2, 4);
  t.go();
  // Team 0's two counters go to two different members, in turn.
  assert.equal(party.dropper, 'k0');
  assert.equal(t.drop('k3', 1)[0], 403, 'a teammate waits for their turn');
  assert.match(t.drop('k3', 1)[1], /teammate/);
  assert.deepEqual(t.drop('k0', 1), [204]);
  t.skip();
  assert.equal(party.dropper, 'k3', 'the next member drops the next counter');
  assert.deepEqual(t.drop('k3', 2), [204]);
  t.skip();
  assert.equal(party.dropper, 'k1', 'then Team 1');
  t.drop('k1', 3); t.skip();
  assert.equal(room.phase, 'edge-question');
  // Next round starts one team later, and each team's rotation carries on where it left off.
  for (const key of room.players.keys()) t.answer(key, true);
  assert.deepEqual(party.order, ['team:1', 'team:2', 'team:0']);
  t.go();
  assert.equal(party.dropper, 'k4');
  t.stop();
});

test('Teams: points belong to the team, every member carries them, and the team with most points wins', () => {
  const t = table(6, {teams: 2, count: 6});
  const {room, party} = t;
  let guard = 0;
  while (room.phase !== 'finished' && guard++ < 400) {
    if (room.phase === 'edge-question') { for (const key of room.players.keys()) t.answer(key, true); continue; }
    if (room.phase === 'edge-reveal') { t.go(); continue; }
    if (room.phase === 'edge-drop') {
      const squad = party.squads.find(entry => entry.keys.includes(party.dropper));
      const before = squad.points;
      t.drop(party.dropper, 1 + (party.dropIndex % 4));
      assert.equal(squad.points - before, party.last.points);
      for (const key of squad.keys) assert.equal(room.players.get(key).score, squad.points);
      assert.equal(room.teams.find(team => team.id === squad.id).score, squad.points, 'the room’s team record carries it');
      t.skip();
    }
  }
  assert.equal(room.phase, 'finished');
  const view = publicEdge(room, 'k1');
  const best = Math.max(...view.teams.map(row => row.points));
  assert.deepEqual(view.winnerTeams, view.teams.filter(row => row.points === best).map(row => row.id));
  const winners = party.squads.filter(squad => view.winnerTeams.includes(squad.id)).flatMap(squad => squad.keys.map(key => room.players.get(key).id));
  assert.deepEqual(view.winners.sort(), winners.sort());
  assert.ok(party.squads.every(squad => squad.dropped > 0), 'both teams dropped');
  t.stop();
});

test('Teams: an away member is skipped, a teammate takes an away dropper’s turn, and a wholly away team keeps its counters', () => {
  const t = table(6, {teams: 2});
  const {room, party} = t;
  // Team 0 is k0 k2 k4. k0 has gone: their teammates still count, and the rotation skips them.
  t.away('k0');
  for (const key of room.players.keys()) if (key !== 'k0') t.answer(key, true);
  assert.equal(room.phase, 'edge-reveal', 'an away phone is not waited for');
  assert.deepEqual(party.teamResults.map(row => [row.right, row.here]), [[2, 2], [3, 3]], 'the away member is not counted');
  t.go();
  assert.equal(party.order[0], 'team:0');
  assert.equal(party.dropper, 'k2', 'k0 is away, so k2 drops');
  // k2 goes quiet mid-turn: the host passes the drop to a connected teammate.
  t.away('k2');
  const view = publicEdge(room, 'host');
  assert.equal(view.canLater, true);
  assert.equal(view.laterTo, 'Player 4');
  assert.deepEqual(t.submit('host', {action: 'later', drop: party.dropIndex}), [204]);
  assert.equal(party.dropper, 'k4');
  assert.equal(room.phase, 'edge-drop');
  // k4 stays idle: the timer drops for the team.
  t.expire();
  assert.equal(party.last.auto, true);
  assert.equal(party.last.key, 'k4');
  // Now the whole of team 0 is away when its second counter comes round: the timer moves it to the end, then keeps it.
  t.away('k4');
  t.skip();
  assert.equal(party.dropper, 'k0', 'nobody connected: the member whose turn it is');
  t.expire();
  assert.equal(party.order.at(-1), 'team:0');
  while (party.order[party.turn] !== 'team:0') { t.drop(party.dropper, 1); t.skip(); }
  t.expire();
  assert.equal(room.phase, 'edge-question');
  assert.equal(party.carry.get('team:0'), 1);
  t.stop();
});
