// Pinfall Party (bowling), stage 1: Classic. The authoritative room adapter.
//
// The server owns the bowling order, the active bowler, every throwId, the start spot and perfect zone, the lane
// simulation, the pins, the scorecard and the winner. A phone sends only {throwId, aim, power, style}: the values
// its own clock read at the two Stop presses. The server checks them, runs the simulation once, stores the
// outcome and publishes it; a retried throwId gets the stored outcome back and never rolls a second ball.
//
// Room state (room.strike) is plain data, so the sealed handover (room-handover.js) carries it. The replay and
// idle timers are process-only (TRANSIENT) and are re-armed from the stored deadlines by armStrike, which
// server.js calls from resumeTimers. The match seed stays here: clients get the current ball's spot and zone.
import {randomInt, randomUUID} from 'node:crypto';
import {laneFor, rackPins, simulate, TICKS_PER_SECOND} from './public/strike-sim.js';
import {isStrikeStyle, launchFor, pickAims, powerWord, round3, shotFor, strikeStyles, zoneFor} from './public/strike-meters.js';
import {defaultStrikeFrames, scoreCard, strikeFrameOptions} from './public/strike-score.js';
import {captainCovers, isConnected} from './room-presence.js';
import {placementRanks} from './result-ranks.js';

export const STRIKE_MIN_PLAYERS = 1;
export const STRIKE_MAX_PLAYERS = 8;
export const IDLE_NUDGE_MS = 45_000;
const HOLD_MS = 1800; // the result stays on screen before the next ball
const STRIKE_REPLAY_MS = 3000; // the slow replay of a strike
const RECEIPT_LIMIT = 64;
const TOKEN = /^[A-Za-z0-9._:-]{1,96}$/;
const replayScale = () => {
  const scale = Number(process.env.STRIKE_REPLAY_SCALE);
  return scale > 0 && scale <= 1 ? scale : 1; // shortens replays in browser tests only; never set in production
};

const liveStrike = room => room.mode === 'strike' && Boolean(room.strike);
const keyOf = (room, id) => [...room.players].find(([, player]) => player.id === id)?.[0];
const controls = (room, key) => key === room.host || Boolean(room.captain && key === room.captain);
// The TV host decides about an absent bowler. While the TV itself is gone, the captain may make the same choice
// with the same checks (as Bank's disconnected-turn pass).
const mayDecideAbsent = (room, key) => key === room.host || captainCovers(room, key);

/** A throw's public summary: the same object for the first answer and for every retry. */
const receiptOf = last => ({throwId: last.throwId, id: last.id, frame: last.frame, ball: last.ball,
  knocked: last.knocked, call: last.call, perfect: last.launch.perfect});

function clearStrikeTimers(room) {
  clearTimeout(room.strikeTimer);
  clearTimeout(room.strikeIdle);
  room.strikeTimer = undefined;
  room.strikeIdle = undefined;
}
export {clearStrikeTimers};

function newTurn(state, id, now) {
  state.active = {id, throwId: 'throw-' + randomUUID(), issuedAt: now};
}

function cardOf(state, id) { return state.cards[id]; }

/** The next bowler in this frame round, or the next round, or the end of the match. */
function nextBowler(room, now) {
  const state = room.strike;
  while (state.queue.length) {
    const id = state.queue.shift();
    const card = cardOf(state, id);
    if (card && !card.dnf && !scoreCard(card.rolls, state.frames).complete) { newTurn(state, id, now); return; }
  }
  const remaining = state.order.filter(id => !state.cards[id].dnf && !scoreCard(state.cards[id].rolls, state.frames).complete);
  if (!remaining.length || state.round >= state.frames) { finish(room); return; }
  state.round++;
  state.queue = [...remaining];
  newTurn(state, state.queue.shift(), now);
}

function finish(room) {
  const state = room.strike;
  state.phase = 'finished';
  state.active = null;
  room.phase = 'finished';
  room.ceremony = {starts: Date.now(), skipped: false};
  // Bowling has no quiz answers, speed awards or question statistics.
  room.awards = [];
}

