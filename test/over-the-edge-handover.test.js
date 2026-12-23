// Tumble Tray across a server handover (13 December 2026): real servers, the sealed copy the TV holds, and a
// replacement server. Mid-question the answer timer runs on; mid-drop the replay hold re-arms, the receipt still
// refuses a second drop, and the TV can still replay the stored drop. The key belongs to this test only.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {get} from 'node:http';
import {setTimeout as pause} from 'node:timers/promises';
import test from 'node:test';
import {openKept, sealingKey} from '../room-handover.js';

const secret = 'test-over-the-edge-handover-2026';
const fixtureKey = sealingKey(secret);

async function until(check, message, timeout = 10000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() >= end) assert.fail(message);
    await pause(50);
  }
}

async function startServer(t, env = {}) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: {...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: secret, ...env},
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  let stopped;
  const stop = () => stopped ??= (async () => {
    if (child.exitCode !== null) return;
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  })();
  t.after(stop);
  const [output] = await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(([code]) => assert.fail('Server exited before listening: ' + code)),
  ]);
  child.stdout.resume();
  const origin = String(output).match(/http:\/\/localhost:\d+/)[0];
  const call = async (path, key, body) => {
    const response = await fetch(origin + '/api/rooms' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {'content-type': 'application/json', ...(key ? {'x-game-key': key} : {})},
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {status: response.status, body: response.status === 204 ? undefined : await response.json()};
  };
  const api = async (path, key, body, expected = body === undefined ? 200 : 204) => {
    const {status, body: result} = await call(path, key, body);
    assert.equal(status, expected, path + ': ' + (result?.error ?? status));
    return result;
  };
  return {origin, api, call, stop};
}

function openLive(t, server, code, key) {
  const request = get(server.origin + '/api/rooms/' + code + '/live', {headers: {'x-game-key': key}});
  request.on('response', response => response.resume());
  request.on('error', () => {});
  t.after(() => request.destroy());
}

async function edgeRoom(t, server, players, settings = {}) {
  const {code, host} = await server.api('', undefined, {mode: 'edge', category: 'mixed', count: 6, seconds: 0, ...settings}, 201);
  const path = '/' + code;
  const keys = [];
  for (let i = 0; i < players; i++) keys.push((await server.api(path + '/join', undefined, {name: 'Seat ' + i}, 201)).key);
  openLive(t, server, code, host);
  const state = (key = host, on = server) => on.api(path, key);
  const advance = async (on = server) => {
    const {game, phase, index, lobbyVersion} = await on.api(path, host);
    return on.api(path + '/advance', host, {game, phase, index, lobbyVersion});
  };
  await advance();
  return {code, host, path, keys, state, advance};
}

const keep = (server, room) => server.api(room.path + '/keep', room.host);
const decode = copy => openKept(fixtureKey, copy.room, copy.faces).room;

test('mid-question handover: answers kept, the key still hidden, and the answer timer runs on by itself', async t => {
  const first = await startServer(t);
  const room = await edgeRoom(t, first, 3, {phaseTimers: {answer: 30}});
  const asked = await room.state();
  assert.equal(asked.phase, 'edge-question');
  assert.ok(asked.ends > Date.now());
  await first.api(room.path + '/party', room.keys[0], {game: asked.game, index: asked.index, action: 'answer', option: 1});
  const copy = await keep(first, room);
  const held = decode(copy);
  assert.equal(held.party.answers.get(room.keys[0]), 1, 'the kept copy carries the answer');
  assert.equal(typeof held.party.seed, 'string', 'the seed travels only inside the sealed copy');
  await first.stop();

  const second = await startServer(t);
  await second.api('/restore', room.host, {room: copy.room, faces: copy.faces}, 201);
  const restored = await room.state(room.host, second);
  assert.equal(restored.phase, 'edge-question');
  assert.equal(restored.party.question.prompt, asked.party.question.prompt);
  assert.equal(restored.party.correct, undefined);
  assert.doesNotMatch(JSON.stringify(restored), /"correct"|seed/);
  assert.ok(restored.ends > Date.now(), 'the clock moved on by the time the room was away');
  const mine = await room.state(room.keys[0], second);
  assert.equal(mine.party.selected, 1);
  assert.equal(mine.party.canAnswer, false);
  assert.equal((await room.state(room.keys[1], second)).party.canAnswer, true);
  // Nobody else answers: the re-armed answer timer closes the question on its own.
  const revealed = await until(async () => {
    const now = await room.state(room.host, second);
    return now.phase === 'edge-reveal' ? now : undefined;
  }, 'the answer timer did not close the question after the handover', 40000);
  assert.equal(typeof revealed.party.correct, 'number');
});

