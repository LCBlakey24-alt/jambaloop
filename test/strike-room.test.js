import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setTimeout as pause} from 'node:timers/promises';
import {test} from 'node:test';
import {advanceStrike, armStrike, clearStrikeTimers, endStrikeReplay, IDLE_NUDGE_MS, publicStrike, startStrike, strikeAbsent,
  strikeOrder, strikeRanks, submitStrike} from '../strike-room.js';
import {laneFor, rackPins, simulate} from '../public/strike-sim.js';
import {launchFor, shotFor, zoneFor} from '../public/strike-meters.js';
import {reconnectWindow} from '../room-presence.js';
import {decodeRoom, encodeRoom} from '../room-handover.js';

const KEYS = ['private-key-one', 'private-key-two', 'private-key-three'];
function fixture({players = 2, frames = 3, seed = 4242} = {}) {
  const names = ['Alex', 'Sam', 'Kit'];
  const room = {mode: 'strike', game: 1, host: 'private-tv-key', captain: KEYS[0], playStyle: 'individual', strikeFrames: frames,
    players: new Map(KEYS.slice(0, players).map((key, index) => [key, {id: 'p' + (index + 1), name: names[index], score: 0}])),
    waiting: new Map([['private-waiting', {id: 'p9', name: 'Late'}]]),
    lastSeen: new Map(KEYS.slice(0, players).map(key => [key, Date.now()])),
    liveConnections: new Map([['private-tv-key', {destroyed: false, writableEnded: false}]]), publications: 0};
  const publish = r => { r.publications++; };
  // Seats are shuffled in play; seatRandomInt pins the order Alex, Sam, Kit here.
  startStrike(room, publish, {seed, gameId: 'match-1', seatRandomInt: max => max - 1});
  const keyOf = id => [...room.players].find(([, player]) => player.id === id)[0];
  const activeKey = () => keyOf(room.strike.active.id);
  const throwBody = (extra = {}) => ({game: room.game, throwId: room.strike.active.throwId, aim: 0, power: 0.7, style: 'standard', ...extra});
  const bowl = (extra = {}, key = activeKey()) => submitStrike(room, key, throwBody(extra), publish);
  const finishReplay = () => endStrikeReplay(room, publish);
  return {room, publish, keyOf, activeKey, throwBody, bowl, finishReplay};
}
const away = (room, key) => room.lastSeen.set(key, Date.now() - reconnectWindow - 1);

test('projections carry the current ball but never the seed, session keys or another bowler\'s throw ID', t => {
  const {room} = fixture();
  t.after(() => clearStrikeTimers(room));
  const own = publicStrike(room, KEYS[0]);
  const other = publicStrike(room, KEYS[1]);
  const tv = publicStrike(room, room.host);
  assert.equal(own.active.id, 'p1');
  assert.match(own.active.throwId, /^throw-/);
  assert.equal(other.active.throwId, undefined);
  assert.equal(tv.active.throwId, undefined);
  assert.equal(publicStrike(room, 'private-waiting'), undefined, 'a late joiner watches without match data');
  assert.equal(publicStrike(room, 'stranger'), undefined);
  for (const view of [own, other, tv]) {
    const json = JSON.stringify(view);
    assert.doesNotMatch(json, /private-|"seed"|receipts|"actions"/);
    assert.equal(view.seed, undefined);
    assert.equal(view.last, null, 'no stop values exist before a ball is bowled');
  }
  // Everyone in the frame sees the same start spot and zone for the same ball.
  assert.deepEqual([own.active.spot, own.active.zoneCentre], [tv.active.spot, tv.active.zoneCentre]);
  const shot = shotFor(4242, 1, 1);
  assert.deepEqual([own.active.spot, own.active.zoneCentre], [shot.spot, shot.zoneCentre]);
  own.cards[0].total = 999;
  assert.equal(room.strike.cards.p1.rolls.length, 0, 'a projection is a copy');
});

