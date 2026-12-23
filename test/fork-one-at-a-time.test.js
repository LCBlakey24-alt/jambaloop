// Fork in the Tracks, reworked (owner, 23 December 2026): the teams are shown first with time to move seats, a
// player can type their own prompt, the TV shows one new prompt at a time, and each phone says what to do now.
import assert from 'node:assert/strict';
import test from 'node:test';
import {startForkRound, advanceFork, submitFork, publicFork, ownPrompt, FORK_OWN_LENGTH} from '../fork-game.js';
import {forkView} from '../public/fork-view.js';
import {replyDraftKey, withoutReplyCounts} from '../public/typing-progress.js';
import {timerFieldsFor} from '../public/play-controls.js';

const quiet = () => {};
const escape = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
function roomFor(size = 7, afterDark = false) {
  const keys = Array.from({length: size}, (_, i) => 'key-' + i);
  return {mode: 'tracks', afterDark, game: 1, index: 0, count: size, host: 'tv', phase: 'lobby',
    players: new Map(keys.map((key, i) => [key, {id: 'p' + i, name: 'Player ' + i, avatar: 'mascot:fox', score: 0, wins: 0}])),
    lastSeen: new Map(keys.map(key => [key, Date.now()])), liveConnections: new Map(),
    teams: [{id: 0, name: 'One'}, {id: 1, name: 'Two'}]};
}
const side = (room, team) => [...room.players].filter(([, player]) => player.team === team).map(([key]) => key);
const send = (room, key, data) => submitFork(room, key, {index: room.index, step: room.party.step, ...data}, quiet);
const begin = size => { const room = roomFor(size); startForkRound(room, quiet); advanceFork(room, quiet); return room; };
const page = (room, key, extra = {}) => {
  const party = publicFork(room, key), host = key === room.host, player = room.players.get(key);
  return forkView({mode: 'tracks', phase: room.phase, code: 'C', game: 1, index: room.index, total: room.count, player, players: [...room.players.values()],
    teams: [0, 1].map(id => ({id, name: 'Team ' + id, color: '#f00', size: side(room, id).length})), party, ...extra},
  {host, canControl: host, escape, icons: () => '', replayButtons: () => ''});
};

test('every round opens on the teams, with half a minute to move seats unless the host picks another time', () => {
  const room = roomFor();
  startForkRound(room, quiet);
  try {
    assert.equal(room.phase, 'party-teams');
    const tv = publicFork(room, room.host);
    assert.deepEqual(tv.sides.map(names => names.length), [3, 3]);
    assert.deepEqual(tv.sides.flat().map(player => player.id).sort(), [...room.players].filter(([key]) => key !== room.party.driverKey).map(([, player]) => player.id).sort());
    const timer = timerFieldsFor('tracks').find(field => field.phases.includes('party-teams'));
    assert.deepEqual([timer.seconds, timer.optional], [30, true]);
    for (const key of room.players.keys()) assert.equal(publicFork(room, key).hand, undefined, 'no cards yet');
    const tvPage = page(room, room.host);
    for (const player of room.players.values()) assert.ok(tvPage.includes(player.name), player.name + ' is on the TV');
    const mine = side(room, 0), phone = page(room, mine[0]);
    assert.match(phone, /You’re on Track A/);
    for (const key of mine.slice(1)) assert.ok(phone.includes(room.players.get(key).name), 'and who to sit with');
    assert.match(page(room, room.party.driverKey), /You’re the Trolley Driver/);
    assert.equal(advanceFork(room, quiet), true);
    assert.equal(room.phase, 'party-build');
  } finally { clearTimeout(room.forkTimer); }
});

test('a typed prompt is tidied to fit its place in the sentence', () => {
  assert.equal(ownPrompt('  a free   pizza van!! ', 0), 'A free pizza van');
  assert.equal(ownPrompt('iPhone repairs for all.', 0), 'iPhone repairs for all');
  assert.equal(ownPrompt('But It’s on fire', 1), ', but it’s on fire');
  assert.equal(ownPrompt('and but it smells,', 1), ', but it smells');
  assert.equal(ownPrompt('Dave runs it', 2), ', although Dave runs it');
  assert.equal(ownPrompt('Butter is everywhere', 1), ', but Butter is everywhere', 'a word that only starts like "but" is kept');
  assert.equal(ownPrompt('hid\u200Bden\nline', 0), 'Hid den line');
  for (const nothing of ['', '   ', '...', 'but', '🎉', undefined, 7, 'x'.repeat(FORK_OWN_LENGTH + 1)]) assert.equal(ownPrompt(nothing, 1), '', JSON.stringify(nothing));
});

