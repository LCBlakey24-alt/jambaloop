// Everyone gets a spin at the wheel (owner, 22 December 2026): the rota, the crews of a big room, who may spin and
// when somebody may spin for them, and what a flick does and does not decide.
import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { decodeRoom, encodeRoom } from '../room-handover.js';
import { finishTurn, publicWheelTurn, readyWheel, shiftWheel, startWheel, takeFlick, wheelSpin } from '../wheel-room.js';
import { angleAt, flickForce, flickLimits, flickSpeed, isFlick, spinEase, spinPath, spinTime, spinTurns, tickTimes, turnBetween, wheelQuestionCount } from '../public/wheel-turns.js';
import { openStream } from './fair-absent-helpers.js';

const T0 = 1_700_000_000_000;
function table(players, count = 5, away = []) {
  const keys = Array.from({ length: players }, (_, at) => 'key' + at);
  const room = { mode: 'wheel', phase: 'ready', index: 0, count, players: new Map(keys.map((key, at) => [key, { id: 'id' + at, name: 'P' + at }])),
    lastSeen: new Map(), liveConnections: new Map(keys.filter(key => !away.includes(key)).map(key => [key, openStream()])) };
  startWheel(room);
  return room;
}
/** Play the whole game with every spinner flicking; returns the crew of each question. */
function playThrough(room, between = () => {}) {
  const crews = [];
  for (; room.index < room.count; room.index++) {
    between(room);
    readyWheel(room, T0);
    crews.push([...room.wheel.crew]);
    for (const key of room.wheel.crew) takeFlick(room, key, 1, { controls: false, now: T0 });
    finishTurn(room, T0);
  }
  return crews;
}
const spins = crews => crews.flat().reduce((map, key) => map.set(key, (map.get(key) ?? 0) + 1), new Map());

describe('the rota', () => {
  test('the game is long enough for everyone to spin, up to twelve questions', () => {
    assert.equal(wheelQuestionCount(5, 3), 5);
    assert.equal(wheelQuestionCount(5, 8), 8);
    assert.equal(wheelQuestionCount(5, 40), 12);
    assert.equal(wheelQuestionCount(15, 40), 15);
  });

  test('every player spins once before anyone spins twice, and nobody spins twice in a row', () => {
    for (const players of [2, 3, 5, 8, 12]) {
      const room = table(players, 15);
      const crews = playThrough(room);
      assert.ok(crews.every(crew => crew.length === 1));
      assert.equal(new Set(crews.slice(0, players).flat()).size, players, `${players} players: one each first`);
      const counts = [...spins(crews).values()];
      assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
      for (let at = 1; at < crews.length; at++) assert.notEqual(crews[at][0], crews[at - 1][0]);
    }
  });

  test('a room bigger than the questions spins in small crews, as even as possible, and still everyone once', () => {
    for (const players of [13, 17, 24, 40, 100, 300]) {
      const room = table(players);
      assert.equal(room.count, 12);
      const crews = playThrough(room);
      assert.deepEqual([...spins(crews).values()].filter(count => count !== 1), [], `${players} players: one spin each`);
      assert.equal(spins(crews).size, players);
      const sizes = crews.map(crew => crew.length);
      assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, `${players} players: ${sizes}`);
    }
  });

  test('the order is shuffled, not the order people joined', () => {
    const orders = new Set(Array.from({ length: 12 }, () => table(8).wheel.rota.join()));
    assert.ok(orders.size > 1);
  });

  test('someone who joins late goes to the end of the rota and still gets a spin', () => {
    const room = table(4, 5);
    const crews = playThrough(room, r => {
      if (r.index !== 2) return;
      r.players.set('late', { id: 'late', name: 'Late' });
      r.liveConnections.set('late', openStream());
    });
    assert.equal(crews[4][0], 'late');
    assert.equal(spins(crews).size, 5);
  });

  test('someone away is passed over, and spins once they are back', () => {
    const room = table(3, 5);
    const away = room.wheel.rota[0];
    room.liveConnections.delete(away);
    const crews = playThrough(room, r => { if (r.index === 2) r.liveConnections.set(away, openStream()); });
    assert.ok(!crews.slice(0, 2).flat().includes(away));
    assert.equal(crews[2][0], away);
  });

  test('someone who leaves the room is dropped, and an empty room still has a turn the TV can cover', () => {
    const room = table(3, 5, ['key0', 'key1', 'key2']);
    room.players.delete('key1');
    readyWheel(room, T0);
    assert.equal(room.wheel.rota.length, 2);
    assert.equal(room.wheel.crew.length, 1);
    assert.deepEqual(takeFlick(room, 'host', undefined, { controls: true, now: T0 }), { go: true }, 'nobody is here: the TV may spin at once');
  });
});

