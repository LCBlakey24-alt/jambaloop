// Pinfall Party stage 2 room rules: Pin Storm, Last Pin Standing, Final Pin and Teams.
import assert from 'node:assert/strict';
import {setTimeout as pause} from 'node:timers/promises';
import {test} from 'node:test';
import {armStrike, clearStrikeTimers, endStrikeReplay, publicStrike, startStrike, strikeAbsent, strikeFinish, strikeRanks, strikeStartIssue,
  shiftStrikeClocks, submitStrike} from '../strike-room.js';
import {simulate} from '../public/strike-sim.js';
import {launchFor, zoneFor} from '../public/strike-meters.js';
import {aimSpreadFor, finalRack, lastPinFor, rotatingSpot} from '../public/strike-modes.js';
import {reconnectWindow} from '../room-presence.js';
import {decodeRoom, encodeRoom} from '../room-handover.js';
import {WINDOW_MS} from '../strike-volley.js';

const NAMES = ['Alex', 'Sam', 'Kit', 'Ru', 'Jo', 'Bea', 'Cal', 'Dee', 'Eve', 'Fin', 'Gus', 'Hal', 'Ivy', 'Jay', 'Kai', 'Lou'];
const keyFor = index => 'private-key-' + index;

function fixture({mode = 'storm', players = 3, teams = 0, target = 3, frames = 3, seed = 777} = {}) {
  const keys = Array.from({length: players}, (_, index) => keyFor(index));
  const room = {mode: 'strike', game: 1, host: 'private-tv-key', captain: keys[0], playStyle: 'individual',
    strikeMode: mode, strikeTeams: teams, strikeTarget: target, strikeFrames: frames,
    players: new Map(keys.map((key, index) => [key, {id: 'p' + (index + 1), name: NAMES[index], score: 0}])),
    waiting: new Map([['private-waiting', {id: 'p99', name: 'Late'}]]),
    lastSeen: new Map(keys.map(key => [key, Date.now()])),
    liveConnections: new Map([['private-tv-key', {destroyed: false, writableEnded: false}]]), publications: 0};
  const publish = r => { r.publications++; };
  startStrike(room, publish, {seed, gameId: 'match-2', seatRandomInt: max => max - 1});
  const keyOf = id => [...room.players].find(([, player]) => player.id === id)[0];
  return {room, publish, keys, keyOf};
}
const away = (room, key) => room.lastSeen.set(key, Date.now() - reconnectWindow - 1);
const view = (room, key) => publicStrike(room, key);
/** Lock in a throw for the player with this key in the open volley. */
function lockIn(room, publish, key, extra = {}) {
  const own = view(room, key).volley;
  return submitStrike(room, key, {game: room.game, throwId: own.throwId, aim: 0, power: 0.7, style: 'standard', ...extra}, publish);
}

test('Pin Storm: everyone gets their own throw ID; lock-ins stay private until one shared roll', t => {
  const {room, publish, keys} = fixture({mode: 'storm', players: 3});
  t.after(() => clearStrikeTimers(room));
  assert.equal(room.strike.phase, 'aim');
  const ids = keys.map(key => view(room, key).volley.throwId);
  assert.equal(new Set(ids).size, 3);
  assert.equal(view(room, room.host).volley.throwId, undefined, 'the TV has no throw');
  assert.equal(view(room, 'private-waiting'), undefined, 'a late joiner watches');
  // A throw cannot use someone else's ID.
  assert.equal(submitStrike(room, keys[1], {game: 1, throwId: ids[0], aim: 0, power: 0.7, style: 'standard'}, publish)[0], 409);
  assert.equal(lockIn(room, publish, keys[0], {aim: 0.123, power: 0.456})[0], 200);
  const retry = submitStrike(room, keys[0], {game: 1, throwId: ids[0], aim: 0, power: 0.7, style: 'standard'}, publish);
  assert.equal(retry[0], 200);
  assert.equal(retry[1].duplicate, true);
  assert.equal(room.strike.volley.entries.p1.aim, 0.123, 'the retry did not change the locked-in values');
  for (const key of [room.host, keys[1], keys[2]]) {
    const json = JSON.stringify(view(room, key));
    assert.doesNotMatch(json, /0\.123|0\.456|"entries"|"seed"|private-/, 'nobody sees another bowler\'s aim before the roll');
    assert.equal(view(room, key).volley.bowlers.find(row => row.id === 'p1').locked, true);
  }
  assert.equal(view(room, keys[0]).volley.locked, true);
  assert.equal(view(room, keys[0]).volley.throwId, undefined, 'a locked-in phone has nothing more to send');
  lockIn(room, publish, keys[1]);
  assert.equal(room.strike.phase, 'aim', 'still waiting for the third bowler');
  lockIn(room, publish, keys[2]);
  assert.equal(room.strike.phase, 'roll', 'everyone locked in: one shared roll');
  const last = room.strike.last;
  assert.equal(last.balls.length, 3);
  assert.deepEqual(last.balls.map(ball => ball.spot), [...last.balls.map(ball => ball.spot)].sort((a, b) => a - b), 'balls roll left to right');
  // The stored result is exactly the shared simulation of the three locked-in balls.
  const again = simulate({balls: last.balls.map(ball => ({id: ball.id, ...ball.launch})), pins: last.before, lane: last.lane});
  assert.deepEqual(again.pins, last.after);
  const credited = Object.values(last.credits).reduce((sum, count) => sum + count, 0);
  assert.ok(credited >= last.knocked, 'each fallen pin is credited at least once (shared pins to each sharer)');
  assert.equal(room.strike.pinTotals.p1, last.credits.p1);
});

