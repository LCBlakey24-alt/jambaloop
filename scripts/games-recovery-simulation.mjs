// Full HTTP/NDJSON rehearsals, with real reconnect grace and no injected room
// state. Run with Node 22: node scripts/games-recovery-simulation.mjs
// By default this starts/stops a local server. SITE may name an existing local
// server instead. Public hosts are refused; the live site is never contacted.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {get} from 'node:http';
import {performance} from 'node:perf_hooks';
import {startServer, until} from '../test/stuck-rooms-helpers.js';

const cleanups = [];
const ownedRooms = [];
async function connectServer() {
  if (!process.env.SITE) return startServer({after: callback => cleanups.push(callback)}, {
    PORT: process.env.RECOVERY_PORT || '0',
  });
  const url = new URL(process.env.SITE);
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'SITE must be a local test server');
  assert.equal(url.protocol, 'http:', 'Use HTTP on the local test server');
  assert.ok(!url.username && !url.password && url.pathname === '/' && !url.search && !url.hash);
  const call = async (path, key, body) => {
    const response = await fetch(url.origin + '/api/rooms' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {'content-type': 'application/json', ...(key ? {'x-game-key': key} : {})},
      ...(body === undefined ? {} : {body: JSON.stringify(body)}), signal: AbortSignal.timeout(10_000),
    });
    const text = await response.text();
    return {status: response.status, body: text ? JSON.parse(text) : undefined};
  };
  return {origin: url.origin, call};
}
const server = await connectServer();
// Even a failing check must not print keys, private roles, hands or responses.
// Use this wrapper for both a borrowed server and the self-started test helper.
server.ok = async (path, key, body, status = body === undefined ? 200 : 204) => {
  const result = await server.call(path, key, body);
  const route = path ? '/:room' + path.slice(path.indexOf('/', 1) < 0 ? path.length : path.indexOf('/', 1)) : '';
  const method = body === undefined ? 'GET' : 'POST';
  assert.equal(result.status, status, `${method} /api/rooms${route}: unexpected status`);
  return result.body;
};
const streams = [];
const results = [];
let sequence = 0;

function live(room, key) {
  const request = get(`${server.origin}/api/rooms/${room.code}/live`, {headers: {'x-game-key': key}});
  request.on('error', () => {});
  const stream = {snapshots: [], close: () => request.destroy()};
  const connectionTimer = setTimeout(() => request.destroy(new Error('Live connection timed out')), 10_000);
  request.once('response', () => clearTimeout(connectionTimer));
  request.once('close', () => clearTimeout(connectionTimer));
  stream.ready = once(request, 'response').then(([response]) => {
    assert.equal(response.statusCode, 200);
    response.setEncoding('utf8');
    response.on('error', () => {});
    let buffer = '';
    response.on('data', chunk => {
      buffer += chunk;
      let newline;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (line[0] !== '{') continue;
        stream.snapshots.push(JSON.parse(line));
        // Long twelve-phone matches must not retain every historical payload.
        if (stream.snapshots.length > 8) stream.snapshots.shift();
      }
    });
  });
  streams.push(stream);
  return stream;
}

async function createRoom(mode, count, extra = {}) {
  const settings = {
    mode, category: 'mixed', format: mode === 'tracks' ? 'mixed' : 'choice',
    count: mode === 'tracks' ? 3 : 1, seconds: 0,
    playStyle: mode === 'tracks' ? 'teams' : 'individual',
    ...(mode === 'tracks' ? {teamCount: 2} : {}), ...extra,
  };
  const created = await server.ok('', undefined, settings, 201);
  const room = {...created, path: '/' + created.code, keys: [], ids: [], phones: new Map()};
  room.state = (key = room.host) => server.ok(room.path, key);
  room.post = (route, key, body, status = 204) => server.ok(room.path + route, key, body, status);
  room.advance = async (key = room.host) => {
    const state = await room.state();
    await room.post('/advance', key, {
      game: state.game, index: state.index, phase: state.phase,
      lobbyVersion: state.lobbyVersion, clockVersion: state.clockVersion,
    });
  };
  ownedRooms.push(room);
  for (let index = 0; index < count; index++) {
    const joined = await room.post('/join', undefined, {name: `Rehearsal ${index + 1}`}, 201);
    room.keys.push(joined.key);
    room.ids.push((await room.state(joined.key)).player.id);
    room.phones.set(joined.key, live(room, joined.key));
  }
  room.tv = live(room, room.host);
  await Promise.all([room.tv.ready, ...[...room.phones.values()].map(stream => stream.ready)]);
  return room;
}

