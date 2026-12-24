// Pinfall Party (bowling): the authoritative room adapter. Stage 1 built Classic; stage 2 adds Teams (the Baker
// format for Classic), Pin Storm and Last Pin Standing (strike-volley.js: everyone throws at once) and Final Pin
// (strike-final.js: the tournament). This file keeps Classic and routes every request to the right mode.
//
// The server owns the bowling order, the active bowler, every throwId, the start spot and perfect zone, the lane
// simulation, the pins, the scorecard and the winner. A phone sends only {throwId, aim, power, style}: the values
// its own clock read at the two Stop presses. The server checks them, runs the simulation once, stores the
// outcome and publishes it; a retried throwId gets the stored outcome back and never rolls a second ball.
//
// Room state (room.strike) is plain data, so the sealed handover (room-handover.js) carries it. The replay timer,
// the volley lock-in window and the idle nudge use the two process-only slots strikeTimer and strikeIdle
// (TRANSIENT), re-armed from the stored deadlines by armStrike, which server.js calls from resumeTimers. The match
// seed stays here: clients get the current ball's spot and zone.
import {randomInt, randomUUID} from 'node:crypto';
import {laneFor, rackPins, simulate, TICKS_PER_SECOND} from './public/strike-sim.js';
import {isStrikeStyle, launchFor, pickAims, powerWord, round3, shotFor, strikeStyles, zoneFor} from './public/strike-meters.js';
import {defaultStrikeFrames, scoreCard, strikeFrameOptions} from './public/strike-score.js';
import {dealTeams, defaultStrikeMode, defaultStrikeTarget, isStrikeMode, strikeAlleyIds, strikeModeOf, strikeStartProblem, strikeTargetOptions, strikeTeamOptions, TEAM_MAX_PLAYERS} from './public/strike-modes.js';
import {isConnected} from './room-presence.js';
import {controls, finish, IDLE_NUDGE_MS, keyOf, liveStrike, mayDecideAbsent, membersOf, pushAction, pushReceipt, replayScale, sideOf, sideRanks, sidesOf, TOKEN, validNumber, here, publicTeams} from './strike-common.js';
import {closeWindow, endVolleyReplay, isVolleyMode, publicVolley, startVolley, submitVolley, volleyAbsent, volleyRanks, volleyScore} from './strike-volley.js';
import {endFinalReplay, finalAbsent, finalRanks, finalScore, publicFinal, startFinal, submitFinal} from './strike-final.js';

export const STRIKE_MIN_PLAYERS = 1;
export const STRIKE_MAX_PLAYERS = 8; // Classic on its own (one bowler at a time); see strikeModes in game-config.js
/** The most players any Pinfall Party setup takes (Teams, or Final Pin's heats); the room cap in game-config.js. */
export const STRIKE_ROOM_MAX = TEAM_MAX_PLAYERS;
export {IDLE_NUDGE_MS};
const HOLD_MS = 1800; // the result stays on screen before the next ball
const STRIKE_REPLAY_MS = 3000; // the slow replay of a strike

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

function newTurn(state, id, now, card = id) {
  state.active = {id, card, throwId: 'throw-' + randomUUID(), issuedAt: now};
}

function cardOf(state, side) { return state.cards[side]; }

/**
 * Who bowls this frame for a card. Individually, the card's owner. With Teams (the Baker format), team-mates take
 * whole frames in turn, so every team bowls the same number of frames and members of a smaller team simply bowl
 * more often. A team-mate who stepped in for an absent bowler keeps that frame.
 */
function bowlerFor(state, side, frame) {
  const card = cardOf(state, side);
  if (card.bowlers?.[frame]) return card.bowlers[frame];
  const members = membersOf(state, side);
  return members[(frame - 1) % members.length];
}

function startCardTurn(state, side, now) {
  const next = scoreCard(state.cards[side].rolls, state.frames).next;
  newTurn(state, bowlerFor(state, side, next.frame), now, side);
}

