// Carry on as yourself (owner, 23 December 2026): the code always leads back to the same seat. A real server, and
// the same requests a phone sends. The rules are in seat-rejoin.js.
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { test } from 'node:test';
import { decodeRoom, encodeRoom } from '../room-handover.js';
import { noteHere, phoneGone, phoneInDoubt, quietPhoneMs } from '../room-presence.js';
import { awayPeople, awaySeatNamed, carryOn, forgetSeat, openSeat, seatAwayMs } from '../seat-rejoin.js';
import { openGameIds } from '../public/game-config.js';
import { onStage } from '../public/live-art.js';
import { rejoinView, seatsPerPage } from '../public/rejoin.js';
import { lobby, openLive, start, startServer, until } from './stuck-rooms-helpers.js';

const away = { SEAT_AWAY_MS: '300', CAPTAIN_AWAY_MS: '600000' };
const gone = () => pause(500);
const options = { timeout: 60_000 };
const claim = (server, room, player, extra = {}) => server.call(room.path + '/rejoin', undefined, { player, ...extra });
const listed = async (server, room) => (await server.ok(room.path + '/away')).seats;

const makeRoom = () => ({ host: 'tv', players: new Map([['a', { id: '1', name: 'Alex', avatar: '/mascots/fox.svg' }], ['b', { id: '2', name: 'Sam' }],
  ['computer:1', { id: '3', name: 'Robo', computer: { level: 'easy' } }]]), waiting: new Map([['w', { id: '4', name: 'Wren', avatar: '/mascots/owl.svg' }]]),
  lastSeen: new Map(), liveConnections: new Map([['b', {}]]) });

test('a pass opens the same seat, and only the newest one does', () => {
  assert.equal(seatAwayMs, 6000);
  const room = makeRoom();
  assert.deepEqual(awayPeople(room), [{ id: '1', name: 'Alex', mascot: 'fox' }, { id: '4', name: 'Wren', mascot: 'owl' }], 'connected people and computer players are never listed');
  assert.deepEqual(awaySeatNamed(room, 'aLEX'), { id: '1', name: 'Alex', mascot: 'fox' });
  assert.equal(awaySeatNamed(room, 'Sam'), undefined, 'Sam is here');
  room.joinAttempts = new Map([['old-try', 'a']]);
  assert.deepEqual(openSeat(room, 'a'), { key: 'a' });
  const first = carryOn(room, '1', 'try-1');
  assert.deepEqual([first.key, first.player.name, first.pass.length], ['a', 'Alex', 36]);
  assert.deepEqual([...room.players.keys()], ['a', 'b', 'computer:1'], 'the seat keeps its own key and its place');
  assert.deepEqual(openSeat(room, first.pass), { key: 'a' });
  assert.deepEqual(openSeat(room, 'a'), { key: undefined, moved: true });
  assert.equal(room.joinAttempts.has('old-try'), false, 'a retry from the phone that left cannot reopen it');
  assert.equal(carryOn(room, '1', 'try-1').pass, first.pass, 'the same try again, its reply lost, is given the same pass');
  room.lastSeen.set('a', Date.now());
  assert.equal(carryOn(room, '1', 'try-2').code, 'seat-taken');
  room.lastSeen.delete('a');
  const second = carryOn(room, '1', 'try-3');
  assert.deepEqual([openSeat(room, second.pass), openSeat(room, first.pass), openSeat(room, 'a')], [{ key: 'a' }, { key: undefined, moved: true }, { key: undefined, moved: true }]);
  assert.equal(carryOn(room, '3').code, 'seat-gone', 'a computer player is nobody’s seat');
  assert.equal(carryOn(room, 'nobody').code, 'seat-gone');
  assert.deepEqual([openSeat(room, 'tv'), openSeat(room, 'b'), openSeat(room, 'stranger'), openSeat(room, undefined)], [{ key: 'tv' }, { key: 'b' }, { key: 'stranger' }, { key: undefined }]);
  // Plain data: it is in the TV's sealed copy.
  const { data, skipped } = encodeRoom({ ...room, liveConnections: new Map() });
  assert.deepEqual(skipped, []);
  assert.deepEqual(openSeat(decodeRoom(JSON.parse(JSON.stringify(data))), second.pass), { key: 'a' });
  // However many times a seat is carried on, its first key stays shut.
  for (let i = 0; i < 130; i++) carryOn(room, '1');
  assert.ok(room.oldPasses.size <= 100 && room.seatPasses.size === 1);
  assert.deepEqual(openSeat(room, 'a'), { key: undefined, moved: true });
  forgetSeat(room, 'a');
  assert.equal(room.seatPasses.size, 0);
});

