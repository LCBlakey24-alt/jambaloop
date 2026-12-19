// Stuck rooms, item 4 (owner, 5 December 2026): remove from next game. In the lobby the TV or captain frees
// the seat of a phone that has been disconnected for a while (never a connected one). The seat stops counting
// towards the player limit and is not dealt into a card game; the person can rejoin later as a new player.
// The record is docs/STUCK_ROOMS_2026-12-05.md.
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { test } from 'node:test';
import { reconnectWindow } from '../room-presence.js';
import { names, openLive, startServer, until } from './stuck-rooms-helpers.js';

test('a seat away for a while can be removed in the lobby, freeing it for the limit and the deal; the person rejoins as new', { timeout: 90_000 }, async t => {
  const server = await startServer(t, { LONG_AWAY_MS: '1000' });
  const { code, host } = await server.ok('', undefined, { mode: 'colourcircuit', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual' }, 201);
  const path = '/' + code;
  const tv = openLive(t, server, code, host);
  await tv.ready;
  // Colour Circuit seats 30 from 19 December 2026 (crews share its eight seats above eight players;
  // docs/BIG_GROUPS_CARD_TABLES_2026-12-19.md), so the room is filled to thirty.
  const seatNames = [...names, 'Lee', ...Array.from({length:22}, (_, index) => 'Guest ' + (index + 1)), 'Gone'];
  const keys = [];
  for (const name of seatNames) keys.push((await server.ok(path + '/join', undefined, { name, attempt: 'attempt-' + name.padEnd(16, 'x') }, 201)).key);
  const gone = keys.at(-1);
  const goneId = (await server.ok(path, gone)).player.id;
  const phones = keys.slice(0, -1).map(key => openLive(t, server, code, key));
  await Promise.all(phones.map(phone => phone.ready));
  const [captain, other] = keys;
  assert.equal((await server.call(path + '/join', undefined, { name: 'Nine' })).status, 409, 'thirty seats: Colour Circuit is full');
  // Inside the grace Gone is not offered for removal and cannot be removed.
  let lobbyState = await server.ok(path, host);
  assert.deepEqual(lobbyState.awaySeats, []);
  assert.equal((await server.call(path + '/remove-seat', host, { game: lobbyState.game, player: goneId })).status, 409);
  // Away for a while: the TV's live stream is told, with no request from anyone.
  await until(() => tv.last()?.awaySeats?.some(seat => seat.id === goneId), 'the TV to be offered the away seat', reconnectWindow + 8000);
  lobbyState = await server.ok(path, host);
  assert.deepEqual(lobbyState.awaySeats, [{ id: goneId, name: 'Gone' }]);
  assert.deepEqual((await server.ok(path, captain)).awaySeats, [{ id: goneId, name: 'Gone' }], 'the captain is offered it too');
  assert.equal((await server.ok(path, other)).awaySeats, undefined, 'other phones are not');
  const otherId = (await server.ok(path, other)).player.id;
  assert.equal((await server.call(path + '/remove-seat', other, { game: lobbyState.game, player: goneId })).status, 403, 'only the TV or captain');
  assert.equal((await server.call(path + '/remove-seat', captain, { game: lobbyState.game, player: otherId })).status, 409, 'never a connected seat');
  assert.equal((await server.call(path + '/remove-seat', captain, { game: lobbyState.game - 1, player: goneId })).status, 409, 'not from an old game');
  // The captain removes it; a second press is ignored.
  const both = await Promise.all([1, 2].map(() => server.call(path + '/remove-seat', captain, { game: lobbyState.game, player: goneId })));
  assert.deepEqual(both.map(entry => entry.status), [204, 204]);
  const after = await server.ok(path, host);
  assert.equal(after.playerCount, 29);
  assert.ok(!after.players.some(player => player.id === goneId));
  assert.equal(after.lobbyVersion, lobbyState.lobbyVersion + 1, 'the lobby changed');
  assert.equal((await server.call(path, gone)).status, 403, 'the old key no longer belongs to the room');
  // The name is free and the old join retry id no longer gives the old seat back: Gone rejoins as a new player.
  const rejoined = (await server.ok(path + '/join', undefined, { name: 'Gone', attempt: 'attempt-' + 'Gone'.padEnd(16, 'x') }, 201)).key;
  assert.notEqual(rejoined, gone);
  const newId = (await server.ok(path, rejoined)).player.id;
  assert.notEqual(newId, goneId);
  assert.equal((await server.call(path + '/join', undefined, { name: 'Nine' })).status, 409, 'full again at thirty');
  // The deal: eight crew seats, none of them holding the removed seat.
  const lobbyNow = await server.ok(path, host);
  await server.ok(path + '/advance', captain, { game: lobbyNow.game, phase: 'lobby', index: 0, lobbyVersion: lobbyNow.lobbyVersion });
  const table = (await server.ok(path, host)).cardTable;
  assert.equal(table.players.length, 8);
  const dealt = table.crews.flatMap(crew => crew.members.map(member => member.id));
  assert.equal(dealt.length, 30);
  assert.ok(!dealt.includes(goneId), 'the removed seat is not dealt in');
  assert.ok(dealt.includes(newId));
  // Not during a game.
  assert.equal((await server.call(path + '/remove-seat', host, { game: lobbyNow.game, player: otherId })).status, 409);
});

test('removing the captain\'s seat hands the role on, and the removal is in the sealed copy', { timeout: 90_000 }, async t => {
  const server = await startServer(t, { LONG_AWAY_MS: '1000' });
  const { code, host } = await server.ok('', undefined, { mode: 'classic', category: 'mixed', format: 'choice', count: 5, seconds: 0 }, 201);
  const path = '/' + code;
  const tv = openLive(t, server, code, host);
  await tv.ready;
  const keys = [];
  for (const name of names.slice(0, 3)) keys.push((await server.ok(path + '/join', undefined, { name }, 201)).key);
  const captainId = (await server.ok(path, keys[0])).player.id;
  const phones = keys.slice(1).map(key => openLive(t, server, code, key));
  await Promise.all(phones.map(phone => phone.ready));
  await pause(reconnectWindow + 1500);
  const state = await server.ok(path, host);
  // The role may already have passed (the captain was away for a while); either way the seat can go.
  assert.equal((await server.call(path + '/remove-seat', host, { game: state.game, player: captainId })).status, 204);
  const after = await server.ok(path, host);
  assert.ok(after.captainId && after.captainId !== captainId, 'someone connected is captain');
  assert.equal(after.playerCount, 2);
  const copy = await server.ok(path + '/keep', host);
  await server.stop();
  const second = await startServer(t);
  assert.equal((await second.call('/restore', host, { room: copy.room, faces: copy.faces })).status, 201);
  const restored = await second.ok(path, host);
  assert.equal(restored.playerCount, 2);
  assert.equal((await second.call(path, keys[0])).status, 403, 'the removed key stays out after a restart');
});
