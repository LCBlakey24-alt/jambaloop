// Regression tests from the 30 November 2026 party and social game audit.
// See docs/GAME_AUDIT_2026-11-30_PARTY_AND_SOCIAL.md for the record.
import assert from 'node:assert/strict';
import test from 'node:test';
import {startParty, submitParty, advancePartyWhenReady, publicParty} from '../party-games.js';

const publish = () => {};

function roomFor(mode, size = 3, extra = {}) {
  const keys = Array.from({length: size}, (_, i) => 'k' + i);
  return {
    mode, game: 1, index: 0, count: 3, host: 'tv', seen: new Set(), phase: 'lobby', pausedAt: 0, ends: 0,
    players: new Map(keys.map(key => [key, {id: 'id-' + key, name: 'Player ' + key, score: 0, wins: 0}])),
    liveConnections: new Map(keys.map(key => [key, {}])), lastSeen: new Map(), waiting: new Map(), teams: [],
    ...extra,
  };
}
// A player whose stream has closed and whose reconnect grace has passed.
const disconnect = (room, key) => { room.liveConnections.delete(key); room.lastSeen.set(key, 0); };

test('Top Answers moves on when the only player still to answer leaves, as the other party games do', () => {
  const room = roomFor('topanswers');
  startParty(room, publish);
  assert.equal(room.phase, 'top-poll');
  assert.equal(submitParty(room, 'k0', {game: 1, index: 0, action: 'poll', option: 0}, publish)[0], 204);
  assert.equal(submitParty(room, 'k1', {game: 1, index: 0, action: 'poll', option: 1}, publish)[0], 204);
  assert.equal(room.phase, 'top-poll', 'still waiting for the third player');
  disconnect(room, 'k2');
  // The server's presence check calls this whenever someone comes or goes.
  assert.equal(advancePartyWhenReady(room, publish), true);
  assert.equal(room.phase, 'top-guess', 'every connected player has voted');
  assert.equal(submitParty(room, 'k0', {game: 1, index: 0, action: 'guess', option: 0}, publish)[0], 204);
  assert.equal(advancePartyWhenReady(room, publish), false, 'one prediction still due');
  disconnect(room, 'k1');
  assert.equal(advancePartyWhenReady(room, publish), true);
  assert.equal(room.phase, 'top-reveal');
  assert.equal(advancePartyWhenReady(room, publish), false, 'nothing to complete at the reveal');
  assert.equal(room.phase, 'top-reveal');
});

test('Sketch Sprint reveals when the only player yet to guess leaves, rather than waiting for the clock', () => {
  const room = roomFor('sketch', 4, {phaseTimers: {draw: 0}, sketchQueue: ['k0']});
  startParty(room, publish);
  assert.equal(room.phase, 'sketch-draw');
  assert.equal(room.ends, 0, 'the room chose no drawing timer');
  const artist = room.party.artist;
  const [first, second, last] = [...room.players.keys()].filter(key => key !== artist);
  const answer = room.party.prompt.answer;
  for (const key of [first, second]) assert.equal(submitParty(room, key, {game: 1, index: 0, action: 'guess', text: answer}, publish)[0], 204);
  assert.equal(room.phase, 'sketch-draw');
  disconnect(room, last);
  assert.equal(advancePartyWhenReady(room, publish), true);
  assert.equal(room.phase, 'sketch-reveal');
  assert.equal(room.players.get(artist).score, 50);
  assert.equal(advancePartyWhenReady(room, publish), false);
});

test('Sketch Sprint does not reveal early just because nobody else is connected', () => {
  const room = roomFor('sketch', 3, {phaseTimers: {draw: 0}, sketchQueue: ['k0']});
  startParty(room, publish);
  for (const key of room.players.keys()) if (key !== room.party.artist) disconnect(room, key);
  assert.equal(advancePartyWhenReady(room, publish), false);
  assert.equal(room.phase, 'sketch-draw');
});
