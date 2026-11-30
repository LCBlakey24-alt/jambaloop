import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {get} from 'node:http';
import {setTimeout as pause} from 'node:timers/promises';
import {test} from 'node:test';
import {createDeck as circuitDeck} from '../colour-circuit-game.js';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';

const secret = 'card-table-http-test-only-sealing-key-2026';
const sealKey = sealingKey(secret);
const setup = mode => ({mode, category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual'});

async function startServer(t) {
  const child = spawn(process.execPath, ['server.js'], {cwd:new URL('..', import.meta.url).pathname,
    env:{...process.env, PORT:'0', PUBLIC_URL:'', ROOM_SEAL_KEY:secret, ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:''},
    stdio:['ignore','pipe','pipe']});
  let errors = '';
  child.stderr.on('data', chunk => {errors += String(chunk);});
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => {throw new Error(`Card-table server exited ${status}: ${errors}`);})]);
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

async function makeRoom(server, mode, names = ['Alex', 'Sam'], settings = {}) {
  const {code, host} = await server.api('', undefined, {...setup(mode), ...settings}, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of names) keys.push((await server.api(path + '/join', undefined, {name}, 201)).key);
  return binding(server, {code, path, host, keys, mode});
}

function binding(server, original) {
  const {path, host} = original;
  const state = (key = host) => server.api(path, key);
  const advance = (key, at, status = 204) => server.api(path + '/advance', key, {game:at.game, phase:at.phase, index:at.index}, status);
  return {...original, server, api:server.api, state, advance};
}

async function startRoom(g) {await g.advance(g.keys[0] ?? g.host, await g.state());}

let sequence = 0;
function command(state, type, extra = {}) {
  const table = state.cardTable;
  return {game:state.game, gameId:table.gameId, turnId:table.turnId, revision:table.revision,
    actionId:`http-card-${++sequence}`, type, ...extra};
}

async function ownStates(g) {return Promise.all(g.keys.map(key => g.state(key)));}
function activeIndex(states) {return states.findIndex(state => state.player.id === state.cardTable.currentPlayerId);}
function requestFor(state) {
  const table = state.cardTable;
  const legal = new Set(table.legalCardIds);
  const chosen = table.hand.find(card => legal.has(card.id));
  if (!chosen) return command(state, table.canKeep ? 'keep' : table.canEnd ? 'end' : 'draw');
  return command(state, 'play', {cardId:chosen.id,
    ...(chosen.requiresTarget ? {targetId:table.targetIds[0]} : {}),
    ...(['wild','draw4'].includes(chosen.kind) ? {colour:'teal'} : {})});
}

function assertPrivate(state, keys, ownerId) {
  const text = JSON.stringify(state);
  for (const key of keys) assert.ok(!text.includes(key), 'session credentials never belong in a public snapshot');
  const table = state.cardTable;
  if (!table) return;
  for (const key of ['deck','discard','receipts','activeIndex']) assert.equal(table[key], undefined);
  assert.equal(state.question, undefined);
  assert.equal(state.party, undefined);
  assert.equal(state.bank, undefined);
  assert.ok(table.players.every(player => !('hand' in player) && !('deck' in player) && !('discard' in player)));
  if (!ownerId) {
    assert.equal(table.hand?.length ?? 0, 0);
    assert.deepEqual(table.legalCardIds, []);
    assert.equal(table.drawnCardId, undefined);
  } else {
    const hand = new Set(table.hand.map(card => card.id));
    assert.ok(table.legalCardIds.every(id => hand.has(id)), 'legal moves contain only the authenticated owner’s card IDs');
    if (table.currentPlayerId !== ownerId || table.phase !== 'playing') assert.deepEqual(table.legalCardIds, []);
  }
}

async function openLive(t, server, code, key) {
  const lines = [];
  const request = get(`${server.origin}/api/rooms/${code}/live`, {headers:{'x-game-key':key}});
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
  const deadline = Date.now() + 5000;
  while (!predicate()) {
    if (Date.now() > deadline) assert.fail(message);
    await pause(20);
  }
}