test('mid-drop handover: the replay can still be drawn, the receipt still refuses a second drop, and the hold re-arms', async t => {
  const env = {EDGE_REPLAY_SCALE: '0.6'};
  const first = await startServer(t, env);
  const room = await edgeRoom(t, first, 4);
  const asked = await room.state();
  // Four players, four different answers: exactly one is right and earns the drop.
  for (const [option, key] of room.keys.entries()) {
    await first.api(room.path + '/party', key, {game: asked.game, index: asked.index, action: 'answer', option});
  }
  const revealed = await room.state();
  assert.equal(revealed.phase, 'edge-reveal');
  assert.equal(revealed.party.order.length, 1);
  await room.advance();
  const dropping = await room.state();
  assert.equal(dropping.phase, 'edge-drop');
  const dropperKey = (await Promise.all(room.keys.map(async key => [key, (await room.state(key)).party.yourDrop]))).find(([, yours]) => yours)[0];
  const action = {game: dropping.game, index: dropping.index, action: 'drop', chute: 3, drop: dropping.party.drop, dropId: 'handover-drop-0001'};
  await first.api(room.path + '/party', dropperKey, action);
  const watching = await room.state();
  assert.equal(watching.phase, 'edge-watch');
  const copy = await keep(first, room);
  await first.stop();

  const second = await startServer(t, env);
  await second.api('/restore', room.host, {room: copy.room, faces: copy.faces}, 201);
  const restored = await room.state(room.host, second);
  const scores = restored.party.scores.map(row => row.points);
  // The hold is shifted by the time the room was away, so the replay is still on.
  assert.equal(restored.phase, 'edge-watch');
  assert.deepEqual(restored.party.replay.before, watching.party.replay.before, 'the TV can replay the stored drop');
  assert.deepEqual(restored.party.replay.landing, watching.party.replay.landing);
  assert.ok(restored.party.replay.endsIn > 0);
  // The phone retries the same drop after the handover: accepted as already done, never dropped twice.
  await second.api(room.path + '/party', dropperKey, action);
  const again = await room.state(room.host, second);
  assert.deepEqual(again.party.scores.map(row => row.points), scores);
  assert.equal(again.party.drop, watching.party.drop, 'the drop count did not move');
  // The replay hold runs on the new server and moves the game on by itself.
  const moved = await until(async () => {
    const now = await room.state(room.host, second);
    return now.phase !== 'edge-watch' ? now : undefined;
  }, 'the replay hold was not re-armed after the handover', 15000);
  assert.ok(['edge-question', 'edge-drop', 'finished'].includes(moved.phase), moved.phase);
});

test('mid-countdown handover (Teams): the drop timer re-arms on the new server and drops for the idle team once', async t => {
  // A 4-second drop timer (the 20-second default, shortened for the test).
  const env = {EDGE_DROP_SCALE: '0.2', EDGE_REPLAY_SCALE: '0.3'};
  const first = await startServer(t, env);
  const room = await edgeRoom(t, first, 4, {playStyle: 'teams', teamCount: 2});
  const asked = await room.state();
  assert.equal(asked.party.teamPlay, true);
  assert.equal(asked.party.teams.length, 2);
  // Four different answers: exactly one player is right, which is half of their two-player team: one counter (two at Hard).
  for (const [option, key] of room.keys.entries()) await first.api(room.path + '/party', key, {game: asked.game, index: asked.index, action: 'answer', option});
  const revealed = await room.state();
  assert.equal(revealed.phase, 'edge-reveal');
  assert.equal(revealed.party.order.length, 1);
  assert.equal(revealed.party.order[0].counters, revealed.party.question.counters, 'one counter, or two at Hard');
  await room.advance();
  const dropping = await room.state();
  assert.equal(dropping.phase, 'edge-drop');
  assert.ok(dropping.ends > Date.now(), 'the drop timer is running');
  assert.ok(dropping.party.dropClock, 'and the TV is told what happens when it runs out');
  assert.equal(dropping.party.order[0].isTeam, true);
  const copy = await keep(first, room);
  assert.doesNotMatch(JSON.stringify(dropping), /seed/);
  await first.stop();

  const second = await startServer(t, env);
  await second.api('/restore', room.host, {room: copy.room, faces: copy.faces}, 201);
  const restored = await room.state(room.host, second);
  assert.equal(restored.phase, 'edge-drop');
  assert.equal(restored.party.dropper.id, dropping.party.dropper.id, 'the same dropper');
  assert.ok(restored.ends > Date.now(), 'the countdown moved on by the time the room was away');
  assert.equal(restored.party.drop, dropping.party.drop);
  // Nobody drops: the re-armed timer drops for the team on the new server, exactly once.
  const dropped = await until(async () => {
    const now = await room.state(room.host, second);
    return now.party.drop > dropping.party.drop ? now : undefined;
  }, 'the drop timer was not re-armed after the handover', 15000);
  assert.equal(dropped.party.drop, dropping.party.drop + 1);
  const auto = dropped.phase === 'edge-watch' ? dropped.party.replay : dropped.party.lastDrop;
  assert.equal(auto.auto, true, 'a timed-out drop');
  assert.equal(auto.chute, 2, 'down the default chute');
});

