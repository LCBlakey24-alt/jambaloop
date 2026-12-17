import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as pause} from 'node:timers/promises';
import {test} from 'node:test';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';

const secret = 'strike-http-handover-test-key-2026';
const sealKey = sealingKey(secret);
const setup = {mode: 'strike', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual'};

async function startServer(t, env = {}) {
  const child = spawn(process.execPath, ['server.js'], {cwd: new URL('..', import.meta.url).pathname,
    env: {...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: secret, ROOM_HANDOVER_URL: '', RENDER_EXTERNAL_URL: '', ...env},
    stdio: ['ignore', 'pipe', 'pipe']});
  let errors = '';
  child.stderr.on('data', chunk => { errors += String(chunk); });
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => { throw new Error('Strike test server exited ' + status + ': ' + errors); })]);
  child.stdout.resume();
  const origin = String(line).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin, errors);
  let stopping;
  const stop = () => stopping ??= (async () => {
    if (child.exitCode !== null) return;
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  })();
  t.after(stop);
  async function api(path, key, body, status = body === undefined ? 200 : 204) {
    const response = await fetch(origin + '/api/rooms' + path, {
      method: body === undefined ? 'GET' : 'POST', headers: {'content-type': 'application/json', ...(key && {'x-game-key': key})},
      ...(body === undefined ? {} : {body: JSON.stringify(body)}), signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
    return status === 204 ? undefined : response.json();
  }
  return {origin, api, stop};
}

async function makeRoom(server, settings = {}, names = ['Alex', 'Sam']) {
  const {api} = server;
  const {code, host} = await api('', undefined, {...setup, ...settings}, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of names) keys.push((await api(path + '/join', undefined, {name}, 201)).key);
  const state = (key = host) => api(path, key);
  return {code, path, host, keys, state};
}

const keyFor = (room, views, id) => room.keys[views.findIndex(view => view.player?.id === id)];

test('Pinfall Party setup accepts 3, 5 or 10 frames and refuses quiz and team settings', async t => {
  const server = await startServer(t);
  for (const invalid of [{strikeFrames: 4}, {strikeFrames: '5'}, {playStyle: 'teams'}, {format: 'estimate'}, {privateQuestions: true}]) {
    await server.api('', undefined, {...setup, ...invalid}, 400);
  }
  for (const strikeFrames of [3, 5, 10]) {
    const room = await makeRoom(server, {strikeFrames}, ['Solo']);
    const state = await room.state();
    assert.equal(state.strikeFrames, strikeFrames);
  }
  const plain = await makeRoom(server, {}, ['Solo']);
  assert.equal((await plain.state()).strikeFrames, 5, 'five frames by default');
});

test('two bowlers play a 3-frame match over HTTP; retries are answered from the stored throw; the TV can skip', async t => {
  const server = await startServer(t, {STRIKE_REPLAY_SCALE: '0.05'});
  const room = await makeRoom(server, {strikeFrames: 3});
  const lobby = await room.state();
  await server.api(room.path + '/advance', room.keys[0], {game: lobby.game, phase: lobby.phase, index: lobby.index});
  let throws = 0;
  let duplicateChecked = false;
  for (let guard = 0; guard < 600; guard++) {
    const tv = await room.state();
    if (tv.phase === 'finished') break;
    assert.equal(tv.mode, 'strike');
    assert.doesNotMatch(JSON.stringify(tv), new RegExp([room.host, ...room.keys].join('|')));
    assert.equal(tv.strike.seed, undefined);
    if (tv.strike.phase === 'roll') {
      if (!duplicateChecked) {
        await server.api(room.path + '/advance', room.host, {game: tv.game, phase: tv.phase, index: tv.index});
      } else await pause(30);
      continue;
    }
    const views = await Promise.all(room.keys.map(key => room.state(key)));
    const bowlerKey = keyFor(room, views, tv.strike.active.id);
    const own = views[room.keys.indexOf(bowlerKey)];
    const other = views.find(view => view !== own);
    assert.ok(own.strike.active.throwId);
    assert.equal(other.strike.active.throwId, undefined);
    assert.equal(tv.strike.active.throwId, undefined);
    const body = {game: tv.game, throwId: own.strike.active.throwId, aim: 0.05, power: 0.7, style: 'standard'};
    await server.api(room.path + '/strike', room.keys[room.keys.indexOf(bowlerKey) ^ 1], body, 403);
    const receipt = await server.api(room.path + '/strike', bowlerKey, body, 200);
    throws++;
    if (!duplicateChecked) {
      const retry = await server.api(room.path + '/strike', bowlerKey, body, 200);
      assert.equal(retry.duplicate, true);
      assert.equal(retry.knocked, receipt.knocked);
      assert.equal((await room.state()).strike.throws, 1, 'the retry rolled no second ball');
      duplicateChecked = true;
    }
  }
  const final = await room.state();
  assert.equal(final.phase, 'finished');
  assert.ok(throws >= 8 && throws <= 14, 'two bowlers, three frames (4 to 7 balls each): ' + throws + ' balls');
  assert.equal(final.strike.results.length, 2);
  assert.ok(final.strike.cards.every(card => card.complete));
  assert.deepEqual(final.strike.cards[0].frames.map(frame => frame.marks), final.strike.cards[1].frames.map(frame => frame.marks),
    'the same stops from the same seeded spots knock the same pins');
  assert.ok(final.strike.results.every(row => row.rank === 1), 'equal totals share first place');
});

test('a room kept mid-replay is restored on a new server and the replay ends there', async t => {
  const source = await startServer(t);
  const room = await makeRoom(source, {strikeFrames: 3});
  const lobby = await room.state();
  await source.api(room.path + '/advance', room.keys[0], {game: lobby.game, phase: lobby.phase, index: lobby.index});
  const views = await Promise.all(room.keys.map(key => room.state(key)));
  const tv = await room.state();
  const bowlerKey = keyFor(room, views, tv.strike.active.id);
  const own = views[room.keys.indexOf(bowlerKey)];
  await source.api(room.path + '/strike', bowlerKey, {game: tv.game, throwId: own.strike.active.throwId, aim: 0, power: 0.7, style: 'standard'}, 200);
  const sealed = await source.api(room.path + '/keep', room.host);
  const {room: kept} = openKept(sealKey, sealed.room, sealed.faces);
  assert.equal(kept.strike.phase, 'roll');
  assert.equal(kept.strikeTimer, undefined);
  kept.strike.last.replayUntil = Date.now() + 1200;
  const prepared = keepRoom(sealKey, kept);
  await source.stop();
  const server = await startServer(t);
  await server.api('/restore', room.host, {room: prepared.room, faces: prepared.faces}, 201);
  assert.equal((await server.api(room.path, room.host)).strike.phase, 'roll');
  const deadline = Date.now() + 4000;
  let state;
  while (Date.now() < deadline) {
    state = await server.api(room.path, room.host);
    if (state.strike.phase === 'aim') break;
    await pause(50);
  }
  assert.equal(state.strike.phase, 'aim', 'the re-armed replay timer moved the match on');
  assert.equal(state.strike.throws, 1);
});
