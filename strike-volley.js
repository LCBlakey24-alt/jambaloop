// Pinfall Party stage 2: the two "everyone throws at once" modes, Pin Storm and Last Pin Standing.
//
// A throw is a volley. The server opens a lock-in window and gives every bowler their own throwId. Each phone
// sends {throwId, aim, power, style} once; nobody sees anyone else's values (the public view lists only who has
// locked in). When every bowler has locked in, or the window closes, the server rolls every locked-in ball together
// in ONE deterministic simulation (balls collide with each other and, in Last Pin Standing, with the bumpers),
// stores the result and publishes it. A bowler who does not lock in sits that throw out (brief, question 6).
//
//  - Pin Storm: about 100 pins, the rack resets every throw, three throws, most pins wins. A pin belongs to the
//    ball that started its fall, including the chain it set off; two balls in the same step share it (each is
//    credited). With Teams, a team scores each pin once however many team-mates share it.
//  - Last Pin Standing: one pin, bumpers up, the first ball to touch it wins the round (same-step touches share
//    the round). A round nobody's ball reaches is replayed. First side to the target wins the match.
//
// The window deadline uses the room's existing strikeTimer slot (already process-only in room-handover.js and
// re-armed from the stored deadline by armStrike, which resumeTimers calls), so no new timer field is added.
import {simulate, TICKS_PER_SECOND} from './public/strike-sim.js';
import {isStrikeStyle, launchFor, pickAims, powerWord, round3, VOLLEY_RUSH, zoneFor} from './public/strike-meters.js';
import {aimSpreadFor, lastPinFor, lastPinLane, rotatingSpot, seededZone, spreadSpots, STORM_THROWS, stormLane, stormRack} from './public/strike-modes.js';
import {controls, finish, here, mayDecideAbsent, pushAction, pushReceipt, replayScale, sideOf, sidesOf, sideRanks, TOKEN, validNumber, nameFor, avatarFor, membersOf} from './strike-common.js';

export const WINDOW_MS = (() => {
  const value = Number(process.env.STRIKE_WINDOW_MS);
  return value >= 2000 && value <= 60_000 ? value : 15_000; // tests may shorten it; 15 s in play (brief)
})();
const STORM_HOLD_MS = 2600;
const PIN_HOLD_MS = 2200;
const PHOTO_MS = 3000; // Last Pin Standing's slow photo-finish of the winning touch
const SALT = {storm: 21, lastpin: 31};

export const isVolleyMode = mode => mode === 'storm' || mode === 'lastpin';

/** The pins for the current volley: the giant rack (Pin Storm) or the single, slightly moved pin. */
function volleyPins(state, volleyNo) {
  return state.mode === 'storm' ? stormRack(state.lane) : lastPinFor(state.seed, volleyNo);
}

export function startVolley(state, now) {
  const seats = state.order.length;
  state.lane = state.mode === 'storm' ? stormLane(seats) : lastPinLane(seats);
  state.spots = spreadSpots(state.lane, seats);
  state.volleyNo = 0;
  state.history = [];
  state.wins = Object.fromEntries(sidesOf(state).map(side => [side, 0]));
  state.totals = Object.fromEntries(sidesOf(state).map(side => [side, 0]));
  state.pinTotals = Object.fromEntries(state.order.map(id => [id, 0]));
  openWindow(state, now);
}

function openWindow(state, now) {
  const volleyNo = state.volleyNo;
  state.phase = 'aim';
  state.active = null;
  state.volley = {
    n: volleyNo,
    throwNo: state.mode === 'storm' ? state.history.length + 1 : undefined,
    round: state.mode === 'lastpin' ? state.history.filter(entry => !entry.replay).length + 1 : undefined,
    replayOf: state.mode === 'lastpin' && state.history.at(-1)?.replay ? state.history.at(-1).round : undefined,
    zoneCentre: seededZone(state.seed, volleyNo, 0, SALT[state.mode]),
    throwIds: Object.fromEntries(state.order.map(id => [id, 'throw-' + crypto.randomUUID()])),
    entries: {}, opensAt: now, deadline: now + WINDOW_MS, reopened: 0,
  };
}

const spotOf = (state, id, volleyNo) => rotatingSpot(state.spots, state.order.indexOf(id), volleyNo);

