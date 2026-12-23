import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { quickWheel } from './wheel-helpers.js';

let server;
let origin;
before(async () => {
  server = spawn(process.execPath, ['server.js'], { env: { ...process.env, ...quickWheel, PORT: '0', PUBLIC_URL: '', WELCOME_LIMIT_MS: '400', BRIEFING_LIMIT_MS: '500' }, stdio: ['ignore', 'pipe', 'inherit'] });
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
  assert.equal(started.welcome, 'playing', 'starting the party plays the welcome');
  assert.equal((await call(path + '/welcome', room.host, { action: 'party', game })).status, 409, 'it only starts once');
  assert.equal((await call(path + '/welcome', room.host, { action: 'end', game })).status, 204);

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

test('the party cannot start in an empty room, a returning room is asked, and the intro can be skipped', async () => {
  const { data: room } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0, picker: true });
  const path = '/' + room.code;
  const { game } = (await call(path, room.host)).data;
  assert.equal((await call(path + '/welcome', room.host, { action: 'party', game })).status, 409, 'nobody is here yet');
  await call(path + '/join', undefined, { name: 'Ada', returning: true });
  assert.equal((await call(path + '/welcome', room.host, { action: 'party', game })).status, 204);
  assert.equal((await call(path, room.host)).data.welcome, 'asking', 'everyone has played before, so the room is asked');

  const { data: quick } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0, picker: true });
  const quickGame = (await call('/' + quick.code, quick.host)).data.game;
  assert.equal((await call('/' + quick.code + '/browse', quick.host, { open: true, skipIntro: true, game: quickGame })).status, 204);
  const open = (await call('/' + quick.code, quick.host)).data;
  assert.equal(open.gathering, undefined);
  assert.equal(open.welcome, undefined, 'straight to the carousel, no welcome');
});

test('picking a game plays its guide once: the captain can skip or replay it, and it never blocks the start', async () => {
  const { data: room } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0, picker: true });
  const path = '/' + room.code;
  const { data: captain } = await call(path + '/join', undefined, { name: 'Ada' });
  const { data: guest } = await call(path + '/join', undefined, { name: 'Bo' });
  const state = async key => (await call(path, key)).data;
  const { game } = await state(room.host);
  await call(path + '/welcome', captain.key, { action: 'party', game });
  await call(path + '/welcome', room.host, { action: 'end', game });
  const pick = async mode => { const lobby = await state(room.host);
    return call(path + '/configure', captain.key, { mode, category: 'mixed', count: 5, seconds: 0, format: 'choice', game, lobbyVersion: lobby.lobbyVersion }); };
  assert.equal((await pick('knockout')).status, 204);
  assert.equal((await state(guest.key)).briefing, 'playing', 'every screen knows the guide is on');
  assert.equal((await call(path + '/briefing', guest.key, { action: 'skip', game })).status, 403, 'only the captain or TV can skip');
  assert.equal((await call(path + '/briefing', captain.key, { action: 'end', game })).status, 403, 'only the TV says it finished');
  assert.equal((await call(path + '/briefing', captain.key, { action: 'skip', game })).status, 204);
  assert.equal((await state(guest.key)).briefing, undefined);
  assert.equal((await call(path + '/briefing', captain.key, { action: 'play', game })).status, 204, 'it can be replayed');
  assert.equal((await call(path + '/briefing', room.host, { action: 'play', game })).status, 409);
  assert.equal((await call(path + '/briefing', room.host, { action: 'end', game })).status, 204);

  // Back to the carousel and pick the same game: already explained in this room.
  assert.equal((await call(path + '/browse', captain.key, { open: true, game })).status, 204);
  assert.equal((await pick('knockout')).status, 204);
  assert.equal((await state(room.host)).briefing, undefined, 'a game is only explained once per room');
  assert.equal((await call(path + '/browse', captain.key, { open: true, game })).status, 204);
  assert.equal((await pick('classic')).status, 204);
  assert.equal((await state(room.host)).briefing, 'playing', 'a different game gets its own guide');
  await new Promise(done => setTimeout(done, 700));
  assert.equal((await state(guest.key)).briefing, undefined, 'a guide the TV never ends times out');

  // A game without an up-to-date recording opens the lobby immediately, even in an intro-enabled room.
  assert.equal((await call(path + '/browse', captain.key, { open: true, game })).status, 204);
  assert.equal((await pick('wheel')).status, 204);
  assert.equal((await state(room.host)).briefing, undefined, 'no silent walkthrough starts');
  assert.equal((await call(path + '/briefing', captain.key, { action: 'play', game })).status, 204, 'written rules remain available');
  assert.equal((await call(path + '/briefing', captain.key, { action: 'skip', game })).status, 204);

  // A room that skipped the intros is not shown guides unless it asks.
  const { data: quick } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0, picker: true });
  const quickPath = '/' + quick.code;
  await call(quickPath + '/join', undefined, { name: 'Cy' });
  const quickLobby = (await call(quickPath, quick.host)).data;
  await call(quickPath + '/browse', quick.host, { open: true, skipIntro: true, game: quickLobby.game });
  await call(quickPath + '/configure', quick.host, { mode: 'potato', category: 'mixed', count: 5, seconds: 0, format: 'choice', game: quickLobby.game, lobbyVersion: (await call(quickPath, quick.host)).data.lobbyVersion });
  assert.equal((await call(quickPath, quick.host)).data.briefing, undefined);
  assert.equal((await call(quickPath + '/briefing', quick.host, { action: 'play', game: quickLobby.game })).status, 204, 'but it is there on request');
});

