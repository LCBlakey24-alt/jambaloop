// Pinfall Party stage 2: Final Pin, the tournament mode.
//
// About a hundred pins stand on an extra-wide lane and never reset within a rack: after each ball the fallen pins
// are swept away and the standing pins stay exactly where they settled (the next ball rolls at those positions).
// Bowlers take turns, one ball each, in an order the server draws at random at the start of every rack. Whoever's
// ball leaves the rack empty wins it, however many pins went with the last one.
//
// No hiding (brief): a ball that knocks nothing down costs a strike-out mark; three marks put that bowler out of
// the rack. If only one bowler (or team) is left in, they win the rack.
//
// Tournament: first to N rack wins (default 3) for up to five players or for teams, the order reshuffled every
// rack. Six or more individual players play heats of three or four (one rack each) and the heat winners meet in a
// final rack; the final's winner takes the tournament.
import {randomInt} from 'node:crypto';
import {simulate, TICKS_PER_SECOND} from './public/strike-sim.js';
import {isStrikeStyle, launchFor, pickAims, powerWord, round3, zoneFor} from './public/strike-meters.js';
import {aimSpreadFor, FINAL_PIN_MARKS, finalLane, finalRack, finalSpot, heatsFor, HEATS_FROM, seededZone} from './public/strike-modes.js';
import {controls, here, mayDecideAbsent, membersOf, newTurn, pushAction, pushReceipt, replayScale, sideOf, sidesOf, sideRanks, TOKEN, validNumber, nameFor, avatarFor, finish} from './strike-common.js';

const HOLD_MS = 2000;
const RACK_WON_MS = 3200; // the last pin falling, then "Sam wins the rack"
const SALT = 41;

function shuffle(list, pick = randomInt) {
  const out = [...list];
  for (let index = out.length - 1; index > 0; index--) {
    const other = pick(index + 1);
    [out[index], out[other]] = [out[other], out[index]];
  }
  return out;
}

export function startFinal(state, now, {seatRandomInt = randomInt} = {}) {
  state.lane = finalLane();
  state.wins = Object.fromEntries(sidesOf(state).map(side => [side, 0]));
  state.racks = [];
  state.format = !state.teams.length && state.order.length >= HEATS_FROM ? 'heats' : 'race';
  state.heats = state.format === 'heats' ? heatsFor(state.order) : [];
  state.finalists = [];
  state.champion = null;
  startRack(state, now, seatRandomInt);
}

/** The sides playing the next rack: everyone (first to N), the next heat, or the heat winners (the final). */
function nextRackSides(state) {
  if (state.format === 'race') return {stage: 'race', sides: sidesOf(state)};
  const heatsPlayed = state.racks.filter(rack => rack.stage === 'heat').length;
  if (heatsPlayed < state.heats.length) return {stage: 'heat', heat: heatsPlayed, sides: state.heats[heatsPlayed]};
  return {stage: 'final', sides: [...state.finalists]};
}

function startRack(state, now, pick = randomInt) {
  const {stage, heat, sides} = nextRackSides(state);
  const no = state.racks.length + 1;
  // The order is drawn by the server for every rack (shown on the TV); team-mates take turns within their team.
  const order = shuffle(sides, pick);
  state.rack = {no, stage, heat, sides, order, at: -1, memberAt: Object.fromEntries(order.map(side => [side, -1])),
    marks: Object.fromEntries(order.flatMap(side => membersOf(state, side)).map(id => [id, 0])), out: [], balls: 0, winner: null, forfeit: false};
  state.pins = finalRack();
  nextTurn(state, now);
}

const sideIn = (state, side) => membersOf(state, side).some(id => !state.rack.out.includes(id));
const sidesIn = state => state.rack.order.filter(side => sideIn(state, side));

/** The next bowler: the next side in the drawn order that still has someone in, and that side's next member. */
function nextTurn(state, now) {
  const rack = state.rack;
  for (let step = 1; step <= rack.order.length; step++) {
    const at = (rack.at + step) % rack.order.length;
    const side = rack.order[at];
    if (!sideIn(state, side)) continue;
    const members = membersOf(state, side);
    for (let move = 1; move <= members.length; move++) {
      const memberAt = (rack.memberAt[side] + move) % members.length;
      if (rack.out.includes(members[memberAt])) continue;
      rack.at = at;
      rack.memberAt[side] = memberAt;
      state.phase = 'aim';
      newTurn(state, members[memberAt], now, side);
      return;
    }
  }
}

