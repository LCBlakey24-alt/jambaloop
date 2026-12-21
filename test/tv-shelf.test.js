// Fire TV spatial navigation should not lay out inactive panels or remeasure
// every candidate when it scores the next target.
import test from 'node:test';
import assert from 'node:assert/strict';
import { enableRemote } from '../public/tv-remote.js';
import { positionShelf, shelfAttributes } from '../public/game-carousel.js';

test('a remote arrow takes a single geometry sample per candidate and skips hidden cards', t => {
  const measured = [];
  let highlighted;
  const button = (left, hidden = false) => ({
    closest: () => hidden,
    matches: () => true,
    getBoundingClientRect() {
      measured.push(left);
      return { left, top: 10, width: 40, height: 40 };
    },
    focus() { highlighted = left; },
  });
  const current = button(10);
  const candidates = [current, button(50, true), button(90), button(150)];
  const document = {
    activeElement: current,
    querySelectorAll: selector => selector === 'dialog[open]' ? [] : candidates,
    querySelector: () => current,
  };
  let keydown;
  const window = { document, addEventListener(type, callback) { if (type === 'keydown') keydown = callback; } };
  const style = globalThis.getComputedStyle;
  t.after(() => {
    if (style) globalThis.getComputedStyle = style;
    else delete globalThis.getComputedStyle;
  });
  globalThis.getComputedStyle = () => ({ display: 'block', visibility: 'visible' });
  enableRemote(() => true, window);
  let handled = false;
  keydown({ key: 'ArrowRight', preventDefault() { handled = true; } });
  assert.ok(handled);
  assert.equal(highlighted, 90);
  assert.deepEqual(measured, [10, 90, 150]);

  // The first directional press just shows the focus ring.
  document.activeElement = document.body = {};
  measured.length = 0;
  keydown({ key: 'ArrowDown', preventDefault() {} });
  assert.equal(highlighted, 10);
  assert.deepEqual(measured, [10]);
});

test('lobby posters arriving after a large captain jump match a newly opened shelf', () => {
  const count = 35;
  const cards = Array.from({ length: count }, () => {
    const attrs = new Map();
    return {
      attrs,
      hidden: false,
      hasAttribute: name => attrs.has(name),
      setAttribute: (name, value) => attrs.set(name, value),
      removeAttribute: name => attrs.delete(name),
      style: { setProperty: (name, value) => attrs.set(name, value) },
    };
  });
  for (const centre of [0, 17, 34, 0, 5, 3, 2, 0]) {
    positionShelf(cards, centre);
    assert.equal(cards.filter(card => !card.hidden).length, 9);
    for (const [i, card] of cards.entries()) {
      const distance = Math.min(Math.abs(i - centre), count - Math.abs(i - centre));
      const attrs = shelfAttributes(distance);
      assert.equal(card.hidden, attrs.split(' ').includes('hidden'));
      assert.equal(card.hasAttribute('aria-hidden'), distance > 3);
      assert.equal(card.hasAttribute('aria-current'), i === centre);
      assert.equal(card.hasAttribute('aria-label'), false, 'lobby posters are decorative');
      if (!card.hidden) {
        assert.equal(card.attrs.get('--distance'), distance);
        assert.equal((centre + card.attrs.get('--offset') + count) % count, i);
      }
    }
  }
});
