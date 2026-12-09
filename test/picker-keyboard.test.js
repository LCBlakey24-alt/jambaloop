// The room's game carousel turns with a laptop's arrow keys, like the shelf on the home screen. Found on
// 9 December 2026: on a laptop host the keys did nothing in the room, though the home screen's identical shelf
// says "\u2190 \u2192 to browse". scripts/lobby-picker-browser.mjs presses the real keys; this pins the guards.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const start = app.indexOf('// The room\u2019s game carousel turns with a laptop\u2019s arrow keys');
const handler = app.slice(start, start + 1100);

test('the arrow keys turn the room carousel for whoever may drive it', () => {
  assert.ok(start > 0, 'the handler is there');
  assert.match(handler, /stepPicker\(event\.key === 'ArrowLeft' \? -1 : 1\);/);
  assert.match(handler, /app\.querySelector\('\[data-action="picker-step"\]'\)/, 'only where this screen shows the arrows: the host, or the captain');
});

test('a TV remote, a dialog, a text field and the welcome show keep their own arrow keys', () => {
  assert.match(handler, /isTvScreen\(\)/, 'a remote\u2019s arrows move the highlight (tv-remote.js)');
  assert.match(handler, /document\.querySelector\('dialog\[open\]'\)/);
  assert.match(handler, /input, textarea, select, \[contenteditable="true"\]/);
  assert.match(handler, /welcome \|\| guide/);
  assert.match(handler, /event\.altKey \|\| event\.ctrlKey \|\| event\.metaKey/, 'Alt+Left is still the browser\u2019s Back');
});
