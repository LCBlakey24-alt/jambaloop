// Computer players in a live room: seating, plans and actions. The decisions live in computer-players.js.
//
// - A bot is an ordinary entry in room.players with a reserved key (computer:…) and `computer: {level}`. The HTTP
//   layer refuses any request carrying such a key, so nobody can act as a bot.
// - A bot acts only through the same internal functions the phone requests use (submitAnswer, the roll, Bank's
//   submitBank, the card table's submitCardTable, the race answer), with the same validation and receipts.
// - What a bot will do next is a plan, plain data in room.computerPlans (botKey → {kind, ref, due}), sealed with
//   the room. The one process timer (room.computerTimer) is transient and re-armed from `due` after a restart.
// - A plan holds only when to act. The choice is made at that moment, from the seat's own projection (and, for a
//   quiz question, the answer key read then). Nothing about a plan is ever sent to a client or logged.
import { randomInt } from 'node:crypto';
import { publicBank, submitBank } from './bank-room.js';
import { publicCardTable, submitCardTable } from './card-table-room.js';
import { publicRaceState } from './quiz-race.js';
import { roomTask } from './room-clock.js';
import {
  COMPUTER_AVATAR, COMPUTER_KEY_PREFIX, COMPUTER_LEVELS, COMPUTER_LIMIT, answerDelay, bankMove, boardLane, chooseAnswer,
  circuitMove, computerLevelName, computerName, isComputer, isComputerKey, randomSource, supportsComputers, symbolDelay,
  symbolTap, timeScale, turnDelay,
} from './computer-players.js';

export const computerEntries = room => [...room.players].filter(([key]) => isComputerKey(key));
export const humanEntries = room => [...room.players].filter(([key]) => !isComputerKey(key));
export const humanCount = room => humanEntries(room).length;
const seedRoom = room => { if (!Number.isSafeInteger(room.computerSeed)) room.computerSeed = randomInt(0, 2 ** 32); };
const scale = () => timeScale();

/** A new bot, seated like a phone that joined. `newId` makes the public id and the key's tail. */
export function addComputer(room, level, { newId, resetPlayer }) {
  if (!COMPUTER_LEVELS.includes(level)) return [400, 'Choose Easy, Medium or Hard.'];
  if (!supportsComputers(room.mode)) return [409, 'Computer players are not available in this game.'];
  if (computerEntries(room).length + (room.computerBench?.size ?? 0) >= COMPUTER_LIMIT) return [409, `A room can have up to ${COMPUTER_LIMIT} computer players.`];
  const name = computerName([...room.players.values(), ...room.waiting.values(), ...(room.computerBench?.values() ?? [])].map(player => player.name));
  if (!name) return [409, 'No more computer players can join this room.'];
  seedRoom(room);
  const id = newId();
  const player = { id, name, ready: true, returning: true, avatar: COMPUTER_AVATAR, computer: { level } };
  resetPlayer(player);
  room.players.set(COMPUTER_KEY_PREFIX + id, player);
  return [204];
}

export function removeComputer(room, id) {
  for (const holder of [room.players, room.computerBench]) {
    for (const [key, player] of holder ?? []) {
      if (!isComputerKey(key) || player.id !== id) continue;
      holder.delete(key);
      room.computerPlans?.delete(key);
      return [204];
    }
  }
  return [204];
}

/**
 * After the room changes game (resetGame): a game without bot support sets every bot aside on the bench; a game
 * with support seats them again, as many as its player limit allows beside the people. People always come first.
 */
export function seatComputers(room, { fits }) {
  room.computerBench ??= new Map();
  const bench = room.computerBench;
  for (const [key, player] of computerEntries(room)) {
    if (supportsComputers(room.mode) && fits(room.players.size + room.waiting.size)) break;
    room.players.delete(key);
    bench.set(key, player);
  }
  if (supportsComputers(room.mode)) {
    // Earliest benched first, so the same bots come back in the same order.
    for (const [key, player] of bench) {
      if (!fits(room.players.size + room.waiting.size + 1)) break;
      bench.delete(key);
      room.players.set(key, player);
    }
  }
  if (!bench.size) delete room.computerBench;
  room.computerPlans?.clear();
}

/** A person joining a lobby that bots have filled takes the latest bot's seat (it waits on the bench). */
export function makeRoomForPerson(room, { full }) {
  if (room.phase !== 'lobby' || !full()) return false;
  const latest = computerEntries(room).at(-1);
  if (!latest) return false;
  room.players.delete(latest[0]);
  (room.computerBench ??= new Map()).set(latest[0], latest[1]);
  room.computerPlans?.delete(latest[0]);
  return !full();
}