test('mid-pot-question handover (Pot mode): the pot, the play-along guess and the pot timer survive; the key stays hidden', async t => {
  // A 7.5-second pot timer (30 seconds, shortened for the test); quick replays.
  const env = {EDGE_DROP_SCALE: '0.25', EDGE_REPLAY_SCALE: '0.2'};
  const first = await startServer(t, env);
  const room = await edgeRoom(t, first, 3, {edgeStyle: 'pot', phaseTimers: {pot: 30}});
  let ids = 0;
  let asked;
  for (let guard = 0; guard < 60 && !asked; guard++) {
    const now = await room.state();
    assert.equal(now.party.style, 'pot');
    if (now.phase === 'edge-pot') { asked = now; break; }
    if (now.phase === 'edge-drop') {
      const views = await Promise.all(room.keys.map(async key => [key, (await room.state(key)).party]));
      const [key, view] = views.find(([, party]) => party.yourDrop);
      await first.api(room.path + '/party', key, {game: now.game, index: now.index, action: 'drop', chute: 1 + (ids % 4), drop: view.drop, dropId: 'pot-handover-' + (++ids)});
    } else if (['edge-watch', 'edge-verdict'].includes(now.phase)) await room.advance();
    else assert.fail('unexpected phase ' + now.phase);
  }
  assert.ok(asked, 'a pot question opened');
  assert.ok(asked.party.pot.points > 0);
  assert.ok(asked.ends > Date.now(), 'the pot timer is running');
  const views = await Promise.all(room.keys.map(async key => [key, (await room.state(key)).party]));
  const answerer = views.find(([, party]) => party.canAnswer)[0];
  const guesser = views.find(([, party]) => party.canGuess)[0];
  await first.api(room.path + '/party', guesser, {game: asked.game, index: asked.index, action: 'answer', option: 2});
  const copy = await keep(first, room);
  const held = decode(copy);
  assert.equal(held.party.answers.get(guesser), 2, 'the kept copy carries the play-along guess');
  assert.equal(held.party.pot.points, asked.party.pot.points);
  await first.stop();

  const second = await startServer(t, env);
  await second.api('/restore', room.host, {room: copy.room, faces: copy.faces}, 201);
  const restored = await room.state(room.host, second);
  assert.equal(restored.phase, 'edge-pot');
  assert.equal(restored.party.question.prompt, asked.party.question.prompt);
  assert.equal(restored.party.pot.points, asked.party.pot.points, 'the same pot');
  assert.equal(restored.party.correct, undefined);
  assert.doesNotMatch(JSON.stringify(restored), /"correct"|seed/);
  assert.ok(restored.ends > Date.now(), 'the pot timer moved on by the time the room was away');
  assert.equal((await room.state(guesser, second)).party.selected, 2);
  assert.equal((await room.state(answerer, second)).party.canAnswer, true);
  const discs = restored.party.tray.discs.length;
  // Nobody answers: the re-armed pot timer closes the question on the new server and the pot goes back on the tray.
  const verdict = await until(async () => {
    const now = await room.state(room.host, second);
    return now.phase === 'edge-verdict' ? now : undefined;
  }, 'the pot timer was not re-armed after the handover', 20000);
  assert.equal(verdict.party.verdict.timedOut, true);
  assert.equal(typeof verdict.party.correct, 'number');
  assert.equal(verdict.party.tray.discs.length, discs + verdict.party.verdict.returned + (verdict.party.verdict.lighthouse ? 1 : 0));
  // The verdict hold moves the game on by itself.
  const moved = await until(async () => {
    const now = await room.state(room.host, second);
    return now.phase !== 'edge-verdict' ? now : undefined;
  }, 'the verdict hold did not move the game on', 10000);
  assert.ok(['edge-drop', 'finished'].includes(moved.phase), moved.phase);
});

test('the end of a game reaches the phones and the TV, and the server carries on', async t => {
  const server = await startServer(t);
  const game = await edgeRoom(t, server, 2);
  for (const key of game.keys) openLive(t, server, game.code, key);
  for (let i = 0; i < 40 && (await game.state()).phase !== 'finished'; i++) await game.advance();
  const tv = await game.state();
  assert.equal(tv.phase, 'finished');
  assert.ok(tv.ceremony.steps.length >= 3, 'the TV counts the places down like every other game');
  for (const key of game.keys) {
    const { finale } = await game.state(key);
    assert.ok(finale.place > 0 && finale.place <= tv.ceremony.steps.at(-1), 'each phone knows when its own place comes up');
  }
});
