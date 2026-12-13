// Authenticated room adapter for Turnbuckle Tussle. Piles, the bell question's answer key, answers and
// Signature choices stay in room.slam on the server; publicSlam is the only client projection.
// The one timer (room.slamTimer) is process-only: room-handover.js lists it as TRANSIENT and
// server.js re-arms it from the stored deadline in resumeTimers.
import {randomInt, randomUUID} from 'node:crypto';
import * as slam from './slam-deck-game.js';
import {makeRaceQuestions} from './questions.js';
import {rememberTriviaFact} from './related-trivia-facts.js';
import {captainCovers, isConnected, longAway} from './room-presence.js';

export const slamMatches = slam.MATCHES;
export const slamBells = slam.BELLS;
const liveSlam = room => room.mode === 'slamdeck' && Boolean(room.slam);
const statusFor = code => code === 'FORBIDDEN' || code === 'NOT_CHOOSER' ? 403
  : ['INVALID_ACTION', 'INVALID_CHOICE', 'INVALID_STAT', 'INVALID_TARGET'].includes(code) ? 400 : 409;
const keyFor = (room, id) => [...room.players].find(([, player]) => player.id === id)?.[0];
// Browser checks only: shorten every bout step. Never set in production.
const timeScale = Math.min(1, Math.max(0.05, Number(process.env.SLAM_TIME_SCALE) || 1));
const present = room => new Set([...room.players].filter(([key]) => isConnected(room, key)).map(([, player]) => player.id));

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
  if (state.phase === 'finished') {
    const ranks = new Map(slam.ranks(state).map(row => [row.id, row.rank]));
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
  const {state, changed} = slam.advance(room.slam, now, deps(room, now));
  if (!changed) { if (!room.slamTimer) armSlam(room, publish); return false; }
  room.slam = state;
  settle(room, publish);
  return true;
}

export function startSlam(room, publish, {trustedRandomInt = randomInt, gameId = 'slam-' + randomUUID(), now = Date.now()} = {}) {
  if (room.mode !== 'slamdeck' || room.playStyle !== 'individual' || room.players.size < slam.MIN_PLAYERS || room.players.size > slam.MAX_PLAYERS) {
    throw new TypeError('Turnbuckle Tussle needs 2–8 individual players.');
  }
  room.slamQuestions = questionPool(room);
  if (!room.slamQuestions.length) throw new Error('No bell questions are available at this difficulty.');
  room.slam = slam.createGame({gameId, players:[...room.players.values()].map(({id, name}) => ({id, name})),
    match:room.slamMatch ?? 'timed', bell:room.slamBell ?? 'standard', timeScale}, {randomInt:trustedRandomInt, now});
  room.ceremony = undefined;
  settle(room, publish);
}

/** Called with the authenticated x-game-key, never an actor sent in the body. */
export function submitSlam(room, key, body, publish, now = Date.now()) {
  if (!room.players.has(key)) return [403, 'Join Turnbuckle Tussle as a player to take part.'];
  if (!liveSlam(room) || body?.game !== room.game) return [409, 'This match has moved on.'];
  if (!['answer', 'choose', 'peek', 'signature'].includes(body?.type)) return [400, 'Choose one of the actions on your controller.'];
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
  const target = keyFor(room, body?.playerId);
  if (!target || !longAway(room, target, now)) return [409, 'Only a player who has been away for a while can be withdrawn.'];
  const result = slam.act(room.slam, {role:'host'}, {...body, type:'withdraw'}, deps(room, now));
  if (!result.ok) return [statusFor(result.error.code), result.error.message];
  if (result.duplicate) return [204];
  room.slam = result.state;
  settle(room, publish);
  return [204];
}

export function publicSlam(room, key, now = Date.now()) {
  if (!liveSlam(room) || room.waiting.has(key) || key !== room.host && !room.players.has(key)) return undefined;
  const view = slam.publicView(room.slam, room.players.get(key)?.id);
  const roster = new Map([...room.players].map(([playerKey, player]) => [player.id, {player, playerKey}]));
  const canWithdraw = mayWithdraw(room, key) && room.slam.phase !== 'finished';
  view.players = view.players.map(seat => {
    const entry = roster.get(seat.id);
    const away = entry ? !isConnected(room, entry.playerKey, now) : true;
    return {...seat, away, ...(entry?.player.avatar && {avatar:entry.player.avatar}),
      ...(canWithdraw && !seat.withdrawn && entry && longAway(room, entry.playerKey, now) && {canWithdraw:true})};
  });
  return {...view, serverNow:now, canWithdraw};
}

export function slamRanks(room) {
  if (!liveSlam(room) || room.slam.phase !== 'finished') return new Map();
  return new Map(slam.ranks(room.slam).map(row => [row.id, row.rank]));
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
