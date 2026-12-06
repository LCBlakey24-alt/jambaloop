// Party Games 2.0 phase 2 for Spot the Bluff (issue #40, 6 December 2026): the bluffer's own ballot is cover and
// is not counted, replies are tidied the same way for everyone, and a phone's Enter key no longer breaks a reply.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import { advanceParty, bluffReply, bluffScores, partyWhoIsIn, publicParty, submitParty } from '../party-games.js';

function voteRoom(size, liar, votes) {
  const keys = Array.from({ length: size }, (_, i) => 'k' + i);
  const now = Date.now();
  const players = new Map(keys.map((key, i) => [key, { id: 'p' + i, name: 'Player ' + i, score: 0 }]));
  const room = { mode: 'bluff', game: 1, index: 0, count: 3, phase: 'party-vote', players, host: 'tv',
    lastSeen: new Map(keys.map(key => [key, now])), liveConnections: new Map(), waiting: new Map(), seen: new Set(), pausedAt: 0, ends: 0 };
  room.party = { liar: 'k' + liar, prompt: 'Name something you might find under a sofa.',
    replies: new Map(keys.map(key => [key, 'Reply from ' + key])), votes: new Map(Object.entries(votes)), earned: new Map() };
  return room;
}
// The unmasking lands on the server's own timer (mocked here), never on a poll or an extra press.
const unmask = (t, room) => { publicParty(room, 'tv'); advanceParty(room, () => {}); t.mock.timers.tick(10_000); };

test('the bluffer cannot tie the vote with their own ballot: a majority that spotted them catches them', () => {
  // Eight players, bluffer k0. Four of the seven others spot them; three vote for k2, and so does the bluffer.
  // Before 6 December this was a 4-4 tie and the bluffer escaped with the maximum 250.
  const room = voteRoom(8, 0, { k0: 'p2', k1: 'p2', k2: 'p0', k3: 'p0', k4: 'p0', k5: 'p0', k6: 'p2', k7: 'p2' });
  advanceParty(room, () => {});
  const party = room.party;
  assert.equal(party.totals.get('p0'), 4);
  assert.equal(party.totals.get('p2'), 3, 'the bluffer’s ballot for k2 is not counted');
  assert.equal([...party.totals.values()].reduce((a, b) => a + b, 0), 7, 'seven counted votes for seven players who are not the bluffer');
  assert.equal(party.caught, true);
  assert.equal(party.escaped, false);
  assert.deepEqual(party.suspects, ['p0']);
  assert.equal(party.correctVotes, 4);
  assert.equal(party.fooled, 3);
  assert.equal(party.bluffPoints, bluffScores.fooledCap, 'three fooled, no escape bonus');
  for (const key of ['k2', 'k3', 'k4', 'k5']) assert.equal(party.earned.get(key), bluffScores.spotted);
});

test('a genuine tie among the other players still lets the bluffer escape', () => {
  const room = voteRoom(5, 0, { k0: 'p1', k1: 'p0', k2: 'p0', k3: 'p1', k4: 'p1' });
  advanceParty(room, () => {});
  assert.equal(room.party.totals.get('p0'), 2);
  assert.equal(room.party.totals.get('p1'), 2, 'two counted votes for k1; the bluffer’s third is cover');
  assert.equal(room.party.caught, false);
  assert.equal(room.party.escaped, true);
  assert.equal(room.party.bluffPoints, 2 * bluffScores.fooled + bluffScores.escaped);
});

test('a round where only the bluffer voted gives no escape bonus', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 50_000 });
  const room = voteRoom(4, 2, { k2: 'p0' });
  advanceParty(room, () => {});
  assert.equal(room.party.totals.size, 0);
  assert.equal(room.party.caught, false);
  assert.equal(room.party.escaped, false);
  assert.equal(room.party.bluffPoints, 0);
  unmask(t, room);
  assert.equal(room.party.settled, true);
  assert.ok([...room.players.values()].every(player => player.score === 0), 'nobody scores');
});

test('the count shows only counted votes, still names nobody, and scores land once at the unmasking', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 50_000 });
  const room = voteRoom(4, 1, { k0: 'p1', k1: 'p2', k2: 'p3', k3: 'p1' });
  advanceParty(room, () => {});
  for (const key of ['tv', 'k0', 'k1', 'k2', 'k3']) {
    const view = publicParty(room, key);
    assert.equal(view.stage, 'count');
    assert.equal(view.liarId, undefined);
    assert.equal(view.replies.reduce((sum, entry) => sum + entry.votes, 0), 3, 'three counted votes shown to ' + key);
  }
  assert.ok([...room.players.values()].every(player => player.score === 0));
  unmask(t, room);
  assert.equal(room.phase, 'party-reveal');
  assert.equal(room.players.get('k0').score, 100);
  assert.equal(room.players.get('k3').score, 100);
  assert.equal(room.players.get('k1').score, bluffScores.fooled, 'caught, having fooled one player');
  advanceParty(room, () => {});
  assert.equal(room.index, 1, 'the next press moves on to round two');
  assert.deepEqual([...room.players.values()].map(player => player.score), [100, 50, 0, 100], 'and adds nothing more');
});