test('only the active bowler can bowl, with fresh, valid values; rejected throws change nothing', t => {
  const {room, publish, throwBody, bowl} = fixture();
  t.after(() => clearStrikeTimers(room));
  const before = structuredClone(room.strike);
  assert.equal(submitStrike(room, room.host, throwBody(), publish)[0], 403, 'the TV cannot bowl');
  assert.equal(submitStrike(room, 'private-waiting', throwBody(), publish)[0], 403);
  assert.equal(submitStrike(room, KEYS[1], throwBody(), publish)[0], 403, 'not your turn');
  assert.equal(bowl({game: 2})[0], 409, 'an earlier game');
  assert.equal(bowl({throwId: 'throw-stale'})[0], 409, 'a stale throw ID');
  assert.equal(bowl({throwId: 'bad id with spaces'})[0], 400);
  assert.equal(bowl({style: 'cheat'})[0], 400);
  for (const aim of [NaN, Infinity, -1.01, 2, '0', null]) assert.equal(bowl({aim})[0], 400, 'aim ' + aim);
  for (const power of [NaN, -0.01, 1.2, '1', undefined]) assert.equal(bowl({power})[0], 400, 'power ' + power);
  assert.equal(bowl({style: 'pick', aim: 0.1})[0], 400, 'Pick must use one of the seven arrows');
  assert.deepEqual(room.strike, before);
  const [status, receipt] = bowl({aim: 0.25, style: 'pick', power: 0.7});
  assert.equal(status, 200);
  assert.equal(receipt.frame, 1);
  assert.equal(room.strike.throws, 1);
});

test('a retried throw returns its stored result and never rolls a second ball', t => {
  const {room, publish, throwBody, bowl} = fixture();
  t.after(() => clearStrikeTimers(room));
  const body = throwBody({aim: 0.1, power: 0.66});
  const [first, receipt] = submitStrike(room, KEYS[0], body, publish);
  assert.equal(first, 200);
  const snapshot = structuredClone(room.strike);
  const [again, duplicate] = submitStrike(room, KEYS[0], body, publish);
  assert.equal(again, 200);
  assert.deepEqual({...duplicate, duplicate: undefined}, {...receipt, duplicate: undefined});
  assert.equal(duplicate.duplicate, true);
  assert.deepEqual(room.strike, snapshot, 'nothing changed on the retry');
  assert.equal(submitStrike(room, KEYS[1], body, publish)[0], 403, 'another phone cannot claim the throw');
  assert.equal(bowl({throwId: 'throw-new'}, KEYS[0])[0], 409, 'no new ball while the replay runs');
});

test('the server applies the seeded spot and zone itself and runs the simulation once', t => {
  const {room, bowl} = fixture();
  t.after(() => clearStrikeTimers(room));
  bowl({aim: -0.2, power: 0.9, spot: 0.4, zone: {lo: 0, hi: 1}, pins: []});
  const shot = shotFor(4242, 1, 1);
  const zone = zoneFor(shot.zoneCentre, 'standard');
  const launch = launchFor({spot: shot.spot, aim: -0.2, power: 0.9, zone});
  const expected = simulate({balls: [{id: 'p1', ...launch}], pins: rackPins(), lane: laneFor(4)});
  assert.equal(room.strike.last.spot, shot.spot, 'a client-sent spot is ignored');
  assert.deepEqual(room.strike.last.zone, zone);
  assert.deepEqual(room.strike.last.after, expected.pins);
  assert.equal(room.strike.cards.p1.rolls[0], expected.pins.filter(pin => pin.down).length);
});

test('while the ball rolls the scorecard waits; the projection never carries pin attribution', t => {
  const {room, bowl} = fixture();
  t.after(() => clearStrikeTimers(room));
  bowl({aim: 0, power: 0.7});
  const view = publicStrike(room, KEYS[1]);
  assert.equal(view.phase, 'roll');
  assert.equal(view.cards[0].frames[0]?.marks.length ?? 0, 0, 'the crash is shown on the TV before the card');
  assert.ok(view.last.after.every(pin => pin.by === undefined));
  assert.equal(view.last.id, 'p1');
});