test('a phone that goes silent has gone, even if its stream still looks open; one that never spoke is judged by its stream', () => {
  const now = 1_000_000;
  const room = { host: 'tv', players: new Map([['a', { id: '1', name: 'Alex' }], ['b', { id: '2', name: 'Sam' }]]), waiting: new Map(),
    lastSeen: new Map([['a', now], ['b', now]]), liveConnections: new Map([['a', {}], ['b', {}]]) };
  noteHere(room, 'a', now + 3000);
  noteHere(room, 'tv', now);
  noteHere(room, 'stranger', now);
  assert.deepEqual([...room.heard.keys()], ['a'], 'players only');
  assert.equal(phoneGone(room, 'a', 0, now + 3000 + quietPhoneMs - 1), false, 'one late word is allowed for');
  assert.equal(phoneGone(room, 'a', 0, now + 3000 + quietPhoneMs), true);
  assert.equal(phoneGone(room, 'a', 10_000, now + 3000 + 11_999), false, 'its last word came about two seconds before it went');
  assert.equal(phoneGone(room, 'a', 10_000, now + 3000 + 12_000), true);
  assert.equal(phoneGone(room, 'b', 0, now + 600_000), false);
  assert.deepEqual(awayPeople(room, now + 3000 + quietPhoneMs).map(seat => seat.name), []);
  assert.deepEqual(awayPeople(room, now + 3000 + 8000).map(seat => seat.name), ['Alex']);
  // One missed word is enough to start the wait before a new captain, and no more than that.
  assert.deepEqual([4499, 4500].map(quiet => phoneInDoubt(room, 'a', now + 3000 + quiet)), [false, true]);
  assert.equal(phoneInDoubt(room, 'b', now + 600_000), false);
  // A new stream starts afresh, and anything else the phone asks for counts as well.
  room.lastSeen.set('a', now + 12_000);
  assert.equal(phoneGone(room, 'a', 0, now + 13_000), false);
  assert.equal(decodeRoom(JSON.parse(JSON.stringify(encodeRoom(room).data))).heard, undefined, 'a new server listens for itself');
});

