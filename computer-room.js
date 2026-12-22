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
import { bankCallerKey, publicBank, submitBank } from './bank-room.js';
import { cardTableCallerKey, publicCardTable, submitCardTable } from './card-table-room.js';
import { publicParty } from './party-games.js';
import { canPass, usesTwists } from './public/quiz-twists.js';
import { publicRaceState } from './quiz-race.js';
import { roomTask } from './room-clock.js';
import { publicStrike, submitStrike } from './strike-room.js';
import { publicOffer, submitOffer } from './offer-room.js';
import { publicSlam, slamStepFor, submitSlam } from './slam-room.js';
import { liveMainEvent, mainEventStep, publicMainEvent, submitMainEvent } from './main-event-room.js';
import { cardClashStep, liveCardClash, publicCardClash, submitCardClash } from './card-clash-room.js';
import { chooseAttack, choosePick, rngFrom as cardClashRng } from './card-clash-strategy.js';
import { PICKABLE } from './public/card-clash-roster.js';
import { TRAY } from './public/over-the-edge/pusher.js';
import { ROSTER } from './public/slam-deck-roster.js';
import {
  COMPUTER_AVATAR, COMPUTER_KEY_PREFIX, COMPUTER_LEVELS, COMPUTER_LIMIT, answerDelay, bankMove, boardLane, bowlShot, bowlView, brainAnswer,
  brainQuestionLevel, brokerMove, chooseAnswer, circuitMove, computerLevelName, computerName, dangerPass, diceChoice, gridPick,
  computerModes, isComputer, isComputerKey, mainEventMove, moreLessVote, randomSource, slamSignature, slamStat, supportsComputers, symbolDelay, symbolTap,
  timeScale, trayChute, turnDelay,
} from './computer-players.js';

