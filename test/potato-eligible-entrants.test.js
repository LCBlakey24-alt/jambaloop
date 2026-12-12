// Hot Potato: only the players who were in a game when it started can place in it or earn Game Night stars
// (owner's audit, 11 December 2026, P0 item 1). See docs/HOT_POTATO_ELIGIBLE_ENTRANTS_2026-12-12.md; the real
// server version of the audit's exact case is test/potato-eligible-entrants-http.test.js.
//
// These drive the engine directly and then score the finished game exactly as server.js does: the places
// from potato-results.js, written to the Game Night ledger by game-night-results.js. No test depends on which
// question comes up: answers use the server's own correct option, and who holds the potato is read back.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startParty, submitParty, publicParty, advanceParty, expireParty, rescuePotato } from '../party-games.js';
import { potatoCaughtId, potatoOrder, potatoPlacings } from '../potato-results.js';
import { recordNightResult, publicNightResults } from '../game-night-results.js';
import { stopDeadline } from '../room-clock.js';
import { encodeRoom, decodeRoom } from '../room-handover.js';
import { partyView } from '../public/party-views.js';
import { gameViews } from '../public/view-loader.js';
await gameViews.loadAll();

const quiet = () => {};
const escape = value => String(value).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));

/** A potato room with these seats; `away` seats have no phone connected and their reconnect grace is long gone. */
function potatoRoom(t, { present, away = [], count = 1, seconds = 60 }) {
  const keys = [...present, ...away];
  const room = { mode: 'potato', code: 'ROOM', host: 'tv', phase: 'lobby', index: 0, game: 1, count, potatoSeconds: seconds, pausedAt: 0, seen: new Set(),
    players: new Map(keys.map(key => [key, { id: 'id-' + key, name: key.toUpperCase(), score: 0 }])),
    liveConnections: new Map(present.map(key => [key, {}])), lastSeen: new Map(), waiting: new Map() };
  t.after(() => stopDeadline(room));
  startParty(room, quiet);
  return room;
}
const disconnect = (room, key) => { room.liveConnections.delete(key); room.lastSeen.set(key, 0); };
const reconnect = (room, key) => { room.liveConnections.set(key, {}); };
const expire = room => { room.ends = Date.now() - 1; expireParty(room, quiet); };
const id = key => 'id-' + key;
const pass = room => submitParty(room, room.party.holder, { game: room.game, action: 'answer', option: room.party.question.correct, step: room.party.step }, quiet);
/** Every potato to the end of the match, each caught by whoever holds it at its deadline. */
function playOut(room) {
  for (;;) {
    expire(room);
    if (room.phase === 'finished') return;
    advanceParty(room, quiet);
    assert.equal(room.phase, 'party-potato');
  }
}
/** Score the finished game as server.js does (recordNightResult in server.js). */
const settle = room => recordNightResult(room, { ranks: potatoPlacings(room), caughtId: potatoCaughtId(room) });
const standing = (room, key) => publicNightResults(room).standings.find(row => row.id === id(key));

test('the audit\'s case: two present and one away, a timed single potato: the away seat gets no win, no place and no stars', t => {
  const room = potatoRoom(t, { present: ['a', 'b'], away: ['c'] });
  assert.notEqual(room.party.holder, 'c');
  // Cy comes back during the potato: still not handed it, however often it is passed.
  reconnect(room, 'c');
  for (let i = 0; i < 12; i++) { assert.equal(pass(room)[0], 204); assert.notEqual(room.party.holder, 'c', 'a seat that was away at the start is never handed the potato'); }
  expire(room);
  assert.equal(room.phase, 'finished');
  const caught = room.party.holder;
  const safe = caught === 'a' ? 'b' : 'a';
  const places = potatoPlacings(room);
  assert.deepEqual([places.get(id(safe)), places.get(id(caught)), places.has(id('c'))], [1, 2, false]);
  assert.deepEqual(potatoOrder(room).map(player => player.id), [id(safe), id(caught), id('c')]);
  assert.equal(settle(room), true);
  const night = publicNightResults(room, { full: true });
  assert.deepEqual(night.results[0].winners, [id(safe)]);
  assert.deepEqual([standing(room, safe).stars, standing(room, safe).wins], [3, 1]);
  assert.deepEqual([standing(room, caught).stars, standing(room, caught).wins], [0, 0]);
  assert.equal(standing(room, 'c'), undefined, 'the away seat has no standing');
  const cy = night.results[0].participants.find(row => row.id === id('c'));
  assert.deepEqual([cy.placing, cy.stars, cy.win], [null, 0, false]);
});