describe('who may spin', () => {
  test('only the spinner; the TV host or captain once 20 seconds have passed', () => {
    const room = table(3);
    readyWheel(room, T0);
    const [spinner] = room.wheel.crew;
    const stranger = [...room.players.keys()].find(key => key !== spinner);
    for (const at of [T0, T0 + 60_000]) assert.equal(takeFlick(room, stranger, 1, { controls: false, now: at }).error[0], 403);
    assert.equal(takeFlick(room, 'host', undefined, { controls: true, now: T0 + 19_000 }).error[0], 403, 'not while the spinner still has time');
    assert.deepEqual(takeFlick(room, 'host', undefined, { controls: true, now: T0 + 20_000 }), { go: true });
    readyWheel(room, T0);
    room.liveConnections.delete(room.wheel.crew[0]);
    assert.deepEqual(takeFlick(room, 'host', undefined, { controls: true, now: T0 + 1000 }), { go: true }, 'at once if the spinner is away');
  });

  test('a covered turn is a turn, unless the spinner was away for it', () => {
    const room = table(2);
    readyWheel(room, T0);
    const [idle] = room.wheel.crew;
    finishTurn(room, T0);
    assert.ok(room.wheel.spun.has(idle));
    readyWheel(room, T0);
    const [gone] = room.wheel.crew;
    room.liveConnections.delete(gone);
    finishTurn(room, T0);
    assert.ok(!room.wheel.spun.has(gone));
  });

  test('a crew goes together: the wheel waits for the last flick, and a second flick from one phone counts once', () => {
    const room = table(24);
    readyWheel(room, T0);
    const [one, two] = room.wheel.crew;
    assert.equal(room.wheel.crew.length, 2);
    assert.deepEqual(takeFlick(room, one, 1, { controls: false, now: T0 }), {});
    assert.equal(room.wheel.closesAt, T0 + 8000);
    assert.deepEqual(takeFlick(room, one, -3, { controls: false, now: T0 + 100 }), {});
    assert.equal(room.wheel.flicks.get(one), 1);
    assert.equal(takeFlick(room, 'host', undefined, { controls: true, now: T0 + 60_000 }).error[0], 403, 'the last call is already running');
    assert.deepEqual(takeFlick(room, two, 2, { controls: false, now: T0 + 200 }), { go: true });
    assert.ok(wheelSpin(room, T0).force > flickForce(2), 'their forces add up');
  });

  test('a flick that is not a number, or hardly moves, is refused; an impossible one is clamped', () => {
    const room = table(2);
    readyWheel(room, T0);
    const [spinner] = room.wheel.crew;
    for (const speed of ['3', null, {}, [], true]) assert.equal(takeFlick(room, spinner, speed, { now: T0 }).error[0], 400);
    for (const speed of [0, 0.05, -0.2, NaN, Infinity]) assert.equal(takeFlick(room, spinner, speed, { now: T0 }).error[0], 400);
    assert.equal(room.wheel.flicks.size, 0);
    takeFlick(room, spinner, -1e9, { now: T0 });
    assert.equal(room.wheel.flicks.get(spinner), -flickLimits.most);
    const spin = wheelSpin(room, T0);
    assert.deepEqual([spin.force, spin.direction, spin.lands - spin.starts], [1, -1, 8000]);
  });
});

