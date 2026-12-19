// Turnbuckle Tussle · Main Event big groups through the real server (19 December 2026): up to thirty players in eight
// stables. The capacity, the random stable draw, private votes that settle by majority, the clock playing a stable's
// leading vote, the crowd's cheers, Tournament ringside calls by stable, a sealed handover mid-vote, computer players
// inside stables, and every member taking their stable's place. Record: docs/BIG_GROUPS_TURNBUCKLE_2026-12-19.md.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as pause} from 'node:timers/promises';
import {test} from 'node:test';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';

const secret = 'main-event-big-group-test-key';
const sealKey = sealingKey(secret);
const base = {mode:'slamdeck', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual', slamFormat:'main-event'};
const rules = (extra = {}) => ({mode:'free-for-all', teamFormat:'two-teams', selection:'pick', reaction:false, pace:'standard',
  openAllTogether:false, announcer:false, bell:false, ...extra});
const names = count => Array.from({length:count}, (_, index) => 'Player ' + (index + 1));

async function startServer(t, env = {}) {
  const child = spawn(process.execPath, ['server.js'], {cwd:new URL('..', import.meta.url).pathname,
    env:{...process.env, PORT:'0', PUBLIC_URL:'', ROOM_SEAL_KEY:secret, ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:'',
      MAIN_EVENT_TIME_SCALE:'0.05', COMPUTER_TIME_SCALE:'0.05', ...env},
    stdio:['ignore', 'pipe', 'pipe']});
  let errors = '';
  let output = '';
  child.stderr.on('data', chunk => { errors += String(chunk); });
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => { throw new Error('test server exited ' + status + ': ' + errors); })]);
  child.stdout.on('data', chunk => { output += String(chunk); });
  const origin = String(line).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin, errors);
  let stopping;
  const stop = () => stopping ??= (async () => {
    if (child.exitCode !== null) return;
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  })();
  t.after(stop);
  async function api(path, key, body, status = body === undefined ? 200 : 204) {
    const response = await fetch(origin + '/api/rooms' + path, {
      method:body === undefined ? 'GET' : 'POST', headers:{'content-type':'application/json', ...(key && {'x-game-key':key})},
      ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(10000),
    });
    assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
    return status === 204 ? undefined : response.json();
  }
  return {origin, api, stop, errors:() => errors, logs:() => output + errors};
}

async function makeRoom(server, settings = {}, count = 30) {
  const {api} = server;
  const {code, host} = await api('', undefined, {...base, mainEventRules:rules(), ...settings}, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of names(count)) keys.push((await api(path + '/join', undefined, {name}, 201)).key);
  const state = (key = host) => api(path, key);
  const advance = (key, at, status = 204) => api(path + '/advance', key, {game:at.game, phase:at.phase, index:at.index}, status);
  return {code, path, host, keys, state, advance, api, server};
}

async function until(read, predicate, message, ms = 20000) {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = await read();
    if (predicate(value)) return value;
    if (Date.now() > deadline) assert.fail(message + ' (last phase ' + value?.mainEvent?.phase + ')');
    await pause(40);
  }
}

let sequence = 0;
const command = (s, type, extra = {}) => ({game:s.game, gameId:s.mainEvent.gameId, turnId:s.mainEvent.turnId,
  actionId:'big-' + (++sequence), type, ...extra});

/** No screen carries a key, a voter's identity next to a choice, or another member's vote. */
function assertPrivate(s, keys, personId) {
  const text = JSON.stringify(s);
  for (const key of keys) assert.ok(!text.includes(key), 'a session credential must not be in a snapshot');
  const view = s.mainEvent;
  if (!view) return;
  assert.doesNotMatch(text, /"voterId"|"bySeat"|"fields"/, 'ballots never leave the server');
  for (const stable of view.stables ?? []) assert.deepEqual(Object.keys(stable).sort(), ['colour', 'counted', 'id', 'members', 'name', 'voted', 'voting']);
  if (!personId) { assert.equal(view.me, undefined, 'the TV has no private controls'); return; }
  if (view.me) assert.equal(view.me.stable.personId, personId, 'a phone sees only its own vote');
}

