// Pinfall Party stage 2: the four ways to play, their lanes and racks, start spots, teams and tournament heats.
// Shared by the server (strike-room.js and its mode files), the TV and the phones, so every screen agrees on the
// geometry the server simulated. Nothing here is random: the match seed decides every spot, zone and pin place.
import {LANE, laneFor, rackPins} from './strike-sim.js';
import {AIM_SPREAD} from './strike-meters.js';
import {strikeTeamPalette} from './strike-options.js';

export * from './strike-options.js';

// A small integer hash (Math.imul is exact everywhere), the same as strike-meters.js uses for Classic.
function mix(value) {
  let h = value >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
/** A seeded whole number in [0, count) for (seed, a, b, salt): the same on every device. */
export function seededIndex(seed, a, b, count, salt = 0) {
  return mix((seed >>> 0) ^ Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x7feb352d) ^ Math.imul(salt + 1, 0x27d4eb2f)) % count;
}
/** The perfect-zone centre for a throw (0.55–0.85 of the bar), the same for everyone in that throw. */
export const seededZone = (seed, a, b, salt = 0) => Math.round((0.55 + seededIndex(seed, a, b, 31, salt + 11) / 100) * 100) / 100;

const round3 = value => Math.round(value * 1000) / 1000;

// ---------------------------------------------------------------------------------------------------------------
// Lanes and racks. A ball is 0.217 m across; start spots are at least SPOT_GAP apart so no two balls start touching.
const SPOT_GAP = 0.34;
const RACK_ROWS = 14; // 105 pins: "about a hundred"
const WALL_ROW_GAP = 0.38;

/** Pin Storm's extra-wide lane, wide enough for `balls` start spots side by side. */
export const stormLane = balls => laneFor(RACK_ROWS, {minHalfWidth: round3(Math.max(0, balls - 1) * SPOT_GAP / 2 + 0.4)});
/**
 * Pin Storm's rack: a wall of about a hundred pins right across the lane, every other row half a pin along.
 * It was one giant triangle until 23 December 2026: only its tip could be reached first, so the ball that touched it
 * took the whole chain and at 16 players eleven bowlers scored nothing (simulated). Every start spot faces the wall.
 */
export function stormRack(lane) {
  const across = Math.floor((lane.halfWidth * 2 - 0.3) / LANE.spacing) + 1, rows = Math.max(2, Math.round(100 / (across - 0.5))), pins = [];
  for (let row = 0; row < rows; row++) {
    const inRow = across - row % 2;
    for (let i = 0; i < inRow; i++) pins.push({n: pins.length + 1, x: round3((i - (inRow - 1) / 2) * LANE.spacing), y: round3(lane.headY + row * WALL_ROW_GAP)});
  }
  return pins;
}
/** Final Pin's lane and rack: the same giant triangle, no bumpers, pins never reset within a rack. */
export const finalLane = () => laneFor(RACK_ROWS);
export const finalRack = () => rackPins({rows: RACK_ROWS});

/** Last Pin Standing: an extra-wide lane with bumpers, one pin near the far end, room for every ball to start. */
export function lastPinLane(balls) {
  const halfWidth = round3(Math.max(1.25, Math.max(0, balls - 1) * SPOT_GAP / 2 + 0.45));
  const deckEnd = LANE.headY + 1.4;
  return {...LANE, halfWidth, deckEnd, pitY: deckEnd + 0.45, bumpers: true};
}
/** The single pin for a round: it shifts a little each round (seeded), the same for everyone. */
export function lastPinFor(seed, round) {
  const x = round3((seededIndex(seed, round, 0, 61, 3) - 30) / 100); // −0.30 … +0.30 m
  const y = round3(LANE.headY + seededIndex(seed, round, 1, 41, 5) / 100); // 0 … 0.40 m further back
  return [{n: 1, x, y}];
}

/** Evenly spread start spots across a lane, left to right, for `count` balls. */
export function spreadSpots(lane, count) {
  if (count <= 1) return [0];
  const edge = lane.halfWidth - 0.3;
  return Array.from({length: count}, (_, index) => round3(-edge + index * 2 * edge / (count - 1)));
}

/**
 * Seat `seat` of `count`'s start spot on throw `throwNo`: spots rotate one place every throw so nobody keeps the
 * best one (brief: "start spots rotate each round").
 * Big groups (19 December 2026): on a lane of more than eight spots one place a throw left a bowler near the same
 * edge for all three Pin Storm throws (simulated: edge starters scored a quarter of the middle's pins at 30). There
 * the spots move a third of the lane a throw, so everyone bowls once from each third (edge 10.4 v middle 10.9 pins).
 * Eight or fewer keep the original one-place rotation.
 */
export const spotStride = count => count > 8 ? Math.round(count / 3) : 1;
export const rotatingSpot = (spots, seat, throwNo) => spots[(seat + throwNo * spotStride(spots.length)) % spots.length];

/** Final Pin's start spot for a ball: nine places across the lane, seeded by rack and ball (no-one chooses it). */
export function finalSpot(seed, rack, ball, lane = finalLane()) {
  const spots = spreadSpots({halfWidth: lane.halfWidth - 0.25}, 9);
  return spots[seededIndex(seed, rack, ball, spots.length, 7)];
}

/**
 * How far the aim arrow reaches on this lane: on the regulation lane ±1 moves the line 0.5 m at the head pin
 * (stage 1); on a wide lane it reaches well across, so a ball starting at the edge can still aim at the middle.
 */
export const aimSpreadFor = lane => lane.halfWidth <= LANE.halfWidth + 1e-9 ? AIM_SPREAD : round3(lane.halfWidth * 1.4);

// ---------------------------------------------------------------------------------------------------------------
// Teams and heats.

/**
 * Teams picked automatically and fairly: the shuffled bowling order dealt round-robin, so team sizes differ by at
 * most one. `order` is already shuffled by the server.
 */
export function dealTeams(order, count) {
  const teams = strikeTeamPalette.slice(0, count).map((entry, index) => ({id: 'team-' + (index + 1), name: entry.name, colour: entry.colour, members: []}));
  order.forEach((id, index) => teams[index % count].members.push(id));
  return teams;
}

/** Heats of three or four players for a big Final Pin group (6+), as even as possible. */
export function heatsFor(order) {
  const count = Math.ceil(order.length / 4);
  const base = Math.floor(order.length / count);
  const extra = order.length % count;
  const heats = [];
  let at = 0;
  for (let index = 0; index < count; index++) {
    const size = base + (index < extra ? 1 : 0);
    heats.push(order.slice(at, at + size));
    at += size;
  }
  return heats;
}

export const BALL_COLOURS = Object.freeze(['#ff8a4c', '#5fe0ff', '#ffd23f', '#c77dff', '#7bf1a8', '#ff5d8f', '#f4f1de', '#4d96ff',
  '#ffb38a', '#9ff0ff', '#ffe58a', '#ddb3ff', '#b8f8d0', '#ffa3c0', '#d8d4bd', '#9cc2ff']);