test('mid-question: the seat comes back with its score, answer, captaincy and place; the old phone is told', options, async t => {
  const server = await startServer(t, away);
  const room = await lobby(server, { mode: 'classic', count: 5 }, 3);
  const sam = openLive(t, server, room.code, room.keys[1]);
  await sam.ready;
  await start(room);
  const asked = await room.view(room.keys[0]);
  await server.ok(room.path + '/answer', room.keys[0], { game: asked.game, index: 0, questionVersion: asked.questionVersion, option: 1 });
  const before = await room.view(room.keys[0]);
  assert.equal(before.selection, 1);
  await gone();
  const seats = await listed(server, room);
  assert.deepEqual(seats.map(seat => seat.name).sort(), ['Alex', 'Robin'], 'Sam is here');
  for (const seat of seats) assert.deepEqual(Object.keys(seat).sort(), ['id', 'mascot', 'name']);
  const back = await claim(server, room, room.ids[0]);
  assert.equal(back.status, 201);
  assert.deepEqual(Object.keys(back.body).sort(), ['key', 'mascot', 'name']);
  assert.notEqual(back.body.key, room.keys[0]);
  const after = await room.view(back.body.key);
  for (const field of ['selection', 'isCaptain', 'player', 'playerCount', 'question', 'index']) assert.deepEqual(after[field], before[field], field);
  assert.equal(after.isCaptain, true);
  assert.equal((await room.view()).playerCount, 3, 'no new player was made');
  // The phone that left: every request says why, its stream does not open, and it cannot act.
  for (const [path, body] of [['', undefined], ['/live', undefined], ['/advance', { game: 1, phase: 'question', index: 0 }], ['/answer', { game: 1, index: 0, option: 0 }]]) {
    const refused = await server.call(room.path + path, room.keys[0], body);
    assert.deepEqual([refused.status, refused.body.code], [403, 'seat-moved'], path);
  }
  // It may still see who else is away, and carry on as one of them or join as new.
  assert.deepEqual((await server.ok(room.path + '/away', room.keys[0])).seats.map(seat => seat.name), ['Robin']);
  const other = await server.call(room.path + '/rejoin', room.keys[0], { player: room.ids[2] });
  assert.equal(other.status, 201);
  assert.equal((await room.view(other.body.key)).player.name, 'Robin');
  // The game goes on with the new key: this captain can move it.
  const s = await room.view();
  assert.equal((await server.call(room.path + '/advance', back.body.key, { game: s.game, phase: s.phase, index: s.index })).status, 204);
  assert.ok((await room.view(back.body.key)).player.score >= 0);
  // No key or pass is in anybody's view.
  for (const key of [room.host, room.keys[1], back.body.key]) {
    const text = JSON.stringify(await room.view(key));
    for (const secret of [...room.keys, back.body.key, other.body.key]) assert.equal(text.includes(secret), false);
    assert.doesNotMatch(text, /seatPasses|oldPasses|captainAwaySince/);
  }
});

test('two phones ask for the same seat: the first gets it, the other is told and shown who is left', options, async t => {
  const server = await startServer(t, away);
  const room = await lobby(server, { mode: 'classic', count: 5 }, 2);
  await gone();
  const tries = await Promise.all([claim(server, room, room.ids[0]), claim(server, room, room.ids[0])]);
  assert.deepEqual(tries.map(reply => reply.status).sort(), [201, 409]);
  const refused = tries.find(reply => reply.status === 409).body;
  assert.equal(refused.code, 'seat-taken');
  assert.equal(refused.error, 'Alex is already back in the game.');
  assert.deepEqual(refused.seats.map(seat => seat.name), ['Sam']);
  const winner = tries.find(reply => reply.status === 201).body.key;
  assert.equal((await server.call(room.path + '/rejoin', winner, { player: room.ids[1] })).status, 409, 'somebody already playing cannot take a second seat');
});

test('a phone that comes back while the choice is open keeps its seat', options, async t => {
  const server = await startServer(t, away);
  const room = await lobby(server, { mode: 'classic', count: 5 }, 2);
  await gone();
  assert.equal((await listed(server, room)).length, 2);
  const phone = openLive(t, server, room.code, room.keys[1]);
  assert.equal(await phone.ready, 200);
  assert.deepEqual((await listed(server, room)).map(seat => seat.name), ['Alex']);
  assert.equal((await claim(server, room, room.ids[1])).status, 409);
  assert.equal((await room.view(room.keys[1])).player.name, 'Sam', 'its own key still opens it');
});

