// Rooms survive a server restart or deploy (issue #41): the TV holds a sealed copy of its room and gives it
// back to the new server, and the game carries on where it was.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { get } from 'node:http';
import { setTimeout as pause } from 'node:timers/promises';
import { test } from 'node:test';
import { mascotOf } from '../public/mascots.js';
import { decodeRoom, encodeRoom, keepRoom, openKept, sealingKey } from '../room-handover.js';

const secret = 'test-room-seal-key-0123456789';
const mascot = '/mascots/fox.svg';

test('a room copy brings back Maps, Sets, shared and circular parts, undefined and mascots exactly', () => {
  const player = { id: 'p1', name: 'Ada', score: 3, avatar: mascot, team: undefined };
  const room = { code: '123456', host: 'h', players: new Map([['k1', player]]), seen: new Set(['q1', 'q2']), ends: 0,
    answers: new Map([['k1', { option: [2, 0, 1], elapsed: 1200 }]]), clients: new Map([[{}, 'h']]), deadline: setTimeout(() => {}, 1),
    lastSeen: new Map([['k1', 1]]), list: [undefined, NaN, Infinity, -0], when: new Date(5) };
  room.party = { owner: player, roles: new Map([['k1', 'oracle']]), back: room };
  room.wayOut = [{ id: 'p1', avatar: mascot }];
  clearTimeout(room.deadline);
  const { data, skipped } = encodeRoom(room);
  assert.deepEqual(skipped, [], 'nothing but timers and connections is left out');
  const back = decodeRoom(JSON.parse(JSON.stringify(data)));
  assert.equal(back.clients, undefined);
  assert.equal(back.deadline, undefined);
  assert.ok(back.players instanceof Map && back.seen instanceof Set);
  assert.equal(back.party.owner, back.players.get('k1'), 'shared parts stay shared');
  assert.equal(back.party.back, back, 'circular parts come back');
  assert.equal(back.players.get('k1').avatar, mascot);
  assert.equal(back.wayOut[0].avatar, mascot);
  assert.ok('team' in back.players.get('k1') && back.players.get('k1').team === undefined);
  assert.deepEqual(back.list.slice(0, 3), [undefined, NaN, Infinity]);
  assert.equal(back.when.getTime(), 5);
  assert.deepEqual([...back.answers.get('k1').option], [2, 0, 1]);
  assert.equal(back.party.roles.get('k1'), 'oracle');
  // A copy sealed before photos were removed: its picture parts are dropped, and the rest still comes back.
  const old = JSON.parse(JSON.stringify(data).replaceAll(JSON.stringify(mascot), '["i",0]'));
  assert.equal(decodeRoom(old).players.get('k1').avatar, undefined);
  assert.equal(decodeRoom(old).players.get('k1').name, 'Ada');
});

test('a copy only opens with the server key, unaltered, and while it is fresh', () => {
  const key = sealingKey(secret);
  assert.equal(sealingKey(''), undefined);
  assert.equal(sealingKey('short'), undefined);
  const room = { code: '654321', host: 'host-key', players: new Map([['k1', { id: 'p1', role: 'vampire', avatar: mascot }]]), waiting: new Map() };
  const kept = keepRoom(key, room, { now: 1000 });
  assert.ok(!kept.room.includes('vampire') && !kept.room.includes('host-key'), 'the TV cannot read it');
  const opened = openKept(key, kept.room, { now: 2000 });
  assert.equal(opened.code, '654321');
  assert.equal(opened.host, 'host-key');
  assert.equal(opened.room.players.get('k1').role, 'vampire');
  assert.equal(opened.room.players.get('k1').avatar, mascot);
  assert.throws(() => openKept(sealingKey('another-secret-entirely'), kept.room, { now: 2000 }), { status: 400 });
  const altered = kept.room.slice(0, -4) + (kept.room.endsWith('AAAA') ? 'BBBB' : 'AAAA');
  assert.throws(() => openKept(key, altered, { now: 2000 }), { status: 400 });
  assert.throws(() => openKept(key, kept.room, { now: 1000 + 21 * 60 * 1000 }), { status: 410 });
});

// ---- Real servers ----

async function startServer(env = {}) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: secret, ...env },
    stdio: ['ignore', 'pipe', env.ROOM_KEEP_WARN ? 'pipe' : 'inherit'],
  });
  const [output] = await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(([code]) => assert.fail('server exited before listening: ' + code)),
  ]);
  child.stdout.resume();
  const origin = String(output).match(/http:\/\/localhost:\d+/)[0];
  return { child, origin, stop: async () => { if (child.exitCode === null) { child.kill('SIGTERM'); await once(child, 'exit'); } } };
}