test('a player’s own prompt is private to their team, counts as their vote, and wins a tie', () => {
  const room = begin(7);
  try {
    const [a, b, c] = side(room, 0), rivals = side(room, 1);
    assert.deepEqual(send(room, a, {action: 'write', text: 'a secret chocolate factory'}), [204]);
    const own = publicFork(room, a), mate = publicFork(room, b);
    assert.deepEqual([own.pick, own.wrote, own.tally, own.waitingFor], [3, true, [0, 0, 0, 1], 2]);
    assert.deepEqual(mate.ideas.map(idea => idea.text), ['A secret chocolate factory']);
    assert.equal(mate.wrote, false);
    for (const key of [...rivals, room.party.driverKey, room.host]) assert.ok(!JSON.stringify(publicFork(room, key)).includes('chocolate'), 'nobody else sees it before it is on the track');
    assert.equal(send(room, a, {action: 'write', text: 'another one'})[0], 409, 'one each for every placement');
    assert.equal(send(room, b, {action: 'write', text: '   '})[0], 400);
    assert.equal(send(room, room.party.driverKey, {action: 'write', text: 'mine'})[0], 403, 'the Driver stays out of it');
    assert.equal(send(room, b, {action: 'write', text: 'late', step: 2})[0], 409);
    // One vote each for a card and the typed prompt, first vote on the card: the team's own writing wins the tie.
    room.party.votes.delete(a);
    send(room, b, {action: 'card', option: 1});
    send(room, a, {action: 'card', option: 3});
    room.lastSeen.set(c, 0); // left the room, so nobody waits for them
    for (const key of rivals) send(room, key, {action: 'card', option: 2});
    if (room.phase === 'party-build') advanceFork(room, quiet);
    assert.equal(room.party.placements[0][0], 'A secret chocolate factory');
    assert.deepEqual(room.party.ideas, [[], []], 'the next placement starts clean');
  } finally { clearTimeout(room.forkTimer); }
});

test('a vote can be changed until both teams have chosen, and a team can come round to a typed prompt', () => {
  const room = begin(7);
  try {
    const [a, b, c] = side(room, 0);
    send(room, a, {action: 'card', option: 0});
    send(room, b, {action: 'write', text: 'free ice cream'});
    assert.deepEqual(send(room, a, {action: 'card', option: 3}), [204]);
    assert.deepEqual(publicFork(room, c).tally, [0, 0, 0, 2]);
    assert.equal(send(room, c, {action: 'card', option: 4})[0], 400, 'there is no such prompt');
    assert.equal(room.party.votes.size, 2);
  } finally { clearTimeout(room.forkTimer); }
});

test('the TV shows one new prompt at a time, and Track B’s is in nobody’s state until its turn', () => {
  const room = begin(7);
  try {
    advanceFork(room, quiet);
    assert.deepEqual([room.phase, room.party.showing], ['party-placed', 0]);
    const [first, second] = room.party.placements.map(track => track[0]);
    for (const key of [room.host, ...room.players.keys()]) {
      const view = publicFork(room, key);
      assert.deepEqual(view.placements, [[first, null, null], [null, null, null]]);
      assert.ok(!JSON.stringify(view).includes(second), 'the second prompt is still a secret');
    }
    assert.ok(page(room, room.host).includes(escape(first)));
    assert.match(page(room, side(room, 0)[0]), /Read it out loud!/);
    assert.match(page(room, side(room, 1)[0]), /Your turn to listen/);
    advanceFork(room, quiet);
    assert.deepEqual([room.phase, room.party.showing, publicFork(room, room.host).placements[1][0]], ['party-placed', 1, second]);
    advanceFork(room, quiet);
    assert.deepEqual([room.phase, room.party.step], ['party-build', 1]);
    // In the middle step each team has written on the other's track.
    advanceFork(room, quiet);
    assert.match(page(room, side(room, 1)[0]), /Read it out loud!/);
    assert.match(page(room, side(room, 0)[0]), /The other team just made your track worse/);
  } finally { clearTimeout(room.forkTimer); }
});

