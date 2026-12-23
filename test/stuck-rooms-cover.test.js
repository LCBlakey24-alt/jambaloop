// Stuck rooms, item 1 (owner, 5 December 2026): the captain covers the steps that are normally the TV's alone,
// but only while the TV is away, meaning its live stream has been closed for longer than the reconnect grace.
// Every covered request goes through the TV's own legality, retry and freshness checks. While the TV is there
// (or inside its grace) the captain is refused, and once it returns the TV is in charge again.
// The record is docs/STUCK_ROOMS_2026-12-05.md.
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { test } from 'node:test';
import { reconnectWindow } from '../room-presence.js';
import { assertNoSecrets, lobby, openLive, start, startServer, until } from './stuck-rooms-helpers.js';

let sequence = 0;
const tokens = (state, table = state.bank ?? state.cardTable) =>
  ({ game: state.game, gameId: table.gameId, turnId: table.turnId, revision: table.revision, actionId: 'stuck-' + (++sequence) });

/** Start a room again until the seat chosen at random is not the captain's (that seat goes quiet in the test). */
async function startWithAbsent(server, settings, count, absentOf, prepare = async () => {}) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const room = await lobby(server, settings, count);
    await start(room);
    await prepare(room);
    const id = absentOf(await room.view(), room);
    const absent = room.keyOf(id);
    if (absent && absent !== room.captain) return { room, absent: [absent] };
  }
  assert.fail('could not seat someone other than the captain in the absent seat');
}

