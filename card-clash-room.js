// Turnbuckle Tussle · Card Clash: the authenticated room adapter around card-clash-game.js (22 December 2026).
// Build record: docs/TURNBUCKLE_CARD_CLASH_2026-12-22.md.
//
// Card Clash is a format inside the Turnbuckle Tussle tile (room.mode 'slamdeck', room.slamFormat 'card-clash'). The
// tile stays behind its Coming Soon lock (server.js isGameComingSoon); this adapter changes nothing about who may start.
// The match state lives in room.cardClash on the server; publicCardClash is the only client projection, and it carries
// card ratings only in `me.card` for the phone (or the stable) that holds that card. Every action goes through the
// engine with the authenticated x-game-key's own seat, its gameId, turnId and actionId, so a retried tap is answered
// once and a tap for an earlier step is refused.
//
// One process-only timer (room.cardClashTimer) is armed for the current step. room-handover.js lists it as TRANSIENT,
// server.js re-arms it from the stored deadline in resumeTimers, and shiftCardClash gives a restored room the time it
// was away. Everything in room.cardClash is plain data, so a sealed handover carries a match mid-turn.
//
// Big groups: when there are more people than the match type has seats (8; Triple threat 3), the room deals everyone
// into stables with turnbuckle-stables.js. Each stable holds one card, every member sees its ratings, and each member's
// tap is a private vote; the stable's settled vote becomes its one engine command (the Main Event's rule, unchanged).
import {randomInt, randomUUID} from 'node:crypto';
import * as engine from './card-clash-game.js';
import {showBeatMs} from './public/card-clash-beats.js';
import {isComputerKey} from './computer-players.js';
import {isConnected, liveConnection} from './room-presence.js';
import {MAX_PEOPLE, captainOf, drawStables, ranked, settled, stableOf} from './turnbuckle-stables.js';

export const CARD_CLASH = 'card-clash';
export const DEFAULT_CARD_CLASH_RULES = Object.freeze({matchType:'last-standing', pace:'standard'});
/** A phone whose live stream has been closed this long has its step played on autopilot (after the show beat). */
export const AWAY_GRACE_MS = 5000;
/** A stable gets a little longer to agree than one player to choose (seconds added to the step's own time). */
export const STABLE_EXTRA_SECONDS = Object.freeze({pick:5, turn:5, round:5, bout:0});
// Browser checks only: shorten every step and show beat. Never set in production.
const timeScale = Math.min(1, Math.max(0.05, Number(process.env.CARD_CLASH_TIME_SCALE) || 1));
const PLAYER_ACTIONS = new Set(['pick', 'random', 'attack']);
const liveCardClash = room => room.mode === 'slamdeck' && room.slamFormat === CARD_CLASH && Boolean(room.cardClash?.state);
const keyFor = (room, id) => [...room.players].find(([, player]) => player.id === id)?.[0];
const statusFor = code => code === 'FORBIDDEN' ? 403 : ['INVALID_ACTION', 'INVALID_TARGET', 'INVALID_MOVE', 'INVALID_CARD'].includes(code) ? 400 : 409;
const text = value => typeof value === 'string' && value.length <= 96 ? value : undefined;

