// Stuck rooms, item 3 (owner, 5 December 2026): end game early. The TV or the captain (at any time since
// 23 December 2026, with Home on their phone) ends the current game and the room goes back to the lobby. A confirmation is required; no Game Night points
// are given for the ended game; no role, hand or answer is revealed; a second press is ignored; it works for
// every mode, Marble Race included. The record is docs/STUCK_ROOMS_2026-12-05.md.
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { test } from 'node:test';
import { releasedGameIds } from '../released-games.js';
import { isEstimateShow, minimumPlayers, questionCounts } from '../public/game-config.js';
import { reconnectWindow } from '../room-presence.js';
import { marbles } from '../public/marble-preview/heat.js';
import { assertNoSecrets, lobby, openLive, start, startServer } from './stuck-rooms-helpers.js';

const settingsFor = mode => {
  const format = isEstimateShow(mode) ? 'estimate' : 'choice';
  return { mode, format, count: questionCounts(mode, format, 'mixed')[0],
    ...(['bank', 'relicriot', 'colourcircuit'].includes(mode) ? { playStyle: 'individual' } : {}) };
};
const playersFor = mode => Math.max(4, minimumPlayers(mode));
const end = (room, key, body) => room.server.call(room.path + '/end-game', key, body);

/** Nothing of the ended game is left in a view: no table, no party state, no question, no ceremony. */
function assertCleared(state, what) {
  assert.equal(state.phase, 'lobby', what);
  for (const field of ['party', 'bank', 'cardTable', 'question', 'race', 'ceremony', 'scoreBreak', 'estimateGuesses'])
    assert.equal(state[field], undefined, what + ': ' + field + ' is cleared');
  assertNoSecrets(state, what);
}

test('the TV ends any game early: one confirmation, back to the lobby, no points, nothing revealed, a second press ignored', { timeout: 240_000 }, async t => {
  const server = await startServer(t);
  for (const mode of releasedGameIds) {
    const room = await lobby(server, settingsFor(mode), playersFor(mode));
    await start(room);
    const playing = await room.view();
    assert.notEqual(playing.phase, 'lobby', mode + ' started');
    const night = playing.night;
    assert.equal((await end(room, room.keys[1], { game: playing.game, confirm: true })).status, 403, mode + ': no other phone may');
    assert.equal((await end(room, room.captain, { game: playing.game })).status, 400, mode + ': the captain confirms first too');
    assert.equal((await end(room, room.host, { game: playing.game })).status, 400, mode + ': a confirmation is required');
    assert.equal((await room.view()).phase, playing.phase, mode + ': and nothing happened without it');
    const both = await Promise.all([end(room, room.host, { game: playing.game, confirm: true }), end(room, room.host, { game: playing.game, confirm: true })]);
    assert.deepEqual(both.map(entry => entry.status), [204, 204], mode + ': a double press is silent');
    const tv = await room.view();
    assert.equal(tv.game, playing.game + 1, mode + ': the room moved on by exactly one game');
    assertCleared(tv, mode + ' TV');
    assert.deepEqual(tv.picker, { mode, version: 0 }, mode + ': back to the carousel on the same game');
    assert.deepEqual(tv.endedEarly, { mode }, mode + ': every screen is told it ended early');
    assert.deepEqual(tv.night.results, night.results, mode + ': no Game Night result');
    assert.deepEqual(tv.night.standings, night.standings, mode + ': and no points');
    for (const key of room.keys) {
      const phone = await room.view(key);
      assertCleared(phone, mode + ' phone');
      assert.equal(phone.player.score, 0, mode + ': no score carried');
    }
    // A late press from the ended game is ignored, and the lobby says no game is in play.
    assert.equal((await end(room, room.host, { game: playing.game, confirm: true })).status, 204);
    assert.equal((await end(room, room.host, { game: tv.game, confirm: true })).status, 409, mode + ': nothing to end in the lobby');
  }
});