// Each scene: a room at a step only the TV may move, the phones that go quiet, the cover the captain is
// offered once the TV has gone, and the covered request itself (sent by `key`).
const scenes = {
  bank: {
    setup: server => startWithAbsent(server, { mode: 'bank', count: 1, playStyle: 'individual' }, 3,
      state => state.bank.currentPlayerId).then(fixKeys),
    cover: 'bank-pass',
    act: async (room, key) => room.server.call(room.path + '/bank-pass', key, { ...tokens(await room.view(key)), confirm: true }),
    moved: (before, after) => after.bank.revision > before.bank.revision && after.phase === 'bank-result',
  },
  relicriot: {
    setup: server => startWithAbsent(server, { mode: 'relicriot', count: 1, playStyle: 'individual' }, 3,
      state => state.cardTable.currentPlayerId, async room => {
        const pick = (await room.view()).cardTable;
        await room.server.ok(room.path + '/card-table', room.host, { game: 1, gameId: pick.gameId, turnId: pick.turnId, revision: pick.revision, actionId: 'deal-' + (++sequence), type: 'deal' });
      }).then(fixKeys),
    cover: 'card-pass',
    act: async (room, key) => room.server.call(room.path + '/card-table-pass', key, { ...tokens(await room.view(key)), type: 'pass', confirm: true }),
    moved: (before, after) => after.cardTable.revision > before.cardTable.revision && after.cardTable.currentPlayerId !== before.cardTable.currentPlayerId,
  },
  colourcircuit: {
    setup: server => startWithAbsent(server, { mode: 'colourcircuit', count: 1, playStyle: 'individual' }, 3,
      state => state.cardTable.currentPlayerId).then(fixKeys),
    cover: 'card-pass',
    act: async (room, key) => room.server.call(room.path + '/card-table-pass', key, { ...tokens(await room.view(key)), type: 'pass', confirm: true }),
    moved: (before, after) => after.cardTable.revision > before.cardTable.revision && after.cardTable.currentPlayerId !== before.cardTable.currentPlayerId,
  },
  board: {
    // The quiet player joins first, so theirs is the first piece to roll; the TV makes someone else captain.
    setup: async server => {
      const room = await lobby(server, { mode: 'board', count: 12, playStyle: 'individual' }, 3, { captainIndex: 1 });
      await start(room);
      return { room, absent: [room.keys[0]] };
    },
    cover: 'board-roll',
    act: async (room, key) => { const s = await room.view(key); return room.server.call(room.path + '/roll', key, { game: s.game, index: s.index }); },
    moved: (before, after) => before.phase === 'ready' && after.phase === 'rolling',
  },
  gridgambit: {
    setup: server => startWithAbsent(server, { mode: 'gridgambit', count: 36 }, 3, state => state.party.active.id).then(fixKeys),
    cover: 'grid-skip',
    act: async (room, key) => { const s = await room.view(key); return room.server.call(room.path + '/party', key, { action: 'skip', game: s.game, index: s.index, turn: s.party.turn, tile: s.party.selected?.id, confirm: false }); },
    moved: (before, after) => after.party.turn === before.party.turn + 1,
  },
  potato: {
    setup: server => startWithAbsent(server, { mode: 'potato', count: 5 }, 3, state => state.party.holder.id).then(fixKeys),
    cover: 'potato-rescue',
    act: async (room, key) => { const s = await room.view(key); return room.server.call(room.path + '/potato-rescue', key, { game: s.game, step: s.party.step }); },
    moved: (before, after) => after.party.step === before.party.step + 1 && after.party.rescues === 1,
  },
  'tracks-vote': {
    // Nobody votes: a connected player who never chooses would hold the card vote for ever.
    setup: async server => {
      const room = await lobby(server, { mode: 'tracks', format: 'mixed', count: 3, playStyle: 'teams', teamCount: 2 }, 4);
      await start(room);
      const s = await room.view();
      assert.equal(s.phase, 'party-teams');
      await room.server.ok(room.path + '/advance', room.host, { game: s.game, phase: s.phase, index: s.index, clockVersion: s.clockVersion });
      return { room, absent: [] };
    },
    cover: 'advance',
    act: async (room, key) => { const s = await room.view(key); return room.server.call(room.path + '/advance', key, { game: s.game, phase: s.phase, index: s.index, clockVersion: s.clockVersion }); },
    moved: (before, after) => before.phase === 'party-build' && after.phase === 'party-placed',
  },
  'tracks-verdict': {
    // The quiet player joins first and so drives the first trolley; the TV lays all six cards.
    setup: async server => {
      const room = await lobby(server, { mode: 'tracks', format: 'mixed', count: 3, playStyle: 'teams', teamCount: 2 }, 4, { captainIndex: 1 });
      await start(room);
      for (let step = 0; step < 10; step++) { // the teams, then three times: close the vote, Track A's prompt, Track B's
        const s = await room.view();
        await room.server.ok(room.path + '/advance', room.host, { game: s.game, phase: s.phase, index: s.index, clockVersion: s.clockVersion });
      }
      assert.equal((await room.view()).phase, 'party-judge');
      return { room, absent: [room.keys[0]] };
    },
    cover: 'fork-verdict',
    act: async (room, key) => { const s = await room.view(key); return room.server.call(room.path + '/party', key, { action: 'judge', game: s.game, index: s.index, track: 0 }); },
    moved: (before, after) => before.phase === 'party-judge' && after.phase === 'party-reveal',
  },
  debate: {
    // The TV pauses the first speech and then goes away: the captain's first cover is to resume it.
    setup: async server => {
      const room = await lobby(server, { mode: 'debate', count: 1 }, 4);
      await start(room);
      const s = await room.view();
      await room.server.ok(room.path + '/pause', room.host, { game: s.game, index: s.index, phase: s.phase, clockVersion: s.clockVersion, paused: true });
      return { room, absent: [] };
    },
    cover: 'resume',
    act: async (room, key) => { const s = await room.view(key); return room.server.call(room.path + '/pause', key, { game: s.game, index: s.index, phase: s.phase, clockVersion: s.clockVersion, paused: false }); },
    moved: (before, after) => Boolean(before.pausedAt) && !after.pausedAt && after.phase === 'debate-first',
  },
};

// The random seat is a public id; turn it into that phone's key.
function fixKeys({ room, absent }) {
  return { room, absent: absent.map(entry => room.keys.includes(entry) ? entry : room.keyOf(entry)) };
}

