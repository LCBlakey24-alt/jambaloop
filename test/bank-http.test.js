import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {get} from 'node:http';
import {setTimeout as pause} from 'node:timers/promises';
import {test} from 'node:test';
import {act, createDeck, createGame} from '../bank-game.js';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';
import {reconnectWindow} from '../room-presence.js';

const secret = 'bank-http-handover-test-key-2026';
const sealKey = sealingKey(secret);
const setup = {mode:'bank', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual'};

async function startServer(t) {
  const child = spawn(process.execPath, ['server.js'], {cwd:new URL('..', import.meta.url).pathname,
    env:{...process.env, PORT:'0', PUBLIC_URL:'', ROOM_SEAL_KEY:secret, ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:''},
    stdio:['ignore', 'pipe', 'pipe']});
  let errors = '';
  child.stderr.on('data', chunk => { errors += String(chunk); });
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => { throw new Error('Bank test server exited ' + status + ': ' + errors); })]);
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
  return {origin, api, stop};
}

async function makeRoom(server, settings = {}, names = ['Alex', 'Sam']) {
  const {api} = server;
  const {code, host} = await api('', undefined, {...setup, ...settings}, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of names) keys.push((await api(path + '/join', undefined, {name}, 201)).key);
  const state = (key = host) => api(path, key);
  const advance = (key, at, status = 204) => api(path + '/advance', key, {game:at.game, phase:at.phase, index:at.index}, status);
  return {code, path, host, keys, state, advance, api, server};
}

// Deterministic scenarios use the real sealed-room restore, with a key confined
// to this test process. There is no production deck override or fixture route.
async function fixture(t, {prefix = ['clubs-2', 'hearts-4', 'spades-6', 'diamonds-8'], bank = 0,
  otherBank = 0, guesses = 0, target = 20, jokerCount = 2} = {}) {
  const source = await startServer(t);
  const original = await makeRoom(source, {bankTarget:target, bankJokerCount:jokerCount});
  await original.advance(original.keys[0], await original.state());
  const sealed = await original.api(original.path + '/keep', original.host);
  const {room} = openKept(sealKey, sealed.room, sealed.faces);
  const cards = createDeck({jokerCount});
  const deck = [...prefix.map(id => cards.find(card => card.id === id)), ...cards.filter(card => !prefix.includes(card.id))];
  let bankState = createGame({gameId:room.bank.gameId, players:[...room.players.values()], target, jokerCount},
    {deckFactory:() => structuredClone(deck)});
  bankState.players[0].bank = bank;
  bankState.players[1].bank = otherBank;
  for (let i = 0; i < guesses; i++) {
    const played = act(bankState, {role:'player', playerId:bankState.currentPlayerId}, {
      gameId:bankState.gameId, turnId:bankState.turnId, revision:bankState.revision,
      actionId:'fixture-' + i, type:'predict', direction:'higher',
    });
    assert.equal(played.ok, true);
    bankState = played.state;
  }
  room.bank = bankState;
  room.phase = 'bank-turn';
  for (const player of room.players.values()) player.score = bankState.players.find(entry => entry.id === player.id).bank;
  const prepared = keepRoom(sealKey, room);
  await source.stop();
  const server = await startServer(t);
  await server.api('/restore', original.host, {room:prepared.room, faces:prepared.faces}, 201);
  const api = server.api, path = original.path, host = original.host;
  const state = (key = host) => api(path, key);
  const advance = (key, at, status = 204) => api(path + '/advance', key, {game:at.game, phase:at.phase, index:at.index}, status);
  return {...original, server, api, state, advance};
}

let sequence = 0;
const command = (state, type, extra = {}) => ({game:state.game, gameId:state.bank.gameId,
  turnId:state.bank.turnId, revision:state.bank.revision, actionId:'http-' + (++sequence), type, ...extra});

function assertPrivate(state, keys) {
  const text = JSON.stringify(state);
  for (const key of keys) assert.ok(!text.includes(key), 'session credential must not be in a public snapshot');
  if (state.bank) {
    for (const key of ['deck', 'cursor', 'receipts', 'activeIndex']) assert.equal(state.bank[key], undefined);
    assert.equal(state.question, undefined, 'Bank contains no quiz questions');
    assert.equal(state.party, undefined, 'Bank does not instantiate a quiz/party engine');
  }
}

async function openLive(t, server, code, key) {
  const lines = [];
  const request = get(server.origin + '/api/rooms/' + code + '/live', {headers:{'x-game-key':key}});
  request.on('error', () => {});
  t.after(() => request.destroy());
  const [response] = await once(request, 'response');
  assert.equal(response.statusCode, 200);
  response.setEncoding('utf8');
  let buffer = '';
  response.on('data', chunk => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) lines.push(JSON.parse(line));
    }
  });
  return {lines, close:() => request.destroy()};
}

