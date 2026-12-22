import assert from 'node:assert/strict';
import test from 'node:test';
import { knockoutLadder } from '../public/knockout-ladder.js';

const row = (id, extra = {}) => ({ id: 'p' + id, name: 'Player ' + id, lives: 1, ...extra });
const out = (id, extra = {}) => row(id, { lives: 0, out: true, ...extra });
const view = (survivors, gone, extra = {}) => knockoutLadder({ playerCount: extra.playerCount ?? survivors.length + gone.length,
  knockout: { survivorCount: survivors.length, survivors: survivors.slice(0, 8), out: gone.slice(0, 12), outNowCount: gone.filter(item => item.outNow).length } }, String);

// Twenty-three people were out and the TV drew ten faces with no sign of the rest (22 December 2026).
test('a big room is told how many are out, not only the ten faces that fit', () => {
  const html = view(Array.from({ length: 7 }, (_, i) => row(i)), Array.from({ length: 23 }, (_, i) => out(100 + i)));
  assert.match(html, /KNOCKED OUT · <span data-ko-fallen>23<\/span>/);
  assert.match(html, /class="ko-unseen">\+13 more</);
});
test('a small room keeps its plain heading', () => {
  const one = view([row(1), row(2)], [out(3)]);
  assert.match(one, /KNOCKED OUT<\/div>/);
  assert.doesNotMatch(one, /ko-unseen/);
  assert.doesNotMatch(view([row(1)], [out(2), out(3), out(4)]), /ko-unseen/);
});
test('people who fell this round are held back with the rest of the reveal', () => {
  const html = view([row(1)], Array.from({ length: 14 }, (_, i) => out(10 + i, { outNow: true })));
  assert.match(html, /<li class="ko-unseen" data-now>\+10 more</);
});
