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
//
// Big groups (19 December 2026, docs/BIG_GROUPS_TURNBUCKLE_2026-12-19.md): from 9 to 30 players the room deals
// everyone into eight stables (turnbuckle-stables.js). The engine still sees eight players, one per stable; each
// member's tap is a private vote, and a stable's settled vote becomes its one engine command. The votes, the stables
// and the crowd's cheers live in room.mainEvent as plain data and use the same single timer.
import {randomInt, randomUUID} from 'node:crypto';
import * as engine from './main-event-game.js';
import {MOVE_MATCH} from './move-match.js';
import {sanitiseHouse, wrestlerById} from './main-event-roster.js';
import {showBeatMs} from './public/main-event-beats.js';
import {isComputerKey} from './computer-players.js';
import {isConnected, liveConnection} from './room-presence.js';
import {MAX_PEOPLE, captainOf, drawStables, needsStables, ranked, settled, stableOf} from './turnbuckle-stables.js';

export const slamFormats = Object.freeze(['classic', 'main-event']);
export const MATCH_TYPE_LABEL = Object.freeze({standard:'Main Event', 'battle-royal':'Battle Royal', gauntlet:'Gauntlet', tournament:'Tournament'});
export const DEFAULT_MAIN_EVENT_RULES = Object.freeze({mode:'free-for-all', teamFormat:'two-teams', selection:'pick', reaction:false,
  pace:'standard', openAllTogether:false, announcer:false, bell:false, matchType:'standard', ruleset:'legacy'});
/** A phone whose live stream has been closed this long has its step played on autopilot (after the show beat). */
export const AWAY_GRACE_MS = 5000;
// Browser checks only: shorten every step and show beat. Never set in production.
const timeScale = Math.min(1, Math.max(0.05, Number(process.env.MAIN_EVENT_TIME_SCALE) || 1));
const PLAYER_ACTIONS = new Set(['pick', 'spin', 'attack', 'tag', 'react', 'call', 'cheer']);
/** Players the Main Event takes in all: up to eight wrestlers, and from nine everyone in eight stables. */
export const MAIN_EVENT_MAX_PEOPLE = MAX_PEOPLE;
/** A stable gets a little longer to agree than one player to choose (seconds added to the step's own time). */
export const STABLE_EXTRA_SECONDS = Object.freeze({pick:5, turn:5, round:5, reaction:2});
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
    || !engine.PACES.includes(rules.pace) || !engine.MATCH_TYPES.includes(rules.matchType) || !['legacy', MOVE_MATCH].includes(rules.ruleset)) return undefined;
  // Battle Royal, Gauntlet and Tournament are every-wrestler-for-themselves; Tag Team stays a Standard match.
  if (rules.matchType !== 'standard' && rules.mode !== 'free-for-all') return undefined;
  for (const key of ['reaction', 'openAllTogether', 'announcer', 'bell']) if (typeof rules[key] !== 'boolean') return undefined;
  if (rules.ruleset === MOVE_MATCH) rules.reaction = false;
  return rules;
}

/** Why this room cannot start Main Event with these settings, or undefined when it can. */
export function mainEventStartIssue(room) {
  if (room.mode !== 'slamdeck' || room.slamFormat !== 'main-event') return undefined;
  const people = room.players.size;
  if (people < engine.MIN_PLAYERS || people > MAX_PEOPLE) return `Main Event takes 2 to ${MAX_PEOPLE} players.`;
  // From nine players everyone plays in eight stables, so the match itself always has at most eight wrestlers.
  const count = Math.min(people, engine.MAX_PLAYERS);
  const rules = room.mainEventRules ?? DEFAULT_MAIN_EVENT_RULES;
  const matchType = rules.matchType ?? 'standard';
  const [fewest, most] = engine.MATCH_TYPE_PLAYERS[matchType];
  if (count < fewest || count > most) return `${MATCH_TYPE_LABEL[matchType]} needs ${fewest} to ${MAX_PEOPLE} players (from 9, in stables). Choose another match, or wait for more players.`;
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
  // In stables, the people still to vote for the stables still to settle; otherwise the players still to act.
  const ids = run.stables ? pendingVoters(room) : stepActors(run.state);
  if (!ids.length) return Infinity;
  let due = run.showUntil ?? now;
  for (const id of ids) {
    const key = keyFor(room, id);
    if (!key || isComputerKey(key) || liveConnection(room, key)) return Infinity;
    due = Math.max(due, (room.lastSeen.get(key) ?? 0) + AWAY_GRACE_MS);
  }
  return due;
}

