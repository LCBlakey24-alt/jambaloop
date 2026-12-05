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

test('Shade magnifier: on a 320px phone a 5x5 patch around the tap, inside the 7x7 one', async () => {
  const { shadeView, shadeLens } = await import('../public/shade-view.js');
  const { SHADE_COLUMNS, SHADE_ROWS } = await import('../public/shade-grid.js');
  const escape = text => String(text);
  const corners = [[0, 0], [1, 1], [12, 8], [SHADE_COLUMNS - 1, SHADE_ROWS - 1], [SHADE_COLUMNS - 3, 2]];
  for (const [index, centre] of corners.entries()) {
    const step = 'test-step-' + index;
    shadeLens(step, { centre });
    const html = shadeView({ phase: 'shade-clue', index: 0, total: 4, party: { step, clue: 1, left: 1, mine: [], giver: { name: 'Ada' } } }, { host: false, canControl: false, escape, icons: () => '' });
    const squares = [...html.matchAll(/data-action="shade-select" data-c="(\d+)" data-r="(\d+)" class="([^"]*)"/g)].map(([, c, r, cls]) => ({ c: +c, r: +r, outer: /is-outer/.test(cls) }));
    assert.equal(squares.length, 49);
    const inner = squares.filter(square => !square.outer);
    assert.equal(inner.length, 25, 'five by five');
    const cols = [...new Set(inner.map(square => square.c))], rows = [...new Set(inner.map(square => square.r))];
    assert.equal(cols.length, 5); assert.equal(rows.length, 5);
    assert.equal(Math.max(...cols) - Math.min(...cols), 4, 'neighbouring columns');
    assert.ok(inner.some(square => square.c === centre[0] && square.r === centre[1]), 'the tapped square stays on screen');
  }
  const narrow = cssRules(read('public/shade.css')).filter(rule => /max-width:\s*379px/.test(rule.media));
  assert.ok(narrow.some(rule => rule.selector === '.shade-zoom button.is-outer' && declaration(rule, 'display') === 'none'));
  assert.ok(narrow.some(rule => rule.selector === '.shade-zoom' && /repeat\(5/.test(declaration(rule, 'grid-template-columns'))));
});

test('on a finale the TV host bar makes room instead of covering the winner', () => {
  const rules = cssRules(read('public/tv-immersive.css')).filter(rule => /\[data-phase="finished"\]/.test(rule.selector) && declaration(rule, 'padding-top'));
  assert.ok(rules.some(rule => /tv-chrome-visible/.test(rule.selector) && /--tv-chrome-space/.test(declaration(rule, 'padding-top'))), 'shown controls push the finale down by their own height');
  assert.ok(rules.some(rule => /focus-within/.test(rule.selector)), 'also while a control in the bar has focus');
  // A slim bar on the finale: the game already says what it is, so only the controls come down.
  assert.ok(cssRules(read('public/tv-immersive.css')).some(rule => /\[data-phase="finished"\] > \.game-top > \.screen-identity/.test(rule.selector) && declaration(rule, 'display') === 'none'));
  // Spot the Bluff: no row gaps between the empty rows the standings span, so the final panel fits the TV.
  assert.ok(cssRules(read('public/bluff-show.css')).some(rule => rule.selector.includes('.results.bluff-game') && declaration(rule, 'row-gap') === '0'));
  // The slide is motion: it only runs when motion is allowed.
  const slide = cssRules(read('public/tv-immersive.css')).filter(rule => /\[data-phase="finished"\]/.test(rule.selector) && declaration(rule, 'transition'));
  assert.ok(slide.length && slide.every(rule => /prefers-reduced-motion:\s*no-preference/.test(rule.media)));
  assert.match(read('public/app.js'), /setProperty\('--tv-chrome-space', bar\.offsetHeight \+ 'px'\)/);
});
