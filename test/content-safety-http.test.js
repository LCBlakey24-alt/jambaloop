import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {test} from 'node:test';
import {partySettings} from '../public/game-night.js';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';

const family = {mode: 'classic', category: 'mixed', count: 5, seconds: 0, format: 'choice'};
const quiz = {title: 'A private quiz title', questions: [{type: 'boolean', prompt: 'A private question to remove', correct: 0}]};
const jpeg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xda, 0, 0, 0xff, 0xd9]).toString('base64');
const testSeal = 'test-only-content-safety-seal';

async function start(t, {clock = false, env = {}} = {}) {
  const preload = `import {mock} from 'node:test';
    mock.timers.enable({apis:['Date','setTimeout'],now:Date.now()});
    process.on('message', ms => {mock.timers.tick(ms);process.send(ms);});`;
  const child = spawn(process.execPath, [...(clock ? ['--import', 'data:text/javascript,' + encodeURIComponent(preload)] : []), 'server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: {...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: testSeal, ...env},
    stdio: ['ignore', 'pipe', 'pipe', ...(clock ? ['ipc'] : [])],
  });
  // A fake-clock child cannot advance the server's graceful-shutdown delay
  // after the test. Stop that isolated process explicitly.
  t.after(() => child.kill(clock ? 'SIGKILL' : 'SIGTERM'));
  let errors = '';
  child.stderr.on('data', data => {errors += String(data);});
  const [chunk] = await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(([code]) => assert.fail(`Server exited ${code}: ${errors}`))]);
  const origin = String(chunk).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin);
  const call = async (path, key, data, status = 200) => {
    const response = await fetch(origin + path, {method: data === undefined ? 'GET' : 'POST',
      headers: {'content-type': 'application/json', ...(key ? {'x-game-key': key} : {})},
      ...(data === undefined ? {} : {body: JSON.stringify(data)}), signal: AbortSignal.timeout(10_000)});
    const value = response.status === 204 ? null : await response.json();
    assert.equal(response.status, status, path + ': ' + JSON.stringify(value));
    return value;
  };
  const create = async (settings = family, count = 3) => {
    const made = await call('/api/rooms', undefined, settings, 201);
    const path = '/api/rooms/' + made.code;
    const keys = [];
    for (let i = 0; i < count; i++) keys.push((await call(path + '/join', undefined, {name: 'Player ' + i,
      ...(settings.afterDark ? {adultConfirmed: true} : {})}, 201)).key);
    const state = (key = made.host) => call(path, key);
    const advance = async () => {const s = await state(); await call(path + '/advance', made.host, {game: s.game, index: s.index, phase: s.phase}, 204);};
    return {...made, path, keys, state, advance};
  };
  return {origin, call, create, async tick(ms) {
    const reply = once(child, 'message', {signal: AbortSignal.timeout(10_000)});
    child.send(ms); await reply;
  }};
}

test('public operator information exposes only validated configured fields', async t => {
  const {call} = await start(t, {env: {SUPPORT_EMAIL: 'help@example.org', PRIVACY_CONTACT_EMAIL: 'privacy@example.org', PUBLIC_OPERATOR_NAME: 'Test Operator', ROOM_IDLE_MS: '120000'}});
  assert.deepEqual(await call('/api/public-info'), {supportEmail: 'help@example.org', privacyContactEmail: 'privacy@example.org', operatorName: 'Test Operator', roomIdleMinutes: 2, recoveryEnabled: true});
});

test('adult creation, new entrants and direct configuration require explicit boolean confirmation', async t => {
  const {call, create} = await start(t);
  const settings = {...partySettings('punchline'), afterDark: true};
  for (const adultConfirmed of [undefined, false, 'true', 1]) {
    const error = await call('/api/rooms', undefined, {...settings, adultConfirmed}, 409);
    assert.equal(error.adultConfirmationRequired, 'group');
  }
  const adult = await create({...settings, adultConfirmed: true}, 0);
  const error = await call(adult.path + '/join', undefined, {name: 'New adult'}, 409);
  assert.equal(error.adultConfirmationRequired, 'player');
  const {key} = await call(adult.path + '/join', undefined, {name: 'New adult', adultConfirmed: true}, 201);
  assert.equal((await adult.state(key)).contentSafety.adultConfirmed, true);
  const normal = await create();
  let state = await normal.state();
  const change = {...settings, game: state.game, lobbyVersion: state.lobbyVersion};
  assert.equal((await call(normal.path + '/configure', normal.host, change, 409)).adultConfirmationRequired, 'group');
  await call(normal.path + '/configure', normal.host, {...change, adultConfirmed: true}, 204);
  assert.equal((await normal.state()).afterDark, true);
  await call(normal.path + '/after-hours', normal.host, {game: state.game, on: false}, 204);
  assert.equal((await call(normal.path + '/after-hours', normal.keys[0], {game: state.game, on: true}, 409)).adultConfirmationRequired, 'group');
});