test('Pin Storm: a late throw is refused; the window rolls whoever locked in, and reopens if nobody did', async t => {
  const {room, publish, keys} = fixture({mode: 'storm', players: 3});
  t.after(() => clearStrikeTimers(room));
  const deadline = room.strike.volley.deadline;
  assert.equal(deadline - room.strike.volley.opensAt, WINDOW_MS);
  const late = submitStrike(room, keys[0], {game: 1, throwId: view(room, keys[0]).volley.throwId, aim: 0, power: 0.7, style: 'standard'}, publish, {now: deadline + 1});
  assert.deepEqual(late, [409, 'Too late: the throw window has closed.']);
  // Nobody threw: the window reopens with the same throw IDs.
  const ids = keys.map(key => view(room, key).volley.throwId);
  room.strike.volley.deadline = Date.now() + 20;
  armStrike(room, publish);
  await pause(80);
  assert.equal(room.strike.phase, 'aim');
  assert.equal(room.strike.volley.reopened, 1);
  assert.deepEqual(keys.map(key => view(room, key).volley.throwId), ids);
  // One bowler locks in, the window closes: that ball rolls and the others sit the throw out.
  lockIn(room, publish, keys[1]);
  room.strike.volley.deadline = Date.now() + 20;
  armStrike(room, publish);
  await pause(80);
  assert.equal(room.strike.phase, 'roll');
  assert.deepEqual(room.strike.last.balls.map(ball => ball.id), ['p2']);
  assert.deepEqual(room.strike.history[0].sitOut.sort(), ['p1', 'p3']);
});

test('Pin Storm: three throws, most pins wins; Roll now only while everyone still to throw is away', t => {
  const {room, publish, keys} = fixture({mode: 'storm', players: 3});
  t.after(() => clearStrikeTimers(room));
  lockIn(room, publish, keys[0]);
  const body = {game: 1, volley: room.strike.volley.n, type: 'roll', confirm: true, actionId: 'roll-1'};
  assert.equal(strikeAbsent(room, room.host, body, publish)[0], 409, 'the others are here: keep waiting');
  away(room, keys[1]);
  assert.equal(view(room, room.host).canRollNow, false, 'one of the two missing bowlers is still here');
  away(room, keys[2]);
  assert.equal(view(room, room.host).canRollNow, true);
  assert.equal(view(room, keys[0]).canRollNow, false, 'the captain covers only while the TV is gone');
  assert.equal(strikeAbsent(room, keys[0], body, publish)[0], 403);
  assert.equal(strikeAbsent(room, room.host, body, publish)[0], 204);
  assert.equal(room.strike.phase, 'roll');
  assert.equal(strikeAbsent(room, room.host, body, publish)[0], 204, 'a repeated action ID does nothing more');
  for (const key of keys) room.lastSeen.set(key, Date.now());
  endStrikeReplay(room, publish);
  for (let throwNo = 2; throwNo <= 3; throwNo++) {
    assert.equal(view(room, room.host).volley.throwNo, throwNo);
    keys.forEach((key, index) => lockIn(room, publish, key, {aim: [-0.2, 0, 0.2][index]}));
    endStrikeReplay(room, publish);
  }
  assert.equal(room.strike.phase, 'finished');
  const ranks = strikeRanks(room);
  const totals = room.strike.totals;
  const best = Math.max(...Object.values(totals));
  for (const id of ['p1', 'p2', 'p3']) assert.equal(ranks.get(id) === 1, totals[id] === best);
  const results = view(room, room.host).results;
  assert.equal(results.length, 3);
  assert.equal(results[0].total, best);
});