test('three potatoes with one seat away: the away seat with no catches does not win the match', t => {
  const room = potatoRoom(t, { present: ['a', 'b'], away: ['c'], count: 3 });
  for (let potato = 0; potato < 3; potato++) assert.notEqual(room.party.holder, 'c');
  playOut(room);
  const catches = key => room.party.catches.get(id(key)) ?? 0;
  assert.equal(catches('a') + catches('b'), 3);
  assert.equal(catches('c'), 0);
  const [fewest, most] = catches('a') < catches('b') ? ['a', 'b'] : ['b', 'a'];
  const places = potatoPlacings(room);
  assert.deepEqual([places.get(id(fewest)), places.get(id(most)), places.has(id('c'))], [1, 2, false]);
  settle(room);
  assert.deepEqual(publicNightResults(room).results[0].winners, [id(fewest)]);
  assert.deepEqual([standing(room, fewest).stars, standing(room, most).stars], [3, 2]);
  assert.equal(standing(room, 'c'), undefined);
});

test('tied entrants share the win; an away seat on 0 catches does not join (or take) it', t => {
  // Three potatoes, three entrants: each starts one potato and, with no passes, is caught holding it once.
  const room = potatoRoom(t, { present: ['a', 'b', 'd'], away: ['c'], count: 3 });
  playOut(room);
  assert.deepEqual(['a', 'b', 'd', 'c'].map(key => room.party.catches.get(id(key)) ?? 0), [1, 1, 1, 0]);
  const places = potatoPlacings(room);
  assert.deepEqual(['a', 'b', 'd'].map(key => places.get(id(key))), [1, 1, 1]);
  assert.equal(places.has(id('c')), false);
  settle(room);
  const night = publicNightResults(room);
  assert.deepEqual([...night.results[0].winners].sort(), [id('a'), id('b'), id('d')]);
  assert.equal(night.results[0].outcome.kind, 'shared');
  for (const key of ['a', 'b', 'd']) assert.deepEqual([standing(room, key).stars, standing(room, key).wins], [3, 1]);
  assert.equal(standing(room, 'c'), undefined);
});

test('a real entrant who drops out mid-match and comes back keeps their seat, catches and result', t => {
  const room = potatoRoom(t, { present: ['a', 'b', 'd'], away: ['c'], count: 3 });
  const first = room.party.holder;
  // The holder's phone drops for longer than the grace. The TV moves the potato on; the clock runs out on
  // someone else, then the phone comes back before the next potato.
  disconnect(room, first);
  assert.equal(rescuePotato(room, quiet)[0], 204);
  assert.notEqual(room.party.holder, 'c');
  expire(room);
  reconnect(room, first);
  advanceParty(room, quiet);
  playOut(room);
  const places = potatoPlacings(room);
  assert.ok(places.has(id(first)), 'still placed after the drop-out');
  assert.equal(places.has(id('c')), false);
  const catches = key => room.party.catches.get(id(key)) ?? 0;
  const fewest = Math.min(...['a', 'b', 'd'].map(catches));
  for (const key of ['a', 'b', 'd']) assert.equal(places.get(id(key)) === 1, catches(key) === fewest, key);
  settle(room);
  assert.ok(standing(room, first), 'and in the Game Night standings');
});

test('a short phone sleep at the start still counts: a seat within its reconnect grace is an entrant', t => {
  const room = potatoRoom(t, { present: ['a', 'b'], away: ['c'] });
  const blink = { mode: 'potato', code: 'ROOM', host: 'tv', phase: 'lobby', index: 0, game: 1, count: 1, potatoSeconds: 60, pausedAt: 0, seen: new Set(),
    players: new Map(['a', 'b'].map(key => [key, { id: id(key), name: key, score: 0 }])),
    liveConnections: new Map([['a', {}]]), lastSeen: new Map([['b', Date.now() - 3000]]), waiting: new Map() };
  t.after(() => stopDeadline(blink));
  startParty(blink, quiet);
  assert.deepEqual([...blink.party.entrants].sort(), [id('a'), id('b')]);
  assert.deepEqual([...room.party.entrants].sort(), [id('a'), id('b')]);
});