// ---------- Stables: votes become one command per stable ----------

/** A member counts towards a stable's vote while their phone is here (or they are a computer player). */
const here = (room, key, now) => Boolean(key) && (isComputerKey(key) || Boolean(liveConnection(room, key)) || (room.lastSeen.get(key) ?? 0) + AWAY_GRACE_MS > now);
const seatOfPerson = (run, personId) => run.stables ? stableOf(run.stables.seats, personId) : null;
/** The engine player id a room key acts as: its stable's, or its own. */
function actorIdFor(room, key) {
  const person = room.players.get(key);
  if (!person) return null;
  const run = room.mainEvent;
  return run?.stables ? seatOfPerson(run, person.id)?.id ?? null : person.id;
}
/** The open ballots: this step's (reset each step) and the bout's ringside calls (reset each bout). */
function ballots(run) {
  const state = run.state;
  const stables = run.stables;
  if (stables.votes?.turnId !== state.turnId) stables.votes = {turnId:state.turnId, bySeat:{}};
  const boutId = engine.currentBout(state)?.id ?? null;
  if (stables.calls?.boutId !== boutId) stables.calls = {boutId, bySeat:{}};
  return stables;
}
const ballotFor = (run, seatId, type) => {
  const open = ballots(run);
  const box = type === 'call' ? open.calls : open.votes;
  return box.bySeat[seatId] ??= [];
};
/** What a stable may vote on now (the engine's own view of that player). */
function seatCan(state, seatId) {
  const me = engine.publicView(state, seatId).me ?? {};
  return {step:Boolean(me.canPick || me.canSpin || me.canAct || me.canReact), call:Boolean(me.canCall)};
}
const counted = (room, run, seat, votes, now) => seat.members.filter(id => votes.some(vote => vote.voterId === id) || here(room, keyFor(room, id), now)).length;

/** People who still have a vote to cast for a stable that has not settled at this step (the away check reads this). */
function pendingVoters(room, now = Date.now()) {
  const run = room.mainEvent;
  const out = [];
  for (const seat of run.stables.seats) {
    if (!seatCan(run.state, seat.id).step) continue;
    const votes = ballotFor(run, seat.id, 'step');
    if (settled(votes, counted(room, run, seat, votes, now))) continue;
    out.push(...seat.members.filter(id => !votes.some(vote => vote.voterId === id)));
  }
  return out;
}

/** Put the engine's state forward with one command; true when it was accepted. */
function commit(room, actor, command) {
  const run = room.mainEvent;
  const before = run.state;
  const wasCalling = run.stables && engine.publicView(before).callsOpen;
  let result = engine.act(before, actor, command);
  if (!result.ok || result.duplicate) return false;
  // A Tournament's ringside calls close at the end of a bout's first lap: settle the stables' calls first.
  if (wasCalling && command.type !== 'call' && !engine.publicView(result.state).callsOpen && flushCalls(room)) {
    result = engine.act(run.state, actor, command);
    if (!result.ok || result.duplicate) return false;
  }
  run.state = result.state;
  return true;
}

/** Play a stable's ballot: its leading choice, or the next if the engine refuses it. True when one was accepted. */
function playBallot(room, seatId, votes) {
  const run = room.mainEvent;
  const captain = captainOf(run.stables.seats.find(seat => seat.id === seatId));
  for (const option of ranked(votes, captain)) {
    const state = run.state;
    const {type, ...fields} = option.vote.fields;
    const actionId = `stable-${seatId}-${type}-${type === 'call' ? 'bout-' + (engine.currentBout(state)?.id ?? '') : state.seq}`;
    if (commit(room, {role:'player', playerId:seatId}, {gameId:state.gameId, turnId:state.turnId, actionId, type, ...fields})) return true;
  }
  return false;
}

function flushCalls(room) {
  const run = room.mainEvent;
  let changed = false;
  for (const seat of run.stables.seats) {
    if (!seatCan(run.state, seat.id).call) continue;
    const votes = ballotFor(run, seat.id, 'call');
    if (votes.length) changed = playBallot(room, seat.id, votes) || changed;
  }
  return changed;
}

/**
 * Play every stable whose vote has settled; with `all`, also every stable that has any vote (the clock ran out).
 * Returns true when the engine's state moved.
 */