function client(origin) {
  const call = async (path, { body, key, method = body === undefined ? 'GET' : 'POST' } = {}) => {
    const response = await fetch(origin + '/api/rooms' + path, {
      method, headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : undefined };
  };
  return call;
}

function openLive(origin, code, key) {
  const lines = [];
  let buffer = '';
  const request = get(origin + '/api/rooms/' + code + '/live', { headers: { 'x-game-key': key } });
  const ready = once(request, 'response').then(([response]) => {
    response.setEncoding('utf8');
    response.on('data', chunk => {
      buffer += chunk;
      let newline;
      while ((newline = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (line) lines.push(JSON.parse(line));
      }
    });
    return response;
  });
  return { lines, ready, close: () => request.destroy() };
}

async function until(check, what, timeout = 8000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) assert.fail('Timed out waiting for ' + what);
    await pause(100);
  }
}

test('a quiz carries on after the server restarts: same question, answers, mascots and the clock', async t => {
  const first = await startServer();
  t.after(first.stop);
  let api = client(first.origin);
  const { body: { code, host } } = await api('', { body: { mode: 'classic', category: 'mixed', count: 5, seconds: 30 } });
  const ada = (await api('/' + code + '/join', { body: { name: 'Ada', mascot: 'fox', seenQuestions: [] } })).body.key;
  const bo = (await api('/' + code + '/join', { body: { name: 'Bo', seenQuestions: [] } })).body.key;
  const tv = openLive(first.origin, code, host);
  t.after(tv.close);
  await tv.ready;
  let state = (await api('/' + code, { key: host })).body;
  assert.equal((await api('/' + code + '/advance', { key: host, body: { game: state.game, phase: state.phase, index: state.index } })).status, 204);
  state = (await api('/' + code, { key: ada })).body;
  assert.equal(state.phase, 'question');
  const before = state;
  assert.equal((await api('/' + code + '/answer', { key: ada, body: { option: 0, index: state.index, game: state.game } })).status, 204);

  // The TV asks for its copy, as the app does every few seconds; asking again unchanged costs nothing.
  const kept = (await api('/' + code + '/keep?revision=', { key: host })).body;
  assert.deepEqual(Object.keys(kept).sort(), ['code', 'revision', 'room']);
  assert.equal((await api('/' + code + '/keep?revision=' + kept.revision, { key: host })).status, 204);
  assert.equal((await api('/' + code + '/keep', { key: ada })).status, 404, 'only the TV holds the copy');

  // Shutting down hands the TV a final copy down its stream and ends it.
  await first.stop();
  const final = tv.lines.find(line => line.$keep)?.$keep;
  assert.ok(final?.room, 'final copy sent to the TV');
  assert.equal(final.code, code);

  await pause(700);
  const second = await startServer();
  t.after(second.stop);
  api = client(second.origin);
  const waiting = await api('/' + code, { key: bo });
  assert.equal(waiting.status, 503, 'a phone is told to wait, not that the room has gone');
  assert.equal(waiting.body.restoring, true);
  assert.equal((await api('/' + code, {})).status, 404, 'a stranger still sees no room');

  assert.equal((await api('/restore', { key: ada, body: { room: final.room } })).status, 403, 'only the TV can bring it back');
  const restored = await api('/restore', { key: host, body: { room: final.room } });
  assert.equal(restored.status, 201, JSON.stringify(restored.body));
  assert.equal((await api('/restore', { key: host, body: { room: final.room } })).body.restored, false, 'twice is harmless');

  const after = (await api('/' + code, { key: bo })).body;
  assert.equal(after.phase, 'question');
  assert.equal(after.index, before.index);
  assert.equal(after.answered, 1, "Ada's answer is still in");
  assert.ok(after.ends >= before.ends, 'the clock did not run while the room was away');
  assert.equal(after.roster.find(entry => entry.name === 'Ada').avatar, mascot, 'mascot kept');
  const hostView = (await api('/' + code, { key: host })).body;
  assert.ok(hostView.qr?.startsWith('data:image/png'), 'the join code is drawn again');

  // Bo answers on the new server, the question reveals, and scoring works as normal.
  assert.equal((await api('/' + code + '/answer', { key: bo, body: { option: 1, index: after.index, game: after.game } })).status, 204);
  assert.equal((await api('/' + code + '/advance', { key: host, body: { game: after.game, phase: 'question', index: after.index } })).status, 204);
  const revealed = (await api('/' + code, { key: host })).body;
  assert.equal(revealed.phase, 'reveal');
  assert.equal(revealed.answered, 2);
});