test('a lost reply gives the same key again; a nickname already away offers that seat', options, async t => {
  const server = await startServer(t, away);
  const room = await lobby(server, { mode: 'classic', count: 5 }, 1);
  const attempt = 'a'.repeat(32), again = 'b'.repeat(32);
  const { key } = await server.ok(room.path + '/join', undefined, { name: 'Wren', attempt }, 201);
  const wren = (await room.view(key)).player.id;
  assert.equal((await server.call(room.path + '/join', undefined, { name: 'wren' })).body.error, 'That nickname is taken.', 'only just joined');
  await gone();
  const offer = await server.call(room.path + '/join', undefined, { name: 'WREN' });
  assert.equal(offer.status, 409);
  assert.equal(offer.body.code, 'seat-away');
  assert.deepEqual(Object.keys(offer.body.seat).sort(), ['id', 'mascot', 'name']);
  assert.equal(offer.body.seat.id, wren);
  const first = await claim(server, room, wren, { attempt: again });
  const second = await claim(server, room, wren, { attempt: again });
  assert.deepEqual([first.status, second.status], [201, 201]);
  assert.equal(first.body.key, second.body.key);
  assert.equal((await server.call(room.path + '/join', undefined, { name: 'Wren', attempt })).status, 409, 'the first phone’s retry id is spent');
  assert.equal((await server.call(room.path + '/rejoin', undefined, {})).status, 400);
  assert.equal((await claim(server, room, 'nobody')).status, 404);
});

test('somebody waiting for the next game, a computer player and a removed player', options, async t => {
  const server = await startServer(t, { ...away, LONG_AWAY_MS: '0' });
  const room = await lobby(server, { mode: 'classic', count: 5 }, 2);
  assert.equal((await server.call(room.path + '/computer', room.host, { game: 1, action: 'add', level: 'easy' })).status, 204);
  await start(room);
  const { key } = await server.ok(room.path + '/join', undefined, { name: 'Late' }, 201);
  assert.equal((await room.view(key)).phase, 'waiting');
  await gone();
  const seats = await listed(server, room);
  assert.deepEqual(seats.map(seat => seat.name), ['Alex', 'Sam', 'Late'], 'never the computer player');
  const bot = (await room.view()).roster.find(player => player.computer);
  assert.equal((await claim(server, room, bot.id)).status, 404);
  const late = await claim(server, room, seats[2].id);
  assert.equal((await room.view(late.body.key)).phase, 'waiting', 'still waiting, in the same place');
  const moved = await claim(server, room, room.ids[1]);
  assert.equal(moved.status, 201);
  // Sam is taken out of the room by the TV after a report: that seat cannot be claimed and its key opens nothing.
  const s = await room.view();
  const report = await server.call(room.path + '/content-report', room.host, { game: s.game, target: 'player', playerId: room.ids[1], reason: 'bullying' });
  assert.equal(report.status, 201);
  assert.ok([200, 204].includes((await server.call(room.path + '/content-resolve', room.host, { game: s.game, reportId: report.body.reportId, action: 'remove-player' })).status));
  await gone();
  assert.ok(!(await listed(server, room)).some(seat => seat.name === 'Sam'));
  assert.equal((await claim(server, room, room.ids[1])).status, 404);
  assert.equal((await server.call(room.path, moved.body.key)).status, 403);
  assert.equal((await room.view(late.body.key)).player.name, 'Late', 'a carried-on seat survives the clear-out with its key');
});

test('a carried-on seat survives a deploy, and the old phone is still told', options, async t => {
  const server = await startServer(t, away);
  const room = await lobby(server, { mode: 'knockout', count: 20 }, 3);
  await start(room);
  await gone();
  const back = await claim(server, room, room.ids[2]);
  const copy = await server.ok(room.path + '/keep', room.host);
  assert.equal(JSON.stringify(copy).includes(back.body.key), false, 'the TV’s copy is sealed');
  await server.stop();
  const next = await startServer(t, away);
  assert.equal((await next.call('/restore', room.host, { room: copy.room })).status, 201);
  const state = await next.ok(room.path, back.body.key);
  assert.deepEqual([state.player.name, state.player.lives], ['Robin', 3]);
  assert.equal((await next.call(room.path, room.keys[2])).body.code, 'seat-moved');
  assert.deepEqual((await next.ok(room.path + '/away')).seats, [], 'everyone has a fresh grace after a restart');
});

