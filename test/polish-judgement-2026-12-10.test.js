// Polish items the owner approved on 10 December 2026 (the "judgement calls" of the 9 December bug hunts).
// The browser suites measure the real screens; these pin the pieces a unit test can hold.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('without WebGL, three.js is never loaded: the probe answers once and frees its context', async () => {
  const calls = [];
  let lost = 0;
  const original = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: kind => { calls.push(kind); return kind === 'webgl2' ? null : {}; } }) };
  try {
    const { webglAvailable } = await import('../public/webgl-support.js?none');
    assert.equal(webglAvailable(), false);
    assert.equal(webglAvailable(), false);
    assert.deepEqual(calls, ['webgl2'], 'asked once, for WebGL 2 (what three.js needs)');
    globalThis.document = { createElement: () => ({ getContext: () => ({ isContextLost: () => false, getExtension: () => ({ loseContext: () => lost++ }) }) }) };
    const fresh = await import('../public/webgl-support.js?some');
    assert.equal(fresh.webglAvailable(), true);
    assert.equal(lost, 1, 'the probe context is released');
    globalThis.document = { createElement: () => ({ getContext: () => { throw new Error('blocked'); } }) };
    assert.equal((await import('../public/webgl-support.js?throws')).webglAvailable(), false);
  } finally {
    globalThis.document = original;
  }
});

test('every three.js scene asks about WebGL before loading three.js, and keeps its flat fallback', () => {
  const app = source('public/app.js');
  const board = app.indexOf("import('./board.js')");
  const boardGuard = app.lastIndexOf('if (!webglAvailable()) { current.dataset.flat = \'true\'; return; }', board);
  assert.ok(boardGuard > 0 && board - boardGuard < 300, 'the board falls back to the HTML board before importing board.js');
  const race = app.indexOf("import('./race-3d.js')");
  assert.ok(app.lastIndexOf('!webglAvailable()) race3dFailed=raceKey;', race) > 0, 'Quiz Race keeps the SVG track before importing the 3D views');
  const practice = source('public/marble-preview/preview.js');
  assert.ok(practice.indexOf('!webglAvailable()') > 0 && practice.indexOf('!webglAvailable()') < practice.indexOf("import('./course.js')"));
  const room = source('public/marble-preview/room-client.js');
  assert.ok(room.indexOf('!webglAvailable()') > 0 && room.indexOf('!webglAvailable()') < room.indexOf("import('./course.js')"));
});
