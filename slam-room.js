// Authenticated room adapter for Turnbuckle Tussle. Piles, the bell question's answer key, answers and
// Signature choices stay in room.slam on the server; publicSlam is the only client projection.
// The one timer (room.slamTimer) is process-only: room-handover.js lists it as TRANSIENT and
// server.js re-arms it from the stored deadline in resumeTimers.
//
// Big groups (19 December 2026, docs/BIG_GROUPS_TURNBUCKLE_2026-12-19.md): from 9 to 30 players everyone is dealt
// into eight stables (turnbuckle-stables.js). The engine still sees eight players, one per stable, sharing one pile.
// Every member answers the bell question; the stable answers with its most popular answer at its members' average
// answer time, so a bigger stable is neither faster nor slower on the clock. The stat and the Signature are votes.
// The stables and votes live in room.slamStables (plain data) and use the same single timer.
import {randomInt, randomUUID} from 'node:crypto';
import * as slam from './slam-deck-game.js';
import {makeRaceQuestions} from './questions.js';
import {rememberTriviaFact} from './related-trivia-facts.js';
import {captainCovers, isConnected, liveConnection, longAway} from './room-presence.js';
import {isComputerKey} from './computer-players.js';
import {MAX_PEOPLE, captainOf, drawStables, needsStables, ranked, settled, stableOf} from './turnbuckle-stables.js';

export const slamMatches = slam.MATCHES;
export const slamBells = slam.BELLS;
const liveSlam = room => room.mode === 'slamdeck' && Boolean(room.slam);
const statusFor = code => code === 'FORBIDDEN' || code === 'NOT_CHOOSER' ? 403
  : ['INVALID_ACTION', 'INVALID_CHOICE', 'INVALID_STAT', 'INVALID_TARGET'].includes(code) ? 400 : 409;
const keyFor = (room, id) => [...room.players].find(([, player]) => player.id === id)?.[0];
// Browser checks only: shorten every bout step. Never set in production.
const timeScale = Math.min(1, Math.max(0.05, Number(process.env.SLAM_TIME_SCALE) || 1));
/** The engine players who are here: a stable is here while any member's phone is. */
const present = room => {
  const ids = new Set([...room.players].filter(([key]) => isConnected(room, key)).map(([, player]) => player.id));
  if (!room.slamStables) return ids;
  return new Set(room.slamStables.seats.filter(seat => seat.members.some(id => ids.has(id))).map(seat => seat.id));
};
/** Players Classic takes in all (stables from nine). */
export const SLAM_MAX_PEOPLE = MAX_PEOPLE;
const VOTE_GRACE_MS = 5000;
const here = (room, key, now) => Boolean(key) && (isComputerKey(key) || Boolean(liveConnection(room, key)) || (room.lastSeen.get(key) ?? 0) + VOTE_GRACE_MS > now);
const seatOfPerson = (room, personId) => room.slamStables ? stableOf(room.slamStables.seats, personId) : null;

// Short, single-line prompts suit an eight-second bell. The pool keeps the selected difficulty band
// strictly (makeRaceQuestions never falls back to another band) and the room's no-repeat history.
function questionPool(room) {
  const band = ['easy', 'medium', 'hard'].includes(room.questionDifficulty) ? room.questionDifficulty : 'mixed';
  const pool = makeRaceQuestions('mixed', band, room.includeChristmas, room.seen)
    .filter(question => question.type === 'choice' && question.options.length >= 2 && question.prompt.length <= 110);
  return pool.map(({prompt, options, correct, category, difficulty}) => ({prompt, options, correct, category, difficulty}));
}

function drawQuestion(room) {
  if (!room.slamQuestions?.length) room.slamQuestions = questionPool(room);
  const question = room.slamQuestions.shift();
  if (question) rememberTriviaFact(room.seen, question.prompt);
  return question;
}

const deps = (room, now) => ({now, randomInt, present:present(room), drawQuestion:() => drawQuestion(room)});

function settle(room, publish) {
  const state = room.slam;
  room.phase = state.phase === 'finished' ? 'finished' : 'slam';
  room.index = Math.max(0, state.bout - 1);
  room.opened = 0;
  room.ends = 0;
  const counts = new Map(state.players.map(player => [player.id, player.pile.length]));
  if (room.slamStables) for (const seat of room.slamStables.seats) for (const id of seat.members) counts.set(id, counts.get(seat.id) ?? 0);
  if (state.phase === 'finished') {
    const ranks = slamRanks(room);
    for (const player of room.players.values()) player.score = ranks.has(player.id) ? room.players.size + 1 - ranks.get(player.id) : 0;
    room.ceremony ??= {starts:Date.now(), skipped:false};
    room.awards = [];
  } else for (const player of room.players.values()) player.score = counts.get(player.id) ?? 0;
  armSlam(room, publish);
  publish(room);
}

