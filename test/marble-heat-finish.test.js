// The heat ends a short, visible countdown after the winner (17 December 2026). Marbles still rolling at the
// cut-off are placed below every finisher by how far they had got; finishers, and the winner, are exactly what
// they would have been with every marble allowed to finish. The record is docs/MARBLE_HEAT_FINISH_2026-12-17.md.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceHeat, courseIds, createHeatWorld, heatClock, heatCutoffAfterMs, marbles, seededRandom, standings, stepMs,
} from '../public/marble-preview/heat.js';
import {marbleAction, marbleSnapshot, marbleWinners, newMarbleRoom} from '../marble-room.js';

const allIds = marbles.map(marble => marble.id);
const order = rows => rows.map(row => [row.id, row.finished ? row.finish : null]);
const cutoffOf = first => Math.ceil((first + heatCutoffAfterMs) / stepMs - 1e-9) * stepMs;

/** Run a heat to its end; returns the final rows and its clock. */
function finish(world) {
  const rows = standings(world.racers, 400000);
  return {rows, clock:heatClock(world.racers)};
}

test('the cut-off is fifteen seconds after the winner, on a whole physics tick', () => {
  assert.equal(heatCutoffAfterMs, 15000);
  const world = createHeatWorld(seededRandom(11), allIds, 'switchback');
  assert.deepEqual(heatClock(world.racers), {cutoffMs:null, endMs:null}, 'no cut-off before anyone finishes');
  const {rows, clock} = finish(world);
  const first = rows[0].finish;
  assert.equal(clock.cutoffMs, cutoffOf(first));
  assert.ok(clock.cutoffMs >= first + heatCutoffAfterMs && clock.cutoffMs < first + heatCutoffAfterMs + stepMs);
  assert.ok(Number.isInteger(Math.round(clock.cutoffMs / stepMs * 1e6) / 1e6));
  assert.equal(world.tick * stepMs, clock.cutoffMs, 'the world stops exactly at the cut-off instant');
  assert.ok(rows.filter(row => row.finished).every(row => row.finish <= clock.cutoffMs));
});

test('across many seeds, courses and field sizes: the winner and every finisher are unchanged; the rest are placed by distance at the cut-off', () => {
  let stragglers = 0, early = 0;
  for (const course of courseIds) {
    for (let seed = 1; seed <= 8; seed++) {
      const random = seededRandom(seed * 7919);
      const size = [12, 6, 3, 2][seed % 4];
      const ids = allIds.slice(seed % 4, (seed % 4) + size);
      const cut = createHeatWorld(seededRandom(seed * 7919), ids, course);
      const full = createHeatWorld(random, ids, course, {cutoffAfterMs:null});
      const {rows, clock} = finish(cut);
      const reference = standings(full.racers, 400000);
      assert.ok(reference.every(row => row.finished));
      const crossed = reference.filter(row => row.finish <= clock.cutoffMs);
      const finished = rows.filter(row => row.finished);
      assert.deepEqual(order(finished), order(crossed), course + ' seed ' + seed + ': the same finishers, times and order');
      assert.deepEqual(marbleWinners(rows), marbleWinners(reference), 'the same winner');
      assert.deepEqual(rows.slice(0, finished.length), finished, 'finishers are placed above every marble still rolling');
      if (finished.length === rows.length) {
        early++;
        assert.equal(clock.endMs, Math.max(...finished.map(row => row.finish)), 'everyone in before the cut-off: the heat ends at the last finish');
        continue;
      }
      stragglers += rows.length - finished.length;
      assert.equal(clock.endMs, clock.cutoffMs);
      // Distance at the cut-off instant, from the uncut world, with the slot as the tie-break.
      const atCutoff = createHeatWorld(seededRandom(seed * 7919), ids, course, {cutoffAfterMs:null});
      const snapshot = standings(atCutoff.racers, clock.cutoffMs).filter(row => !row.finished);
      assert.deepEqual(rows.slice(finished.length).map(row => [row.id, row.progress]), snapshot.map(row => [row.id, row.progress]),
        course + ' seed ' + seed + ': the rest by how far they had got');
      for (let i = finished.length + 1; i < rows.length; i++) {
        const [a, b] = [rows[i - 1], rows[i]];
        assert.ok(a.progress > b.progress || (a.progress === b.progress && a.slot < b.slot));
      }
    }
  }
  assert.ok(stragglers > 20, 'the cut-off placed marbles still rolling');
  assert.ok(early > 0, 'and some small heats finished before it');
});