/** The first legal choice for this phone's stable, as a command, or null when it has nothing to vote on. */
function choiceFor(s) {
  const me = s.mainEvent?.me;
  if (!me) return null;
  if (me.canPick) return command(s, 'pick', {wrestlerId:s.mainEvent.pool.find(item => !item.takenBy).id});
  if (me.canSpin) return command(s, 'spin');
  if (me.canReact) return command(s, 'react', {reaction:'brace'});
  if (me.canAct) {
    const targetId = me.targets[0];
    return command(s, 'attack', {targetId, moveId:me.moves[targetId].find(item => item.ok).id});
  }
  if (me.canCall) {
    const bout = s.mainEvent.bracket.rounds.flatMap(round => round.bouts).find(item => item.id === s.mainEvent.boutId);
    return command(s, 'call', {winnerId:bout.players[0]});
  }
  if (me.canCheer) {
    const standing = s.mainEvent.players.find(player => player.status === 'in');
    return standing ? command(s, 'cheer', {winnerId:standing.id}) : null;
  }
  return null;
}

const personIds = async g => Promise.all(g.keys.map(async key => (await g.state(key)).player?.id));

test('thirty players fill eight stables, a thirty-first is refused, and every match type opens with eight wrestlers', async t => {
  const server = await startServer(t, {MAIN_EVENT_TIME_SCALE:'1'});
  const g = await makeRoom(server, {mainEventRules:rules({matchType:'battle-royal'})});
  await server.api(g.path + '/join', undefined, {name:'One Too Many'}, 409);
  const lobby = await g.state();
  assert.equal(lobby.players.length, 30);
  await g.advance(g.host, lobby);
  const pick = await until(() => g.state(), s => s.mainEvent?.phase === 'pick', 'picking opens');
  const view = pick.mainEvent;
  assert.equal(view.players.length, 8, 'eight wrestlers in the ring');
  assert.ok(view.players.every(player => player.stable));
  assert.deepEqual(view.stables.map(stable => stable.members.length).sort(), [3, 3, 4, 4, 4, 4, 4, 4]);
  const everyone = view.stables.flatMap(stable => stable.members.map(member => member.name));
  assert.equal(new Set(everyone).size, 30, 'everyone is in exactly one stable');
  assert.equal(view.timer.seconds, 25, 'a stable gets five extra seconds on the 20-second pick to agree');
  assertPrivate(pick, g.keys, null);
  // Tournament keeps its eight bracket slots, and Tag Team in pairs works with eight stables.
  for (const extra of [{matchType:'tournament'}, {matchType:'gauntlet'}, {mode:'tag', teamFormat:'pairs'}, {mode:'tag'}]) {
    const other = await makeRoom(server, {mainEventRules:rules(extra)}, 17);
    await other.advance(other.host, await other.state());
    const opened = await until(() => other.state(), s => s.mainEvent?.phase === 'pick', 'picking opens for ' + JSON.stringify(extra));
    assert.equal(opened.mainEvent.players.length, 8);
  }
});