test('a full 3-frame match for two bowlers ends with standard scores, and equal totals share first place', t => {
  const {room, bowl, finishReplay} = fixture({players: 2, frames: 3});
  t.after(() => clearStrikeTimers(room));
  let guard = 0;
  // Both bowlers send the very same stops: with the same seeded spots and zones they knock the same pins.
  while (room.strike.phase !== 'finished' && guard++ < 40) {
    const [status] = bowl({aim: 0.05, power: 0.72});
    assert.equal(status, 200);
    finishReplay();
  }
  assert.equal(room.strike.phase, 'finished');
  assert.equal(room.phase, 'finished');
  const [a, b] = ['p1', 'p2'].map(id => room.strike.cards[id].rolls);
  assert.deepEqual(a, b);
  const ranks = strikeRanks(room);
  assert.equal(ranks.get('p1'), 1);
  assert.equal(ranks.get('p2'), 1, 'a tie is a joint win');
  const view = publicStrike(room, room.host);
  assert.equal(view.results.length, 2);
  assert.ok(view.results.every(row => row.rank === 1));
  assert.equal(view.active, undefined);
});

test('the control style stays the same until the frame ends', t => {
  const {room, bowl, finishReplay} = fixture();
  t.after(() => clearStrikeTimers(room));
  // Find a first ball that leaves pins, so there is a second ball in the frame.
  bowl({aim: 1, power: 0.7, style: 'steady'});
  finishReplay();
  if (room.strike.active.id !== 'p1') return; // a strike: no second ball to test
  assert.equal(publicStrike(room, KEYS[0]).active.lockedStyle, 'steady');
  assert.equal(bowl({style: 'pro'})[0], 409);
  assert.equal(bowl({style: 'steady'})[0], 200);
});

test('Bowl later moves an absent bowler to the end of the frame round with no penalty', t => {
  const {room, publish} = fixture({players: 3});
  t.after(() => clearStrikeTimers(room));
  assert.equal(publicStrike(room, room.host).canBowlLater, false, 'nothing to decide while the bowler is here');
  away(room, KEYS[0]);
  const tv = publicStrike(room, room.host);
  assert.equal(tv.activeConnected, false);
  assert.equal(tv.canBowlLater, true);
  assert.equal(tv.canFinishWithout, false);
  assert.equal(tv.activeThrowId, room.strike.active.throwId);
  assert.equal(publicStrike(room, KEYS[1]).activeThrowId, undefined);
  const body = {game: 1, throwId: room.strike.active.throwId, type: 'later', confirm: true, actionId: 'later-1'};
  assert.equal(strikeAbsent(room, KEYS[0], body, publish)[0], 403, 'the captain decides only while the TV is gone');
  assert.equal(strikeAbsent(room, KEYS[1], body, publish)[0], 403);
  assert.equal(strikeAbsent(room, room.host, {...body, confirm: false}, publish)[0], 400);
  assert.equal(strikeAbsent(room, room.host, {...body, throwId: 'throw-old'}, publish)[0], 409);
  assert.equal(strikeAbsent(room, room.host, {...body, type: 'finish'}, publish)[0], 409, 'others are here: finish is not offered');
  assert.equal(strikeAbsent(room, room.host, body, publish)[0], 204);
  assert.equal(room.strike.active.id, 'p2');
  assert.deepEqual(room.strike.queue, ['p3', 'p1']);
  assert.equal(room.strike.cards.p1.rolls.length, 0);
  assert.equal(room.strike.cards.p1.dnf, false);
  assert.equal(strikeAbsent(room, room.host, body, publish)[0], 204, 'the same choice again does nothing more');
  assert.equal(room.strike.active.id, 'p2');
});

