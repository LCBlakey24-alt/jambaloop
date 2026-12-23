// A phone page never goes past what can be seen beside the browser's own bars (owner, 23 December 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { phoneRoom } from '../public/phone-size.js';
const full = height => ({ height, offsetTop: 0, scale: 1 });

test('the page uses the space left when every browser bar is showing', () => {
  assert.deepEqual(phoneRoom({ small: 664, inner: 664, visual: full(664) }), { height: 664, top: 0, below: 0, keyboard: false });
  // An iPhone browser that reports the bar-hidden height while its bar is showing.
  assert.deepEqual(phoneRoom({ small: 664, inner: 779, visual: full(779) }), { height: 664, top: 0, below: 115, keyboard: false });
  // Chrome on an iPhone: 663 reported, 657 with the bars showing.
  assert.equal(phoneRoom({ small: 657, inner: 663, visual: full(663) }).height, 657);
  // The window or the visible part may be the smallest of the three.
  assert.equal(phoneRoom({ small: 700, inner: 640, visual: full(640) }).height, 640);
  assert.equal(phoneRoom({ small: 700, inner: 700, visual: full(660) }).height, 660);
});

test('an older browser without the measurement uses the window and the visible part', () => {
  assert.equal(phoneRoom({ small: 0, inner: 640, visual: full(612) }).height, 612);
  assert.equal(phoneRoom({ small: 0, inner: 640 }).height, 640);
});

test('a keyboard takes its space, and the page follows the part that can be seen', () => {
  assert.deepEqual(phoneRoom({ small: 664, inner: 664, visual: { height: 330, offsetTop: 120, scale: 1 } }), { height: 330, top: 120, below: 214, keyboard: true });
});

test('a page left pushed down after the keyboard closes still ends above the bar', () => {
  const room = phoneRoom({ small: 664, inner: 664, visual: { height: 664, offsetTop: 24, scale: 1 } });
  assert.equal(room.top + room.height, 664);
  assert.equal(room.keyboard, false);
});

test('zooming in with two fingers does not shrink the page', () => {
  assert.equal(phoneRoom({ small: 664, inner: 400, visual: { height: 332, offsetTop: 90, scale: 2 } }).height, 664);
});

test('phone pages drawn at full height use the measured height', () => {
  const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
  const deck = read('mobile-deck.css');
  assert.match(deck, /height: var\(--phone-height,100svh\)/);
  assert.doesNotMatch(deck, /100(d|l)?vh/, 'nothing in the phone layout is as tall as the screen without its bars');
  for (const [file, rule] of [['live-art/stage.css', '.award-moment {'], ['live-art/stage.css', ':is(.finale-phone,.hearts-phone) {'], ['settings-page.css', 'html.mobile-deck #dialog.settings-page[open] {']]) {
    const css = read(file), at = css.lastIndexOf(rule);
    assert.ok(at >= 0, rule);
    assert.match(css.slice(at, css.indexOf('}', at)), /var\(--phone-height/, rule);
  }
});
