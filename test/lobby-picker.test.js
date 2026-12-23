import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { quickWheel } from './wheel-helpers.js';

let server;
let origin;
before(async () => {
  server = spawn(process.execPath, ['server.js'], { env: { ...process.env, ...quickWheel, PORT: '0', PUBLIC_URL: '', BRIEFING_LIMIT_MS: '500' }, stdio: ['ignore', 'pipe', 'inherit'] });
  const [output] = await once(server.stdout, 'data');
  origin = String(output).match(/http:\/\/localhost:\d+/)[0];
});
after(() => server?.kill());

const call = async (path, key, body) => {
  const response = await fetch(origin + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key && { 'x-game-key': key }), 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: response.status, data: response.status === 204 ? undefined : await response.json() };
};

test('a lobby-first room: the captain browses, everyone follows, playing a game closes the carousel', async () => {
  const { data: room } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 10, seconds: 20, format: 'mixed', picker: true });
  const path = '/' + room.code;
  const { data: captain } = await call(path + '/join', undefined, { name: 'Ada' });
  const { data: guest } = await call(path + '/join', undefined, { name: 'Bo' });
  const state = async key => (await call(path, key)).data;
  const { game } = await state(room.host);
  assert.deepEqual((await state(guest.key)).picker, { mode: 'classic', version: 0 }, 'everyone sees the carousel');

  // The room opens as a waiting room: no browsing until someone starts the party.
  assert.equal((await state(guest.key)).gathering, true, 'phones know the party has not started');
  assert.equal((await call(path + '/browse', captain.key, { mode: 'knockout', game })).status, 409, 'no browsing in the waiting room');
  assert.equal((await call(path + '/welcome', guest.key, { action: 'party', game })).status, 403, 'only the captain or TV starts the party');
  assert.equal((await call(path + '/welcome', captain.key, { action: 'party', game })).status, 204);
  const started = await state(guest.key);
  assert.equal(started.gathering, undefined, 'the waiting room is over');
  assert.equal(started.welcome, undefined, 'starting the party opens the shelf at once: no welcome plays first');
  assert.equal((await call(path + '/welcome', room.host, { action: 'party', game })).status, 409, 'it only starts once');

  assert.equal((await call(path + '/browse', guest.key, { mode: 'wheel', game })).status, 403, 'only the captain or TV drives');
  assert.equal((await call(path + '/browse', captain.key, { mode: 'nope', game })).status, 400);
  assert.equal((await call(path + '/browse', captain.key, { mode: 'knockout', game })).status, 204);
  assert.equal((await state(guest.key)).picker.mode, 'knockout', 'phones follow the captain');
  assert.equal((await call(path + '/browse', room.host, { mode: 'potato', game })).status, 204, 'the TV can drive too');
  const lobby = await state(room.host);
  assert.equal(lobby.picker.mode, 'potato');
  assert.equal(lobby.mode, 'classic', 'browsing does not change the configured game');

  const start = await call(path + '/advance', room.host, { game, phase: 'lobby', index: lobby.index, lobbyVersion: lobby.lobbyVersion });
  assert.equal(start.status, 409, 'cannot start while a game is still being picked');

  assert.equal((await call(path + '/configure', captain.key, { mode: 'potato', category: 'mixed', count: 5, seconds: 0, format: 'choice', game, lobbyVersion: lobby.lobbyVersion })).status, 204);
  const chosen = await state(room.host);
  assert.equal(chosen.mode, 'potato');
  assert.equal(chosen.picker, undefined, 'playing a game closes the carousel');

  assert.equal((await call(path + '/browse', captain.key, { mode: 'wheel', game })).status, 409, 'browsing needs the carousel open');
  assert.equal((await call(path + '/browse', captain.key, { open: true, game })).status, 204);
  assert.equal((await state(guest.key)).picker.mode, 'potato', 'reopening starts on the current game');
});

test('the party cannot start in an empty room, and a room of returning players goes straight to the shelf', async () => {
  const { data: room } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0, picker: true });
  const path = '/' + room.code;
  const { game } = (await call(path, room.host)).data;
  assert.equal((await call(path + '/welcome', room.host, { action: 'party', game })).status, 409, 'nobody is here yet');
  await call(path + '/join', undefined, { name: 'Ada', returning: true });
  assert.equal((await call(path + '/welcome', room.host, { action: 'party', game })).status, 204);
  const open = (await call(path, room.host)).data;
  assert.equal(open.gathering, undefined);
  assert.equal(open.welcome, undefined, 'nobody is asked about an intro');
  assert.equal(open.everyoneReturning, undefined);
  assert.ok(!JSON.stringify(open.players).includes('returning'), 'returning status stays private');
});