function playStables(room, now, {all = false} = {}) {
  const run = room.mainEvent;
  if (!run?.stables || run.state.phase === 'finished') return false;
  let changed = false;
  for (let guard = 0; guard < 24; guard++) {
    let played = false;
    for (const seat of run.stables.seats) {
      const can = seatCan(run.state, seat.id);
      for (const type of ['step', 'call']) {
        if (!can[type]) continue;
        const votes = ballotFor(run, seat.id, type);
        if (!votes.length || !(all && type === 'step' || settled(votes, counted(room, run, seat, votes, now)))) continue;
        if (playBallot(room, seat.id, votes)) { played = true; break; }
      }
      if (played) break;
    }
    if (!played) break;
    changed = true;
  }
  return changed;
}

/** One member's private vote for their stable. Answers as the engine would for that stable's own command. */
function vote(room, key, command, publish, now) {
  const run = room.mainEvent;
  const person = room.players.get(key);
  const seat = seatOfPerson(run, person.id);
  if (!seat) return [403, 'You are watching this match.'];
  const state = run.state;
  if (command.gameId !== state.gameId || command.turnId !== state.turnId) return [409, 'The match has moved on.'];
  const votes = ballotFor(run, seat.id, command.type);
  const mine = votes.find(item => item.voterId === person.id);
  if (mine) return mine.actionId === command.actionId ? [204] : [409, 'Your vote is in.'];
  // The engine checks the choice exactly as if the stable had sent it (nothing is kept from this trial).
  const trial = engine.act(state, {role:'player', playerId:seat.id}, command);
  if (!trial.ok || trial.duplicate) return trial.ok ? [409, 'That choice was already made.'] : [statusFor(trial.error.code), trial.error.message];
  const {gameId, turnId, actionId, ...fields} = command;
  votes.push({voterId:person.id, actionId, key:JSON.stringify(fields), fields, at:now});
  // A pack spin needs no vote: the first member to tap opens the stable's pack.
  if (command.type === 'spin') playBallot(room, seat.id, votes);
  else playStables(room, now);
  if (run.state.turnId !== state.turnId || run.state.revision !== state.revision) settle(room, publish, now);
  else { armMainEvent(room, publish, now); publish(room); }
  return [204];
}

// ---------- The crowd: Battle Royal and Gauntlet cheers from players who are out ----------

const crowdRound = state => state.ruleset !== MOVE_MATCH && engine.isBrawl(state) && state.phase === 'round' ? state.gameId + ':' + state.round : null;
function crowdBox(run) {
  const round = crowdRound(run.state);
  if (run.crowd?.round !== round) run.crowd = {round, cheers:{}};
  return run.crowd;
}
/** Whether this room key may cheer now: their wrestler (or stable's wrestler) is out of a Battle Royal or Gauntlet round. */
function mayCheer(room, key) {
  const run = room.mainEvent;
  if (!crowdRound(run.state)) return false;
  const actor = engine.playerById(run.state, actorIdFor(room, key));
  return actor?.status === 'out';
}
/** The crowd's favourite: the most cheers, and none on a tie. */
function favourite(cheers) {
  const tally = new Map();
  for (const id of Object.values(cheers)) tally.set(id, (tally.get(id) ?? 0) + 1);
  const top = Math.max(0, ...tally.values());
  const leaders = [...tally].filter(([, count]) => count === top);
  return leaders.length === 1 ? {playerId:leaders[0][0], cheers:top} : null;
}
function cheer(room, key, command, publish, now) {
  const run = room.mainEvent;
  const state = run.state;
  if (command.gameId !== state.gameId || command.turnId !== state.turnId) return [409, 'The match has moved on.'];
  if (!mayCheer(room, key)) return [409, 'Cheering is for players who are out, during a round.'];
  const box = crowdBox(run);
  const person = room.players.get(key);
  if (box.cheers[person.id]) return box.cheers[person.id] === command.winnerId ? [204] : [409, 'Your cheer is in for this round.'];
  const target = engine.playerById(state, command.winnerId);
  if (!target || target.status !== 'in') return [400, 'Cheer for a wrestler who is in the ring.'];
  box.cheers[person.id] = target.id;
  const top = favourite(box.cheers);
  if (!commit(room, {role:'host'}, {gameId:state.gameId, turnId:state.turnId, actionId:'crowd-' + state.seq + '-' + Object.keys(box.cheers).length,
    type:'crowd', playerId:top?.playerId ?? null, cheers:top?.cheers ?? 0})) { delete box.cheers[person.id]; return [409, 'The round has moved on.']; }
  publish(room);
  return [204];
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
    const timer = stepTimerFor(run);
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
    const places = mainEventRanks(room);
    for (const player of room.players.values()) player.score = places.has(player.id) ? room.players.size + 1 - places.get(player.id) : 0;
    room.ceremony ??= {starts:now, skipped:false};
    room.awards = [];
    // The next match in this room carries on up the track even if the TV does not send its collection again.
    if (state.unlocks?.house) room.mainEventHouse = sanitiseHouse(state.unlocks.house);
  } else {
    const hp = new Map(state.players.map(player => [player.id, player.hp]));
    for (const player of room.players.values()) player.score = hp.get(seatOfPerson(run, player.id)?.id ?? player.id) ?? 0;
  }
  armMainEvent(room, publish, now);
  publish(room);
}

