// Spin the Wheel's screens (public/wheel-turn-view.js): the right words for each person, no topic before the wheel
// stops, and names made safe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wheelTurnView } from '../public/wheel-turn-view.js';

const escape = text => String(text).replace(/[&<>"']/g, mark => `&#${mark.charCodeAt()};`);
const icons = name => `<i>${name}</i>`;
const seat = (id, name, flicked = false) => ({ id, name, avatar: undefined, flicked });
const room = extra => ({ mode: 'wheel', phase: 'ready', index: 1, total: 5, includeChristmas: false, player: { id: 'a' }, ...extra });
const view = (s, { host = false, now = 0 } = {}) => wheelTurnView(s, { host, escape, icons, now });
const words = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the spinner’s phone has the labelled wheel and a Spin button; other phones only see whose turn it is', () => {
  const mine = view(room({ wheelTurn: { spinners: [seat('a', 'Ada')], size: 1, flicked: 0, mine: 'now' } }));
  assert.match(words(mine), /Your turn to spin! Flick the wheel with your thumb\. .*Spin/);
  assert.match(mine, /data-action="roll"/);
  assert.match(mine, /wheel-label/);
  const other = view(room({ player: { id: 'b' }, wheelTurn: { spinners: [seat('a', 'Ada')], size: 1, flicked: 0 } }));
  assert.match(words(other), /Ada is up Everyone gets a turn at the wheel/);
  assert.doesNotMatch(other, /data-action|wheel-label/);
});

test('the TV names the spinner, and offers to spin for them only when the server says so', () => {
  const turn = { spinners: [seat('a', '<b>Ada</b>')], size: 1, flicked: 0 };
  const tv = view(room({ wheelTurn: turn }), { host: true });
  assert.ok(!tv.includes('<b>Ada'), 'a name is never markup');
  assert.doesNotMatch(tv, /data-action/);
  const cover = view(room({ wheelTurn: { ...turn, spinners: [seat('a', 'Ada')], cover: true, away: true } }), { host: true });
  assert.match(words(cover), /Ada is away\. .*Spin for Ada/);
});

test('a crew sees who has flicked and who is still to flick', () => {
  const spinners = [seat('a', 'Ada', true), seat('b', 'Bo'), seat('c', 'Cy')];
  const wheelTurn = { spinners, size: 3, flicked: 1 };
  assert.match(words(view(room({ wheelTurn }), { host: true })), /Spin it together! .*1 of 3 ready/);
  assert.match(words(view(room({ wheelTurn: { ...wheelTurn, mine: 'done' } }))), /Nice flick! .*Waiting for Bo and Cy/);
  assert.match(words(view(room({ player: { id: 'b' }, wheelTurn: { ...wheelTurn, mine: 'now' } }))), /Flick together with Ada and Cy/);
});

test('the topic is uncovered only once the wheel has stopped, and screen readers are told then', () => {
  const s = room({ phase: 'rolling', wheelTurn: { spinners: [seat('a', 'Ada', true)], size: 1, flicked: 1 },
    motion: { category: 'music', force: 0.9, starts: 0, lands: 5000, ends: 8500 } });
  const turning = view(s, { host: true, now: 4000 });
  assert.match(words(turning), /Round it goes… .*Ada gave it a mighty spin!/);
  assert.doesNotMatch(turning, /data-landed/);
  assert.match(turning, /data-wheel-say><\/p>/);
  const landed = view(s, { host: true, now: 5000 });
  assert.match(landed, /data-landed/);
  assert.match(landed, /data-wheel-say>Music/);
});