test('Finish without them leaves an absent bowler out of the placings; the captain covers a missing TV', t => {
  const {room, publish, bowl, finishReplay} = fixture({players: 2, frames: 3});
  t.after(() => clearStrikeTimers(room));
  bowl({aim: 1, power: 0.2});
  finishReplay();
  if (room.strike.active.id === 'p1') { bowl({aim: 1, power: 0.2}); finishReplay(); }
  assert.equal(room.strike.active.id, 'p2');
  away(room, KEYS[1]);
  const tv = publicStrike(room, room.host);
  assert.equal(tv.canBowlLater, false, 'nobody here is left to bowl first');
  assert.equal(tv.canFinishWithout, true);
  // The TV goes away too: now the captain (Alex) may make the same choice.
  room.liveConnections.clear();
  room.lastSeen.set(room.host, Date.now() - reconnectWindow - 1);
  const captain = publicStrike(room, KEYS[0]);
  assert.equal(captain.canFinishWithout, true);
  const body = {game: 1, throwId: captain.activeThrowId, type: 'finish', confirm: true, actionId: 'finish-1'};
  assert.equal(strikeAbsent(room, KEYS[0], body, publish)[0], 204);
  assert.equal(room.strike.cards.p2.dnf, true);
  assert.equal(room.strike.active.id, 'p1');
  let guard = 0;
  while (room.strike.phase !== 'finished' && guard++ < 20) { bowl({aim: 0, power: 0.7}); finishReplay(); }
  assert.equal(room.strike.phase, 'finished');
  const ranks = strikeRanks(room);
  assert.equal(ranks.get('p1'), 1);
  assert.equal(ranks.has('p2'), false);
  assert.equal(strikeOrder(room).at(-1).id, 'p2');
  assert.match(JSON.stringify(publicStrike(room, room.host).cards.find(card => card.id === 'p2')), /"dnf":true/);
});

test('refreshing mid-turn keeps the same throw ID; the idle nudge shows after 45 seconds', t => {
  const {room} = fixture();
  t.after(() => clearStrikeTimers(room));
  const first = publicStrike(room, KEYS[0]).active.throwId;
  assert.equal(publicStrike(room, KEYS[0]).active.throwId, first);
  assert.equal(publicStrike(room, room.host).idle, false);
  assert.equal(publicStrike(room, room.host, room.strike.active.issuedAt + IDLE_NUDGE_MS).idle, true);
});

test('Skip replay is the TV host\'s or captain\'s, and only while a ball is rolling', t => {
  const {room, publish, bowl} = fixture();
  t.after(() => clearStrikeTimers(room));
  assert.equal(advanceStrike(room, room.host, publish)[0], 409);
  bowl();
  assert.equal(advanceStrike(room, KEYS[1], publish)[0], 403);
  assert.equal(advanceStrike(room, room.host, publish)[0], 204);
  assert.equal(room.strike.phase, 'aim');
});

test('a sealed handover mid-replay carries the throw, drops the timers and re-arms them on the new server', async t => {
  const {room, publish, bowl} = fixture();
  bowl({aim: 0, power: 0.7});
  assert.ok(room.strikeTimer, 'the replay timer is armed');
  const encoded = encodeRoom(room);
  clearStrikeTimers(room);
  const json = JSON.stringify(encoded.data);
  assert.doesNotMatch(json, /strikeTimer|strikeIdle/);
  const restored = decodeRoom(JSON.parse(json), encoded.images);
  t.after(() => clearStrikeTimers(restored));
  assert.equal(restored.strike.phase, 'roll');
  assert.deepEqual(restored.strike.last, room.strike.last);
  restored.strike.last.replayUntil = Date.now() + 30;
  restored.publications = 0;
  armStrike(restored, publish);
  assert.ok(restored.strikeTimer);
  await pause(120);
  assert.equal(restored.strike.phase, 'aim', 'the replay ended on the new server');
  assert.ok(restored.publications >= 1);
  const handover = readFileSync(new URL('../room-handover.js', import.meta.url), 'utf8');
  assert.match(handover, /'strikeTimer', 'strikeIdle'/);
  const server = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  assert.match(server, /armStrike\(room, publish, now\)/, 'resumeTimers re-arms Pinfall Party');
});
