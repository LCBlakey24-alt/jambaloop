import assert from 'node:assert/strict';
import test from 'node:test';
import { stillGuesses } from '../public/so-close-view.js';

const row = (name, guess) => ({ name, guess });
const labels = html => [...html.matchAll(/<li>(.*?)<\/li>/g)].map(match => match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' '));

// With motion turned off, thirty guesses were one run-on sentence that ran off the TV (22 December 2026).
test('people who chose the same number share one label, smallest number first', () => {
  const html = stillGuesses([row('Cy', 1200), row('Ada', 50), row('Bo', 50), row('Di', 50), row('Eli', 50)], 'miles', String);
  assert.deepEqual(labels(html), ['50 Ada, Bo, Di +1', '1,200 Cy']);
});
test('a crowded board names one person per number and says how many numbers it left out', () => {
  const thirty = labels(stillGuesses(Array.from({ length: 30 }, (_, i) => row('P' + i, i)), '', String));
  assert.equal(thirty.length, 30);
  const crowd = labels(stillGuesses([row('Zed', 0), ...Array.from({ length: 300 }, (_, i) => row('P' + i, i))], '', String));
  assert.equal(crowd.length, 30);
  assert.equal(crowd[0], '0 Zed +1');
  assert.equal(crowd.at(-1), '+271 more guesses');
});
test('years keep their plain form and names are escaped', () => {
  const html = stillGuesses([row('<b>Jo</b>', 1969)], 'year', text => text.replaceAll('<', '&lt;'));
  assert.match(html, /<b>1969<\/b> <span>&lt;b>Jo&lt;\/b><\/span>/);
});
