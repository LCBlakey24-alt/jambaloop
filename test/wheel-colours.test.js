// No two neighbouring slices of the wheel share, or nearly share, a colour (owner, 22 December 2026), the last and
// the first included, for every set of topics. Measured, not judged by eye.
import assert from 'node:assert/strict';
import test from 'node:test';
import { wheelCategories } from '../public/game-config.js';
import { wheelView } from '../public/wheel-turn-view.js';
import { colourDistance, contrast, letteringOn, neighbourDistance, wheelColours, wheelInks } from '../public/wheel-colours.js';

const drawn = html => [...html.match(/--wheel-colors:([^;"]+)/)[1].matchAll(/(#[0-9a-f]{6}) ([\d.]+)deg ([\d.]+)deg/gi)].map(match => match[1]);
const apart = inks => inks.map((ink, index) => colourDistance(ink, inks[(index + 1) % inks.length]));

test('colour distance tells the same, nearly the same and different colours apart', () => {
  assert.equal(colourDistance('#a92650', '#a92650'), 0);
  assert.ok(colourDistance('#a92650', '#ab2852') < 3);
  assert.ok(colourDistance('#ffffff', '#000000') > 99);
});

test('the drawn wheel never puts a colour beside itself, with and without Christmas', () => {
  for (const includeChristmas of [true, false]) for (const handset of [true, false]) {
    const inks = drawn(wheelView({ includeChristmas, phase: 'ready' }, { handset }));
    assert.equal(inks.length, wheelCategories(includeChristmas).length);
    const nearest = Math.min(...apart(inks));
    assert.ok(nearest >= neighbourDistance, `neighbours are ${nearest.toFixed(0)} apart (Christmas ${includeChristmas})`);
  }
});

test('any number of topics keeps its neighbours apart and spreads the colours round', () => {
  for (let count = 3; count <= 40; count++) {
    const inks = wheelColours(count);
    assert.equal(inks.length, count);
    assert.ok(Math.min(...apart(inks)) >= neighbourDistance, `${count} topics`);
    // The slice after next is a different colour too, so the wheel never reads as two colours taking turns.
    if (count > 3) for (const [index, ink] of inks.entries()) assert.notEqual(ink, inks[(index + 2) % count], `${count} topics`);
  }
});

test('the lettering can be read on every slice', () => {
  for (const ink of wheelInks) assert.ok(contrast(letteringOn(ink), ink) >= 4.5, ink);
});