function syncRoom(room) {
  const state = room.strike;
  if (state.phase !== 'finished') room.phase = state.phase === 'roll' ? 'strike-roll' : 'strike-aim';
  room.index = state.throws;
  room.opened = 0;
  room.ends = 0;
  for (const player of room.players.values()) {
    const card = state.cards[player.id];
    player.score = card ? visibleCard(state, player.id).total : 0;
  }
}

// While a ball is rolling, its pins are not on the scorecard yet: the TV shows the crash first.
function visibleRolls(state, id) {
  const rolls = state.cards[id].rolls;
  return state.phase === 'roll' && state.last?.id === id ? rolls.slice(0, -1) : rolls;
}
function visibleCard(state, id) { return scoreCard(visibleRolls(state, id), state.frames); }

/**
 * Start a match. `seed`, `gameId` and `seatRandomInt` are for tests; the server draws them securely.
 */
export function startStrike(room, publish, {seed = randomInt(0, 2 ** 31), gameId = 'strike-' + randomUUID(), seatRandomInt = randomInt, now = Date.now()} = {}) {
  if (room.mode !== 'strike' || room.playStyle !== 'individual' || room.players.size < STRIKE_MIN_PLAYERS || room.players.size > STRIKE_MAX_PLAYERS) {
    throw new TypeError('Pinfall Party needs 1–8 individual players.');
  }
  const frames = strikeFrameOptions.includes(room.strikeFrames) ? room.strikeFrames : defaultStrikeFrames;
  // The order is shuffled once and kept for the match (as Bank shuffles its seats).
  const seats = [...room.players.values()].map(({id, name}) => ({id, name}));
  for (let index = seats.length - 1; index > 0; index--) {
    const other = seatRandomInt(index + 1);
    [seats[index], seats[other]] = [seats[other], seats[index]];
  }
  clearStrikeTimers(room);
  room.strike = {
    schemaVersion: 1, gameId, seed, frames,
    players: seats, order: seats.map(seat => seat.id),
    cards: Object.fromEntries(seats.map(seat => [seat.id, {rolls: [], styles: [], standing: null, dnf: false}])),
    round: 1, queue: seats.map(seat => seat.id), active: null, phase: 'aim', last: null,
    throws: 0, revision: 0, receipts: [], actions: [],
  };
  newTurn(room.strike, room.strike.queue.shift(), now);
  syncRoom(room);
  armStrike(room, publish, now);
  publish(room);
  return [204];
}

function validNumber(value, low, high) {
  return typeof value === 'number' && Number.isFinite(value) && value >= low && value <= high;
}

/**
 * A phone's throw. `key` is the authenticated x-game-key, never an actor sent in the body.
 * Returns [status, body]: body is an error message (string) or the throw's receipt (object).
 */
