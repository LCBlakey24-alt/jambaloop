// Pinfall Party stage 2: ball-to-ball collisions, bumpers, first touch, giant racks and the shared mode geometry.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BALL_RADIUS, LANE, MAX_TICKS, simulate} from '../public/strike-sim.js';
import {launchFor, VOLLEY_RUSH, zoneFor} from '../public/strike-meters.js';
import {aimSpreadFor, dealTeams, finalRack, finalSpot, heatsFor, lastPinFor, lastPinLane, rotatingSpot, spreadSpots,
  strikeStartProblem, stormLane, stormRack, strikeSetupSummary} from '../public/strike-modes.js';

const zone = zoneFor(0.7);
const clamp = value => Math.max(-1, Math.min(1, value));

function lastPinVolley(count, {seed = 7, round = 0, powers, wobble = 0} = {}) {
  const lane = lastPinLane(count);
  const pins = lastPinFor(seed, round);
  const spread = aimSpreadFor(lane);
  const balls = spreadSpots(lane, count).map((spot, index) => ({id: 'b' + index, ...launchFor({spot,
    aim: clamp((pins[0].x - spot) / spread + wobble * ((index % 3) - 1)), power: powers?.[index] ?? 0.7, zone, spread, distance: pins[0].y})}));
  return {lane, pins, balls};
}

test('ball-to-ball collisions are deterministic: 500 runs of an eight-ball scramble are bit-identical', () => {
  const input = lastPinVolley(8, {wobble: 0.08, powers: [0.62, 0.7, 0.78, 0.66, 0.9, 0.55, 0.7, 0.74]});
  const first = JSON.stringify(simulate({...input, touches: true}));
  for (let run = 0; run < 500; run++) assert.equal(JSON.stringify(simulate({...input, touches: true})), first);
  // The recorded run for the TV ends exactly where the unrecorded server run does.
  const recorded = simulate({...input, touches: true, record: 3});
  const plain = JSON.parse(first);
  assert.deepEqual(recorded.pins, plain.pins);
  assert.deepEqual(recorded.balls, plain.balls);
});

test('balls really collide: two crossing balls end somewhere different from where each would roll alone', () => {
  const lane = lastPinLane(2);
  const spread = aimSpreadFor(lane);
  const left = {id: 'L', ...launchFor({spot: -0.8, aim: clamp(1.6 / spread), power: 0.7, zone, spread})};
  const right = {id: 'R', ...launchFor({spot: 0.8, aim: clamp(-1.6 / spread), power: 0.7, zone, spread})};
  const together = simulate({balls: [left, right], pins: [], lane});
  const alone = simulate({balls: [left], pins: [], lane});
  assert.notEqual(together.balls[0].x, alone.balls[0].x, 'the right-hand ball knocked the left one off its line');
  // Momentum swaps sides: with equal balls meeting in the middle, each ends on its own side of centre.
  assert.ok(together.balls[0].x < 0.6 && together.balls[1].x > -0.6);
});

test('bumpers keep every ball on the lane: no gutters, and a ball aimed at the side bounces back', () => {
  const lane = lastPinLane(4);
  const spread = aimSpreadFor(lane);
  const balls = spreadSpots(lane, 4).map((spot, index) => ({id: 'b' + index, ...launchFor({spot, aim: index % 2 ? 1 : -1, power: 0.75, zone, spread})}));
  const result = simulate({balls, pins: lastPinFor(3, 0), lane, record: 2});
  for (const ball of result.balls) assert.equal(ball.gutter, false);
  assert.ok(result.balls.some(ball => ball.bumps > 0), 'at least one ball bounced off a bumper');
  for (const frame of result.frames) for (const [x] of frame.balls) assert.ok(Math.abs(x) <= lane.halfWidth - BALL_RADIUS + 1e-9);
  // Without bumpers the same wild balls drop into the gutters.
  const open = simulate({balls, pins: lastPinFor(3, 0), lane: {...lane, bumpers: false}});
  assert.ok(open.balls.some(ball => ball.gutter));
});