test('a room sealed while photos were still allowed comes back with mascots', async t => {
  const first = await startServer();
  t.after(first.stop);
  let api = client(first.origin);
  const { body: { code, host } } = await api('', { body: { mode: 'classic', category: 'mixed', count: 5, seconds: 30 } });
  const ada = (await api('/' + code + '/join', { body: { name: 'Ada', seenQuestions: [] } })).body.key;
  const bo = (await api('/' + code + '/join', { body: { name: 'Bo', mascot: 'owl', seenQuestions: [] } })).body.key;
  const { room } = openKept(sealingKey(secret), (await api('/' + code + '/keep', { key: host })).body.room);
  await first.stop();
  // Ada's room as the older server kept it: a photo address, its bytes, and a copy in the last results.
  const player = room.players.get(ada), photo = `/api/rooms/${code}/avatar/${player.id}`;
  player.avatar = photo;
  room.players.get(bo).avatar = undefined;
  room.avatars = new Map([[player.id, 'bytes']]);
  room.lastResults = [{ id: player.id, name: 'Ada', avatar: photo }, { id: 'left', name: 'Gone', avatar: '/api/rooms/1/avatar/left' }];
  const second = await startServer();
  t.after(second.stop);
  api = client(second.origin);
  assert.equal((await api('/restore', { key: host, body: { room: keepRoom(sealingKey(secret), room).room, faces: 'an old picture copy' } })).status, 201);
  const { roster } = (await api('/' + code, { key: ada })).body;
  assert.deepEqual(roster.map(entry => Boolean(mascotOf(entry.avatar))), [true, true]);
  assert.notEqual(roster[0].avatar, roster[1].avatar);
  const again = openKept(sealingKey(secret), (await api('/' + code + '/keep', { key: host })).body.room).room;
  assert.equal(again.avatars, undefined);
  assert.equal(again.lastResults[0].avatar, again.players.get(ada).avatar, 'every copy follows');
  assert.equal(again.lastResults[1].avatar, undefined);
});

test('an expired sealed room is refused without exposing or recreating its private state', async t => {
  const first = await startServer();
  t.after(first.stop);
  const original = client(first.origin);
  const { body: { code, host } } = await original('', { body: { mode: 'bloodmoon', category: 'mixed', count: 1, seconds: 0 } });
  const joined = await original('/' + code + '/join', { body: { name: 'Ada' } });
  const current = (await original('/' + code, { key: host })).body;
  await original('/' + code + '/advance', { key: host, body: { game: current.game, phase: current.phase, index: current.index, lobbyVersion: current.lobbyVersion } });
  const kept = (await original('/' + code + '/keep?revision=', { key: host })).body;
  const opened = openKept(sealingKey(secret), kept.room);
  assert.equal(opened.room.players.get(joined.body.key).name, 'Ada');

  // Seal a valid copy with a timestamp beyond the documented 20-minute restore window.
  const expired = keepRoom(sealingKey(secret), opened.room, { now: Date.now() - 21 * 60 * 1000 });
  await first.stop();

  const replacement = await startServer();
  t.after(replacement.stop);
  const restoredApi = client(replacement.origin);
  const rejected = await restoredApi('/restore', { key: host, body: { room: expired.room } });
  assert.equal(rejected.status, 410);
  assert.match(rejected.body.error, /expired/i);
  assert.doesNotMatch(JSON.stringify(rejected.body), /vampire|oracle|warden|villager|Ada|host-key/i);

  // The rejected copy must not create a room or reveal anything to a player or an unauthorised visitor.
  const owner = await restoredApi('/' + code, { key: host });
  assert.equal(owner.status, 503);
  assert.equal(owner.body.restoring, true);
  assert.doesNotMatch(JSON.stringify(owner.body), /vampire|oracle|warden|villager|Ada/);
  assert.equal((await restoredApi('/' + code, {})).status, 404);
  assert.equal((await restoredApi('/' + code, { key: joined.body.key })).status, 503);
});

