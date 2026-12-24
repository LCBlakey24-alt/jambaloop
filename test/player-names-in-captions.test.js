import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The line under the game's name can hold a player's name ("Maya to bowl"). On 24 December 2026 Pinfall Party was found
// to write it into the page as it was typed, so a name could be page code. scripts/hostile-text-browser.mjs plays every
// game with such names; this is the quick guard for the one line that draws the caption.
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('the caption under the game name is escaped where it is drawn, and only there', () => {
  const drawn = [...app.matchAll(/class="phase-caption">([^<]*)</g)].map(match => match[1]);
  assert.ok(drawn.length >= 2);
  assert.ok(drawn.includes('${escape(caption)}'), 'the caption is escaped as it is drawn');
  assert.ok(!drawn.includes('${caption}'));
  const words = app.slice(app.indexOf('function phaseCaption('), app.indexOf('// Decorative celebration'));
  assert.doesNotMatch(words, /escape\(/, 'escaping it twice would show &amp; in a name');
});