// Scenarios are injected through genuine authenticated sealed restore, using a
// key confined to this test. No production fixture route or client deck override.
async function preparedRoom(t, mode, mutate, names = ['Alex','Sam','Robin']) {
  const source = await startServer(t);
  const original = await makeRoom(source, mode, names);
  await startRoom(original);
  const stored = await original.api(original.path + '/keep', original.host);
  const {room} = openKept(sealKey, stored.room, stored.faces);
  mutate(room);
  room.phase = 'card-table';
  room.index = room.cardTable.turnNumber - 1;
  const prepared = keepRoom(sealKey, room);
  await source.stop();
  const server = await startServer(t);
  await server.api('/restore', original.host, {room:prepared.room, faces:prepared.faces}, 201);
  return binding(server, original);
}

test('card-table setup enforces 2–4 / 2–8 individual players and rejects quiz/After Hours fields', async t => {
  const server = await startServer(t);
  for (const [mode, limit] of [['relicriot',4], ['colourcircuit',8]]) {
    for (const invalid of [{format:'estimate'}, {playStyle:'teams'}, {category:'science'}, {privateQuestions:true},
      {customQuiz:{}}, {afterDark:true}, {questionDifficulty:'easy'}, {count:5}]) {
      await server.api('', undefined, {...setup(mode), ...invalid}, 400);
    }
    const g = await makeRoom(server, mode, ['Alex'], {seconds:20, autoReveal:true});
    const lobby = await g.state();
    assert.equal(lobby.seconds, 0);
    assert.equal(lobby.autoReveal, false);
    await g.advance(g.host, lobby, 409);
    for (let index = 1; index < limit; index++) await g.api(g.path + '/join', undefined, {name:`Player ${index}`}, 201);
    await g.api(g.path + '/join', undefined, {name:'Overflow'}, 409);
    await startRoom(g);
    const table = await g.state();
    assert.equal(table.phase, 'card-table');
    assert.equal(table.ends, 0);
    assert.equal(table.cardTable.players.length, limit);
    assertPrivate(table, [g.host, ...g.keys]);
  }
});