/** A phone's lock-in for the open volley. */
export function submitVolley(room, player, body, now) {
  const state = room.strike;
  const throwId = body?.throwId;
  if (typeof throwId !== 'string' || !TOKEN.test(throwId)) return [400, 'Send the throw with its throw ID.'];
  const stored = state.receipts.find(receipt => receipt.throwId === throwId);
  if (stored) return stored.id === player.id ? [200, {...stored, duplicate: true}] : [403, 'That throw belongs to another bowler.'];
  const volley = state.volley;
  if (state.phase !== 'aim' || !volley) return [409, 'Wait for the next throw.'];
  const own = volley.throwIds[player.id];
  if (!own) return [403, 'You are watching this match. You can bowl in the next game.'];
  if (throwId !== own) return [409, 'This throw has moved on. Refresh and try again.'];
  if (now > volley.deadline) return [409, 'Too late: the throw window has closed.'];
  const style = body?.style;
  if (!isStrikeStyle(style)) return [400, 'Choose Standard, Pro, Steady or Pick.'];
  if (!validNumber(body?.aim, -1, 1) || !validNumber(body?.power, 0, 1)) return [400, 'Aim must be between −1 and 1 and power between 0 and 1.'];
  const aim = round3(body.aim);
  const power = round3(body.power);
  if (style === 'pick' && !pickAims.includes(aim)) return [400, 'Pick one of the seven arrows.'];
  // Locked in. Kept server-side only until the shared roll.
  volley.entries[player.id] = {aim, power, style, at: now};
  const receipt = {throwId, id: player.id, volley: volley.n, locked: true};
  pushReceipt(state, receipt);
  state.revision++;
  if (state.order.every(id => volley.entries[id])) rollVolley(room, now);
  return [200, receipt];
}

/** Roll every locked-in ball together. The caller (strike-room.js) syncs, re-arms the timers and publishes. */
export function rollVolley(room, now) {
  const state = room.strike;
  const volley = state.volley;
  const lane = state.lane;
  const spread = aimSpreadFor(lane);
  const pins = volleyPins(state, volley.n);
  const distance = state.mode === 'lastpin' ? pins[0].y : lane.headY;
  const balls = state.order.filter(id => volley.entries[id]).map(id => {
    const entry = volley.entries[id];
    const spot = spotOf(state, id, volley.n);
    const zone = zoneFor(volley.zoneCentre, entry.style);
    const launch = launchFor({spot, aim: entry.aim, power: entry.power, zone, spread, distance, rush: VOLLEY_RUSH});
    return {id, side: sideOf(state, id), spot, aim: entry.aim, power: entry.power, style: entry.style, zone, launch, word: powerWord(launch)};
  // Left to right, so the order the simulation visits the balls follows the (rotating) start spots, not the seats.
  }).sort((a, b) => a.spot - b.spot || (a.id < b.id ? -1 : 1));
  const result = simulate({balls: balls.map(ball => ({id: ball.id, ...ball.launch})), pins, lane, touches: state.mode === 'lastpin'});
  const simMs = result.ticks / TICKS_PER_SECOND * 1000;
  const entry = {n: volley.n, sitOut: state.order.filter(id => !volley.entries[id])};
  let call;
  let extraMs;
  const last = {kind: 'volley', mode: state.mode, n: volley.n, throwNo: volley.throwNo, round: volley.round, lane,
    balls, before: pins.map(({n, x, y}) => ({n, x, y})), after: result.pins, ticks: result.ticks, settled: result.settled};
  if (state.mode === 'storm') {
    const credits = Object.fromEntries(balls.map(ball => [ball.id, 0]));
    const sideCredits = {};
    for (const pin of result.pins) {
      if (!pin.down) continue;
      for (const id of pin.by) if (id in credits) credits[id]++;
      for (const side of new Set(pin.by.map(id => sideOf(state, id)))) sideCredits[side] = (sideCredits[side] ?? 0) + 1;
    }
    for (const [id, count] of Object.entries(credits)) state.pinTotals[id] += count;
    for (const [side, count] of Object.entries(sideCredits)) state.totals[side] += count;
    Object.assign(entry, {throwNo: volley.throwNo, credits, sideCredits, knocked: result.pins.filter(pin => pin.down).length});
    Object.assign(last, {credits, sideCredits, knocked: entry.knocked});
    call = 'storm';
    extraMs = STORM_HOLD_MS;
  } else {
    const pin = result.pins[0];
    const touched = pin.touchTick >= 0;
    const sides = touched ? [...new Set(pin.touchBy.map(id => sideOf(state, id)))] : [];
    if (touched) for (const side of sides) state.wins[side]++;
    Object.assign(entry, {round: volley.round, replay: !touched, winners: sides, touchBy: touched ? pin.touchBy : [], tick: pin.touchTick});
    Object.assign(last, {touch: touched ? {tick: pin.touchTick, by: pin.touchBy, sides} : null});
    call = touched ? (sides.length > 1 ? 'shared' : 'touch') : 'replay';
    extraMs = PIN_HOLD_MS + (touched ? PHOTO_MS : 0);
  }
  state.history.push(entry);
  const replayMs = Math.round((simMs + extraMs) * replayScale());
  Object.assign(last, {call, rolledAt: now, replayMs, replayUntil: now + replayMs, throwId: 'volley-' + state.gameId + '-' + volley.n});
  state.last = last;
  state.volley = null;
  state.phase = 'roll';
  state.throws++;
  state.revision++;
}