describe('what a screen is told', () => {
  test('names, never keys; and only the controls hear that a turn may be covered', () => {
    const room = table(3);
    readyWheel(room, T0);
    const [spinner] = room.wheel.crew;
    const other = [...room.players.keys()].find(key => key !== spinner);
    const own = publicWheelTurn(room, spinner, { controls: true, now: T0 });
    assert.equal(own.mine, 'now');
    assert.deepEqual(own.spinners.map(row => row.name), [room.players.get(spinner).name]);
    const theirs = publicWheelTurn(room, other, { controls: false, now: T0 + 60_000 });
    assert.equal(theirs.mine, undefined);
    assert.equal(theirs.cover, undefined);
    assert.equal(publicWheelTurn(room, 'host', { controls: true, now: T0 + 5000 }).cover, undefined);
    assert.equal(publicWheelTurn(room, 'host', { controls: true, now: T0 + 20_000 }).cover, true);
    for (const view of [own, theirs]) assert.ok(!JSON.stringify(view).includes('key'));
    room.phase = 'question';
    assert.equal(publicWheelTurn(room, spinner, { controls: true, now: T0 }), undefined);
  });

  test('a crew of a very big room is named in part, with its full size', () => {
    const room = table(300);
    readyWheel(room, T0);
    const view = publicWheelTurn(room, 'host', { controls: true, now: T0 });
    assert.equal(view.size, 25);
    assert.equal(view.spinners.length, 6);
  });

  test('the turn survives the TV’s sealed copy, and its clocks move on by the time the room was away', () => {
    const room = table(24);
    readyWheel(room, T0);
    takeFlick(room, room.wheel.crew[0], 1, { controls: false, now: T0 });
    const { liveConnections, ...plain } = room;
    const { data } = encodeRoom({ ...plain, wheelTimer: setTimeout(() => {}, 0) });
    const back = decodeRoom(data);
    assert.deepEqual(back.wheel, room.wheel);
    assert.equal('wheelTimer' in back, false, 'a timer never travels');
    shiftWheel(back, 5000);
    assert.equal(back.wheel.closesAt, T0 + 13_000);
    assert.equal(back.wheel.coverAt, T0 + 25_000);
  });
});

describe('the flick and the spin', () => {
  test('a gentle flick spins about 3.5 seconds, a hard one 8, and it turns further the harder it is', () => {
    assert.equal(spinTime(flickForce(flickLimits.least)), 3500);
    assert.equal(spinTime(flickForce(99)), 8000);
    assert.ok(spinTurns(1) > spinTurns(0.5) && spinTurns(0.5) > spinTurns(0));
  });

  test('every screen stops on the same slice, whichever way it turns and wherever its wheel stood', () => {
    for (const direction of [1, -1]) for (const selected of [0, 5, 16]) {
      const slice = 360 / 17;
      const paths = [0, -100, 250, 1234].map(from => spinPath({ from, selected, slice, lean: 0.3, turns: 4, direction }));
      assert.equal(new Set(paths.map(path => path.end)).size, 1);
      const [{ end }] = paths;
      const under = (((-end / slice) % 17) + 17) % 17;
      assert.ok(Math.abs(under - (selected + 0.3)) < 1e-6, 'the chosen slice is under the pointer');
      for (const { start } of paths) assert.ok(Math.sign(end - start) === direction && Math.abs(end - start) >= 3 * 360);
    }
  });

  test('the ticks slow down with the wheel and none comes after it stops', () => {
    const slice = 360 / 17;
    const path = spinPath({ from: 0, selected: 4, slice, lean: 0.1, turns: 6, direction: 1 });
    const times = tickTimes({ ...path, slice, duration: 6000 });
    assert.ok(times.length > 20 && times.length < 130, String(times.length));
    assert.ok(times.every(at => at >= 0 && at <= 6000));
    const gaps = times.slice(1).map((at, index) => at - times[index]);
    assert.ok(Math.min(...gaps) >= 45);
    assert.ok(gaps.at(-1) > 200 && gaps.at(-1) > 3 * gaps[0]);
    // Each tick falls exactly as an edge passes the pointer.
    const last = path.start + (path.end - path.start) * spinEase(times.at(-1) / 6000);
    assert.ok(Math.abs((last / slice - 0.5) - Math.round(last / slice - 0.5)) < 1e-6);
  });

  test('a flick is measured from the end of the drag', () => {
    const drag = (degreesPerMs, ms) => Array.from({ length: Math.floor(ms / 10) + 1 }, (_, at) => [at * 10, at * 10 * degreesPerMs]);
    assert.ok(Math.abs(flickSpeed(drag(0.72, 200), 205) - 2) < 0.01, '0.72 degrees a millisecond is two turns a second');
    assert.ok(flickSpeed(drag(-0.36, 200), 205) < -0.9);
    assert.equal(flickSpeed(drag(0.72, 200), 500), 0, 'a thumb that stopped before lifting did not flick');
    assert.equal(flickSpeed(drag(0.72, 10), 12), 0, 'a tremble is not a spin');
    assert.equal(flickSpeed([], 0), 0);
    assert.ok(!isFlick(flickSpeed(drag(0.05, 400), 405)), 'a slow drag is not a spin');
  });

  test('dragging across the top of the circle does not jump', () => {
    const middle = { x: 100, y: 100 };
    assert.equal(Math.round(turnBetween(angleAt(0, 99, middle), angleAt(0, 101, middle))), -1);
    assert.equal(turnBetween(170, -170), 20);
  });
});
