// Regression tests from the 30 November 2026 party and social game audit.
// See docs/GAME_AUDIT_2026-11-30_PARTY_AND_SOCIAL.md for the record.
import assert from 'node:assert/strict';
import test from 'node:test';
import {startParty, submitParty, advanceParty, advancePartyWhenReady, publicParty} from '../party-games.js';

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

test('Fill the Blank deals each card to one hand only, including after a redraw', () => {
  for (const afterDark of [false, true]) {
    for (let trial = 0; trial < 40; trial++) {
      const room = roomFor('cards', 8, {afterDark});
      startParty(room, publish);
      const held = () => [...room.party.hands.values()].flat();
      assert.equal(new Set(held()).size, 48, 'eight hands of six distinct cards');
      for (const key of ['k0', 'k1', 'k2']) {
        assert.equal(submitParty(room, key, {game: 1, index: 0, action: 'redraw'}, publish)[0], 204);
        assert.equal(room.party.hands.get(key).length, 6);
        assert.equal(new Set(held()).size, 48, 'a fresh hand never copies a card another player holds');
      }
    }
  }
  // A room larger than the deck still gets full hands of six different cards.
  const crowd = roomFor('cards', 80, {afterDark: true});
  startParty(crowd, publish);
  for (const hand of crowd.party.hands.values()) assert.equal(new Set(hand).size, 6);
});

test('Shade keeps a clue-giver’s turn for later when they are briefly away, and still plays every round', () => {
  const room = roomFor('shade', 4);
  startParty(room, publish);
  const [a, b, c, d] = [room.party.giver, ...room.party.order];
  assert.equal(room.count, 4);
  // The host moves each step on: three clues, the reveal, then the next round.
  const nextRound = () => { for (let step = 0; step < 4; step++) advanceParty(room, publish); };
  assert.equal(room.party.giver, a);
  disconnect(room, b);
  nextRound();
  assert.equal(room.party.giver, c, 'the next giver is away, so the following player gives clues');
  room.liveConnections.set(b, {});
  nextRound();
  assert.equal(room.party.giver, b, 'the player who was away gets their turn once back');
  nextRound();
  assert.equal(room.phase, 'shade-clue', 'a fourth round is still played');
  assert.equal(room.party.giver, d);
  nextRound();
  assert.equal(room.phase, 'finished');

  // Someone who never comes back does not keep the game waiting for them.
  const gone = roomFor('shade', 4);
  startParty(gone, publish);
  const away = gone.party.order[0];
  disconnect(gone, away);
  const givers = [gone.party.giver];
  for (let round = 0; round < 3; round++) {
    for (let step = 0; step < 4; step++) advanceParty(gone, publish);
    if (gone.phase === 'shade-clue') givers.push(gone.party.giver);
  }
  // The last press held the match for the absent clue-giver (5 December 2026, as in Hot Potato and Spot the
  // Bluff); a deliberate second press three seconds later ends it.
  assert.equal(gone.phase, 'shade-reveal');
  gone.party.shortSince -= 3000;
  advanceParty(gone, publish);
  assert.equal(gone.phase, 'finished');
  assert.equal(givers.length, 3, 'the three players who are here each gave clues');
  assert.ok(!givers.includes(away));
});

test('Sketch Sprint keeps an artist’s turn for later when they are briefly away', () => {
  const room = roomFor('sketch', 4, {count: 4, phaseTimers: {draw: 0}, sketchQueue: ['k0', 'k1', 'k2', 'k3']});
  const nextRound = () => { advanceParty(room, publish); advanceParty(room, publish); };
  startParty(room, publish);
  assert.equal(room.party.artist, 'k0');
  disconnect(room, 'k1');
  nextRound();
  assert.equal(room.party.artist, 'k2', 'k1 is away, so the next player draws');
  room.liveConnections.set('k1', {});
  nextRound();
  assert.equal(room.party.artist, 'k1', 'k1 draws once back');
  nextRound();
  assert.equal(room.party.artist, 'k3', 'everyone draws once in a four-round game with four players');
});