test('the captain covers each TV-only step only once the TV has been gone past the grace, with the TV\'s own checks', { timeout: 180_000 }, async t => {
  const server = await startServer(t);
  const rooms = {};
  for (const [name, scene] of Object.entries(scenes)) {
    const { room, absent } = await scene.setup(server);
    room.absent = absent;
    room.tv = openLive(t, server, room.code, room.host);
    room.phones = new Map(room.keys.filter(key => !absent.includes(key)).map(key => [key, openLive(t, server, room.code, key)]));
    room.other = room.keys.find(key => key !== room.captain && !absent.includes(key));
    rooms[name] = room;
  }
  for (const room of Object.values(rooms)) {
    assert.equal(await room.tv.ready, 200);
    for (const phone of room.phones.values()) assert.equal(await phone.ready, 200);
  }
  // The quiet phones run out their reconnect grace while the TV is still connected.
  await pause(reconnectWindow + 1000);
  for (const [name, room] of Object.entries(rooms)) {
    const state = await room.view(room.captain);
    assert.equal(state.tvGone, undefined, name + ': the TV is connected');
    assert.equal(state.captainCover, undefined, name + ': nothing to cover while the TV is here');
    const refused = await scenes[name].act(room, room.captain);
    assert.equal(refused.status, 403, name + ': the captain cannot act while the TV is connected: ' + JSON.stringify(refused.body));
  }
  // The TV goes away. Inside its own reconnect grace the captain is still refused.
  for (const room of Object.values(rooms)) room.tv.close();
  await pause(300);
  for (const [name, room] of Object.entries(rooms)) {
    assert.equal((await scenes[name].act(room, room.captain)).status, 403, name + ': not inside the TV\'s grace');
    assert.equal((await room.view(room.captain)).captainCover, undefined, name);
  }
  await pause(reconnectWindow + 500);
  for (const [name, room] of Object.entries(rooms)) {
    const scene = scenes[name];
    const before = await room.view(room.captain);
    assert.equal(before.tvGone, true, name + ': the captain is told the TV has gone');
    assert.equal(before.captainCover?.kind, scene.cover, name + ': ' + JSON.stringify(before.captainCover));
    assert.ok(before.captainCover.label, name + ': the cover has one clear label');
    // Another phone is never offered the cover and cannot make the request.
    const other = await room.view(room.other);
    assert.equal(other.captainCover, undefined, name);
    assert.equal(other.tvGone, undefined, name);
    assert.equal((await scene.act(room, room.other)).status, 403, name + ': only the captain covers');
    // The captain's covered request lands once.
    const result = await scene.act(room, room.captain);
    assert.equal(result.status, 204, name + ': ' + JSON.stringify(result.body));
    const after = await room.view(room.captain);
    assert.ok(scene.moved(before, after), name + ': the covered step moved on');
    assertNoSecrets(after, name + ' captain view');
    assertNoSecrets(await room.view(room.other), name + ' other phone');
  }
  // Repeats and stale requests: a retried pass is acknowledged and changes nothing; a request for a turn that has
  // moved on is refused or ignored.
  {
    const room = rooms.bank;
    const state = await room.view(room.captain);
    const stale = { game: state.game, gameId: state.bank.gameId, turnId: 'old-turn', revision: state.bank.revision - 1, actionId: 'stale-1', confirm: true };
    assert.equal((await server.call(room.path + '/bank-pass', room.captain, stale)).status, 409, 'bank: a stale pass is refused');
    assert.equal((await room.view(room.captain)).bank.revision, state.bank.revision, 'and changes nothing');
  }
  for (const name of ['relicriot', 'colourcircuit']) {
    const room = rooms[name];
    const state = await room.view(room.captain);
    // Play has moved to a connected player: the same request is no longer a legal pass.
    const again = await scenes[name].act(room, room.captain);
    assert.notEqual(again.status, 204, name + ': no pass for a connected player');
    assert.equal((await room.view(room.captain)).cardTable.revision, state.cardTable.revision, name + ': nothing changed');
  }
  {
    const room = rooms.board;
    const state = await room.view(room.captain);
    const late = await server.call(room.path + '/roll', room.captain, { game: state.game, index: state.index - 1 });
    assert.equal(late.status, 204, 'board: an old roll is ignored');
    assert.equal((await room.view(room.captain)).motion.die, state.motion.die, 'board: and rolls nothing');
  }
  {
    const room = rooms['tracks-vote'];
    const state = await room.view(room.captain);
    const late = await server.call(room.path + '/advance', room.captain, { game: state.game, phase: 'party-build', index: state.index });
    assert.equal(late.status, 204, 'tracks: a second close is ignored');
    assert.equal((await room.view(room.captain)).phase, 'party-placed', 'tracks: and moves nothing');
  }
  {
    const room = rooms['tracks-verdict'];
    assert.equal((await scenes['tracks-verdict'].act(room, room.captain)).status, 409, 'tracks: one verdict only');
  }
  {
    // Floor Time: after resuming, the next covered step is the speech itself, then the ballot.
    const room = rooms.debate;
    const state = await room.view(room.captain);
    assert.equal(state.captainCover?.kind, 'advance');
    assert.equal(state.captainCover.label, 'Next speaker');
    const body = { game: state.game, phase: state.phase, index: state.index, clockVersion: state.clockVersion };
    const both = await Promise.all([server.call(room.path + '/advance', room.captain, body), server.call(room.path + '/advance', room.captain, body)]);
    assert.deepEqual(both.map(entry => entry.status), [204, 204]);
    assert.equal((await room.view(room.captain)).phase, 'debate-second', 'a double press moves one speech');
  }
  // The TV comes back: it is in charge again at once, and its own view holds no private pile.
  for (const [name, room] of Object.entries(rooms)) {
    room.tv = openLive(t, server, room.code, room.host);
    assert.equal(await room.tv.ready, 200);
    await until(() => room.tv.lines.length > 0, name + ': the TV to be sent the room');
    const state = await room.view(room.captain);
    assert.equal(state.tvGone, undefined, name + ': the TV is back');
    assert.equal(state.captainCover, undefined, name);
    const tv = await room.view();
    assertNoSecrets(tv, name + ' TV view');
    if (tv.cardTable) assert.ok(!tv.cardTable.hand?.length, name + ': the TV holds no hand');
    if (name === 'gridgambit' || name === 'potato') assert.equal(tv.party.question?.correct, undefined, name + ': no answer key');
  }
  // Floor Time: with the TV back, the captain cannot open the ballot.
  {
    const room = rooms.debate;
    const state = await room.view(room.captain);
    assert.equal((await server.call(room.path + '/advance', room.captain, { game: state.game, phase: state.phase, index: state.index, clockVersion: state.clockVersion })).status, 403);
  }
});

