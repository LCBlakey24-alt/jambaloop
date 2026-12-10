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

test('the host finale steps down until the results panel holds everything, and leaves ordinary results alone', async () => {
  const { fitResultsPanel, resultsFitSteps } = await import('../public/question-fit.js');
  // A stand-in panel: each step takes 30px off what it holds.
  const panel = (holds, room = 500) => ({ dataset: {}, getClientRects: () => [1], querySelector: selector => selector === ':scope > h1' ? {} : null,
    get scrollHeight() { return holds - 30 * Number(this.dataset.fit ?? 0); }, clientHeight: room });
  assert.equal(fitResultsPanel(panel(480)), 0, 'results that fit are not touched');
  const tall = panel(569);
  assert.equal(fitResultsPanel(tall), 3);
  assert.equal(tall.dataset.fit, '3');
  assert.equal(fitResultsPanel(panel(5000)), resultsFitSteps, 'it stops at the last step');
  const fitted = panel(569); fitted.dataset.fit = '6';
  assert.equal(fitResultsPanel(fitted), 3, 'a fresh measure starts from the full size');
  assert.equal(fitResultsPanel({ ...panel(900), querySelector: () => null }), 0, 'a finale without a headline of its own is left to its game');
  const css = source('public/host-viewport.css');
  for (let step = 1; step <= resultsFitSteps; step++) assert.match(css, new RegExp(`\\.results(\\[data-fit="${step}"\\]|:is\\([^)]*\\[data-fit="${step}"\\])`), 'step ' + step + ' has a size');
  assert.match(css, /\.review-details > summary \{ min-height: max\(44px/, 'the review control is a full-size target');
});

test('a long Punchline Party prompt steps down until the writing panel holds everything', async () => {
  const { fitHostWriting, writingFitSteps } = await import('../public/question-fit.js');
  const panel = { dataset: {}, getClientRects: () => [1], querySelector: selector => selector === ':scope > .bluff-prompt' ? {} : null,
    get scrollHeight() { return 810 - 12 * Number(this.dataset.fit ?? 0); }, clientHeight: 803 };
  const root = { querySelector: selector => selector.includes('[data-phase="party-write"]') ? panel : null };
  assert.equal(fitHostWriting(root), 1, 'the 7px of 1440x900 is gone after one step');
  assert.equal(fitHostWriting({ querySelector: () => null }), 0);
  const css = source('public/tv-immersive.css');
  for (let step = 1; step <= writingFitSteps; step++) assert.match(css, new RegExp(`\\.party-panel\\[data-fit="${step}"\\] > \\.bluff-prompt \\{ zoom:`));
  const app = source('public/app.js');
  assert.match(app, /s\.phase === 'party-write'\) fitHostWriting\(app\);/);
  assert.match(app, /fitHostResults\(app\);\n  fitHostWriting\(app\);\n\}\); \};/, 'and again when the window or the font changes');
});

test('Board Race names its individual list: the headline ranks teams, the list ranks quiz points', () => {
  const app = source('public/app.js');
  assert.match(app, /<h2 class="ranking-label">\$\{board \? 'Individual quiz points' : 'Individual scores'\}<\/h2>/);
  assert.match(source('public/host-viewport.css'), /\.results > h2\.ranking-label \{\s*position: static;/);
});

test('phone floors: the order arrows are 44px and Board Race\'s checkpoint line is 11px', () => {
  const deck = source('public/mobile-deck.css');
  assert.match(deck, /\.mobile-deck \.order-actions button \{ width: 44px; height: 44px; \}/);
  assert.match(deck, /\.mobile-deck \.order-list li \{ padding: 0 5px;[^}]*min-height: 44px; \}/, 'the row is no taller than before');
  // .6875rem is 11px.
  assert.match(source('public/score-break.css'), /\.mobile-deck \.score-break-player small \{ font-size: \.6875rem; \}/);
});

test('a late joiner at the results is told they are being shown', () => {
  assert.match(source('public/app.js'), /s\.waitingAtResults \? 'That game has just finished and its results are being shown\.'/);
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