export const computerEntries = room => [...room.players].filter(([key]) => isComputerKey(key));
export const humanEntries = room => [...room.players].filter(([key]) => !isComputerKey(key));
export const humanCount = room => humanEntries(room).length;
const seedRoom = room => { if (!Number.isSafeInteger(room.computerSeed)) room.computerSeed = randomInt(0, 2 ** 32); };
const scale = () => timeScale();
// Card Clash: Easy plays at random, Medium goes for its strongest moves, Hard also learns from its own blocked attacks.
const CARD_CLASH_STRATEGY = Object.freeze({ easy: 'random', medium: 'best', hard: 'learner' });
const wrestlingPause = random => Math.round((6000 + random() * 2000) * scale());
const beforeWrestlingDeadline = (at, deadline, now) =>
  Number.isFinite(deadline) && deadline > 0 ? Math.max(now, Math.min(at, deadline - 300 * scale())) : at;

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
  return { supported, players: seated, benched, limit: COMPUTER_LIMIT, modes: computerModes,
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
  // A party game's question (More or Less, Brain Ladder, a Grid Gambit square): timed from when the bot first saw
  // it (this plan is made on the publish that showed it), with the same reading time, floor and deadline margin.
  const partyAnswer = (ref, item) => ({ kind: 'party', ref, due: () => now + answerDelay(level, item, random,
    { window: room.ends ? Math.max(0, room.ends - now) : 0, scale: scale() }) });
  const party = room.party;
  if (room.mode === 'moreless' && room.phase === 'moreless-vote' && party?.type === 'moreless' && room.moreLessAlive?.has(key) && !party.votes.has(key)) {
    return partyAnswer(`moreless:${room.game}:${room.index}`, party.question);
  }
  if (room.mode === 'brain' && room.phase === 'brain-question' && party?.type === 'brain' && party.question && (party.lives.get(key) ?? 0) > 0 && !party.entries.has(key)) {
    return partyAnswer(`brain:${room.game}:${room.index}`, { prompt: party.question.prompt, difficulty: brainQuestionLevel(party.question.level) });
  }
  if (room.mode === 'gridgambit' && party?.type === 'gridgambit' && party.active === key) {
    if (room.phase === 'grid-pick') return { kind: 'grid', ref: `grid:${room.game}:${party.turn}:pick`, due: () => now + turnDelay(level, random, scale()) };
    if (room.phase === 'grid-question' && party.selected) {
      const prompt = publicParty(room, key)?.question?.prompt;
      return partyAnswer(`grid:${room.game}:${party.turn}:answer`, { prompt });
    }
  }
  // Dice Rally: a private bank-or-ride choice before the captain or TV rolls.
  if (room.mode === 'dice' && room.phase === 'ready' && usesTwists(room.mode, room.classicRules) && !room.diceChoices?.has(key)) {
    return { kind: 'dice', ref: `dice:${room.game}:${room.index}`, due: () => now + turnDelay(level, random, scale()) };
  }
  if (room.mode === 'board' && room.phase === 'ready' && room.teams.length) {
    const team = room.teams[room.index % room.teams.length];
    const members = [...room.players].filter(([, entry]) => entry.team === team?.id);
    // A team with a person on it rolls for itself; an all-computer team's first bot rolls.
    if (members.length && members.every(([memberKey]) => isComputerKey(memberKey)) && members[0][0] === key) {
      return { kind: 'roll', ref: `roll:${room.game}:${room.index}`, due: () => now + turnDelay(level, random, scale()) };
    }
  }
  // At a crewed table (big groups) the bot plays only when it holds its crew's call.
  if (room.mode === 'bank' && room.phase === 'bank-turn' && room.bank && bankCallerKey(room) === key && ['opening', 'playing'].includes(room.bank.phase)) {
    return { kind: 'bank', ref: `bank:${room.game}:${room.bank.revision}`, due: () => now + turnDelay(level, random, scale()) };
  }
  if (room.mode === 'colourcircuit' && room.phase === 'card-table' && room.cardTable?.phase === 'playing' && cardTableCallerKey(room) === key) {
    return { kind: 'card', ref: `card:${room.game}:${room.cardTable.revision}`, due: () => now + turnDelay(level, random, scale()) };
  }
  // ---- Phase 3 ----
  // A turn the bot takes against a stored deadline: the usual turn pause, never later than just before it.
  const turnBy = (ref, deadline) => ({ kind: 'turn', ref, due: () => {
    const at = now + turnDelay(level, random, scale());
    return Number.isFinite(deadline) && deadline > 0 ? Math.max(now, Math.min(at, deadline - 300 * scale())) : at;
  } });
  // Pinfall Party: its own ball (Classic and Final Pin), or its lock-in for the shared throw (Pin Storm, Last Pin Standing).
  if (room.mode === 'strike' && room.strike?.phase === 'aim' && room.phase === 'strike-aim') {
    const state = room.strike;
    if (state.volley) {
      if (state.volley.throwIds[player.id] && !state.volley.entries[player.id]) return turnBy(`strike:${room.game}:v${state.volley.n}:${state.volley.reopened}`, state.volley.deadline);
    } else if (state.active?.id === player.id) return turnBy(`strike:${room.game}:${state.active.throwId}`);
  }
  // The Night Broker: a tipster's claim while the room is asked, a team vote, or the contestant's next step.
  if (room.mode === 'offer' && room.offer?.phase === 'turn' && room.phase === 'offer-turn') {
    const view = publicOffer(room, key);
    const actions = new Set(view?.availableActions ?? []);
    const turn = view?.turn;
    if (actions.has('claim')) return turnBy(`offer:${room.game}:${view.turnId}:claim:${turn.ask.round}`, turn.ask.endsAt);
    if (actions.has('vote') && view.myVote === undefined) return turnBy(`offer:${room.game}:${view.turnId}:vote:${turn.offers.length}:${turn.stage}`);
    // In a team turn the locker hand rotates round the team (offer-game.js teamHand): a bot picks, asks or opens
    // only when the hand is its own. A bot that is its team's captain names the spoiler, because only the captain may.
    const own = ['pick', 'open', 'ask', 'decide'].some(type => actions.has(type));
    if (own || actions.has('spot')) return turnBy(`offer:${room.game}:${view.revision}`);
  }
  // Tumble Tray: its answer to the round's question (or, in Pot mode, to its own pot question), and its own drops.
  if (room.mode === 'edge' && party?.type === 'edge') {
    if (room.phase === 'edge-question' && party.question && party.seats.includes(key) && !party.answers.has(key)) {
      return partyAnswer(`edge:${room.game}:${room.index}:question`, { prompt: party.question.prompt });
    }
    if (room.phase === 'edge-pot' && party.question && party.pot?.key === key && !party.answers.has(key)) {
      return partyAnswer(`edge:${room.game}:pot:${party.asked}`, { prompt: party.question.prompt });
    }
    if (room.phase === 'edge-drop' && party.dropper === key) {
      return { kind: 'edge', ref: `edge:${room.game}:drop:${party.dropIndex}`, due: () => now + turnDelay(level, random, scale()) };
    }
  }
  // Turnbuckle Tussle · Card Clash: its card pick, and its attack on its turn (or its lock-in for a round). Like the
  // Main Event it waits for the TV's show beat, then a person-like pause, never past the clock.
  if (liveCardClash(room) && room.phase === 'card-clash') {
    const step = cardClashStep(room);
    if (step?.actorIds?.includes(player.id) && ['pick', 'turn', 'round'].includes(step.phase)) {
      return { kind: 'turn', ref: `card-clash:${room.game}:${step.turnId}`, due: () => {
        const delay = step.phase === 'pick' ? turnDelay(level, random, scale()) : wrestlingPause(random);
        return beforeWrestlingDeadline(Math.max(now, step.showUntil ?? now) + delay, step.deadline, now);
      } };
    }
    return undefined;
  }
  // Turnbuckle Tussle · Main Event: its pick or spin, its move on its turn, and its reaction when it is the target.
  // The bot waits for the TV's show beat like a person watching, then takes the usual turn pause, never past the clock.
  if (liveMainEvent(room) && room.phase === 'main-event') {
    const step = mainEventStep(room);
    // A Tournament spectator makes its ringside call for the bout, a beat after the roll-off shows.
    if (step?.callerIds?.includes(player.id)) {
      return { kind: 'turn', ref: `main-event:${room.game}:call:${step.boutId}`, due: () => Math.max(now, step.showUntil ?? now) + turnDelay(level, random, scale()) };
    }
    // A bot that is out of a Battle Royal or Gauntlet cheers once a round, from the crowd.
    if (step?.cheerIds?.includes(player.id) && !step.actorIds?.includes(player.id)) {
      return { kind: 'turn', ref: `main-event:${room.game}:cheer:${step.turnId}`, due: () => {
        const at = Math.max(now, step.showUntil ?? now) + turnDelay(level, random, scale());
        return Number.isFinite(step.deadline) ? Math.max(now, Math.min(at, step.deadline - 600 * scale())) : at;
      } };
    }
    if (step?.actorIds?.includes(player.id) && ['pick', 'pack', 'turn', 'reaction', 'round'].includes(step.phase)) {
      return { kind: 'turn', ref: `main-event:${room.game}:${step.turnId}`, due: () => {
        const delay = step.phase === 'turn' || step.phase === 'round'
          ? wrestlingPause(random) : turnDelay(level, random, scale());
        return beforeWrestlingDeadline(Math.max(now, step.showUntil ?? now) + delay, step.deadline, now);
      } };
    }
    return undefined;
  }
  // Turnbuckle Tussle: the bell question, the stat call as first striker, and the Signature choice.
  if (room.mode === 'slamdeck' && room.slam && room.phase === 'slam') {
    const state = room.slam;
    // In stables this is the bot's own stable's step, until the bot has voted (slam-room.js).
    const step = slamStepFor(room, key, now);
    if (step === 'answer' || step === 'choose' || step === 'signature') {
      return { kind: 'turn', ref: `slam:${room.game}:${state.boutId}:${step}`, due: () => {
        const wait = wrestlingPause(random);
        const reading = step === 'answer' && state.question ? answerDelay(level, { prompt: state.question.prompt }, random,
          { window: Math.max(0, state.deadline - now), scale: scale() }) : 0;
        return beforeWrestlingDeadline(now + Math.max(wait, reading), state.deadline, now);
      } };
    }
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
    if (!timedKinds.has(plan.kind) || plan.done) continue;
    // A paused question holds a bot's remaining think time; resuming gives it back.
    if (room.pausedAt) { if (plan.held === undefined) plan.held = Math.max(0, plan.due - room.pausedAt); }
    else if (plan.held !== undefined) { plan.due = now + Math.max(plan.held, 600 * scale()); delete plan.held; }
    if (room.ends) plan.due = Math.min(plan.due, room.ends - 300 * scale());
  }
  for (const key of [...plans.keys()]) if (!wanted.has(key)) plans.delete(key);
  arm(room, hooks, now);
}

