// Catch Up and a phone asleep when the sides were picked (owner, 5 December 2026): that player joins a side as
// soon as their phone connects. The smaller side; if equal, the side behind on score; then either at random.
// Sides do not rebalance when someone leaves. See docs/FAIR_TO_ABSENT_PLAYERS_2026-12-05.md.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { catchUpSideFor, seatCatchUpArrival } from '../catch-up.js';
import { reconnectWindow } from '../room-presence.js';
import { makeRoom, startServer, until } from './fair-absent-helpers.js';

function catchRoom(sides, players, extra = {}) {
  return { mode: 'catchup', phase: 'catch-ready', players: new Map(players.map(key => [key, { id: 'id-' + key, name: key, score: 0 }])),
    party: { type: 'catchup', sides: sides.map((keys, id) => ({ id, keys: [...keys] })), wins: [0, 0], right: [0, 0], ...extra } };
}

describe('Catch Up side for a late phone', () => {
  test('the smaller side first', () => {
    const room = catchRoom([['a', 'b'], ['c']], ['a', 'b', 'c', 'd']);
    assert.equal(catchUpSideFor(room, room.party).id, 1);
    assert.equal(seatCatchUpArrival(room, 'd', () => {}), true);
    assert.deepEqual(room.party.sides.map(side => side.keys), [['a', 'b'], ['c', 'd']]);
    assert.equal(seatCatchUpArrival(room, 'd', () => {}), false, 'seated once only');
  });

  test('equal sides: the side behind on rounds won, then on right answers; members who left the room are not counted', () => {
    const behindOnRounds = catchRoom([['a'], ['b']], ['a', 'b', 'c'], { wins: [1, 0], right: [0, 9] });
    assert.equal(catchUpSideFor(behindOnRounds, behindOnRounds.party).id, 1);
    const behindOnAnswers = catchRoom([['a'], ['b']], ['a', 'b', 'c'], { wins: [1, 1], right: [3, 7] });
    assert.equal(catchUpSideFor(behindOnAnswers, behindOnAnswers.party).id, 0);
    // 'x' has left the room for good: side 0 really has one member, so the sides are level.
    const level = catchRoom([['a', 'x'], ['b']], ['a', 'b', 'c'], { wins: [0, 1] });
    assert.equal(catchUpSideFor(level, level.party).id, 0);
  });

  test('fully level: either side, at random', () => {
    const seen = new Set();
    for (let run = 0; run < 60; run++) {
      const room = catchRoom([['a'], ['b']], ['a', 'b', 'c']);
      seen.add(catchUpSideFor(room, room.party).id);
    }
    assert.deepEqual([...seen].sort(), [0, 1]);
  });

  test('only seated players, only during the game; a waiting player and a finished game are left alone', () => {
    const room = catchRoom([['a'], ['b']], ['a', 'b']);
    assert.equal(seatCatchUpArrival(room, 'late', () => {}), false, 'not seated: waits for the next game');
    room.phase = 'finished';
    room.players.set('c', { id: 'id-c' });
    assert.equal(seatCatchUpArrival(room, 'c', () => {}), false);
  });

  test('sides never rebalance when someone leaves', () => {
    const room = catchRoom([['a', 'b'], ['c', 'd']], ['a', 'b', 'c', 'd']);
    room.players.delete('c');
    assert.equal(seatCatchUpArrival(room, 'a', () => {}), false);
    assert.deepEqual(room.party.sides.map(side => side.keys), [['a', 'b'], ['c', 'd']]);
  });
});

test('on a real server: a phone asleep at the pick joins the smaller side when it connects, and can answer for it', { timeout: 120_000 }, async () => {
  const server = await startServer({ CATCH_UP_SECONDS: '5' });
  try {
    const g = await makeRoom(server, { mode: 'catchup', category: 'mixed', count: 1, seconds: 0 }, ['Ada', 'Bo', 'Cy', 'Di']);
    const [ada, bo, cy, di] = g.keys;
    const streams = [g.live(ada), g.live(bo), g.live(cy)];
    await Promise.all(streams.map(stream => stream.ready));
    // Di's phone is asleep: nothing from it for longer than the grace, so the sides are picked without Di.
    await until(async () => (await g.state()).connected === 3, 'Di to count as asleep', reconnectWindow + 9000);
    assert.equal((await g.press()).status, 204);
    const picked = (await g.state()).party;
    assert.deepEqual(picked.sides.map(side => side.members.length).sort(), [1, 2]);
    const smaller = picked.sides.find(side => side.members.length === 1).id;
    // Di's phone wakes: its first request seats Di on the smaller side, and every screen is told.
    const mine = (await g.state(di)).party;
    assert.equal(mine.side, smaller);
    const tv = (await g.state()).party;
    assert.deepEqual(tv.sides.map(side => side.members.length), [2, 2]);
    assert.ok(tv.sides[smaller].members.some(member => member.name === 'Di'));
    // Di can answer for that side when it is their turn.
    assert.equal((await g.press()).status, 204);
    const leg = await g.state(di);
    assert.equal(leg.phase, 'catch-leg');
    const turn = leg.party.turn;
    if (turn === smaller) assert.equal((await g.party(di, { action: 'answer', step: leg.party.step, option: 0 }, leg)).status, 204);
    else assert.equal((await g.party(di, { action: 'answer', step: leg.party.step, option: 0 }, leg)).status, 403, 'the other side\'s turn');
    streams.forEach(stream => stream.close());
  } finally { await server.stop(); }
});