async function until(predicate, message) {
  const deadline = Date.now() + 4000;
  while (!predicate()) {
    if (Date.now() > deadline) assert.fail(message);
    await pause(20);
  }
}

test('Bank HTTP setup accepts its targets/Jokers, rejects quiz/team settings and seats 2–12 players individually', async t => {
  const server = await startServer(t);
  for (const invalid of [{bankTarget:21}, {bankTarget:'20'}, {bankJokerCount:0}, {bankJokerCount:3},
    {bankJokerCount:'2'}, {format:'estimate'}, {playStyle:'teams'}, {privateQuestions:true}, {afterDark:true}]) {
    await server.api('', undefined, {...setup, ...invalid}, 400);
  }
  for (const target of [20, 30, 40]) for (const jokerCount of [1, 2]) {
    const g = await makeRoom(server, {bankTarget:target, bankJokerCount:jokerCount}, []);
    const state = await g.state();
    assert.equal(state.bankTarget, target);
    assert.equal(state.bankJokerCount, jokerCount);
    assert.equal(state.bank, undefined);
  }
  const g = await makeRoom(server, {seconds:20, autoReveal:true}, ['Alex']);
  const lobby = await g.state();
  assert.equal(lobby.bankTarget, 20);
  assert.equal(lobby.bankJokerCount, 2);
  assert.equal(lobby.seconds, 0);
  assert.equal(lobby.autoReveal, false);
  await g.advance(g.host, lobby, 409);
  // Twelve players still have a seat each; 13–30 play in crews (test/big-groups-http.test.js).
  for (let i = 1; i < 12; i++) await g.api(g.path + '/join', undefined, {name:'Player ' + i}, 201);
  await g.advance(g.keys[0], await g.state());
  const started = await g.state();
  assert.equal(started.phase, 'bank-turn');
  assert.equal(started.bank.players.length, 12);
  assert.equal(started.bank.crews, undefined, 'no crews while everyone has a seat');
  assert.equal(started.bank.run, 0);
  assert.equal(started.ends, 0);
  assertPrivate(started, [g.host, ...g.keys]);
});

test('Bank HTTP and live stream protect card ownership, future cards, exact turns and action retries', async t => {
  const g = await fixture(t);
  const [active, other] = g.keys;
  const waiting = (await g.api(g.path + '/join', undefined, {name:'Next game'}, 201)).key;
  const initial = await g.state(active);
  assert.equal(initial.bank.currentCard.id, 'clubs-2');
  assert.deepEqual(initial.bank.turnTrail.map(entry => entry.card.id), ['clubs-2']);
  assert.doesNotMatch(JSON.stringify(initial.bank), /hearts-4|spades-6|diamonds-8/);
  assert.equal((await g.state(waiting)).bank, undefined);
  await g.api(g.path, undefined, undefined, 403);
  await g.api(g.path + '/live', undefined, undefined, 403);
  const streams = await Promise.all([g.host, active, other, waiting].map(key => openLive(t, g.server, g.code, key)));
  const first = command(initial, 'predict', {direction:'higher', role:'host', playerId:initial.player.id});
  for (const key of [undefined, g.host, other, waiting]) await g.api(g.path + '/bank', key, first, 403);
  await g.advance(g.host, initial, 409);
  await g.advance(active, initial, 409);
  await g.api(g.path + '/bank', active, {...first, type:'pass'}, 400);
  await g.api(g.path + '/bank', active, {...first, actionId:undefined}, 400);
  await g.api(g.path + '/bank', active, first);
  let at = await g.state(active);
  assert.equal(at.bank.currentCard.id, 'hearts-4');
  assert.equal(at.bank.run, 1);
  assert.deepEqual(at.bank.turnTrail.map(entry => entry.card.id), ['clubs-2','hearts-4']);
  assert.equal(at.bank.latestEvent.direction, 'higher');
  assert.doesNotMatch(JSON.stringify(at.bank), /spades-6|diamonds-8/);
  await g.api(g.path + '/bank', active, first);
  assert.equal((await g.state()).bank.revision, at.bank.revision);
  await g.api(g.path + '/bank', active, {...first, actionId:'stale'}, 409);
  await g.api(g.path + '/bank', active, {...first, direction:'lower'}, 409);
  const next = command(at, 'predict', {direction:'higher'});
  const responses = await Promise.all([next, {...next, actionId:'competing'}].map(body => fetch(g.server.origin + '/api/rooms' + g.path + '/bank', {
    method:'POST', headers:{'content-type':'application/json', 'x-game-key':active}, body:JSON.stringify(body),
  })));
  assert.deepEqual(responses.map(response => response.status).sort(), [204, 409]);
  await Promise.all(responses.map(response => response.text()));
  at = await g.state(active);
  assert.equal(at.bank.currentCard.id, 'spades-6');
  assert.equal(at.bank.run, 2);
  await g.api(g.path + '/bank', active, command(at, 'bank'));
  const result = await g.state();
  assert.equal(result.phase, 'bank-result');
  assert.equal(result.bank.bank, 2);
  assert.equal(result.bank.canAdvance, true);
  assert.equal((await g.state(other)).bank.canAdvance, false);
  await g.advance(other, result, 403);
  await g.advance(active, result);
  const advanced = await g.state();
  assert.equal(advanced.bank.turnNumber, 2);
  assert.notEqual(advanced.bank.currentPlayerId, initial.player.id);
  await g.advance(active, result);
  await g.api(g.path + '/bank', active, first, 204);
  assert.equal((await g.state()).bank.revision, advanced.bank.revision);
  await until(() => streams.every(stream => stream.lines.some(line => line.bank?.turnNumber === 2 || line.phase === 'waiting')), 'live snapshots did not arrive');
  for (const stream of streams) for (const line of stream.lines) {
    assertPrivate(line, [g.host, ...g.keys, waiting]);
    if (line.bank?.turnNumber === 1) {
      const visible = line.bank.revision === 0 ? ['clubs-2'] : line.bank.revision === 1 ? ['clubs-2','hearts-4'] : ['clubs-2','hearts-4','spades-6'];
      assert.deepEqual(line.bank.turnTrail.map(entry => entry.card.id), visible);
      assert.doesNotMatch(JSON.stringify(line.bank), /diamonds-8/, 'an undrawn card never enters the public stream history');
    }
  }
});