test('first touch: the earliest step wins; two balls in the same step share it whatever their order in the list', () => {
  // A lone ball straight at the pin touches it.
  const lane = lastPinLane(2);
  const pins = [{n: 1, x: 0, y: lane.headY}];
  const straight = {id: 'S', ...launchFor({spot: 0, aim: 0, power: 0.7, zone})};
  const solo = simulate({balls: [straight], pins, lane, touches: true});
  assert.ok(solo.pins[0].touchTick > 0);
  assert.deepEqual(solo.pins[0].touchBy, ['S']);
  // Mirror-image balls side by side reach the pin in the same step: a shared touch, in either list order.
  const spread = aimSpreadFor(lane);
  const a = {id: 'A', ...launchFor({spot: -0.13, aim: 0, power: 0.7, zone, spread})};
  const b = {id: 'B', ...launchFor({spot: 0.13, aim: 0, power: 0.7, zone, spread})};
  const ab = simulate({balls: [a, b], pins, lane, touches: true}).pins[0];
  const ba = simulate({balls: [b, a], pins, lane, touches: true}).pins[0];
  assert.equal(ab.touchTick, ba.touchTick);
  assert.deepEqual([...ab.touchBy].sort(), ['A', 'B']);
  assert.deepEqual([...ba.touchBy].sort(), ['A', 'B']);
  // A faster ball on the same line gets there first, alone.
  const fast = {id: 'F', ...launchFor({spot: 0.13, aim: 0, power: 0.98, zone, spread})};
  const race = simulate({balls: [a, fast], pins, lane, touches: true}).pins[0];
  assert.deepEqual(race.touchBy, ['F']);
  // A ball that never comes near the pin leaves it untouched.
  const wide = {id: 'W', ...launchFor({spot: -1, aim: -0.2, power: 0.7, zone, spread})};
  assert.equal(simulate({balls: [wide], pins: [{n: 1, x: 0.9, y: lane.headY}], lane: {...lane, bumpers: false}, touches: true}).pins[0].touchTick, -1);
});

test('Pin Storm: up to sixteen balls into about a hundred pins settle inside the cap, every fallen pin credited', () => {
  for (const count of [2, 5, 8, 16]) {
    const lane = stormLane(count);
    const spread = aimSpreadFor(lane);
    const rack = stormRack(lane);
    const balls = spreadSpots(lane, count).map((spot, index) => ({id: 'b' + index, ...launchFor({spot,
      aim: clamp(-spot / spread * 0.7 + (index % 2 ? 0.05 : -0.05)), power: 0.6 + (index % 4) * 0.08, zone, spread, rush: VOLLEY_RUSH})}));
    const started = performance.now();
    const result = simulate({balls, pins: rack, lane});
    const ms = performance.now() - started;
    assert.equal(result.settled, true, count + ' balls settle');
    assert.ok(result.ticks < MAX_TICKS);
    assert.ok(ms < 3000, `${count} balls simulated in ${Math.round(ms)} ms`);
    const down = result.pins.filter(pin => pin.down);
    assert.ok(down.length > 10);
    for (const pin of down) assert.ok(pin.by.length >= 1 && pin.by.every(id => balls.some(ball => ball.id === id)));
    for (const pin of result.pins.filter(pin => !pin.down)) assert.deepEqual(pin.by, []);
  }
});