export function submitStrike(room, key, body, publish, {now = Date.now()} = {}) {
  const player = room.players.get(key);
  if (!player) return [403, 'Join Pinfall Party as a player to bowl.'];
  if (!liveStrike(room) || body?.game !== room.game) return [409, 'This Pinfall Party match has moved on.'];
  const state = room.strike;
  const throwId = body?.throwId;
  if (typeof throwId !== 'string' || !TOKEN.test(throwId)) return [400, 'Send the throw with its throw ID.'];
  // A retry of a throw that was already bowled: the stored result, never a second ball.
  const stored = state.receipts.find(receipt => receipt.throwId === throwId);
  if (stored) return stored.id === player.id ? [200, {...stored, duplicate: true}] : [403, 'That throw belongs to another bowler.'];
  if (state.phase !== 'aim' || !state.active) return [409, 'Wait for the next ball.'];
  if (state.active.id !== player.id) return [403, 'Wait for your turn to bowl.'];
  if (throwId !== state.active.throwId) return [409, 'This throw has moved on. Refresh and try again.'];
  const style = body?.style;
  if (!isStrikeStyle(style)) return [400, 'Choose Standard, Pro, Steady or Pick.'];
  if (!validNumber(body?.aim, -1, 1) || !validNumber(body?.power, 0, 1)) return [400, 'Aim must be between −1 and 1 and power between 0 and 1.'];
  const aim = round3(body.aim);
  const power = round3(body.power);
  if (style === 'pick' && !pickAims.includes(aim)) return [400, 'Pick one of the seven arrows.'];
  const card = cardOf(state, player.id);
  const before = scoreCard(card.rolls, state.frames);
  const next = before.next;
  if (!next) return [409, 'Your card is already complete.'];
  if (next.ball > 1 && card.styles[next.frame - 1] && card.styles[next.frame - 1] !== style) {
    return [409, 'Keep the same control style until this frame ends.'];
  }
  // The server applies the seeded spot and zone itself; the phone only reports where its meters stopped.
  const shot = shotFor(state.seed, next.frame, next.ball);
  const zone = zoneFor(shot.zoneCentre, style);
  const launch = launchFor({spot: shot.spot, aim, power, zone});
  const pinsBefore = next.fullRack || !card.standing ? rackPins() : card.standing;
  const result = simulate({balls: [{id: player.id, ...launch}], pins: pinsBefore, lane: laneFor(4)});
  const knocked = result.pins.filter(pin => pin.down).length;
  const standingAfter = result.pins.filter(pin => !pin.down).map(pin => ({n: pin.n, x: pin.x, y: pin.y}));
  card.rolls.push(knocked);
  card.styles[next.frame - 1] = style;
  card.standing = standingAfter;
  const after = scoreCard(card.rolls, state.frames);
  const mark = after.frames[next.frame - 1]?.marks[next.ball - 1];
  const gutter = result.balls[0].gutter;
  const call = mark === 'X' ? 'strike' : mark === '/' ? 'spare' : gutter && knocked === 0 ? 'gutter' : knocked === 0 ? 'miss' : 'pins';
  const simMs = result.ticks / TICKS_PER_SECOND * 1000;
  const replayMs = Math.round((simMs + (call === 'strike' ? STRIKE_REPLAY_MS : 0) + HOLD_MS) * replayScale());
  state.last = {
    throwId, id: player.id, frame: next.frame, ball: next.ball, style, aim, power,
    spot: shot.spot, zone, launch,
    before: pinsBefore.map(({n, x, y}) => ({n, x, y})),
    after: result.pins, ticks: result.ticks, settled: result.settled, gutter,
    knocked, left: standingAfter.map(pin => pin.n), call, word: powerWord(launch),
    rolledAt: now, replayMs, replayUntil: now + replayMs,
  };
  state.receipts.push(receiptOf(state.last));
  if (state.receipts.length > RECEIPT_LIMIT) state.receipts.splice(0, state.receipts.length - RECEIPT_LIMIT);
  state.phase = 'roll';
  state.throws++;
  state.revision++;
  syncRoom(room);
  armStrike(room, publish, now);
  publish(room);
  return [200, receiptOf(state.last)];
}

/** After the replay: the same bowler's next ball, the next bowler, the next frame round or the final result. */
export function endStrikeReplay(room, publish, now = Date.now()) {
  if (!liveStrike(room) || room.strike.phase !== 'roll') return false;
  const state = room.strike;
  const last = state.last;
  const card = cardOf(state, last.id);
  const sc = scoreCard(card.rolls, state.frames);
  state.phase = 'aim';
  if (!card.dnf && !sc.complete && sc.next.frame === last.frame) newTurn(state, last.id, now);
  else nextBowler(room, now);
  state.revision++;
  syncRoom(room);
  armStrike(room, publish, now);
  publish(room);
  return true;
}

/** The TV host or captain skips the rest of a replay (the result is already fixed). */
export function advanceStrike(room, key, publish) {
  if (!controls(room, key)) return [403, 'Only the captain or TV host can skip the replay.'];
  if (!liveStrike(room) || room.strike.phase !== 'roll') return [409, 'The next bowler is up.'];
  endStrikeReplay(room, publish);
  return [204];
}

function absentChoices(room) {
  const state = room.strike;
  if (!liveStrike(room) || state.phase !== 'aim' || !state.active) return {later: false, finish: false};
  const activeKey = keyOf(room, state.active.id);
  if (activeKey && isConnected(room, activeKey)) return {later: false, finish: false};
  const others = state.queue.filter(id => id !== state.active.id && !state.cards[id]?.dnf);
  const othersHere = others.some(id => { const key = keyOf(room, id); return key && isConnected(room, key); });
  // Later only helps when someone who is here can bowl first. Once only absent bowlers are left in this round,
  // the choice is to keep waiting or finish without them.
  return {later: othersHere, finish: !othersHere};
}