test('the bluffer still votes, so the wall of who has voted gives nothing away', () => {
  const room = voteRoom(4, 3, {});
  for (const key of ['k0', 'k1', 'k2']) assert.deepEqual(submitParty(room, key, { game: 1, index: 0, action: 'vote', id: 'p3' }, () => {}), [204]);
  assert.equal(room.phase, 'party-vote', 'the vote waits for the bluffer too');
  assert.deepEqual(partyWhoIsIn(room), ['p0', 'p1', 'p2']);
  assert.deepEqual(submitParty(room, 'k3', { game: 1, index: 0, action: 'vote', id: 'p0' }, () => {}), [204]);
  assert.equal(room.phase, 'party-reveal');
  assert.equal(room.party.caught, true);
});

test('replies are tidied the same way for everyone', () => {
  assert.equal(bluffReply('a spoon.'), 'A spoon');
  assert.equal(bluffReply('  A   SPOON  '), 'A SPOON');
  assert.equal(bluffReply('wait for it...'), 'Wait for it...', 'an ellipsis stays');
  assert.equal(bluffReply('really?'), 'Really?');
  assert.equal(bluffReply('ｆｕｌｌ ｗｉｄｔｈ'), 'Full width', 'NFKC folds full-width letters');
  assert.equal(bluffReply('a​ sock‍'), 'A sock', 'invisible characters go');
  assert.equal(bluffReply('élan'), 'Élan');
  assert.equal(bluffReply('42 marbles.'), '42 marbles');
  assert.equal(bluffReply('iPhone in the sink'), 'iPhone in the sink', 'a name with a capital inside is kept as typed');
  assert.equal(bluffReply('eBay.'), 'eBay');
  assert.equal(bluffReply('​.'), '');
  assert.equal(bluffReply(7), '');
});

test('the tidied reply is what is stored, checked for length after tidying', () => {
  const room = voteRoom(3, 0, {});
  room.phase = 'party-write';
  room.party.replies = new Map();
  assert.equal(submitParty(room, 'k1', { game: 1, index: 0, action: 'write', text: '​ ​' }, () => {})[0], 400);
  assert.equal(submitParty(room, 'k1', { game: 1, index: 0, action: 'write', text: 'x'.repeat(100) + '.' }, () => {})[0], 204, 'a closing full stop does not push a reply over the limit');
  assert.deepEqual(submitParty(room, 'k2', { game: 1, index: 0, action: 'write', text: 'under  the   rug.' }, () => {}), [204]);
  assert.equal(room.party.replies.get('k2'), 'Under the rug');
});

test('a reply typed with the Enter key reaches the room as one line', async () => {
  const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '0', PUBLIC_URL: '', BLUFF_UNMASK_MS: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    const [output] = await once(server.stdout, 'data');
    const url = String(output).match(/http:\/\/localhost:\d+/)[0];
    const call = async (path, key, body) => {
      const res = await fetch(url + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
        headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: res.status, json: res.status === 204 ? undefined : await res.json() };
    };
    const { json: setup } = await call('', undefined, { mode: 'bluff', category: 'mixed', format: 'choice', count: 3, seconds: 0, playStyle: 'individual' });
    const keys = [];
    for (let i = 0; i < 3; i++) keys.push((await call('/' + setup.code + '/join', undefined, { name: 'P' + i })).json.key);
    assert.equal((await call('/' + setup.code + '/advance', setup.host, { game: 1, index: 0, phase: 'lobby' })).status, 204);
    const sent = await call('/' + setup.code + '/party', keys[0], { game: 1, index: 0, action: 'write', text: 'a cushion\nand a remote\r\n' });
    assert.equal(sent.status, 204, JSON.stringify(sent.json));
    for (const key of keys.slice(1)) await call('/' + setup.code + '/party', key, { game: 1, index: 0, action: 'write', text: 'Crumbs' });
    const tv = (await call('/' + setup.code, setup.host)).json;
    assert.equal(tv.phase, 'party-vote');
    assert.ok(tv.party.replies.some(entry => entry.text === 'A cushion and a remote'), JSON.stringify(tv.party.replies));
    const other = await call('/' + setup.code + '/party', keys[1], { game: 1, index: 0, action: 'vote', id: 'nobody', text: 'tab\there' });
    assert.equal(other.status, 400, 'line breaks become spaces, and a bad vote is still refused for its own reason');
  } finally { server.kill(); }
});