/** The host's Card Clash settings from a settings request: a plain object, or undefined when anything is wrong. */
export function readCardClashRules(raw) {
  if (raw === undefined || raw === null) return {...DEFAULT_CARD_CLASH_RULES};
  if (typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const rules = {...DEFAULT_CARD_CLASH_RULES};
  for (const key of Object.keys(DEFAULT_CARD_CLASH_RULES)) if (raw[key] !== undefined) rules[key] = raw[key];
  if (!engine.MATCH_TYPES.includes(rules.matchType) || !engine.PACES.includes(rules.pace)) return undefined;
  return rules;
}

/** How many seats (cards) this many people fill for a match type: everyone, or stables when there are too many. */
export const seatCount = (matchType, people) => Math.min(people, engine.MATCH_SEATS[matchType][1]);
export const fewestPeople = matchType => engine.MATCH_SEATS[matchType][0];

/** Why this room cannot start Card Clash with these settings, or undefined when it can. */
export function cardClashStartIssue(room) {
  if (room.mode !== 'slamdeck' || room.slamFormat !== CARD_CLASH) return undefined;
  const people = room.players.size;
  const rules = room.cardClashRules ?? DEFAULT_CARD_CLASH_RULES;
  const fewest = fewestPeople(rules.matchType);
  if (people < fewest || people > MAX_PEOPLE) {
    return `${engine.MATCH_LABEL[rules.matchType]} needs ${fewest} to ${MAX_PEOPLE} players. Choose another match, or wait for more players.`;
  }
  return undefined;
}

// ---------- Stables: votes become one command per stable ----------

const here = (room, key, now) => Boolean(key) && (isComputerKey(key) || Boolean(liveConnection(room, key)) || (room.lastSeen.get(key) ?? 0) + AWAY_GRACE_MS > now);
const seatOfPerson = (run, personId) => run.stables ? stableOf(run.stables.seats, personId) : null;
/** The engine seat id a room key acts as: its stable's, or its own. */
function actorIdFor(room, key) {
  const person = room.players.get(key);
  if (!person) return null;
  const run = room.cardClash;
  return run?.stables ? seatOfPerson(run, person.id)?.id ?? null : person.id;
}
/** This step's open ballots (reset whenever the step moves on). */
function ballotFor(run, seatId) {
  const stables = run.stables;
  if (stables.votes?.turnId !== run.state.turnId) stables.votes = {turnId:run.state.turnId, bySeat:{}};
  return stables.votes.bySeat[seatId] ??= [];
}
function seatCan(state, seatId) {
  const me = engine.publicView(state, seatId).me ?? {};
  return Boolean(me.canPick || me.canAct || me.canLock);
}
const counted = (room, seat, votes, now) => seat.members.filter(id => votes.some(vote => vote.voterId === id) || here(room, keyFor(room, id), now)).length;

/** People who still have a vote to cast for a stable that has not settled at this step. */
function pendingVoters(room, now = Date.now()) {
  const run = room.cardClash;
  const out = [];
  for (const seat of run.stables.seats) {
    if (!seatCan(run.state, seat.id)) continue;
    const votes = ballotFor(run, seat.id);
    if (settled(votes, counted(room, seat, votes, now))) continue;
    out.push(...seat.members.filter(id => !votes.some(vote => vote.voterId === id)));
  }
  return out;
}

/** Play a stable's ballot: its leading choice, or the next if the engine refuses it. True when one was accepted. */
function playBallot(room, seatId, votes) {
  const run = room.cardClash;
  const captain = captainOf(run.stables.seats.find(seat => seat.id === seatId));
  for (const option of ranked(votes, captain)) {
    const state = run.state;
    const {type, ...fields} = option.vote.fields;
    const result = engine.act(state, {role:'player', playerId:seatId},
      {gameId:state.gameId, turnId:state.turnId, actionId:`stable-${seatId}-${state.seq}-${type}`, type, ...fields});
    if (result.ok && !result.duplicate) { run.state = result.state; return true; }
  }
  return false;
}

/** Play every stable whose vote has settled; with `all`, every stable that has any vote (the clock ran out). */
function playStables(room, now, {all = false} = {}) {
  const run = room.cardClash;
  if (!run?.stables || run.state.phase === 'finished') return false;
  let changed = false;
  for (let guard = 0; guard < 24; guard++) {
    let played = false;
    for (const seat of run.stables.seats) {
      if (!seatCan(run.state, seat.id)) continue;
      const votes = ballotFor(run, seat.id);
      if (!votes.length || !(all || settled(votes, counted(room, seat, votes, now)))) continue;
      if (playBallot(room, seat.id, votes)) { played = true; break; }
    }
    if (!played) break;
    changed = true;
  }
  return changed;
}

function vote(room, key, command, publish, now) {
  const run = room.cardClash;
  const person = room.players.get(key);
  const seat = seatOfPerson(run, person.id);
  if (!seat) return [403, 'You are watching this match.'];
  const state = run.state;
  const votes = ballotFor(run, seat.id);
  const mine = votes.find(item => item.voterId === person.id);
  if (mine) return mine.actionId === command.actionId ? [204] : [409, 'Your vote is in.'];
  if (command.gameId !== state.gameId || command.turnId !== state.turnId) return [409, 'The match has moved on.'];
  // The engine checks the choice exactly as if the stable had sent it (nothing is kept from this trial).
  const trial = engine.act(state, {role:'player', playerId:seat.id}, command);
  if (!trial.ok || trial.duplicate) return trial.ok ? [409, 'That choice was already made.'] : [statusFor(trial.error.code), trial.error.message];
  const {gameId, turnId, actionId, ...fields} = command;
  votes.push({voterId:person.id, actionId, key:JSON.stringify(fields), fields, at:now});
  const revision = state.revision;
  playStables(room, now);
  if (run.state.revision !== revision) settle(room, publish, now);
  else { armCardClash(room, publish, now); publish(room); }
  return [204];
}

// ---------- The step's clock and the room's own fields ----------

function stepTimerFor(run) {
  const timer = engine.stepTimer(run.state);
  return timer && run.stables ? {...timer, seconds:timer.seconds + (STABLE_EXTRA_SECONDS[timer.kind] ?? 0)} : timer;
}

function settle(room, publish, now = Date.now()) {
  const run = room.cardClash;
  const state = run.state;
  if (run.turnId !== state.turnId) {
    // A new step: the TV's show beat for what just happened, then the step's own time.
    const beat = Math.round(showBeatMs(state.lastTurn?.events) * timeScale);
    const timer = stepTimerFor(run);
    run.turnId = state.turnId;
    run.stepAt = now;
    run.showUntil = now + beat;
    run.deadline = timer ? now + beat + Math.round(timer.seconds * 1000 * timeScale) : null;
  }
  room.phase = state.phase === 'finished' ? 'finished' : 'card-clash';
  room.index = Math.max(0, state.turnNumber - 1);
  room.opened = 0;
  room.ends = 0;
  if (state.phase === 'finished') {
    const places = cardClashRanks(room);
    for (const player of room.players.values()) player.score = places.has(player.id) ? room.players.size + 1 - places.get(player.id) : 0;
    room.ceremony ??= {starts:now, skipped:false};
    room.awards = [];
  } else {
    const hp = new Map(state.players.map(player => [player.id, player.hp]));
    for (const player of room.players.values()) player.score = hp.get(seatOfPerson(run, player.id)?.id ?? player.id) ?? 0;
  }
  armCardClash(room, publish, now);
  publish(room);
}

/** When the step may be played for the phones that are away: once every phone still to act has been gone the grace. */
function awayDue(room, now) {
  const run = room.cardClash;
  const ids = run.stables ? pendingVoters(room, now) : engine.stepActors(run.state);
  if (!ids.length) return Infinity;
  let due = run.showUntil ?? now;
  for (const id of ids) {
    const key = keyFor(room, id);
    if (!key || isComputerKey(key) || liveConnection(room, key)) return Infinity;
    due = Math.max(due, (room.lastSeen.get(key) ?? 0) + AWAY_GRACE_MS);
  }
  return due;
}

/** Arm the single timer for the stored deadline, or sooner when every acting phone is away. Safe to repeat. */
export function armCardClash(room, publish, now = Date.now()) {
  clearTimeout(room.cardClashTimer);
  room.cardClashTimer = undefined;
  if (!liveCardClash(room) || room.cardClash.state.phase === 'finished') return;
  const due = Math.min(Number.isFinite(room.cardClash.deadline) ? room.cardClash.deadline : Infinity, awayDue(room, now));
  if (!Number.isFinite(due)) return;
  const game = room.game;
  room.cardClashTimer = setTimeout(() => {
    room.cardClashTimer = undefined;
    if (room.game !== game || !liveCardClash(room)) return;
    try { tickCardClash(room, publish); } catch (error) { console.error('Card Clash timer failed:', error?.message ?? ''); }
  }, Math.max(0, due - now) + 5);
  room.cardClashTimer.unref?.();
}

/** Move the match on to now: an expired step, or an away phone's step after its grace. Presence changes call it too. */
export function tickCardClash(room, publish, now = Date.now()) {
  if (!liveCardClash(room) || room.cardClash.state.phase === 'finished') return false;
  const run = room.cardClash;
  const revision = run.state.revision;
  playStables(room, now);
  if (run.state.turnId === run.turnId) {
    const expired = Number.isFinite(run.deadline) && now >= run.deadline;
    if (expired || awayDue(room, now) <= now) {
      // The clock ran out (or everyone still to act is away): stables with votes play their leading choice first.
      playStables(room, now, {all:true});
      const state = run.state;
      if (state.turnId === run.turnId && state.phase !== 'finished') {
        const result = engine.act(state, {role:'host'}, {gameId:state.gameId, turnId:state.turnId, actionId:'clock-' + state.seq, type:'timeout'});
        if (result.ok && !result.duplicate) run.state = result.state;
      }
    }
  }
  if (run.state.revision !== revision) { settle(room, publish, now); return true; }
  armCardClash(room, publish, now);
  return false;
}

export function startCardClash(room, publish, {seed = randomInt(0, 2 ** 32 - 1), gameId = 'card-clash-' + randomUUID(), now = Date.now()} = {}) {
  const issue = cardClashStartIssue(room);
  if (issue) throw new TypeError(issue);
  const rules = room.cardClashRules ?? DEFAULT_CARD_CLASH_RULES;
  const people = [...room.players.values()].map(({id, name}) => ({id, name:String(name).slice(0, 60)}));
  const seats = seatCount(rules.matchType, people.length);
  const stables = people.length > seats ? drawStables(people, {seats}) : null;
  const players = stables ? stables.map(seat => ({id:seat.id, name:seat.name})) : people;
  const state = engine.createGame({gameId, players, matchType:rules.matchType, pace:rules.pace, seed});
  room.cardClash = {state, turnId:null, stepAt:now, showUntil:now, deadline:null, stables:stables ? {seats:stables, votes:null} : null};
  room.ceremony = undefined;
  settle(room, publish, now);
}

/** A player's action, with the authenticated x-game-key: never an actor named in the body. */
export function submitCardClash(room, key, body, publish, now = Date.now()) {
  if (!room.players.has(key)) return [403, 'Join Turnbuckle Tussle as a player to take part.'];
  if (!liveCardClash(room) || body?.game !== room.game) return [409, 'This match has moved on.'];
  if (!PLAYER_ACTIONS.has(body?.type)) return [400, 'Choose one of the actions on your controller.'];
  const command = {gameId:text(body.gameId), turnId:text(body.turnId), actionId:text(body.actionId), type:body.type};
  for (const field of ['cardId', 'targetId', 'moveId']) if (text(body[field]) !== undefined) command[field] = body[field];
  if (!command.actionId) return [400, 'Supply a valid action id.'];
  if (room.cardClash.stables) return vote(room, key, command, publish, now);
  const result = engine.act(room.cardClash.state, {role:'player', playerId:room.players.get(key).id}, command);
  if (!result.ok) return [statusFor(result.error.code), result.error.message];
  if (result.duplicate) return [204];
  room.cardClash.state = result.state;
  settle(room, publish, now);
  return [204];
}

/** Next on the TV or the captain's phone: start the next Tournament bout now. */
export function advanceCardClash(room, key, publish, now = Date.now()) {
  if (!liveCardClash(room)) return [409, 'This match has moved on.'];
  if (key !== room.host && key !== room.captain) return [403, 'Only the TV host or the captain can move the match on.'];
  const state = room.cardClash.state;
  if (state.phase !== 'bout-end') return [409, 'Each turn moves on by itself when its timer ends.'];
  const result = engine.act(state, {role:'host'}, {gameId:state.gameId, turnId:state.turnId, actionId:'next-' + state.seq, type:'begin'});
  if (!result.ok) return [statusFor(result.error.code), result.error.message];
  if (!result.duplicate) room.cardClash.state = result.state;
  settle(room, publish, now);
  return [204];
}

/**
 * The only projection any screen gets: the engine's view for this viewer (ratings only in `me.card`, for the card's own
 * holder or stable), the step's clock, presence, and the stables' vote counts. Waiting players get nothing.
 */
export function publicCardClash(room, key, now = Date.now()) {
  if (!liveCardClash(room) || room.waiting.has(key) || key !== room.host && !room.players.has(key)) return undefined;
  const run = room.cardClash;
  const person = room.players.get(key);
  const view = engine.publicView(run.state, person ? actorIdFor(room, key) : null);
  view.timer = stepTimerFor(run);
  const roster = new Map([...room.players].map(([playerKey, player]) => [player.id, {player, playerKey}]));
  const presence = id => {
    const entry = roster.get(id);
    return {away:entry ? !isConnected(room, entry.playerKey, now) : true, computer:Boolean(entry && isComputerKey(entry.playerKey)),
      ...(entry?.player.avatar && {avatar:entry.player.avatar})};
  };
  if (run.stables) {
    const people = new Map(run.stables.seats.flatMap(seat => seat.members.map(id => [id, {id, name:roster.get(id)?.player.name ?? 'A player', ...presence(id)}])));
    view.stables = run.stables.seats.map(seat => {
      const voting = seatCan(run.state, seat.id);
      const votes = voting ? ballotFor(run, seat.id) : [];
      return {id:seat.id, name:seat.name, colour:seat.colour, members:seat.members.map(id => people.get(id)),
        voting, voted:votes.length, counted:counted(room, seat, votes, now)};
    });
    view.players = view.players.map(seat => {
      const members = run.stables.seats.find(item => item.id === seat.id)?.members.map(id => people.get(id)) ?? [];
      return {...seat, away:members.every(member => member.away), computer:members.length > 0 && members.every(member => member.computer), stable:true};
    });
    if (view.me && person) {
      const seat = seatOfPerson(run, person.id);
      const mine = seatCan(run.state, seat.id) ? ballotFor(run, seat.id).find(item => item.voterId === person.id) : null;
      const ballot = view.stables.find(item => item.id === seat.id);
      // Only this phone's own vote, never a stablemate's.
      view.me.stable = {id:seat.id, name:seat.name, colour:seat.colour, personId:person.id, captain:captainOf(seat) === person.id,
        vote:mine ? {...mine.fields} : null, voted:ballot.voted, counted:ballot.counted, size:seat.members.length};
      if (mine) Object.assign(view.me, {canPick:false, canAct:false, canLock:false});
    }
  } else view.players = view.players.map(seat => ({...seat, ...presence(seat.id)}));
  return {...view, stepAt:run.stepAt, showUntil:run.showUntil, deadline:run.deadline};
}

/** Finishing places by public player id (Tag Team: each member gets the team's place; stables: the stable's). */
export function cardClashRanks(room) {
  if (!liveCardClash(room)) return new Map();
  const state = room.cardClash.state;
  if (state.phase !== 'finished' || !state.results) return new Map();
  const places = new Map();
  if (state.matchType === 'tag-team') { for (const row of state.results) for (const id of row.members) places.set(id, row.place); }
  else for (const row of state.results) places.set(row.playerId, row.place);
  if (!room.cardClash.stables) return places;
  const out = new Map();
  for (const seat of room.cardClash.stables.seats) if (places.has(seat.id)) for (const id of seat.members) out.set(id, places.get(seat.id));
  return out;
}

/** A restored room: give the step the time it had left. */
export function shiftCardClash(room, gap) {
  const run = room.cardClash;
  if (!run) return;
  for (const field of ['stepAt', 'showUntil', 'deadline']) if (Number.isFinite(run[field])) run[field] += gap;
}

export function stopCardClash(room) {
  clearTimeout(room.cardClashTimer);
  room.cardClashTimer = undefined;
}

/** Whose step it is (for the computer players): the public person ids still to act, the turnId and the show beat's end. */
export function cardClashStep(room) {
  if (!liveCardClash(room) || room.cardClash.state.phase === 'finished') return undefined;
  const run = room.cardClash;
  const state = run.state;
  let actorIds = engine.stepActors(state);
  if (run.stables) {
    actorIds = run.stables.seats.filter(seat => actorIds.includes(seat.id))
      .flatMap(seat => seat.members.filter(id => !ballotFor(run, seat.id).some(item => item.voterId === id)));
  }
  return {actorIds, turnId:state.turnId, phase:state.phase, showUntil:run.showUntil, deadline:run.deadline};
}

export {liveCardClash};