function noCredentials(room, state) {
  const text = JSON.stringify(state);
  for (const key of [room.host, ...room.keys]) {
    assert.ok(!text.includes(key), 'Room views must not contain session credentials');
  }
}

function neutralBloodmoon(room, state) {
  // Both ordinary HTTP and recent real TV stream snapshots must stay neutral.
  for (const snapshot of [state, ...room.tv.snapshots.filter(item => item.party?.type === 'bloodmoon')]) {
    noCredentials(room, snapshot);
    assert.ok(snapshot.party.you === undefined, 'The TV stream contains no private role view');
    if (snapshot.phase !== 'finished') assert.ok(snapshot.party.seats.filter(seat => seat.alive)
      .every(seat => seat.role === undefined), 'The TV stream must not reveal living roles');
  }
  noCredentials(room, state);
  assert.ok(state.party.you === undefined, 'The neutral TV has no private role or cipher');
  if (state.phase !== 'finished') {
    assert.ok(state.party.seats.filter(seat => seat.alive).every(seat => seat.role === undefined),
      'Living roles remain private');
  }
}

function neutralTable(room, state) {
  for (const snapshot of room.tv.snapshots.filter(item => item.cardTable)) {
    noCredentials(room, snapshot);
    assert.ok(Array.isArray(snapshot.cardTable.hand) && snapshot.cardTable.hand.length === 0, 'The TV stream sees no private hand');
  }
  noCredentials(room, state);
  assert.ok(Array.isArray(state.cardTable.hand) && state.cardTable.hand.length === 0, 'The TV sees no private hand');
  for (const field of ['deck', 'discard', 'receipts', 'activeIndex']) {
    assert.ok(state.cardTable[field] === undefined, 'No private table field: ' + field);
  }
  for (const player of state.cardTable.players) {
    for (const field of ['hand', 'deck', 'discard']) assert.ok(player[field] === undefined, 'No private player field: ' + field);
  }
}

const partyTokens = state => ({game: state.game, index: state.index, night: state.party?.night});
const cardCommand = (state, type, extra = {}) => ({
  game: state.game, gameId: state.cardTable.gameId, turnId: state.cardTable.turnId,
  revision: state.cardTable.revision, actionId: 'rehearsal-' + (++sequence), type, ...extra,
});

async function reconnect(room, key) {
  const stream = live(room, key);
  room.phones.set(key, stream);
  await stream.ready;
  const state = await room.state(key);
  const restored = await until(() => stream.snapshots.find(snapshot => snapshot.game === state.game &&
    snapshot.phase === state.phase && snapshot.player?.id === state.player.id), 'private reconnect snapshot');
  noCredentials(room, restored);
  if (state.party?.type === 'bloodmoon') assert.ok(restored.party.you.role === state.party.you.role, 'Private role survives stream reconnect');
  if (state.cardTable) assert.ok(JSON.stringify(restored.cardTable.hand) === JSON.stringify(state.cardTable.hand), 'Private hand survives stream reconnect');
  return state;
}

function closeRoom(room) {
  for (const stream of room.phones.values()) stream.close();
  room.tv.close();
}

async function waitFor(room, predicate, message) {
  // Presence uses the real 18-second grace and a three-second sweep. Polling
  // as the TV does not refresh the absent phone's activity timestamp.
  return until(async () => {
    const state = await room.state();
    return predicate(state) ? state : false;
  }, message, 30_000);
}

async function assertRematch(room, finished, expectedPlayers) {
  // Whoever is captain now: the role moves on when a captain's phone goes away during the rehearsal.
  const captains = [];
  for (const key of room.keys) if ((await room.state(key)).isCaptain) captains.push(key);
  assert.equal(captains.length, 1, 'There is always exactly one captain');
  await room.post('/rematch', captains[0], {game: finished.game, sameGame: true});
  const lobby = await room.state();
  assert.equal(lobby.phase, 'lobby');
  assert.equal(lobby.playerCount, expectedPlayers);
  for (let index = 0; index < room.keys.length; index++) {
    assert.equal((await room.state(room.keys[index])).player.id, room.ids[index], 'Player identity survives rematch');
  }
}

