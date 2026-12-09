// Party-games bug hunt, 9 December 2026 (docs/BUG_HUNT_PARTY_2026-12-09.md). Each problem below was first seen
// in a real browser; these tests pin what each fix depends on, so it cannot quietly come undone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

// Every rule with its selector, its declarations and the @media it sits in.
function cssRules(source) {
  const rules = [];
  const stack = [];
  let buffer = '';
  for (const char of source.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (char === '{') { stack.push(buffer.trim()); buffer = ''; }
    else if (char === '}') {
      const head = stack.pop();
      if (head && !head.startsWith('@')) rules.push({ selector: head.replace(/\s+/g, ' '), body: buffer.trim(), media: stack.filter(item => item.startsWith('@')).join(' ') });
      buffer = '';
    } else buffer += char;
  }
  return rules;
}
const declaration = (rule, property) => rule.body.match(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`))?.[1].replace(/\s*!important/, '').trim();
const rulesWith = (file, pattern, property) => cssRules(read(file)).filter(rule => pattern.test(rule.selector) && declaration(rule, property));
// The size a clamp(min, Nvh, max) gives on a screen of this height.
const clampAt = (value, height) => { const [, low, vh, high] = value.match(/clamp\(\s*([\d.]+)px\s*,\s*([\d.]+)vh\s*,\s*([\d.]+)px\s*\)/); return Math.min(Number(high), Math.max(Number(low), Number(vh) * height / 100)); };

test("Bank's \"On their phone\" cue is readable from across the room on a TV", () => {
  // The counting-desk art set it to 13.7px at 720p: under the 16px floor every other TV label keeps.
  const rules = rulesWith('public/live-art/bank.css', /\.bank-phone-cue/, 'font-size');
  assert.ok(rules.length, 'the art stylesheet sizes the cue');
  for (const rule of rules) {
    const size = declaration(rule, 'font-size');
    assert.ok(clampAt(size, 720) >= 16, `at least 16px at 720p (${size})`);
    assert.ok(clampAt(size, 1080) >= 24, `at least 24px at 1080p (${size})`);
  }
});

test('Marble Race phone labels keep to the 11px floor', () => {
  // Seen at 320x568 (course names, 10.6px) and 844x390 (the "Whirlpool · Live" line, 10.4px).
  const names = rulesWith('public/marble-preview/brand.css', /^\.marble-game \.course-picker button$/, 'font');
  assert.ok(names.length, 'the course picker sizes its buttons');
  for (const rule of names) assert.ok(Number(declaration(rule, 'font').match(/clamp\(([\d.]+)rem/)[1]) * 16 >= 11, declaration(rule, 'font'));
  const labels = rulesWith('public/marble-preview/room.css', /main\[data-role=phone\] \.room-heading \.label/, 'font-size');
  assert.ok(labels.length, 'the landscape phone sizes the heading label');
  for (const rule of labels) assert.ok(parseFloat(declaration(rule, 'font-size')) * 16 >= 11, declaration(rule, 'font-size'));
});

test('a refused Marble Race tap does not stay on screen after the heat moves on', () => {
  // scripts/marble-room-browser.mjs --flat plays this in a browser; this pins the code it depends on.
  const client = read('public/marble-preview/room-client.js');
  assert.match(client, /refused = error\.message/, 'the refused words are remembered');
  assert.match(client, /current\.phase !== next\.phase\)\) \{\s*if \(\$\('notice'\)\.textContent === refused\) text\(\$\('notice'\), ''\);/, 'and cleared when the phase or heat changes');
});

test("Spot the Bluff's unmasking gets the whole TV width, so long names do not push the replies off the stage", () => {
  // scripts/bluff-browser.mjs plays four long names at 1920x1080; this pins the two halves of the fix.
  const view = read('public/bluff-view.js');
  assert.match(view, /class="bluff-show-intro\$\{showTruth\?' has-unmask':''\}"/, 'the reveal marks the intro while the Bluffer banner is up');
  assert.equal((view.match(/has-unmask/g) ?? []).length, 1, 'only the reveal screen, where showTruth exists, uses the marker');
  const wide = rulesWith('public/bluff-show.css', /^\.host-screen \.bluff-show-intro\.has-unmask$/, 'max-width');
  assert.ok(wide.length, 'the marked intro is widened on the TV');
  assert.match(declaration(wide[0], 'max-width'), /1500px/);
  const text = rulesWith('public/bluff-show.css', /\.bluff-show-intro\.has-unmask > h1/, 'max-width');
  assert.ok(text.length, 'while the heading and prompt keep their reading width');
});

test('Marble Race course names are readable on the TV, and the race title shows no focus box', () => {
  // scripts/marble-room-layout.mjs measures both in a browser.
  const names = rulesWith('public/marble-preview/brand.css', /main\[data-role="tv"\] \.course-picker button$/, 'font-size');
  assert.ok(names.length, 'the TV sizes the course names');
  for (const rule of names) {
    assert.match(rule.media, /min-width:\s*1100px/, 'only on a TV-sized screen');
    const size = declaration(rule, 'font-size');
    assert.ok(clampAt(size, 720) >= 16, `at least 16px at 720p (${size})`);
    assert.ok(clampAt(size, 1080) >= 24, `at least 24px at 1080p (${size})`);
  }
  // The heading takes focus so a screen reader announces the new phase; it is not a control, so it draws no ring.
  const focus = rulesWith('public/marble-preview/brand.css', /#phase-heading:focus$/, 'outline');
  assert.ok(focus.length, 'the phase heading has a focus rule');
  assert.equal(declaration(focus[0], 'outline'), 'none');
});