/** The next card in this frame round, or the next round, or the end of the match. */
function nextBowler(room, now) {
  const state = room.strike;
  while (state.queue.length) {
    const side = state.queue.shift();
    const card = cardOf(state, side);
    if (card && !card.dnf && !scoreCard(card.rolls, state.frames).complete) { startCardTurn(state, side, now); return; }
  }
  const remaining = sidesOf(state).filter(side => !state.cards[side].dnf && !scoreCard(state.cards[side].rolls, state.frames).complete);
  if (!remaining.length || state.round >= state.frames) { finish(room); return; }
  state.round++;
  state.queue = [...remaining];
  startCardTurn(state, state.queue.shift(), now);
}

/** A side's score for standings: Classic total, Pin Storm pins, round wins or rack wins. */
function sideScore(state, side) {
  if (state.mode === 'classic') return state.cards[side] && !state.cards[side].dnf ? visibleCard(state, side).total : -1;
  if (isVolleyMode(state.mode)) return volleyScore(state, side) ?? 0;
  return finalScore(state, side);
}

function syncRoom(room) {
  const state = room.strike;
  if (state.phase !== 'finished') room.phase = state.phase === 'roll' ? 'strike-roll' : 'strike-aim';
  room.index = state.throws;
  room.opened = 0;
  room.ends = 0;
  for (const player of room.players.values()) {
    player.score = state.order.includes(player.id) ? Math.max(0, sideScore(state, sideOf(state, player.id))) : 0;
  }
}

// While a ball is rolling, its pins are not on the scorecard yet: the TV shows the crash first.
function visibleRolls(state, side) {
  const rolls = state.cards[side].rolls;
  return state.phase === 'roll' && state.last?.card === side ? rolls.slice(0, -1) : rolls;
}
function visibleCard(state, side) { return scoreCard(visibleRolls(state, side), state.frames); }

/** Why this room cannot start the chosen setup, or '' when it can. */
export function strikeStartIssue(room) {
  const mode = isStrikeMode(room.strikeMode) ? room.strikeMode : defaultStrikeMode;
  const teams = strikeTeamOptions.includes(room.strikeTeams) ? room.strikeTeams : 0;
  const frames = strikeFrameOptions.includes(room.strikeFrames) ? room.strikeFrames : defaultStrikeFrames;
  return strikeStartProblem(mode, teams, room.players.size, frames);
}

/**
 * Start a match. `seed`, `gameId` and `seatRandomInt` are for tests; the server draws them securely.
 */
export function startStrike(room, publish, {seed = randomInt(0, 2 ** 31), gameId = 'strike-' + randomUUID(), seatRandomInt = randomInt, alleyRandomInt = randomInt, now = Date.now()} = {}) {
  const mode = isStrikeMode(room.strikeMode) ? room.strikeMode : defaultStrikeMode;
  const teamCount = strikeTeamOptions.includes(room.strikeTeams) ? room.strikeTeams : 0;
  const frames = strikeFrameOptions.includes(room.strikeFrames) ? room.strikeFrames : defaultStrikeFrames;
  if (room.mode !== 'strike' || room.playStyle !== 'individual' || strikeStartProblem(mode, teamCount, room.players.size, frames)) {
    throw new TypeError(strikeStartProblem(mode, teamCount, room.players.size, frames) || 'Pinfall Party needs individual players.');
  }
  const target = strikeTargetOptions.includes(room.strikeTarget) ? room.strikeTarget : defaultStrikeTarget;
  // The order is shuffled once and kept for the match (as Bank shuffles its seats).
  const seats = [...room.players.values()].map(({id, name}) => ({id, name}));
  for (let index = seats.length - 1; index > 0; index--) {
    const other = seatRandomInt(index + 1);
    [seats[index], seats[other]] = [seats[other], seats[index]];
  }
  const order = seats.map(seat => seat.id);
  // Teams are dealt from the shuffled order, round-robin: picked automatically, sizes within one of each other.
  const teams = teamCount ? dealTeams(order, teamCount) : [];
  const teamOf = Object.fromEntries(teams.flatMap(team => team.members.map(id => [id, team.id])));
  clearStrikeTimers(room);
  // The alley is only a look. "Surprise me" is settled here, so every screen shows the same one, and it changes each match.
  const others = strikeAlleyIds.filter(id => id !== room.strikeLastAlley);
  const alley = room.strikeLastAlley = strikeAlleyIds.includes(room.strikeAlley) ? room.strikeAlley : others[alleyRandomInt(others.length)];
  room.strike = {
    schemaVersion: 2, gameId, seed, mode, frames, target, alley,
    players: seats, order, teams, teamOf,
    active: null, phase: 'aim', last: null,
    throws: 0, revision: 0, receipts: [], actions: [],
  };
  const state = room.strike;
  if (mode === 'classic') {
    const sides = sidesOf(state);
    state.cards = Object.fromEntries(sides.map(side => [side, {rolls: [], styles: [], standing: null, dnf: false, bowlers: {}}]));
    state.round = 1;
    state.queue = [...sides];
    startCardTurn(state, state.queue.shift(), now);
  } else if (isVolleyMode(mode)) {
    startVolley(state, now);
  } else {
    startFinal(state, now, {seatRandomInt});
  }
  syncRoom(room);
  armStrike(room, publish, now);
  publish(room);
  return [204];
}