/**
 * Bowl later / Finish without them, for a bowler whose phone has been away past the reconnect grace.
 * body: {game, throwId (the waiting throw), actionId, type:'later'|'finish', confirm:true}.
 */
export function strikeAbsent(room, key, body, publish, {now = Date.now()} = {}) {
  if (!mayDecideAbsent(room, key)) return [403, 'Only the TV host can move an absent bowler.'];
  if (!liveStrike(room) || body?.game !== room.game) return [409, 'This Pinfall Party match has moved on.'];
  const state = room.strike;
  const actionId = body?.actionId;
  if (typeof actionId !== 'string' || !TOKEN.test(actionId)) return [400, 'Send the choice with an action ID.'];
  if (state.actions.some(entry => entry.actionId === actionId)) return [204];
  if (!['later', 'finish'].includes(body?.type)) return [400, 'Choose Bowl later or Finish without them.'];
  if (body?.confirm !== true) return [400, 'Confirm the choice first.'];
  if (state.phase !== 'aim' || !state.active || body?.throwId !== state.active.throwId) return [409, 'That bowler has already moved on.'];
  const choices = absentChoices(room);
  const absentId = state.active.id;
  if (body.type === 'later') {
    if (!choices.later) return [409, 'Bowl later is for a bowler who is still away, while someone else can bowl first.'];
    // No penalty: their frame (and any pins still standing in it) waits at the end of this frame round.
    state.queue.push(absentId);
    nextBowler(room, now);
  } else {
    if (!choices.finish) return [409, 'Finish without them is for when only absent bowlers are left in this frame.'];
    // Did not finish: shown as such, and left out of placings and Game Night stars.
    state.cards[absentId].dnf = true;
    nextBowler(room, now);
  }
  state.actions.push({actionId, type: body.type, id: absentId});
  if (state.actions.length > RECEIPT_LIMIT) state.actions.splice(0, state.actions.length - RECEIPT_LIMIT);
  state.revision++;
  syncRoom(room);
  armStrike(room, publish, now);
  publish(room);
  return [204];
}

/**
 * Arm the replay-end and idle-nudge timers from the stored deadlines. Called after every change, and from
 * resumeTimers when a sealed room comes back to a new server (a replay part-way through carries on).
 */
export function armStrike(room, publish, now = Date.now()) {
  clearStrikeTimers(room);
  if (!liveStrike(room)) return;
  const state = room.strike;
  if (state.phase === 'roll' && state.last) {
    const throwId = state.last.throwId;
    room.strikeTimer = setTimeout(() => {
      try { if (room.strike?.phase === 'roll' && room.strike.last?.throwId === throwId) endStrikeReplay(room, publish); }
      catch (error) { console.error('Room strike replay failed:', error?.message ?? ''); }
    }, Math.max(0, state.last.replayUntil - now));
    room.strikeTimer.unref?.();
  } else if (state.phase === 'aim' && state.active) {
    const due = state.active.issuedAt + IDLE_NUDGE_MS;
    if (due > now) {
      const throwId = state.active.throwId;
      room.strikeIdle = setTimeout(() => {
        try { if (room.strike?.active?.throwId === throwId) publish(room); }
        catch (error) { console.error('Room strike nudge failed:', error?.message ?? ''); }
      }, due - now);
      room.strikeIdle.unref?.();
    }
  }
}

/** Final places by public id: finishers only, by total, equal totals sharing a place. */
export function strikeRanks(room) {
  if (!liveStrike(room) || room.strike.phase !== 'finished') return new Map();
  const state = room.strike;
  const rows = state.order.filter(id => !state.cards[id].dnf)
    .map(id => ({id, total: scoreCard(state.cards[id].rolls, state.frames).total}))
    .sort((a, b) => b.total - a.total);
  return placementRanks(rows, (a, b) => b.total - a.total);
}

