// Party Games 2.0 phase 2 for Hot Potato (issue #40, 6 December 2026): fair starts after a catch, the standings on
// screen during play, what comes next at the break, and who was caught last on the final screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startParty, submitParty, publicParty, advanceParty, expireParty, rescuePotato } from '../party-games.js';
import { stopDeadline } from '../room-clock.js';
import { encodeRoom, decodeRoom } from '../room-handover.js';
import { partyView } from '../public/party-views.js';
import { potatoStanding, standingLine } from '../public/potato-stage.js';
import { gameViews } from '../public/view-loader.js';
// Each game's view arrives on demand in the browser (public/view-loader.js); these checks draw them all.
await gameViews.loadAll();

const quiet = () => {};
const escape = value => String(value).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
const avatarView = seat => `<span class="player-avatar">${escape(seat.name[0])}</span>`;

function potatoRoom(t, size, count = 3, seconds = 60) {
  const keys = Array.from({ length: size }, (_, i) => 'k' + i);
  const room = { mode: 'potato', host: 'tv', index: 0, game: 1, count, potatoSeconds: seconds, seen: new Set(),
    players: new Map(keys.map((key, i) => [key, { id: 'id-' + i, name: 'Player ' + (i + 1), score: 0 }])),
    lastSeen: new Map(keys.map(key => [key, Date.now()])), liveConnections: new Map() };
  t.after(() => stopDeadline(room));
  startParty(room, quiet);
  return { room, keys };
}
const expire = room => { room.ends = Date.now() - 1; expireParty(room, quiet); };
// What a screen shows, built from the same public state the server sends.
const view = (room, key) => {
  const state = { mode: 'potato', phase: room.phase, index: room.index, total: room.count, potatoSeconds: room.potatoSeconds, night: { queue: [] },
    player: key === room.host ? undefined : { id: room.players.get(key).id }, party: publicParty(room, key) };
  return partyView(state, { host: key === room.host, canControl: key === room.host, escape, reply: '', icons: () => '', avatarView });
};
const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the player just caught never starts the next potato while someone else is equally due', t => {
  for (let run = 0; run < 60; run++) {
    const { room } = potatoRoom(t, 4, 3);
    for (let potato = 0; potato < 2; potato++) {
      const caught = room.party.holder;
      expire(room);
      advanceParty(room, quiet);
      assert.notEqual(room.party.holder, caught, 'the caught player is passed over for the next start');
      stopDeadline(room);
    }
    // Starts still spread: three potatoes, three different starters.
    assert.equal([...room.party.starts.values()].filter(n => n === 1).length, 3);
  }
});

test('a fair start still wins over sparing the caught player when they are the only one due', t => {
  const { room, keys } = potatoRoom(t, 2, 3);
  const first = room.party.holder;
  const other = keys.find(key => key !== first);
  room.party.holder = other; // the other player ends up holding it and is caught
  expire(room);
  advanceParty(room, quiet);
  assert.equal(room.party.holder, other, 'with two players, the one who has not started yet starts, caught or not');
});

test('during a match the TV seats carry their catches and the phones say where they stand', t => {
  const { room, keys } = potatoRoom(t, 8, 3);
  const first = room.party.holder;
  expire(room);
  advanceParty(room, quiet);
  const tv = view(room, 'tv');
  assert.equal((tv.match(/class="potato-seat-catches"/g) ?? []).length, 1, 'one seat has a catch, and only that seat shows a badge');
  assert.match(tv, /aria-label="1 catch">1</);
  assert.match(plain(tv), /fewest catches wins/);
  const caughtSeat = keys.indexOf(first);
  const bystander = keys.find(key => key !== first && key !== room.party.holder);
  assert.match(plain(view(room, bystander)), /You’re joint 1st of 8/);
  if (room.party.holder !== first) assert.match(plain(view(room, keys[caughtSeat])), /You’re 8th of 8/);
  // The holder's phone keeps to the question.
  assert.doesNotMatch(plain(view(room, room.party.holder)), /You’re/);
});

test('a single potato shows no catch badges: there is no match to stand in', t => {
  const { room } = potatoRoom(t, 4, 1);
  assert.doesNotMatch(view(room, 'tv'), /potato-seat-catches/);
  assert.doesNotMatch(plain(view(room, 'tv')), /fewest catches wins/);
});