/** The step's timer, with a stable's extra seconds to agree. */
function stepTimerFor(run) {
  const timer = engine.stepTimer(run.state);
  return timer && run.stables ? {...timer, seconds:timer.seconds + (STABLE_EXTRA_SECONDS[timer.kind] ?? 0)} : timer;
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
  const turnId = run.state.turnId;
  // A member going away can settle their stable's vote (they no longer count).
  const voted = playStables(room, now);
  if (voted && run.state.turnId !== turnId) { settle(room, publish, now); return true; }
  const expired = Number.isFinite(run.deadline) && now >= run.deadline;
  if (!expired && awayDue(room, now) > now) { if (voted) settle(room, publish, now); else armMainEvent(room, publish, now); return voted; }
  // The clock ran out (or everyone still to act is away): stables with votes play their leading choice first.
  if (playStables(room, now, {all:true}) && run.state.turnId !== turnId) { settle(room, publish, now); return true; }
  const state = run.state;
  if (state.phase === 'finished' || !commit(room, {role:'host'}, {gameId:state.gameId, turnId:state.turnId, actionId:'clock-' + state.seq, type:'timeout'})) {
    if (voted || run.state !== state) settle(room, publish, now); else armMainEvent(room, publish, now);
    return voted;
  }
  settle(room, publish, now);
  return true;
}