/** Results order for the room's standings: finishers by total, then anyone who did not finish. */
export function strikeOrder(room) {
  const state = room.strike;
  const players = [...room.players.values()];
  if (!state) return players;
  const total = player => state.cards[player.id] && !state.cards[player.id].dnf ? visibleCard(state, player.id).total : -1;
  return players.sort((a, b) => total(b) - total(a));
}

const frameIcon = styleId => strikeStyles[styleId]?.icon ?? '';

/** The whitelist projection for one viewer. Never contains the seed, session keys or another bowler's throwId. */
export function publicStrike(room, key, now = Date.now()) {
  if (!liveStrike(room) || room.waiting.has(key) || (key !== room.host && !room.players.has(key))) return undefined;
  const state = room.strike;
  const viewerId = room.players.get(key)?.id;
  const nameOf = id => room.players.get(keyOf(room, id))?.name ?? state.players.find(player => player.id === id)?.name ?? 'Bowler';
  const avatarOf = id => room.players.get(keyOf(room, id))?.avatar;
  const cards = state.order.map(id => {
    const card = state.cards[id];
    const sc = visibleCard(state, id);
    return {id, name: nameOf(id), avatar: avatarOf(id), dnf: card.dnf, total: sc.total, complete: sc.complete,
      frames: sc.frames.map((frame, index) => ({marks: frame.marks, score: frame.score, pending: frame.pending,
        complete: frame.complete, icon: frameIcon(card.styles[index])})),
      styles: [...new Set(card.styles.filter(Boolean))]};
  });
  let active;
  if (state.active && state.phase === 'aim') {
    const card = state.cards[state.active.id];
    const next = scoreCard(card.rolls, state.frames).next;
    const shot = shotFor(state.seed, next.frame, next.ball);
    const pins = next.fullRack || !card.standing ? rackPins() : card.standing;
    active = {id: state.active.id, name: nameOf(state.active.id), avatar: avatarOf(state.active.id),
      frame: next.frame, ball: next.ball, fullRack: next.fullRack, spot: shot.spot, zoneCentre: shot.zoneCentre,
      lockedStyle: next.ball > 1 ? card.styles[next.frame - 1] : undefined,
      firstBall: card.rolls.length === 0,
      pins: pins.map(({n, x, y}) => ({n, x, y})), issuedAt: state.active.issuedAt,
      ...(viewerId === state.active.id ? {throwId: state.active.throwId} : {})};
  }
  const activeKey = state.active ? keyOf(room, state.active.id) : undefined;
  const activeConnected = state.active ? Boolean(activeKey) && isConnected(room, activeKey, now) : true;
  const choices = absentChoices(room);
  const deciding = mayDecideAbsent(room, key);
  const last = state.last ? {...state.last, name: nameOf(state.last.id),
    after: state.last.after.map(({n, x, y, down, fx, fy}) => ({n, x, y, down, fx, fy}))} : null;
  const ranks = state.phase === 'finished' ? strikeRanks(room) : undefined;
  return {
    schemaVersion: state.schemaVersion, gameId: state.gameId, frames: state.frames, revision: state.revision,
    phase: state.phase, round: state.round, throws: state.throws,
    cards, active, activeConnected, idle: Boolean(active) && now - state.active.issuedAt >= IDLE_NUDGE_MS,
    upNext: state.queue.filter(id => !state.cards[id].dnf).slice(0, 3).map(id => ({id, name: nameOf(id)})),
    last, serverNow: now,
    canBowlLater: deciding && choices.later, canFinishWithout: deciding && choices.finish,
    // The waiting throw, so a Bowl later or Finish without them names the ball it was decided for (TV or covering
    // captain only, and only while the bowler is away).
    ...(deciding && (choices.later || choices.finish) ? {activeThrowId: state.active.throwId} : {}),
    canSkip: controls(room, key) && state.phase === 'roll',
    results: ranks ? state.order.filter(id => ranks.has(id)).map(id => ({id, name: nameOf(id), rank: ranks.get(id),
      total: scoreCard(state.cards[id].rolls, state.frames).total})).sort((a, b) => a.rank - b.rank) : undefined,
  };
}
