// Shade and a sleeping clue-giver (owner, 5 December 2026): the holdWhileShortHanded pattern from Spot the Bluff,
// Sketch Sprint and Hot Potato. If the next clue-giver due is away (or fewer than two seated players are here),
// the first Next holds and says why; a phone that comes back lets the next round start; a deliberate second
// press, three or more seconds after the first, ends the match. See docs/FAIR_TO_ABSENT_PLAYERS_2026-12-05.md.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reconnectWindow, SHORT_HANDED_CONFIRM_MS } from '../room-presence.js';
import { advanceShade, publicShade, startShade } from '../shade-game.js';

const GONE = () => Date.now() - reconnectWindow - 1000;
function table(size) {
  const room = { mode: 'shade', game: 1, phase: 'lobby', players: new Map(), lastSeen: new Map(), liveConnections: new Map(), waiting: new Map(), host: 'host', pausedAt: 0, ends: 0, index: 0 };
  for (let i = 0; i < size; i++) { room.players.set('k' + i, { id: 'p' + i, name: 'Player ' + i, score: 0, wins: 0 }); room.lastSeen.set('k' + i, Date.now()); }
  return room;
}
const noPublish = () => {};
// From a clue step through to the reveal.
const toReveal = room => { while (room.phase !== 'shade-reveal') advanceShade(room, noPublish); };

test('Shade: the last clue-giver asleep at Next holds the match instead of ending it; a deliberate second press ends it', () => {
  const room = table(3);
  startShade(room, noPublish);
  // Play until only one clue-giver is still due.
  while (room.party.order.length > 1) { toReveal(room); advanceShade(room, noPublish); }
  toReveal(room);
  const last = room.party.order[0];
  room.lastSeen.set(last, GONE());
  const index = room.index;
  advanceShade(room, noPublish);
  assert.equal(room.phase, 'shade-reveal', 'the first press holds');
  assert.equal(room.index, index);
  const view = publicShade(room, 'host');
  assert.deepEqual(view.waitingFor, { giver: room.players.get(last).name, connected: 2 });
  // A quick second tap (a double tap) still holds.
  advanceShade(room, noPublish);
  assert.equal(room.phase, 'shade-reveal');
  // A deliberate second press, three seconds on, ends the match on the scores so far.
  room.party.shortSince -= SHORT_HANDED_CONFIRM_MS;
  advanceShade(room, noPublish);
  assert.equal(room.phase, 'finished');
});

test('Shade: a clue-giver whose phone comes back during the hold gives their clues; the notice goes as soon as they are back', () => {
  const room = table(3);
  startShade(room, noPublish);
  toReveal(room);
  const next = room.party.order[0];
  room.lastSeen.set(next, GONE());
  // Another clue-giver is due and here: no hold at all, and the sleeping one keeps their place.
  advanceShade(room, noPublish);
  assert.equal(room.phase, 'shade-clue');
  assert.notEqual(room.party.giver, next);
  assert.equal(room.party.shortSince, undefined);
  toReveal(room);
  assert.deepEqual(room.party.order, [next]);
  advanceShade(room, noPublish);
  assert.equal(room.phase, 'shade-reveal', 'held for the last clue-giver');
  room.lastSeen.set(next, Date.now());
  assert.equal(publicShade(room, 'host').waitingFor, undefined, 'back: no "waiting" notice');
  advanceShade(room, noPublish);
  assert.deepEqual([room.phase, room.party.giver, room.party.shortSince], ['shade-clue', next, undefined]);
});

test('Shade: fewer than two seated players here holds too, and an old hold does not end a later break at once', () => {
  const room = table(3);
  startShade(room, noPublish);
  toReveal(room);
  const [giver, ...rest] = [...room.players.keys()];
  for (const key of rest) room.lastSeen.set(key, GONE());
  room.lastSeen.set(giver, Date.now());
  advanceShade(room, noPublish);
  assert.equal(room.phase, 'shade-reveal');
  assert.equal(publicShade(room, 'host').waitingFor.connected, 1);
  // Everyone comes back and the round starts; the hold is cleared with it.
  for (const key of rest) room.lastSeen.set(key, Date.now());
  advanceShade(room, noPublish);
  assert.equal(room.phase, 'shade-clue');
  assert.equal(room.party.shortSince, undefined);
});