/** The lobby control's data, for the TV and the captain only. */
export function publicComputers(room, { fits }) {
  const seated = computerEntries(room).map(([, player]) => ({ id: player.id, name: player.name, level: player.computer.level }));
  const benched = room.computerBench?.size ?? 0;
  const supported = supportsComputers(room.mode);
  const total = seated.length + benched;
  return { supported, players: seated, benched, limit: COMPUTER_LIMIT,
    canAdd: supported && !room.picker && total < COMPUTER_LIMIT && fits(room.players.size + room.waiting.size + 1),
    levels: COMPUTER_LEVELS.map(id => ({ id, name: computerLevelName(id) })) };
}

// ---- Plans ----

function wantFor(room, key, player, now) {
  const level = player.computer?.level ?? 'medium';
  const random = randomSource(room);
  if (!supportsComputers(room.mode)) return undefined;
  if (room.phase === 'question' && !room.privateQuestions && player.lives !== 0 && !room.answers.has(key) && room.questions[room.index]) {
    return { kind: 'answer', ref: `answer:${room.game}:${room.index}:${room.questionVersion ?? 0}`,
      due: () => {
        const window = room.ends ? room.ends - room.opened : 0;
        return room.opened + answerDelay(level, room.questions[room.index], random, { window, scale: scale() });
      } };
  }
  if (room.mode === 'board' && room.phase === 'ready' && room.teams.length) {
    const team = room.teams[room.index % room.teams.length];
    const members = [...room.players].filter(([, entry]) => entry.team === team?.id);
    // A team with a person on it rolls for itself; an all-computer team's first bot rolls.
    if (members.length && members.every(([memberKey]) => isComputerKey(memberKey)) && members[0][0] === key) {
      return { kind: 'roll', ref: `roll:${room.game}:${room.index}`, due: () => now + turnDelay(level, random, scale()) };
    }
  }
  if (room.mode === 'bank' && room.phase === 'bank-turn' && room.bank?.currentPlayerId === player.id && ['opening', 'playing'].includes(room.bank.phase)) {
    return { kind: 'bank', ref: `bank:${room.game}:${room.bank.revision}`, due: () => now + turnDelay(level, random, scale()) };
  }
  if (room.mode === 'colourcircuit' && room.phase === 'card-table' && room.cardTable?.phase === 'playing' && room.cardTable.currentPlayerId === player.id) {
    return { kind: 'card', ref: `card:${room.game}:${room.cardTable.revision}`, due: () => now + turnDelay(level, random, scale()) };
  }
  if (room.mode === 'quizrace' && room.race && ['race-countdown', 'race'].includes(room.phase)) {
    const racer = room.race.racers.get(key);
    const question = racer?.question;
    if (!question || racer.finishedAt !== undefined || room.race.finished) return undefined;
    // Race plans are kept in race-clock time and checked on the race tick, so a pause or a restart simply holds them.
    return { kind: 'race', ref: `race:${room.game}:${room.league?.round ?? 0}:${question.id}`,
      due: () => {
        const window = question.deadline ? question.deadline - question.started : 0;
        return question.started + (question.item.tiles ? symbolDelay(level, random, { window, scale: scale() })
          : answerDelay(level, question.item, random, { window, scale: scale() }));
      } };
  }
  return undefined;
}

/**
 * Works out what each bot will do next and arms the room's one timer. Called after every published change; cheap
 * and idempotent (a plan whose step has not changed is kept as it is).
 */
export function planComputers(room, hooks, now = Date.now()) {
  const bots = computerEntries(room);
  if (!bots.length && !room.computerPlans?.size) return disarm(room);
  const plans = room.computerPlans ??= new Map();
  const wanted = new Set();
  for (const [key, player] of bots) {
    const want = wantFor(room, key, player, now);
    if (!want) continue;
    wanted.add(key);
    let plan = plans.get(key);
    if (plan?.ref !== want.ref) plans.set(key, plan = { kind: want.kind, ref: want.ref, due: want.due() });
    if (plan.kind !== 'answer' || plan.done) continue;
    // A paused question holds a bot's remaining think time; resuming gives it back.
    if (room.pausedAt) { if (plan.held === undefined) plan.held = Math.max(0, plan.due - room.pausedAt); }
    else if (plan.held !== undefined) { plan.due = now + Math.max(plan.held, 600 * scale()); delete plan.held; }
    if (room.ends) plan.due = Math.min(plan.due, room.ends - 300 * scale());
  }
  for (const key of [...plans.keys()]) if (!wanted.has(key)) plans.delete(key);
  arm(room, hooks, now);
}