test('a room kept from before the change, with both prompts already shown, carries on', () => {
  const room = begin(4);
  try {
    advanceFork(room, quiet);
    delete room.party.showing; delete room.party.ideas;
    const tv = publicFork(room, room.host);
    assert.ok(tv.placements.every(track => track[0]), 'both prompts, as they were');
    assert.match(page(room, room.host), /On the tracks/);
    assert.match(page(room, side(room, 0)[0]), /Look at the TV/);
    advanceFork(room, quiet);
    assert.deepEqual([room.phase, room.party.step], ['party-build', 1]);
    delete room.party.ideas;
    const member = side(room, 0)[0];
    assert.deepEqual(publicFork(room, member).ideas, []);
    assert.deepEqual(send(room, member, {action: 'write', text: 'it leaks'}), [204]);
  } finally { clearTimeout(room.forkTimer); }
});

test('each phone says what its player should be doing now', () => {
  const room = begin(7);
  try {
    const a = side(room, 0)[0], b = side(room, 1)[0], driver = room.party.driverKey;
    const says = [[/Save Track A</, /Save Track B</], [/Ruin Track B/, /Ruin Track A/], [/Save Track A again/, /Save Track B again/]];
    for (let step = 0; step < 3; step++) {
      assert.match(page(room, a), says[step][0]); assert.match(page(room, b), says[step][1]);
      assert.match(page(room, a), /data-action="fork-own">Write your own/);
      assert.match(page(room, driver), /Sit tight, Driver/); assert.doesNotMatch(page(room, driver), /fork-card/);
      for (let press = 0; press < 3; press++) advanceFork(room, quiet);
    }
    assert.equal(room.phase, 'party-judge');
    assert.match(page(room, a), /Plead your case!/);
    assert.equal(page(room, driver).match(/data-action="fork-judge"/g).length, 2);
    submitFork(room, driver, {action: 'judge', index: 0, track: 1}, quiet);
    assert.match(page(room, a), /You’re safe!/); assert.match(page(room, b), /Splat!/); assert.match(page(room, driver), /You hit Track B/);
  } finally { clearTimeout(room.forkTimer); }
});

test('typing is not interrupted by teammates, and a half-typed prompt belongs to one placement', () => {
  const room = begin(7), [a, b] = side(room, 0);
  const state = () => ({mode: 'tracks', phase: room.phase, game: 1, index: 0, party: publicFork(room, a)});
  try {
    const before = JSON.stringify(withoutReplyCounts(state(), false, true)), closed = JSON.stringify(withoutReplyCounts(state(), false));
    send(room, b, {action: 'write', text: 'free ice cream'});
    assert.equal(JSON.stringify(withoutReplyCounts(state(), false, true)), before, 'the box is not redrawn while it is open');
    assert.notEqual(JSON.stringify(withoutReplyCounts(state(), false)), closed, 'back at the cards, the teammate’s idea is there');
    const key = replyDraftKey('ABC', state());
    assert.ok(key);
    assert.equal(replyDraftKey('ABC', {...state(), party: {...state().party, step: 1}}) === key, false);
    assert.equal(replyDraftKey('ABC', {mode: 'tracks', phase: room.phase, game: 1, index: 0, party: publicFork(room, room.party.driverKey)}), undefined, 'the Driver writes nothing');
  } finally { clearTimeout(room.forkTimer); }
});

test('names and typed prompts are escaped wherever they are shown', () => {
  const room = begin(7), [a, b] = side(room, 0);
  room.players.get(a).name = '<img src=x>';
  try {
    send(room, a, {action: 'write', text: '<b>bold</b> plans'});
    assert.doesNotMatch(page(room, b), /<img src=x>|<b>bold/);
    room.party.votes.clear(); send(room, a, {action: 'card', option: 3});
    advanceFork(room, quiet);
    assert.doesNotMatch(page(room, room.host), /<b>bold/);
  } finally { clearTimeout(room.forkTimer); }
});