test('adult playlist entries and later loads are gated after a new unconfirmed family entrant', async t => {
  const {call, create} = await start(t);
  const current = await create({...family, customQuiz: quiz});
  let state = await current.state();
  const save = {game: state.game, version: state.night.version, entries: [{mode: 'punchline', settings: {...partySettings('punchline'), afterDark: true}}]};
  assert.equal((await call(current.path + '/playlist', current.host, save, 409)).adultConfirmationRequired, 'group');
  await call(current.path + '/playlist', current.host, {...save, adultConfirmed: true}, 204);
  await call(current.path + '/join', undefined, {name: 'Family newcomer'}, 201);
  assert.equal((await current.state()).contentSafety.adultConfirmed, false);
  await current.advance(); await current.advance(); await current.advance();
  state = await current.state();
  assert.equal(state.phase, 'finished');
  const next = {game: state.game, version: state.night.version};
  assert.equal((await call(current.path + '/playlist/next', current.host, next, 409)).adultConfirmationRequired, 'group');
  await call(current.path + '/playlist/next', current.host, {...next, adultConfirmed: true}, 204);
  assert.equal((await current.state()).afterDark, true);
});

test('rematches and legacy recovered adult rooms cannot bypass the group declaration', async t => {
  const first = await start(t);
  const current = await first.create({...family, customQuiz: quiz});
  await current.advance(); await current.advance(); await current.advance();
  const state = await current.state();
  const request = {...partySettings('punchline'), afterDark: true, game: state.game};
  assert.equal((await first.call(current.path + '/rematch', current.host, request, 409)).adultConfirmationRequired, 'group');
  await first.call(current.path + '/rematch', current.host, {...request, adultConfirmed: true}, 204);
  const copy = await first.call(current.path + '/keep', current.host);
  const legacy = openKept(sealingKey(testSeal), copy.room, copy.faces).room;
  delete legacy.contentSafetyState;
  const sealed = keepRoom(sealingKey(testSeal), legacy);
  const next = await start(t);
  const body = {room: sealed.room, faces: sealed.faces};
  assert.equal((await next.call('/api/rooms/restore', current.host, body, 409)).adultConfirmationRequired, 'group');
  await next.call('/api/rooms/restore', current.host, {...body, adultConfirmed: true}, 201);
  assert.equal((await next.call(current.path, current.host)).contentSafety.adultConfirmed, true);
});

test('server boundaries filter nicknames, written answers and custom-quiz text before retaining them', async t => {
  const {call, create} = await start(t);
  const current = await create(partySettings('samepage'));
  await call(current.path + '/join', undefined, {name: 'Scunthorpe'}, 201);
  await call(current.path + '/join', undefined, {name: 'fuck'}, 400);
  await call('/api/rooms', undefined, {...family, customQuiz: {...quiz, title: 'bullshit'}}, 400);
  await current.advance();
  const state = await current.state();
  const body = {game: state.game, index: state.index, action: 'write', text: 'sh1t'};
  assert.equal((await call(current.path + '/party', current.keys[0], body, 400)).code, 'unsafe_text');
  assert.equal((await current.state(current.keys[0])).party.answered, false);
  await call(current.path + '/party', current.keys[0], {...body, text: 'ice cream'}, 204);
});