/** Arm the single timer for the stored deadline. Safe to call repeatedly and after a restore. */
export function armSlam(room, publish) {
  clearTimeout(room.slamTimer);
  room.slamTimer = undefined;
  if (!liveSlam(room) || room.slam.phase === 'finished' || !Number.isFinite(room.slam.deadline)) return;
  const game = room.game;
  room.slamTimer = setTimeout(() => {
    room.slamTimer = undefined;
    if (room.game !== game || !liveSlam(room)) return;
    tickSlam(room, publish);
  }, Math.max(0, room.slam.deadline - Date.now()) + 5);
  room.slamTimer.unref?.();
}

/** Move the match on to now: expired deadlines, or a step everyone present has finished (presence changes too). */
export function tickSlam(room, publish, now = Date.now()) {
  if (!liveSlam(room)) return false;
  const before = room.slam;
  // Stables: a member going away can settle a vote; at the step's end every stable with votes plays its leader.
  if (room.slamStables && room.slam.phase !== 'finished') {
    playStables(room, now);
    if (Number.isFinite(room.slam.deadline) && room.slam.deadline <= now) playStables(room, now, {all:true});
  }
  const {state, changed} = slam.advance(room.slam, now, deps(room, now));
  if (!changed && room.slam === before) { if (!room.slamTimer) armSlam(room, publish); return false; }
  room.slam = state;
  settle(room, publish);
  return true;
}

// ---------- Stables: members' votes become one command per stable ----------

/** This step's ballots (reset at each bout's each step). */
function ballots(room) {
  const state = room.slam;
  const step = state.boutId + ':' + state.phase;
  if (room.slamStables.votes?.step !== step) room.slamStables.votes = {step, bySeat:{}};
  return room.slamStables.votes;
}
const ballotFor = (room, seatId) => ballots(room).bySeat[seatId] ??= [];
/** What a stable may vote on now: the engine's own view of that player. */
function seatCan(state, seatId) {
  const me = slam.publicView(state, seatId).me ?? {};
  return me.canAnswer ? 'answer' : me.canChoose ? 'choose' : me.canSignature ? 'signature' : null;
}
const counted = (room, seat, votes, now) => seat.members.filter(id => votes.some(vote => vote.voterId === id) || here(room, keyFor(room, id), now)).length;
/** A bell answer waits for every counted member (it uses their average time); a stat or a Signature settles on a majority. */
const isSettled = (kind, votes, count) => kind === 'answer' ? votes.length > 0 && votes.length >= Math.max(1, count) : settled(votes, count);

function playBallot(room, seat, kind, votes, now) {
  const state = room.slam;
  // At the end of a step the clock has run out: the stable's choice is made just inside it.
  const at = Number.isFinite(state.deadline) && state.deadline <= now ? state.deadline - 1 : now;
  const extra = kind === 'answer' ? {answerAt:Math.round(votes.reduce((sum, vote) => sum + vote.at, 0) / votes.length)} : {};
  for (const option of ranked(votes, captainOf(seat))) {
    const command = {gameId:state.gameId, boutId:state.boutId, actionId:`stable-${seat.id}-${state.boutId}-${kind}`, ...option.vote.fields};
    const result = slam.act(room.slam, {role:'player', playerId:seat.id}, command, {...deps(room, at), ...extra});
    if (result.ok && !result.duplicate) { room.slam = result.state; return true; }
  }
  return false;
}

/** Play every stable whose vote has settled (or, with `all`, that has any vote). True when the match moved. */
function playStables(room, now, {all = false} = {}) {
  let changed = false;
  for (let guard = 0; guard < 24 && room.slam.phase !== 'finished'; guard++) {
    let played = false;
    for (const seat of room.slamStables.seats) {
      const kind = seatCan(room.slam, seat.id);
      if (!kind) continue;
      const votes = ballotFor(room, seat.id);
      if (!votes.length || !(all || isSettled(kind, votes, counted(room, seat, votes, now)))) continue;
      if (playBallot(room, seat, kind, votes, now)) { played = true; break; }
    }
    if (!played) break;
    changed = true;
  }
  return changed;
}