async function bloodmoon(count) {
  const room = await createRoom('bloodmoon', count);
  try {
    await room.advance();
    const dealt = await Promise.all(room.keys.map(key => room.state(key)));
    const players = dealt.map((state, index) => ({
      key: room.keys[index], id: state.player.id, role: state.party.you.role,
    }));
    assert.equal(players.filter(player => player.role === 'vampire').length, count === 6 ? 1 : 2);
    neutralBloodmoon(room, await room.state());
    for (const player of players) {
      await room.post('/party', player.key, {...partyTokens(await room.state(player.key)), action: 'ready'});
    }
    assert.equal((await room.state()).phase, 'blood-night');

    const absent = players.find(player => player.role === 'villager');
    const victim = players.find(player => player.role === 'villager' && player !== absent);
    const vampire = players.find(player => player.role === 'vampire');
    const night = (await room.state()).party.night;
    room.phones.get(absent.key).close();
    let accepted;
    for (const player of players.filter(player => player !== absent)) {
      const state = await room.state(player.key);
      const target = ['vampire', 'warden'].includes(player.role) ? victim.id : vampire.id;
      const body = {...partyTokens(state), action: 'night', id: target};
      await room.post('/party', player.key, body);
      if (player.role !== 'vampire') accepted ??= {key: player.key, body};
    }
    await room.post('/party', accepted.key, accepted.body);
    assert.equal((await room.state()).phase, 'blood-night', 'The absent phone retains its reconnect grace');
    neutralBloodmoon(room, await room.state());
    const dawn = await waitFor(room, state => state.phase === 'blood-dawn', 'night to complete after presence expiry');
    assert.ok(dawn.party.dawn.victim === null, 'The Warden protects the selected victim');
    const returned = await reconnect(room, absent.key);
    assert.ok(returned.party.you.role === 'villager', 'The returning phone retains its own role');
    assert.equal(returned.player.id, absent.id);
    await room.post('/party', absent.key, {
      game: returned.game, index: returned.index, night, action: 'night', id: vampire.id,
    }, 409);

    // The coordinator chooses ballots to exercise a definite village victory.
    // This is state-transition coverage, not a strategy or human balance test.
    for (let round = 0; round < 5; round++) {
      let state = await room.state();
      if (state.phase === 'blood-dawn') await room.advance();
      state = await room.state();
      if (state.phase === 'finished') break;
      assert.equal(state.phase, 'blood-day');
      await room.advance();
      state = await room.state();
      assert.equal(state.phase, 'blood-vote');
      const living = players.filter(player => state.party.seats.find(seat => seat.id === player.id).alive);
      const target = living.find(player => player.role === 'vampire');
      let ballot;
      for (const player of living) {
        const mine = await room.state(player.key);
        const body = {...partyTokens(mine), action: 'vote', id: player.id === target.id ? 'abstain' : target.id};
        await room.post('/party', player.key, body);
        ballot ??= {key: player.key, body};
      }
      assert.equal((await room.state()).phase, 'blood-verdict');
      const late = await server.call(room.path + '/party', ballot.key, ballot.body);
      // An eliminated voter is forbidden; a surviving voter is stale.
      assert.ok([403, 409].includes(late.status), 'A late ballot is refused');
      await room.advance();
      state = await room.state();
      if (state.phase === 'finished') break;
      assert.equal(state.phase, 'blood-night');
      neutralBloodmoon(room, state);
      const survivors = players.filter(player => state.party.seats.find(seat => seat.id === player.id).alive);
      for (const player of survivors) {
        const mine = await room.state(player.key);
        const target = survivors.find(other => other.id !== player.id && other.id !== mine.party.you.barred &&
          (player.role !== 'vampire' || other.role !== 'vampire'));
        await room.post('/party', player.key, {...partyTokens(mine), action: 'night', id: target.id});
      }
      assert.equal((await room.state()).phase, 'blood-dawn');
    }
    const finished = await room.state();
    assert.equal(finished.phase, 'finished');
    assert.equal(finished.party.winner, 'village');
    assert.equal(finished.night.results.length, 1);
    assert.equal(finished.night.standings.length, count);
    neutralBloodmoon(room, finished);
    for (const player of players) {
      const own = await room.state(player.key);
      const won = player.role !== 'vampire';
      const alive = finished.party.seats.find(seat => seat.id === player.id).alive;
      assert.equal(own.player.score, won ? (alive ? 400 : 300) : 0, 'Faction and survival points match the final verdict');
      const standing = finished.night.standings.find(row => row.id === player.id);
      assert.equal(standing.stars, won ? 3 : 2, 'Evening stars follow the faction, including fallen winners');
      assert.equal(standing.games, 1);
    }
    await assertRematch(room, finished, count);
    return {game: 'Bloodmoon', players: count, result: 'private roles, night disconnect/return, late actions, village finish and rematch'};
  } finally {
    closeRoom(room);
  }
}