test('Bloodmoon ended by the captain while the TV is gone: no role is ever shown, and a finished game cannot be ended', { timeout: 90_000 }, async t => {
  const server = await startServer(t);
  const room = await lobby(server, settingsFor('bloodmoon'), 6);
  const tv = openLive(t, server, room.code, room.host);
  await tv.ready;
  await start(room);
  const phones = room.keys.map(key => openLive(t, server, room.code, key));
  await Promise.all(phones.map(phone => phone.ready));
  const playing = await room.view();
  tv.close();
  await pause(reconnectWindow + 1000);
  assert.equal((await room.view(room.captain)).tvGone, true);
  assert.equal((await end(room, room.keys[1], { game: playing.game, confirm: true })).status, 403, 'only the captain covers');
  const seen = phones.map(phone => phone.lines.length);
  assert.equal((await end(room, room.captain, { game: playing.game, confirm: true })).status, 204);
  await pause(300);
  // Every update sent after the end: no role, no night choice, no party state.
  phones.forEach((phone, index) => {
    for (const line of phone.lines.slice(seen[index])) {
      assert.equal(line.party, undefined);
      assert.ok(!JSON.stringify(line).includes('vampire'), 'no role is named after the end');
    }
  });
  const after = await room.view(room.captain);
  assertCleared(after, 'captain');
  assert.equal(after.endedEarly.mode, 'bloodmoon');
  // A game that reached its results is not ended early: the usual Play again / Choose another game apply.
  const quiz = await lobby(server, settingsFor('classic'), 3);
  await start(quiz);
  let state = await quiz.view();
  while (state.phase !== 'finished') {
    await server.ok(quiz.path + '/advance', quiz.host, { game: state.game, phase: state.phase, index: state.index });
    state = await quiz.view();
  }
  assert.equal((await end(quiz, quiz.host, { game: state.game, confirm: true })).status, 409);
  assert.equal((await quiz.view()).phase, 'finished');
});

test('Marble Race: the TV or the captain ends a heat mid-race; the end survives a sealed handover', { timeout: 90_000 }, async t => {
  const server = await startServer(t);
  const room = await lobby(server, { mode: 'classic', count: 5 }, 3);
  const tv = openLive(t, server, room.code, room.host);
  await tv.ready;
  const state = await room.view();
  const heat = (await server.ok(room.path + '/marble/enter', room.host, { game: state.game, lobbyVersion: state.lobbyVersion }, 200)).heat;
  assert.equal((await server.ok(room.path + '/marble', room.keys[1])).canEndEarly, false, 'no early end on the grid');
  await server.ok(room.path + '/marble/pick', room.keys[0], { heat, id: marbles[0].id }, 200);
  await server.ok(room.path + '/marble/pick', room.keys[1], { heat, id: marbles[1].id }, 200);
  await server.ok(room.path + '/marble/start', room.host, { heat }, 200);
  assert.equal((await server.ok(room.path + '/marble', room.host)).canEndEarly, true, 'the TV may end the heat mid-race');
  assert.equal((await server.ok(room.path + '/marble', room.captain)).canEndEarly, true, 'and so may the captain');
  assert.equal((await server.ok(room.path + '/marble', room.keys[1])).canEndEarly, false, 'but no other phone');
  assert.equal((await end(room, room.keys[1], { game: state.game, confirm: true })).status, 403, 'another phone');
  assert.equal((await end(room, room.captain, { game: state.game, confirm: true })).status, 204);
  const back = await room.view();
  assert.equal(back.marblePreview, undefined, 'the heat has closed');
  assert.equal(back.phase, 'lobby');
  assert.equal(back.game, state.game, 'Marble Race is not a scored game: the lobby game is unchanged');
  assert.deepEqual(back.endedEarly, { mode: 'marble' });
  assert.equal((await server.call(room.path + '/marble', room.host)).status, 409, 'the heat is gone');
  // The lobby note is plain room data: it comes back with a sealed copy.
  const copy = await server.ok(room.path + '/keep', room.host);
  await server.stop();
  const second = await startServer(t);
  assert.equal((await second.call('/restore', room.host, { room: copy.room, faces: copy.faces })).status, 201);
  assert.deepEqual((await second.ok(room.path, room.keys[1])).endedEarly, { mode: 'marble' });
});

test('the captain ends a game with the TV still there: everybody keeps their seat and is back at the game wall', { timeout: 60_000 }, async t => {
  const server = await startServer(t);
  const room = await lobby(server, settingsFor('classic'), 4);
  const tv = openLive(t, server, room.code, room.host);
  await tv.ready;
  await start(room);
  const playing = await room.view();
  const both = await Promise.all([end(room, room.captain, { game: playing.game, confirm: true }), end(room, room.host, { game: playing.game, confirm: true })]);
  assert.deepEqual(both.map(entry => entry.status), [204, 204], 'the TV and the captain pressing together end it once');
  const after = await room.view();
  assert.equal(after.game, playing.game + 1);
  assertCleared(after, 'the TV');
  assert.equal(after.picker.mode, 'classic');
  assert.deepEqual(after.players.map(player => player.id).sort(), playing.players.map(player => player.id).sort(), 'nobody left the room');
  assert.equal((await room.view(room.captain)).isCaptain, true, 'and the captain is still the captain');
});
