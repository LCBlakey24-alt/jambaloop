// Over the Edge (working title): answer questions to earn counters, choose one of four chutes, and let the moving
// shelf shove counters over the edge for you (owner approval, 13 December 2026; brief: docs/BRIEF_OVER_THE_EDGE_2026-12-13.md).
//
// The server owns everything that matters: the questions and answer keys, deadlines, who was right, how many counters
// each player earned, the drop order, every landing offset, the simulation, the score and the winner. Phones send
// only an answer and a chute choice. This file is the room adapter; the physics lives in public/over-the-edge/pusher.js
// and is shared with the TV, which replays a stored drop and always ends on the tray recorded here.
//
// Round by round (the brief's recommended defaults):
//  1. Everyone answers the same multiple-choice question at once. Answer speed never matters.
//  2. A correct answer earns 1 counter (2 for a level 5–6 question). The answer is revealed on the TV first.
//  3. Players with counters drop in seat order, starting one seat later each round. Each counter is its own drop:
//     choose a chute; the tray runs two full shelf cycles (longer while anything still slides) and every counter that
//     falls over the front edge in that window scores for the dropper, including counters a rival pushed close.
//     Side gutters score nobody. The gold Lighthouse token is worth 15.
//  4. The tray is frozen between drops, so network timing never moves the shelf. Landing offsets come from a seed
//     that only the server holds (never sent, logged or derivable from earlier drops).
//
// All state is plain data in room.party, so it survives the sealed room handover. The one new timer (the replay
// hold) is room.edgeTimer, listed in room-handover.js TRANSIENT and re-armed by armEdge from party.replayUntil.
import {createHmac, randomBytes} from 'node:crypto';
import {makeQuestions} from './questions.js';
import {rememberTriviaFact, triviaFactId} from './related-trivia-facts.js';
import {clockExpired, stopDeadline} from './room-clock.js';
import {captainCovers, isConnected, responseTarget} from './room-presence.js';
import {CHUTES, LANDING_SPREAD, TICK_HZ, createTray, runDrop, scoreEvents, seededRandom, trayPicture} from './public/over-the-edge/pusher.js';

export const EDGE_LENGTHS = Object.freeze([6, 10, 15]);
export const EDGE_DEFAULT_LENGTH = 10;
// A drop on the TV: the counter rides down its chute, the window plays in real time, then the tally holds a moment.
export const EDGE_LEAD_MS = 900;
export const EDGE_HOLD_MS = 1800;
const replayScale = () => {
  const value = Number(process.env.EDGE_REPLAY_SCALE);
  return Number.isFinite(value) && value > 0 && value <= 1 ? value : 1;
};
const RECEIPT_LIMIT = 64;
const seatColours = ['#f26b5b', '#f2b33d', '#3fb8a7', '#6f8cf0', '#c77dde', '#8fcf5a', '#ef8fb8', '#5ccbe6', '#e0a96d', '#a3a9ff', '#ff9f68', '#7fd6b0'];

/** Counters a correct answer earns: two for a level 5–6 question, one otherwise. */
export const countersFor = question => (question?.difficulty ?? 0) >= 5 ? 2 : 1;

const hmac = (seed, label) => createHmac('sha256', seed).update(label).digest();

/** The landing point of drop number `index` down `chute`: its nominal point plus an offset only the seed decides. */
export function landingFor(seed, index, chute) {
  const bytes = hmac(seed, 'drop:' + index);
  // Whole eighths, so every landing point is an exact binary fraction.
  const offset = word => Math.round(((word / 65535) * 2 - 1) * LANDING_SPREAD * 8) / 8;
  return {x: chute.x + offset(bytes.readUInt16BE(0)), y: chute.y + offset(bytes.readUInt16BE(2))};
}

const isEdge = room => room.mode === 'edge' && room.party?.type === 'edge';
const controls = (room, key) => key === room.host || Boolean(room.captain && key === room.captain);
const nameOf = (room, key) => room.players.get(key)?.name ?? 'A player';

function nextQuestion(room) {
  const party = room.party;
  party.question = party.questions[room.index];
  party.answers = new Map();
  if (party.question) rememberTriviaFact(room.seen, party.question.prompt);
}

