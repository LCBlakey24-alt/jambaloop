// Connection reliability, room-wide flows (1 December 2026): lobby, game, results, rematch and the Game
// Night playlist, with a sealed-copy restart at each of those points; the captain or the TV going away;
// late joiners; duplicate and stale presses. Every check runs against the real server.
// The record is docs/CONNECTION_RELIABILITY_2026-12-01_ROOMS.md.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { get } from 'node:http';
import { setTimeout as pause } from 'node:timers/promises';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { joinAttemptId } from '../public/room-session.js';
import { reconnectWindow } from '../room-presence.js';

// A key for these tests only, as in room-handover.test.js. The live key is never read or printed.
const secret = 'reliability-rooms-test-seal-key-2026';

async function startServer(t, env = {}) {
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: secret, ROOM_HANDOVER_URL: '', RENDER_EXTERNAL_URL: '',
      RENDER_GIT_COMMIT: '', ROOMS_PER_MINUTE: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000', ...env },
    stdio: ['ignore', 'pipe', 'pipe'] });
  let errors = '';
  child.stderr.on('data', chunk => { errors += String(chunk); });
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => { throw new Error('server exited ' + status + ': ' + errors); })]);
  child.stdout.resume();
  const origin = String(line).match(/http:\/\/localhost:\d+/)[0];
  let stopping;
  // SIGTERM is an orderly shutdown (the TV is handed a final copy); SIGKILL is a crash (it is not).
  const stop = (signal = 'SIGTERM') => stopping ??= (async () => {
    if (child.exitCode !== null || child.signalCode) return;
    const exited = once(child, 'exit');
    child.kill(signal);
    await exited;
  })();
  t.after(() => stop());
  const call = async (path, key, body) => {
    const response = await fetch(origin + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(10000) });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : undefined, retryAfter: response.headers.get('retry-after') };
  };
  // The usual case: the request must succeed.
  const ok = async (path, key, body, status = body === undefined ? 200 : 204) => {
    const result = await call(path, key, body);
    assert.equal(result.status, status, path + ': ' + JSON.stringify(result.body));
    return result.body;
  };
  return { origin, call, ok, stop, errors: () => errors };
}

function openLive(t, server, code, key) {
  const lines = [];
  const request = get(server.origin + '/api/rooms/' + code + '/live', { headers: { 'x-game-key': key } });
  request.on('error', () => {});
  t.after(() => request.destroy());
  const ready = once(request, 'response').then(([response]) => {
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
    response.on('error', () => {});
    return response.statusCode;
  });
  return { lines, ready, close: () => request.destroy() };
}

async function until(check, what, timeout = 8000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) assert.fail('Timed out waiting for ' + what);
    await pause(50);
  }
}

const quiz = length => ({ title: 'Reliability quiz', questions: Array.from({ length }, (_, index) => ({
  type: 'boolean', prompt: 'Reliability question ' + (index + 1), correct: 0 })) });

