// Hot Potato, "How to pass: Find the symbol" (owner, 22 December 2026): the holder's phone names one symbol and shows
// a grid; tapping the match passes the potato, a wrong tap covers a new grid for a moment. The server deals and checks.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceParty, expireParty, potatoFreezeMs, publicParty, rescuePotato, startParty, submitParty } from '../party-games.js';
import { setClockPaused, stopDeadline } from '../room-clock.js';
import { encodeRoom, decodeRoom } from '../room-handover.js';
import { defaultPotatoStyle, potatoGridSize, potatoStyles } from '../public/play-controls.js';
import { tileName } from '../public/race-symbols.js';

const quiet = () => {};
function table(t, size = 4, more = {}) {
  const keys = Array.from({ length: size }, (_, i) => 'k' + i);
  const room = { mode: 'potato', host: 'tv', index: 0, game: 1, count: 1, potatoSeconds: 300, potatoStyle: 'symbols', seen: new Set(),
    players: new Map(keys.map((key, i) => [key, { id: 'id-' + i, name: 'Player ' + (i + 1), score: 0 }])),
    lastSeen: new Map(keys.map(key => [key, Date.now()])), liveConnections: new Map(), ...more };
  t.after(() => stopDeadline(room));
  startParty(room, quiet);
  return { room, keys };
}
const tap = (room, option, more = {}) => submitParty(room, more.key ?? room.party.holder, { game: 1, index: 0, action: 'answer', step: room.party.step, option, ...more }, quiet);
// What a player does: look for the target among the tiles on their own phone. Nothing else says where it is.
const find = room => { const { target, tiles } = publicParty(room, room.party.holder).symbols; return tiles.indexOf(target); };
const thaw = room => { room.party.frozenUntil = Date.now() - 1; };

test('questions stay the way to pass unless the host picks symbols, and a room without the field asks questions', t => {
  assert.equal(defaultPotatoStyle, 'questions');
  assert.deepEqual(potatoStyles.map(([id]) => id), ['questions', 'symbols']);
  for (const potatoStyle of [undefined, 'questions']) {
    const { room } = table(t, 3, { potatoStyle });
    const phone = publicParty(room, room.party.holder);
    assert.ok(phone.question.prompt && phone.question.options.length);
    assert.equal(phone.symbols, undefined);
    assert.equal(phone.frozenFor, undefined);
    assert.equal(submitParty(room, room.party.holder, { game: 1, index: 0, action: 'skip', step: room.party.step }, quiet)[0], 204, 'a question can still be skipped');
    assert.equal(room.party.frozenUntil, undefined, 'and is never frozen');
  }
});

test('only the holder gets the grid, with the symbol to find and never which square it is', t => {
  const { room, keys } = table(t);
  const holder = room.party.holder;
  const phone = publicParty(room, holder);
  assert.deepEqual(Object.keys(phone.symbols).sort(), ['target', 'tiles']);
  assert.equal(phone.symbols.tiles.length, 6);
  assert.equal(new Set(phone.symbols.tiles).size, 6);
  assert.equal(phone.symbols.tiles.filter(tile => tile === phone.symbols.target).length, 1);
  assert.equal(phone.question, undefined);
  assert.doesNotMatch(JSON.stringify(phone), /"correct"/);
  for (const key of ['tv', ...keys.filter(other => other !== holder)]) {
    const view = JSON.stringify(publicParty(room, key));
    assert.doesNotMatch(view, /shape:|num:|let:|"tiles"|"target"|"correct"/, key + ' learns nothing about the grid');
    assert.doesNotMatch(view, /frozenFor/);
  }
  assert.ok(phone.symbols.tiles.every(tile => tileName(tile) !== 'symbol'), 'every tile has a drawing and a name');
});

test('the match passes the potato, the grid grows with the passes, and the same symbol is never asked twice running', t => {
  assert.deepEqual([0, 3, 4, 9, 10, 40].map(potatoGridSize), [6, 6, 9, 9, 12, 12]);
  const { room } = table(t);
  let previous, step = room.party.step;
  for (let passes = 0; passes < 24; passes++) {
    const holder = room.party.holder;
    const { target, tiles } = publicParty(room, holder).symbols;
    assert.equal(tiles.length, potatoGridSize(passes));
    assert.notEqual(target, previous);
    previous = target;
    assert.deepEqual(tap(room, find(room)), [204]);
    assert.notEqual(room.party.holder, holder);
    assert.equal(room.party.passes, passes + 1);
    assert.deepEqual(room.party.last, { id: room.players.get(holder).id, result: 'pass' });
    assert.equal(room.party.step, ++step);
    assert.equal(publicParty(room, room.party.holder).frozenFor, 0, 'the next holder starts straight away');
  }
});