async function fork(count) {
  const room = await createRoom('tracks', count);
  try {
    await room.advance();
    const driven = new Set();
    const expectedScores = new Map(room.ids.map(id => [id, 0]));
    for (let round = 0; round < count; round++) {
      let host = await room.state();
      assert.equal(host.total, count);
      assert.equal(host.phase, 'party-teams', 'Every round opens on the teams');
      await room.advance();
      const own = await Promise.all(room.keys.map(key => room.state(key)));
      const driver = own.findIndex(state => state.party.driverTurn);
      assert.ok(driver >= 0 && !driven.has(driver), 'Every player drives once');
      driven.add(driver);
      assert.ok(own[driver].party.hand === undefined, 'The Driver cannot see a team hand');
      assert.ok(host.party.hand === undefined, 'The TV cannot see a team hand');
      for (let step = 0; step < 3; step++) {
        for (let index = 0; index < count; index++) {
          if (index === driver) continue;
          const state = await room.state(room.keys[index]);
          assert.equal(state.party.hand.length, 3);
          await room.post('/party', room.keys[index], {
            game: state.game, index: state.index, action: 'card', step, option: index % 3,
          });
        }
        assert.equal((await room.state()).phase, 'party-placed');
        assert.ok((await room.state(room.keys[(driver + 1) % count])).party.hand === undefined, 'No next hand during the placement reveal');
        for (const track of ['A', 'B']) await room.advance(); // one prompt at a time
      }
      host = await room.state();
      assert.equal(host.phase, 'party-judge');
      const verdict = {game: host.game, index: host.index, action: 'judge', track: round % 2};
      await room.post('/party', room.host, verdict, 403);
      if (round === 0) {
        room.phones.get(room.keys[driver]).close();
        await waitFor(room, state => state.party.canJudge, 'TV fallback after the Driver disconnects');
        await room.post('/party', room.host, verdict);
        await reconnect(room, room.keys[driver]);
      } else {
        await room.post('/party', room.keys[driver], verdict);
      }
      for (const state of own) {
        if (state.player.team === 1 - verdict.track) expectedScores.set(state.player.id, expectedScores.get(state.player.id) + 100);
      }
      const revealed = await room.state();
      assert.equal(revealed.phase, 'party-reveal');
      for (const player of revealed.players) assert.equal(player.score, expectedScores.get(player.id), 'Only the spared track scores');
      await room.post('/party', room.keys[driver], verdict, 409);
      assert.ok(JSON.stringify((await room.state()).players) === JSON.stringify(revealed.players), 'A repeated verdict changes no scores');
      noCredentials(room, revealed);
      await room.advance();
    }
    const finished = await room.state();
    assert.equal(finished.phase, 'finished');
    assert.equal(driven.size, count);
    assert.equal(finished.night.results.length, 1);
    assert.equal(finished.night.standings.length, count);
    await assertRematch(room, finished, count);
    return {game: 'Fork in the Tracks', players: count, result: 'full Driver rotation, private hands, fallback, one-time scoring and rematch'};
  } finally {
    closeRoom(room);
  }
}

