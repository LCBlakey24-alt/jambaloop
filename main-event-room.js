// Turnbuckle Tussle · Main Event: the authenticated room adapter around main-event-game.js (stage 2, 17 December 2026).
// Build record: docs/MAIN_EVENT_STAGE2_BUILD_2026-12-17.md.
//
// Main Event is a format inside the Turnbuckle Tussle tile (room.mode 'slamdeck', room.slamFormat 'main-event').
// The match state, its secret seed and the unopened packs stay in room.mainEvent on the server; publicMainEvent is
// the only client projection. Every action goes through the engine with the authenticated x-game-key's own player
// id, its gameId, turnId and actionId, so a retried tap is answered once and a tap for an earlier step is refused.
//
// One process-only timer (room.mainEventTimer) is armed for the current step. room-handover.js lists it as
// TRANSIENT, server.js re-arms it from the stored deadline in resumeTimers, and shiftMainEvent gives a restored room
// the time it was away. Everything in room.mainEvent is plain data, so a sealed handover carries a match mid-turn.
//
// The house collection lives on the TV (its own localStorage). The TV sends it before a match; the server only
// checks it (sanitiseHouse) and hands the next step of the unlock track back to the TV, never to a phone.
import {randomInt, randomUUID} from 'node:crypto';
import * as engine from './main-event-game.js';
import {sanitiseHouse, wrestlerById} from './main-event-roster.js';
import {showBeatMs} from './public/main-event-beats.js';
import {isComputerKey} from './computer-players.js';
import {isConnected, liveConnection} from './room-presence.js';

export const slamFormats = Object.freeze(['classic', 'main-event']);
export const MATCH_TYPE_LABEL = Object.freeze({standard:'Main Event', 'battle-royal':'Battle Royal', gauntlet:'Gauntlet', tournament:'Tournament'});
export const DEFAULT_MAIN_EVENT_RULES = Object.freeze({mode:'free-for-all', teamFormat:'two-teams', selection:'pick', reaction:false,
  pace:'standard', openAllTogether:false, announcer:false, bell:false, matchType:'standard'});
/** A phone whose live stream has been closed this long has its step played on autopilot (after the show beat). */
export const AWAY_GRACE_MS = 5000;
// Browser checks only: shorten every step and show beat. Never set in production.
const timeScale = Math.min(1, Math.max(0.05, Number(process.env.MAIN_EVENT_TIME_SCALE) || 1));
const PLAYER_ACTIONS = new Set(['pick', 'spin', 'attack', 'tag', 'react', 'call']);
const liveMainEvent = room => room.mode === 'slamdeck' && room.slamFormat === 'main-event' && Boolean(room.mainEvent?.state);
const keyFor = (room, id) => [...room.players].find(([, player]) => player.id === id)?.[0];
const statusFor = code => code === 'FORBIDDEN' ? 403
  : ['INVALID_ACTION', 'INVALID_TARGET', 'INVALID_MOVE', 'INVALID_WRESTLER', 'INVALID_PARTNER', 'INVALID_CLASS'].includes(code) ? 400 : 409;
const text = value => typeof value === 'string' && value.length <= 96 ? value : undefined;