test('private parts of a game follow the seat: the same role and word, and nobody else’s', options, async t => {
  const server = await startServer(t, away);
  const room = await lobby(server, { mode: 'bluff', count: 3 }, 4);
  await start(room);
  await until(async () => (await room.view()).phase !== 'lobby', 'the round to start');
  const own = await Promise.all(room.keys.map(key => room.view(key)));
  await gone();
  for (const index of [0, 1, 2, 3]) {
    const back = await claim(server, room, room.ids[index]);
    const view = await room.view(back.body.key);
    assert.equal(view.player.id, room.ids[index]);
    const secret = state => JSON.stringify({ ...state.party, ends: 0, now: 0 });
    assert.equal(secret(view), secret(own[index]), 'player ' + index);
  }
});

test('After Hours: the age question comes before the seat', options, async t => {
  const server = await startServer(t, away);
  const { code, host } = await server.ok('', undefined, { mode: 'punchline', category: 'mixed', format: 'choice', afterDark: true, adultConfirmed: true, count: 3, seconds: 0 }, 201);
  const path = '/' + code;
  const { key } = await server.ok(path + '/join', undefined, { name: 'Alex', adultConfirmed: true }, 201);
  const id = (await server.ok(path, key)).player.id;
  await gone();
  const refused = await server.call(path + '/rejoin', undefined, { player: id });
  assert.deepEqual([refused.status, refused.body.adultConfirmationRequired], [409, 'player']);
  assert.equal((await server.call(path, key)).status, 200, 'nothing changed');
  await gone();
  assert.equal((await server.call(path + '/rejoin', undefined, { player: id, adultConfirmed: true })).status, 201);
  assert.ok(host);
});

test('claims and the list are limited like joins', options, async t => {
  const server = await startServer(t, { ...away, JOINS_PER_ROOM_PER_MINUTE: '3' });
  const room = await lobby(server, { mode: 'classic', count: 5 }, 1);
  const statuses = [];
  for (let i = 0; i < 4; i++) statuses.push((await claim(server, room, 'nobody')).status);
  assert.deepEqual(statuses, [404, 404, 429, 429]);
  const lists = [];
  for (let i = 0; i < 4; i++) lists.push((await server.call(room.path + '/away')).status);
  assert.deepEqual(lists, [200, 200, 200, 429]);
});

test('the choice is plain, escaped, and a page of names at a time', () => {
  const escape = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
  const seats = Array.from({ length: seatsPerPage + 2 }, (_, i) => ({ id: 'id' + i, name: i ? 'Player ' + i : '<b>Zed</b>', mascot: i === 1 ? '../secret' : 'fox' }));
  const first = rejoinView({ seats }, { escape });
  assert.match(first, /Were you already playing\?/);
  assert.match(first, /I’m new here/);
  assert.equal(seatsPerPage, 8);
  assert.equal(first.match(/data-action="rejoin-pick"/g).length, seatsPerPage);
  assert.doesNotMatch(first, /<b>Zed|secret/);
  assert.match(first, /More names/);
  assert.equal(rejoinView({ seats, page: 1 }, { escape }).match(/data-action="rejoin-pick"/g).length, 2);
  assert.match(rejoinView({ seats: seats.slice(2, 3), reason: 'name' }, { escape }), /Is this you, Player 2\?/);
  assert.doesNotMatch(rejoinView({ seats: seats.slice(2, 3) }, { escape }), /More names/);
  const moved = rejoinView({ seats: [], reason: 'moved' }, { escape });
  assert.match(moved, /You carried on from another phone/);
  assert.match(moved, /button primary" data-action="rejoin-new">Join as new/);
});

test('every open game has the room code on the TV', () => {
  // app.js shows it (syncRoomSign) for the games on the stage. scripts/rejoin-browser.mjs checks each scene.
  // Symbol Dash is there in its flat version, which is the one the public site shows.
  assert.deepEqual(openGameIds.filter(mode => !onStage(mode) && mode !== 'quizrace'), []);
});