/** The window closed. Roll what is locked in, or reopen it if nobody threw (nobody is held up by anyone). */
export function closeWindow(room, now) {
  const state = room.strike;
  if (state?.phase !== 'aim' || !state.volley) return false;
  if (Object.keys(state.volley.entries).length) { rollVolley(room, now); return true; }
  state.volley.deadline = now + WINDOW_MS;
  state.volley.opensAt = now;
  state.volley.reopened++;
  state.revision++;
  return true;
}

/** After the replay: the next throw or round, or the final result. */
export function endVolleyReplay(room, now) {
  const state = room.strike;
  state.volleyNo++;
  const target = state.target;
  if (state.mode === 'storm' && state.history.length >= STORM_THROWS) finish(room);
  else if (state.mode === 'lastpin' && Object.values(state.wins).some(wins => wins >= target)) finish(room);
  else openWindow(state, now);
}

/** Roll now: the TV host (or covering captain) stops waiting for bowlers whose phones are away. */
export function rollNowChoice(room, now = Date.now()) {
  const state = room.strike;
  if (state.phase !== 'aim' || !state.volley) return false;
  const missing = state.order.filter(id => !state.volley.entries[id]);
  return Object.keys(state.volley.entries).length > 0 && missing.length > 0 && missing.every(id => !here(room, id, now));
}

export function volleyAbsent(room, key, body, now) {
  const state = room.strike;
  if (body?.type !== 'roll') return [400, 'Choose Roll now.'];
  if (body?.confirm !== true) return [400, 'Confirm the choice first.'];
  if (state.phase !== 'aim' || !state.volley || body?.volley !== state.volley.n) return [409, 'That throw has already rolled.'];
  if (!rollNowChoice(room, now)) return [409, 'Roll now is for when everyone still to throw is away.'];
  pushAction(state, {actionId: body.actionId, type: 'roll', volley: state.volley.n});
  rollVolley(room, now);
  return [204];
}

/**
 * Score per side: pins (Pin Storm) or round wins (Last Pin Standing). While the balls are still rolling, the throw
 * in play is left out, so the standings never give the result away before the crash is seen (as Classic's
 * scorecard waits for its ball).
 */
export function volleyScore(state, side) {
  const rolling = state.phase === 'roll' && state.last?.kind === 'volley' ? state.last : null;
  if (state.mode === 'storm') return state.totals[side] - (rolling?.sideCredits?.[side] ?? 0);
  return state.wins[side] - (rolling?.touch?.sides.includes(side) ? 1 : 0);
}
const playerPins = (state, id) => state.pinTotals[id] - (state.phase === 'roll' && state.last?.kind === 'volley' ? state.last.credits?.[id] ?? 0 : 0);

export function volleyRanks(state) {
  return sideRanks(state, sidesOf(state), side => volleyScore(state, side));
}

/** The public part of a volley match for one viewer. */
export function publicVolley(room, key, now) {
  const state = room.strike;
  const viewerId = room.players.get(key)?.id;
  const nameOf = nameFor(room, state);
  const avatarOf = avatarFor(room);
  const volley = state.volley;
  let open;
  if (volley && state.phase === 'aim') {
    const mine = volley.throwIds[viewerId];
    open = {
      n: volley.n, throwNo: volley.throwNo, round: volley.round, replayOf: volley.replayOf,
      zoneCentre: volley.zoneCentre, opensAt: volley.opensAt, deadline: volley.deadline, reopened: volley.reopened,
      pins: state.mode === 'lastpin' ? volleyPins(state, volley.n) : undefined, // Pin Storm's rack is stormRack()
      bowlers: state.order.map(id => ({id, name: nameOf(id), avatar: avatarOf(id), side: sideOf(state, id),
        spot: spotOf(state, id, volley.n), locked: Boolean(volley.entries[id]), here: here(room, id, now)})),
      ...(mine ? {throwId: volley.entries[viewerId] ? undefined : mine, locked: Boolean(volley.entries[viewerId]),
        spot: spotOf(state, viewerId, volley.n)} : {}),
    };
  }
  const deciding = mayDecideAbsent(room, key);
  const standings = sidesOf(state).map(side => ({side, score: volleyScore(state, side),
    members: membersOf(state, side).map(id => ({id, name: nameOf(id), pins: state.mode === 'storm' ? playerPins(state, id) : undefined}))}));
  return {
    lane: state.lane, spots: state.spots, volley: open, standings,
    history: state.history.map(entry => ({...entry})),
    canRollNow: deciding && rollNowChoice(room, now),
    target: state.mode === 'lastpin' ? state.target : STORM_THROWS,
    canSkip: controls(room, key) && state.phase === 'roll',
  };
}