/** The host's Main Event settings from a settings request: a plain object, or undefined when anything is wrong. */
export function readMainEventRules(raw) {
  if (raw === undefined || raw === null) return {...DEFAULT_MAIN_EVENT_RULES};
  if (typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const rules = {...DEFAULT_MAIN_EVENT_RULES};
  for (const key of Object.keys(DEFAULT_MAIN_EVENT_RULES)) if (raw[key] !== undefined) rules[key] = raw[key];
  if (!engine.MODES.includes(rules.mode) || !['two-teams', 'pairs'].includes(rules.teamFormat) || !engine.SELECTIONS.includes(rules.selection)
    || !engine.PACES.includes(rules.pace) || !engine.MATCH_TYPES.includes(rules.matchType)) return undefined;
  // Battle Royal, Gauntlet and Tournament are every-wrestler-for-themselves; Tag Team stays a Standard match.
  if (rules.matchType !== 'standard' && rules.mode !== 'free-for-all') return undefined;
  for (const key of ['reaction', 'openAllTogether', 'announcer', 'bell']) if (typeof rules[key] !== 'boolean') return undefined;
  return rules;
}

/** Why this room cannot start Main Event with these settings, or undefined when it can. */
export function mainEventStartIssue(room) {
  if (room.mode !== 'slamdeck' || room.slamFormat !== 'main-event') return undefined;
  const count = room.players.size;
  if (count < engine.MIN_PLAYERS || count > engine.MAX_PLAYERS) return 'Main Event takes 2 to 8 players.';
  const rules = room.mainEventRules ?? DEFAULT_MAIN_EVENT_RULES;
  const matchType = rules.matchType ?? 'standard';
  const [fewest, most] = engine.MATCH_TYPE_PLAYERS[matchType];
  if (count < fewest || count > most) return `${MATCH_TYPE_LABEL[matchType]} needs ${fewest} to ${most} players. Choose another match, or wait for more players.`;
  if (rules.mode === 'tag') {
    if (count < 4) return 'Tag Team needs at least 4 players. Choose Free-for-all, or wait for more players.';
    if (!engine.TEAM_SIZES[count]?.[rules.teamFormat]) return 'Tag Team in pairs needs exactly 6 or 8 players. Choose two teams instead.';
  }
  return undefined;
}

/**
 * Who must act at this step (public player ids): one player, or in a Battle Royal or Gauntlet round everyone in the
 * ring who has not locked in. Empty when only the clock moves it on.
 */
function stepActors(state) {
  if (state.phase === 'pick' || state.phase === 'pack') return [state.seatOrder[state.seatIndex]].filter(Boolean);
  if (state.phase === 'turn') return [state.activeId].filter(Boolean);
  if (state.phase === 'reaction') return [state.pending?.targetId].filter(Boolean);
  if (state.phase === 'round') return engine.roundPending(state);
  return [];
}

/**
 * When the step may be played for the phones that are away: once every phone still to act has had its stream closed
 * for AWAY_GRACE_MS. Infinity while any of them is here or is a computer player (which acts by itself).
 */
function awayDue(room, now) {
  const run = room.mainEvent;
  const ids = stepActors(run.state);
  if (!ids.length) return Infinity;
  let due = run.showUntil ?? now;
  for (const id of ids) {
    const key = keyFor(room, id);
    if (!key || isComputerKey(key) || liveConnection(room, key)) return Infinity;
    due = Math.max(due, (room.lastSeen.get(key) ?? 0) + AWAY_GRACE_MS);
  }
  return due;
}

function placeMap(state) {
  if (state.phase !== 'finished' || !state.results) return new Map();
  if (state.mode !== 'tag') return new Map(state.results.map(row => [row.playerId, row.place]));
  const teamPlace = new Map(state.results.map(row => [row.teamId, row.place]));
  const places = new Map();
  for (const team of state.teams) for (const id of team.members) {
    if (state.players.find(player => player.id === id)?.status !== 'withdrawn') places.set(id, teamPlace.get(team.id));
  }
  return places;
}

function settle(room, publish, now = Date.now()) {
  const run = room.mainEvent;
  const state = run.state;
  if (run.turnId !== state.turnId) {
    // A new step: the show beat for what just happened, then the step's own time.
    const beat = Math.round(showBeatMs(state.lastTurn?.events) * timeScale);
    const timer = engine.stepTimer(state);
    run.turnId = state.turnId;
    run.stepAt = now;
    run.showUntil = now + beat;
    run.deadline = timer ? now + beat + Math.round(timer.seconds * 1000 * timeScale) : null;
  }
  room.phase = state.phase === 'finished' ? 'finished' : 'main-event';
  room.index = Math.max(0, state.turnNumber - 1);
  room.opened = 0;
  room.ends = 0;
  if (state.phase === 'finished') {
    const places = placeMap(state);
    for (const player of room.players.values()) player.score = places.has(player.id) ? room.players.size + 1 - places.get(player.id) : 0;
    room.ceremony ??= {starts:now, skipped:false};
    room.awards = [];
    // The next match in this room carries on up the track even if the TV does not send its collection again.
    if (state.unlocks?.house) room.mainEventHouse = sanitiseHouse(state.unlocks.house);
  } else {
    const hp = new Map(state.players.map(player => [player.id, player.hp]));
    for (const player of room.players.values()) player.score = hp.get(player.id) ?? 0;
  }
  armMainEvent(room, publish, now);
  publish(room);
}

/** Arm the single timer for the stored deadline, or sooner when the acting phone is away. Safe to repeat. */
export function armMainEvent(room, publish, now = Date.now()) {
  clearTimeout(room.mainEventTimer);
  room.mainEventTimer = undefined;
  if (!liveMainEvent(room) || room.mainEvent.state.phase === 'finished') return;
  const due = Math.min(Number.isFinite(room.mainEvent.deadline) ? room.mainEvent.deadline : Infinity, awayDue(room, now));
  if (!Number.isFinite(due)) return;
  const game = room.game;
  room.mainEventTimer = setTimeout(() => {
    room.mainEventTimer = undefined;
    if (room.game !== game || !liveMainEvent(room)) return;
    try { tickMainEvent(room, publish); } catch (error) { console.error('Main Event timer failed:', error?.message ?? ''); }
  }, Math.max(0, due - now) + 5);
  room.mainEventTimer.unref?.();
}

/** Move the match on to now: an expired step, or an away phone's step after its grace. Presence changes call it too. */
export function tickMainEvent(room, publish, now = Date.now()) {
  if (!liveMainEvent(room) || room.mainEvent.state.phase === 'finished') return false;
  const run = room.mainEvent;
  const expired = Number.isFinite(run.deadline) && now >= run.deadline;
  if (!expired && awayDue(room, now) > now) { armMainEvent(room, publish, now); return false; }
  const state = run.state;
  const result = engine.act(state, {role:'host'}, {gameId:state.gameId, turnId:state.turnId, actionId:'clock-' + state.seq, type:'timeout'});
  if (!result.ok) { armMainEvent(room, publish, now); return false; }
  run.state = result.state;
  settle(room, publish, now);
  return true;
}

export function startMainEvent(room, publish, {seed = randomInt(0, 2 ** 32 - 1), gameId = 'main-event-' + randomUUID(), now = Date.now()} = {}) {
  const issue = mainEventStartIssue(room);
  if (issue) throw new TypeError(issue);
  const rules = room.mainEventRules ?? DEFAULT_MAIN_EVENT_RULES;
  const players = [...room.players.values()].map(({id, name}) => ({id, name:String(name).slice(0, 60)}));
  const state = engine.createGame({gameId, players, mode:rules.mode, teamFormat:rules.teamFormat, selection:rules.selection,
    reaction:rules.reaction, openAllTogether:rules.openAllTogether, pace:rules.pace, house:room.mainEventHouse ?? null, seed,
    matchType:rules.matchType ?? 'standard'});
  room.mainEvent = {state, turnId:null, stepAt:now, showUntil:now, deadline:null};
  room.ceremony = undefined;
  settle(room, publish, now);
}

/** A player's action, with the authenticated x-game-key: never an actor named in the body. */
export function submitMainEvent(room, key, body, publish, now = Date.now()) {
  if (!room.players.has(key)) return [403, 'Join Turnbuckle Tussle as a player to take part.'];
  if (!liveMainEvent(room) || body?.game !== room.game) return [409, 'This match has moved on.'];
  if (!PLAYER_ACTIONS.has(body?.type)) return [400, 'Choose one of the actions on your controller.'];
  const command = {gameId:text(body.gameId), turnId:text(body.turnId), actionId:text(body.actionId), type:body.type};
  for (const field of ['wrestlerId', 'targetId', 'moveId', 'partnerId', 'reaction', 'cls', 'winnerId']) if (text(body[field]) !== undefined) command[field] = body[field];
  const result = engine.act(room.mainEvent.state, {role:'player', playerId:room.players.get(key).id}, command);
  if (!result.ok) return [statusFor(result.error.code), result.error.message];
  if (result.duplicate) return [204];
  room.mainEvent.state = result.state;
  settle(room, publish, now);
  return [204];
}

/** Next on the TV or the captain's phone: start the bell after the roll-off, the next Tournament bout, or open every pack. */
export function advanceMainEvent(room, key, publish, now = Date.now()) {
  if (!liveMainEvent(room)) return [409, 'This match has moved on.'];
  if (key !== room.host && key !== room.captain) return [403, 'Only the TV host or the captain can move the match on.'];
  const state = room.mainEvent.state;
  const type = state.phase === 'rolloff' || state.phase === 'bout-end' ? 'begin' : state.phase === 'pack' && state.openAllTogether ? 'open-all' : null;
  if (!type) return [409, 'Each turn moves on by itself when its timer ends.'];
  const result = engine.act(state, {role:'host'}, {gameId:state.gameId, turnId:state.turnId, actionId:'next-' + state.seq, type});
  if (!result.ok) return [statusFor(result.error.code), result.error.message];
  if (result.duplicate) return [204];
  room.mainEvent.state = result.state;
  settle(room, publish, now);
  return [204];
}

/** The TV's house collection, checked. Only the TV host may send it, and not while a match is on. */
export function setMainEventHouse(room, key, body) {
  if (key !== room.host) return [403, 'Only the TV keeps the house collection.'];
  if (liveMainEvent(room) && room.mainEvent.state.phase !== 'finished') return [409, 'The house collection can change after this match.'];
  room.mainEventHouse = sanitiseHouse(body?.house);
  return [204];
}

// Only cleared wrestlers leave the server: the Contenders stay out until their name check is written up.
const cleared = id => wrestlerById.get(id)?.clearance !== 'pending';
const clearedHouse = (house = {}) => ({v:1, matches:house.matches ?? 0, unlocked:(house.unlocked ?? []).filter(cleared),
  rares:(house.rares ?? []).filter(item => cleared(item.id)), extras:[...(house.extras ?? [])]});
function clearedUnlocks(unlocks) {
  return {newlyUnlocked:(unlocks.newlyUnlocked ?? []).filter(cleared), newExtras:[...(unlocks.newExtras ?? [])],
    newRares:(unlocks.newRares ?? []).filter(item => cleared(item.id)), house:clearedHouse(unlocks.house)};
}

/**
 * The only projection any screen gets: the engine's whitelist view for this viewer, the step's clock, and presence.
 * Waiting players (who joined mid-match) get nothing here; they watch the TV until the next match.
 */
export function publicMainEvent(room, key, now = Date.now()) {
  if (!liveMainEvent(room) || room.waiting.has(key) || key !== room.host && !room.players.has(key)) return undefined;
  const run = room.mainEvent;
  const host = key === room.host;
  const view = engine.publicView(run.state, room.players.get(key)?.id ?? null);
  view.unlocks = host && view.unlocks ? clearedUnlocks(view.unlocks) : null;
  // The whole turn log stays on the server: every screen needs only the latest turn, and the log grows each turn.
  delete view.log;
  const roster = new Map([...room.players].map(([playerKey, player]) => [player.id, {player, playerKey}]));
  view.players = view.players.map(seat => {
    const entry = roster.get(seat.id);
    return {...seat, away:entry ? !isConnected(room, entry.playerKey, now) : true, computer:Boolean(entry && isComputerKey(entry.playerKey)),
      ...(entry?.player.avatar && {avatar:entry.player.avatar})};
  });
  const rules = room.mainEventRules ?? DEFAULT_MAIN_EVENT_RULES;
  // No send-time clock in here: screens already get the room's `now`, and a value that changes on every update
  // made every screen rebuild for updates that changed nothing it shows (17 December 2026).
  return {...view, stepAt:run.stepAt, showUntil:run.showUntil, deadline:run.deadline,
    ...(host && {announcer:rules.announcer, bell:rules.bell, house:clearedHouse(room.mainEventHouse ?? sanitiseHouse(null))})};
}

/** Finishing places by public player id (Tag Team: each member gets the team's place). */
export function mainEventRanks(room) {
  return liveMainEvent(room) ? placeMap(room.mainEvent.state) : new Map();
}

/** A restored room: give the step the time it had left. */
export function shiftMainEvent(room, gap) {
  const run = room.mainEvent;
  if (!run) return;
  for (const field of ['stepAt', 'showUntil', 'deadline']) if (Number.isFinite(run[field])) run[field] += gap;
}

export function stopMainEvent(room) {
  clearTimeout(room.mainEventTimer);
  room.mainEventTimer = undefined;
}

/**
 * Whose step it is (for the computer players): the public ids still to act, the step's turnId and when the show beat
 * ends; in a Tournament also who may still make a ringside call for the bout on now.
 */
export function mainEventStep(room) {
  if (!liveMainEvent(room) || room.mainEvent.state.phase === 'finished') return undefined;
  const run = room.mainEvent;
  const state = run.state;
  const view = engine.publicView(state);
  const bout = engine.currentBout(state);
  const callerIds = view.callsOpen ? state.players.filter(player => !bout.players.includes(player.id) && !Object.hasOwn(bout.calls, player.id)
    && player.status !== 'withdrawn').map(player => player.id) : [];
  return {actorIds:stepActors(state), actorId:stepActors(state)[0] ?? null, turnId:state.turnId, phase:state.phase,
    showUntil:run.showUntil, deadline:run.deadline, boutId:bout?.id ?? null, callerIds};
}

export {liveMainEvent};