test('a server without the key keeps nothing and brings nothing back', async t => {
  const plain = await startServer({ ROOM_SEAL_KEY: '' });
  t.after(plain.stop);
  const api = client(plain.origin);
  const { body: { code, host } } = await api('', { body: { mode: 'classic', category: 'mixed', count: 5, seconds: 0 } });
  assert.equal((await api('/' + code + '/keep', { key: host })).status, 404);
  assert.equal((await api('/999999', { key: host })).status, 404, 'unknown rooms are simply not found');
  assert.equal((await api('/restore', { key: host, body: { room: 'k1.x' } })).status, 404);
});

test('a hidden-role game comes back with every role still private', async t => {
  const first = await startServer();
  t.after(first.stop);
  let api = client(first.origin);
  const { body: { code, host } } = await api('', { body: { mode: 'bloodmoon', category: 'mixed', count: 1, seconds: 0 } });
  const keys = [];
  for (const name of ['Ada', 'Bo', 'Cy', 'Di', 'Ed']) keys.push((await api('/' + code + '/join', { body: { name, seenQuestions: [] } })).body.key);
  let state = (await api('/' + code, { key: host })).body;
  assert.equal((await api('/' + code + '/advance', { key: host, body: { game: state.game, phase: state.phase, index: state.index } })).status, 204);
  const roles = new Map();
  for (const key of keys) roles.set(key, (await api('/' + code, { key })).body.party.you.role);
  assert.equal(roles.size, 5);
  const kept = (await api('/' + code + '/keep', { key: host })).body;
  for (const role of new Set(roles.values())) assert.ok(!kept.room.includes(role), 'no role readable in the TV copy');
  await first.stop();

  const second = await startServer();
  t.after(second.stop);
  api = client(second.origin);
  assert.equal((await api('/restore', { key: host, body: kept })).status, 201);
  for (const [key, role] of roles) assert.equal((await api('/' + code, { key })).body.party.you.role, role);
  // As in bloodmoon.test.js: apart from the role totals, the TV's view names no role.
  const { you, counts, ...shared } = (await api('/' + code, { key: host })).body.party;
  assert.equal(you, undefined);
  assert.ok(!/vampire|oracle|warden|villager/.test(JSON.stringify(shared)), 'the TV still sees no role');
});

test('an old server hands over as soon as a newer one answers its public address', async t => {
  // The public address is a small forwarder: first to the old server itself, then to the newer one, as
  // Render's router does when a deploy moves the traffic.
  const { createServer } = await import('node:http');
  let target = '';
  const router = createServer((req, res) => fetch(target + req.url).then(async reply => {
    res.writeHead(reply.status, { 'content-type': 'application/json' });
    res.end(await reply.text());
  }).catch(() => { res.writeHead(502); res.end(); }));
  await new Promise(done => router.listen(0, '127.0.0.1', done));
  t.after(() => router.close());
  const old = await startServer({ ROOM_HANDOVER_URL: 'http://127.0.0.1:' + router.address().port, ROOM_HANDOVER_POLL_MS: '200' });
  t.after(old.stop);
  target = old.origin;
  const api = client(old.origin);
  const { body: { code, host } } = await api('', { body: { mode: 'classic', category: 'mixed', count: 5, seconds: 0 } });
  const tv = openLive(old.origin, code, host);
  t.after(tv.close);
  await tv.ready;
  await pause(800);
  assert.ok(!tv.lines.some(line => line.$keep), 'nothing is handed over while this server still has the traffic');

  const fresh = await startServer();
  t.after(fresh.stop);
  target = fresh.origin;
  const handed = await until(() => tv.lines.find(line => line.$keep)?.$keep, 'the hand-over');
  assert.equal(handed.code, code);
  assert.equal((await api('/' + code, { key: host })).status, 503, 'the old server changes nothing more');
  assert.equal((await client(fresh.origin)('/restore', { key: host, body: handed })).status, 201);
  assert.equal((await client(fresh.origin)('/' + code, { key: host })).body.phase, 'lobby');
});