test('Pin Storm Teams: a team scores each fallen pin once, however many team-mates share it', t => {
  const {room, publish, keys} = fixture({mode: 'storm', players: 4, teams: 2});
  t.after(() => clearStrikeTimers(room));
  assert.deepEqual(room.strike.teams.map(team => team.members.length), [2, 2]);
  keys.forEach(key => lockIn(room, publish, key));
  const last = room.strike.last;
  for (const team of room.strike.teams) {
    const pins = last.after.filter(pin => pin.down && pin.by.some(id => team.members.includes(id))).length;
    assert.equal(last.sideCredits[team.id] ?? 0, pins);
    assert.equal(room.strike.totals[team.id], pins);
  }
  for (let index = 0; index < 2; index++) { endStrikeReplay(room, publish); keys.forEach(key => lockIn(room, publish, key)); }
  endStrikeReplay(room, publish);
  const ranks = strikeRanks(room);
  for (const team of room.strike.teams) assert.equal(new Set(team.members.map(id => ranks.get(id))).size, 1, 'team-mates share a place');
});

/** Aim straight at the pin from this bowler's spot (a soft or hard power changes who gets there first). */
function aimAtPin(room, key) {
  const state = room.strike;
  const id = room.players.get(key).id;
  const pin = lastPinFor(state.seed, state.volley.n)[0];
  const spot = rotatingSpot(state.spots, state.order.indexOf(id), state.volley.n);
  return Math.max(-1, Math.min(1, Math.round((pin.x - spot) / aimSpreadFor(state.lane) * 1000) / 1000));
}

test('Last Pin Standing: the first ball to touch the pin wins the round, first to the target wins the match', t => {
  const {room, publish, keys} = fixture({mode: 'lastpin', players: 3, target: 2});
  t.after(() => clearStrikeTimers(room));
  const lane = room.strike.lane;
  assert.equal(lane.bumpers, true);
  const spotsSeen = new Map();
  let rounds = 0;
  while (room.strike.phase !== 'finished' && rounds++ < 20) {
    const volley = view(room, room.host).volley;
    for (const row of volley.bowlers) spotsSeen.set(row.id, [...(spotsSeen.get(row.id) ?? []), row.spot]);
    // Alex rolls hardest, so (unless knocked away) Alex gets there first.
    keys.forEach((key, index) => lockIn(room, publish, key, {aim: aimAtPin(room, key), power: [0.98, 0.7, 0.62][index]}));
    const last = room.strike.last;
    if (last.touch) {
      assert.ok(last.touch.tick >= 0);
      const again = simulate({balls: last.balls.map(ball => ({id: ball.id, ...ball.launch})), pins: last.before, lane: last.lane, touches: true});
      assert.equal(again.pins[0].touchTick, last.touch.tick);
      assert.deepEqual(again.pins[0].touchBy, last.touch.by);
    }
    endStrikeReplay(room, publish);
  }
  assert.equal(room.strike.phase, 'finished');
  const wins = room.strike.wins;
  assert.ok(Object.values(wins).some(count => count >= 2));
  const ranks = strikeRanks(room);
  const winners = Object.keys(wins).filter(id => wins[id] === Math.max(...Object.values(wins)));
  for (const id of winners) assert.equal(ranks.get(id), 1);
  // Spots rotate: no bowler starts from the same place every round.
  for (const spots of spotsSeen.values()) if (spots.length > 1) assert.ok(new Set(spots).size > 1);
});

