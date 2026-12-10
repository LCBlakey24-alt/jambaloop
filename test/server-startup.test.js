import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {test} from 'node:test';

test('an occupied port reports the listen error and exits without claiming readiness', {timeout: 30_000}, async t => {
  const occupied = createServer();
  await new Promise(resolve => occupied.listen(0, '0.0.0.0', resolve));
  t.after(() => new Promise(resolve => occupied.close(resolve)));
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url),
    env: {...process.env, PORT: String(occupied.address().port)},
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(() => { if (child.exitCode === null) child.kill('SIGKILL'); });
  let stdout = '', stderr = '';
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  const [code, signal] = await once(child, 'exit');
  assert.equal(signal, null, 'The failed listener exits normally');
  assert.equal(code, 1);
  assert.match(stderr, /Jambaloop could not listen: EADDRINUSE/);
  assert.doesNotMatch(stderr, /TypeError|Cannot read properties of null/);
  assert.doesNotMatch(stdout, /listening on/);
});
