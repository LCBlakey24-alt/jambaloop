// Turnbuckle Tussle through the real server: setup validation, privacy of hands and answers in every snapshot,
// authenticated actions with retries, a full short match, and a sealed handover mid-bout.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as pause} from 'node:timers/promises';
import {test} from 'node:test';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';
import {ROSTER} from '../public/slam-deck-roster.js';

const secret = 'slam-deck-http-handover-test-key';
const sealKey = sealingKey(secret);
const setup = {mode:'slamdeck', slamFormat:'classic', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual'};
const wrestlerIds = ROSTER.map(item => item.id);

async function startServer(t, env = {}) {
  const child = spawn(process.execPath, ['server.js'], {cwd:new URL('..', import.meta.url).pathname,
    env:{...process.env, PORT:'0', PUBLIC_URL:'', ROOM_SEAL_KEY:secret, ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:'', ...env},
    stdio:['ignore', 'pipe', 'pipe']});
  let errors = '';
  child.stderr.on('data', chunk => { errors += String(chunk); });
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => { throw new Error('Slam test server exited ' + status + ': ' + errors); })]);
  child.stdout.resume();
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
  return {origin, api, stop, errors:() => errors};
}

async function makeRoom(server, settings = {}, names = ['Alex', 'Sam', 'Lin']) {
  const {api} = server;
  const {code, host} = await api('', undefined, {...setup, ...settings}, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of names) keys.push((await api(path + '/join', undefined, {name}, 201)).key);
  const state = (key = host) => api(path, key);
  const advance = (key, at, status = 204) => api(path + '/advance', key, {game:at.game, phase:at.phase, index:at.index}, status);
  return {code, path, host, keys, state, advance, api, server};
}

let sequence = 0;
const command = (state, type, extra = {}) => ({game:state.game, gameId:state.slam.gameId, boutId:state.slam.boutId,
  actionId:'slam-http-' + (++sequence), type, ...extra});

async function until(read, predicate, message, ms = 12000) {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = await read();
    if (predicate(value)) return value;
    if (Date.now() > deadline) assert.fail(message + ' (last phase ' + value?.slam?.phase + ')');
    await pause(60);
  }
}

/** No snapshot holds another seat's card, the answer before the bell closes, or any session key. */
function assertPrivate(state, keys, viewerId) {
  const text = JSON.stringify(state);
  for (const key of keys) assert.ok(!text.includes(key), 'session credential must not be in a snapshot');
  const slam = state.slam;
  if (!slam) return;
  for (const field of ['pile', 'piles', 'signatures', 'receipts', 'boutCards', 'seen', 'eligible', 'peek']) {
    assert.equal(slam[field], undefined, field + ' must not be public');
  }
  for (const seat of slam.players) assert.equal(seat.pile, undefined);
  if (['deal', 'bell'].includes(slam.phase)) {
    assert.equal(slam.question?.correct, undefined, 'the answer key stays on the server until the bell closes');
    assert.equal(slam.answers, undefined);
  }
  if (!['reveal', 'finished'].includes(slam.phase)) {
    assert.equal(slam.result, null);
    // Only the viewer's own card (and a Curious Cat peek) may name a wrestler before the reveal.
    const own = slam.me?.card?.id;
    const peek = slam.me?.peek?.card?.id;
    const named = wrestlerIds.filter(id => text.includes('"' + id + '"') || text.includes('"' + id + '.'));
    for (const id of named) assert.ok(id === own || id === peek, `${id} leaked to ${viewerId ?? 'the TV'}`);
  }
}

