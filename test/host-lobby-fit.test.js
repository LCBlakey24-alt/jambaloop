// The host's lobby never scrolls, so everything in it has to be whole or absent. Found on 9 December 2026:
// summary lines sliced through the middle at every size, Board Race's Start button cut off at 720p and the room
// code wrapping on 16:10 laptops. scripts/host-lobby-fit-browser.mjs measures the real screens; this pins the
// markup and CSS those measurements depend on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../public/host-viewport.css', import.meta.url), 'utf8');
const views = readFileSync(new URL('../public/game-views.js', import.meta.url), 'utf8');
const workflow = readFileSync(new URL('../.github/workflows/launcher-browser.yml', import.meta.url), 'utf8');
const lobby = 'body.playing .host-screen[data-phase="lobby"]';

test('the room code stays on one line and follows the width of its column', () => {
  assert.match(css, /\.lobby \.join-network \{ container-type: inline-size; \}/);
  const rules = [...css.matchAll(/\.lobby \.room-code \{ ([^}]*cqw[^}]*)\}/g)].map(match => match[1]);
  assert.equal(rules.length, 2, 'one size for a small window and one for a TV');
  assert.match(rules[0], /white-space: nowrap/);
  // Six digits are up to 5.3 times the font size in the widest show font (Brain Ladder): 100 / 5.3 = 18.8.
  for (const rule of rules) assert.ok(Number(rule.match(/([\d.]+)cqw/)[1]) <= 18.8, 'the widest show font still fits its column');
});

test('a summary line that does not fit is dropped whole, most important lines first', () => {
  assert.ok(css.includes(`${lobby} .roster-panel .lobby-game-copy { align-self: stretch; display: flex; flex-flow: column wrap;`), 'lines that do not fit wrap out of the card');
  assert.match(css, /\.lobby-game-copy > \* \{ flex: none; width: 100%; order: 4; \}/);
  assert.match(css, /\.lobby-game-copy > :is\(\.facts-checked, \.twist-rules-note, \.custom-quiz-note\) \{ order: 3; \}/, 'the facts date outranks the ordinary lines');
  assert.match(css, /\.lobby-game-copy > :is\(\.lobby-after-dark, \.lobby-capacity\) \{ order: 1; \}/, 'warnings come straight after the title');
  assert.doesNotMatch(css, /lobby-game-copy small:nth-of-type\(n\+3\) \{ display: none; \}/, 'no fixed line count: the room decides');
  assert.match(css, /\.roster-panel \.lobby-game \{ flex: 0 100 auto; min-height: clamp\(/, 'the summary gives way first, but keeps its title and a line');
});

test('the room panel is compact enough for Board Race at 720p', () => {
  // Computer players phase 2: the ready meter counts the people present (`peopleHere`), not the bots.
  assert.match(views, /<div class="roster-status">\$\{captain\}\$\{peopleHere \? `<div class="ready-meter">/, 'captain, ready count and who is connected share a line');
  assert.match(views, /<small class="auto-reveal-note[^"]*">Auto-reveal is on<\/small>/, 'auto-reveal is a summary line, not a row of its own');
  assert.doesNotMatch(views, /<p class="lobby-rule">Auto-reveal is on<\/p>/);
  assert.match(css, /\.roster-panel \.lobby-switcher \{ grid-template-columns: auto minmax\(0, 1fr\) minmax\(0, 1fr\);/, 'the three ways to switch game share a row');
  assert.match(css, /\.roster-panel \.captain-form label \{ display: flex;/, 'Change captain sits beside its list');
});

test('the browser check runs in CI', () => {
  assert.match(workflow, /suites: [^\n]*\bhost-lobby-fit\b/);
  assert.match(workflow, /- 'scripts\/host-lobby-fit-browser\.mjs'/);
});