async function relic(count, battle) {
  const room = await createRoom('relicriot', count, {relicBattle: battle});
  try {
    await room.advance();
    const choices = (await room.state()).cardTable.characters;
    for (let index = 0; index < count; index++) {
      const state = await room.state(room.keys[index]);
      await room.post('/card-table', room.keys[index], cardCommand(state, 'pick', {characterId: choices[index].id}));
    }
    let host = await room.state();
    assert.equal(host.cardTable.phase, 'playing');
    const activeKey = room.keys[room.ids.indexOf(host.cardTable.currentPlayerId)];
    const before = await room.state(activeKey);
    assert.ok(before.cardTable.hand.length);
    neutralTable(room, host);
    await room.post('/card-table-pass', room.host, cardCommand(host, 'pass', {confirm: true}), 409);
    room.phones.get(activeKey).close();
    host = await waitFor(room, state => state.cardTable.canPass, 'disconnected active turn to become passable');
    await room.post('/card-table-pass', room.host, cardCommand(host, 'pass', {confirm: true}));
    const returned = await reconnect(room, activeKey);
    assert.equal(returned.player.id, before.player.id);
    assert.ok(returned.cardTable.hand.length);

    let actions = 0, lastKey, lastBody;
    while ((host = await room.state()).phase !== 'finished') {
      lastKey = room.keys[room.ids.indexOf(host.cardTable.currentPlayerId)];
      const own = await room.state(lastKey);
      const table = own.cardTable;
      const chosen = table.hand.find(card => table.legalCardIds.includes(card.id));
      assert.ok(chosen || table.canEnd, 'The active controller has a legal next action');
      lastBody = chosen ? cardCommand(own, 'play', {
        cardId: chosen.id, ...(chosen.requiresTarget ? {targetId: table.targetIds[0]} : {}),
      }) : cardCommand(own, 'end');
      if (actions === 0) {
        await room.post('/card-table', room.keys.find(key => key !== lastKey), lastBody, 403);
        await room.post('/card-table', room.host, lastBody, 403);
      }
      await room.post('/card-table', lastKey, lastBody);
      const after = await room.state();
      if (actions % 10 === 0) {
        await room.post('/card-table', lastKey, lastBody);
        assert.equal((await room.state()).cardTable.revision, after.cardTable.revision, 'An accepted retry is applied once');
        neutralTable(room, after);
      }
      assert.ok(++actions < 1800, 'The match has a finite move boundary');
    }
    const finished = await room.state();
    assert.ok(finished.cardTable.winnerIds.length);
    assert.equal(finished.night.results.length, 1);
    assert.equal(finished.night.standings.length, count);
    assert.deepEqual(new Set(finished.night.results[0].winners), new Set(finished.cardTable.winnerIds));
    for (const result of finished.cardTable.results) {
      const standing = finished.night.standings.find(row => row.id === result.id);
      assert.equal(standing.stars, Math.max(0, 4 - result.rank), 'Card-table ranks determine evening stars');
      assert.equal(standing.games, 1);
      const own = await room.state(room.keys[room.ids.indexOf(result.id)]);
      assert.equal(own.rank, result.rank, 'Phone, TV and evening rank agree');
    }
    await assertRematch(room, finished, count);
    await room.advance();
    assert.equal((await room.state()).cardTable.phase, 'picking');
    await room.post('/card-table', lastKey, lastBody, 409);
    return {game: 'Relic Riot', players: count, battle, actions,
      result: 'private hands, absent-turn pass, complete public-controller match, retries and rematch'};
  } finally {
    closeRoom(room);
  }
}

const started = performance.now();
try {
  for (const run of [() => bloodmoon(6), () => bloodmoon(12), () => fork(6), () => fork(12),
    () => relic(6, 'ffa'), () => relic(12, 'ffa'), () => relic(12, 'teams')]) {
    const result = await run();
    results.push(result);
    console.log('PASS', JSON.stringify(result));
  }
  if (server.errors) assert.ok(server.errors() === '', 'No server errors during the rehearsals');
  console.log(`PASS all ${results.length} recovery rehearsals in ${((performance.now() - started) / 1000).toFixed(1)}s`);
} finally {
  // Only rooms created by this runner are touched. In external-server mode,
  // return unfinished matches to their own lobby before releasing the streams.
  if (process.env.SITE) await Promise.allSettled(ownedRooms.map(async room => {
    const state = await room.state();
    if (!['lobby', 'finished'].includes(state.phase)) {
      await room.post('/end-game', room.host, {game: state.game, confirm: true});
    }
  }));
  for (const stream of streams) stream.close();
  for (const cleanup of cleanups.reverse()) await cleanup();
}