test('a stable votes privately: one vote waits, a majority settles it, and nobody else sees who voted what', async t => {
  const server = await startServer(t, {MAIN_EVENT_TIME_SCALE:'1'});
  const g = await makeRoom(server, {}, 24);
  const ids = await personIds(g);
  await g.advance(g.host, await g.state());
  const pick = await until(() => g.state(), s => s.mainEvent?.phase === 'pick', 'picking opens');
  const seat = pick.mainEvent.stables.find(stable => stable.id === pick.mainEvent.currentSeatId);
  assert.equal(seat.members.length, 3, 'twenty-four players: eight stables of three');
  const members = seat.members.map(member => g.keys[ids.indexOf(member.id)]);
  const others = g.keys.filter(key => !members.includes(key));
  // Every phone has just been seen, so every member counts.
  for (const key of g.keys) await g.state(key);
  const mine = await g.state(members[0]);
  assert.ok(mine.mainEvent.me.canPick, 'every member of the choosing stable may vote');
  assert.ok(!(await g.state(others[0])).mainEvent.me.canPick, 'other stables wait');
  const [first, second] = mine.mainEvent.pool.filter(item => !item.takenBy);
  const vote = command(mine, 'pick', {wrestlerId:first.id});
  await g.api(g.path + '/main-event', members[0], vote);
  // Exactly once: the same vote again is a duplicate; a different vote from the same phone is refused.
  await g.api(g.path + '/main-event', members[0], vote, 204);
  const again = await g.api(g.path + '/main-event', members[0], {...vote, actionId:'other-' + sequence, wrestlerId:second.id}, 409);
  assert.match(again.error, /Your vote is in/);
  // Not settled with one vote of three: the pick is still open.
  const tv = await g.state();
  assert.equal(tv.mainEvent.phase, 'pick');
  assert.equal(tv.mainEvent.turnId, pick.mainEvent.turnId);
  assert.equal(tv.mainEvent.stables.find(stable => stable.id === seat.id).voted, 1);
  assert.ok(!tv.mainEvent.pool.find(item => item.id === first.id).takenBy);
  assertPrivate(tv, g.keys, null);
  // The voter sees their own vote; a stablemate sees only the count; another stable cannot vote at all.
  const voter = await g.state(members[0]);
  assert.equal(voter.mainEvent.me.stable.vote.wrestlerId, first.id);
  assert.equal(voter.mainEvent.me.canPick, false, 'one vote each');
  assertPrivate(voter, g.keys.filter(key => key !== members[0]), ids[g.keys.indexOf(members[0])]);
  const mate = await g.state(members[1]);
  assert.equal(mate.mainEvent.me.stable.vote, null);
  assert.equal(mate.mainEvent.me.stable.voted, 1);
  assert.equal(mate.mainEvent.me.canPick, true, 'a stablemate still has their own vote');
  assertPrivate(mate, g.keys.filter(key => key !== members[1]), ids[g.keys.indexOf(members[1])]);
  await g.api(g.path + '/main-event', others[0], command(await g.state(others[0]), 'pick', {wrestlerId:second.id}), 409);
  await g.api(g.path + '/main-event', undefined, command(mate, 'pick', {wrestlerId:second.id}), 403);
  // A second member votes for something else: a 1–1 tie with members still to vote does not settle.
  await g.api(g.path + '/main-event', members[1], command(mate, 'pick', {wrestlerId:second.id}));
  assert.equal((await g.state()).mainEvent.turnId, pick.mainEvent.turnId);
  // The third member for the first choice: everyone has voted, and the first choice leads two to one.
  for (const key of members.slice(2)) await g.api(g.path + '/main-event', key, command(await g.state(key), 'pick', {wrestlerId:first.id}));
  const after = await until(() => g.state(), s => s.mainEvent.turnId !== pick.mainEvent.turnId, 'the majority settles the pick');
  assert.equal(after.mainEvent.pool.find(item => item.id === first.id).takenBy, seat.id, 'the stable takes its majority choice');
  assert.doesNotMatch(server.logs(), new RegExp(g.keys.join('|')));
  assert.doesNotMatch(server.errors(), /error/i);
});

test('when the clock runs out, a stable with votes plays its leading vote and a silent stable gets the usual timeout', async t => {
  const server = await startServer(t, {MAIN_EVENT_TIME_SCALE:'0.1'});
  const g = await makeRoom(server, {}, 16);
  const ids = await personIds(g);
  await g.advance(g.host, await g.state());
  const pick = await until(() => g.state(), s => s.mainEvent?.phase === 'pick', 'picking opens');
  const seat = pick.mainEvent.stables.find(stable => stable.id === pick.mainEvent.currentSeatId);
  const key = g.keys[ids.indexOf(seat.members[0].id)];
  const phone = await g.state(key);
  // The pool's last free wrestler: the timeout would never choose it first.
  const choice = phone.mainEvent.pool.filter(item => !item.takenBy).at(-1);
  // Keep the stablemates present so the single vote is not a majority until the clock runs out.
  const keepAlive = setInterval(() => { for (const member of seat.members) g.state(g.keys[ids.indexOf(member.id)]).catch(() => {}); }, 400);
  t.after(() => clearInterval(keepAlive));
  await g.api(g.path + '/main-event', key, command(phone, 'pick', {wrestlerId:choice.id}));
  const after = await until(() => g.state(), s => s.mainEvent.turnId !== pick.mainEvent.turnId, 'the clock plays the stable', 20000);
  clearInterval(keepAlive);
  assert.equal(after.mainEvent.pool.find(item => item.id === choice.id).takenBy, seat.id);
  // Nobody votes for the next stable: the clock picks for it as it would for one player.
  const next = after.mainEvent.currentSeatId;
  const timed = await until(() => g.state(), s => s.mainEvent.turnId !== after.mainEvent.turnId, 'the clock picks for a silent stable', 20000);
  assert.ok(timed.mainEvent.pool.some(item => item.takenBy === next));
});

