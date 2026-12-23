// Shared by the "fair to absent players" tests (5 December 2026): a real server.js, the TV's requests and the
// phones' live streams, exactly as test/reliability-quiz.test.js drives them. A phone that is "away" simply sends
// nothing: no request and no stream with its key, so the server never sees it during the question.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { get } from 'node:http';
import { setTimeout as pause } from 'node:timers/promises';
import { quickWheel } from './wheel-helpers.js';

export async function startServer(env = {}) {
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, ...quickWheel, PORT: '0', PUBLIC_URL: '', ROOMS_PER_MINUTE: '5000', MAX_ROOMS: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000', ...env },
    stdio: ['ignore', 'pipe', 'pipe'] });
  const warnings = [];
  child.stderr.on('data', chunk => { warnings.push(String(chunk)); });
  const [output] = await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(([code]) => assert.fail('server exited before listening: ' + code + ' ' + warnings.join('')))]);
  child.stdout.resume();
  const origin = String(output).match(/http:\/\/localhost:\d+/)[0];
  const call = async (path, { body, key } = {}) => {
    const response = await fetch(origin + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
      headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : undefined };
  };
  const live = (code, key) => {
    const lines = [];
    let buffer = '';
    const request = get(origin + '/api/rooms/' + code + '/live', { headers: { 'x-game-key': key } });
    request.on('error', () => {});
    const ready = once(request, 'response').then(([response]) => {
      response.setEncoding('utf8');
      response.on('error', () => {});
      response.on('data', chunk => {
        buffer += chunk;
        for (let end; (end = buffer.indexOf('\n')) !== -1; buffer = buffer.slice(end + 1)) {
          const line = buffer.slice(0, end).trim();
          if (line) lines.push(JSON.parse(line));
        }
      });
      return response.statusCode;
    });
    return { lines, ready, last: () => lines.at(-1), close: () => request.destroy() };
  };
  const stop = async (signal = 'SIGTERM') => { if (child.exitCode === null && child.signalCode === null) { child.kill(signal); await once(child, 'exit'); } };
  return { origin, call, live, warnings, stop, crash: () => stop('SIGKILL') };
}

/** A room on `server` (or the same room after a restore, given its code, host and keys). */
export function roomOn(server, { code, host, keys }) {
  const path = '/' + code;
  const state = async (key = host) => (await server.call(path, { key })).body;
  const post = (sub, key, body) => server.call(path + sub, { key, body });
  return { code, host, keys, state, post,
    press: async (key = host, at) => { at ??= await state(); return post('/advance', key, { game: at.game, phase: at.phase, index: at.index, lobbyVersion: at.lobbyVersion }); },
    answer: (key, option, at) => post('/answer', key, { game: at.game, index: at.index, questionVersion: at.questionVersion, option }),
    party: (key, data, at) => post('/party', key, { game: at.game, index: at.index, ...data }),
    live: key => server.live(code, key) };
}

/** Make a room and seat these players. The game is not started. */
export async function makeRoom(server, settings, names) {
  const made = await server.call('', { body: { seenQuestions: [], ...settings } });
  assert.equal(made.status, 201, JSON.stringify(made.body));
  const { code, host } = made.body;
  const keys = [];
  for (const name of names) {
    const joined = await server.call('/' + code + '/join', { body: { name, seenQuestions: [] } });
    assert.equal(joined.status, 201, JSON.stringify(joined.body));
    keys.push(joined.body.key);
  }
  return roomOn(server, { code, host, keys });
}

export async function until(check, what, timeout = 9000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) assert.fail('Timed out waiting for ' + what);
    await pause(100);
  }
}

/** A stand-in for a phone's open live stream, for engine tests that build a room by hand. */
export const openStream = () => ({ destroyed: false, writableEnded: false });