test('the break says what comes next and lists every tied name; the final screen says who was caught last', t => {
  const { room, keys } = potatoRoom(t, 8, 3, 180);
  expire(room);
  const tv = plain(view(room, 'tv'));
  assert.match(tv, /Next: potato 2 of 3 · 3 minutes/);
  assert.doesNotMatch(view(room, 'tv'), /<details>/, 'a TV cannot open a folded list of names');
  for (let i = 1; i <= 8; i++) assert.match(tv, new RegExp(`Player ${i}\\b`));
  const phone = plain(view(room, keys.find(key => key !== room.party.holder)));
  assert.match(phone, /You have 0 catches\. You’re joint 1st of 8\./);
  for (let potato = 1; potato < 3; potato++) { advanceParty(room, quiet); expire(room); }
  assert.equal(room.phase, 'finished');
  const caught = room.players.get(room.party.holder).name;
  const final = plain(view(room, 'tv'));
  assert.match(final, new RegExp(`Last potato: ${caught} got caught\\.`));
  assert.match(final, /Final standings · Fewest catches wins/);
});

test('ninety-second potatoes are described in seconds at the break', t => {
  const { room } = potatoRoom(t, 3, 3, 90);
  expire(room);
  assert.match(plain(view(room, 'tv')), /Next: potato 2 of 3 · 90 seconds/);
});

test('standing lines share places on equal catches and use ordinals', () => {
  const seats = [{ id: 'a', catches: 0 }, { id: 'b', catches: 0 }, { id: 'c', catches: 1 }, { id: 'd', catches: 3 }];
  assert.deepEqual(potatoStanding(seats, 'a'), { place: 1, shared: true, of: 4 });
  assert.equal(standingLine(potatoStanding(seats, 'c')), 'You’re 3rd of 4');
  assert.equal(standingLine(potatoStanding(seats, 'd')), 'You’re 4th of 4');
  assert.equal(standingLine(potatoStanding(seats, 'nobody')), '');
  const many = Array.from({ length: 13 }, (_, i) => ({ id: 's' + i, catches: i }));
  assert.equal(standingLine(potatoStanding(many, 's10')), 'You’re 11th of 13');
  assert.equal(standingLine(potatoStanding(many, 's12')), 'You’re 13th of 13');
});

test('a disconnected holder is still caught exactly once, and a rescued potato counts against its new holder', t => {
  const { room, keys } = potatoRoom(t, 3, 3);
  const asleep = room.party.holder;
  room.lastSeen.set(asleep, Date.now() - 60_000);
  expire(room);
  expireParty(room, quiet);
  assert.equal(room.party.catches.get(room.players.get(asleep).id), 1, 'the clock keeps running for a sleeping holder');
  assert.equal([...room.party.catches.values()].reduce((a, b) => a + b, 0), 1);
  // The next potato: the holder drops, the TV moves it on, and the new holder is the one caught.
  room.lastSeen.set(asleep, Date.now());
  advanceParty(room, quiet);
  const dropped = room.party.holder;
  room.lastSeen.set(dropped, Date.now() - 60_000);
  assert.deepEqual(rescuePotato(room, quiet), [204]);
  const rescuedTo = room.party.holder;
  assert.notEqual(rescuedTo, dropped);
  assert.deepEqual(rescuePotato(room, quiet).slice(0, 1), [409], 'a second press does not move it again');
  expire(room);
  assert.equal(room.party.catches.get(room.players.get(rescuedTo).id) ?? 0, (rescuedTo === asleep ? 2 : 1));
  assert.equal([...room.party.catches.values()].reduce((a, b) => a + b, 0), 2, 'one catch per potato, never two');
  assert.equal(submitParty(room, rescuedTo, { game: 1, action: 'skip', step: room.party.step }, quiet)[0], 409, 'no play after the clock');
  assert.ok(keys.includes(rescuedTo));
});

test('a sealed handover at the break keeps the caught player out of the next start', t => {
  const { room } = potatoRoom(t, 4, 3);
  const caught = room.party.holder;
  expire(room);
  const { data, images } = encodeRoom(room);
  const restored = decodeRoom(data, images);
  t.after(() => stopDeadline(restored));
  for (const key of restored.players.keys()) restored.lastSeen.set(key, Date.now());
  advanceParty(restored, quiet);
  assert.equal(restored.phase, 'party-potato');
  assert.notEqual(restored.party.holder, caught);
});