test('Bank winner uses combined score once in Game Night and a same-room rematch admits waiting players', async t => {
  const g = await fixture(t, {prefix:['clubs-1', 'clubs-2', 'clubs-3', 'clubs-4', 'clubs-5', 'clubs-6'],
    bank:35, otherBank:35, guesses:4, target:40, jokerCount:1});
  const active = g.keys[0];
  const waiting = (await g.api(g.path + '/join', undefined, {name:'Next game'}, 201)).key;
  const before = await g.state(active);
  assert.deepEqual(before.bank.turnTrail.map(entry => entry.card.id), ['clubs-1','clubs-2','clubs-3','clubs-4','clubs-5']);
  assert.equal(before.bank.combined, 39);
  assert.equal(before.bank.finalStretch, true);
  assert.equal(before.bank.availableActions.includes('bank'), false);
  await g.api(g.path + '/bank', active, command(before, 'bank'), 409);
  const win = command(before, 'predict', {direction:'higher'});
  await g.api(g.path + '/bank', active, win);
  const finished = await g.state();
  assert.equal(finished.phase, 'finished');
  assert.deepEqual([finished.bank.bank, finished.bank.run, finished.bank.combined], [35, 5, 40]);
  assert.equal(finished.players[0].score, 40);
  assert.equal(finished.players[1].score, 35);
  assert.deepEqual(finished.night.results[0].winners, [before.player.id]);
  assert.equal(finished.night.standings.find(row => row.id === before.player.id).wins, 1);
  assert.equal(finished.night.standings.length, 2, 'queued late joins do not receive a completed-game award');
  assert.deepEqual(finished.awards, []);
  assert.equal((await g.state(active)).rank, 1);
  assert.equal((await g.state(g.keys[1])).rank, 2);
  await g.api(g.path + '/bank', active, win);
  assert.equal((await g.state()).night.results.length, 1);
  assert.equal((await g.state()).night.standings[0].games, 1);
  await g.api(g.path + '/rematch', g.keys[1], {game:finished.game, sameGame:true}, 403);
  await g.api(g.path + '/rematch', active, {game:finished.game, sameGame:true});
  const lobby = await g.state();
  assert.equal(lobby.phase, 'lobby');
  assert.equal(lobby.bank, undefined);
  assert.equal(lobby.game, finished.game + 1);
  assert.equal(lobby.bankTarget, 40);
  assert.equal(lobby.bankJokerCount, 1);
  assert.equal(lobby.playerCount, 3);
  assert.equal((await g.state(waiting)).phase, 'lobby');
  assert.ok(lobby.players.every(player => player.score === 0));
  await g.advance(active, lobby);
  const replay = await g.state();
  assert.equal(replay.bank.players.length, 3);
  assert.notEqual(replay.bank.gameId, before.bank.gameId);
  assert.equal(replay.bank.turnNumber, 1);
  await g.api(g.path + '/bank', active, win, 409);
});

