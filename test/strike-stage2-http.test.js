// Bowling stage 2 over real HTTP: the way-to-play, teams and target settings, the start checks for each mode,
// and a Pin Storm match with lock-ins, a retried throw, a closed window and a bowler who sits a throw out.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as pause} from 'node:timers/promises';
import {test} from 'node:test';

const setup = {mode: 'strike', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual'};

async function startServer(t, env = {}) {
  const child = spawn(process.execPath, ['server.js'], {cwd: new URL('..', import.meta.url).pathname,
    env: {...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: '', ROOM_HANDOVER_URL: '', RENDER_EXTERNAL_URL: '', ...env},
    stdio: ['ignore', 'pipe', 'pipe']});
  let errors = '';
  child.stderr.on('data', chunk => { errors += String(chunk); });
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => { throw new Error('Bowling test server exited ' + status + ': ' + errors); })]);
  child.stdout.resume();
  const origin = String(line).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin, errors);
  t.after(async () => {
    if (child.exitCode !== null) return;
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  });
  async function api(path, key, body, status = body === undefined ? 200 : 204) {
    const response = await fetch(origin + '/api/rooms' + path, {
      method: body === undefined ? 'GET' : 'POST', headers: {'content-type': 'application/json', ...(key && {'x-game-key': key})},
      ...(body === undefined ? {} : {body: JSON.stringify(body)}), signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
    return status === 204 ? undefined : response.json();
  }
  return {api};
}

async function makeRoom(server, settings = {}, count = 2) {
  const {api} = server;
  const {code, host} = await api('', undefined, {...setup, ...settings}, 201);
  const path = '/' + code;
  const keys = [];
  for (let index = 0; index < count; index++) keys.push((await api(path + '/join', undefined, {name: 'Bowler ' + (index + 1)}, 201)).key);
  const state = (key = host) => api(path, key);
  const start = async (status = 204) => {
    const lobby = await state();
    return api(path + '/advance', host, {game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion}, status);
  };
  return {path, host, keys, state, start};
}

test('bowling setup takes a way to play, 0/2/3/4 teams and a 1/3/5 target, and each mode checks its group size at the start', async t => {
  const server = await startServer(t);
  for (const invalid of [{strikeMode: 'bowl'}, {strikeMode: 7}, {strikeTeams: 5}, {strikeTeams: '2'}, {strikeTarget: 2}, {strikeTarget: 0}, {strikeAlley: 'volcano'}, {strikeAlley: 3}]) {
    await server.api('', undefined, {...setup, ...invalid}, 400);
  }
  const plain = await makeRoom(server, {}, 1);
  const lobby = await plain.state();
  assert.deepEqual([lobby.strikeMode, lobby.strikeTeams, lobby.strikeTarget], ['classic', 0, 3], 'Classic, no teams, first to 3 by default');
  assert.equal(lobby.strikeAlley, 'surprise', 'and an alley nobody has to choose');
  for (const strikeMode of ['storm', 'lastpin', 'finalpin']) {
    const solo = await makeRoom(server, {strikeMode}, 1);
    assert.equal((await solo.state()).strikeMode, strikeMode);
    await solo.start(409);
    assert.equal((await solo.state()).phase, 'lobby', strikeMode + ' needs two bowlers');
  }
  // Nine bowlers: too many for Classic on their own; fine as teams. Since 19 December 2026 Pin Storm takes up to
  // thirty bowlers on their own, so nine solo bowlers start a storm.
  const crowd = await makeRoom(server, {}, 9);
  await crowd.start(409);
  const storm = await makeRoom(server, {strikeMode: 'storm'}, 9);
  await storm.start();
  assert.equal((await storm.state()).strike.mode, 'storm');
  const teams = await makeRoom(server, {strikeMode: 'storm', strikeTeams: 3}, 9);
  await teams.start();
  const started = await teams.state();
  assert.equal(started.strike.mode, 'storm');
  assert.equal(started.strike.teams.length, 3);
  assert.deepEqual(started.strike.teams.map(team => team.members.length), [3, 3, 3], 'teams are dealt evenly');
  // Teams needs a bowler for every team.
  const thin = await makeRoom(server, {strikeTeams: 4}, 3);
  await thin.start(409);
});

test('Pin Storm over HTTP: lock-ins stay private, a retry gets the stored receipt, a closed window rolls without the latecomer', async t => {
  const server = await startServer(t, {STRIKE_REPLAY_SCALE: '0.05', STRIKE_WINDOW_MS: '2000'});
  const room = await makeRoom(server, {strikeMode: 'storm'}, 2);
  await room.start();
  const own = key => room.state(key).then(state => state.strike.volley);
  let volleys = 0;
  for (let guard = 0; guard < 400 && volleys < 10; guard++) {
    const tv = await room.state();
    if (tv.phase === 'finished') break;
    if (tv.strike.phase !== 'aim') { await pause(60); continue; }
    volleys++;
    assert.equal(tv.strike.volley.throwId, undefined, 'the TV holds no throw ID');
    assert.equal(tv.strike.seed, undefined);
    const [first, second] = await Promise.all(room.keys.map(own));
    assert.notEqual(first.throwId, second.throwId);
    const json = JSON.stringify(await room.state(room.keys[1]));
    assert.ok(!json.includes(first.throwId), 'one phone never sees another bowler\'s throw ID');
    const throwBody = (volley, aim) => ({game: tv.game, throwId: volley.throwId, aim, power: 0.72, style: 'standard'});
    const receipt = await server.api(room.path + '/strike', room.keys[0], throwBody(first, -0.137), 200);
    assert.equal(receipt.locked, true);
    // The same throw again (a lost connection): the stored receipt, no second ball.
    assert.equal((await server.api(room.path + '/strike', room.keys[0], throwBody(first, 0.4), 200)).duplicate, true);
    const waiting = await room.state();
    assert.equal(waiting.strike.phase, 'aim', 'one lock-in does not roll');
    // (Earlier throws' aims are public once rolled; this throw's aim is nowhere until it rolls.)
    if (volleys === 1) assert.ok(!/-0\.137|"aim":|"power":/.test(JSON.stringify(waiting)), 'nobody sees an aim before the roll');
    if (volleys === 2) {
      // The second bowler misses the window: the ball rolls without them and their late throw is refused.
      await pause(2300);
      await server.api(room.path + '/strike', room.keys[1], throwBody(second, 0.2), 409);
      const rolled = await room.state();
      const viewer = (await room.state(room.keys[1])).player.id;
      assert.equal(rolled.strike.last.balls.length, 1, 'one ball rolled');
      assert.equal(rolled.strike.last.credits[viewer], undefined, 'the latecomer sat this throw out');
    } else {
      await server.api(room.path + '/strike', room.keys[1], throwBody(second, 0.2), 200);
      const rolled = await room.state();
      assert.equal(rolled.strike.phase, 'roll', 'the last lock-in rolls everyone at once');
      assert.equal(rolled.strike.last.balls.length, 2);
    }
    // The TV skips the replay.
    const rolling = await room.state();
    if (rolling.strike.phase === 'roll') await server.api(room.path + '/advance', room.host, {game: rolling.game, phase: rolling.phase, index: rolling.index}).catch(() => {});
  }
  const final = await room.state();
  assert.equal(final.phase, 'finished');
  assert.equal(volleys, 3, 'three throws');
  assert.equal(final.strike.results.length, 2);
  for (const row of final.strike.results) assert.ok(Number.isInteger(row.total) && row.total >= 0);
});