// Plans that answer a question against its clock: a pause holds their remaining time, and they never go past the deadline.
// A Tumble Tray drop runs on the room's drop timer too.
const timedKinds = new Set(['answer', 'party', 'edge']);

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
  // While the room is paused nobody may act (every submit refuses); resuming publishes and re-arms.
  if (due === Infinity || room.pausedAt) return disarm(room);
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
    // An earlier bot's action may already have moved the game on and planned this bot afresh: keep that new plan.
    if (room.computerPlans.get(key) !== plan) continue;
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
    const question = room.questions[room.index];
    const body = { index: room.index, game: room.game, questionVersion: room.questionVersion ?? 0 };
    // Spin the Wheel's Danger: the hold-back choice comes first and never looks at the answer key.
    if (canPass(room.mode, room.classicRules, room.motion) && dangerPass(level, question, random)) return hooks.pass(room, key, body);
    // The answer key is read here, at the bot's own answer time, and turned into one choice.
    const option = chooseAnswer(level, question, random, { estimateLimit: hooks.estimateLimit });
    return hooks.answer(room, key, { option, ...body });
  }
  if (plan.kind === 'dice') {
    const choice = diceChoice(level, shownScores(room, key), random);
    return hooks.dice(room, key, { game: room.game, index: room.index, choice });
  }
  if (plan.kind === 'grid') {
    // The board exactly as the bot's phone gets it: topics, values and used squares, never a question.
    const view = publicParty(room, key);
    const tile = view?.board && gridPick(level, view.board, shownScores(room, key), random);
    if (!tile) return;
    return hooks.party(room, key, { game: room.game, index: room.index, turn: view.turn, action: 'pick', tile });
  }
  if (plan.kind === 'party') {
    // The answer key is read here, at the bot's own answer time, like a quiz question.
    const party = room.party;
    if (room.mode === 'moreless') {
      const [first, second] = party.question.options;
      const correct = (party.question.direction === 'less' ? first.value < second.value : first.value > second.value) ? 0 : 1;
      return hooks.party(room, key, { game: room.game, index: room.index, action: 'vote', option: moreLessVote(level, party.question, correct, random) });
    }
    if (room.mode === 'brain') {
      return hooks.party(room, key, { game: room.game, index: room.index, action: 'answer', option: brainAnswer(level, party.question, random) });
    }
    if (room.mode === 'edge') {
      return hooks.party(room, key, { game: room.game, index: room.index, action: 'answer', option: chooseAnswer(level, party.question, random) });
    }
    if (room.mode === 'gridgambit') {
      const tile = gridTile(party);
      if (!tile) return;
      return hooks.party(room, key, { game: room.game, index: room.index, turn: party.turn, action: 'answer', tile: party.selected,
        option: chooseAnswer(level, tile, random) });
    }
  }
  if (plan.kind === 'edge') {
    // The rounded tray picture a phone gets: never the exact tray, the seed or a landing offset.
    const view = publicParty(room, key);
    if (!view?.yourDrop) return;
    return hooks.party(room, key, { game: room.game, index: room.index, action: 'drop', drop: view.drop,
      chute: trayChute(level, view.picture, TRAY.front, random), dropId: 'computer-' + view.drop + '-' + player.id.slice(0, 16) });
  }
  if (plan.kind === 'turn') return actTurn(room, key, player, level, random, hooks);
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

