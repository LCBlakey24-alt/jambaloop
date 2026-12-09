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