test('Pin Storm: the wall reaches right across every lane, and only good timing gets there first', () => {
  for (let count = 1; count <= 30; count++) {
    const lane = stormLane(count), rack = stormRack(lane), row = rack.filter(pin => pin.y === lane.headY);
    assert.ok(rack.length >= 85 && rack.length <= 120, `${count} balls: ${rack.length} pins is about a hundred`);
    assert.ok(rack.every(pin => Math.abs(pin.x) < lane.halfWidth && pin.y < lane.deckEnd), 'every pin stands on the lane');
    // No start spot faces an empty space: the nearest pin in the front row is within half a gap or so.
    for (const spot of spreadSpots(lane, count)) assert.ok(row.some(pin => Math.abs(pin.x - spot) <= LANE.spacing), `${count} balls: ${spot} faces a pin`);
  }
  // Too hard used to be faster, so it reached the pins first and took the chain. Now nothing beats the glowing zone.
  const shot = power => launchFor({spot: 0, aim: 0, power, zone, rush: VOLLEY_RUSH}).speed;
  const best = shot((zone.lo + zone.hi) / 2);
  for (let power = 0; power <= 1; power += 0.05) assert.ok(shot(power) <= best + 1e-9);
  assert.ok(shot(1) < best && shot(0) < best);
  // Thrown on the same line at the same pins, the well-timed ball never does worse over a spread of start spots.
  const lane = stormLane(8), spread = aimSpreadFor(lane), total = {good: 0, hard: 0};
  spreadSpots(lane, 8).slice(0, -1).forEach((spot, index) => {
    const ball = (id, from, power) => ({id, ...launchFor({spot: from, aim: 0, power, zone, spread, rush: VOLLEY_RUSH})});
    const good = index % 2 ? 0 : 0.35;
    const pins = simulate({balls: [ball('good', spot + good, (zone.lo + zone.hi) / 2), ball('hard', spot + 0.35 - good, 1)], pins: stormRack(lane), lane}).pins;
    for (const pin of pins) if (pin.down) for (const id of pin.by) total[id]++;
  });
  assert.ok(total.good > total.hard, `well-timed ${total.good}, too hard ${total.hard}`);
});

test('Pin Storm chain reactions: a ball is credited with pins it never touched; same-step hits are shared', () => {
  const lane = stormLane(1);
  const one = {id: 'solo', ...launchFor({spot: 0, aim: 0, power: 0.7, zone, spread: aimSpreadFor(lane)})};
  const result = simulate({balls: [one], pins: stormRack(lane), lane, touches: true});
  const credited = result.pins.filter(pin => pin.by.includes('solo')).length;
  const touched = result.pins.filter(pin => pin.touchBy.includes('solo')).length;
  assert.ok(credited > touched, `credited ${credited} pins from ${touched} touched by the ball itself`);
  // Balls the same distance either side of a front pin strike it in the same step: it, and its chain, are shared.
  const spread = aimSpreadFor(lane), rack = stormRack(lane), middle = rack.find(pin => pin.y === lane.headY && pin.x > 0);
  const beside = (id, off) => ({id, ...launchFor({spot: middle.x + off, aim: 0, power: 0.7, zone, spread})});
  const shared = simulate({balls: [beside('A', -0.13), beside('B', 0.13)], pins: rack, lane}).pins.find(pin => pin.n === middle.n);
  assert.deepEqual([...shared.by].sort(), ['A', 'B']);
});

test('Final Pin: standing pins carry into the next ball exactly where they settled', () => {
  const lane = stormLane(1);
  const spread = aimSpreadFor(lane);
  const first = simulate({balls: [{id: 'p', ...launchFor({spot: finalSpot(5, 1, 0), aim: 0.1, power: 0.7, zone, spread})}], pins: finalRack(), lane});
  const standing = first.pins.filter(pin => !pin.down).map(({n, x, y}) => ({n, x, y}));
  assert.ok(standing.length > 0 && standing.length < 105);
  const second = simulate({balls: [{id: 'q', ...launchFor({spot: 0, aim: 0, power: 0.7, zone, spread})}], pins: standing, lane, record: 4});
  assert.deepEqual(second.frames[0].pins.map(([x, y]) => [x, y]), standing.map(pin => [pin.x, pin.y]));
});

