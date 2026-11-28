// An idle connection stays open past Node's 5-second default, so a client or proxy reusing it never races
// the server closing it ("socket hang up" in CI; an occasional 502 behind a proxy).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';
import { test } from 'node:test';

test('the server keeps an idle connection open for reuse', async () => {
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname, env: { ...process.env, PORT: '0', PUBLIC_URL: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    const [line] = await once(child.stdout, 'data');
    const port = Number(String(line).match(/localhost:(\d+)/)[1]);
    const socket = net.connect(port, '127.0.0.1');
    await once(socket, 'connect');
    let closed = false, received = '';
    socket.on('end', () => { closed = true; });
    socket.on('close', () => { closed = true; });
    socket.on('data', chunk => { received += chunk; });
    const ask = () => socket.write('GET /api/rooms/000000 HTTP/1.1\r\nHost: localhost\r\nConnection: keep-alive\r\n\r\n');
    ask();
    while (!/\r\n\r\n[\s\S]*\}/.test(received)) await once(socket, 'data');
    assert.match(received, /^HTTP\/1\.1 404/);
    await new Promise(done => setTimeout(done, 6000));
    assert.equal(closed, false, 'still open after six idle seconds');
    received = '';
    ask();
    while (!/\r\n\r\n[\s\S]*\}/.test(received)) await once(socket, 'data');
    assert.match(received, /^HTTP\/1\.1 404/, 'the same connection answers again');
    socket.destroy();
  } finally { child.kill(); }
});
