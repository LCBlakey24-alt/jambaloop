import assert from 'node:assert/strict';
import test from 'node:test';
import { heartsBeats, heartsPhone, heartsShow, heartsVerdict } from '../public/knockout-ladder.js';
import { HEARTS_SHOWN, heartsBoard, heartsDuration } from '../knockout-hearts.js';

const row = (id, extra = {}) => ({ id: 'p' + id, name: 'Player ' + id, lives: 2, ...extra });
const board = (players, extra = {}) => ({ hearts: { players, more: 0, lostCount: players.filter(item => item.lost).length,
  outNowCount: players.filter(item => item.outNow).length, ...extra } });
const tv = state => heartsShow(state, { escape: String });

test('everyone still in stands under their hearts, and a lost one is drawn whole until it breaks', () => {
  const html = tv(board([row(1, { lives: 3 }), row(2, { lost: true }), row(3, { lives: 0, lost: true, outNow: true })]));
  assert.equal((html.match(/<li /g) ?? []).length, 3);
  assert.equal((html.match(/data-heart="breaking"/g) ?? []).length, 2, 'one heart each for the two who missed');
  assert.match(html, /data-player="p3" data-lost data-out-now/);
  assert.match(html, /aria-label="0 lives left"/);
  // The held breath is for the eyes; a screen reader is given the result.
  assert.match(html, /class="hearts-hold" aria-hidden="true"/);
  assert.match(html, /class="hearts-told">Player 3 is knocked out!</);
});

test('the heading says what happened, by name when it is one person', () => {
  assert.equal(heartsVerdict(board([row(1)])), 'Every heart is safe!');
  assert.equal(heartsVerdict(board([row(1, { lost: true })])), 'Player 1 loses a heart');
  assert.equal(heartsVerdict(board([row(1, { lost: true }), row(2, { lost: true })])), '2 hearts broken');
  assert.equal(heartsVerdict(board([row(1, { lost: true, outNow: true }), row(2, { lost: true, outNow: true })])), '2 players are knocked out!');
  assert.equal(heartsVerdict({ ...board([row(1)]), knockoutNote: 'spared' }), 'That was everyone, so nobody goes out!');
  assert.equal(heartsVerdict({ ...board([row(1)]), knockoutNote: 'noguess' }), 'Nobody guessed. Play it again!');
});

test('a big room: those who lost a heart are always among the faces, and the rest are counted', () => {
  const players = new Map(Array.from({ length: 60 }, (_, i) => ['k' + i, row(i, i >= 50 ? { lifeLostAt: 4 } : {})]));
  const shown = heartsBoard({ index: 4, players });
  assert.equal(shown.players.length, HEARTS_SHOWN);
  assert.deepEqual([shown.lostCount, shown.more], [10, 60 - HEARTS_SHOWN]);
  assert.equal(shown.players.filter(item => item.lost).length, 10);
  assert.match(tv({ hearts: shown }), /and 36 more still safe/);
  assert.match(tv({ hearts: shown }), /data-rows="3"/);
});

test('the scene is held, told slowly enough to follow, and never drags', () => {
  const one = heartsBeats(1), many = heartsBeats(24, 3);
  assert.ok(one.hold >= 2500, 'a held breath first');
  assert.ok(one.total - one.told >= 3500, 'and time to read the result');
  assert.ok(many.ko > many.hold + 23 * many.each, 'nobody is knocked out before every heart has broken');
  assert.ok(many.total - many.told >= 4500);
  assert.ok(heartsBeats(2).each >= 400, 'two breaks are two separate moments');
  assert.ok(many.total < 13_000, 'a full room still moves along');
  assert.equal(heartsDuration({ lost: 200, out: 3 }), many.total, 'the server waits for exactly what the TV shows');
});

test('a phone shows its own hearts and nobody else’s', () => {
  const phone = extra => heartsPhone({ phase: 'hearts', player: { lives: 2 }, ...extra }, {});
  assert.match(phone({ lostLife: true }), /You lost a heart[\s\S]*2 hearts left/);
  assert.equal((phone({ lostLife: true }).match(/data-heart="breaking"/g) ?? []).length, 1);
  assert.match(phone({}), /You’re safe!/);
  assert.match(phone({ freeMiss: true }), /No heart lost[\s\S]*Your phone was away/);
  assert.match(phone({ lostLife: true, knockedOut: true, player: { lives: 0 } }), /You’re knocked out!/);
  assert.match(phone({ player: { lives: 0 } }), /Watch the TV/);
});
