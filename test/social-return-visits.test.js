import test from 'node:test';
import assert from 'node:assert/strict';
import {afterHoursBlanks, afterHoursPunchlines} from '../after-hours.js';
import {publicSocial, startSocialRound} from '../social-games.js';
import {questionHistoryId} from '../public/question-history.js';

for (const [mode, deck] of [['punchline', afterHoursPunchlines], ['cards', afterHoursBlanks]]) {
  test(mode + ' deals the only unseen prompt on a return visit, then replays the oldest', () => {
    const [oldest, recent] = deck;
    const newPrompt = deck.at(-1);
    const room = {mode, afterDark: true, seen: new Set(deck.slice(0, -1).map(questionHistoryId)),
      players: new Map(), index: 0, count: 5, liveConnections: new Map(), lastSeen: new Map()};
    startSocialRound(room, () => {});
    assert.equal(room.party.prompt, newPrompt);
    assert.equal(publicSocial(room, 'tv').historyId, questionHistoryId(newPrompt));
    startSocialRound(room, () => {});
    assert.equal(room.party.prompt, oldest);
    startSocialRound(room, () => {});
    assert.equal(room.party.prompt, recent);
  });

  test(mode + ' also respects the raw prompt history in an older running room', () => {
    const room = {mode, afterDark: true, seen: new Set(deck.slice(1)), players: new Map(), index: 0, count: 3};
    startSocialRound(room, () => {});
    assert.equal(room.party.prompt, deck[0]);
    startSocialRound(room, () => {});
    assert.equal(room.party.prompt, deck[1]);
  });
}