test('thirty players play a Battle Royal to the end: stables vote, players who are out cheer, and every member is placed', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server, {mainEventRules:rules({matchType:'battle-royal'})});
  const ids = await personIds(g);
  await g.advance(g.host, await g.state());
  await until(() => g.state(), s => s.mainEvent?.phase === 'pick' || s.mainEvent?.phase === 'round', 'the match opens');
  let crowdSeen = false;
  let cheers = 0;
  for (let guard = 0; guard < 400; guard++) {
    const tv = await g.state();
    assertPrivate(tv, g.keys, null);
    if (tv.mainEvent.lastTurn?.events?.some(event => event.type === 'crowd')) crowdSeen = true;
    if (tv.mainEvent.phase === 'finished') break;
    if (tv.mainEvent.phase === 'rolloff') { await g.advance(g.host, tv, 204).catch(() => {}); continue; }
    let acted = false;
    for (const [index, key] of g.keys.entries()) {
      const s = await g.state(key);
      if (index % 7 === 0) assertPrivate(s, g.keys.filter(other => other !== key).concat(g.host), ids[index]);
      const choice = choiceFor(s);
      if (!choice) continue;
      const response = await fetch(server.origin + '/api/rooms' + g.path + '/main-event', {method:'POST',
        headers:{'content-type':'application/json', 'x-game-key':key}, body:JSON.stringify(choice)});
      // The step can move on between reading and voting (another stable's vote settled it).
      assert.ok([204, 409].includes(response.status), 'vote: ' + response.status + ' ' + await response.text());
      if (response.status === 204) { acted = true; if (choice.type === 'cheer') cheers++; }
    }
    if (!acted) await pause(40);
  }
  const done = await g.state();
  assert.equal(done.mainEvent.phase, 'finished');
  assert.equal(done.mainEvent.results.length, 8);
  assert.ok(cheers > 0, 'players who were out cheered');
  assert.ok(crowdSeen, 'the crowd favourite got its pop on the TV');
  // Every member takes their stable's place: the winners' stablemates share the top score.
  const winner = done.mainEvent.results.find(row => row.place === 1).playerId;
  const winners = done.mainEvent.stables.find(stable => stable.id === winner).members.map(member => member.id);
  const scores = new Map(done.players.map(player => [player.id, player.score]));
  assert.ok(winners.every(id => scores.get(id) === Math.max(...scores.values())), 'every winning member shares the top score');
  for (const key of g.keys) assertPrivate(await g.state(key), [g.host], ids[g.keys.indexOf(key)]);
  assert.doesNotMatch(server.logs(), new RegExp(g.keys.join('|')));
  assert.doesNotMatch(server.errors(), /error/i);
});

test('a Tournament with stables keeps eight bracket slots, and stables make their ringside calls by vote', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server, {mainEventRules:rules({matchType:'tournament'})}, 20);
  const ids = await personIds(g);
  await g.advance(g.host, await g.state());
  await until(() => g.state(), s => s.mainEvent?.phase === 'pick', 'the match opens');
  let calls = 0;
  for (let guard = 0; guard < 600; guard++) {
    const tv = await g.state();
    assertPrivate(tv, g.keys, null);
    if (tv.mainEvent.phase === 'finished') break;
    if (tv.mainEvent.phase === 'rolloff' || tv.mainEvent.phase === 'bout-end') { await g.advance(g.host, tv, 204).catch(() => {}); continue; }
    let acted = false;
    for (const [index, key] of g.keys.entries()) {
      const s = await g.state(key);
      if (index % 5 === 0) assertPrivate(s, g.keys.filter(other => other !== key).concat(g.host), ids[index]);
      const choice = choiceFor(s);
      if (!choice) continue;
      const response = await fetch(server.origin + '/api/rooms' + g.path + '/main-event', {method:'POST',
        headers:{'content-type':'application/json', 'x-game-key':key}, body:JSON.stringify(choice)});
      assert.ok([204, 409].includes(response.status), 'vote: ' + response.status + ' ' + await response.text());
      if (response.status === 204) { acted = true; if (choice.type === 'call') calls++; }
    }
    if (!acted) await pause(40);
  }
  const done = await g.state();
  assert.equal(done.mainEvent.phase, 'finished');
  assert.equal(done.mainEvent.results.length, 8);
  assert.ok(calls > 0, 'members voted on ringside calls');
  const bouts = done.mainEvent.bracket.rounds.flatMap(round => round.bouts);
  assert.equal(done.mainEvent.bracket.rounds[0].bouts.length, 4, 'eight slots: four first-round bouts, no byes');
  assert.ok(bouts.reduce((sum, bout) => sum + bout.calls, 0) > 0, 'the stables\' calls counted');
  assert.ok(bouts.flatMap(bout => bout.calledRight ?? []).every(id => id.startsWith('stable-')), 'a call is the stable\'s, never a member\'s');
  assert.doesNotMatch(server.errors(), /error/i);
});