test('Last Pin Standing: a same-step touch shares the round; a round nobody reaches is replayed', t => {
  const {room, publish, keys} = fixture({mode: 'lastpin', players: 2, target: 3});
  t.after(() => clearStrikeTimers(room));
  // Find, for this seed, a pair of throws where nobody touches the pin (both very soft and wide).
  const state = room.strike;
  lockIn(room, publish, keys[0], {aim: -1, power: 0});
  lockIn(room, publish, keys[1], {aim: 1, power: 0});
  if (state.last.touch) { endStrikeReplay(room, publish); return t.skip('this seed reached the pin'); }
  assert.equal(state.last.call, 'replay');
  assert.deepEqual(state.wins, {p1: 0, p2: 0});
  endStrikeReplay(room, publish);
  assert.equal(view(room, room.host).volley.round, 1, 'the same round again');
  assert.equal(view(room, room.host).volley.replayOf, 1);
  assert.equal(state.history.length, 1);
  assert.equal(state.history[0].replay, true);
});

test('Last Pin Standing: both bowlers whose balls touch in the same step win the round', t => {
  // A seed whose first pin stands on the centre line, so two mirror-image balls reach it in the same step.
  let seed = 1;
  while (lastPinFor(seed, 0)[0].x !== 0) seed++;
  const {room, publish, keys} = fixture({mode: 'lastpin', players: 2, target: 3, seed});
  t.after(() => clearStrikeTimers(room));
  const state = room.strike;
  const spread = aimSpreadFor(state.lane);
  const left = rotatingSpot(state.spots, 0, 0);
  // Each ball heads for a point just beside the pin (0.13 m either side), so they pass without meeting each other.
  const aim = Math.round((-0.13 - left) / spread * 1000) / 1000;
  const keyById = id => keys[Number(id.slice(1)) - 1];
  submitStrike(room, keyById(state.order[0]), {game: 1, throwId: view(room, keyById(state.order[0])).volley.throwId, aim, power: 0.7, style: 'standard'}, publish);
  submitStrike(room, keyById(state.order[1]), {game: 1, throwId: view(room, keyById(state.order[1])).volley.throwId, aim: -aim, power: 0.7, style: 'standard'}, publish);
  assert.equal(state.last.call, 'shared');
  assert.deepEqual([...state.last.touch.by].sort(), ['p1', 'p2']);
  assert.deepEqual(state.wins, {p1: 1, p2: 1});
});

/** The active Final Pin bowler throws. `aim` 'miss' sends the ball into the gutter. */
function finalThrow(room, publish, keyOf, {aim = 0, power = 0.7} = {}) {
  const state = room.strike;
  const key = keyOf(state.active.id);
  const spot = view(room, key).active.spot;
  const a = aim === 'miss' ? (spot <= 0 ? -1 : 1) : aim;
  return submitStrike(room, key, {game: 1, throwId: state.active.throwId, aim: a, power, style: 'standard'}, publish);
}

test('Final Pin: pins never reset, a ball that hits nothing costs a mark, three marks are out, last one in wins', t => {
  const {room, publish, keyOf} = fixture({mode: 'finalpin', players: 3, target: 2});
  t.after(() => clearStrikeTimers(room));
  const state = room.strike;
  assert.equal(state.format, 'race');
  assert.deepEqual([...state.rack.order].sort(), ['p1', 'p2', 'p3'], 'the drawn order is everyone, once');
  assert.deepEqual(view(room, room.host).rack.order.map(row => row.side), state.rack.order, 'and the TV shows it');
  assert.equal(state.pins.length, 105);
  // A real hit: the standing pins after it are exactly the next ball's rack.
  finalThrow(room, publish, keyOf, {aim: 0, power: 0.7});
  const after = state.last.after.filter(pin => !pin.down).map(({n, x, y}) => ({n, x, y}));
  assert.ok(state.last.knocked > 0);
  assert.deepEqual(state.pins, after);
  endStrikeReplay(room, publish);
  assert.deepEqual(view(room, room.host).pins, after, 'pins stay exactly where they settled');
  finalThrow(room, publish, keyOf, {aim: 0.05});
  assert.deepEqual(state.last.before, after);
  endStrikeReplay(room, publish);
  // Everyone now rolls gutter balls: marks, then outs, until only one bowler is left in, who wins the rack.
  let guard = 0;
  const rackNo = state.rack.no;
  while (state.rack.no === rackNo && guard++ < 20) {
    const id = state.active.id;
    const marks = state.rack.marks[id];
    finalThrow(room, publish, keyOf, {aim: 'miss'});
    assert.equal(state.last.knocked, 0);
    assert.equal(state.rack.marks[id], marks + 1);
    assert.equal(state.last.call, marks + 1 >= 3 ? 'out' : 'mark');
    const shown = () => view(room, room.host).rack.order.flatMap(row => row.members).find(member => member.id === id);
    assert.deepEqual([shown().marks, shown().out], [marks, false], 'the board waits for the ball before showing the mark');
    endStrikeReplay(room, publish);
    if (state.rack.no === rackNo) assert.deepEqual([shown().marks, shown().out], [marks + 1, marks + 1 >= 3]);
  }
  const won = state.racks[0];
  assert.equal(won.forfeit, true);
  assert.equal(state.wins[won.winner], 1);
  assert.equal(state.rack.no, 2, 'the next rack starts with a fresh rack and a new draw');
  assert.equal(state.pins.length, 105);
  assert.deepEqual(Object.values(state.rack.marks), [0, 0, 0]);
});