/**
 * A phone's throw. `key` is the authenticated x-game-key, never an actor sent in the body.
 * Returns [status, body]: body is an error message (string) or the throw's receipt (object).
 */
export function submitStrike(room, key, body, publish, {now = Date.now()} = {}) {
  const player = room.players.get(key);
  if (!player) return [403, 'Join the bowling as a player to throw.'];
  if (!liveStrike(room) || body?.game !== room.game) return [409, 'This bowling match has moved on.'];
  const mode = room.strike.mode ?? 'classic';
  const revision = room.strike.revision;
  const result = mode === 'classic' ? submitClassic(room, player, body, now)
    : isVolleyMode(mode) ? submitVolley(room, player, body, now) : submitFinal(room, player, body, now);
  if (room.strike.revision !== revision) {
    syncRoom(room);
    armStrike(room, publish, now);
    publish(room);
  }
  return result;
}

function submitClassic(room, player, body, now) {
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
  const side = state.active.card ?? player.id;
  const card = cardOf(state, side);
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
  if (card.bowlers) card.bowlers[next.frame] = player.id;
  const after = scoreCard(card.rolls, state.frames);
  const mark = after.frames[next.frame - 1]?.marks[next.ball - 1];
  const gutter = result.balls[0].gutter;
  const call = mark === 'X' ? 'strike' : mark === '/' ? 'spare' : gutter && knocked === 0 ? 'gutter' : knocked === 0 ? 'miss' : 'pins';
  const simMs = result.ticks / TICKS_PER_SECOND * 1000;
  const replayMs = Math.round((simMs + (call === 'strike' ? STRIKE_REPLAY_MS : 0) + HOLD_MS) * replayScale());
  state.last = {
    kind: 'classic', throwId, id: player.id, card: side, frame: next.frame, ball: next.ball, style, aim, power,
    spot: shot.spot, zone, launch,
    before: pinsBefore.map(({n, x, y}) => ({n, x, y})),
    after: result.pins, ticks: result.ticks, settled: result.settled, gutter,
    knocked, left: standingAfter.map(pin => pin.n), call, word: powerWord(launch),
    rolledAt: now, replayMs, replayUntil: now + replayMs,
  };
  pushReceipt(state, receiptOf(state.last));
  state.phase = 'roll';
  state.throws++;
  state.revision++;
  return [200, receiptOf(state.last)];
}