test('a covered step survives a sealed handover: the restored room gives the TV its grace, then the captain covers on the new server', { timeout: 150_000 }, async t => {
  const first = await startServer(t);
  const { room, absent } = fixKeys(await startWithAbsent(first, { mode: 'bank', count: 1, playStyle: 'individual' }, 3, state => state.bank.currentPlayerId));
  const tv = openLive(t, first, room.code, room.host);
  assert.equal(await tv.ready, 200);
  const phones = room.keys.filter(key => !absent.includes(key)).map(key => openLive(t, first, room.code, key));
  for (const phone of phones) await phone.ready;
  tv.close();
  await pause(reconnectWindow + 1000);
  // Mid-covered-step: the captain is offered the pass on the old server. The TV's last copy is taken now.
  assert.equal((await room.view(room.captain)).captainCover?.kind, 'bank-pass');
  const copy = await first.ok(room.path + '/keep', room.host);
  const before = await room.view(room.captain);
  await first.stop();
  const second = await startServer(t);
  const restoredAt = Date.now();
  assert.equal((await second.call('/restore', room.host, { room: copy.room, faces: copy.faces })).status, 201);
  room.server = second;
  room.view = key => second.ok(room.path, key);
  // The TV that brought the room back is in charge: no cover while it reconnects, and the pass is refused.
  const restored = await room.view(room.captain);
  assert.equal(restored.captainCover, undefined, 'the restoring TV has its grace');
  assert.equal(restored.bank.turnId, before.bank.turnId, 'the same turn');
  assert.equal(restored.bank.revision, before.bank.revision, 'and the same private deck position');
  assert.equal((await second.call(room.path + '/bank-pass', room.captain, { ...tokens(restored), confirm: true })).status, 403);
  // The phones reconnect to the new server; the TV does not come back.
  for (const key of room.keys.filter(key => !absent.includes(key))) openLive(t, second, room.code, key);
  await pause(Math.max(0, restoredAt + 30_000 + reconnectWindow + 800 - Date.now()));
  const later = await room.view(room.captain);
  assert.equal(later.captainCover?.kind, 'bank-pass', 'after the restore grace the captain covers on the new server');
  const pass = { ...tokens(later), confirm: true };
  assert.equal((await second.call(room.path + '/bank-pass', room.captain, pass)).status, 204);
  assert.equal((await second.call(room.path + '/bank-pass', room.captain, pass)).status, 204, 'a retried pass is acknowledged');
  const after = await room.view(room.captain);
  assert.equal(after.bank.revision, later.bank.revision + 1, 'and lands once');
  assertNoSecrets(after, 'captain view after the handover');
});