export function startMainEvent(room, publish, {seed = randomInt(0, 2 ** 32 - 1), gameId = 'main-event-' + randomUUID(), now = Date.now()} = {}) {
  const issue = mainEventStartIssue(room);
  if (issue) throw new TypeError(issue);
  const rules = room.mainEventRules ?? DEFAULT_MAIN_EVENT_RULES;
  const people = [...room.players.values()].map(({id, name}) => ({id, name:String(name).slice(0, 60)}));
  // Nine or more: eight stables drawn at random, each one wrestler in the engine.
  const seats = needsStables(people.length) ? drawStables(people) : null;
  const players = seats ? seats.map(seat => ({id:seat.id, name:seat.name})) : people;
  const state = engine.createGame({gameId, players, mode:rules.mode, teamFormat:rules.teamFormat, selection:rules.selection,
    reaction:rules.reaction, openAllTogether:rules.openAllTogether, pace:rules.pace, house:room.mainEventHouse ?? null, seed,
    matchType:rules.matchType ?? 'standard', ruleset:rules.ruleset ?? 'legacy'});
  room.mainEvent = {state, turnId:null, stepAt:now, showUntil:now, deadline:null, crowd:null,
    stables:seats ? {seats, votes:null, calls:null} : null};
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
  if (!command.actionId) return [400, 'Supply a valid action id.'];
  if (command.type === 'cheer') return cheer(room, key, command, publish, now);
  if (room.mainEvent.stables) return vote(room, key, command, publish, now);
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
  // Through commit, so a stable's open votes are settled first where the step would close them.
  commit(room, {role:'host'}, {gameId:state.gameId, turnId:state.turnId, actionId:'next-' + state.seq, type});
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
  const person = room.players.get(key);
  const view = engine.publicView(run.state, person ? actorIdFor(room, key) : null);
  view.unlocks = host && view.unlocks ? clearedUnlocks(view.unlocks) : null;
  view.timer = stepTimerFor(run);
  // The whole turn log stays on the server: every screen needs only the latest turn, and the log grows each turn.
  delete view.log;
  const roster = new Map([...room.players].map(([playerKey, player]) => [player.id, {player, playerKey}]));
  const presence = id => {
    const entry = roster.get(id);
    return {away:entry ? !isConnected(room, entry.playerKey, now) : true, computer:Boolean(entry && isComputerKey(entry.playerKey)),
      ...(entry?.player.avatar && {avatar:entry.player.avatar})};
  };
  if (run.stables) {
    // A stable's wrestler is away only when every member is; its members and how many have voted are public, never a vote.
    const open = ballots(run);
    const people = new Map(run.stables.seats.flatMap(seat => seat.members.map(id => [id, {id, name:roster.get(id)?.player.name ?? 'A player', ...presence(id)}])));
    view.stables = run.stables.seats.map(seat => {
      const can = seatCan(run.state, seat.id);
      const votes = (can.step ? open.votes.bySeat[seat.id] : can.call ? open.calls.bySeat[seat.id] : null) ?? [];
      return {id:seat.id, name:seat.name, colour:seat.colour, members:seat.members.map(id => people.get(id)),
        voting:can.step || can.call, voted:votes.length, counted:counted(room, run, seat, votes, now)};
    });
    view.players = view.players.map(seat => {
      const members = run.stables.seats.find(item => item.id === seat.id)?.members.map(id => people.get(id)) ?? [];
      return {...seat, away:members.every(member => member.away), computer:members.length > 0 && members.every(member => member.computer), stable:true};
    });
    if (view.me && person) {
      const seat = seatOfPerson(run, person.id);
      const mine = (open.votes.bySeat[seat.id] ?? []).find(item => item.voterId === person.id);
      const myCall = (open.calls.bySeat[seat.id] ?? []).find(item => item.voterId === person.id);
      const ballot = view.stables.find(item => item.id === seat.id);
      // Only this phone's own vote, never a stablemate's.
      view.me.stable = {id:seat.id, name:seat.name, colour:seat.colour, personId:person.id, memberIds:[...seat.members], captain:captainOf(seat) === person.id,
        vote:mine ? {...mine.fields} : null, callVote:myCall ? myCall.fields.winnerId : null, voted:ballot.voted, counted:ballot.counted};
      if (mine) Object.assign(view.me, {canPick:false, canSpin:false, canAct:false, canReact:false});
      if (myCall) view.me.canCall = false;
    }
  } else view.players = view.players.map(seat => ({...seat, ...presence(seat.id)}));
  // The crowd: how many have cheered this round (never for whom), and this phone's own cheer.
  const box = crowdRound(run.state) ? crowdBox(run) : null;
  view.crowd = box ? {cheers:Object.keys(box.cheers).length} : null;
  if (view.me && person && box) {
    view.me.cheer = box.cheers[person.id] ?? null;
    view.me.canCheer = mayCheer(room, key) && !view.me.cheer;
  }
  const rules = room.mainEventRules ?? DEFAULT_MAIN_EVENT_RULES;
  // No send-time clock in here: screens already get the room's `now`, and a value that changes on every update
  // made every screen rebuild for updates that changed nothing it shows (17 December 2026).
  return {...view, stepAt:run.stepAt, showUntil:run.showUntil, deadline:run.deadline,
    ...(host && {announcer:rules.announcer, bell:rules.bell, house:clearedHouse(room.mainEventHouse ?? sanitiseHouse(null))})};
}

/** Finishing places by public player id (Tag Team: each member gets the team's place). */
export function mainEventRanks(room) {
  if (!liveMainEvent(room)) return new Map();
  const places = placeMap(room.mainEvent.state);
  if (!room.mainEvent.stables) return places;
  // Every member of a stable takes the stable's place.
  const out = new Map();
  for (const seat of room.mainEvent.stables.seats) if (places.has(seat.id)) for (const id of seat.members) out.set(id, places.get(seat.id));
  return out;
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
  let callerIds = view.callsOpen ? state.players.filter(player => !bout.players.includes(player.id) && !Object.hasOwn(bout.calls, player.id)
    && player.status !== 'withdrawn').map(player => player.id) : [];
  let actorIds = stepActors(state);
  if (run.stables) {
    // In stables, the members of those stables who have not voted yet.
    const open = ballots(run);
    const unvoted = (ids, box) => run.stables.seats.filter(seat => ids.includes(seat.id))
      .flatMap(seat => seat.members.filter(id => !(box.bySeat[seat.id] ?? []).some(item => item.voterId === id)));
    actorIds = unvoted(actorIds, open.votes);
    callerIds = unvoted(callerIds, open.calls);
  }
  const box = crowdRound(state) ? crowdBox(run) : null;
  const cheerIds = box ? [...room.players].filter(([key, player]) => !box.cheers[player.id] && mayCheer(room, key)).map(([, player]) => player.id) : [];
  return {actorIds, actorId:actorIds[0] ?? null, turnId:state.turnId, phase:state.phase, round:state.round,
    showUntil:run.showUntil, deadline:run.deadline, boutId:bout?.id ?? null, callerIds, cheerIds};
}

export {liveMainEvent};