// Phase 3 turns, each from the projection the bot's phone would receive, through the game's own submit function.
function actTurn(room, key, player, level, random, hooks) {
  if (room.mode === 'strike') {
    const shot = bowlView(publicStrike(room, key), player.id);
    if (!shot) return;
    return submitStrike(room, key, { game: room.game, throwId: shot.throwId, ...bowlShot(level, shot, random) }, hooks.publish);
  }
  if (room.mode === 'offer') {
    const view = publicOffer(room, key);
    const move = view && brokerMove(level, view, random);
    if (!move) return;
    const body = { game: room.game, gameId: view.gameId, turnId: view.turnId, revision: view.revision, ...move };
    if (move.type === 'claim') body.round = view.turn.ask.round;
    // One action id per decision: a retry of the same step is recognised, a new step never collides.
    body.actionId = ['computer', move.type, view.turnNumber, move.type === 'claim' ? 'r' + body.round : move.type === 'vote' ? move.stage + move.offerNumber : view.revision].join('-');
    return submitOffer(room, key, body, hooks.publish);
  }
  if (room.mode === 'slamdeck' && liveCardClash(room)) {
    // The bot reads only its own phone's view: its own card's ratings and what its own attacks have shown.
    const view = publicCardClash(room, key);
    const me = view?.me;
    if (!me) return;
    const rng = cardClashRng(random);
    const body = { game: room.game, gameId: view.gameId, turnId: view.turnId };
    if (me.canPick) {
      const pick = choosePick(view, rng, { pickable: PICKABLE });
      const result = submitCardClash(room, key, { ...body, actionId: 'computer-pick-' + view.gameId, ...(pick.random ? { type: 'random' } : { type: 'pick', cardId: pick.cardId }) }, hooks.publish);
      // A card someone took a moment ago: take Random instead.
      if (result[0] !== 204) return submitCardClash(room, key, { ...body, actionId: 'computer-random-' + view.gameId, type: 'random' }, hooks.publish);
      return result;
    }
    if (!me.canAct && !me.canLock) return;
    const choice = chooseAttack(CARD_CLASH_STRATEGY[level] ?? 'best', view, rng);
    if (!choice) return;
    return submitCardClash(room, key, { ...body, actionId: 'computer-' + view.turnId, type: 'attack', ...choice }, hooks.publish);
  }
  if (room.mode === 'slamdeck' && liveMainEvent(room)) {
    const view = publicMainEvent(room, key);
    // The bot reads the match without anyone's locked-in round choices or ringside calls (they are private).
    const state = room.mainEvent.state;
    const observed = view?.ruleset === 'move-match' ? {log:state.log} : {...state, choices:{}};
    const move = view?.me && mainEventMove(level, view, observed, random);
    if (!move) return;
    const actionId = move.type === 'call' ? 'computer-call-' + view.boutId : move.type === 'cheer' ? 'computer-cheer-' + view.turnId : 'computer-' + view.turnId;
    return submitMainEvent(room, key, { game: room.game, gameId: view.gameId, turnId: view.turnId, actionId, ...move }, hooks.publish);
  }
  if (room.mode === 'slamdeck') {
    const view = publicSlam(room, key);
    const me = view?.me;
    if (!me) return;
    const body = { game: room.game, gameId: view.gameId, boutId: view.boutId };
    const stats = ROSTER.find(item => item.id === me.card?.id)?.stats;
    // The bell question's answer key is read here, at the bot's own answer time, like any quiz bot's.
    if (me.canAnswer) return submitSlam(room, key, { ...body, type: 'answer', actionId: 'computer-answer-' + view.boutId, choice: chooseAnswer(level, room.slam.question, random) }, hooks.publish);
    if (me.canChoose && stats) return submitSlam(room, key, { ...body, type: 'choose', actionId: 'computer-choose-' + view.boutId, stat: slamStat(level, stats, random) }, hooks.publish);
    if (me.canSignature) return submitSlam(room, key, { ...body, type: 'signature', actionId: 'computer-signature-' + view.boutId, use: slamSignature(level, stats, view.stat, random) }, hooks.publish);
  }
}