test('Bank participates in the existing Game Night queue and keeps the room, phones and completed result', async t => {
  const g = await fixture(t, {prefix:['clubs-1', 'clubs-2', 'clubs-3', 'clubs-4', 'clubs-5', 'clubs-6'], bank:15, guesses:4});
  const active = g.keys[0];
  const at = await g.state(active);
  await g.api(g.path + '/playlist', active, {game:at.game, version:at.night.version, queue:['bank', 'classic']});
  await g.api(g.path + '/bank', active, command(at, 'predict', {direction:'higher'}));
  const ended = await g.state();
  await g.api(g.path + '/playlist/next', active, {game:ended.game, version:ended.night.version});
  const queued = await g.state();
  assert.equal(queued.code, g.code);
  assert.equal(queued.mode, 'bank');
  assert.equal(queued.phase, 'lobby');
  assert.equal(queued.bank, undefined);
  assert.equal(queued.bankTarget, 20);
  assert.equal(queued.bankJokerCount, 2);
  assert.equal(queued.game, ended.game + 1);
  assert.deepEqual(queued.night.queue, ['classic']);
  assert.equal(queued.night.played, 1);
  assert.equal(queued.night.results.length, 1);
  assert.equal((await g.state(active)).player.id, at.player.id);
  await g.advance(active, queued);
  assert.equal((await g.state()).phase, 'bank-turn');
});

test('Bank resumes exact cards and retry guards after a real sealed server handover without disclosing its deck', async t => {
  const g = await fixture(t);
  const active = g.keys[0];
  const commandBefore = command(await g.state(active), 'predict', {direction:'higher'});
  await g.api(g.path + '/bank', active, commandBefore);
  const before = await g.state(active);
  assert.deepEqual(before.bank.turnTrail.map(entry => entry.card.id), ['clubs-2','hearts-4']);
  const tv = await openLive(t, g.server, g.code, g.host);
  await until(() => tv.lines.length > 0, 'TV did not receive its state');
  const stored = await g.api(g.path + '/keep', g.host);
  assert.ok(!stored.room.includes(before.bank.currentCard.id));
  await g.api(g.path + '/keep', active, undefined, 404);
  await g.server.stop();
  await until(() => tv.lines.some(line => line.$keep), 'TV did not receive its final sealed copy');
  const final = tv.lines.find(line => line.$keep).$keep;
  const server = await startServer(t);
  await server.api('/restore', active, {room:final.room, faces:final.faces ?? stored.faces}, 403);
  await server.api('/restore', g.host, {room:final.room, faces:final.faces ?? stored.faces}, 201);
  const after = await server.api(g.path, active);
  assert.deepEqual(after.bank, before.bank);
  assertPrivate(after, [g.host, ...g.keys]);
  await server.api(g.path + '/bank', active, commandBefore);
  assert.equal((await server.api(g.path, active)).bank.revision, before.bank.revision);
  await server.api(g.path + '/bank', active, command(after, 'predict', {direction:'higher'}));
  const continued = await server.api(g.path, active);
  assert.equal(continued.bank.currentCard.id, 'spades-6');
  assert.equal(continued.bank.run, 2);
  assert.deepEqual(continued.bank.turnTrail.map(entry => entry.card.id), ['clubs-2','hearts-4','spades-6']);
  assert.doesNotMatch(JSON.stringify(continued.bank), /diamonds-8/);
  assert.equal(continued.bank.canPass, false);
  const copy = await server.api(g.path + '/keep', g.host);
  const restoredPrivate = openKept(sealKey, copy.room, copy.faces).room;
  assert.ok(restoredPrivate.lastSeen.get(g.keys[1]) > Date.now() + 25000, 'unreturned phones retain the additional deployment reconnect grace');
});

test('only the TV can explicitly pass a genuinely disconnected Bank phone after the existing grace', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server);
  await g.advance(g.keys[0], await g.state());
  const before = await g.state();
  const pass = command(before, 'pass', {confirm:true});
  await g.api(g.path + '/bank-pass', g.host, {...pass, confirm:false}, 400);
  await g.api(g.path + '/bank-pass', g.host, pass, 409);
  await g.api(g.path + '/bank-pass', g.keys[0], pass, 403);
  assert.equal((await g.state()).bank.canPass, false);
  await pause(reconnectWindow + 150);
  const disconnected = await g.state();
  assert.equal(disconnected.bank.canPass, true);
  assert.equal(disconnected.bank.activeConnected, false);
  assert.equal(disconnected.bank.revision, before.bank.revision, 'disconnect alone does not consume a card or advance a turn');
  assert.ok(disconnected.bank.passWarning);
  await g.api(g.path + '/bank-pass', g.host, pass);
  const ended = await g.state();
  assert.equal(ended.phase, 'bank-result');
  assert.equal(ended.bank.latestEvent.reason, 'disconnected');
  assert.equal(ended.bank.currentCard.id, before.bank.currentCard.id);
  assert.equal(ended.bank.run, 0);
  await g.api(g.path + '/bank-pass', g.host, pass);
  assert.equal((await g.state()).bank.revision, ended.bank.revision);
});