/** After the replay: the next ball, bowler, throw, round or rack, or the final result. */
export function endStrikeReplay(room, publish, now = Date.now()) {
  if (!liveStrike(room) || room.strike.phase !== 'roll') return false;
  const state = room.strike;
  const mode = state.mode ?? 'classic';
  if (mode === 'classic') {
    const last = state.last;
    const side = last.card ?? last.id;
    const card = cardOf(state, side);
    const sc = scoreCard(card.rolls, state.frames);
    state.phase = 'aim';
    if (!card.dnf && !sc.complete && sc.next.frame === last.frame) newTurn(state, bowlerFor(state, side, sc.next.frame), now, side);
    else nextBowler(room, now);
  } else if (isVolleyMode(mode)) {
    endVolleyReplay(room, now);
  } else {
    endFinalReplay(room, now);
  }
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

function absentChoices(room, now = Date.now()) {
  const state = room.strike;
  if (!liveStrike(room) || state.mode !== 'classic' || state.phase !== 'aim' || !state.active) return {later: false, finish: false, swap: false};
  const activeKey = keyOf(room, state.active.id);
  if (activeKey && isConnected(room, activeKey, now)) return {later: false, finish: false, swap: false};
  const side = state.active.card ?? state.active.id;
  const others = state.queue.filter(other => other !== side && !state.cards[other]?.dnf);
  const othersHere = others.some(other => membersOf(state, other).some(id => here(room, id, now)));
  // With Teams, a team-mate who is here can bowl this frame instead.
  const swap = state.teams.length > 0 && membersOf(state, side).some(id => id !== state.active.id && here(room, id, now));
  // Later only helps when someone who is here can bowl first. Once only absent bowlers are left in this round,
  // the choice is to keep waiting or finish without them (a team only when no team-mate is here).
  return {later: othersHere, finish: !othersHere && !swap, swap};
}

/**
 * Decisions for a bowler whose phone has been away past the reconnect grace. Classic and Final Pin: Bowl later
 * and Finish without them (and, with Teams, a team-mate bowls). Pin Storm and Last Pin Standing: Roll now.
 * body: {game, throwId | volley, actionId, type, confirm:true}.
 */
export function strikeAbsent(room, key, body, publish, {now = Date.now()} = {}) {
  if (!mayDecideAbsent(room, key)) return [403, 'Only the TV host can move an absent bowler.'];
  if (!liveStrike(room) || body?.game !== room.game) return [409, 'This bowling match has moved on.'];
  const state = room.strike;
  const actionId = body?.actionId;
  if (typeof actionId !== 'string' || !TOKEN.test(actionId)) return [400, 'Send the choice with an action ID.'];
  if (state.actions.some(entry => entry.actionId === actionId)) return [204];
  const mode = state.mode ?? 'classic';
  const result = mode === 'classic' ? classicAbsent(room, body, now)
    : isVolleyMode(mode) ? volleyAbsent(room, key, body, now) : finalAbsent(room, key, body, now);
  if (result[0] !== 204) return result;
  state.revision++;
  syncRoom(room);
  armStrike(room, publish, now);
  publish(room);
  return [204];
}

function classicAbsent(room, body, now) {
  const state = room.strike;
  if (!['later', 'finish', 'swap'].includes(body?.type)) return [400, 'Choose Bowl later or Finish without them.'];
  if (body?.confirm !== true) return [400, 'Confirm the choice first.'];
  if (state.phase !== 'aim' || !state.active || body?.throwId !== state.active.throwId) return [409, 'That bowler has already moved on.'];
  const choices = absentChoices(room, now);
  const absentId = state.active.id;
  const side = state.active.card ?? absentId;
  if (body.type === 'later') {
    if (!choices.later) return [409, 'Bowl later is for a bowler who is still away, while someone else can bowl first.'];
    // No penalty: their frame (and any pins still standing in it) waits at the end of this frame round.
    state.queue.push(side);
    nextBowler(room, now);
  } else if (body.type === 'swap') {
    if (!choices.swap) return [409, 'A team-mate can step in only while one is here.'];
    // The next team-mate who is here bowls the rest of this frame (Baker order carries on from the next frame).
    const members = membersOf(state, side);
    const from = members.indexOf(absentId);
    const stand = [...members.slice(from + 1), ...members.slice(0, from)].find(id => here(room, id, now));
    const frame = scoreCard(state.cards[side].rolls, state.frames).next.frame;
    state.cards[side].bowlers[frame] = stand;
    newTurn(state, stand, now, side);
  } else {
    if (!choices.finish) return [409, 'Finish without them is for when only absent bowlers are left in this frame.'];
    // Did not finish: shown as such, and left out of placings and Game Night stars.
    state.cards[side].dnf = true;
    nextBowler(room, now);
  }
  pushAction(state, {actionId: body.actionId, type: body.type, id: absentId});
  return [204];
}

/** Move every stored clock on by `gap` ms (a sealed room restored after time away), so nothing jumps ahead. */
export function shiftStrikeClocks(room, gap) {
  const state = room.strike;
  if (!state) return;
  if (state.last) { state.last.rolledAt += gap; state.last.replayUntil += gap; }
  if (state.active) state.active.issuedAt += gap;
  if (state.volley) { state.volley.opensAt += gap; state.volley.deadline += gap; }
}

/**
 * Arm the replay-end, lock-in window and idle-nudge timers from the stored deadlines. Called after every change,
 * and from resumeTimers when a sealed room comes back to a new server (a replay part-way through carries on).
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
  } else if (state.phase === 'aim' && state.volley) {
    // Pin Storm / Last Pin Standing: the lock-in window closes on its stored deadline.
    const volleyNo = state.volley.n;
    const reopened = state.volley.reopened;
    room.strikeTimer = setTimeout(() => {
      try {
        const current = room.strike;
        if (current?.phase !== 'aim' || current.volley?.n !== volleyNo || current.volley.reopened !== reopened) return;
        const at = Date.now();
        if (closeWindow(room, at)) { syncRoom(room); armStrike(room, publish, at); publish(room); }
      } catch (error) { console.error('Room strike window failed:', error?.message ?? ''); }
    }, Math.max(0, state.volley.deadline - now));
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

/** Final places by public id, equal results sharing a place. Team-mates share their team's place. */
export function strikeRanks(room) {
  if (!liveStrike(room) || room.strike.phase !== 'finished') return new Map();
  const state = room.strike;
  const mode = state.mode ?? 'classic';
  if (isVolleyMode(mode)) return volleyRanks(state);
  if (mode === 'finalpin') return finalRanks(state);
  // Classic: finishers only, by total (a card that did not finish has no place).
  const sides = sidesOf(state).filter(side => !state.cards[side].dnf);
  return sideRanks(state, sides, side => scoreCard(state.cards[side].rolls, state.frames).total);
}

/** What a bowler finished on, in words, where a bare number would not say (a Classic total does): undefined then. */
export function strikeFinish(room, id) {
  const state = room.strike, side = state.order.includes(id) ? sideOf(state, id) : undefined;
  if (side === undefined) return 'Watching';
  if (state.mode === 'classic') return state.cards[side]?.dnf ? 'Did not finish' : undefined;
  const total = Math.max(0, sideScore(state, side)), some = (one, many) => `${total} ${total === 1 ? one : many}`;
  if (state.mode === 'storm') return some('pin', 'pins');
  if (state.mode === 'lastpin') return some('round', 'rounds');
  if (state.format !== 'heats') return some('rack', 'racks');
  return side === state.champion ? 'Champion' : state.finalists.includes(side) ? 'Finalist' : 'Out in the heats';
}

/** Results order for the room's standings: by score, anyone who did not finish last. */
export function strikeOrder(room) {
  const state = room.strike;
  const players = [...room.players.values()];
  if (!state) return players;
  const score = player => state.order.includes(player.id) ? sideScore(state, sideOf(state, player.id)) : -1;
  return players.sort((a, b) => score(b) - score(a));
}

const frameIcon = styleId => strikeStyles[styleId]?.icon ?? '';

/** The whitelist projection for one viewer. Never contains the seed, session keys or another bowler's throwId. */
export function publicStrike(room, key, now = Date.now()) {
  if (!liveStrike(room) || room.waiting.has(key) || (key !== room.host && !room.players.has(key))) return undefined;
  const state = room.strike;
  const mode = state.mode ?? 'classic';
  const viewerId = room.players.get(key)?.id;
  const nameOf = id => room.players.get(keyOf(room, id))?.name ?? state.players.find(player => player.id === id)?.name ?? 'Bowler';
  const avatarOf = id => room.players.get(keyOf(room, id))?.avatar;
  const teams = publicTeams(room, state);
  const sideName = side => teams.find(team => team.id === side)?.name ?? nameOf(side);
  const ranks = state.phase === 'finished' ? strikeRanks(room) : undefined;
  const last = state.last ? {...state.last, name: nameOf(state.last.id), sideName: sideName(state.last.card ?? state.last.side ?? state.last.id),
    after: state.last.after.map(({n, x, y, down, fx, fy, by, touchTick}) => ({n, x, y, down, fx, fy,
      ...(mode === 'storm' ? {by} : {}), ...(touchTick !== undefined ? {touchTick} : {})}))} : null;
  const common = {
    schemaVersion: state.schemaVersion, gameId: state.gameId, mode, alley: state.alley, modeName: strikeModeOf(mode).name,
    revision: state.revision, phase: state.phase, throws: state.throws,
    teams, teamOf: state.teamOf ?? {}, bowlers: state.order.map(id => ({id, name: nameOf(id), avatar: avatarOf(id)})),
    last, serverNow: now, viewer: viewerId && state.order.includes(viewerId) ? {id: viewerId, side: sideOf(state, viewerId)} : undefined,
    results: ranks ? state.order.filter(id => ranks.has(id)).map(id => ({id, name: nameOf(id), rank: ranks.get(id),
      side: sideOf(state, id), sideName: sideName(sideOf(state, id)), total: Math.max(0, sideScore(state, sideOf(state, id))), finish: strikeFinish(room, id)}))
      .sort((a, b) => a.rank - b.rank) : undefined,
  };
  if (isVolleyMode(mode)) return {...common, ...publicVolley(room, key, now)};
  if (mode === 'finalpin') {
    const view = publicFinal(room, key, now);
    return {...common, ...view, idle: Boolean(view.active) && now - state.active.issuedAt >= IDLE_NUDGE_MS};
  }
  const cards = sidesOf(state).map(side => {
    const card = state.cards[side];
    const sc = visibleCard(state, side);
    return {id: side, name: sideName(side), avatar: state.teams.length ? undefined : avatarOf(side), dnf: card.dnf, total: sc.total, soFar: sc.soFar, complete: sc.complete,
      team: state.teams.length ? true : undefined,
      members: state.teams.length ? membersOf(state, side).map(id => ({id, name: nameOf(id)})) : undefined,
      frames: sc.frames.map((frame, index) => ({marks: frame.marks, score: frame.score, pending: frame.pending,
        complete: frame.complete, icon: frameIcon(card.styles[index]),
        bowler: state.teams.length && card.bowlers?.[index + 1] ? nameOf(card.bowlers[index + 1]) : undefined})),
      styles: [...new Set(card.styles.filter(Boolean))]};
  });
  let active;
  if (state.active && state.phase === 'aim') {
    const side = state.active.card ?? state.active.id;
    const card = state.cards[side];
    const next = scoreCard(card.rolls, state.frames).next;
    const shot = shotFor(state.seed, next.frame, next.ball);
    const pins = next.fullRack || !card.standing ? rackPins() : card.standing;
    active = {id: state.active.id, card: side, sideName: sideName(side), name: nameOf(state.active.id), avatar: avatarOf(state.active.id),
      frame: next.frame, ball: next.ball, fullRack: next.fullRack, spot: shot.spot, zoneCentre: shot.zoneCentre,
      lockedStyle: next.ball > 1 ? card.styles[next.frame - 1] : undefined,
      firstBall: !Object.values(state.cards).some(entry => Object.values(entry.bowlers ?? {}).includes(state.active.id)) && card.rolls.length === 0,
      pins: pins.map(({n, x, y}) => ({n, x, y})), issuedAt: state.active.issuedAt,
      ...(viewerId === state.active.id ? {throwId: state.active.throwId} : {})};
  }
  const activeKey = state.active ? keyOf(room, state.active.id) : undefined;
  const activeConnected = state.active ? Boolean(activeKey) && isConnected(room, activeKey, now) : true;
  const choices = absentChoices(room, now);
  const deciding = mayDecideAbsent(room, key);
  return {
    ...common, frames: state.frames, round: state.round,
    cards, active, activeConnected, idle: Boolean(active) && now - state.active.issuedAt >= IDLE_NUDGE_MS,
    upNext: state.queue.filter(side => !state.cards[side].dnf).slice(0, 3).map(side => {
      const frame = scoreCard(state.cards[side].rolls, state.frames).next?.frame ?? state.round;
      const id = bowlerFor(state, side, frame);
      return {id, card: side, name: state.teams.length ? `${nameOf(id)} (${sideName(side)})` : nameOf(id)};
    }),
    canBowlLater: deciding && choices.later, canFinishWithout: deciding && choices.finish, canSwap: deciding && choices.swap,
    // The waiting throw, so a Bowl later or Finish without them names the ball it was decided for (TV or covering
    // captain only, and only while the bowler is away).
    ...(deciding && (choices.later || choices.finish || choices.swap) ? {activeThrowId: state.active.throwId} : {}),
    canSkip: controls(room, key) && state.phase === 'roll',
  };
}