function disarm(room) {
  clearTimeout(room.computerTimer);
  room.computerTimer = undefined;
  room.computerTimerDue = undefined;
}

function arm(room, hooks, now) {
  let due = Infinity;
  for (const plan of room.computerPlans.values()) {
    if (plan.kind === 'race' || plan.done || plan.held !== undefined) continue;
    due = Math.min(due, plan.due);
  }
  if (due === Infinity) return disarm(room);
  if (room.computerTimer && room.computerTimerDue === due) return;
  disarm(room);
  room.computerTimerDue = due;
  room.computerTimer = setTimeout(() => roomTask(room, 'computer', () => {
    room.computerTimer = undefined;
    room.computerTimerDue = undefined;
    runDue(room, hooks);
  }), Math.max(0, due - now));
  room.computerTimer.unref?.();
}

function runDue(room, hooks, now = Date.now()) {
  for (const [key, plan] of [...(room.computerPlans?.entries() ?? [])]) {
    if (plan.kind === 'race' || plan.done || plan.held !== undefined || plan.due > now) continue;
    const player = room.players.get(key);
    const want = player && wantFor(room, key, player, now);
    if (want?.ref !== plan.ref) { room.computerPlans.delete(key); continue; }
    plan.done = true;
    act(room, key, player, plan, hooks);
  }
  planComputers(room, hooks);
}

function act(room, key, player, plan, hooks) {
  const level = player.computer.level;
  const random = randomSource(room);
  if (plan.kind === 'answer') {
    // The answer key is read here, at the bot's own answer time, and turned into one choice.
    const question = room.questions[room.index];
    const option = chooseAnswer(level, question, random, { estimateLimit: hooks.estimateLimit });
    return hooks.answer(room, key, { option, index: room.index, game: room.game, questionVersion: room.questionVersion ?? 0 });
  }
  if (plan.kind === 'roll') {
    const team = room.teams[room.index % room.teams.length];
    if (hooks.needsLane(room, team)) hooks.lane(room, key, { path: boardLane(level, random), game: room.game, index: room.index });
    return hooks.roll(room, key, { game: room.game, index: room.index });
  }
  if (plan.kind === 'bank') {
    // Exactly the projection the bot's phone would receive.
    const view = publicBank(room, key);
    const move = view && bankMove(level, view, random);
    if (!move) return;
    return submitBank(room, key, { game: room.game, gameId: view.gameId, turnId: view.turnId, revision: view.revision,
      actionId: 'computer-' + view.turnId + '-' + view.revision, ...move }, hooks.publish);
  }
  if (plan.kind === 'card') {
    const view = publicCardTable(room, key);
    const move = view && circuitMove(level, view, random);
    if (!move) return;
    return submitCardTable(room, key, { game: room.game, gameId: view.gameId, turnId: view.turnId, revision: view.revision,
      actionId: 'computer-' + view.turnId + '-' + view.revision, ...move }, hooks.publish);
  }
}

/** The move a bot would make right now, through the hooks (used by the tests to replay one decision). */
export function computerTurn(room, key, hooks) {
  const player = room.players.get(key);
  const want = player && wantFor(room, key, player, Date.now());
  return want && want.kind !== 'race' ? act(room, key, player, { kind: want.kind }, hooks) : undefined;
}

/** On the race tick (race clock): every bot whose planned answer time has come answers its own question. */
export function raceComputers(room, hooks) {
  if (!room.race || !room.computerPlans?.size) return;
  for (const [key, plan] of [...room.computerPlans]) {
    if (plan.kind !== 'race' || plan.done || plan.due > room.race.time) continue;
    const player = room.players.get(key);
    const want = player && wantFor(room, key, player, Date.now());
    if (want?.ref !== plan.ref) { room.computerPlans.delete(key); continue; }
    plan.done = true;
    // The bot's own racer view, as its phone would get it.
    const own = publicRaceState(room.race, key, false).own?.question;
    if (!own) continue;
    const random = randomSource(room);
    const level = player.computer.level;
    const option = own.symbols ? symbolTap(level, own.symbols, random)
      : chooseAnswer(level, room.race.racers.get(key).question.item, random);
    hooks.raceAnswer(room, key, { game: room.game, raceRound: room.league?.round ?? 0, questionId: own.id, option });
  }
}

/** After a sealed handover: wall-clock plans move on by the time the room was away, like the question clock. */
export function reviveComputers(room, gap) {
  for (const plan of room.computerPlans?.values() ?? []) if (plan.kind !== 'race' && Number.isFinite(plan.due)) plan.due += gap;
}
export const stopComputers = disarm;

export { isComputer, isComputerKey };
