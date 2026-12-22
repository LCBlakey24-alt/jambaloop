import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { capacityError, maximumPlayers, modes, roomCapacity } from '../public/game-config.js';
import { playlistEditor } from '../public/game-night.js';

let server;
let origin;

before(async () => {
  server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '0', PUBLIC_URL: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
  const [output] = await once(server.stdout, 'data');
  origin = String(output).match(/http:\/\/localhost:\d+/)[0];
});
after(() => server?.kill());

async function request(path, key, body, status = 200) {
  const response = await fetch(origin + '/api/rooms' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key && { 'x-game-key': key }), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = response.status === 204 ? undefined : await response.json();
  assert.equal(response.status, status, path + ' ' + JSON.stringify(data));
  return data;
}

async function roomWith(size, settings = {}) {
  const room = await request('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0, ...settings }, 201);
  const path = '/' + room.code;
  const players = [];
  for (let n = 0; n < size; n++) players.push(await request(path + '/join', undefined, { name: 'Player ' + n }, 201));
  // A state read marks each phone as present, as a real controller would.
  for (const player of players) await request(path, player.key);
  const state = () => request(path, room.host);
  return { ...room, path, players, state };
}

async function finish(room) {
  for (let step = 0; step < 20; step++) {
    const { game, index, phase } = await room.state();
    if (phase === 'finished') return room.state();
    await request(room.path + '/advance', room.host, { game, index, phase }, 204);
  }
  assert.fail('game did not finish');
}

const settingsFor = (mode, game, extra = {}) => ({ mode, category: 'mixed', count: mode === 'board' ? 12 : 5, seconds: 0, game, ...extra });

test('one shared rule describes every game limit', () => {
  // Big groups (19 December 2026): Spotlight and the race now take thirty, so the limit checks below use a 31-player room.
  assert.equal(maximumPlayers('quizrace'), 30);
  assert.equal(maximumPlayers('spotlight'), 30);
  for (const mode of ['brain', 'topanswers', 'rare']) assert.equal(maximumPlayers(mode), 30);
  assert.equal(maximumPlayers('board', 'individual'), 8);
  assert.equal(maximumPlayers('board', 'teams'), roomCapacity);
  assert.equal(maximumPlayers('board'), roomCapacity, 'A Board Race room can hold a group that switches to Teams');
  for (const [mode] of modes) assert.ok(maximumPlayers(mode) >= 4 && maximumPlayers(mode) <= roomCapacity);
  assert.equal(capacityError('quizrace', 'individual', 30), undefined);
  assert.match(capacityError('quizrace', 'individual', 31), /Symbol Dash supports up to 30 players; this room has 31/);
  assert.match(capacityError('board', 'individual', 9), /eight racers/);
});

test('reconfiguring to a smaller game is refused with a clear limit', async () => {
  const room = await roomWith(31);
  const { game } = await room.state();
  const refused = await request(room.path + '/configure', room.host, settingsFor('spotlight', game, { count: 1 }), 409);
  assert.match(refused.error, /Spotlight Wheel supports up to 30 players; this room has 31/);
  assert.equal((await room.state()).mode, 'classic', 'The current game is unchanged');
  await request(room.path + '/configure', room.host, settingsFor('samepage', game, { count: 3 }), 204);
});

test('the playlist cannot queue or load a game the group has outgrown', async () => {
  const room = await roomWith(28);
  let { game, night } = await room.state();
  await request(room.path + '/playlist', room.host, { game, version: night.version, queue: ['quizrace', 'samepage'] }, 204);
  // Three more friends arrive after the lineup was saved.
  for (const name of ['Late A', 'Late B', 'Late C']) await request(room.path + '/join', undefined, { name }, 201);
  ({ game, night } = await finish(room));
  const refused = await request(room.path + '/playlist/next', room.host, { game, version: night.version }, 409);
  assert.match(refused.error, /Symbol Dash supports up to 30 players; this room has 31.*Edit the playlist/);
  const after = await room.state();
  assert.deepEqual(after.night.queue, ['quizrace', 'samepage'], 'A refused load leaves the lineup untouched');
  assert.equal(after.phase, 'finished');
  const unfit = await request(room.path + '/playlist', room.host, { game, version: after.night.version, queue: ['spotlight', 'quizrace'] }, 409);
  assert.match(unfit.error, /Spotlight Wheel supports up to 30/);
  await request(room.path + '/playlist', room.host, { game, version: after.night.version, queue: ['samepage'] }, 204);
  const saved = await room.state();
  await request(room.path + '/playlist/next', room.host, { game, version: saved.night.version }, 204);
  assert.equal((await room.state()).mode, 'samepage');
});

test('a rematch into a smaller game is refused, the same game still works', async () => {
  const room = await roomWith(31);
  const { game } = await finish(room);
  const refused = await request(room.path + '/rematch', room.host, settingsFor('quizrace', game, { raceLength: 'short' }), 409);
  assert.match(refused.error, /Symbol Dash supports up to 30/);
  await request(room.path + '/rematch', room.host, { game, sameGame: true }, 204);
  assert.equal((await room.state()).phase, 'lobby');
});

test('the phone playlist editor flags outgrown games and disables adding them', () => {
  const html = playlistEditor(['quizrace', 'samepage'], String, () => '', 31);
  assert.match(html, /class="playlist-unfit"[\s\S]*Symbol Dash[\s\S]*<small>Up to 30 players/);
  assert.match(html, /<option value="quizrace" disabled>Symbol Dash · Up to 30 players<\/option>/);
  assert.match(html, /<option value="samepage"\s*>Same Page · 3\+ players<\/option>/);
  assert.doesNotMatch(playlistEditor(['quizrace'], String, () => '', 4), /playlist-unfit|disabled>Symbol/);
});

test('a lineup planned before anyone joins waits for enough players and can then load without requeuing', async () => {
  const room = await roomWith(0);
  const lobby = await room.state();
  await request(room.path + '/playlist', room.host, {game: lobby.game, version: lobby.night.version, queue: ['board']}, 204);
  for (const name of ['Jo', 'Kit', 'Bo']) await request(room.path + '/join', undefined, {name}, 201);
  const finished = await finish(room);
  const next = {game: finished.game, version: finished.night.version};
  const refused = await request(room.path + '/playlist/next', room.host, next, 409);
  assert.match(refused.error, /4 players for 4 teams/);
  assert.deepEqual((await room.state()).night, finished.night);
  const fourth = await request(room.path + '/join', undefined, {name: 'Ari'}, 201);
  await request(room.path + '/playlist/next', room.host, next, 204);
  const player = await request(room.path, fourth.key);
  assert.equal(player.playerCount, 4);
  assert.equal(player.player.name, 'Ari');
  assert.equal(player.mode, 'board');
  assert.equal(player.phase, 'lobby');
});

test('Tumble Tray can return to the carousel when late joiners exceed its individual limit', async () => {
  const room = await roomWith(3, { mode: 'edge', count: 6, playStyle: 'individual' });
  const { game, index, phase } = await room.state();
  await request(room.path + '/advance', room.host, { game, index, phase }, 204);
  assert.notEqual((await room.state()).phase, 'lobby');

  const late = [];
  for (let n = 0; n < 10; n++) late.push(await request(room.path + '/join', undefined, { name: 'Late ' + n }, 201));
  const keys = [...room.players, ...late].map(player => player.key);
  const before = await Promise.all(keys.map(key => request(room.path, key)));
  assert.ok(before.slice(3).every(player => player.phase === 'waiting'));
  const finished = await finish(room);
  assert.equal(finished.waitingCount, 10);
  assert.match((await request(room.path + '/rematch', room.host, { game, sameGame: true }, 409)).error, /up to 12 individual players/);
  await request(room.path + '/rematch', keys[1], { game, sameGame: true, picker: true }, 403);

  await request(room.path + '/rematch', room.host, { game, sameGame: true, picker: true }, 204);
  await request(room.path + '/rematch', room.host, { game, sameGame: true, picker: true }, 204);
  const lobby = await room.state();
  assert.equal(lobby.game, game + 1);
  assert.equal(lobby.code, room.code);
  assert.equal(lobby.phase, 'lobby');
  assert.equal(lobby.picker?.mode, 'edge');
  assert.equal(lobby.waitingCount, 0);
  assert.deepEqual(lobby.night, finished.night);
  assert.equal(lobby.roster.length, 13);
  const returned = await Promise.all(keys.map(key => request(room.path, key)));
  assert.ok(returned.every(player => player.phase === 'lobby'));
  assert.deepEqual(returned.map(player => player.player.id), before.map(player => player.player.id));

  await request(room.path + '/advance', room.host, { game: lobby.game, index: lobby.index, phase: lobby.phase }, 409);
  await request(room.path + '/configure', room.host, settingsFor('edge', lobby.game, {count: 6, playStyle: 'individual'}), 409);
  await request(room.path + '/configure', room.host, settingsFor('classic', lobby.game), 204);
  const configured = await room.state();
  await request(room.path + '/advance', room.host, { game: configured.game, index: configured.index, phase: configured.phase }, 204);
  assert.equal((await room.state()).phase, 'question');
});