function voteSlam(room, key, body, publish, now) {
  const person = room.players.get(key);
  const seat = seatOfPerson(room, person.id);
  if (!seat) return [403, 'You are watching this match.'];
  const state = room.slam;
  if (body.gameId !== state.gameId || body.boutId !== state.boutId) return [409, 'This bout has moved on.'];
  const actor = {role:'player', playerId:seat.id};
  const command = {gameId:body.gameId, boutId:body.boutId, actionId:body.actionId, type:body.type,
    ...(body.type === 'answer' && {choice:body.choice}), ...(body.type === 'choose' && {stat:body.stat}),
    ...(body.type === 'signature' && {use:body.use}), ...(body.type === 'peek' && {targetId:body.targetId})};
  // Curious Cat's peek is not a vote: the first member to tap it peeks for the stable (every member sees the card).
  if (body.type === 'peek') {
    const result = slam.act(state, actor, command, deps(room, now));
    if (!result.ok) return [statusFor(result.error.code), result.error.message];
    if (!result.duplicate) { room.slam = result.state; settle(room, publish); }
    return [204];
  }
  const votes = ballotFor(room, seat.id);
  const mine = votes.find(vote => vote.voterId === person.id);
  if (mine) return mine.actionId === body.actionId ? [204] : [409, 'Your vote is in.'];
  const trial = slam.act(state, actor, command, deps(room, now));
  if (!trial.ok || trial.duplicate) return trial.ok ? [409, 'That choice was already made.'] : [statusFor(trial.error.code), trial.error.message];
  const {gameId, boutId, actionId, ...fields} = command;
  votes.push({voterId:person.id, actionId, key:JSON.stringify(fields), fields, at:now});
  if (playStables(room, now)) settle(room, publish);
  else { armSlam(room, publish); publish(room); }
  return [204];
}

export function startSlam(room, publish, {trustedRandomInt = randomInt, gameId = 'slam-' + randomUUID(), now = Date.now()} = {}) {
  if (room.mode !== 'slamdeck' || room.playStyle !== 'individual' || room.players.size < slam.MIN_PLAYERS || room.players.size > MAX_PEOPLE) {
    throw new TypeError(`Turnbuckle Tussle needs 2–${MAX_PEOPLE} individual players.`);
  }
  room.slamQuestions = questionPool(room);
  if (!room.slamQuestions.length) throw new Error('No bell questions are available at this difficulty.');
  const people = [...room.players.values()].map(({id, name}) => ({id, name}));
  // Nine or more: eight stables drawn at random, each one pile in the engine.
  const seats = needsStables(people.length) ? drawStables(people, {draw:trustedRandomInt}) : null;
  room.slamStables = seats ? {seats, votes:null} : undefined;
  room.slam = slam.createGame({gameId, players:seats ? seats.map(seat => ({id:seat.id, name:seat.name})) : people,
    match:room.slamMatch ?? 'timed', bell:room.slamBell ?? 'standard', timeScale}, {randomInt:trustedRandomInt, now});
  room.ceremony = undefined;
  settle(room, publish);
}

/** Called with the authenticated x-game-key, never an actor sent in the body. */
export function submitSlam(room, key, body, publish, now = Date.now()) {
  if (!room.players.has(key)) return [403, 'Join Turnbuckle Tussle as a player to take part.'];
  if (!liveSlam(room) || body?.game !== room.game) return [409, 'This match has moved on.'];
  if (!['answer', 'choose', 'peek', 'signature'].includes(body?.type)) return [400, 'Choose one of the actions on your controller.'];
  if (room.slamStables) return voteSlam(room, key, body, publish, now);
  // Server receipt time is the answer time (the brief's photo finish is measured here, never on the phone).
  const result = slam.act(room.slam, {role:'player', playerId:room.players.get(key).id}, body, deps(room, now));
  if (!result.ok) return [statusFor(result.error.code), result.error.message];
  if (result.duplicate) return [204];
  room.slam = result.state;
  settle(room, publish);
  return [204];
}

// The TV host withdraws a player who has been away for a while (longAway); the captain may do the same
// only while the TV itself is gone, as with Bank's and the card tables' covered steps.
const mayWithdraw = (room, key) => key === room.host || captainCovers(room, key);

export function withdrawSlam(room, key, body, publish, now = Date.now()) {
  if (!mayWithdraw(room, key)) return [403, 'Only the TV host can withdraw an away player.'];
  if (!liveSlam(room) || body?.game !== room.game) return [409, 'This match has moved on.'];
  if (body?.confirm !== true) return [400, 'Confirm before withdrawing a player.'];
  // A stable's shared pile is withdrawn only when every member has been away for a while.
  const members = room.slamStables ? room.slamStables.seats.find(seat => seat.id === body?.playerId)?.members ?? [] : [body?.playerId];
  const targets = members.map(id => keyFor(room, id));
  if (!targets.length || targets.some(target => !target || !longAway(room, target, now))) return [409, 'Only a player who has been away for a while can be withdrawn.'];
  const result = slam.act(room.slam, {role:'host'}, {...body, type:'withdraw'}, deps(room, now));
  if (!result.ok) return [statusFor(result.error.code), result.error.message];
  if (result.duplicate) return [204];
  room.slam = result.state;
  settle(room, publish);
  return [204];
}

