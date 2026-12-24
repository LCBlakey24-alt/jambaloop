// Long names on every open game's pages (24 December 2026): a word stays in one piece, and a phone's roll is at the thumb.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wordFit, wordFitStyle } from '../public/word-fit.js';
import { spotlightView } from '../public/spotlight-view.js';
import { soCloseRevealView } from '../public/so-close-view.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const plain = { escape: text => String(text), icons: () => '' };
const long = 'Featherstonehaughington';

test('a name is set smaller only when its longest word would not fit', () => {
  assert.equal(wordFit('Jo', 10), 1);
  assert.equal(wordFit('Bartholomew Featherstone', 12), 1, 'two words can take two lines');
  assert.ok(wordFit(long, 12) < .6 && wordFit(long, 12) > .5);
  assert.equal(wordFit('x'.repeat(200), 10), .45, 'never below the least size');
  assert.equal(wordFit(undefined, 10), 1);
  assert.equal(wordFitStyle('Jo', 10), '');
  assert.match(wordFitStyle(long, 12), /^ style="--word-fit:0\.\d+"$/);
});

test('Spotlight Wheel keeps a long one-word name whole on the desks, the billing and the points line', () => {
  const people = [{ id: 'a', name: long }, { id: 'b', name: 'Cholmondeleyworthington' }, { id: 'c', name: 'Jo' }];
  const state = (phase, contestant, expert, party = {}) => ({ phase, index: 0, total: 3, player: people[2], party: { type: 'spotlight', roster: people, contestant, expert,
    topic: 'History', points: 0, expertPoints: 0, correct: 0, question: { prompt: 'Q?', options: ['a', 'b', 'c', 'd'], difficulty: 2 }, ...party } });
  const tv = { ...plain, host: true, canControl: true }, phone = { ...plain, host: false, canControl: false };
  assert.match(spotlightView(state('spotlight-ready', people[0]), tv), /<h1 style="--word-fit:0\.\d+">Featherstonehaughington/);
  assert.match(spotlightView(state('spotlight-ready', people[2]), tv), /<h1>Jo<\/h1>/);
  assert.match(spotlightView(state('spotlight-expert', people[0], people[1]), tv), /<strong style="--word-fit:0\.\d+">Featherstonehaughington/);
  assert.match(spotlightView(state('spotlight-reveal', people[0], people[1]), tv), /class="spotlight-awards" style="--word-fit:0\.\d+"/);
  assert.match(spotlightView(state('spotlight-reveal', people[2], people[2]), tv), /class="spotlight-awards"><div>/);
  assert.match(spotlightView(state('spotlight-reveal', people[0], people[2]), phone), /<strong style="--word-fit:0\.\d+">Featherstonehaughington<\/strong>/);
  assert.match(read('public/live-art/stage.css'), /\.spotlight-awards > div \{[^}]*white-space:nowrap/, 'points stay beside their name');
});

test('Spotlight Wheel: a phone shows whose turn it is by their own face, not a painted presenter', () => {
  const ada = { id: 'a', name: 'Ada' };
  const state = { phase: 'spotlight-ready', index: 0, total: 3, player: ada, party: { type: 'spotlight', roster: [ada], contestant: ada } };
  const phone = spotlightView(state, { ...plain, host: false, canControl: false });
  assert.match(phone, /<span class="spotlight-star"><[^>]*player-avatar/);
  assert.doesNotMatch(spotlightView(state, { ...plain, host: true, canControl: true }), /spotlight-star/, 'the TV has the wheel of faces');
  assert.doesNotMatch(read('public/spotlight-wheel.css'), /spotlight-presenter/);
  assert.doesNotThrow(() => spotlightView({ ...state, party: { ...state.party, contestant: undefined } }, { ...plain, host: false, canControl: false }));
});

test('a phone’s roll page fills the screen, with the Roll button at the foot', () => {
  const css = read('public/one-screen.css');
  assert.match(css, /\.board-turn > \.turn-copy \{ flex:1 1 auto; display:flex; flex-direction:column;/);
  assert.match(css, /\.board-turn \.handset-roll \{ order:3; margin:auto 0 0;/);
  const button = css.match(/\.handset-roll > \.button \{[^}]*min-height:(\d+)px/);
  assert.ok(Number(button[1]) >= 54, 'a big button');
});

test('Way Off and So Close size the winner’s heading to its card', () => {
  const escape = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const heading = (names, wayOff = false) => soCloseRevealView({
    code: '123456', game: 1, index: 0, mode: wayOff ? 'wayoff' : 'soclose', ...(wayOff && { wayOut: [] }),
    question: { min: 0, max: 100, unit: '', correct: 50 },
    estimateReveal: { starts: 1000, count: names.length, version: 2, stage: 'results' },
    estimateGuesses: names.map((name, i) => ({ id: 'p' + i, name, guess: 49, distance: 1, won: true, points: 100 })),
  }, { kind: 'winner', shown: names.length }, true, escape).match(/<h3([^>]*)>([^<]*)<\/h3>/);
  const size = found => Number(found[1].match(/--head-fit:(0?\.\d+)/)?.[1] ?? 1);
  assert.equal(size(heading(['Jo'])), 1, 'a short name keeps the full size');
  assert.equal(size(heading(['Jo'], true)), 1);
  assert.ok(size(heading(['Persephone Wyndhamhays'], true)) < .8);
  assert.ok(size(heading([long], true)) <= .5, 'one long word fits the narrow card');
  assert.ok(size(heading(['Persephone Wyndhamhays', 'Bartholomew Featherstone'])) < .9);
  assert.match(heading(['Tom & <Jo>'])[2], /Tom &amp; &lt;Jo&gt;/, 'names are still escaped');
});

test('TV stage: votes are readable, every heart row stands on the floor, a team name clears its desk', () => {
  const css = read('public/live-art/stage.css');
  assert.match(css, /\.answers > \.answer > \.answer-count > span \{ font:inherit; \}/);
  assert.match(css, /\.answer > \.answer-count \{[^}]*font:600 max\(16px,/);
  assert.match(css, /\.hearts-line > li \{[^}]*justify-content:flex-end/);
  assert.match(css, /\.catch-team-head \{[^}]*margin-top:calc\(1\.3\*var\(--u\)\)/);
});
