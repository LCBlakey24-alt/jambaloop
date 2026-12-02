// Code sweep, 1 December 2026 (docs/CODE_SWEEP_2026-12-01.md): shared server code.
// Each test here failed before its fix.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {test} from 'node:test';

async function start(t, environment = {}) {
  const server = spawn(process.execPath, ['server.js'], {
    env: {...process.env, PORT: '0', PUBLIC_URL: '', TRUST_PROXY: '', ...environment}, stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => server.kill());
  const [output] = await once(server.stdout, 'data');
  const origin = String(output).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin);
  return origin;
}

// The live site answered every request with "X-Powered-By: Express" and let browsers guess a file's type.
// Player photos already carried nosniff; pages, scripts, the room API and error replies now do too.
// (The privacy and support pages are also served wherever the checkout lives: under a dot-directory they were 404.)
test('no reply names the server software, and every reply tells the browser not to guess its type', async t => {
  const origin = await start(t);
  const created = await fetch(origin + '/api/rooms', {
    method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify({mode: 'classic', category: 'mixed', count: 5, seconds: 0}),
  });
  assert.equal(created.status, 201);
  const {code, host} = await created.json();
  const replies = [
    ['/', 200], ['/app.js', 200], ['/style.css', 200], ['/sw.js', 200], ['/privacy', 200], ['/support', 200], ['/no-such-file.js', 404],
    ['/api/instance', 200], ['/api/rooms/000000', 404], ['/api/rooms/' + code, 403], ['/icons/play.svg', 200],
  ];
  for (const [path, status] of replies) {
    const response = await fetch(origin + path);
    await response.arrayBuffer();
    assert.equal(response.status, status, path);
    assert.equal(response.headers.get('x-powered-by'), null, path + ' does not advertise Express');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff', path + ' is not content-sniffed');
  }
  const room = await fetch(origin + '/api/rooms/' + code, {headers: {'x-game-key': host}});
  assert.equal(room.status, 200);
  assert.equal(room.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(room.headers.get('cache-control'), 'no-store', 'room replies are still never cached');
  await room.arrayBuffer();
  const malformed = await fetch(origin + '/api/rooms', {method: 'POST', headers: {'content-type': 'application/json'}, body: '{"mode":'});
  assert.equal(malformed.status, 400);
  assert.equal(malformed.headers.get('x-powered-by'), null);
  assert.equal(malformed.headers.get('x-content-type-options'), 'nosniff');
  await malformed.arrayBuffer();
});