test('picking a game opens its lobby at once: no guide plays on the TV and nobody waits for one', async () => {
  const { data: room } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0, picker: true });
  const path = '/' + room.code;
  const { data: captain } = await call(path + '/join', undefined, { name: 'Ada' });
  const { data: guest } = await call(path + '/join', undefined, { name: 'Bo' });
  const state = async key => (await call(path, key)).data;
  const { game } = await state(room.host);
  await call(path + '/welcome', captain.key, { action: 'party', game });
  for (const mode of ['knockout', 'classic', 'wheel']) {
    const lobby = await state(room.host);
    if (!lobby.picker) await call(path + '/browse', captain.key, { open: true, game });
    assert.equal((await call(path + '/configure', captain.key, { mode, category: 'mixed', count: 5, seconds: 0, format: 'choice', game, lobbyVersion: (await state(room.host)).lobbyVersion })).status, 204);
    for (const key of [room.host, captain.key, guest.key]) assert.equal((await state(key)).briefing, undefined, mode + ' starts no guide');
  }
});

test('rooms made without the carousel behave as before', async () => {
  const { data: room } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0 });
  assert.equal((await call('/' + room.code, room.host)).data.picker, undefined);
});

test('a page left open from before the films went can still ask for them: nothing plays and nothing breaks', async () => {
  const { data: room } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 10, seconds: 20, format: 'mixed', picker: true });
  const path = '/' + room.code;
  const { data: captain } = await call(path + '/join', undefined, { name: 'Ada' });
  const { data: guest } = await call(path + '/join', undefined, { name: 'Bo', returning: true });
  const state = async key => (await call(path, key)).data;
  const { game } = await state(room.host);
  await call(path + '/welcome', room.host, { action: 'party', game });
  const before = await state(guest.key);
  for (const action of ['start', 'ask', 'tour', 'skip', 'end']) assert.equal((await call(path + '/welcome', room.host, { action, game })).status, 204, action);
  for (const action of ['play', 'skip', 'end']) assert.equal((await call(path + '/briefing', captain.key, { action, game })).status, 204, action);
  assert.equal((await call(path + '/welcome', guest.key, { action: 'start', game })).status, 403, 'still only the captain or the TV');
  assert.equal((await call(path + '/briefing', guest.key, { action: 'play', game })).status, 403);
  assert.equal((await call(path + '/welcome', captain.key, { action: 'nonsense', game })).status, 400);
  const after = await state(guest.key);
  assert.equal(after.revision, before.revision, 'no screen is told about it');
  assert.equal(after.welcome, undefined);
  assert.equal(after.briefing, undefined);
});

test('TV and phone show the requirements for the settings selected from the carousel', async () => {
  const {pickerPhone, pickerTv} = await import('../public/lobby-picker.js');
  const render = (view, mode, count) => view({
    picker: {mode}, code: '120012', playerCount: count, players: [], captainName: 'Jo',
  }, {escape: String, canDrive: true});
  for (const view of [pickerPhone, pickerTv]) {
    // Two people cannot fill four teams: each gets a piece of their own instead.
    const shown = render(view, 'board', 2);
    assert.doesNotMatch(shown.slice(shown.indexOf('class="picker-centre"')), /Needs|data-action="picker-play" disabled/);
    assert.match(render(view, 'rare', 2), /<p class="picker-issue">Needs 3 players/);
    assert.match(render(view, 'board', 8), /4\+ players · 4 teams/);
    // Quiz Race takes thirty from 19 December 2026 (docs/BIG_GROUPS_OTHER_GAMES_2026-12-19.md).
    assert.doesNotMatch(render(view, 'quizrace', 30), /data-action="picker-play" disabled/);
    assert.match(render(view, 'quizrace', 31), /data-action="picker-play" disabled/);
    assert.doesNotMatch(render(view, 'board', 2), /data-action="picker-play" disabled/);
  }
});