test('a sealed handover mid-vote keeps the stables and the private votes, and the re-armed clock plays them', async t => {
  const source = await startServer(t, {MAIN_EVENT_TIME_SCALE:'0.2'});
  const g = await makeRoom(source, {}, 16);
  const ids = await personIds(g);
  await g.advance(g.host, await g.state());
  const pick = await until(() => g.state(), s => s.mainEvent?.phase === 'pick', 'picking opens');
  const seat = pick.mainEvent.stables.find(stable => stable.id === pick.mainEvent.currentSeatId);
  const voterKey = g.keys[ids.indexOf(seat.members[0].id)];
  const phone = await g.state(voterKey);
  const choice = phone.mainEvent.pool.filter(item => !item.takenBy).at(-1);
  // Keep the stablemate present so one vote of two does not settle before the handover.
  for (const member of seat.members) await g.state(g.keys[ids.indexOf(member.id)]);
  const vote = command(phone, 'pick', {wrestlerId:choice.id});
  await g.api(g.path + '/main-event', voterKey, vote);
  const before = await g.state();
  assert.equal(before.mainEvent.turnId, pick.mainEvent.turnId, 'one vote of two is still open');
  const sealed = await g.api(g.path + '/keep', g.host);
  const {room} = openKept(sealKey, sealed.room, sealed.faces);
  assert.equal(room.mainEventTimer, undefined, 'the timer is process-only');
  assert.equal(room.mainEvent.stables.seats.length, 8);
  assert.equal(room.mainEvent.stables.votes.bySeat[seat.id].length, 1, 'the vote travels inside the sealed room');
  const prepared = keepRoom(sealKey, room);
  await source.stop();
  const server = await startServer(t, {MAIN_EVENT_TIME_SCALE:'0.2'});
  await server.api('/restore', g.host, {room:prepared.room, faces:prepared.faces}, 201);
  const state = key => server.api(g.path, key ?? g.host);
  const restored = await state(voterKey);
  assert.equal(restored.mainEvent.turnId, before.mainEvent.turnId);
  assert.equal(restored.mainEvent.me.stable.vote.wrestlerId, choice.id, 'the voter still sees their vote');
  assert.equal((await state(g.keys[ids.indexOf(seat.members[1].id)])).mainEvent.me.stable.vote, null);
  await server.api(g.path + '/main-event', voterKey, vote, 204);
  const after = await until(() => state(), s => s.mainEvent.turnId !== before.mainEvent.turnId, 'the restored clock plays the stable', 30000);
  assert.equal(after.mainEvent.pool.find(item => item.id === choice.id).takenBy, seat.id);
});

test('computer players vote and cheer inside stables through the same checks until the match ends', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server, {mainEventRules:rules({matchType:'gauntlet'})}, 5);
  const lobby = await g.state();
  for (let index = 0; index < 7; index++) await g.api(g.path + '/computer', g.host, {game:lobby.game, action:'add', level:['easy', 'medium', 'hard'][index % 3]});
  assert.equal((await g.state()).players.length, 12);
  await g.advance(g.host, await g.state());
  // The humans never act: computers vote for their stables and the clock covers the rest.
  const done = await until(() => g.state(), s => s.mainEvent?.phase === 'finished', 'the match ends', 240000);
  assert.equal(done.mainEvent.stables.length, 8);
  assert.equal(done.mainEvent.results.length, 8);
  assert.ok(done.players.every(player => Number.isFinite(player.score)));
  assert.doesNotMatch(server.errors(), /error/i);
});
