// Phone look, first batch, 16 December 2026 (docs/PHONE_LOOK_AUDIT_2026-12-16.md). Each problem below was
// first seen in a real browser by the screen harnesses (scripts/screen-phases-party-browser.mjs and
// scripts/phone-look-browser.mjs); these tests pin the CSS each fix depends on, so it cannot quietly come undone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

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
const px = value => Number(String(value).match(/(\d+(?:\.\d+)?)px/)?.[1] || 0);

test('final standings on a phone let the name shrink so the score stays inside the card', () => {
  for (const list of ['brain-final-leaders', 'rare-final-leaders', 'samepage-final-board', 'spotlight-final-ranking', 'top-final-scores']) {
    const track = rulesWith('public/phone-simple.css', new RegExp(`player-only.*finished.*${list}`), 'grid-template-columns');
    assert.ok(track.some(rule => /minmax\(0,\s*1fr\)/.test(declaration(rule, 'grid-template-columns'))), `${list} uses a shrinkable track`);
    const name = rulesWith('public/phone-simple.css', new RegExp(`${list}.*li > span:first-child`), 'text-overflow');
    assert.ok(name.some(rule => declaration(rule, 'text-overflow') === 'ellipsis' && declaration(rule, 'min-width') === '0'), `${list} names end in an ellipsis`);
  }
});

test('join and settings controls on a phone are at least 44px tall', () => {
  for (const pattern of [/join-photo-option summary/, /join-scan-button/, /join-room-submit/, /photo-privacy a/, /#configure-form select/]) {
    const rules = rulesWith('public/phone-simple.css', pattern, 'min-height');
    assert.ok(rules.some(rule => px(declaration(rule, 'min-height')) >= 44), `${pattern} is thumb-sized`);
  }
});

test('a touch tablet keeps the 44px targets and the 11px text floor', () => {
  const rules = cssRules(read('public/phone-simple.css')).filter(rule => /pointer:\s*coarse/.test(rule.media) && /html:not\(\.mobile-deck\)/.test(rule.selector));
  const targets = rules.find(rule => /game-controls > \.button/.test(rule.selector) && /\.button\.small/.test(rule.selector));
  assert.ok(targets && px(declaration(targets, 'min-height')) >= 44, 'Report/Safety and Home are 44px on a tablet');
  const labels = rules.find(rule => /ct-eyebrow/.test(rule.selector));
  assert.ok(labels && px(declaration(labels, 'font-size')) >= 11, 'card-table labels reach 11px on a tablet');
});

test('the captain lobby held sideways puts Start in a second column, on screen', () => {
  const rules = cssRules(read('public/phone-simple.css')).filter(rule => /orientation:\s*landscape/.test(rule.media) && /phone-lobby/.test(rule.selector));
  assert.ok(rules.some(rule => declaration(rule, 'columns') === '2'), 'the lobby splits into two columns');
  assert.ok(rules.some(rule => /ready-actions/.test(rule.selector) && declaration(rule, 'break-after') === 'column'), 'Ready ends the first column');
});

test('More or Less marks the locked pick in words as well as colour', () => {
  const badge = rulesWith('public/more-less.css', /moreless-option\.is-selected::after/, 'content');
  assert.ok(badge.some(rule => /Your pick/.test(declaration(rule, 'content'))), 'the pick carries a "Your pick" label');
  const header = rulesWith('public/more-less.css', /player-only .moreless-stage header \.moreless-kicker/, 'white-space');
  assert.ok(header.some(rule => declaration(rule, 'white-space') === 'nowrap'), 'the kicker stays on one line');
});

test('Relic Riot character names stay whole in phone landscape', () => {
  const rules = cssRules(read('public/relic-riot.css')).filter(rule => /orientation:\s*landscape/.test(rule.media) && /rr-pick/.test(rule.selector));
  assert.ok(rules.some(rule => declaration(rule, 'grid-template-areas')), 'the picker stacks portrait over name');
  assert.ok(rules.some(rule => declaration(rule, 'overflow-wrap') === 'normal'), 'names do not break letter by letter');
});

test('Bloodmoon ready is a full-width thumb button and the sketch kicker meets the 11px floor', () => {
  const ready = rulesWith('public/bloodmoon.css', /blood-ready/, 'min-height');
  assert.ok(ready.some(rule => px(declaration(rule, 'min-height')) >= 52 && declaration(rule, 'width') === '100%'));
  const kicker = rulesWith('public/sketch-sprint.css', /sketch-artist-tools\) \.sketch-kicker/, 'font-size');
  assert.ok(px(declaration(kicker.at(-1), 'font-size')) >= 11, 'the last sketch-kicker rule is at least 11px');
});

test('Bank gives the held card more room on a tall portrait phone', () => {
  const rules = cssRules(read('public/bank.css')).filter(rule => /min-height:\s*700px/.test(rule.media) && /bank-card img/.test(rule.selector));
  assert.ok(rules.some(rule => px(declaration(rule, 'width')) >= 100));
});

test('the captain picker held sideways puts the shelf beside its controls', () => {
  const rules = cssRules(read('public/game-carousel.css')).filter(rule => /orientation:\s*landscape/.test(rule.media) && /picker-phone/.test(rule.selector));
  assert.ok(rules.some(rule => /grid-template-columns/.test(rule.body) && /minmax\(0,\s*1fr\) minmax\(0,\s*1fr\)/.test(declaration(rule, 'grid-template-columns'))), 'two columns');
  assert.ok(rules.some(rule => /picker-carousel\.is-phone/.test(rule.selector) && declaration(rule, 'grid-column') === '1'), 'the shelf takes the left column');
});

test('the game name in the phone bar breaks between words, not inside one', () => {
  const rules = rulesWith('public/phone-simple.css', /mobile-deck .game\.player-only .game-top .screen-mode-title/, 'overflow-wrap');
  assert.equal(declaration(rules.at(-1), 'overflow-wrap'), 'normal');
});
