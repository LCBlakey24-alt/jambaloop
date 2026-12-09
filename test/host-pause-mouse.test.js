// A laptop host can click Pause timer. Found on 9 December 2026: in the games whose timer sits in a strip across
// the top of the host's screen, moving the mouse brought the room's controls down over the strip and its Pause
// timer. scripts/host-pause-mouse-browser.mjs moves a real mouse; this pins what it depends on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/tv-immersive.css', import.meta.url), 'utf8');

test('the room\u2019s controls come down beneath a timer strip, not over it', () => {
  const reveal = app.slice(app.indexOf('function bindImmersiveChrome()'), app.indexOf('function bindImmersiveChrome()') + 1500);
  assert.match(reveal, /document\.querySelector\('\.game\.immersive > \.phase-timer-bar'\)/);
  assert.match(reveal, /setProperty\('--tv-chrome-top', strip \? [^)]*getBoundingClientRect\(\)\.bottom[^;]*: ''\);/, 'measured on each reveal, and cleared where there is no strip');
  assert.match(css, /body\.playing \.immersive > \.game-top \{\n\s*position:fixed; z-index:60; top:var\(--tv-chrome-top, clamp\(6px,1vh,12px\)\);/);
});

test('the browser check runs in CI', () => {
  const workflow = readFileSync(new URL('../.github/workflows/launcher-browser.yml', import.meta.url), 'utf8');
  assert.match(workflow, /suites: [^\n]*\bhost-pause-mouse\b/);
  assert.match(workflow, /- 'scripts\/host-pause-mouse-browser\.mjs'/);
});