for (const mode of ['colourcircuit', 'relicriot']) {
  test(`${mode}: authenticated HTTP/live views isolate hands and reject bypass, replay and malformed actions`, async t => {
    const server = await startServer(t);
    const g = await makeRoom(server, mode, ['Alex','Sam','Robin']);
    await startRoom(g);
    const states = await ownStates(g);
    const index = activeIndex(states);
    assert.ok(index >= 0);
    const key = g.keys[index], initial = states[index];
    const otherIndex = (index + 1) % states.length;
    const waiting = (await g.api(g.path + '/join', undefined, {name:'Next game'}, 201)).key;
    const allKeys = [g.host, ...g.keys, waiting];
    assert.equal((await g.state(waiting)).cardTable, undefined);
    await g.api(g.path, undefined, undefined, 403);
    await g.api(g.path + '/live', undefined, undefined, 403);
    const streams = await Promise.all(allKeys.map(key => openLive(t, server, g.code, key)));
    const play = requestFor(initial);
    for (const wrong of [undefined, g.host, g.keys[otherIndex], waiting]) {
      await g.api(g.path + '/card-table', wrong, {...play, role:'host', playerId:initial.player.id}, 403);
    }
    await g.advance(g.host, await g.state(), 409);
    await g.advance(g.keys[0], await g.state(g.keys[0]), 409);
    await g.api(g.path + '/card-table', key, {...play, type:'pass'}, 400);
    await g.api(g.path + '/card-table', key, {...play, type:'advance'}, 400);
    await g.api(g.path + '/card-table', key, {...play, actionId:undefined}, 400);
    await g.api(g.path + '/card-table', key, {...play, game:0}, 409);
    await g.api(g.path + '/card-table', key, {...play, gameId:'old'}, 409);
    await g.api(g.path + '/card-table', key, {...play, revision:999}, 409);
    await g.api(g.path + '/card-table', key, play);
    const after = await g.state(key);
    assert.equal(after.cardTable.revision, initial.cardTable.revision + 1);
    await g.api(g.path + '/card-table', key, play);
    assert.equal((await g.state(key)).cardTable.revision, after.cardTable.revision);
    await g.api(g.path + '/card-table', key, {...play, actionId:'old-screen'}, 409);
    await g.api(g.path + '/card-table', key, {...play, cardId:'different-card'}, 409);
    await until(() => streams.every((stream, streamIndex) => stream.lines.some(line => streamIndex === allKeys.length - 1
      ? line.phase === 'waiting' : line.cardTable?.revision === after.cardTable.revision)), 'private live snapshots did not arrive');
    for (let streamIndex = 0; streamIndex < streams.length; streamIndex++) {
      const ownerId = streamIndex >= 1 && streamIndex <= g.keys.length ? states[streamIndex - 1].player.id : undefined;
      for (const line of streams[streamIndex].lines.filter(line => !line.$keep)) {
        assertPrivate(line, allKeys, ownerId);
        if (streamIndex === allKeys.length - 1) assert.equal(line.cardTable, undefined);
        if (line.cardTable?.revision === 0) {
          for (const state of states) if (state.player.id !== ownerId) {
            for (const hidden of state.cardTable.hand) assert.ok(!JSON.stringify(line).includes(`"${hidden.id}"`), 'another initial hand never appears in this viewer’s stream');
          }
        }
      }
    }
    for (let i = 0; i < states.length; i++) assertPrivate(await g.state(g.keys[i]), allKeys, states[i].player.id);
  });

  test(`${mode}: exact hands and accepted receipts survive a real sealed handover`, async t => {
    const source = await startServer(t);
    const g = await makeRoom(source, mode);
    await startRoom(g);
    const initial = await ownStates(g);
    const index = activeIndex(initial), key = g.keys[index];
    const accepted = requestFor(initial[index]);
    await g.api(g.path + '/card-table', key, accepted);
    const before = await ownStates(g);
    const stored = await g.api(g.path + '/keep', g.host);
    await g.api(g.path + '/keep', key, undefined, 404);
    const privateBefore = openKept(sealKey, stored.room, stored.faces).room.cardTable;
    assert.ok(privateBefore.receipts.length > 0);
    assert.ok(!stored.room.includes(privateBefore.gameId));
    for (const player of privateBefore.players) for (const card of player.hand) assert.ok(!stored.room.includes(card.id));
    await source.stop();
    const server = await startServer(t);
    await server.api('/restore', key, {room:stored.room, faces:stored.faces}, 403);
    await server.api('/restore', g.host, {room:stored.room, faces:stored.faces}, 201);
    const resumed = binding(server, g);
    const after = await ownStates(resumed);
    for (let i = 0; i < before.length; i++) {
      assert.deepEqual(after[i].cardTable, before[i].cardTable);
      assertPrivate(after[i], [g.host, ...g.keys], after[i].player.id);
    }
    await resumed.api(g.path + '/card-table', key, accepted);
    assert.equal((await resumed.state(key)).cardTable.revision, before[index].cardTable.revision);
    const keptAgain = await resumed.api(g.path + '/keep', g.host);
    const privateAfter = openKept(sealKey, keptAgain.room, keptAgain.faces).room.cardTable;
    assert.deepEqual(privateAfter, privateBefore, 'retry after restore cannot draw, damage or clear a receipt');
    const current = after[activeIndex(after)];
    await resumed.api(g.path + '/card-table', g.keys[activeIndex(after)], requestFor(current));
    assert.equal((await resumed.state()).cardTable.revision, privateBefore.revision + 1);
  });

  test(`${mode}: a complete public-controller game records authoritative Game Night ranks once and rematches cleanly`, async t => {
    const server = await startServer(t);
    const g = await makeRoom(server, mode);
    await startRoom(g);
    const identity = await ownStates(g);
    const keysById = new Map(identity.map((state, index) => [state.player.id, g.keys[index]]));
    const waiting = (await g.api(g.path + '/join', undefined, {name:'Next round'}, 201)).key;
    const start = await g.state();
    const initialGameId = start.cardTable.gameId;
    let host = start, lastKey, lastBody, actions = 0;
    while (host.phase !== 'finished') {
      lastKey = keysById.get(host.cardTable.currentPlayerId);
      const own = await g.state(lastKey);
      lastBody = requestFor(own);
      await g.api(g.path + '/card-table', lastKey, lastBody);
      host = await g.state();
      assert.ok(++actions <= 800, 'card game must have a finite move boundary');
    }
    assert.ok(host.cardTable.winnerIds.length);
    assert.deepEqual(new Set(host.night.results[0].winners), new Set(host.cardTable.winnerIds));
    assert.equal(host.night.results.length, 1);
    assert.equal(host.night.standings.length, 2, 'waiting entrants cannot receive this game’s award');
    assert.deepEqual(host.awards, []);
    for (const result of host.cardTable.results) {
      const playerState = await g.state(keysById.get(result.id));
      assert.equal(playerState.rank, result.rank);
      const standing = host.night.standings.find(player => player.id === result.id);
      assert.equal(standing.stars, Math.max(0, 4 - result.rank));
      assert.equal(standing.wins, Number(result.rank === 1));
      assert.equal(standing.games, 1);
    }
    await g.api(g.path + '/card-table', lastKey, lastBody);
    assert.equal((await g.state()).night.results.length, 1);
    await g.api(g.path + '/rematch', g.keys[1], {game:host.game, sameGame:true}, 403);
    await g.api(g.path + '/rematch', g.keys[0], {game:host.game, sameGame:true});
    const lobby = await g.state();
    assert.equal(lobby.phase, 'lobby');
    assert.equal(lobby.mode, mode);
    assert.equal(lobby.game, host.game + 1);
    assert.equal(lobby.cardTable, undefined);
    assert.equal(lobby.playerCount, 3);
    assert.ok(lobby.players.every(player => player.score === 0));
    assert.equal((await g.state(waiting)).phase, 'lobby');
    await g.advance(g.keys[0], lobby);
    const replay = await g.state();
    assert.equal(replay.cardTable.players.length, 3);
    assert.notEqual(replay.cardTable.gameId, initialGameId);
    assert.equal(replay.cardTable.revision, 0);
    assert.equal(replay.cardTable.turnNumber, 1);
    await g.api(g.path + '/card-table', lastKey, lastBody, 409);
  });
}

