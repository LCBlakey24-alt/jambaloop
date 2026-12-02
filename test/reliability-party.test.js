// Connection reliability sweep for the party and social games, 1 December 2026.
// See docs/CONNECTION_RELIABILITY_2026-12-01_PARTY.md for the record. These tests drive the engines directly
// and each one failed before its fix; the real-server checks (live streams, the presence grace and a server
// handover) are in the other test/reliability-party-*.test.js files.
import assert from 'node:assert/strict';
import test from 'node:test';
import { startParty, advanceParty, expireParty, publicParty } from '../party-games.js';
import { SHORT_HANDED_CONFIRM_MS } from '../room-presence.js';
import { stopDeadline } from '../room-clock.js';

const publish = () => {};

function roomFor(t, mode, size = 3, extra = {}) {
  const keys = Array.from({ length: size }, (_, i) => 'k' + i);
  const room = {
    mode, game: 1, index: 0, count: 3, host: 'tv', seen: new Set(), phase: 'lobby', pausedAt: 0, ends: 0,
    players: new Map(keys.map(key => [key, { id: 'id-' + key, name: 'Player ' + key, score: 0, wins: 0 }])),
    liveConnections: new Map(keys.map(key => [key, {}])), lastSeen: new Map(), waiting: new Map(), teams: [],
    ...extra,
  };
  t.after(() => stopDeadline(room));
  return room;
}
// A phone whose stream has closed and whose reconnect grace has passed, and the same phone coming back.
const disconnect = (room, key) => { room.liveConnections.delete(key); room.lastSeen.set(key, 0); };
const reconnect = (room, key) => { room.liveConnections.set(key, {}); };
const expire = room => { room.ends = Date.now() - 1; expireParty(room, publish); };

// ---- Fixed: Hot Potato could be left at the break for good ----

test('Hot Potato: when a player has left for good at the break, a deliberate second press ends the match instead of leaving the room stuck', t => {
  const room = roomFor(t, 'potato', 2, { potatoSeconds: 60 });
  startParty(room, publish);
  assert.equal(room.phase, 'party-potato');
  expire(room);
  assert.equal(room.phase, 'potato-break', 'one potato caught, two to go');
  const [caught] = [...room.party.catches.keys()];
  disconnect(room, 'k1');
  // The first press still waits for the phone: a break never starts a potato with one player.
  advanceParty(room, publish);
  assert.deepEqual([room.phase, room.index], ['potato-break', 0], 'the first press holds the break');
  advanceParty(room, publish);
  assert.deepEqual([room.phase, room.index], ['potato-break', 0], 'a double tap still holds');
  // The phone never comes back. Pressing again after a pause ends the match on the catches so far.
  room.party.shortSince -= SHORT_HANDED_CONFIRM_MS;
  advanceParty(room, publish);
  assert.equal(room.phase, 'finished', 'the room is not stuck at the break');
  assert.equal(room.index, 0, 'no potato was started for one player');
  assert.deepEqual([...room.party.catches], [[caught, 1]], 'the catches so far stand');
});

test('Hot Potato: a phone that comes back during the hold lets the next potato start, and an old hold never ends a later break at once', t => {
  const room = roomFor(t, 'potato', 2, { potatoSeconds: 60 });
  startParty(room, publish);
  expire(room);
  disconnect(room, 'k1');
  advanceParty(room, publish);
  assert.equal(room.phase, 'potato-break');
  room.party.shortSince -= SHORT_HANDED_CONFIRM_MS;
  reconnect(room, 'k1');
  advanceParty(room, publish);
  assert.deepEqual([room.phase, room.index], ['party-potato', 1], 'both phones are back: the second potato starts');
  expire(room);
  assert.equal(room.phase, 'potato-break');
  disconnect(room, 'k0');
  advanceParty(room, publish);
  assert.equal(room.phase, 'potato-break', 'a new absence gets its own hold, however long ago the last one was');
});

// ---- Fixed: the short-handed notice stayed up after the phones came back ----

for (const mode of ['bluff', 'sketch']) {
  test(`${mode}: the "waiting for phones to reconnect" notice clears as soon as enough phones are back`, t => {
    const room = roomFor(t, mode, 3, { phaseTimers: { draw: 0 } });
    startParty(room, publish);
    // Reach the end of the first round.
    if (mode === 'sketch') advanceParty(room, publish);
    else { room.phase = 'party-vote'; advanceParty(room, publish); room.party.unmaskAt = Date.now() - 1; room.party.settled = true; }
    const reveal = mode === 'sketch' ? 'sketch-reveal' : 'party-reveal';
    assert.equal(room.phase, reveal);
    disconnect(room, 'k2');
    advanceParty(room, publish);
    assert.equal(room.phase, reveal, 'Next holds the game while a phone is away');
    assert.equal(publicParty(room, 'tv').shortHanded, 2, 'the TV says only two are connected');
    reconnect(room, 'k2');
    assert.equal(publicParty(room, 'tv').shortHanded, undefined, 'three are connected again: nothing claims "only 3 players are connected"');
    assert.equal(publicParty(room, 'k0').shortHanded, undefined);
    advanceParty(room, publish);
    assert.equal(room.index, 1, 'and Next starts the next round');
  });
}