test('a wrong tap keeps the potato, deals a new grid and is refused again until the freeze has passed', t => {
  const { room } = table(t);
  const holder = room.party.holder;
  const before = publicParty(room, holder).symbols;
  assert.deepEqual(tap(room, (find(room) + 1) % 6), [204]);
  assert.equal(room.party.holder, holder);
  assert.equal(room.party.passes, 0);
  assert.equal(room.party.last.result, 'miss');
  const frozen = publicParty(room, holder);
  assert.notEqual(frozen.symbols.target, before.target);
  assert.ok(frozen.frozenFor > potatoFreezeMs - 200 && frozen.frozenFor <= potatoFreezeMs);
  // The right square, tapped too soon, changes nothing: not the holder, the grid or the end of the freeze.
  const until = room.party.frozenUntil;
  const [status, message] = tap(room, find(room));
  assert.equal(status, 409);
  assert.match(message, /Wait a moment/);
  assert.equal(room.party.holder, holder);
  assert.equal(room.party.frozenUntil, until);
  assert.deepEqual(publicParty(room, holder).symbols, frozen.symbols);
  thaw(room);
  assert.equal(publicParty(room, holder).frozenFor, 0);
  assert.deepEqual(tap(room, find(room)), [204]);
  assert.notEqual(room.party.holder, holder);
  assert.equal(room.party.frozenUntil, undefined);
});

test('somebody else, an old grid, a square that is not there, a skip and a paused clock are all refused', t => {
  const { room, keys } = table(t);
  const other = keys.find(key => key !== room.party.holder);
  assert.equal(tap(room, find(room), { key: other })[0], 409);
  assert.equal(tap(room, find(room), { step: room.party.step - 1 })[0], 409);
  for (const option of [-1, 6, 1.5, '0', undefined]) assert.equal(tap(room, option)[0], 400);
  assert.equal(tap(room, undefined, { action: 'skip' })[0], 400);
  setClockPaused(room, true);
  assert.equal(tap(room, find(room))[0], 409);
  setClockPaused(room, false);
  assert.deepEqual([room.party.step, room.party.passes, room.party.last], [1, 0, undefined], 'nothing above moved the game on');
  assert.deepEqual(tap(room, find(room)), [204]);
});

test('with nobody else connected the holder keeps the potato, unfrozen, and plays on', t => {
  const { room, keys } = table(t, 2);
  const holder = room.party.holder;
  room.lastSeen.set(keys.find(key => key !== holder), 0);
  assert.deepEqual(tap(room, find(room)), [204]);
  assert.equal(room.party.holder, holder);
  assert.equal(room.party.last.result, 'alone');
  assert.equal(publicParty(room, holder).frozenFor, 0);
});

test('covering for a holder who has gone gives someone else a fresh grid with no freeze', t => {
  const { room } = table(t, 3);
  const gone = room.party.holder;
  tap(room, (find(room) + 1) % 6);
  const grid = publicParty(room, gone).symbols;
  room.lastSeen.set(gone, 0);
  assert.equal(publicParty(room, 'tv').canRescue, true);
  assert.deepEqual(rescuePotato(room, quiet), [204]);
  const next = publicParty(room, room.party.holder);
  assert.notEqual(room.party.holder, gone);
  assert.notEqual(next.symbols.target, grid.target);
  assert.equal(next.frozenFor, 0);
  assert.equal(publicParty(room, gone).symbols, undefined);
});

test('each potato starts small again and counts one catch, and untimed practice never counts one', t => {
  const { room } = table(t, 3, { count: 3 });
  for (let i = 0; i < 5; i++) tap(room, find(room));
  assert.equal(publicParty(room, room.party.holder).symbols.tiles.length, 9);
  room.ends = Date.now() - 1;
  expireParty(room, quiet);
  assert.equal(room.phase, 'potato-break');
  assert.equal(publicParty(room, room.party.holder).symbols, undefined, 'the grid goes with the potato');
  assert.equal(tap(room, 0)[0], 409);
  advanceParty(room, quiet);
  assert.equal(publicParty(room, room.party.holder).symbols.tiles.length, 6);
  assert.equal([...room.party.catches.values()].reduce((sum, n) => sum + n, 0), 1);

  const practice = table(t, 3, { potatoSeconds: 0 }).room;
  assert.equal(practice.ends, 0);
  assert.deepEqual(tap(practice, find(practice)), [204]);
  advanceParty(practice, quiet);
  assert.equal(practice.phase, 'finished');
  assert.equal(practice.party.catches.size, 0);
});

test('a room handed to a new server keeps the grid, the freeze and the way to pass', t => {
  const { room } = table(t);
  for (let i = 0; i < 4; i++) tap(room, find(room));
  tap(room, (find(room) + 1) % 9);
  const holder = room.party.holder, before = publicParty(room, holder);
  const sealed = encodeRoom(room), back = decodeRoom(sealed.data, sealed.images);
  t.after(() => stopDeadline(back));
  back.liveConnections = new Map();
  back.lastSeen = new Map([...back.players.keys()].map(key => [key, Date.now()]));
  assert.equal(back.potatoStyle, 'symbols');
  assert.equal(back.party.holder, holder);
  assert.deepEqual(publicParty(back, holder).symbols, before.symbols);
  assert.ok(publicParty(back, holder).frozenFor > 0);
  assert.equal(tap(back, find(back))[0], 409);
  thaw(back);
  assert.deepEqual(tap(back, find(back)), [204]);
});