test('Final Pin: whoever leaves the rack empty wins it; first to the target takes the tournament', t => {
  const {room, publish, keyOf} = fixture({mode: 'finalpin', players: 2, target: 1, seed: 31});
  t.after(() => clearStrikeTimers(room));
  const state = room.strike;
  // Aim at the nearest standing pin each ball until the rack is clear.
  let guard = 0;
  while (state.phase !== 'finished' && guard++ < 200) {
    const spot = view(room, keyOf(state.active.id)).active.spot;
    const target = [...state.pins].sort((a, b) => a.y - b.y || Math.abs(a.x - spot) - Math.abs(b.x - spot))[0];
    const aim = Math.max(-1, Math.min(1, Math.round((target.x - spot) / aimSpreadFor(state.lane) * 1000) / 1000));
    const thrower = state.active.id;
    finalThrow(room, publish, keyOf, {aim, power: 0.7});
    if (state.last.call === 'rack') {
      assert.equal(state.pins.length, 0);
      assert.equal(state.rack.winner, thrower);
    }
    endStrikeReplay(room, publish);
  }
  assert.equal(state.phase, 'finished');
  assert.ok(state.champion);
  assert.equal(strikeRanks(room).get(state.champion), 1);
  assert.equal(state.racks[0].forfeit || state.racks[0].winner === state.champion, true);
});

test('Final Pin: six or more players play heats of three or four, and the heat winners meet in a final', t => {
  const {room, publish, keyOf} = fixture({mode: 'finalpin', players: 7, target: 3});
  t.after(() => clearStrikeTimers(room));
  const state = room.strike;
  assert.equal(state.format, 'heats');
  assert.deepEqual(state.heats.map(heat => heat.length), [4, 3]);
  assert.deepEqual([...state.rack.order].sort(), [...state.heats[0]].sort(), 'only heat one plays the first rack');
  const outsider = state.heats[1][0];
  assert.equal(view(room, keyOf(outsider)).playing, false);
  // Heats are decided quickly here by gutter balls (three marks each).
  let guard = 0;
  while (state.phase !== 'finished' && guard++ < 200) { finalThrow(room, publish, keyOf, {aim: 'miss'}); endStrikeReplay(room, publish); }
  assert.equal(state.phase, 'finished');
  assert.deepEqual(state.racks.map(rack => rack.stage), ['heat', 'heat', 'final']);
  assert.equal(state.finalists.length, 2);
  assert.ok(state.heats[0].includes(state.finalists[0]) && state.heats[1].includes(state.finalists[1]));
  assert.ok(state.finalists.includes(state.champion));
  const ranks = strikeRanks(room);
  assert.equal(ranks.get(state.champion), 1);
  const other = state.finalists.find(id => id !== state.champion);
  assert.equal(ranks.get(other), 2);
  for (const id of state.order.filter(id => !state.finalists.includes(id))) assert.equal(ranks.get(id), 3);
  // In words, whatever number of racks this room had asked for.
  assert.equal(strikeFinish(room, state.champion), 'Champion');
  assert.equal(strikeFinish(room, other), 'Finalist');
  for (const id of state.order.filter(id => !state.finalists.includes(id))) assert.equal(strikeFinish(room, id), 'Out in the heats');
  assert.equal(strikeFinish(room, 'p99'), 'Watching');
  assert.deepEqual(publicStrike(room, room.host).results.map(row => row.finish), ['Champion', 'Finalist', ...Array(5).fill('Out in the heats')]);
});

