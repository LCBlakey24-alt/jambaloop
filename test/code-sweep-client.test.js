// Code sweep, 1 December 2026 (docs/CODE_SWEEP_2026-12-01.md): shared client code.
// Each test here failed before its fix.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildWatcher } from '../public/app-build.js';
import { readRoomStream } from '../public/room-keeper.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

// With cookies and site data blocked, merely reading window.sessionStorage or window.localStorage throws.
// The build watcher is created, and the saved theme read, as app.js loads: that used to stop the whole app.
test('a browser that refuses storage access can still create the build watcher and load app.js', () => {
  const names = ['sessionStorage', 'localStorage'];
  const before = names.map(name => Object.getOwnPropertyDescriptor(globalThis, name));
  const deny = () => { throw Object.assign(new Error('The operation is insecure.'), { name: 'SecurityError' }); };
  for (const name of names) Object.defineProperty(globalThis, name, { get: deny, configurable: true });
  try {
    let reloads = 0;
    let seen;
    assert.doesNotThrow(() => { seen = buildWatcher({ reload: () => reloads++ }); });
    assert.equal(seen('one'), false);
    assert.equal(seen('two'), false, 'nothing reloads when the reload limit cannot be kept');
    assert.equal(reloads, 0);
  } finally {
    names.forEach((name, index) => before[index] ? Object.defineProperty(globalThis, name, before[index]) : delete globalThis[name]);
  }
  // app.js guards each storage call on its own line; a bare call there runs while the page loads or on a tap.
  const bare = read('public/app.js').split('\n').filter(line => /\b(?:local|session)Storage\./.test(line) && !/\btry\s*\{/.test(line));
  assert.deepEqual(bare, [], 'app.js touches browser storage only inside try/catch');
  // The quiz editor needs storage to save: a refusal becomes a message the editor shows, not the browser's own error.
  assert.doesNotMatch(read('public/quiz-editor.js').replace(/try \{ localStorage\.setItem[^\n]+/g, ''), /localStorage\.setItem/);
});

// One update that a screen cannot draw used to end the live connection: the fault was swallowed as if the
// network had failed, the room strip said "Reconnecting", and the screen kept whatever it had half drawn.
// The reader now hands such a fault to its caller and carries on with the next update.
const streamOf = lines => new Response(new ReadableStream({
  start(controller) {
    for (const line of lines) controller.enqueue(new TextEncoder().encode(line));
    controller.close();
  },
}));

test('an update the screen cannot draw is reported and the live stream carries on', async () => {
  const shown = [];
  const faults = [];
  await readRoomStream(streamOf(['{"revision":1}\n', '\n', '{"revision":2}\n{"revi', 'sion":3}\n']), () => true, frame => {
    if (frame.revision === 2) throw new TypeError('cannot draw this');
    shown.push(frame.revision);
  }, undefined, error => faults.push(error.message));
  assert.deepEqual(shown, [1, 3], 'the updates either side of the fault are still delivered');
  assert.deepEqual(faults, ['cannot draw this']);
  // Without a fault handler the reader behaves as before (the Marble Race screen relies on it).
  await assert.rejects(readRoomStream(streamOf(['{"revision":1}\n']), () => true, () => { throw new TypeError('old behaviour'); }), /old behaviour/);
  // A line that is not JSON is a broken connection, never a drawing fault: the caller reconnects.
  await assert.rejects(readRoomStream(streamOf(['{"revision":\n']), () => true, () => {}, undefined, error => faults.push(error.message)), SyntaxError);
  assert.equal(faults.length, 1);
  const app = read('public/app.js');
  assert.match(app.slice(app.indexOf('await readRoomStream('), app.indexOf('await readRoomStream(') + 400), /\}, showUpdateFault\);/, 'the main screen passes its fault handler to the reader');
  // A poll that fetched the room but could not draw it is the same kind of fault, not a failed request.
  assert.match(app, /try \{ receive\(next, current\); \} catch \(error\) \{ showUpdateFault\(error\); \}/);
});
