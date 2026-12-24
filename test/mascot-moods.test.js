// Mascots that move and react (owner, 24 December 2026).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { soCloseRevealView } from '../public/so-close-view.js';
import { MOODS, stir } from '../public/mascot-life.js';
import { ownVerdict } from '../public/brain-ladder-view.js';
import { frameView, finalePhone } from '../public/ceremony.js';
import { heartsPhone, heartsShow } from '../public/knockout-ladder.js';
import { avatarView, partyView } from '../public/party-views.js';
import { face, ownMood } from '../public/player-face.js';
import { mascotPictures } from '../scripts/draw-mascots.mjs';
import { gameViews } from '../public/view-loader.js';

await gameViews.loadAll();

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const escape = String, icons = () => '';
const fox = { id: 'a', name: 'Ada', avatar: '/mascots/fox.svg' }, owl = { id: 'b', name: 'Bo', avatar: '/mascots/owl.svg' };
const moodOf = html => [...html.matchAll(/data-mood="(\w+)"/g)].map(match => match[1]);

test('every mascot is as its drawing script draws it, and holds every mood', () => {
  const pictures = mascotPictures();
  assert.equal(pictures.length, 60);
  for (const [id, svg] of pictures) {
    assert.equal(read(`public/mascots/${id}.svg`), svg, id + ' matches scripts/draw-mascots.mjs');
    for (const mood of [...MOODS, 'blink', 'left', 'right']) assert.match(svg, new RegExp(`<g id="${mood}"/>`), `${id} can be asked for ${mood}`);
    // The usual eyes, and the happy, sad and shut ones that take their place.
    for (const part of ['e', 'h', 's', 'b']) assert.match(svg, new RegExp(`<g class="${part}">`), `${id} has its ${part} face`);
  }
});

test('a face wears a mood only when a view gives it one', () => {
  assert.doesNotMatch(avatarView(fox, escape) + face(fox), /data-mood/);
  assert.match(avatarView(fox, escape, 'happy'), /data-room-avatar="\/mascots\/fox\.svg" data-mood="happy"/);
  assert.match(face(fox, 'sad'), /data-mood="sad"/);
  assert.equal(ownMood(undefined, 'happy'), '', 'the TV has no player of its own');
});

test('Knockout: whoever loses a heart looks sad, and everyone smiles when every heart is safe', () => {
  const row = (player, lost) => ({ ...player, lives: lost ? 2 : 3, lost });
  assert.deepEqual(moodOf(heartsShow({ hearts: { players: [row(fox, true), row(owl, false)], lostCount: 1 } }, { escape })), ['sad']);
  assert.deepEqual(moodOf(heartsShow({ hearts: { players: [row(fox, false), row(owl, false)], lostCount: 0 } }, { escape })), ['happy', 'happy']);
  const phone = extra => moodOf(heartsPhone({ phase: 'hearts', player: { ...fox, lives: 2 }, ...extra }, {}));
  assert.deepEqual(phone({ lostLife: true }), ['sad']);
  assert.deepEqual(phone({}), ['happy']);
  assert.deepEqual(phone({ player: { ...fox, lives: 0 } }), [], 'someone already out just watches');
});

test('results: your own face matches your own result, and nobody is made to look sad on the podium', () => {
  const outcome = extra => moodOf(ownVerdict({ outcomes: [{ id: 'a', answered: true, lives: 1, gained: 100, ...extra }] }, fox));
  assert.deepEqual(outcome({ correct: true }), ['happy']);
  assert.deepEqual(outcome({ correct: false }), ['sad']);
  assert.deepEqual(outcome({ freeMiss: true }), [], 'a phone that was away has nothing to be sad about');
  assert.deepEqual(moodOf(finalePhone({ player: fox, rank: 1 }, 'wait', { escape, icons, finish: '' })), [], 'nothing before the TV has said it');
  assert.deepEqual(moodOf(finalePhone({ player: fox, rank: 1 }, 'place', { escape, icons, finish: '' })), ['happy']);
  assert.deepEqual(moodOf(finalePhone({ player: fox, rank: 9 }, 'place', { escape, icons, finish: '' })), []);
  const stand = frameView({ label: 'x', stand: [{ player: { ...owl, score: 1 }, rank: 2 }, { player: { ...fox, score: 2 }, rank: 1 }], places: 2, rows: [1] }, escape, icons);
  assert.deepEqual(moodOf(stand), ['happy', 'happy']);
});

test('So Close: nobody has a mood until the answer has been shown', () => {
  const state = { mode: 'soclose', phase: 'reveal', player: fox, selection: 7, answerCorrect: true, earned: 100, question: { unit: '', correct: 7 }, estimateReveal: { count: 1 } };
  for (const kind of ['opening', 'guesses', 'suspense']) assert.deepEqual(moodOf(soCloseRevealView(state, { kind }, false, escape)), [], kind);
  assert.deepEqual(moodOf(soCloseRevealView(state, { kind: 'winner' }, false, escape)), ['happy']);
});

test('however full the room, only a few faces move at once', () => {
  globalThis.matchMedia ??= () => ({ matches: false });
  const images = count => Array.from({ length: count }, () => ({ dataset: { mood: 'happy' }, src: '/mascots/fox.svg#happy' }));
  for (const [count, most] of [[0, 0], [1, 1], [6, 2], [300, 3]]) assert.equal(stir({ querySelectorAll: () => images(count) }), most, `${count} waiting`);
});

test('Hot Potato: whoever is caught looks sad on the TV, and each phone shows its own player', () => {
  const seats = [{ ...fox, catches: 1 }, { ...owl, catches: 0 }];
  const state = { mode: 'potato', phase: 'potato-break', index: 0, total: 3, potatoSeconds: 300, players: seats, party: { match: true, passes: 2, holder: fox, seats } };
  const draw = (player, more = {}) => partyView({ ...state, ...more, player }, { host: !player, escape, icons: () => '' });
  const tv = draw();
  assert.match(tv, /potato-caught"[^>]*><span[^>]*data-room-avatar="[^"]*fox[^"]*" data-mood="sad"/);
  assert.equal(moodOf(tv).length, 1, 'only the one who was caught has a mood on the TV');
  assert.deepEqual(moodOf(draw(fox)), ['sad']);
  assert.match(draw(fox), /You got caught!/);
  assert.deepEqual(moodOf(draw(owl)), ['happy']);
  assert.match(draw(owl), new RegExp(fox.name + ' got caught!'));
  assert.deepEqual(moodOf(draw(undefined, { phase: 'finished' })), ['happy'], 'the winner smiles at the end');
});