async function makeRoom(server, settings = {}, names = ['Morgan', 'Jo', 'Val']) {
  const { code, host } = await server.ok('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0, ...settings }, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of names) keys.push((await server.ok(path + '/join', undefined, { name, ...(settings.adultJoin ? { adultConfirmed: true } : {}) }, 201)).key);
  return { code, path, host, keys, names };
}

const view = (server, room, key = room.host) => server.ok(room.path, key);
async function advance(server, room, key = room.host) {
  const { game, phase, index, lobbyVersion } = await view(server, room);
  return server.call(room.path + '/advance', key, { game, phase, index, lobbyVersion });
}

/** Stop the server the TV was on and bring the room back on a new one, as the TV page does. */
async function restart(t, server, room, { copy, signal = 'SIGTERM', body = {} } = {}) {
  const kept = copy ?? await server.ok(room.path + '/keep', room.host);
  await server.stop(signal);
  const next = await startServer(t);
  const restored = await next.call('/restore', room.host, { room: kept.room, faces: kept.faces, ...body });
  return { next, restored, kept };
}

test('a restart in the lobby keeps the carousel, captain, ready marks, playlist and After Hours for the night', async t => {
  const first = await startServer(t);
  const room = await makeRoom(first, { picker: true });
  const [morgan, jo, val] = room.keys;
  let lobby = await view(first, room);
  await first.ok(room.path + '/browse', room.host, { open: true, skipIntro: true, game: lobby.game });
  await first.ok(room.path + '/browse', morgan, { mode: 'punchline', game: lobby.game });
  await first.ok(room.path + '/after-hours', morgan, { on: true, adultConfirmed: true, game: lobby.game });
  lobby = await view(first, room);
  const joId = (await view(first, room, jo)).player.id;
  await first.ok(room.path + '/captain', room.host, { player: joId, game: lobby.game });
  await first.ok(room.path + '/playlist', jo, { game: lobby.game, version: lobby.night.version, queue: ['bank', 'punchline'], pace: 'relaxed' });
  await first.ok(room.path + '/ready', val, { ready: true, lobbyVersion: lobby.lobbyVersion });
  const before = await view(first, room);
  const beforeVal = await view(first, room, val);
  assert.equal(before.afterHoursNight, true);
  assert.equal(before.picker.mode, 'punchline');
  // Val said so on their phone; Jo, the captain, is ready by being the one who presses Start.
  assert.equal(before.readyCount, 2);

  const { next, restored } = await restart(t, first, room);
  assert.equal(restored.status, 201, 'the group already declared After Hours, so the TV is not asked again: ' + JSON.stringify(restored.body));
  const after = await view(next, room);
  assert.equal(after.phase, 'lobby');
  assert.deepEqual(after.picker, before.picker, 'the carousel is on the same game');
  assert.equal(after.afterHoursNight, true, 'After Hours for the night is still on');
  assert.equal(after.captainId, joId, 'the chosen captain is still the captain');
  assert.deepEqual(after.night.queue, ['bank', 'punchline']);
  assert.equal(after.night.pace, 'relaxed');
  assert.equal(after.night.version, before.night.version);
  assert.equal(after.readyCount, 2, 'ready marks are kept');
  assert.deepEqual(after.roster.map(entry => entry.name), room.names, 'names are kept, in order');
  assert.equal(after.connected, 3, 'nobody is counted as gone while phones find the new server');
  // An old phone key is still that player, and still not the TV.
  const valAgain = await view(next, room, val);
  assert.equal(valAgain.player.id, beforeVal.player.id);
  assert.equal(valAgain.player.name, 'Val');
  assert.equal(valAgain.player.ready, true);
  assert.equal(valAgain.isCaptain, false);
  assert.equal((await view(next, room, jo)).isCaptain, true);
  assert.equal((await next.call(room.path + '/keep', val)).status, 404, 'a phone still cannot hold the room copy');
  // The switch still does its job: a new phone must confirm 18+, and the chosen game starts in After Hours.
  assert.equal((await next.call(room.path + '/join', undefined, { name: 'Kit' })).body.adultConfirmationRequired, 'player');
  await next.ok(room.path + '/configure', jo, { mode: 'punchline', category: 'mixed', count: 3, seconds: 0, game: after.game, lobbyVersion: after.lobbyVersion });
  assert.equal((await view(next, room)).afterDark, true);
});

test('a restart at the results and again between playlist games keeps standings, the queue and every seat', async t => {
  const first = await startServer(t);
  const room = await makeRoom(first, { customQuiz: quiz(1) });
  const [morgan, jo, val] = room.keys;
  let state = await view(first, room);
  await first.ok(room.path + '/playlist', morgan, { game: state.game, version: state.night.version, queue: ['bank', 'classic'] });
  assert.equal((await advance(first, room)).status, 204);
  state = await view(first, room);
  assert.equal(state.phase, 'question');
  await first.ok(room.path + '/answer', morgan, { option: 0, index: 0, game: state.game });
  await first.ok(room.path + '/answer', jo, { option: 1, index: 0, game: state.game });
  // A late joiner waits for the next game and is not in this game's result.
  const late = (await first.ok(room.path + '/join', undefined, { name: 'Late Lee' }, 201)).key;
  assert.equal((await view(first, room, late)).phase, 'waiting');
  await advance(first, room);
  await advance(first, room);
  const results = await view(first, room);
  assert.equal(results.phase, 'finished');
  assert.equal(results.night.results.length, 1);
  const stars = results.night.standings.map(({ name, stars, games }) => [name, stars, games]);
  const morganId = (await view(first, room, morgan)).player.id;

  // Restart at the results.
  const one = await restart(t, first, room);
  assert.equal(one.restored.status, 201);
  let after = await view(one.next, room);
  assert.equal(after.phase, 'finished');
  assert.equal(after.night.results.length, 1, 'the finished game is not scored a second time');
  assert.deepEqual(after.night.standings.map(({ name, stars, games }) => [name, stars, games]), stars);
  assert.equal((await view(one.next, room, morgan)).rank, 1);
  assert.equal((await view(one.next, room, late)).phase, 'waiting', 'the late joiner is still queued');
  // A late double press on "next game": the playlist moves on once.
  const next = { game: after.game, version: after.night.version };
  const presses = await Promise.all([one.next.call(room.path + '/playlist/next', morgan, next), one.next.call(room.path + '/playlist/next', room.host, next)]);
  assert.deepEqual(presses.map(press => press.status), [204, 204], 'the second press is ignored');
  after = await view(one.next, room);
  assert.equal(after.mode, 'bank');
  assert.equal(after.phase, 'lobby');
  assert.deepEqual(after.night.queue, ['classic']);
  assert.equal(after.night.played, 1);
  assert.equal(after.playerCount, 4, 'the late joiner has a seat in the next game');

  // Restart again, between playlist games.
  const two = await restart(t, one.next, room);
  assert.equal(two.restored.status, 201);
  const between = await view(two.next, room);
  assert.equal(between.mode, 'bank');
  assert.equal(between.phase, 'lobby');
  assert.deepEqual(between.night.queue, ['classic']);
  assert.equal(between.night.played, 1);
  assert.deepEqual(between.night.standings.map(({ name, stars, games }) => [name, stars, games]), stars);
  assert.deepEqual(between.roster.map(entry => entry.name), ['Morgan', 'Jo', 'Val', 'Late Lee']);
  assert.equal((await view(two.next, room, morgan)).player.id, morganId);
  assert.equal((await view(two.next, room, morgan)).isCaptain, true);
  assert.equal((await view(two.next, room, late)).player.name, 'Late Lee');
  // The queued game starts from an old phone key and deals everyone in.
  assert.equal((await advance(two.next, room, morgan)).status, 204);
  const playing = await view(two.next, room);
  assert.equal(playing.phase, 'bank-turn');
  assert.equal(playing.bank.players.length, 4);
});

test('after a crash the room comes back ahead of anything a screen has already been shown', async t => {
  // Every screen ignores an update numbered lower than the one it holds (public/app.js, receive). A crash
  // gives the TV no final copy, so it brings back the copy from a few seconds earlier. If that room carried
  // on from its old number, every screen would ignore it and sit on "Reconnecting to this room…".
  const first = await startServer(t);
  const room = await makeRoom(first, { customQuiz: quiz(3) });
  const [morgan, jo] = room.keys;
  await advance(first, room);
  const copy = await first.ok(room.path + '/keep', room.host);
  // The game moves on after the TV's last copy: two answers and a reveal.
  let state = await view(first, room);
  await first.ok(room.path + '/answer', morgan, { option: 0, index: 0, game: state.game });
  await first.ok(room.path + '/answer', jo, { option: 0, index: 0, game: state.game });
  await advance(first, room);
  const seen = await view(first, room, jo);
  assert.equal(seen.phase, 'reveal');

  const { next, restored } = await restart(t, first, room, { copy, signal: 'SIGKILL' });
  assert.equal(restored.status, 201);
  const back = await view(next, room, jo);
  assert.equal(back.phase, 'question', 'the room is back where the TV last held it');
  assert.ok(back.revision > seen.revision, `a phone holding update ${seen.revision} must accept the restored room (update ${back.revision})`);
  assert.ok((await view(next, room)).revision > seen.revision, 'and so must the TV');
  // The same holds for the copy the TV takes next, so a second TV page never prefers an older copy.
  const again = await next.ok(room.path + '/keep', room.host);
  assert.ok(again.revision > copy.revision);
  // Play carries on from there.
  await next.ok(room.path + '/answer', jo, { option: 0, index: 0, game: back.game });
  assert.equal((await view(next, room)).answered, 1);
});

test('the captain going away never blocks the TV, and the role stays with them until the TV changes it', async t => {
  const server = await startServer(t);
  const room = await makeRoom(server, { customQuiz: quiz(2) });
  const [morgan, jo] = room.keys;
  const tv = openLive(t, server, room.code, room.host);
  assert.equal(await tv.ready, 200);
  const phones = room.keys.slice(1).map(key => openLive(t, server, room.code, key));
  await Promise.all(phones.map(phone => phone.ready));
  // Morgan (captain) never opens a stream and stops asking: the phone is asleep or gone.
  await advance(server, room);
  await pause(reconnectWindow + 3200);
  const state = await view(server, room);
  assert.equal(state.connected, 2, 'the captain is counted as away after the grace');
  assert.equal(state.captainName, 'Morgan', 'the role is not handed to anyone else');
  assert.equal((await advance(server, room, jo)).status, 403, 'another phone cannot take over');
  assert.equal((await advance(server, room)).status, 204, 'the TV moves the game on');
  assert.equal((await view(server, room)).phase, 'reveal');
  // The captain comes back with the same key and is still the captain, straight away.
  const back = await view(server, room, morgan);
  assert.equal(back.isCaptain, true);
  assert.equal(back.phase, 'reveal');
  assert.equal((await advance(server, room, morgan)).status, 204);
  assert.equal((await view(server, room)).index, 1);
  // Since 5 December 2026 the TV can hand the role on at any time, not only from a lobby (stuck-rooms-captain.test.js).
  const joId = (await view(server, room, jo)).player.id;
  assert.equal((await server.call(room.path + '/captain', room.host, { player: joId, game: state.game })).status, 204);
  assert.equal((await view(server, room, jo)).isCaptain, true);
});

test('a second TV page, a TV refresh and a TV that closes for good', async t => {
  const server = await startServer(t);
  const room = await makeRoom(server, { customQuiz: quiz(2) });
  const [morgan, jo] = room.keys;
  const tv = openLive(t, server, room.code, room.host);
  assert.equal(await tv.ready, 200);
  assert.equal((await view(server, room, morgan)).tvAway, undefined);
  // A second TV page with the same room (a duplicated tab): one live stream only, but it still shows the room.
  const second = openLive(t, server, room.code, room.host);
  assert.equal(await second.ready, 409);
  assert.equal((await server.call(room.path + '/live', room.host)).retryAfter, '5');
  assert.equal((await view(server, room)).phase, 'lobby', 'the second page follows the room by asking for it');
  assert.equal((await server.call(room.path + '/keep', room.host)).status, 200, 'and holds the room copy too');
  // A refresh: the old stream closes and the new page gets the stream at once.
  tv.close();
  await until(async () => (await view(server, room, morgan)).tvAway === true, 'the captain to be told the TV is away');
  const refreshed = openLive(t, server, room.code, room.host);
  assert.equal(await refreshed.ready, 200);
  await until(() => refreshed.lines.length > 0, 'the refreshed TV to be sent the room');
  assert.equal(refreshed.lines[0].phase, 'lobby');
  assert.ok(refreshed.lines[0].qr, 'the refreshed TV is still the TV');
  await until(async () => (await view(server, room, morgan)).tvAway === undefined, 'the captain to be told the TV is back');
  // The TV closes for good: the captain runs a whole game and the rematch from their phone.
  refreshed.close();
  assert.equal((await advance(server, room, morgan)).status, 204);
  for (let round = 0; round < 2; round++) {
    const state = await view(server, room, jo);
    await server.ok(room.path + '/answer', jo, { option: 0, index: state.index, game: state.game });
    assert.equal((await advance(server, room, morgan)).status, 204);
    assert.equal((await advance(server, room, morgan)).status, 204);
  }
  const finished = await view(server, room, morgan);
  assert.equal(finished.phase, 'finished');
  await server.ok(room.path + '/rematch', morgan, { game: finished.game, sameGame: true });
  assert.equal((await view(server, room, jo)).phase, 'lobby');
  assert.equal((await server.call(room.path + '/keep', morgan)).status, 404, 'no phone becomes the TV');
});

test('late joiners, double presses and stale presses around a game', async t => {
  const server = await startServer(t);
  const room = await makeRoom(server, { customQuiz: quiz(1) });
  const [morgan, jo] = room.keys;
  const lobby = await view(server, room);
  // The captain and the TV press Start together: one game starts, once.
  const start = { game: lobby.game, phase: 'lobby', index: 0, lobbyVersion: lobby.lobbyVersion };
  const presses = await Promise.all([server.call(room.path + '/advance', morgan, start), server.call(room.path + '/advance', room.host, start)]);
  assert.deepEqual(presses.map(press => press.status), [204, 204]);
  let state = await view(server, room);
  assert.equal(state.phase, 'question', 'the second press did not reveal the first question');
  assert.equal(state.index, 0);
  // A reload mid-question: the same seat, the answer already given, no answer key.
  await server.ok(room.path + '/answer', jo, { option: 1, index: 0, game: state.game });
  const reloaded = await view(server, room, jo);
  assert.equal(reloaded.selection, 1);
  assert.equal(reloaded.question.correct, undefined);
  assert.equal((await server.call(room.path + '/answer', jo, { option: 0, index: 0, game: state.game })).status, 204);
  assert.equal((await view(server, room, jo)).selection, 1, 'a second tap does not change a locked answer');
  // Joining mid-game: a seat for the next game, and nothing of this one.
  const late = (await server.ok(room.path + '/join', undefined, { name: 'Late Lee' }, 201)).key;
  const waiting = await view(server, room, late);
  assert.equal(waiting.phase, 'waiting');
  assert.equal(waiting.question, undefined);
  assert.equal((await server.call(room.path + '/answer', late, { option: 0, index: 0, game: state.game })).status, 403);
  assert.equal((await server.call(room.path + '/join', undefined, { name: 'late lee' })).status, 409, 'a waiting name is taken too');
  await advance(server, room);
  // A stale Start (still saying "lobby") after the game has moved on does nothing.
  assert.equal((await server.call(room.path + '/advance', morgan, start)).status, 204);
  assert.equal((await view(server, room)).phase, 'reveal');
  await advance(server, room);
  const finished = await view(server, room);
  assert.equal(finished.phase, 'finished');
  assert.equal(finished.night.standings.some(row => row.name === 'Late Lee'), false);
  // Joining at the results also waits; a double press on Play again starts one new game.
  const later = (await server.ok(room.path + '/join', undefined, { name: 'Later Lou' }, 201)).key;
  assert.equal((await view(server, room, later)).phase, 'waiting');
  const again = { game: finished.game, sameGame: true };
  const rematch = await Promise.all([server.call(room.path + '/rematch', morgan, again), server.call(room.path + '/rematch', room.host, again)]);
  assert.deepEqual(rematch.map(press => press.status), [204, 204], 'the second press is ignored, not an error');
  state = await view(server, room);
  assert.equal(state.game, finished.game + 1, 'one new game, not two');
  assert.equal(state.phase, 'lobby');
  assert.equal(state.playerCount, 5);
  assert.equal((await view(server, room, late)).player.name, 'Late Lee');
  assert.equal((await view(server, room, later)).phase, 'lobby');
  // An old answer or an old Next from the finished game cannot touch the new one.
  assert.equal((await server.call(room.path + '/answer', jo, { option: 0, index: 0, game: finished.game })).status, 409);
  assert.equal((await server.call(room.path + '/advance', room.host, { game: finished.game, phase: 'finished', index: 0 })).status, 204);
  assert.equal((await view(server, room)).phase, 'lobby');
});

test('an idle room expires for phones and TV alike, and a room with a screen open does not', async t => {
  const server = await startServer(t, { ROOM_IDLE_MS: '400', ROOM_RESTORE_WINDOW_MS: '1' });
  const gone = await makeRoom(server, {}, ['Morgan']);
  const kept = await makeRoom(server, {}, ['Jo']);
  const phone = openLive(t, server, kept.code, kept.keys[0]);
  assert.equal(await phone.ready, 200);
  // Only a stranger asks while we wait: a member's request would keep the room open.
  await until(async () => (await server.call(gone.path)).status === 404, 'the idle room to expire', 5000);
  assert.equal((await server.call(gone.path, gone.keys[0])).status, 404, 'the phone is told the room has gone');
  assert.equal((await server.call(gone.path, gone.host)).status, 404, 'and so is the TV');
  assert.equal((await server.call(gone.path + '/join', undefined, { name: 'Val' })).status, 404);
  assert.equal((await view(server, kept)).phase, 'lobby', 'a room with a phone still connected is kept');
});

test('a join whose reply was lost can be sent again: the same seat, not a second one and not "nickname taken"', async t => {
  const first = await startServer(t);
  const room = await makeRoom(first, { customQuiz: quiz(1) }, []);
  const attempt = 'a3f1c9d27b6e4a108c5d9e2f7b4a6c1d';
  const join = (server, body) => server.call(room.path + '/join', undefined, body);
  // The phone sends its join; the room takes it, but the reply never reaches the phone. It tries again.
  const lost = await join(first, { name: 'Morgan', attempt });
  assert.equal(lost.status, 201);
  const again = await join(first, { name: ' Morgan ', attempt });
  assert.equal(again.status, 201, 'the second try is the same join: ' + JSON.stringify(again.body));
  assert.equal(again.body.key, lost.body.key, 'and it is given the same seat');
  let state = await view(first, room);
  assert.equal(state.playerCount, 1, 'no ghost player is left in the room');
  assert.equal((await view(first, room, lost.body.key)).isCaptain, true);
  // Somebody else choosing that name is still told it is taken, with or without an id of their own.
  assert.equal((await join(first, { name: 'morgan' })).status, 409);
  assert.equal((await join(first, { name: 'Morgan', attempt: 'ffffffffffffffffffffffffffffffff' })).status, 409);
  // An id too short to be a secret is ignored.
  assert.equal((await join(first, { name: 'Jo', attempt: 'abc' })).status, 201);
  assert.equal((await join(first, { name: 'Jo', attempt: 'abc' })).status, 409);
  // The id is never shown to anyone.
  for (const key of [room.host, lost.body.key]) assert.ok(!JSON.stringify(await view(first, room, key)).includes(attempt));
  // The same holds for a late joiner waiting for the next game, and across a restart.
  await advance(first, room);
  const late = 'b7e2d4c6a8f01357b9d1c3e5a7f90246';
  const waiting = await join(first, { name: 'Late Lee', attempt: late });
  assert.equal(waiting.status, 201);
  assert.equal((await join(first, { name: 'Late Lee', attempt: late })).body.key, waiting.body.key);
  assert.equal((await view(first, room)).waitingCount, 1);
  const { next, restored } = await restart(t, first, room);
  assert.equal(restored.status, 201);
  assert.equal((await join(next, { name: 'Late Lee', attempt: late })).body.key, waiting.body.key, 'a retry after the restart still finds the seat');
  assert.equal((await join(next, { name: 'Morgan', attempt })).body.key, lost.body.key);
  state = await view(next, room);
  assert.equal(state.playerCount, 2);
  assert.equal(state.waitingCount, 1);
});

test('the phone sends one join id per name and room, the same one when it tries again', () => {
  const first = joinAttemptId('123456', 'Morgan');
  assert.match(first, /^[0-9a-f]{32}$/, 'long and random enough to be a secret the server accepts');
  assert.equal(joinAttemptId('123456', ' Morgan '), first, 'a second try (the server trims the name too) is the same join');
  const other = joinAttemptId('123456', 'Jo');
  assert.notEqual(other, first, 'another name is another join');
  assert.notEqual(joinAttemptId('654321', 'Jo'), other, 'and so is another room');
  assert.notEqual(joinAttemptId('123456', 'Morgan'), first, 'an id is not kept once the phone has moved on');
  // The two join forms (the main page and the Marble Race page) both send it.
  for (const file of ['../public/app.js', '../public/marble-preview/room-client.js']) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.match(source, /\/join',\s*\{[^}]*attempt:\s*joinAttemptId\(code, name\)/, file + ' sends the join id');
  }
});