test('Spot the Bluff keeps a bluffer’s turn when they are briefly away, and carries the rotation into a rematch', () => {
  const room = roomFor('bluff', 5, {count: 3});
  const bluffers = [];
  const playRound = () => {
    bluffers.push(room.party.liar);
    // Nobody writes: the host closes writing and voting, and the unmasking lands.
    advanceParty(room, publish);
    advanceParty(room, publish);
    assert.equal(room.phase, 'party-reveal');
    room.party.settled = true;
  };
  startParty(room, publish);
  const queued = room.bluffQueue[0];
  playRound();
  // The next bluffer in the queue is away as the round starts.
  disconnect(room, queued);
  advanceParty(room, publish);
  assert.notEqual(room.party.liar, queued);
  playRound();
  room.liveConnections.set(queued, {});
  advanceParty(room, publish);
  assert.equal(room.party.liar, queued, 'their turn waited for them');
  playRound();
  assert.equal(room.phase, 'party-reveal');
  advanceParty(room, publish);
  assert.equal(room.phase, 'finished');
  assert.equal(new Set(bluffers).size, 3);

  // "Play again" (the server's resetGame) starts the next match at round 0.
  Object.assign(room, {game: 2, index: 0, phase: 'lobby', party: undefined});
  startParty(room, publish);
  const second = [room.party.liar];
  playRound();
  advanceParty(room, publish);
  second.push(room.party.liar);
  assert.deepEqual(new Set([...bluffers, ...second]).size, 5, 'the two players who have not bluffed go first');
});

test('Spot the Bluff never waits for a vote that no player is able to cast', () => {
  // One reply: its writer has nobody else to vote for, so only the others are waited for.
  const room = roomFor('bluff', 3, {count: 1});
  startParty(room, publish);
  const writer = [...room.players.keys()].find(key => key !== room.party.liar);
  const writerId = room.players.get(writer).id;
  assert.equal(submitParty(room, writer, {game: 1, index: 0, action: 'write', text: 'A sofa cushion'}, publish)[0], 204);
  advanceParty(room, publish);
  assert.equal(room.phase, 'party-vote');
  assert.equal(publicParty(room, 'tv').responseTarget, 2, 'the writer cannot vote for their own reply');
  assert.equal(submitParty(room, writer, {game: 1, index: 0, action: 'vote', id: writerId}, publish)[0], 400);
  for (const key of room.players.keys()) {
    if (key !== writer) assert.equal(submitParty(room, key, {game: 1, index: 0, action: 'vote', id: writerId}, publish)[0], 204);
  }
  assert.equal(room.phase, 'party-reveal', 'every vote that can be cast is in');

  // No replies at all: there is nothing to vote on.
  const empty = roomFor('bluff', 3, {count: 1});
  startParty(empty, publish);
  advanceParty(empty, publish);
  assert.equal(empty.phase, 'party-reveal');
  assert.equal(empty.party.caught, false);
  assert.equal(empty.party.escaped, false);

  // Everyone briefly away is not the same as nobody being able to vote.
  const away = roomFor('bluff', 3, {count: 1});
  startParty(away, publish);
  for (const key of away.players.keys()) submitParty(away, key, {game: 1, index: 0, action: 'write', text: 'Reply ' + key}, publish);
  assert.equal(away.phase, 'party-vote');
  for (const key of away.players.keys()) disconnect(away, key);
  assert.equal(advancePartyWhenReady(away, publish), false);
  assert.equal(away.phase, 'party-vote');
});

test('Shade with more than eight players: those who did not give clues go first in the next match', () => {
  const room = roomFor('shade', 11);
  startParty(room, publish);
  assert.equal(room.count, 8);
  const givers = [];
  while (room.phase !== 'finished') {
    if (room.phase === 'shade-clue') givers.push(room.party.giver);
    advanceParty(room, publish);
  }
  assert.equal(new Set(givers).size, 8);
  const waiting = [...room.players.keys()].filter(key => !givers.includes(key));
  assert.equal(waiting.length, 3);
  Object.assign(room, {game: 2, index: 0, phase: 'lobby', party: undefined});
  startParty(room, publish);
  const next = [room.party.giver, ...room.party.order].slice(0, 3);
  assert.deepEqual(new Set(next), new Set(waiting));
});

test('Sketch Sprint does not reveal early just because nobody else is connected', () => {
  const room = roomFor('sketch', 3, {phaseTimers: {draw: 0}, sketchQueue: ['k0']});
  startParty(room, publish);
  for (const key of room.players.keys()) if (key !== room.party.artist) disconnect(room, key);
  assert.equal(advancePartyWhenReady(room, publish), false);
  assert.equal(room.phase, 'sketch-draw');
});