test('reports are member-only, manager-only review hides reporters, and photo removal revokes image retrieval', async t => {
  const {call, create, origin} = await start(t);
  const current = await create();
  const outsider = await create();
  const {key} = await call(current.path + '/join', undefined, {name: 'Picture Friend', avatar: jpeg}, 201);
  const details = await call(current.path + '/content-safety', key);
  const target = details.players.find(player => player.name === 'Picture Friend');
  assert.equal(target.hasPhoto, true);
  for (const outsiderKey of [undefined, outsider.host]) {
    await call(current.path + '/content-safety', outsiderKey, undefined, 403);
    await call(current.path + '/content-report', outsiderKey, {game: 1, target: 'player', playerId: target.id, reason: 'image'}, 403);
  }
  const {reportId} = await call(current.path + '/content-report', key, {game: 1, target: 'player', playerId: target.id, reason: 'image', text: 'DO NOT KEEP'}, 201);
  const member = await call(current.path + '/content-safety', current.keys[1]);
  assert.equal(member.contentSafety.reports, undefined);
  const manager = await call(current.path + '/content-safety', current.host);
  assert.equal(manager.contentSafety.reports.length, 1);
  assert.equal(manager.contentSafety.reports[0].reporterId, undefined);
  assert.doesNotMatch(JSON.stringify(manager), /DO NOT KEEP/);
  const resolution = {game: 1, reportId, action: 'remove-photo'};
  await call(current.path + '/content-resolve', current.keys[1], resolution, 403);
  await call(current.path + '/content-resolve', current.keys[0], resolution, 204);
  assert.equal((await call(current.path + '/content-safety', current.host)).players.find(player => player.id === target.id).hasPhoto, false);
  const photo = await fetch(origin + current.path + '/avatar/' + target.id, {headers: {'x-game-key': current.host}});
  assert.equal(photo.status, 404);
  const saved = await call(current.path + '/keep', current.host);
  const restored = openKept(sealingKey(testSeal), saved.room, saved.faces).room;
  assert.equal(restored.avatars.has(target.id), false);
  assert.equal([...restored.players.values()].find(player => player.id === target.id).avatar, undefined);
});

test('clearing a live drawing cancels old clocks and removes game, queued quizzes and recap from recovery', async t => {
  const {call, create, tick} = await start(t, {clock: true});
  const current = await create({...family, mode: 'sketch', count: 3});
  await current.advance();
  let state = await current.state();
  let artist;
  for (const key of current.keys) if ((await current.state(key)).party.drawing) artist = key;
  assert.ok(artist);
  await call(current.path + '/party', artist, {game: state.game, index: state.index, action: 'stroke', colour: '#17223d', weight: 2, points: [[0, 0], [1000, 1000]]}, 204);
  await call(current.path + '/playlist', current.host, {game: state.game, version: state.night.version, entries: [{mode: 'classic', settings: {...family, customQuiz: quiz}}]}, 204);
  const {reportId} = await call(current.path + '/content-report', current.keys[1], {game: state.game, target: 'drawing', reason: 'image'}, 201);
  await call(current.path + '/content-resolve', current.host, {game: state.game, reportId, action: 'clear-game'}, 204);
  state = await current.state();
  assert.equal(state.game, 2);
  assert.equal(state.phase, 'lobby');
  assert.equal(state.mode, 'classic');
  assert.equal(state.party, undefined);
  assert.equal(state.playerCount, 3);
  assert.deepEqual(state.night.entries, []);
  assert.equal(state.contentSafety.adultConfirmed, false);
  await tick(120_000);
  const after = await current.state();
  assert.equal(after.phase, 'lobby', 'the original drawing deadline must not change the reset lobby');
  assert.equal(after.game, 2);
  const saved = await call(current.path + '/keep', current.host);
  const restored = openKept(sealingKey(testSeal), saved.room, saved.faces).room;
  assert.equal(restored.party, undefined);
  assert.equal(restored.customQuiz, undefined);
  assert.deepEqual(restored.night.entries, []);
  assert.deepEqual(restored.night.results, []);
  assert.doesNotMatch(JSON.stringify(restored), /A private question to remove|A private quiz title/);
});

test('player removal resets safely, revokes that session, and leaves other members in the family lobby', async t => {
  const {call, create} = await start(t);
  const current = await create();
  const details = await call(current.path + '/content-safety', current.host);
  const target = details.players.find(player => player.name === 'Player 1');
  const {reportId} = await call(current.path + '/content-report', current.keys[2], {game: 1, target: 'player', playerId: target.id, reason: 'bullying'}, 201);
  await call(current.path + '/content-resolve', current.host, {game: 1, reportId, action: 'remove-player'}, 204);
  const state = await current.state(current.keys[2]);
  assert.equal(state.phase, 'lobby'); assert.equal(state.game, 2); assert.equal(state.playerCount, 2);
  await call(current.path, current.keys[1], undefined, 403);
  await call(current.path + '/content-report', current.keys[1], {game: 2, target: 'room', reason: 'other'}, 403);
});

test('reports and moderation remain available during Marble Race', async t => {
  const {call, create} = await start(t);
  const current = await create();
  const state = await current.state();
  await call(current.path + '/marble/enter', current.host, {game: state.game, lobbyVersion: state.lobbyVersion});
  const {reportId} = await call(current.path + '/content-report', current.keys[1], {game: state.game, target: 'room', reason: 'other'}, 201);
  await call(current.path + '/content-resolve', current.host, {game: state.game, reportId, action: 'clear-game'}, 204);
  assert.equal((await current.state()).phase, 'lobby');
  await call(current.path + '/marble', current.host, undefined, 409);
});
