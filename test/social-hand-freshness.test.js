import assert from 'node:assert/strict';
import test from 'node:test';
import {startParty, submitParty, publicParty} from '../party-games.js';

const roomFor = mode => {
  const keys = ['one', 'two', 'three'];
  return {
    mode, game: 1, index: 0, count: 3, host: 'tv', seen: new Set(),
    players: new Map(keys.map(key => [key, {id: key, name: key, score: 0, wins: 0}])),
    liveConnections: new Map(keys.map(key => [key, {}])), lastSeen: new Map(),
  };
};
const snapshot = room => JSON.stringify({
  phase: room.phase, hands: [...room.party.hands ?? []],
  refreshed: [...room.party.redrawn ?? []], entries: [...room.party.entries],
  votes: [...room.party.votes],
});

test('a stale Fill the Blank selection cannot bypass hand freshness by using the write action', () => {
  const room = roomFor('cards');
  const publish = () => {};
  const submit = command => submitParty(room, 'one', {game: 1, index: 0, ...command}, publish)[0];
  startParty(room, publish);
  const original = room.party.hands.get('one')[0];
  assert.equal(submit({action: 'redraw'}), 204);
  const refreshed = room.party.hands.get('one')[0];
  assert.notEqual(refreshed, original, 'redraw excludes every card from the old hand');
  const before = snapshot(room);

  assert.equal(submit({action: 'card', handVersion: 0, option: 0}), 409);
  assert.equal(snapshot(room), before);
  assert.equal(submit({action: 'write', handVersion: 0, option: 0}), 400,
    'using the writing action must not silently select the new hand’s first card');
  assert.equal(snapshot(room), before, 'rejected stale/malformed actions do not lock a card or mutate the hand');
  assert.equal(submit({action: 'card', option: 0}), 409, 'a missing version cannot bypass a completed redraw');
  assert.equal(snapshot(room), before);

  assert.equal(submit({action: 'card', handVersion: 1, option: 0}), 204);
  assert.equal(room.party.entries.get('one').text, refreshed);
  assert.equal(publicParty(room, room.host).hand, undefined);
  assert.deepEqual(publicParty(room, 'two').hand, room.party.hands.get('two'));
});

test('each social game accepts its own input action and refuses the other game’s action without locking a reply', () => {
  for (const mode of ['punchline', 'cards']) {
    const room = roomFor(mode);
    const publish = () => {};
    startParty(room, publish);
    const wrong = {game: 1, index: 0, action: mode === 'cards' ? 'write' : 'card',
      text: 'An original written reply', option: 0, handVersion: 0};
    const before = snapshot(room);
    assert.equal(submitParty(room, 'one', wrong, publish)[0], 400, mode);
    assert.equal(snapshot(room), before);
    assert.equal(submitParty(room, 'one', {...wrong, action: mode === 'cards' ? 'card' : 'write'}, publish)[0], 204);
    assert.equal(room.party.entries.get('one').text,
      mode === 'cards' ? room.party.hands.get('one')[0] : wrong.text);
  }
});
