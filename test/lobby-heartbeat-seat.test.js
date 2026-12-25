import assert from 'node:assert/strict';
import { get } from 'node:http';
import { once } from 'node:events';
import { test } from 'node:test';
import { isConnected, longAway, longAwayMs, noteHere, phoneGone, reconnectWindow } from '../room-presence.js';
import { lobby, openLive, startServer, until } from './stuck-rooms-helpers.js';

test('lobby away-seat cleanup uses the heartbeat but preserves reconnect and legacy-client protection', () => {
  const now = 1_000_000;
  const grace = Math.max(longAwayMs, reconnectWindow);
  const opened = now + Math.max(grace + 2000, 7500);
  const room = {
    players: new Map([['silent', {}], ['talking', {}], ['legacy', {}], ['dropped', {}], ['computer:1', {}]]),
    waiting: new Map(),
    lastSeen: new Map([['silent', now], ['talking', now], ['legacy', now], ['dropped', now]]),
    liveConnections: new Map([['silent', {}], ['talking', {}], ['legacy', {}]]),
  };
  noteHere(room, 'silent', now);
  noteHere(room, 'talking', opened - 1000);
  assert.equal(phoneGone(room, 'silent', grace, opened), true);
  assert.equal(longAway(room, 'silent', opened - 1), false);
  assert.equal(longAway(room, 'silent', opened), true, 'a sleeping phone with a stale open stream can free its lobby seat');
  assert.equal(longAway(room, 'talking', opened), false, 'a recent heartbeat protects the seat');
  assert.equal(longAway(room, 'legacy', opened + grace), false, 'legacy clients never promised a heartbeat');
  assert.equal(longAway(room, 'dropped', now + reconnectWindow - 1), false, 'never shorten the reconnect grace');
  assert.equal(longAway(room, 'dropped', now + grace), true);
  assert.equal(longAway(room, 'computer:1', opened), false, 'computer players are not absent people');
  assert.equal(isConnected(room, 'silent', opened), true, 'quiz response-target semantics are unchanged');
  noteHere(room, 'silent', opened);
  assert.equal(longAway(room, 'silent', opened + 1), false, 'returning just in time restores protection');
});

test('a host can remove an abandoned heartbeat phone from the lobby, without removing a present phone', { timeout: 65_000 }, async t => {
  // Even with the lower test threshold, the ordinary 18-second reconnect grace and
  // the extra allowance for the last heartbeat remain in force.
  const server = await startServer(t, { LONG_AWAY_MS: '0', CAPTAIN_AWAY_MS: '600000' });
  const room = await lobby(server, { mode: 'classic', count: 5 }, 3);
  const [alex, sam, robin] = room.keys;
  const present = openLive(t, server, room.code, alex);
  const legacy = openLive(t, server, room.code, robin);
  await Promise.all([present.ready, legacy.ready]);
  // This phone promises heartbeats, then goes silent with its transport still open.
  const request = get(server.origin + '/api/rooms/' + room.code + '/live', { headers: { 'x-game-key': sam, 'x-says-here': '1' } });
  t.after(() => request.destroy());
  request.on('error', () => {});
  const [response] = await once(request, 'response');
  assert.equal(response.statusCode, 200);
  response.resume();
  response.on('error', () => {});
  let state = await room.view();
  assert.equal((await server.call(room.path + '/remove-seat', room.host, { game: state.game, player: room.ids[1] })).status, 409);
  state = await until(async () => {
    const view = await room.view();
    return view.awaySeats?.some(seat => seat.id === room.ids[1]) ? view : false;
  }, 'the silent phone to appear in the remove-seat list', 40_000);
  assert.equal(response.destroyed, false, 'test reproduces the half-open transport');
  assert.deepEqual(state.awaySeats.map(seat => seat.id), [room.ids[1]]);
  assert.equal((await server.call(room.path + '/remove-seat', room.host, { game: state.game, player: room.ids[2] })).status, 409);
  await server.ok(room.path + '/remove-seat', room.host, { game: state.game, player: room.ids[1] });
  assert.equal((await room.view()).playerCount, 2);
  assert.equal((await server.call(room.path, sam)).status, 403);
  await server.ok(room.path + '/join', undefined, { name: 'Sam' }, 201);
  assert.equal((await room.view()).playerCount, 3);
});