test('Turnbuckle Tussle setup validates its own settings and caps the room at thirty players (eight stables)', async t => {
  const server = await startServer(t);
  for (const invalid of [{slamMatch:'belt'}, {slamMatch:1}, {slamBell:'slow'}, {format:'estimate'}, {playStyle:'teams'},
    {privateQuestions:true}, {afterDark:true}, {category:'history'}]) {
    await server.api('', undefined, {...setup, ...invalid}, 400);
  }
  const g = await makeRoom(server, {slamMatch:'title', slamBell:'relaxed', seconds:20, autoReveal:true, questionDifficulty:'easy'}, ['Alex']);
  const lobby = await g.state();
  assert.equal(lobby.slamMatch, 'title');
  assert.equal(lobby.slamBell, 'relaxed');
  assert.equal(lobby.seconds, 0);
  assert.equal(lobby.autoReveal, false);
  assert.equal(lobby.slam, undefined);
  await g.advance(g.host, lobby, 409);
  // Big groups (19 December 2026): up to 30 players; from nine they share eight piles in stables.
  for (let i = 1; i < 30; i++) await g.api(g.path + '/join', undefined, {name:'Wrestler ' + i}, 201);
  await g.api(g.path + '/join', undefined, {name:'Too many'}, 409);
  await g.advance(g.keys[0], await g.state());
  const started = await g.state();
  assert.equal(started.phase, 'slam');
  assert.equal(started.slam.players.length, 8);
  // Eight stables share two copies of the roster: five cards each; 30 players are six stables of four and two of three.
  assert.deepEqual(started.slam.players.map(player => player.cards), Array(8).fill(5));
  assert.deepEqual(started.slam.stables.map(stable => stable.members.length).sort(), [3, 3, 4, 4, 4, 4, 4, 4]);
  assert.equal(started.slam.match, 'title');
  assert.equal(started.slam.bell, 'relaxed');
  assert.equal(started.slam.timing.bell, 45000);
  assert.equal(started.slam.timing.band, 1000);
  assertPrivate(started, [g.host, ...g.keys]);
});

test('a short Turnbuckle Tussle match keeps hands and answers private, refuses stale or second answers and ends with ranks', async t => {
  const server = await startServer(t, {SLAM_TIME_SCALE:'0.25'});
  const g = await makeRoom(server);
  await g.advance(g.host, await g.state());
  const ids = [];
  for (const key of g.keys) ids.push((await g.state(key)).player.id);
  const tv = await until(() => g.state(), s => s.slam?.phase === 'bell', 'bell should open after the deal');
  assertPrivate(tv, [g.host, ...g.keys]);
  const phones = await Promise.all(g.keys.map(key => g.state(key)));
  phones.forEach((phone, index) => {
    assert.ok(phone.slam.me.card.id, 'each phone sees its own card');
    assertPrivate(phone, [g.host, ...g.keys.filter((_, other) => other !== index)], ids[index]);
  });
  // Authority: a TV cannot answer, nor can a stranger; a bad choice is refused.
  const answer = command(tv, 'answer', {choice:0});
  await g.api(g.path + '/slam', g.host, answer, 403);
  await g.api(g.path + '/slam', undefined, answer, 403);
  await g.api(g.path + '/slam', g.keys[0], {...answer, choice:9}, 400);
  await g.api(g.path + '/slam', g.keys[0], {...answer, boutId:tv.slam.gameId + ':99'}, 409);
  await g.api(g.path + '/slam', g.keys[0], answer);
  // The same receipt again is a quiet duplicate; a fresh second answer is refused.
  await g.api(g.path + '/slam', g.keys[0], answer);
  await g.api(g.path + '/slam', g.keys[0], {...answer, actionId:'second-answer', choice:1}, 409);
  await g.api(g.path + '/slam', g.keys[0], {...answer, choice:2}, 409);
  const midBell = await g.state();
  assert.equal(midBell.slam.players.find(player => player.id === ids[0]).answered, true);
  assertPrivate(midBell, [g.host, ...g.keys]);
  for (const key of g.keys.slice(1)) await g.api(g.path + '/slam', key, command(tv, 'answer', {choice:1}));
  // Everyone here has answered: the bell closes at once, and the answer key arrives with the strike order.
  const after = await until(() => g.state(), s => s.slam.phase !== 'bell', 'bell closes when everyone answered');
  assert.equal(typeof after.slam.question.correct, 'number');
  assert.ok(after.slam.chooserId);
  await g.api(g.path + '/slam', g.keys[1], {...command(tv, 'answer', {choice:3})}, 409);
  // Play the match out: whoever chooses picks Power; everyone answers 0 and saves specials.
  let last;
  const seenBouts = new Set();
  for (let guard = 0; guard < 600; guard++) {
    last = await g.state();
    if (last.phase === 'finished') break;
    const slam = last.slam;
    seenBouts.add(slam.bout);
    for (const [index, key] of g.keys.entries()) {
      const phone = await g.state(key);
      assertPrivate(phone, [g.host, ...g.keys.filter((_, other) => other !== index)], ids[index]);
      const me = phone.slam.me;
      const fire = (type, extra) => fetch(server.origin + '/api/rooms' + g.path + '/slam', {method:'POST',
        headers:{'content-type':'application/json', 'x-game-key':key}, body:JSON.stringify(command(phone, type, extra))}).then(r => r.text());
      if (me.canAnswer) await fire('answer', {choice:index % 2});
      if (me.canChoose) await fire('choose', {stat:'power'});
      if (me.canSignature) await fire('signature', {use:index === 0});
    }
    if (slam.phase === 'reveal') {
      assert.ok(slam.result.cards.length >= 1, 'the reveal shows every bout card');
      await g.advance(g.host, last).catch(() => {});
    }
    await pause(40);
  }
  assert.equal(last.phase, 'finished', 'the timed match ends');
  assert.ok(seenBouts.size >= 2);
  assert.ok(last.slam.results.length === 3);
  assert.ok(last.slam.results.every(row => Number.isInteger(row.rank)));
  const total = last.slam.players.reduce((sum, player) => sum + player.cards, 0) + last.slam.ringside;
  assert.equal(total, 20, 'every card is still in play or ringside');
  assert.doesNotMatch(server.errors(), /error/i);
});