export function submitFinal(room, player, body, now) {
  const state = room.strike;
  const rack = state.rack;
  const throwId = body?.throwId;
  if (typeof throwId !== 'string' || !TOKEN.test(throwId)) return [400, 'Send the throw with its throw ID.'];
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
  const shot = finalShot(state);
  const zone = zoneFor(shot.zoneCentre, style);
  const launch = launchFor({spot: shot.spot, aim, power, zone, spread: aimSpreadFor(state.lane)});
  const before = state.pins;
  const result = simulate({balls: [{id: player.id, ...launch}], pins: before, lane: state.lane});
  const knocked = result.pins.filter(pin => pin.down).length;
  const side = state.active.card;
  rack.balls++;
  let call = 'pins';
  if (knocked === 0) {
    rack.marks[player.id]++;
    call = 'mark';
    if (rack.marks[player.id] >= FINAL_PIN_MARKS) { rack.out.push(player.id); call = 'out'; }
  }
  state.pins = result.pins.filter(pin => !pin.down).map(({n, x, y}) => ({n, x, y}));
  if (!state.pins.length) { rack.winner = side; call = 'rack'; }
  const simMs = result.ticks / TICKS_PER_SECOND * 1000;
  const replayMs = Math.round((simMs + (call === 'rack' ? RACK_WON_MS : HOLD_MS)) * replayScale());
  state.last = {kind: 'final', throwId, id: player.id, side, rack: rack.no, ball: rack.balls, style, aim, power,
    spot: shot.spot, zone, launch, lane: state.lane, before: before.map(({n, x, y}) => ({n, x, y})), after: result.pins,
    ticks: result.ticks, settled: result.settled, gutter: result.balls[0].gutter, knocked, left: state.pins.length,
    marks: rack.marks[player.id], call, word: powerWord(launch), rolledAt: now, replayMs, replayUntil: now + replayMs};
  pushReceipt(state, {throwId, id: player.id, rack: rack.no, ball: rack.balls, knocked, call});
  state.phase = 'roll';
  state.throws++;
  state.revision++;
  return [200, {throwId, id: player.id, rack: rack.no, ball: rack.balls, knocked, call}];
}

/** This ball's start spot and perfect zone: seeded by rack and ball number, never chosen by anyone. */
export function finalShot(state) {
  const ball = state.rack.balls;
  return {spot: finalSpot(state.seed, state.rack.no, ball, state.lane), zoneCentre: seededZone(state.seed, state.rack.no, ball, SALT)};
}

/** A rack is decided: record it, then the next rack, the next heat, the final, or the end of the tournament. */
function rackDone(room, now) {
  const state = room.strike;
  const rack = state.rack;
  state.racks.push({no: rack.no, stage: rack.stage, heat: rack.heat, sides: rack.sides, winner: rack.winner, forfeit: rack.forfeit, balls: rack.balls});
  if (rack.stage === 'race') {
    state.wins[rack.winner]++;
    if (state.wins[rack.winner] >= state.target) { state.champion = rack.winner; finish(room); return; }
  } else if (rack.stage === 'heat') {
    state.finalists.push(rack.winner);
  } else {
    state.champion = rack.winner;
    state.wins[rack.winner] = (state.wins[rack.winner] ?? 0) + 1;
    finish(room);
    return;
  }
  startRack(state, now);
}

/** If only one side is left in the rack, it wins by default. Returns true when that decided the rack. */
function forfeitCheck(state) {
  const left = sidesIn(state);
  if (state.rack.winner || left.length !== 1) return false;
  state.rack.winner = left[0];
  state.rack.forfeit = true;
  return true;
}

export function endFinalReplay(room, now) {
  const state = room.strike;
  if (state.rack.winner || forfeitCheck(state)) rackDone(room, now);
  else nextTurn(state, now);
}

/** Bowl later (skip this turn, no mark) or Finish without them (out of this rack only). */
export function finalAbsentChoices(room, now = Date.now()) {
  const state = room.strike;
  if (state.phase !== 'aim' || !state.active || here(room, state.active.id, now)) return {later: false, finish: false};
  const others = sidesIn(state).flatMap(side => membersOf(state, side)).filter(id => id !== state.active.id && !state.rack.out.includes(id));
  const othersHere = others.some(id => here(room, id, now));
  return {later: othersHere, finish: true};
}

