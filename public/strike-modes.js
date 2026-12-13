// Strike Night stage 2: the four ways to play, their lanes and racks, start spots, teams and tournament heats.
// Shared by the server (strike-room.js and its mode files), the TV and the phones, so every screen agrees on the
// geometry the server simulated. Nothing here is random: the match seed decides every spot, zone and pin place.
import {LANE, laneFor, rackPins} from './strike-sim.js';
import {AIM_SPREAD} from './strike-meters.js';

/**
 * The modes. `min`/`max` are individual player counts; with Teams on, every mode that allows teams takes up to 16.
 * `tv` is the one-line explanation the TV shows; `phone` the one the phone shows while waiting.
 */
export const strikeModes = Object.freeze([
  Object.freeze({id: 'classic', name: 'Classic', min: 1, max: 8, teams: true,
    tv: 'Ten pins, frames, strikes and spares. Highest score wins.',
    phone: 'Two taps a ball: stop the arrow, then the power bar.'}),
  Object.freeze({id: 'storm', name: 'Pin Storm', min: 2, max: 8, teams: true,
    tv: 'About a hundred pins. Everyone throws at once. Most pins over three throws wins.',
    phone: 'Everyone throws at once. Knock down as many pins as you can.'}),
  Object.freeze({id: 'lastpin', name: 'Last Pin Standing', min: 2, max: 8, teams: true,
    tv: 'One pin, bumpers up. Every ball rolls at once and they crash into each other. First to touch the pin wins the round.',
    phone: 'Everyone throws at once. First ball to touch the pin wins.'}),
  Object.freeze({id: 'finalpin', name: 'Final Pin', min: 2, max: 16, teams: true,
    tv: 'About a hundred pins that never reset. Take turns. Whoever knocks down the last pin wins the rack.',
    phone: 'Take turns at one big rack. Knock down the last pin to win.'}),
]);
export const strikeModeIds = Object.freeze(strikeModes.map(mode => mode.id));
export const defaultStrikeMode = 'classic';
export const strikeModeOf = id => strikeModes.find(mode => mode.id === id) ?? strikeModes[0];
export const isStrikeMode = id => strikeModeIds.includes(id);

/** Teams: 0 is everyone for themselves; 2–4 teams are picked automatically and fairly at the start. */
export const strikeTeamOptions = Object.freeze([0, 2, 3, 4]);
export const TEAM_MAX_PLAYERS = 16;
export const strikeTeamPalette = Object.freeze([
  Object.freeze({name: 'Tangerine', colour: '#ff8a4c'}),
  Object.freeze({name: 'Cyan', colour: '#5fe0ff'}),
  Object.freeze({name: 'Gold', colour: '#ffd23f'}),
  Object.freeze({name: 'Violet', colour: '#c77dff'}),
]);

/** First to this many round wins (Last Pin Standing) or rack wins (Final Pin). */
export const strikeTargetOptions = Object.freeze([1, 3, 5]);
export const defaultStrikeTarget = 3;
export const STORM_THROWS = 3;
/** Final Pin plays heats and a final from this many individual players (owner's brief: 6+). */
export const HEATS_FROM = 6;
export const FINAL_PIN_MARKS = 3;

/** Player-count limits for a mode with or without teams, and a reason when a room cannot start. */
export function strikeLimits(modeId, teams = 0) {
  const mode = strikeModeOf(modeId);
  if (teams) return {min: Math.max(2, teams), max: TEAM_MAX_PLAYERS};
  return {min: mode.min, max: mode.max};
}
export function strikeStartProblem(modeId, teams, players) {
  const mode = strikeModeOf(modeId);
  if (teams && !mode.teams) return `${mode.name} has no Teams option.`;
  const {min, max} = strikeLimits(modeId, teams);
  if (players < min) return teams ? `Teams needs at least ${min} players, one for each team.` : `${mode.name} needs at least ${min} players.`;
  if (players > max) return teams ? `Teams takes up to ${max} players.` : `${mode.name} takes up to ${max} players. Turn on Teams for a bigger group.`;
  return '';
}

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

/** Pin Storm's extra-wide lane, wide enough for `balls` start spots side by side. */
export const stormLane = balls => laneFor(RACK_ROWS, {minHalfWidth: round3(Math.max(0, balls - 1) * SPOT_GAP / 2 + 0.4)});
export const stormRack = () => rackPins({rows: RACK_ROWS});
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
 */
export const rotatingSpot = (spots, seat, throwNo) => spots[(seat + throwNo) % spots.length];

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

// ---------------------------------------------------------------------------------------------------------------
// Lobby lines (game-views.js, night-settings.js): what the chosen setup is, in a few words.
const counted = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
export function strikeSetupSummary({strikeMode, strikeFrames = 5, strikeTarget = defaultStrikeTarget, strikeTeams = 0} = {}) {
  const mode = strikeModeOf(strikeMode);
  const teams = strikeTeams ? ` · ${strikeTeams} teams` : '';
  if (mode.id === 'storm') return `Pin Storm · ${STORM_THROWS} throws at about 100 pins · everyone throws at once${teams}`;
  if (mode.id === 'lastpin') return `Last Pin Standing · first to ${counted(strikeTarget, 'round')} · bumpers up${teams}`;
  if (mode.id === 'finalpin') return `Final Pin · first to ${counted(strikeTarget, 'rack')} (heats and a final for 6+) · pins never reset${teams}`;
  return `${counted(strikeFrames, 'frame')} · standard ten-pin scoring · same start spot for everyone${strikeTeams ? ` · ${strikeTeams} teams take turns by frame` : ''}`;
}
export function strikeGroupingLine({strikeMode, strikeTeams = 0} = {}) {
  const mode = strikeModeOf(strikeMode);
  if (strikeTeams) return `${strikeTeams} teams, picked automatically · up to ${TEAM_MAX_PLAYERS} bowlers`;
  const range = `${mode.min}–${mode.max} bowlers`;
  if (mode.id === 'storm' || mode.id === 'lastpin') return `${range} · everyone aims on their own phone at the same time`;
  if (mode.id === 'finalpin') return `${range} · turns in a random order`;
  return `${range} · the bowler whose turn it is aims on their phone`;
}
export function strikeNightParts({strikeMode, strikeFrames = 5, strikeTarget = defaultStrikeTarget, strikeTeams = 0} = {}) {
  const mode = strikeModeOf(strikeMode);
  const main = mode.id === 'classic' ? `${strikeFrames} frames` : mode.id === 'storm' ? `Pin Storm` : `${mode.name}, first to ${strikeTarget}`;
  return [main, ...(strikeTeams ? [`${strikeTeams} teams`] : []), 'No turn timer'];
}