test('mode geometry: spread spots rotate through every seat, the single pin moves a little, heats and teams are fair', () => {
  const spots = spreadSpots(lastPinLane(4), 4);
  assert.equal(new Set(spots).size, 4);
  for (let seat = 0; seat < 4; seat++) {
    assert.deepEqual(new Set([0, 1, 2, 3].map(throwNo => rotatingSpot(spots, seat, throwNo))), new Set(spots), 'each seat gets every spot');
  }
  const pins = Array.from({length: 12}, (_, round) => lastPinFor(99, round)[0]);
  assert.ok(new Set(pins.map(pin => pin.x)).size > 3, 'the pin shifts between rounds');
  for (const pin of pins) assert.ok(Math.abs(pin.x) <= 0.3 && pin.y >= 18.288 && pin.y <= 18.688 + 1e-9);
  assert.deepEqual(lastPinFor(99, 4), lastPinFor(99, 4));
  for (let count = 6; count <= 16; count++) {
    const heats = heatsFor(Array.from({length: count}, (_, index) => 'p' + index));
    assert.ok(heats.every(heat => heat.length >= 3 && heat.length <= 4), count + ' players: ' + heats.map(heat => heat.length));
    assert.equal(heats.flat().length, count);
  }
  const teams = dealTeams(['a', 'b', 'c', 'd', 'e', 'f', 'g'], 3);
  assert.deepEqual(teams.map(team => team.members.length), [3, 2, 2]);
  assert.equal(new Set(teams.map(team => team.colour)).size, 3);
  assert.equal(strikeStartProblem('lastpin', 0, 1), 'Last Pin Standing needs at least 2 players.');
  // Big groups (19 December 2026): the everyone-at-once modes take 30 on their own; Classic stays 8 and Final Pin 16.
  assert.equal(strikeStartProblem('storm', 0, 30), '');
  assert.equal(strikeStartProblem('lastpin', 0, 30), '');
  assert.match(strikeStartProblem('storm', 0, 31), /up to 30 players/);
  assert.match(strikeStartProblem('classic', 0, 9), /up to 8 players. Turn on Teams/);
  assert.match(strikeStartProblem('finalpin', 0, 17), /up to 16 players. Turn on Teams/);
  assert.equal(strikeStartProblem('storm', 2, 16), '');
  assert.equal(strikeStartProblem('finalpin', 4, 30), '');
  assert.match(strikeStartProblem('storm', 4, 31), /Teams takes up to 30/);
  // Classic Teams bowl one team-mate a frame: enough frames for everyone, or a clear reason.
  assert.equal(strikeStartProblem('classic', 4, 30, 10), '');
  assert.match(strikeStartProblem('classic', 4, 30, 5), /Teams of 8 need at least 10 frames/);
  assert.match(strikeStartProblem('classic', 2, 30, 10), /Teams of 15 are too big for Classic/);
  assert.equal(strikeStartProblem('classic', 4, 16, 5), '');
  assert.match(strikeStartProblem('classic', 4, 3), /at least 4/);
  assert.equal(strikeStartProblem('finalpin', 0, 16), '');
  assert.match(strikeSetupSummary({strikeMode: 'lastpin', strikeTarget: 5}), /first to 5 rounds/);
});

test('big Pin Storm lanes move each start spot a third of the lane a throw, so nobody bowls all three throws from an edge', () => {
  for (const count of [9, 16, 30]) {
    const spots = spreadSpots(stormLane(count), count);
    const half = (count - 1) / 2;
    // How far from the middle a seat's three throws start, added up (0 = all from the middle, 3 = all from an edge).
    const offCentre = [];
    for (let seat = 0; seat < count; seat++) {
      const used = [0, 1, 2].map(throwNo => spots.indexOf(rotatingSpot(spots, seat, throwNo)));
      assert.equal(new Set(used).size, 3, count + ' bowlers: three different spots');
      offCentre.push(used.reduce((sum, index) => sum + Math.abs(index - half) / half, 0));
    }
    // One place a throw spread this from about 0.2 to 2.9 at 30; a third of the lane keeps every seat within 1.4–1.8.
    assert.ok(Math.max(...offCentre) - Math.min(...offCentre) <= 0.45, count + ' bowlers: ' + Math.min(...offCentre).toFixed(2) + '–' + Math.max(...offCentre).toFixed(2));
    for (let throwNo = 0; throwNo < 3; throwNo++)
      assert.equal(new Set(Array.from({length: count}, (_, seat) => rotatingSpot(spots, seat, throwNo))).size, count, 'no two balls share a spot');
  }
  // Eight or fewer keep the original one-place rotation.
  const eight = spreadSpots(stormLane(8), 8);
  assert.equal(rotatingSpot(eight, 2, 1), eight[3]);
});