test('Final Pin: Bowl later skips a turn without a mark; Finish without them puts a bowler out of this rack only', t => {
  const {room, publish, keyOf} = fixture({mode: 'finalpin', players: 3});
  t.after(() => clearStrikeTimers(room));
  const state = room.strike;
  const first = state.active.id;
  away(room, keyOf(first));
  const tv = view(room, room.host);
  assert.equal(tv.canBowlLater, true);
  assert.equal(strikeAbsent(room, room.host, {game: 1, throwId: tv.activeThrowId, type: 'later', confirm: true, actionId: 'a-1'}, publish)[0], 204);
  assert.notEqual(state.active.id, first);
  assert.equal(state.rack.marks[first], 0, 'no mark for Bowl later');
  // Round to the absent bowler again, then Finish without them.
  let guard = 0;
  while (state.active.id !== first && guard++ < 5) { finalThrow(room, publish, keyOf, {aim: 0}); endStrikeReplay(room, publish); }
  const again = view(room, room.host);
  assert.equal(strikeAbsent(room, room.host, {game: 1, throwId: again.activeThrowId, type: 'finish', confirm: true, actionId: 'a-2'}, publish)[0], 204);
  assert.ok(state.rack.out.includes(first));
  assert.notEqual(state.active?.id, first);
});

test('Classic Teams (Baker): team-mates bowl whole frames in turn and every team bowls the same frames', t => {
  const {room, publish, keyOf} = fixture({mode: 'classic', players: 3, teams: 2, frames: 3});
  t.after(() => clearStrikeTimers(room));
  const state = room.strike;
  assert.deepEqual(state.teams.map(team => team.members), [['p1', 'p3'], ['p2']]);
  const bowled = [];
  let guard = 0;
  while (state.phase !== 'finished' && guard++ < 40) {
    const {id, card} = state.active;
    const frame = view(room, room.host).active.frame;
    if (!bowled.some(row => row.card === card && row.frame === frame)) bowled.push({card, frame, id});
    submitStrike(room, keyOf(id), {game: 1, throwId: state.active.throwId, aim: 0, power: 0.7, style: 'standard'}, publish);
    endStrikeReplay(room, publish);
  }
  assert.equal(state.phase, 'finished');
  const of = card => bowled.filter(row => row.card === card).map(row => row.id);
  assert.deepEqual(of('team-1'), ['p1', 'p3', 'p1'], 'the bigger team alternates members frame by frame');
  assert.deepEqual(of('team-2'), ['p2', 'p2', 'p2'], 'the one-player team bowls every frame');
  const cards = view(room, room.host).cards;
  assert.equal(cards.length, 2, 'one shared scorecard per team');
  assert.equal(cards[0].name, 'Tangerine');
  assert.deepEqual(cards[0].frames.map(frame => frame.bowler), ['Alex', 'Kit', 'Alex']);
  const ranks = strikeRanks(room);
  assert.equal(ranks.get('p1'), ranks.get('p3'));
  assert.equal(room.players.get(keyOf('p1')).score, room.players.get(keyOf('p3')).score, 'team-mates show the team total');
});

test('Classic Teams: a team-mate who is here can step in for an absent bowler', t => {
  const {room, publish, keyOf} = fixture({mode: 'classic', players: 4, teams: 2, frames: 3});
  t.after(() => clearStrikeTimers(room));
  const state = room.strike;
  const first = state.active.id;
  away(room, keyOf(first));
  const tv = view(room, room.host);
  assert.equal(tv.canSwap, true);
  assert.equal(tv.canFinishWithout, false, 'nobody is finished without while a team-mate can bowl');
  assert.equal(strikeAbsent(room, room.host, {game: 1, throwId: tv.activeThrowId, type: 'swap', confirm: true, actionId: 's-1'}, publish)[0], 204);
  const team = state.teams.find(entry => entry.members.includes(first));
  assert.equal(state.active.card, team.id);
  assert.notEqual(state.active.id, first);
  assert.ok(team.members.includes(state.active.id));
});