/** The question behind Grid Gambit's selected square (server side, read at the bot's answer time). */
function gridTile(party) {
  for (const column of party.columns ?? []) {
    const index = column.questions.findIndex((_, at) => column.category + ':' + (at + 1) === party.selected);
    if (index >= 0) return column.questions[index];
  }
}

/**
 * The scores the bot may weigh up: only what the TV shows the whole room. While scores are hidden between
 * checkpoints that is the last checkpoint. Team games compare team totals. `left` counts the questions to come.
 */
export function shownScores(room, key) {
  const player = room.players.get(key);
  const hidden = room.scoreInterval > 1 && room.phase !== 'finished';
  const shown = (id, live) => hidden ? room.lastScoreBreak?.get(id)?.row.score ?? 0 : live;
  const team = room.teams?.length ? room.teams[player?.team] : undefined;
  const rows = team ? room.teams.map(side => ({ mine: side === team, score: shown(side.id, side.score) }))
    : [...room.players].map(([other, entry]) => ({ mine: other === key, score: shown(entry.id, entry.score) }));
  const own = rows.find(row => row.mine)?.score ?? 0;
  const best = Math.max(0, ...rows.filter(row => !row.mine).map(row => row.score));
  const left = room.mode === 'gridgambit' ? Math.max(0, (room.count ?? 0) - (room.party?.used?.size ?? 0)) : Math.max(1, (room.count ?? 1) - room.index);
  return { own, best, left };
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
