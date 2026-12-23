// Stuck rooms, item 2 (owner, 5 December 2026): the TV can move the captain's role at any time, and a captain
// whose phone has gone hands the role to the phone connected longest (after two minutes then; after 10 to 15 seconds
// since 23 December 2026, test/captain-away.test.js). The new captain's phone shows a short notice.
// The record is docs/STUCK_ROOMS_2026-12-05.md.
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { test } from 'node:test';
import { captainAwayMs, longAwayMs, reconnectWindow } from '../room-presence.js';
import { lobby, openLive, start, startServer, until } from './stuck-rooms-helpers.js';

test('the captain has gone after ten seconds; a seat is away "for a while" after two minutes', () => {
  assert.equal(captainAwayMs, 10_000);
  assert.equal(longAwayMs, 120_000);
});

test('the TV moves the captain mid-game; the new captain is told once, the old one loses the controls', { timeout: 60_000 }, async t => {
  const server = await startServer(t);
  const room = await lobby(server, { mode: 'classic', count: 5 }, 3);
  await start(room);
  const playing = await room.view();
  assert.equal(playing.phase, 'question');
  const move = (key, body) => server.call(room.path + '/captain', key, { game: playing.game, ...body });
  assert.equal((await move(room.keys[1], { player: room.ids[1] })).status, 403, 'a player who is not the captain cannot take the role');
  assert.equal((await move(room.host, { player: 'nobody' })).status, 400);
  assert.equal((await move(room.host, { player: room.ids[1], game: playing.game - 1 })).status, 409, 'a choice from an old game is refused');
  assert.equal((await move(room.host, { player: room.ids[1] })).status, 204, 'mid-game, not only in the lobby');
  const captain = await room.view(room.keys[1]);
  assert.equal(captain.isCaptain, true);
  assert.deepEqual(captain.captainNotice, { version: 1, id: room.ids[1], reason: 'tv' });
  for (const key of [room.keys[0], room.keys[2], room.host]) assert.equal((await room.view(key)).captainNotice, undefined, 'the notice is the new captain\'s only');
  const reveal = { game: playing.game, phase: 'question', index: 0 };
  assert.equal((await server.call(room.path + '/advance', room.keys[0], reveal)).status, 403, 'the old captain can no longer move the game on');
  assert.equal((await server.call(room.path + '/advance', room.keys[1], reveal)).status, 204, 'the new captain can');
  assert.equal((await move(room.host, { player: room.ids[1] })).status, 204, 'choosing the same captain again changes nothing');
  assert.equal((await room.view(room.keys[1])).captainNotice.version, 1);
});

test('the captain hands the role to somebody else from their own phone, in the lobby and mid-game', { timeout: 60_000 }, async t => {
  const server = await startServer(t);
  const room = await lobby(server, { mode: 'classic', count: 5 }, 3);
  const first = await room.view(room.keys[0]);
  assert.deepEqual(first.captainChoices.map(person => [person.id, person.name]), [[room.ids[1], 'Sam'], [room.ids[2], 'Robin']], 'the captain sees who can take over');
  for (const key of [room.keys[1], room.keys[2], room.host]) assert.equal((await room.view(key)).captainChoices, undefined, 'nobody else is sent the list');
  const pass = (key, id) => server.call(room.path + '/captain', key, { game: first.game, player: id });
  assert.equal((await pass(room.keys[1], room.ids[1])).status, 403);
  assert.equal((await pass(room.keys[0], room.ids[1])).status, 204, 'in the lobby');
  const sam = await room.view(room.keys[1]);
  assert.equal(sam.isCaptain, true);
  assert.deepEqual(sam.captainNotice, { version: 1, id: room.ids[1], reason: 'captain', by: 'Alex' });
  assert.equal((await pass(room.keys[0], room.ids[2])).status, 403, 'the old captain has given the role up');
  await start(room);
  assert.equal((await pass(room.keys[1], room.ids[2])).status, 204, 'mid-game too');
  assert.equal((await room.view()).captainId, room.ids[2]);
});

test('a captain whose phone has gone hands the role to the longest-connected phone, by the presence check alone', { timeout: 90_000 }, async t => {
  const server = await startServer(t);
  const room = await lobby(server, { mode: 'classic', count: 5 }, 4);
  const tv = openLive(t, server, room.code, room.host);
  await tv.ready;
  await start(room);
  // Kit connects first, then Sam, then Robin: Kit has been connected longest though Sam joined earlier.
  const kit = openLive(t, server, room.code, room.keys[3]);
  await kit.ready;
  await pause(50);
  const sam = openLive(t, server, room.code, room.keys[1]);
  const robin = openLive(t, server, room.code, room.keys[2]);
  await sam.ready; await robin.ready;
  // The captain (Alex) had a live stream and goes. For the first seconds the role stays.
  const alex = openLive(t, server, room.code, room.keys[0]);
  await alex.ready;
  alex.close();
  await pause(captainAwayMs - 3000);
  assert.equal((await room.view()).captainId, room.ids[0], 'a short lock or a reload changes nothing');
  // After that the presence check moves the role with no request from anyone.
  await until(() => kit.last()?.isCaptain === true, 'Kit to become captain', 15_000);
  assert.deepEqual(kit.last().captainNotice, { version: 1, id: room.ids[3], reason: 'away' });
  await until(() => sam.last()?.captainName === 'Kit', 'the other phones to be told who the captain is');
  assert.equal(sam.last().captainNotice, undefined);
  assert.equal(robin.last().isCaptain, false);
  // Alex comes back: the role does not snap back, and Alex's key no longer moves the game on.
  const back = await room.view(room.keys[0]);
  assert.equal(back.isCaptain, false);
  assert.equal(back.captainNotice, undefined);
  const s = await room.view();
  assert.equal((await server.call(room.path + '/advance', room.keys[0], { game: s.game, phase: s.phase, index: s.index })).status, 403);
  assert.equal((await server.call(room.path + '/advance', room.keys[3], { game: s.game, phase: s.phase, index: s.index })).status, 204);
  // The change is plain room data: it is in the TV's sealed copy, and comes back with the room.
  const copy = await server.ok(room.path + '/keep', room.host);
  await server.stop();
  const second = await startServer(t, { LONG_AWAY_MS: '1000' });
  assert.equal((await second.call('/restore', room.host, { room: copy.room, faces: copy.faces })).status, 201);
  const restored = await second.ok(room.path, room.keys[3]);
  assert.equal(restored.isCaptain, true);
  assert.equal(restored.captainNotice?.reason, 'away');
});

test('with nobody else connected the role stays where it is', { timeout: 60_000 }, async t => {
  const server = await startServer(t, { LONG_AWAY_MS: '1000' });
  const room = await lobby(server, { mode: 'classic', count: 5 }, 2);
  const tv = openLive(t, server, room.code, room.host);
  await tv.ready;
  await pause(reconnectWindow + 4500);
  const state = await room.view();
  assert.equal(state.captainId, room.ids[0], 'nobody is connected to take it');
});