/** Start a game: questions, the seats, the starting tray and the private seed. */
export function startEdge(room, publish, {seed = randomBytes(16).toString('hex')} = {}) {
  stopDeadline(room);
  const length = EDGE_LENGTHS.includes(room.count) ? room.count : EDGE_DEFAULT_LENGTH;
  // The shared selector: unseen first, then the oldest repeat, never outside the chosen difficulty band.
  const questions = makeQuestions(room.category ?? 'mixed', length, room.seen, 'choice', room.includeChristmas, 'standard', room.questionDifficulty ?? 'mixed');
  const seats = [...room.players.keys()];
  const trayRandom = seededRandom(hmac(seed, 'tray').readUInt32BE(0));
  room.party = {
    type: 'edge', seed, seats, questions, question: undefined, answers: new Map(),
    colours: new Map(seats.map((key, index) => [key, seatColours[index % seatColours.length]])),
    tray: createTray(trayRandom), dropIndex: 0, receipts: new Map(),
    earned: new Map(), carry: new Map(), order: [], turn: 0, loadedTurn: -1, pending: 0, deferred: new Set(),
    stats: new Map(seats.map(key => [key, {correct: 0, answered: 0, dropped: 0, fell: 0, lighthouse: false}])),
    last: undefined, replayUntil: 0, replayStarted: 0, lighthouse: undefined, roundResults: undefined,
  };
  room.count = questions.length;
  room.index = 0;
  for (const player of room.players.values()) player.score = 0;
  if (!questions.length) return finish(room, publish);
  openQuestion(room, publish);
}

function openQuestion(room, publish) {
  nextQuestion(room);
  room.party.roundResults = undefined;
  room.party.order = [];
  room.party.last = undefined;
  room.phase = 'edge-question';
  room.opened = Date.now();
  room.ends = 0; // the optional answer timer is armed by syncPartyTimer (phaseTimers.answer)
  publish(room);
}

function closeQuestion(room, publish) {
  const party = room.party;
  if (room.phase !== 'edge-question') return;
  stopDeadline(room);
  room.ends = 0;
  const question = party.question;
  const earned = new Map();
  const results = [];
  for (const key of party.seats) {
    if (!room.players.has(key)) continue;
    const choice = party.answers.get(key);
    const stats = party.stats.get(key);
    const right = choice !== undefined && choice === question.correct;
    if (choice !== undefined) stats.answered++;
    if (right) { stats.correct++; room.players.get(key).wins = stats.correct; }
    const carried = party.carry.get(key) ?? 0;
    const counters = (right ? countersFor(question) : 0) + carried;
    if (counters) earned.set(key, counters);
    results.push({key, answered: choice !== undefined, right, carried, counters});
  }
  party.carry = new Map();
  party.earned = earned;
  party.roundResults = results;
  // Seat order, starting one seat later each round, so early and late drops even out over a rotation.
  const start = party.seats.length ? room.index % party.seats.length : 0;
  const rotated = [...party.seats.slice(start), ...party.seats.slice(0, start)];
  party.order = rotated.filter(key => earned.has(key));
  party.turn = 0;
  party.loadedTurn = -1;
  party.pending = 0;
  party.deferred = new Set();
  room.phase = 'edge-reveal';
  publish(room);
}

function finish(room, publish) {
  stopDeadline(room);
  clearTimeout(room.edgeTimer);
  room.edgeTimer = undefined;
  room.ends = 0;
  room.phase = 'finished';
  room.ceremony = {starts: Date.now(), skipped: false};
  room.awards = [];
  publish(room);
}

// The next player (or the same player's next counter) to drop, or the next question when the round is done.
function nextDrop(room, publish) {
  const party = room.party;
  while (party.turn < party.order.length) {
    const key = party.order[party.turn];
    if (party.loadedTurn !== party.turn) { party.loadedTurn = party.turn; party.pending = party.earned.get(key) ?? 0; }
    if (party.pending > 0 && room.players.has(key)) { room.phase = 'edge-drop'; publish(room); return; }
    party.turn++;
  }
  party.pending = 0;
  if (room.index + 1 >= room.count) return finish(room, publish);
  room.index++;
  openQuestion(room, publish);
}

