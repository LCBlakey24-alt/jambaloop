// Whose turn it is to spin (owner, 22 December 2026: "give every person that's playing a chance to spin the wheel,
// not just the captain"). server.js owns the request, the draw and the rolling phase; this file owns the turns.
//
// `room.wheel` is plain data, so it travels in the TV's sealed copy (docs/ROOM_HANDOVER_2026-11-29.md):
//   rota      player keys in spinning order; whoever has just spun goes to the back
//   spun      keys that have had their spin this game
//   crew      this question's spinners: one, or a few who flick together when there are more players than questions
//   flicks    Map of key to signed turns a second (undefined for the Spin button)
//   coverAt   when the TV host or captain may spin for a crew that has done nothing
//   closesAt  after the first flick of a crew: the wheel goes then, with whoever has flicked
import { randomInt } from 'node:crypto';
import { positiveSetting } from './room-http.js';
import { roomTask } from './room-clock.js';
import { isConnected } from './room-presence.js';
import { BUTTON_FORCE, flickForce, flickLimits, isFlick, spinTime, spinTurns, wheelQuestionCount } from './public/wheel-turns.js';

// The times are settings only so that tests need not wait for them.
const coverMs = positiveSetting('WHEEL_COVER_MS', 20_000);
const crewMs = positiveSetting('WHEEL_CREW_MS', 8_000);
// After it stops, the topic and twist are held up this long before the question opens.
const holdMs = positiveSetting('WHEEL_HOLD_MS', 3_500);
const fixedSpinMs = positiveSetting('WHEEL_SPIN_MS', 0);

function shuffled(keys) {
  const order = [...keys];
  for (let at = order.length - 1; at > 0; at--) {
    const other = randomInt(at + 1);
    [order[at], order[other]] = [order[other], order[at]];
  }
  return order;
}

/** A new game: a fresh shuffled rota, and enough questions for everyone to have a spin. */
export function startWheel(room) {
  room.wheel = { rota: shuffled(room.players.keys()), spun: new Set(), crew: [], flicks: new Map(), coverAt: 0, closesAt: 0 };
  room.count = wheelQuestionCount(room.count, room.players.size);
}

/** The next question's spinners. People who are away are passed over and stay at the front for when they are back. */
export function readyWheel(room, now = Date.now()) {
  // A room kept from before the turns existed has no rota: it gets one now, without changing its length.
  const wheel = room.wheel ??= { rota: shuffled(room.players.keys()), spun: new Set() };
  wheel.rota = wheel.rota.filter(key => room.players.has(key));
  for (const key of room.players.keys()) if (!wheel.rota.includes(key)) wheel.rota.push(key);
  const here = wheel.rota.filter(key => isConnected(room, key, now));
  const waiting = here.filter(key => !wheel.spun.has(key));
  const left = Math.max(1, room.count - room.index);
  // Crews are as even as they can be: the players still to spin, shared over the questions still to come.
  wheel.crew = waiting.length ? waiting.slice(0, Math.ceil(waiting.length / left)) : (here.length ? here : wheel.rota).slice(0, 1);
  wheel.flicks = new Map();
  wheel.coverAt = now + coverMs;
  wheel.closesAt = 0;
}

const pending = room => room.wheel.crew.filter(key => room.players.has(key) && !room.wheel.flicks.has(key));

/** May the TV host or captain spin for them yet? Once the time is up, or at once if every spinner is away. */
function coverOpen(room, now) {
  return !room.wheel.flicks.size && (now >= room.wheel.coverAt || pending(room).every(key => !isConnected(room, key, now)));
}

/**
 * One press or flick. Returns `error` ([status, message]) if this key may not spin, `go: true` when the wheel should
 * start, or neither while the rest of the crew has yet to flick.
 */
