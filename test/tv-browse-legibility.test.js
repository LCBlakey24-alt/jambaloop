// The TV reading floor on the home screen and the room's lobby (owner-approved, 10 December 2026).
// public/tv-browse.css gives both a type scale built on tvTextFloor() (16px at 720p, 24px at 1080p) on a TV only.
// scripts/tv-browse-legibility-browser.mjs measures the real screens at 1280x720 and 1920x1080; this pins the
// rules those screens depend on, so a later stylesheet cannot quietly take them back below the floor.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { tvTextFloor } from '../public/tv-legibility.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const css = read('public/tv-browse.css');
const html = read('public/index.html');
const workflow = read('.github/workflows/launcher-browser.yml');
const body = css.replace(/\/\*[\s\S]*?\*\//g, '');

test('the TV type scale is the last stylesheet, so it wins over the older home and lobby sizes', () => {
  const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(sheets.slice(-2), ['/tv-browse.css', '/flat-views.css']);
});

test('it applies only to a screen that is the TV and wider than a phone', () => {
  const blocks = body.trim().match(/^@media \(min-width: 761px\) \{([\s\S]*)\}$/);
  assert.ok(blocks, 'one block, inside the same width test the in-game floor uses (innerWidth > 760)');
  const rules = [...blocks[1].matchAll(/([^{}]+)\{[^{}]*\}/g)].map(match => match[1].trim());
  assert.ok(rules.length > 60);
  for (const selector of rules) for (const part of selector.split(/,(?![^(]*\))/)) {
    assert.match(part.trim(), /^html\.tv-screen\b/, 'every rule starts at html.tv-screen: ' + part.trim());
  }
  // The home screen is body:not(.playing); in a room only the lobby (and the adults' declaration) is touched.
  for (const selector of rules.filter(rule => rule.includes('body.playing'))) {
    assert.match(selector, /\[data-phase="lobby"\]|\[data-gather-tv\]|\[data-picker-tv\]|\.safety-confirmation/, selector);
  }
});

test('the floor never goes under tvTextFloor() at any TV height', () => {
  const floor = body.match(/--tv-floor:\s*max\((\d+)px,\s*min\((\d+)px,\s*calc\(([\d.]+)vh \+ ([\d.]+)px\)\)\)/);
  assert.ok(floor, 'the floor is written as max(min, min(max, h% + px))');
  const [, low, high, vh, extra] = floor.slice(0).map(Number);
  for (let height = 360; height <= 2400; height += 1) {
    const css = Math.max(low, Math.min(high, height * vh / 100 + extra));
    assert.ok(css >= tvTextFloor(height), `${height}px tall: ${css} >= ${tvTextFloor(height)}`);
    assert.ok(css < tvTextFloor(height) + 1.5, `${height}px tall: no more than a pixel or so above the floor`);
  }
  assert.equal(tvTextFloor(720), 16);
  assert.equal(tvTextFloor(1080), 24);
});

test('every size in the scale is the floor or larger', () => {
  const tokens = Object.fromEntries([...body.matchAll(/--tv-(meta|body|lead|title|control|header):\s*([^;]+);/g)].map(match => [match[1], match[2].trim()]));
  assert.equal(tokens.meta, 'var(--tv-floor)');
  for (const name of ['body', 'lead', 'title', 'control', 'header']) {
    const multiple = Number(tokens[name].match(/^calc\(var\(--tv-floor\) \* ([\d.]+)\)$/)?.[1]);
    assert.ok(multiple >= 1, `--tv-${name} is a multiple of the floor: ${tokens[name]}`);
  }
  // Each font size is a step of the scale, a multiple of the floor, or inherited — never a fixed smaller size.
  for (const [, value] of body.matchAll(/font-size:\s*([^;!}]+)/g)) {
    const size = value.trim();
    if (/^var\(--tv-(meta|body|lead|title)\)$/.test(size) || size === 'inherit') continue;
    const multiple = size.match(/^calc\(var\(--tv-floor\) \* ([\d.]+)\)$/);
    if (multiple) { assert.ok(Number(multiple[1]) >= 1, size); continue; }
    assert.match(size, /^clamp\(var\(--tv-title\),/, 'a clamp starts at a step of the scale: ' + size);
  }
});

test('what steps aside on a TV is decoration or available in details; controls stay present', () => {
  const hidden = [...body.matchAll(/([^{}]+)\{[^{}]*display:\s*none[^{}]*\}/g)].map(match => match[1].trim().replace(/\s+/g, ' '));
  assert.deepEqual(hidden, [
    'html.tv-screen body:not(.playing) .home-bottom',
    'html.tv-screen body:not(.playing) .home-heading > p',
    'html.tv-screen body:not(.playing) .home-shell .carousel-count',
    'html.tv-screen body.playing .host-screen[data-phase="lobby"] .roster-panel > .eyebrow',
  ]);
  // Only the caption is clipped. The tile button retains its existing explicit name and opens full details.
  assert.match(body, /\.game-tile \.tile-info \{\s*position: absolute !important; width: 1px; height: 1px;[^}]*clip-path: inset\(50%\)/);
  // The controls named in the brief are never hidden.
  for (const kept of ['.carousel-card', '.carousel-arrow', '.carousel-info', 'home-tab', 'room-code', 'JOIN', 'players', 'night-panel h2', 'after-hours', 'picker-night', 'captain-form', 'data-action']) {
    assert.ok(!hidden.some(selector => selector.includes(kept)), kept + ' stays on screen');
  }
});

test('the lobby keeps its whole-or-absent lines and the room code on one line', () => {
  // The summary may use a second column inside the card; a third lies outside it, so a line is still whole or absent.
  assert.match(body, /\.lobby-game-copy > \* \{ width: calc\(50% - var\(--tv-floor\) \* \.75\) !important; \}/);
  // The status line under the screen's name and Game Night's strip are each one line; extra items wrap out of sight.
  assert.match(body, /\.screen-status \{ flex-wrap: wrap !important;[^}]*height: calc\(var\(--tv-floor\) \* 1\.9\); overflow: hidden;/);
  assert.match(body, /\.night-panel \.night-main > div \{[^}]*height: calc\(var\(--tv-floor\) \* 1\.7\); overflow: hidden;/);
  assert.doesNotMatch(body, /room-code[^{}]*\{[^}]*white-space:\s*normal/);
});

test('the browser check runs in the layout CI job and covers every game', () => {
  assert.match(workflow, /node scripts\/tv-browse-legibility-browser\.mjs/);
  assert.match(workflow, /- 'scripts\/tv-browse-legibility-browser\.mjs'/);
  assert.match(workflow, /- 'public\/tv-browse\.css'/);
  const script = read('scripts/tv-browse-legibility-browser.mjs');
  assert.match(script, /homeLauncherModes\(\)\.map/);
  assert.match(script, /assert\.deepEqual\(\[\.\.\.visited\]/);
  assert.match(script, /finally \{ await browser\.close\(\); \}/);
  assert.match(script, /TV browse rehearsal must target a local HTTP server/);
  assert.match(script, /const sizes = \[\[1280, 720\], \[1920, 1080\]\];/);
  assert.match(script, /Math\.round\(Math\.max\(16, Math\.min\(40, innerHeight \* 0\.022\)\)\)/, 'the same floor as tvTextFloor()');
});