/** Moves the game on after a drop's replay has played (or straight away when the host skips it). */
export function finishReplay(room, publish) {
  if (!isEdge(room) || room.phase !== 'edge-watch') return;
  clearTimeout(room.edgeTimer);
  room.edgeTimer = undefined;
  room.party.replayUntil = 0;
  nextDrop(room, publish);
}

/** (Re-)arm the replay hold from its stored wall-clock end: after a drop, and after a sealed handover. */
export function armEdge(room, publish, now = Date.now()) {
  clearTimeout(room.edgeTimer);
  room.edgeTimer = undefined;
  if (!isEdge(room) || room.phase !== 'edge-watch' || !room.party.replayUntil) return;
  room.edgeTimer = setTimeout(() => finishReplay(room, publish), Math.max(0, room.party.replayUntil - now));
  room.edgeTimer.unref?.();
}

function drop(room, key, chuteId, now = Date.now()) {
  const party = room.party;
  const chute = CHUTES.find(entry => entry.id === chuteId);
  const index = party.dropIndex;
  const landing = landingFor(party.seed, index, chute);
  const before = party.tray;
  const {tray, events, ticks} = runDrop(before, landing);
  const score = scoreEvents(events);
  const player = room.players.get(key);
  player.score += score.points;
  const stats = party.stats.get(key);
  stats.dropped++;
  stats.fell += score.counters;
  if (score.lighthouse) { stats.lighthouse = true; party.lighthouse = {key, round: room.index}; }
  party.tray = tray;
  party.dropIndex++;
  party.pending--;
  const lead = EDGE_LEAD_MS * replayScale();
  const run = ticks * 1000 / TICK_HZ * replayScale();
  party.replayStarted = now;
  party.replayUntil = now + lead + run + EDGE_HOLD_MS * replayScale();
  party.last = {key, chute: chute.id, index, landing, before, ticks, lead, run,
    gutters: events.filter(event => event.where === 'gutter').length, ...score};
  room.phase = 'edge-watch';
}

/** Phone actions: 'answer' {option} and 'drop' {chute, dropId, drop}; TV host: 'later'. */
export function submitEdge(room, key, data, publish) {
  if (!isEdge(room)) return [409, 'This game has moved on.'];
  if (data?.game !== room.game) return [409, 'This game has moved on.'];
  const party = room.party;
  if (data.action === 'later') return dropLater(room, key, data, publish);
  if (!room.players.has(key)) return [403, 'Join as a player to play.'];
  if (data.action === 'answer') {
    if (room.phase !== 'edge-question' || data.index !== room.index) return [409, 'That question has closed.'];
    if (!party.seats.includes(key)) return [403, 'You joined after this game started. Play the next one.'];
    if (!Number.isInteger(data.option) || data.option < 0 || data.option >= party.question.options.length) return [400, 'Choose one of the answers.'];
    // One answer per question: a retry or a second tap keeps the first.
    if (!party.answers.has(key)) party.answers.set(key, data.option);
    if (!edgeReady(room, publish)) publish(room, true);
    return [204];
  }
  if (data.action === 'drop') {
    if (typeof data.dropId !== 'string' || !/^[\w-]{6,64}$/.test(data.dropId)) return [400, 'This drop could not be read. Try again.'];
    // A retried drop (the same receipt) returns the stored result and never drops twice.
    const receipt = party.receipts.get(data.dropId);
    if (receipt) return receipt.key === key ? [204] : [409, 'This drop belongs to another player.'];
    if (room.phase !== 'edge-drop') return [409, 'Wait for your turn to drop.'];
    if (party.order[party.turn] !== key) return [403, 'It is another player’s drop.'];
    if (data.drop !== party.dropIndex) return [409, 'This drop has already happened.'];
    if (!CHUTES.some(chute => chute.id === data.chute)) return [400, 'Choose chute 1, 2, 3 or 4.'];
    if (party.pending < 1) return [409, 'You have no counters left to drop this round.'];
    drop(room, key, data.chute);
    party.receipts.set(data.dropId, {key, index: party.dropIndex - 1});
    while (party.receipts.size > RECEIPT_LIMIT) party.receipts.delete(party.receipts.keys().next().value);
    armEdge(room, publish);
    publish(room);
    return [204];
  }
  return [409, 'This action is no longer available.'];
}