export function publicSlam(room, key, now = Date.now()) {
  if (!liveSlam(room) || room.waiting.has(key) || key !== room.host && !room.players.has(key)) return undefined;
  const person = room.players.get(key);
  const stables = room.slamStables;
  const seat = person && stables ? seatOfPerson(room, person.id) : null;
  const view = slam.publicView(room.slam, seat?.id ?? person?.id);
  const roster = new Map([...room.players].map(([playerKey, player]) => [player.id, {player, playerKey}]));
  const canWithdraw = mayWithdraw(room, key) && room.slam.phase !== 'finished';
  if (stables) {
    // A stable is away (and may be withdrawn) only when every member is; how many have voted is public, a vote is not.
    const open = ballots(room);
    const member = id => {
      const entry = roster.get(id);
      return {id, name:entry?.player.name ?? 'A player', away:entry ? !isConnected(room, entry.playerKey, now) : true,
        computer:Boolean(entry && isComputerKey(entry.playerKey)), long:entry ? longAway(room, entry.playerKey, now) : true};
    };
    view.stables = stables.seats.map(item => {
      const kind = seatCan(room.slam, item.id);
      const votes = kind ? open.bySeat[item.id] ?? [] : [];
      return {id:item.id, name:item.name, colour:item.colour, members:item.members.map(member).map(({long, ...rest}) => rest),
        voting:Boolean(kind), voted:votes.length, counted:counted(room, item, votes, now)};
    });
    view.players = view.players.map(entry => {
      const members = stables.seats.find(item => item.id === entry.id)?.members.map(member) ?? [];
      return {...entry, away:members.every(item => item.away), stable:true, colour:stables.seats.find(item => item.id === entry.id)?.colour,
        ...(canWithdraw && !entry.withdrawn && members.length && members.every(item => item.long) && {canWithdraw:true})};
    });
    if (view.me && seat) {
      const mine = (open.bySeat[seat.id] ?? []).find(vote => vote.voterId === person.id);
      const ballot = view.stables.find(item => item.id === seat.id);
      // Only this phone's own vote, never a stablemate's.
      view.me.stable = {id:seat.id, name:seat.name, colour:seat.colour, personId:person.id, memberIds:[...seat.members], captain:captainOf(seat) === person.id,
        vote:mine ? {...mine.fields} : null, voted:ballot.voted, counted:ballot.counted};
      if (mine) Object.assign(view.me, {canAnswer:false, canChoose:false, canSignature:false});
    }
  } else {
    view.players = view.players.map(entry => {
      const item = roster.get(entry.id);
      const away = item ? !isConnected(room, item.playerKey, now) : true;
      return {...entry, away, ...(item?.player.avatar && {avatar:item.player.avatar}),
        ...(canWithdraw && !entry.withdrawn && item && longAway(room, item.playerKey, now) && {canWithdraw:true})};
    });
  }
  return {...view, serverNow:now, canWithdraw};
}

/**
 * What this player's phone may do now (for the computer players): 'answer', 'choose' or 'signature', or null. In
 * stables it is the stable's step, and null once this member has voted.
 */
export function slamStepFor(room, key, now = Date.now()) {
  if (!liveSlam(room) || room.slam.phase === 'finished') return null;
  const me = publicSlam(room, key, now)?.me;
  return me?.canAnswer ? 'answer' : me?.canChoose ? 'choose' : me?.canSignature ? 'signature' : null;
}

/** Finishing places by public player id (in stables, every member takes the stable's place). */
export function slamRanks(room) {
  if (!liveSlam(room) || room.slam.phase !== 'finished') return new Map();
  const ranks = new Map(slam.ranks(room.slam).map(row => [row.id, row.rank]));
  if (!room.slamStables) return ranks;
  const out = new Map();
  for (const seat of room.slamStables.seats) if (ranks.has(seat.id)) for (const id of seat.members) out.set(id, ranks.get(seat.id));
  return out;
}

/** A restored room: the clock moved on by the time it was away, so give the step its remaining time back. */
export function shiftSlam(room, gap) {
  if (liveSlam(room) && Number.isFinite(room.slam.deadline)) {
    room.slam.deadline += gap;
    room.slam.phaseStarted += gap;
  }
}

export function stopSlam(room) {
  clearTimeout(room.slamTimer);
  room.slamTimer = undefined;
}

/** Next on the TV (or the captain's phone) during a bout's reveal: start the next bell now. */
export function skipSlamReveal(room, publish, now = Date.now()) {
  if (!liveSlam(room) || room.slam.phase !== 'reveal') return false;
  room.slam = {...room.slam, deadline:now};
  return tickSlam(room, publish, now);
}