test('rooms made without the carousel behave as before', async () => {
  const { data: room } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0 });
  assert.equal((await call('/' + room.code, room.host)).data.picker, undefined);
});

test('the welcome: the TV starts it, the captain can skip it, and returning rooms get asked', async () => {
  const { data: room } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 10, seconds: 20, format: 'mixed', picker: true });
  const path = '/' + room.code;
  const { data: captain } = await call(path + '/join', undefined, { name: 'Ada' });
  const { data: guest } = await call(path + '/join', undefined, { name: 'Bo', returning: true });
  const state = async key => (await call(path, key)).data;
  const { game } = await state(room.host);
  const act = (key, action) => call(path + '/welcome', key, { action, game });

  assert.equal((await state(room.host)).everyoneReturning, undefined, 'Ada is new here');
  assert.equal((await state(captain.key)).everyoneReturning, undefined, 'phones never get the flag');
  assert.ok(!JSON.stringify((await state(room.host)).players).includes('returning'), 'returning status stays private');
  assert.equal((await act(captain.key, 'start')).status, 403, 'only the TV starts it');
  assert.equal((await act(room.host, 'start')).status, 204);
  assert.equal((await state(guest.key)).welcome, 'playing', 'every screen knows');
  assert.equal((await act(guest.key, 'skip')).status, 403, 'only the captain or TV can skip');
  assert.equal((await act(captain.key, 'skip')).status, 204);
  assert.equal((await state(room.host)).welcome, 'skipping');
  assert.equal((await act(captain.key, 'tour')).status, 409, 'cannot tour from a skip');
  assert.equal((await act(room.host, 'end')).status, 204);
  assert.equal((await state(guest.key)).welcome, undefined);

  // A room where everyone has played before: the TV asks, the captain chooses.
  const { data: back } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 10, seconds: 20, format: 'mixed', picker: true });
  const backPath = '/' + back.code;
  const { data: cap } = await call(backPath + '/join', undefined, { name: 'Cy', returning: true });
  const backState = async key => (await call(backPath, key)).data;
  assert.equal((await backState(back.host)).everyoneReturning, true);
  const backGame = (await backState(back.host)).game;
  assert.equal((await call(backPath + '/welcome', back.host, { action: 'ask', game: backGame })).status, 204);
  assert.equal((await backState(cap.key)).welcome, 'asking');
  assert.equal((await call(backPath + '/welcome', cap.key, { action: 'tour', game: backGame })).status, 204);
  assert.equal((await backState(back.host)).welcome, 'playing', 'the captain chose the full tour');
  assert.equal((await call(backPath + '/welcome', cap.key, { action: 'nonsense', game: backGame })).status, 400);
});

test('a welcome the TV never ends times out, so phones are not left waiting', async () => {
  const { data: room } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 10, seconds: 20, format: 'mixed', picker: true });
  const path = '/' + room.code;
  const { data: captain } = await call(path + '/join', undefined, { name: 'Ada' });
  const { game } = (await call(path, room.host)).data;
  assert.equal((await call(path + '/welcome', room.host, { action: 'start', game })).status, 204);
  assert.equal((await call(path, captain.key)).data.welcome, 'playing');
  await new Promise(resolve => setTimeout(resolve, 700));
  assert.equal((await call(path, captain.key)).data.welcome, undefined);
});

test('TV and phone show the requirements for the settings selected from the carousel', async () => {
  const {pickerPhone, pickerTv} = await import('../public/lobby-picker.js');
  const render = (view, mode, count) => view({
    picker: {mode}, code: '120012', playerCount: count, players: [], captainName: 'Jo',
  }, {escape: String, canDrive: true});
  for (const view of [pickerPhone, pickerTv]) {
    assert.match(render(view, 'board', 2), /Needs 4 players for 4 teams/);
    assert.match(render(view, 'board', 8), /4\+ players · 4 teams/);
    // Quiz Race takes thirty from 19 December 2026 (docs/BIG_GROUPS_OTHER_GAMES_2026-12-19.md).
    assert.doesNotMatch(render(view, 'quizrace', 30), /data-action="picker-play" disabled/);
    assert.match(render(view, 'quizrace', 31), /data-action="picker-play" disabled/);
    assert.doesNotMatch(render(view, 'board', 2), /data-action="picker-play" disabled/);
  }
});