// An away dropper (past the reconnect grace): the TV host, or the captain while the TV is gone, moves their drop to
// the end of this round. If they are still away when it comes round again, their counters are kept for next round.
function dropLater(room, key, data, publish) {
  const party = room.party;
  if (key !== room.host && !captainCovers(room, key)) return [403, 'Only the TV host can move an away player’s drop.'];
  if (room.phase !== 'edge-drop' || data.drop !== party.dropIndex || data.index !== room.index) return [409, 'This drop has moved on.'];
  const dropper = party.order[party.turn];
  if (isConnected(room, dropper)) return [409, nameOf(room, dropper) + '’s phone is connected or has only just gone. Wait for them to drop.'];
  const remaining = party.pending;
  if (!party.deferred.has(dropper) && party.turn < party.order.length - 1) {
    party.deferred.add(dropper);
    party.order.splice(party.turn, 1);
    party.order.push(dropper);
    party.earned.set(dropper, remaining);
    party.loadedTurn = -1;
  } else {
    // Kept, not lost: the counters wait for the next round (unused at the end of the game).
    party.carry.set(dropper, (party.carry.get(dropper) ?? 0) + remaining);
    party.earned.set(dropper, 0);
    party.turn++;
  }
  nextDrop(room, publish);
  return [204];
}

/** Everyone who can answer has answered: close the question. */
export function edgeReady(room, publish) {
  if (!isEdge(room) || room.phase !== 'edge-question') return false;
  const answers = room.party.answers;
  const target = responseTarget(room, answers);
  if (!answers.size || answers.size < target) return false;
  closeQuestion(room, publish);
  return true;
}

/** The host or captain's Next button. */
export function advanceEdge(room, publish) {
  if (!isEdge(room)) return;
  if (room.phase === 'edge-question') return closeQuestion(room, publish);
  if (room.phase === 'edge-reveal') { room.party.turn = 0; room.party.loadedTurn = -1; return nextDrop(room, publish); }
  if (room.phase === 'edge-watch') return finishReplay(room, publish);
}

/** The optional answer timer ran out. */
export function expireEdge(room, publish) {
  if (isEdge(room) && room.phase === 'edge-question' && clockExpired(room)) closeQuestion(room, publish);
}

export const edgeAdvanceRefusal = room => isEdge(room) && room.phase === 'edge-drop'
  ? 'Waiting for the dropper to choose a chute. If their phone has gone, use “Let them drop later” on the TV.' : undefined;

/** Players who answered at least one question: the only ones placed or given Game Night stars. */
export function edgeEntrants(room) {
  if (!isEdge(room)) return undefined;
  return new Set([...room.party.stats].filter(([, stats]) => stats.answered > 0).map(([key]) => room.players.get(key)?.id).filter(Boolean));
}

function seat(room, key) {
  const player = room.players.get(key);
  const stats = room.party.stats.get(key) ?? {};
  return {id: player?.id, name: player?.name ?? 'Player', avatar: player?.avatar, colour: room.party.colours.get(key),
    points: player?.score ?? 0, dropped: stats.dropped ?? 0, fell: stats.fell ?? 0, rightAnswers: stats.correct ?? 0,
    lighthouse: stats.lighthouse || undefined, connected: isConnected(room, key)};
}

/**
 * What one screen may see. The answer key arrives only at the reveal; the seed never leaves the server. The TV
 * gets the exact tray (and the tray before the current drop) to replay; phones get a rounded picture.
 */
