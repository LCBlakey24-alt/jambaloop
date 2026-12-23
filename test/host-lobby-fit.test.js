// The TV's ready screen never scrolls, so everything on it has to be whole at every size (9 December 2026; redrawn
// 23 December 2026 as one simple screen). scripts/host-lobby-fit-browser.mjs measures the real screens; this pins the
// CSS those measurements depend on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../public/ready-tv.css', import.meta.url), 'utf8');
const workflow = readFileSync(new URL('../.github/workflows/launcher-browser.yml', import.meta.url), 'utf8');

test('the ready screen is drawn to the TV\'s own size, from a Fire Stick\'s 540 lines up', () => {
  assert.match(css, /@media \(min-width:761px\) and \(min-height:520px\) \{\s*body\.playing \.game\.host-screen\.is-ready-tv \{ --u:min\(1vw,1\.7778vh\)/);
  assert.match(css, /\.room-code \{[^}]*white-space:nowrap/, 'the code stays on one line');
  const sizes = [...css.slice(css.indexOf('--u:min'), css.indexOf('More, on the TV')).matchAll(/font-size:([^;}]+)/g)].map(match => match[1]);
  assert.ok(sizes.length > 10);
  // Every size is either held at the sofa floor (16px on a 720-line TV), a large heading, or an initial inside a face.
  for (const size of sizes) assert.ok(/^max\(1[68]px,/.test(size) || size === 'calc(var(--face)*.45)' || Number(size.match(/^calc\(([\d.]+)\*var\(--u\)/)?.[1]) >= 3, `readable from the sofa: ${size}`);
});

test('a bigger room gets smaller faces, never a longer page', () => {
  const face = kind => Number(css.match(new RegExp(`\\.ready-tv${kind} \\{ --face:calc\\(([\\d.]+)`))[1]);
  assert.ok(face('') > face('\\[data-players="some"\\]') && face('\\[data-players="some"\\]') > face('\\[data-players="many"\\]'));
});

test('the browser check runs in CI', () => {
  assert.match(workflow, /suites: [^\n]*\bhost-lobby-fit\b/);
  assert.match(workflow, /- 'scripts\/host-lobby-fit-browser\.mjs'/);
});