test('at a break the next potato waits for two entrants: a returning away seat does not make up the numbers', t => {
  const room = potatoRoom(t, { present: ['a', 'b'], away: ['c'], count: 3 });
  reconnect(room, 'c');
  expire(room);
  disconnect(room, 'b');
  advanceParty(room, quiet);
  assert.deepEqual([room.phase, room.index], ['potato-break', 0], 'held: only one entrant is connected');
  reconnect(room, 'b');
  advanceParty(room, quiet);
  assert.deepEqual([room.phase, room.index], ['party-potato', 1]);
  assert.notEqual(room.party.holder, 'c');
});

test('settling the same finished potato twice gives no second award; a late expiry or Next changes nothing', t => {
  const room = potatoRoom(t, { present: ['a', 'b'], away: ['c'], count: 3 });
  playOut(room);
  const catches = new Map(room.party.catches);
  assert.equal(settle(room), true);
  const once = JSON.stringify(publicNightResults(room, { full: true }));
  expire(room);
  expireParty(room, quiet);
  advanceParty(room, quiet);
  assert.equal(room.phase, 'finished');
  assert.deepEqual(room.party.catches, catches, 'no extra catch');
  assert.equal(settle(room), false);
  assert.equal(settle(room), false);
  assert.equal(JSON.stringify(publicNightResults(room, { full: true })), once);
});

test('the locked entrants survive a sealed handover, when every seat looks connected again', t => {
  const room = potatoRoom(t, { present: ['a', 'b'], away: ['c'], count: 3 });
  expire(room);
  const { data, images, skipped } = encodeRoom(room);
  assert.deepEqual(skipped, []);
  const restored = decodeRoom(data, images);
  t.after(() => stopDeadline(restored));
  assert.ok(restored.party.entrants instanceof Set);
  assert.deepEqual([...restored.party.entrants].sort(), [id('a'), id('b')]);
  // As reviveRoom in server.js does: everyone, the away seat included, gets the restore grace.
  for (const key of restored.players.keys()) restored.lastSeen.set(key, Date.now() + 30_000);
  advanceParty(restored, quiet);
  assert.equal(restored.phase, 'party-potato');
  for (let i = 0; i < 8; i++) { pass(restored); assert.notEqual(restored.party.holder, 'c'); }
  playOut(restored);
  assert.equal(potatoPlacings(restored).has(id('c')), false);
  settle(restored);
  assert.equal(standing(restored, 'c'), undefined);
});

test('the screens: an away seat is marked as watching, is left out of the standings and is never named a winner', t => {
  const room = potatoRoom(t, { present: ['a', 'b'], away: ['c'], count: 3 });
  reconnect(room, 'c');
  const seat = publicParty(room, 'tv').seats.find(entry => entry.id === id('c'));
  assert.equal(seat.watching, true);
  assert.equal(publicParty(room, 'tv').seats.filter(entry => entry.watching).length, 1);
  playOut(room);
  const draw = key => {
    const state = { mode: 'potato', phase: room.phase, index: room.index, total: room.count, potatoSeconds: room.potatoSeconds, night: { queue: [] },
      player: key === 'tv' ? undefined : { id: id(key) }, party: publicParty(room, key) };
    return partyView(state, { host: key === 'tv', canControl: key === 'tv', escape, reply: '', icons: () => '', avatarView: entry => escape(entry.name[0]) })
      .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  };
  const tv = draw('tv');
  assert.doesNotMatch(tv, /\bC wins!/);
  assert.doesNotMatch(tv, /0 catches C\b/);
  const phone = draw('c');
  assert.doesNotMatch(phone, /You won|You share first place|joint/);
  assert.match(phone, /You watched this match/);
});

test('a single potato: the phone of a seat that only watched says so, rather than "You’re safe!"', t => {
  const room = potatoRoom(t, { present: ['a', 'b'], away: ['c'] });
  reconnect(room, 'c');
  const handset = { mode: 'potato', phase: room.phase, index: 0, total: 1, potatoSeconds: 60, night: { queue: [] }, player: { id: id('c') }, party: publicParty(room, 'c') };
  const html = partyView(handset, { host: false, canControl: false, escape, reply: '', icons: () => '', avatarView: entry => escape(entry.name[0]) });
  assert.match(html, /You’re watching this one/);
  expire(room);
  const finished = { ...handset, phase: 'finished', party: publicParty(room, 'c') };
  const end = partyView(finished, { host: false, canControl: false, escape, reply: '', icons: () => '', avatarView: entry => escape(entry.name[0]) });
  assert.match(end, /You watched this one/);
  assert.doesNotMatch(end, /You’re safe!/);
});
