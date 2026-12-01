// Party audit, 30 November 2026: Spot the Bluff and Sketch Sprint ended the whole match when fewer than three
// phones were connected as the next round began, so a phone asleep for a moment could end a three-player game.
// The first Next now holds the game; reconnecting lets it carry on; a deliberate second press ends it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceParty } from '../party-games.js';
import { holdWhileShortHanded, SHORT_HANDED_CONFIRM_MS } from '../room-presence.js';

function room(mode, keys, away = []) {
  const now = Date.now();
  const players = new Map(keys.map((key, i) => [key, { id: 'p' + i, name: 'Player ' + i, score: 0 }]));
  const lastSeen = new Map(keys.map(key => [key, away.includes(key) ? now - 60_000 : now]));
  return { mode, game: 1, index: 0, count: 3, phase: mode === 'sketch' ? 'sketch-reveal' : 'party-reveal', players, lastSeen,
    liveConnections: new Map(), waiting: new Map(), seen: new Set(), host: 'host', pausedAt: 0, ends: 0 };
}

test('the hold only applies while short, and a second press after a pause confirms the end', () => {
  const r = room('bluff', ['a', 'b', 'c'], ['c']);
  const party = {};
  assert.equal(holdWhileShortHanded(r, party, 3, 1000), true, 'first press holds');
  assert.equal(holdWhileShortHanded(r, party, 3, 1000 + 200), true, 'a double tap still holds');
  assert.equal(holdWhileShortHanded(r, party, 3, 1000 + SHORT_HANDED_CONFIRM_MS), false, 'a deliberate second press goes on');
  const full = room('bluff', ['a', 'b', 'c']);
  const fresh = {};
  assert.equal(holdWhileShortHanded(full, fresh, 3), false, 'no hold with enough players');
  assert.equal(fresh.shortSince, undefined);
});

for (const mode of ['bluff', 'sketch']) {
  test(`${mode}: Next with a phone away holds the game instead of ending it`, () => {
    const r = room(mode, ['a', 'b', 'c'], ['c']);
    r.party = mode === 'sketch'
      ? { type: 'sketch', artist: 'a', prompt: { id: 'x', answer: 'cat', category: 'Animals' }, strokes: [], guesses: new Map(), wrong: new Map(), earned: new Map(), correctOrder: [], clears: 0 }
      : { liar: 'a', prompt: 'A prompt', replies: new Map(), votes: new Map(), earned: new Map(), settled: true };
    let published = 0;
    advanceParty(r, () => { published++; });
    assert.equal(r.phase, mode === 'sketch' ? 'sketch-reveal' : 'party-reveal', 'still on the reveal');
    assert.equal(r.index, 0, 'no round was used up');
    assert.ok(published > 0, 'screens are told why');
    // The phone comes back: Next carries on with a new round.
    r.lastSeen.set('c', Date.now());
    advanceParty(r, () => {});
    assert.equal(r.index, 1, 'the next round starts once three are back');
    assert.notEqual(r.phase, 'finished');
  });
}

test('still short after the pause: a second press ends the match, so the room is never stuck', () => {
  const r = room('bluff', ['a', 'b', 'c'], ['c']);
  r.party = { liar: 'a', prompt: 'A prompt', replies: new Map(), votes: new Map(), earned: new Map(), settled: true };
  advanceParty(r, () => {});
  assert.equal(r.phase, 'party-reveal');
  r.party.shortSince -= SHORT_HANDED_CONFIRM_MS;
  advanceParty(r, () => {});
  assert.equal(r.phase, 'finished');
});