export function takeFlick(room, key, speed, { controls, now = Date.now() }) {
  if (!room.wheel) readyWheel(room, now);
  const { crew, flicks } = room.wheel;
  if (speed !== undefined && typeof speed !== 'number') return { error: [400, 'That spin could not be read. Try again.'] };
  if (crew.includes(key) && flicks.has(key)) return {};
  const own = crew.includes(key);
  if (!own && !(controls && coverOpen(room, now))) {
    const names = crew.map(entry => room.players.get(entry)?.name).filter(Boolean);
    return { error: [403, names.length === 1 ? `It is ${names[0]}’s turn to spin.` : 'It is not your turn to spin.'] };
  }
  if (speed !== undefined && !isFlick(speed)) return { error: [400, 'Give the wheel a proper flick.'] };
  // Clamped here: a phone cannot claim a harder flick than the hardest there is.
  flicks.set(key, speed === undefined ? undefined : Math.sign(speed) * Math.min(Math.abs(speed), flickLimits.most));
  if (!own || !pending(room).length) return { go: true };
  room.wheel.closesAt ||= now + crewMs;
  return {};
}

/** The spin itself, from every flick put together. Only its length, turns and direction: never the topic. */
export function wheelSpin(room, now = Date.now()) {
  const speeds = [...room.wheel.flicks.values()];
  const force = Math.min(1, speeds.reduce((sum, speed) => sum + (speed === undefined ? BUTTON_FORCE : flickForce(speed)), 0));
  const push = speeds.reduce((sum, speed) => sum + (speed ?? 1), 0);
  const spin = fixedSpinMs || spinTime(force);
  return { force, turns: spinTurns(force), direction: push < 0 ? -1 : 1, lean: randomInt(-32, 33) / 100,
    starts: now, lands: now + spin, ends: now + spin + holdMs, duration: spin + holdMs };
}

/** The wheel has gone: this crew has had its turn, except anyone who was away for it. */
export function finishTurn(room, now = Date.now()) {
  const { wheel } = room;
  const had = wheel.crew.filter(key => wheel.flicks.has(key) || isConnected(room, key, now));
  for (const key of had) wheel.spun.add(key);
  wheel.rota = [...wheel.rota.filter(key => !had.includes(key)), ...had];
  wheel.closesAt = 0;
}

export function stopWheel(room) {
  clearTimeout(room.wheelTimer);
  room.wheelTimer = undefined;
}

/** One timer: the crew's last call once somebody has flicked, or the moment a turn may be covered. */
export function armWheel(room, { publish, spin }, now = Date.now()) {
  stopWheel(room);
  if (room.mode !== 'wheel' || room.phase !== 'ready' || !room.wheel) return;
  const { closesAt, coverAt } = room.wheel;
  if (!closesAt && coverAt <= now) return;
  room.wheelTimer = setTimeout(() => roomTask(room, 'wheel', () => {
    room.wheelTimer = undefined;
    if (room.mode !== 'wheel' || room.phase !== 'ready') return;
    if (room.wheel.closesAt) spin(room); else publish(room);
  }), Math.max(0, (closesAt || coverAt) - now) + 5);
  room.wheelTimer.unref?.();
}

/** A room back from its sealed copy: the clocks keep the time they had left. */
export function shiftWheel(room, gap) {
  for (const field of ['coverAt', 'closesAt']) if (room.wheel?.[field]) room.wheel[field] += gap;
  if (room.mode === 'wheel') for (const field of ['starts', 'lands']) if (room.motion?.[field]) room.motion[field] += gap;
}

/**
 * What a screen is told: names everyone can already see, whether this phone is spinning, and whether this screen may
 * spin for someone. Never a key.
 */
export function publicWheelTurn(room, key, { controls, now = Date.now() }) {
  if (room.mode !== 'wheel' || !room.wheel?.crew || !['ready', 'rolling'].includes(room.phase)) return undefined;
  const { crew, flicks, closesAt } = room.wheel;
  const seats = crew.filter(entry => room.players.has(entry));
  const view = {
    spinners: seats.slice(0, 6).map(entry => {
      const { id, name, avatar } = room.players.get(entry);
      return { id, name, avatar, flicked: flicks.has(entry) };
    }),
    size: seats.length, flicked: seats.filter(entry => flicks.has(entry)).length,
  };
  if (seats.includes(key)) view.mine = flicks.has(key) || room.phase === 'rolling' ? 'done' : 'now';
  if (room.phase !== 'ready') return view;
  if (closesAt) view.closesAt = closesAt;
  if (controls && view.mine !== 'now' && coverOpen(room, now)) {
    view.cover = true;
    view.away = pending(room).every(entry => !isConnected(room, entry, now));
  }
  return view;
}