test('a sealed handover in the middle of a bell keeps the bout, answers and clock and re-arms the timer', async t => {
  const source = await startServer(t);
  const g = await makeRoom(source, {}, ['Alex', 'Sam']);
  await g.advance(g.host, await g.state());
  const bell = await until(() => g.state(), s => s.slam?.phase === 'bell', 'bell opens');
  const first = command(bell, 'answer', {choice:0});
  await g.api(g.path + '/slam', g.keys[0], first);
  const sealed = await g.api(g.path + '/keep', g.host);
  const {room} = openKept(sealKey, sealed.room, sealed.faces);
  assert.equal(room.slamTimer, undefined, 'the timer is process-only and never sealed');
  assert.equal(room.slam.phase, 'bell');
  assert.equal(Object.keys(room.slam.answers).length, 1);
  const prepared = keepRoom(sealKey, room);
  await source.stop();
  const server = await startServer(t);
  await server.api('/restore', g.host, {room:prepared.room, faces:prepared.faces}, 201);
  const state = key => server.api(g.path, key ?? g.host);
  const restored = await state();
  assert.equal(restored.slam.boutId, bell.slam.boutId);
  assert.equal(restored.slam.phase, 'bell');
  // The first answer survived; a retry of it is still a duplicate, and the other phone can still answer.
  await server.api(g.path + '/slam', g.keys[0], first, 204);
  await server.api(g.path + '/slam', g.keys[0], {...first, actionId:'after-restore'}, 409);
  // Nobody answers now: the re-armed bell timer must close the bout by itself.
  const moved = await until(() => state(), s => s.slam.phase !== 'bell', 'the restored bell timer fires', 34000);
  assert.notEqual(moved.slam.phase, 'bell');
});