export function finalAbsent(room, key, body, now) {
  const state = room.strike;
  if (!['later', 'finish'].includes(body?.type)) return [400, 'Choose Bowl later or Finish without them.'];
  if (body?.confirm !== true) return [400, 'Confirm the choice first.'];
  if (state.phase !== 'aim' || !state.active || body?.throwId !== state.active.throwId) return [409, 'That bowler has already moved on.'];
  const choices = finalAbsentChoices(room, now);
  const absentId = state.active.id;
  if (body.type === 'later') {
    if (!choices.later) return [409, 'Bowl later is for a bowler who is still away, while someone else can bowl.'];
    nextTurn(state, now); // their turn comes round again next time; no mark
  } else {
    if (!choices.finish) return [409, 'That bowler is back.'];
    state.rack.out.push(absentId); // out of this rack only; they can play the next one
    if (forfeitCheck(state)) rackDone(room, now);
    else nextTurn(state, now);
  }
  pushAction(state, {actionId: body.actionId, type: body.type, id: absentId});
  return [204];
}

/** Rack wins per side; with heats, the champion first, then the other finalists, then everyone else. */
export function finalRanks(state) {
  if (state.format === 'heats') {
    return sideRanks(state, sidesOf(state), side => side === state.champion ? 3 : state.finalists.includes(side) ? 2 : 1);
  }
  return sideRanks(state, sidesOf(state), side => state.wins[side]);
}
export const finalScore = (state, side) => state.wins?.[side] ?? 0;

export function publicFinal(room, key, now) {
  const state = room.strike;
  const rack = state.rack;
  const viewerId = room.players.get(key)?.id;
  const nameOf = nameFor(room, state);
  const avatarOf = avatarFor(room);
  const choices = finalAbsentChoices(room, now);
  const deciding = mayDecideAbsent(room, key);
  let active;
  if (state.active && state.phase === 'aim') {
    const shot = finalShot(state);
    active = {id: state.active.id, side: state.active.card, name: nameOf(state.active.id), avatar: avatarOf(state.active.id),
      ball: rack.balls + 1, spot: shot.spot, zoneCentre: shot.zoneCentre, issuedAt: state.active.issuedAt,
      marks: rack.marks[state.active.id], firstBall: rack.balls === 0 && state.racks.length === 0,
      ...(viewerId === state.active.id ? {throwId: state.active.throwId} : {})};
  }
  // Who bowls after the current bowler, in the drawn order (sides that are still in).
  const upcoming = [];
  if (rack) {
    for (let step = 1; step <= rack.order.length && upcoming.length < 3; step++) {
      const side = rack.order[(rack.at + step) % rack.order.length];
      if (sideIn(state, side) && side !== state.active?.card) upcoming.push(side);
    }
  }
  // While the ball rolls, the marks board still shows the marks from before it, so a miss is not given away
  // before the ball reaches the pins (as Classic's scorecard waits for its ball).
  const rollingMiss = state.phase === 'roll' && state.last?.kind === 'final' && ['mark', 'out'].includes(state.last.call) ? state.last : null;
  const marksOf = id => (rack.marks[id] ?? 0) - (rollingMiss?.id === id ? 1 : 0);
  const outOf = id => rack.out.includes(id) && !(rollingMiss?.id === id && rollingMiss.call === 'out');
  return {
    lane: state.lane, pins: state.pins, active,
    rack: rack ? {no: rack.no, stage: rack.stage, heat: rack.heat, balls: rack.balls, left: state.pins.length,
      order: rack.order.map(side => ({side, in: sideIn(state, side) || (rollingMiss?.call === 'out' && rollingMiss.side === side),
        members: membersOf(state, side).map(id => ({id, name: nameOf(id), marks: marksOf(id), out: outOf(id)}))})),
      upNext: upcoming, winner: rack.winner, forfeit: rack.forfeit} : null,
    format: state.format, target: state.target, wins: {...state.wins},
    heats: state.heats, finalists: [...state.finalists], champion: state.champion,
    racks: state.racks.map(entry => ({...entry})),
    activeConnected: state.active ? here(room, state.active.id, now) : true,
    canBowlLater: deciding && choices.later, canFinishWithout: deciding && choices.finish,
    ...(deciding && (choices.later || choices.finish) ? {activeThrowId: state.active.throwId} : {}),
    canSkip: controls(room, key) && state.phase === 'roll',
    playing: rack ? rack.sides.flatMap(side => membersOf(state, side)).includes(viewerId) : false,
  };
}

export {sideOf};
