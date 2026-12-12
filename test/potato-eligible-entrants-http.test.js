// Hot Potato: a seat that was away when the potato started cannot win it (owner's audit, 11 December 2026, P0
// item 1). See docs/HOT_POTATO_ELIGIBLE_ENTRANTS_2026-12-12.md. The audit's exact case on a real server: two
// people play a timed single potato while a third seat is away. The away seat used to finish joint first with
// zero catches and collect a win and three Game Night stars.
//
// A timed potato lasts at least a minute. Rather than wait for it, the TV's sealed copy is opened with the test
// key, its clock moved to end in a moment and sealed again (the pattern in audit-catch-up-ranks.test.js), then
// given to a new server. That also proves the locked entrants survive a sealed handover: after a restore every
// seat, the away one included, is given the reconnect grace and so looks connected.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keepRoom, openKept, sealingKey } from '../room-handover.js';
import { partySettings } from '../public/game-night.js';
import { reconnectWindow } from '../room-presence.js';
import { makeRoom, roomOn, startServer, until } from './fair-absent-helpers.js';

const secret = 'hot-potato-eligible-entrants-test-key';
const env = { ROOM_SEAL_KEY: secret, ROOM_HANDOVER_URL: '', RENDER_EXTERNAL_URL: '' };

test('on a real server: a seat away when a timed single potato starts gets no win, no first place and no stars, before or after a handover', { timeout: 120_000 }, async () => {
  const first = await startServer(env);
  let second;
  try {
    const g = await makeRoom(first, { ...partySettings('potato'), seconds: 0, potatoRounds: 1, potatoSeconds: 60 }, ['Ada', 'Bo', 'Cy']);
    const [ada, bo, cy] = g.keys;
    const streams = [g.live(ada), g.live(bo)];
    await Promise.all(streams.map(stream => stream.ready));
    // Cy joined and then put the phone down: once the reconnect grace has passed, Cy is away.
    await until(async () => (await g.state()).connected === 2, 'Cy to be away', reconnectWindow + 8000);
    assert.equal((await g.press()).status, 204);
    const started = await g.state();
    assert.equal(started.phase, 'party-potato');
    const idOf = name => started.players.find(row => row.name === name).id;
    assert.notEqual(started.party.holder.id, idOf('Cy'), 'the away seat is never handed the potato');

    // The TV's copy, with the potato due to go off just after the restore.
    const copy = (await first.call('/' + g.code + '/keep', { key: g.host })).body;
    const { room } = openKept(sealingKey(secret), copy.room, copy.faces);
    room.ends = Date.now() + 2500;
    const sealed = keepRoom(sealingKey(secret), room);
    streams.forEach(stream => stream.close());
    await first.crash();
    second = await startServer(env);
    assert.equal((await second.call('/restore', { key: g.host, body: { room: sealed.room, faces: sealed.faces } })).status, 201);
    const h = roomOn(second, g);
    const restored = await h.state();
    assert.equal(restored.connected, 3, 'after a restore everyone has the reconnect grace, Cy included');

    // Nobody touches the room: the restored clock goes off by itself (resumeTimers) and the holder is caught.
    const tv = await until(async () => { const state = await h.state(); return state.phase === 'finished' && state; }, 'the potato to go off');
    const caught = tv.party.holder.id;
    const safe = [idOf('Ada'), idOf('Bo')].find(id => id !== caught);
    assert.notEqual(caught, idOf('Cy'));
    const rank = new Map(tv.players.map(row => [row.id, row.rank]));
    assert.deepEqual([rank.get(safe), rank.get(caught), rank.get(idOf('Cy'))], [1, 2, undefined], 'only the two who played are placed');
    assert.equal(tv.players.at(-1).id, idOf('Cy'), 'the away seat is listed after the players');
    assert.equal((await h.state(cy)).rank, undefined, 'Cy\'s phone has no place either');

    const night = tv.night;
    assert.deepEqual(night.results.at(-1).winners, [safe], 'one winner: the player who was not caught');
    assert.deepEqual(night.standings.map(row => [row.id, row.stars, row.wins]).sort(), [[caught, 0, 0], [safe, 3, 1]].sort(),
      'stars for the safe player only; the away seat has no standing at all');

    // The same result settled again: a stale Next, a reconnecting phone and a fresh read change nothing.
    assert.equal((await h.press(g.host, restored)).status, 204);
    const late = h.live(cy);
    await late.ready;
    await until(() => late.last()?.phase === 'finished', 'Cy\'s phone to load the results');
    late.close();
    const again = (await h.state()).night;
    assert.deepEqual([again.standings, again.results, again.completed], [night.standings, night.results, night.completed]);
  } finally {
    await first.stop();
    await second?.stop();
  }
});