test('every game comes back mid-game on a new server, with nothing left out of its copy', async t => {
  const { modes, maximumPlayers } = await import('../public/game-config.js');
  const { queuedSettings } = await import('../public/game-night.js');
  const warnings = [];
  const first = await startServer({ ROOM_KEEP_WARN: '1' });
  first.child.stderr?.on('data', chunk => warnings.push(String(chunk)));
  t.after(first.stop);
  const api = client(first.origin);
  const kept = [];
  for (const [mode] of modes) {
    const created = await api('', { body: { ...queuedSettings(mode, 'club'), seenQuestions: [] } });
    assert.equal(created.status, 201, mode + ': ' + JSON.stringify(created.body));
    const { code, host } = created.body;
    const players = Math.min(6, maximumPlayers(mode));
    for (let i = 0; i < players; i++) {
      const joined = await api('/' + code + '/join', { body: { name: 'Player ' + i, seenQuestions: [] } });
      assert.equal(joined.status, 201, mode + ' join: ' + JSON.stringify(joined.body));
    }
    const lobby = (await api('/' + code, { key: host })).body;
    const moved = await api('/' + code + '/advance', { key: host, body: { game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion } });
    assert.equal(moved.status, 204, mode + ' start: ' + JSON.stringify(moved.body));
    const playing = (await api('/' + code, { key: host })).body;
    assert.notEqual(playing.phase, 'lobby', mode + ' started');
    // The earlier rooms keep playing while we open the rest. Capture this
    // room now, and compare the new server to the exact phase the TV held.
    const copy = await api('/' + code + '/keep', { key: host });
    assert.equal(copy.status, 200, mode);
    const captured = openKept(sealingKey(secret), copy.body.room).room;
    assert.notEqual(captured.phase, 'lobby', mode + ' captured during play');
    assert.equal(captured.game, playing.game, mode + ' captured in the same game');
    kept.push({ mode, code, host, phase: captured.phase, game: captured.game, copy: copy.body });
  }
  await first.stop();
  assert.deepEqual(warnings.filter(line => /left out/.test(line)), [], 'every room copy is complete');

  const second = await startServer();
  t.after(second.stop);
  const next = client(second.origin);
  for (const room of kept) {
    const restored = await next('/restore', { key: room.host, body: room.copy });
    assert.equal(restored.status, 201, room.mode + ': ' + JSON.stringify(restored.body));
    const state = (await next('/' + room.code, { key: room.host })).body;
    assert.equal(state.mode, room.mode);
    assert.equal(state.game, room.game, room.mode);
    if (room.mode !== 'quizrace') assert.equal(state.phase, room.phase, room.mode + ' is at the same step');
  }
});

test('Showdown preserves its captains, round win and private phone seat across a server handover', async t => {
  const first = await startServer();
  t.after(first.stop);
  let api = client(first.origin);
  const settings = {mode:'showdown', category:'mixed', count:5, seconds:0, teamCount:2, privateQuestions:true};
  const {body:{code, host}} = await api('', {body:settings});
  const path = '/' + code;
  const players = [];
  for (const name of ['Ruby', 'Sapphire', 'Jade']) players.push((await api(path + '/join', {body:{name}})).body.key);
  const snap = async key => (await api(path,{key})).body;
  const advance = async () => {
    const {game, phase, index, lobbyVersion} = await snap(host);
    assert.equal((await api(path + '/advance',{key:host,body:{game,phase,index,lobbyVersion}})).status,204);
  };
  await advance();
  const before = await snap(players[1]);
  assert.ok(before.question.prompt);
  assert.equal((await snap(host)).question, undefined);
  const {makeQuestions} = await import('../questions.js');
  const {triviaFactId} = await import('../related-trivia-facts.js');
  const reference = makeQuestions('mixed', Number.MAX_SAFE_INTEGER, new Set(), before.question.type, false)
    .find(q => triviaFactId(q.prompt) === triviaFactId(before.question.prompt));
  assert.ok(reference, 'The private question must match a fact in the real library');
  const option = before.question.options.indexOf(reference.options[reference.correct]);
  assert.ok(option >= 0);
  assert.equal((await api(path + '/answer',{key:players[1],body:{game:before.game,index:before.index,option}})).status,204);
  await advance();
  const ended = await snap(host);
  assert.equal(ended.showdownRound.winner, 1);
  assert.equal(ended.teams[1].score, 1);
  const copy = (await api(path + '/keep',{key:host})).body;
  await first.stop();
  const second = await startServer();
  t.after(second.stop);
  api = client(second.origin);
  assert.equal((await api('/restore',{key:host,body:{room:copy.room}})).status,201);
  const restored = await snap(host);
  assert.deepEqual(restored.showdownRound,ended.showdownRound);
  assert.deepEqual(restored.teams,ended.teams);
  assert.deepEqual(restored.teams.map(t => t.captain),['Max','Poppy']);
  assert.equal(restored.question,undefined);
  await advance();
  const again = await snap(players[1]);
  assert.equal(again.index,before.index + 1);
  assert.equal(again.player.id,before.player.id);
  assert.equal(again.teams[again.player.team].captain,'Poppy');
  assert.notEqual(again.question.prompt,before.question.prompt);
  assert.equal(again.showdownRound,undefined);
});
