// Shared helpers for the stuck-rooms tests (docs/STUCK_ROOMS_2026-12-05.md). Each test starts the real
// server.js and talks to it as the TV and phones do: the same requests and the same live stream.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { get } from 'node:http';
import { setTimeout as pause } from 'node:timers/promises';
import { quickWheel } from './wheel-helpers.js';

// A key for these tests only. The live key is never read or printed.
export const secret = 'stuck-rooms-test-seal-key-2026-12-05';

export async function startServer(t, env = {}) {
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, ...quickWheel, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: secret, ROOM_HANDOVER_URL: '', RENDER_EXTERNAL_URL: '',
      RENDER_GIT_COMMIT: '', ROOMS_PER_MINUTE: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000', ...env },
    stdio: ['ignore', 'pipe', 'pipe'] });
  let errors = '';
  child.stderr.on('data', chunk => { errors += String(chunk); });
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => { throw new Error('server exited ' + status + ': ' + errors); })]);
  child.stdout.resume();
  const origin = String(line).match(/http:\/\/localhost:\d+/)[0];
  let stopping;
  const stop = () => stopping ??= (async () => {
    if (child.exitCode !== null || child.signalCode) return;
    const exited = once(child, 'exit');
    child.kill('SIGKILL');
    await exited;
  })();
  t.after(stop);
  const call = async (path, key, body) => {
    const response = await fetch(origin + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(10000) });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : undefined };
  };
  const ok = async (path, key, body, status = body === undefined ? 200 : 204) => {
    const result = await call(path, key, body);
    assert.equal(result.status, status, path + ': ' + JSON.stringify(result.body));
    return result.body;
  };
  return { origin, call, ok, stop, errors: () => errors };
}

/** A live NDJSON stream for one key; `lines` fills as updates arrive. */
export function openLive(t, server, code, key) {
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
        if (line && line[0] === '{') lines.push(JSON.parse(line));
      }
    });
    response.on('error', () => {});
    return response.statusCode;
  });
  return { lines, ready, last: () => lines.at(-1), close: () => request.destroy() };
}

export async function until(check, what, timeout = 8000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) assert.fail('Timed out waiting for ' + what);
    await pause(50);
  }
}

export const names = ['Alex', 'Sam', 'Robin', 'Kit', 'Jo', 'Mo'];

/**
 * A room with players joined, in the lobby. `first` joins before everyone else (and so is the first captain
 * and the first seat in join order); `captainIndex` then moves the captain role with the TV's lobby control.
 */
export async function lobby(server, settings, count, { captainIndex = 0 } = {}) {
  const { code, host } = await server.ok('', undefined, { category: 'mixed', format: 'choice', count: 3, seconds: 0, ...settings }, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of names.slice(0, count)) keys.push((await server.ok(path + '/join', undefined, { name }, 201)).key);
  const ids = [];
  for (const key of keys) ids.push((await server.ok(path, key)).player.id);
  const state = await server.ok(path, host);
  if (captainIndex) await server.ok(path + '/captain', host, { player: ids[captainIndex], game: state.game });
  const room = { code, path, host, keys, ids, captain: keys[captainIndex], server };
  room.view = (key = host) => server.ok(path, key);
  room.keyOf = id => keys[ids.indexOf(id)];
  return room;
}

export async function start(room) {
  const state = await room.view();
  await room.server.ok(room.path + '/advance', room.host, { game: state.game, phase: 'lobby', index: 0, lobbyVersion: state.lobbyVersion });
}

/** Words that must never appear in a view sent to a screen that is not the owner's: private piles and keys. */
export function assertNoSecrets(state, what) {
  const text = JSON.stringify(state);
  for (const word of ['"deck"', '"drawPile"', '"receipts"', '"liar"', '"driverKey"', '"correct":', '"role"']) {
    if (word === '"correct":' && state.phase !== 'question') continue;
    assert.ok(!text.includes(word), what + ' must not include ' + word);
  }
}

/** A room with the TV and each phone on its own live stream, joined in order. */
export async function liveRoom(t, server, extra = {}, count = 3) {
  const { code, host } = await server.ok('', undefined, { mode: 'classic', category: 'mixed', format: 'choice', count: 5, seconds: 0, ...extra }, 201);
  const path = '/' + code;
  const tv = openLive(t, server, code, host);
  await tv.ready;
  const phones = [];
  for (const name of names.slice(0, count)) {
    const { key } = await server.ok(path + '/join', undefined, { name }, 201);
    const live = openLive(t, server, code, key);
    await live.ready;
    phones.push({ name, key, live, id: (await server.ok(path, key)).player.id });
    await pause(5);
  }
  const room = { code, path, host, server, tv, phones };
  room.view = (key = host) => server.ok(path, key);
  room.captain = async () => (await room.view()).captainId;
  room.advance = async key => { const s = await room.view(); return server.call(path + '/advance', key, { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion }); };
  /** The captain's phone goes; the next person takes over by the presence check alone. */
  room.handOver = async (from, to) => {
    from.live.close();
    await until(() => to.live.last()?.isCaptain === true, to.name + ' to be made captain', 12_000);
    assert.deepEqual([to.live.last().captainNotice.id, to.live.last().captainNotice.reason], [to.id, 'away']);
    assert.equal(to.live.last().captainNotice.at, undefined);
    await until(() => room.tv.last()?.captainNews?.name === to.name, 'the TV to be told');
    assert.equal(to.live.last().captainNews, undefined, 'the new captain has a notice of their own');
    for (const other of room.phones) if (other !== from && other !== to) await until(() => other.live.last()?.captainNews?.name === to.name, other.name + ' to be told');
    assert.equal(await room.captain(), to.id);
  };
  room.back = async phone => { phone.live = openLive(t, server, code, phone.key); await phone.live.ready; await until(() => phone.live.last(), phone.name + ' back'); };
  return room;
}