test('a late joiner, a reconnect gap or a different frame rate reach the same end and order', () => {
  const ids = allIds;
  const once = finish(createHeatWorld(seededRandom(29), ids, 'cascade'));
  for (const stride of [16, 160, 2500, 33333]) {
    const world = createHeatWorld(seededRandom(29), ids, 'cascade');
    for (let t = 0; t < 200000; t += stride) standings(world.racers, t);
    const again = finish(world);
    assert.deepEqual(again.clock, once.clock);
    assert.deepEqual(order(again.rows), order(once.rows));
    assert.deepEqual(again.rows.map(row => row.progress), once.rows.map(row => row.progress));
  }
  // Looking far beyond the end changes nothing.
  const world = createHeatWorld(seededRandom(29), ids, 'cascade');
  advanceHeat(world.racers, 10_000_000);
  assert.deepEqual(order(standings(world.racers, 20_000_000)), order(once.rows));
});

test('a dead heat: tied winners share first, and the cut-off counts from their shared time', () => {
  const world = createHeatWorld(seededRandom(5), [0, 1, 2, 3], 'switchback');
  // Two marbles cross together at 1 s (set by hand; the rule only reads the finish times).
  for (const body of world.bodies.slice(0, 2)) body.finish = 1000;
  const {rows, clock} = finish(world);
  assert.equal(clock.cutoffMs, cutoffOf(1000));
  assert.equal(clock.endMs, clock.cutoffMs);
  assert.deepEqual(marbleWinners(rows).sort(), [world.racers[0].id, world.racers[1].id].sort());
  assert.deepEqual(rows.slice(0, 2).map(row => row.slot), [0, 1], 'a tie is broken by slot, as before');
  assert.ok(rows.slice(2).every(row => !row.finished));
});

test('a heat with no cut-off (a world from before it existed) still runs every marble to the line', () => {
  const world = createHeatWorld(seededRandom(3), allIds, 'whirlpool');
  delete world.cutoffAfterMs; // as decoded from an older sealed copy
  const {rows, clock} = finish(world);
  assert.ok(rows.every(row => row.finished));
  assert.equal(clock.cutoffMs, null);
  assert.equal(clock.endMs, Math.max(...rows.map(row => row.finish)));
});

// The room: the end is decided from the heat, never from one screen's clock.
const everyoneHere = {get:() => ({destroyed:false, writableEnded:false})};
function room(seed) {
  const players = new Map(allIds.map(id => ['p' + id, {name:'P' + id}]));
  const table = {code:'654321', host:'tv', captain:'p0', players, lastSeen:new Map(), liveConnections:everyoneHere, marble:newMarbleRoom(3)};
  for (const id of allIds) marbleAction(table, 'p' + id, 'pick', {heat:3, id}, 0);
  assert.equal(marbleAction(table, 'tv', 'start', {heat:3}, 0, seededRandom(seed)), undefined);
  return table;
}

test('the room counts down from the winner, ends at the cut-off, and every viewer sees the same result', () => {
  const table = room(77);
  let winnerAt = null, seenCountdown = false;
  for (let ms = 0; ms <= 200000; ms += 250) {
    const view = marbleSnapshot(table, 'tv', ms);
    if (view.phase === 'finished') break;
    if (view.winners.length) {
      winnerAt ??= ms;
      assert.equal(view.endsAt, cutoffOf(view.racers[0].finish), 'the cut-off instant rides in every snapshot');
      assert.equal(view.canEndEarly, true, 'the TV may still end the race during the countdown');
      seenCountdown = true;
    } else assert.equal(view.endsAt, null);
  }
  assert.ok(seenCountdown);
  const tv = marbleSnapshot(table, 'tv', 300000);
  assert.equal(tv.phase, 'finished');
  assert.equal(tv.elapsed, tv.endsAt, 'the heat ended at the cut-off instant');
  assert.equal(tv.canEndEarly, false);
  for (const key of ['p0', 'p5', 'p11']) assert.deepEqual(marbleSnapshot(table, key, 900000).racers, tv.racers, 'every phone, however late');
  assert.ok(tv.racers.some(row => !row.finished), 'a twelve-marble heat leaves some still rolling');
  for (const row of tv.racers.filter(row => !row.finished)) assert.equal('finish' in row, false);
  // A late joiner on a fresh room asking only once, long after, gets the same result.
  const late = room(77);
  assert.deepEqual(marbleSnapshot(late, 'p3', 900000).racers, tv.racers);
  assert.equal(marbleSnapshot(late, 'p3', 900000).elapsed, tv.elapsed);
  // A rematch is offered as before.
  assert.equal(marbleAction(table, 'p0', 'rematch', {heat:3}, 900000), undefined);
});
