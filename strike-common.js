// Pinfall Party (bowling): helpers shared by the Classic room adapter (strike-room.js) and the stage 2 modes
// (strike-volley.js for Pin Storm and Last Pin Standing, strike-final.js for Final Pin).
import {captainCovers, isConnected} from './room-presence.js';
import {placementRanks} from './result-ranks.js';

export const RECEIPT_LIMIT = 64;
export const IDLE_NUDGE_MS = 45_000;
export const TOKEN = /^[A-Za-z0-9._:-]{1,96}$/;
export const replayScale = () => {
  const scale = Number(process.env.STRIKE_REPLAY_SCALE);
  return scale > 0 && scale <= 1 ? scale : 1; // shortens replays in browser tests only; never set in production
};

export const liveStrike = room => room.mode === 'strike' && Boolean(room.strike);
export const keyOf = (room, id) => [...room.players].find(([, player]) => player.id === id)?.[0];
export const controls = (room, key) => key === room.host || Boolean(room.captain && key === room.captain);
// The TV host decides about an absent bowler. While the TV itself is gone, the captain may make the same choice
// with the same checks (as Bank's disconnected-turn pass).
export const mayDecideAbsent = (room, key) => key === room.host || captainCovers(room, key);
export const here = (room, id, now = Date.now()) => { const key = keyOf(room, id); return Boolean(key) && isConnected(room, key, now); };

export function validNumber(value, low, high) {
  return typeof value === 'number' && Number.isFinite(value) && value >= low && value <= high;
}

/** The team (or, without teams, the player) a bowler plays for: the "side" that scores. */
export const sideOf = (state, id) => state.teamOf?.[id] ?? id;
export const sidesOf = state => state.teams?.length ? state.teams.map(team => team.id) : state.order;
export const membersOf = (state, side) => state.teams?.find(team => team.id === side)?.members ?? [side];

export function finish(room) {
  const state = room.strike;
  state.phase = 'finished';
  state.active = null;
  room.phase = 'finished';
  room.ceremony = {starts: Date.now(), skipped: false};
  // Bowling has no quiz answers, speed awards or question statistics.
  room.awards = [];
}

export function newTurn(state, id, now, card = id) {
  state.active = {id, card, throwId: 'throw-' + crypto.randomUUID(), issuedAt: now};
}

export function pushReceipt(state, receipt) {
  state.receipts.push(receipt);
  if (state.receipts.length > RECEIPT_LIMIT) state.receipts.splice(0, state.receipts.length - RECEIPT_LIMIT);
}
export function pushAction(state, action) {
  state.actions.push(action);
  if (state.actions.length > RECEIPT_LIMIT) state.actions.splice(0, state.actions.length - RECEIPT_LIMIT);
}

/**
 * Places by player id from a score per side (higher is better), equal scores sharing a place. Every member of a
 * team takes the team's place. `sides` are the sides that finished (did-not-finish sides are left out).
 */
export function sideRanks(state, sides, scoreOf) {
  const rows = sides.map(side => ({id: side, score: scoreOf(side)})).sort((a, b) => b.score - a.score);
  const bySide = placementRanks(rows, (a, b) => b.score - a.score);
  const ranks = new Map();
  for (const [side, rank] of bySide) for (const id of membersOf(state, side)) ranks.set(id, rank);
  return ranks;
}

export function nameFor(room, state) {
  return id => room.players.get(keyOf(room, id))?.name ?? state.players.find(player => player.id === id)?.name ?? 'Bowler';
}
export function avatarFor(room) {
  return id => room.players.get(keyOf(room, id))?.avatar;
}
/** Teams for the public view: names, colours and members (names only). */
export function publicTeams(room, state) {
  const nameOf = nameFor(room, state);
  return (state.teams ?? []).map(team => ({id: team.id, name: team.name, colour: team.colour,
    members: team.members.map(id => ({id, name: nameOf(id)}))}));
}