test('Classic with twenty-four players: stables share a pile, a bell answer waits for every member, votes stay private, and everyone is ranked', async t => {
  const server = await startServer(t, {SLAM_TIME_SCALE:'0.25'});
  const g = await makeRoom(server, {}, Array.from({length:24}, (_, index) => 'Player ' + (index + 1)));
  const ids = [];
  for (const key of g.keys) ids.push((await g.state(key)).player.id);
  await g.advance(g.host, await g.state());
  const tv = await until(() => g.state(), s => s.slam?.phase === 'bell', 'bell should open after the deal');
  assert.deepEqual(tv.slam.stables.map(stable => stable.members.length), Array(8).fill(3));
  assertPrivate(tv, [g.host, ...g.keys]);
  const stable = tv.slam.stables[0];
  const members = stable.members.map(member => g.keys[ids.indexOf(member.id)]);
  for (const key of g.keys) await g.state(key);
  // One member's answer is a vote: the stable has not answered yet, and only that phone sees the choice.
  const answer = command(tv, 'answer', {choice:2});
  await g.api(g.path + '/slam', members[0], answer);
  await g.api(g.path + '/slam', members[0], answer, 204);
  const second = await g.api(g.path + '/slam', members[0], {...answer, actionId:'second-vote', choice:1}, 409);
  assert.match(second.error, /Your vote is in/);
  const mid = await g.state();
  assert.equal(mid.slam.players.find(player => player.id === stable.id).answered, false, 'an answer waits for every present member');
  assert.equal(mid.slam.stables[0].voted, 1);
  assert.doesNotMatch(JSON.stringify(mid), /"voterId"|"bySeat"|"fields"/);
  const voter = await g.state(members[0]);
  assert.equal(voter.slam.me.stable.vote.choice, 2);
  assert.equal(voter.slam.me.canAnswer, false);
  const mate = await g.state(members[1]);
  assert.equal(mate.slam.me.stable.vote, null);
  assert.equal(mate.slam.me.canAnswer, true);
  assert.equal(mate.slam.me.card.id, voter.slam.me.card.id, 'stablemates share one pile');
  assertPrivate(mate, [g.host, ...g.keys.filter(key => key !== members[1])], ids[g.keys.indexOf(members[1])]);
  // The rest of the stable votes 2–1 for the first choice: the stable answers it.
  await g.api(g.path + '/slam', members[1], command(tv, 'answer', {choice:2}));
  await g.api(g.path + '/slam', members[2], command(tv, 'answer', {choice:3}));
  assert.equal((await g.state()).slam.players.find(player => player.id === stable.id).answered, true);
  // Play the match out with every member voting.
  let last;
  for (let guard = 0; guard < 800; guard++) {
    last = await g.state();
    if (last.phase === 'finished') break;
    for (const [index, key] of g.keys.entries()) {
      const phone = await g.state(key);
      if (index % 6 === 0) assertPrivate(phone, [g.host, ...g.keys.filter((_, other) => other !== index)], ids[index]);
      const me = phone.slam?.me;
      if (!me) continue;
      const fire = (type, extra) => fetch(server.origin + '/api/rooms' + g.path + '/slam', {method:'POST',
        headers:{'content-type':'application/json', 'x-game-key':key}, body:JSON.stringify(command(phone, type, extra))}).then(r => r.text());
      if (me.canAnswer) await fire('answer', {choice:index % 3});
      if (me.canChoose) await fire('choose', {stat:index % 2 ? 'power' : 'speed'});
      if (me.canSignature) await fire('signature', {use:false});
    }
    if (last.slam.phase === 'reveal') await g.advance(g.host, last).catch(() => {});
    await pause(40);
  }
  assert.equal(last.phase, 'finished', 'the timed match ends');
  assert.equal(last.slam.results.length, 8);
  const total = last.slam.players.reduce((sum, player) => sum + player.cards, 0) + last.slam.ringside;
  assert.equal(total, 40, 'two copies of the roster stay in play');
  // Every member takes their stable's rank.
  const top = last.slam.results.find(row => row.rank === 1).id;
  const winners = last.slam.stables.find(item => item.id === top).members.map(member => member.id);
  const scores = new Map(last.players.map(player => [player.id, player.score]));
  assert.ok(winners.every(id => scores.get(id) === Math.max(...scores.values())));
  assert.doesNotMatch(server.errors(), /error/i);
});