test('setup limits: each mode refuses the wrong group size with a reason', () => {
  const room = players => ({strikeMode: 'lastpin', strikeTeams: 0, players: new Map(Array.from({length: players}, (_, index) => [index, {}]))});
  assert.match(strikeStartIssue(room(1)), /at least 2/);
  assert.equal(strikeStartIssue(room(2)), '');
  assert.equal(strikeStartIssue(room(30)), '', 'everyone throws at once, so thirty can play on their own (19 December 2026)');
  assert.match(strikeStartIssue(room(31)), /up to 30/);
  assert.match(strikeStartIssue({...room(9), strikeMode: 'classic'}), /Teams/);
  assert.match(strikeStartIssue({...room(30), strikeMode: 'classic', strikeTeams: 4, strikeFrames: 5}), /at least 10 frames/);
  assert.equal(strikeStartIssue({...room(30), strikeMode: 'classic', strikeTeams: 4, strikeFrames: 10}), '');
  assert.equal(strikeStartIssue({...room(12), strikeTeams: 3}), '');
  assert.equal(strikeStartIssue({...room(12), strikeMode: 'finalpin'}), '');
  assert.throws(() => fixture({mode: 'storm', players: 1}), /at least 2/);
});

test('a sealed handover mid-roll in Pin Storm carries the volley, drops the timers and re-arms them', async t => {
  const {room, publish, keys} = fixture({mode: 'storm', players: 2});
  keys.forEach(key => lockIn(room, publish, key));
  assert.equal(room.strike.phase, 'roll');
  assert.ok(room.strikeTimer);
  const encoded = encodeRoom(room);
  clearStrikeTimers(room);
  const json = JSON.stringify(encoded.data);
  assert.doesNotMatch(json, /strikeTimer|strikeIdle/);
  const restored = decodeRoom(JSON.parse(json), encoded.images);
  t.after(() => clearStrikeTimers(restored));
  assert.deepEqual(restored.strike.last, room.strike.last);
  assert.deepEqual(restored.strike.totals, room.strike.totals);
  // The new server shifts the clocks by the time away and re-arms the replay end.
  const before = restored.strike.last.replayUntil;
  shiftStrikeClocks(restored, 5000);
  assert.equal(restored.strike.last.replayUntil, before + 5000);
  restored.strike.last.replayUntil = Date.now() + 30;
  restored.publications = 0;
  armStrike(restored, publish);
  await pause(120);
  assert.equal(restored.strike.phase, 'aim', 'the replay ended on the new server: throw two is open');
  assert.equal(restored.strike.volley.throwNo, 2);
});

test('a sealed handover during a lock-in window keeps who has locked in and closes the window on time', async t => {
  const {room, publish, keys} = fixture({mode: 'lastpin', players: 3});
  lockIn(room, publish, keys[0], {aim: 0.1});
  const restored = decodeRoom(JSON.parse(JSON.stringify(encodeRoom(room).data)), encodeRoom(room).images);
  clearStrikeTimers(room);
  t.after(() => clearStrikeTimers(restored));
  assert.equal(restored.strike.volley.entries.p1.aim, 0.1);
  const opened = restored.strike.volley.deadline;
  shiftStrikeClocks(restored, 2000);
  assert.equal(restored.strike.volley.deadline, opened + 2000);
  restored.strike.volley.deadline = Date.now() + 30;
  armStrike(restored, publish);
  await pause(120);
  assert.equal(restored.strike.phase, 'roll');
  assert.deepEqual(restored.strike.last.balls.map(ball => ball.id), ['p1']);
});

test('Final Pin rack picture: a full rack of 105 pins, never the seed or another bowler\'s throw ID', t => {
  const {room, keys, keyOf} = fixture({mode: 'finalpin', players: 3});
  t.after(() => clearStrikeTimers(room));
  const activeKey = keyOf(room.strike.active.id);
  for (const key of [room.host, ...keys]) {
    const own = view(room, key);
    assert.deepEqual(own.pins, finalRack());
    assert.equal(Boolean(own.active.throwId), key === activeKey);
    assert.doesNotMatch(JSON.stringify(own), /"seed"|private-|receipts/);
  }
});
