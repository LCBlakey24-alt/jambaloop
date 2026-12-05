// Screen review, 5 December 2026 (docs/SCREEN_REVIEW_2026-12-05.md). Each problem below was first seen in a real
// browser by the screen harness (scripts/screen-phases-party-browser.mjs); these tests pin the CSS each fix
// depends on, so it cannot quietly come undone.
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

test('Game Night controls on a phone are at least 44px tall', () => {
  const rules = rulesWith('public/game-night.css', /playlist-presets/, 'min-height').filter(rule => /max-width:\s*760px|pointer:\s*coarse/.test(rule.media));
  assert.ok(rules.length, 'a phone rule sizes the playlist presets');
  for (const rule of rules) assert.equal(declaration(rule, 'min-height'), '44px');
  assert.match(rules.map(rule => rule.selector).join(','), /select/, 'the drop-downs are included');
  assert.match(rules.map(rule => rule.selector).join(','), /night-panel/, 'the end-of-game Game Night buttons are included');
  const close = rulesWith('public/game-night.css', /data-action="close"/, 'min-height');
  assert.ok(close.some(rule => declaration(rule, 'min-height') === '44px' && declaration(rule, 'min-width') === '44px'), 'the dialog close button is a full tap target');
});