test('Colour Circuit turn-limit ties remain shared in phone results and the full Game Night recap', async t => {
  const g = await preparedRoom(t, 'colourcircuit', room => {
    const table = room.cardTable;
    const cards = circuitDeck(), byId = new Map(cards.map(card => [card.id,card]));
    const hands = [['coral-2-1','amber-1-1'], ['teal-3-1'], ['violet-4-1']];
    table.players.forEach((player,index) => player.hand = hands[index].map(id => byId.get(id)));
    table.discard = [byId.get('coral-5-1')];
    const used = new Set([...hands.flat(), 'coral-5-1']);
    table.deck = cards.filter(card => !used.has(card.id));
    table.activeIndex = 0;
    table.currentPlayerId = table.players[0].id;
    table.activeColour = 'coral';
    table.completedTurns = table.turnLimit - 1;
    table.turnNumber = table.turnLimit;
    table.turnId = table.gameId + ':' + table.turnNumber;
  });
  const states = await ownStates(g), index = activeIndex(states);
  await g.api(g.path + '/card-table', g.keys[index], command(states[index], 'play', {cardId:'coral-2-1'}));
  const end = await g.state();
  assert.equal(end.cardTable.finishReason, 'turn-limit');
  assert.equal(end.cardTable.winnerIds.length, 3);
  assert.deepEqual(end.cardTable.results.map(row => row.rank), [1,1,1]);
  assert.equal(end.night.results[0].winners.length, 3);
  assert.ok(end.night.standings.every(row => row.stars === 3 && row.wins === 1));
  assert.ok((await ownStates(g)).every(state => state.rank === 1));
  const recap = await g.api(g.path + '/recap', g.host);
  assert.ok(recap.night.results[0].participants.every(player => player.placing === 1));
});

test('Relic Riot simultaneous storm knockout preserves a shared win through server scoring', async t => {
  const g = await preparedRoom(t, 'relicriot', room => {
    const table = room.cardTable;
    table.round = 19;
    table.activeIndex = table.players.length - 1;
    table.currentPlayerId = table.players[table.activeIndex].id;
    table.cardsPlayed = 1;
    table.playsRemaining = 1;
    for (const player of table.players) {player.health = 12; player.shield = 5;}
  });
  const states = await ownStates(g), index = activeIndex(states);
  await g.api(g.path + '/card-table', g.keys[index], command(states[index], 'end'));
  const end = await g.state();
  assert.equal(end.cardTable.finishReason, 'storm-draw');
  assert.equal(end.cardTable.winnerIds.length, 3);
  assert.ok(end.cardTable.results.every(row => row.rank === 1));
  assert.equal(end.night.results[0].winners.length, 3);
  assert.ok(end.night.standings.every(row => row.stars === 3 && row.wins === 1));
  assert.ok((await ownStates(g)).every(state => state.rank === 1));
});