export function publicEdge(room, key) {
  if (!isEdge(room)) return undefined;
  const party = room.party;
  const host = key === room.host;
  const question = party.question;
  const asking = room.phase === 'edge-question';
  const revealed = ['edge-reveal', 'edge-drop', 'edge-watch'].includes(room.phase) || (room.phase === 'finished' && party.roundResults);
  const dropperKey = ['edge-drop', 'edge-watch'].includes(room.phase) ? (room.phase === 'edge-watch' ? party.last?.key : party.order[party.turn]) : undefined;
  const last = party.last;
  const seats = party.seats.filter(seatKey => room.players.has(seatKey));
  const view = {
    type: 'edge', round: room.index, rounds: room.count, step: party.dropIndex, drop: party.dropIndex,
    chutes: CHUTES.map(({id, symbol, shape, colour, name}) => ({id, symbol, shape, colour, name})),
    question: question && (asking || revealed) ? {prompt: question.prompt, options: question.options, category: question.category,
      difficulty: question.difficulty, historyId: triviaFactId(question.prompt), counters: countersFor(question)} : undefined,
    correct: revealed && question ? question.correct : undefined,
    selected: party.answers.has(key) ? party.answers.get(key) : undefined,
    answered: asking ? party.answers.size : undefined,
    responseTarget: asking ? responseTarget(room, party.answers) : undefined,
    canAnswer: asking && party.seats.includes(key) && !party.answers.has(key),
    results: revealed && party.roundResults ? party.roundResults.filter(row => room.players.has(row.key)).map(row => ({
      ...seat(room, row.key), answered: row.answered, right: row.right, carried: row.carried || undefined, counters: row.counters})) : undefined,
    order: ['edge-reveal', 'edge-drop', 'edge-watch'].includes(room.phase) ? party.order.map((orderKey, index) => ({...seat(room, orderKey),
      counters: party.earned.get(orderKey) ?? 0, done: index < party.turn, current: index === party.turn, deferred: party.deferred.has(orderKey) || undefined})) : undefined,
    dropper: dropperKey ? {...seat(room, dropperKey), pending: party.pending} : undefined,
    yourDrop: room.phase === 'edge-drop' && dropperKey === key,
    yourCounters: room.phase === 'edge-drop' && dropperKey === key ? party.pending : party.earned.get(key) ?? 0,
    canLater: room.phase === 'edge-drop' && (host || captainCovers(room, key)) && dropperKey !== undefined && !isConnected(room, dropperKey),
    laterKeeps: room.phase === 'edge-drop' && dropperKey !== undefined && (party.deferred.has(dropperKey) || party.turn >= party.order.length - 1),
    picture: trayPicture(party.tray),
    replay: last && room.phase === 'edge-watch' ? {
      dropper: seat(room, last.key), chute: last.chute, index: last.index, ticks: last.ticks, landing: last.landing,
      startedIn: Math.max(0, party.replayStarted - Date.now()), elapsed: Math.max(0, Date.now() - party.replayStarted),
      lead: last.lead, run: last.run, endsIn: Math.max(0, party.replayUntil - Date.now()),
      points: last.points, counters: last.counters, gutters: last.gutters, lighthouse: last.lighthouse,
      // The TV re-runs the shared simulation from the tray before the drop; phones never need it.
      before: host ? last.before : undefined,
    } : undefined,
    lastDrop: last && room.phase !== 'edge-watch' ? {dropper: seat(room, last.key), chute: last.chute, points: last.points, counters: last.counters,
      gutters: last.gutters, lighthouse: last.lighthouse} : undefined,
    tray: host ? party.tray : undefined,
    lighthouse: party.lighthouse ? {by: seat(room, party.lighthouse.key), round: party.lighthouse.round + 1} : undefined,
    scores: seats.map(seatKey => seat(room, seatKey)).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name)),
    you: party.seats.includes(key) ? seat(room, key) : undefined,
    canAdvance: controls(room, key) || captainCovers(room, key),
  };
  if (room.phase === 'finished') {
    const entrants = edgeEntrants(room);
    const placed = view.scores.filter(row => entrants.has(row.id));
    const best = placed.length ? placed[0].points : undefined;
    view.winners = placed.filter(row => row.points === best).map(row => row.id);
    view.watching = view.scores.filter(row => !entrants.has(row.id)).map(row => row.id);
  }
  return view;
}
