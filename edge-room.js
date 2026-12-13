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
//
// The drop timer (13 December 2026, second pass): a dropper who is connected but idle cannot hold the game. Each
// drop opens the room's shared clock (room.ends, default 20 seconds, the "Drop timer" phase setting), so it shows on
// the TV and phones, pauses with the room's Pause button, survives a handover (reviveRoom shifts room.ends and
// resumeTimers re-arms room.deadline) and is reset for every counter. When it runs out the server drops for them
// down the chute they (or their team) used last, or chute 2 at first. If their phone has gone (past the reconnect
// grace) the brief's away rule applies instead: their drop moves to the end of the round, then their counters are
// kept for the next round.
//
// Teams (the brief's 9+ setting; host-selectable as the Teams play style with 2–4 teams): every member answers on
// their own phone. A team earns 1 counter when at least half of its members who were here answered right, and 2
// when all of them did (doubled at levels 5–6), so a bigger team has no advantage. Teams drop in rotating order;
// within a team the dropper rotates one member per counter, skipping phones that are away. Points belong to the
// team: every member's score is the team's points, and room.teams[].score carries it for placings.
import {createHmac, randomBytes} from 'node:crypto';
import {makeQuestions} from './questions.js';
import {rememberTriviaFact, triviaFactId} from './related-trivia-facts.js';
import {clockExpired, stopDeadline, watchDeadline} from './room-clock.js';
import {captainCovers, isConnected, responseTarget} from './room-presence.js';
import {phaseSeconds} from './public/play-controls.js';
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
// The drop timer's default is the phase setting's (public/play-controls.js, 20 s); EDGE_DROP_SCALE shortens it for tests.
const dropScale = () => {
  const value = Number(process.env.EDGE_DROP_SCALE);
  return Number.isFinite(value) && value > 0 && value <= 1 ? value : 1;
};
/** The chute a timed-out drop uses when the dropper (or their team) has not dropped yet this game. */
export const EDGE_DEFAULT_CHUTE = 2;
const TEAM = 'team:';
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
// A "unit" drops and scores: a player's key, or 'team:<id>' in Teams.
const squadOf = (party, unit) => party.squads?.find(squad => TEAM + squad.id === unit);
const unitOf = (party, key) => {
  if (!party.squads) return key;
  const squad = party.squads.find(entry => entry.keys.includes(key));
  return squad ? TEAM + squad.id : undefined;
};
const membersHere = (room, squad) => squad.keys.filter(key => room.players.has(key));
const controls = (room, key) => key === room.host || Boolean(room.captain && key === room.captain);
const nameOf = (room, key) => room.players.get(key)?.name ?? 'A player';


function nextQuestion(room) {
  const party = room.party;
  party.question = party.questions[room.index];
  party.answers = new Map();
  if (party.question) rememberTriviaFact(room.seen, party.question.prompt);
}

// Teams: the groups the room assigned when the game started (public/team-play.js teamAssignments), as plain data.
function makeSquads(room, seats) {
  if (room.playStyle !== 'teams' || !Array.isArray(room.teams) || room.teams.length < 2) return undefined;
  return room.teams.map(team => ({id: team.id, name: team.name, colour: team.color,
    keys: seats.filter(key => room.players.get(key)?.team === team.id), next: 0, points: 0, dropped: 0, fell: 0, lighthouse: false}));
}

/** Start a game: questions, the seats (and teams), the starting tray and the private seed. */
export function startEdge(room, publish, {seed = randomBytes(16).toString('hex')} = {}) {
  stopDeadline(room);
  const length = EDGE_LENGTHS.includes(room.count) ? room.count : EDGE_DEFAULT_LENGTH;
  // The shared selector: unseen first, then the oldest repeat, never outside the chosen difficulty band.
  const questions = makeQuestions(room.category ?? 'mixed', length, room.seen, 'choice', room.includeChristmas, 'standard', room.questionDifficulty ?? 'mixed');
  const seats = [...room.players.keys()];
  const squads = makeSquads(room, seats);
  const trayRandom = seededRandom(hmac(seed, 'tray').readUInt32BE(0));
  const colours = new Map(seats.map((key, index) => [key, seatColours[index % seatColours.length]]));
  // In Teams every member wears the team's colour, so the dropper's chip says which team is dropping.
  if (squads) for (const squad of squads) for (const key of squad.keys) colours.set(key, squad.colour);
  room.party = {
    type: 'edge', seed, seats, squads, questions, question: undefined, answers: new Map(), colours,
    tray: createTray(trayRandom), dropIndex: 0, receipts: new Map(),
    earned: new Map(), carry: new Map(), order: [], turn: 0, loadedTurn: -1, pending: 0, deferred: new Set(), dropper: undefined,
    lastChute: new Map(),
    stats: new Map(seats.map(key => [key, {correct: 0, answered: 0, dropped: 0, fell: 0, lighthouse: false}])),
    last: undefined, replayUntil: 0, replayStarted: 0, lighthouse: undefined, roundResults: undefined, teamResults: undefined,
  };
  room.count = questions.length;
  room.index = 0;
  for (const player of room.players.values()) player.score = 0;
  if (squads) for (const team of room.teams) team.score = 0;
  if (!questions.length) return finish(room, publish);
  openQuestion(room, publish);
}

function openQuestion(room, publish) {
  nextQuestion(room);
  room.party.roundResults = undefined;
  room.party.teamResults = undefined;
  room.party.order = [];
  room.party.last = undefined;
  room.party.dropper = undefined;
  room.phase = 'edge-question';
  room.opened = Date.now();
  stopDeadline(room);
  room.ends = 0; // the optional answer timer is armed by syncPartyTimer (phaseTimers.answer)
  publish(room);
}

// Teams: at least half of the members who were here right earns 1 counter, all of them 2 (doubled at levels 5–6).
// "Here" means they answered, or their phone was connected when the question closed.
function teamCounters(room, squad, question) {
  const party = room.party;
  const here = membersHere(room, squad).filter(key => party.answers.has(key) || isConnected(room, key));
  const right = here.filter(key => party.answers.get(key) === question.correct).length;
  const share = here.length ? right / here.length : 0;
  return {here: here.length, right, counters: (share === 1 ? 2 : share * 2 >= 1 ? 1 : 0) * countersFor(question)};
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
    if (party.squads) { results.push({key, answered: choice !== undefined, right, carried: 0, counters: 0}); continue; }
    const carried = party.carry.get(key) ?? 0;
    const counters = (right ? countersFor(question) : 0) + carried;
    if (counters) earned.set(key, counters);
    results.push({key, answered: choice !== undefined, right, carried, counters});
  }
  let units = party.seats;
  if (party.squads) {
    party.teamResults = party.squads.map(squad => {
      const unit = TEAM + squad.id;
      const carried = party.carry.get(unit) ?? 0;
      const {here, right, counters: won} = teamCounters(room, squad, question);
      const counters = won + carried;
      if (counters) earned.set(unit, counters);
      return {id: squad.id, here, right, carried, counters};
    });
    units = party.squads.map(squad => TEAM + squad.id);
  }
  party.carry = new Map();
  party.earned = earned;
  party.roundResults = results;
  // Seat (or team) order, starting one later each round, so early and late drops even out over a rotation.
  const start = units.length ? room.index % units.length : 0;
  const rotated = [...units.slice(start), ...units.slice(0, start)];
  party.order = rotated.filter(unit => earned.has(unit));
  party.turn = 0;
  party.loadedTurn = -1;
  party.pending = 0;
  party.deferred = new Set();
  party.dropper = undefined;
  room.phase = 'edge-reveal';
  publish(room);
}

function finish(room, publish) {
  stopDeadline(room);
  clearTimeout(room.edgeTimer);
  room.edgeTimer = undefined;
  room.ends = 0;
  room.party.dropper = undefined;
  room.phase = 'finished';
  room.ceremony = {starts: Date.now(), skipped: false};
  room.awards = [];
  publish(room);
}

// Who drops for a unit: the player, or the team member whose turn it is (skipping phones that are away; if every
// phone is away, the member whose turn it is, so the away rules apply). Undefined when nobody is left in the room.
function chooseDropper(room, unit) {
  const party = room.party;
  const squad = squadOf(party, unit);
  if (!squad) return room.players.has(unit) ? unit : undefined;
  const size = squad.keys.length;
  let fallback;
  for (let step = 0; step < size; step++) {
    const key = squad.keys[(squad.next + step) % size];
    if (!room.players.has(key)) continue;
    if (isConnected(room, key)) return key;
    fallback ??= key;
  }
  return fallback;
}

// The drop timer: the room's shared clock, opened afresh for every counter.
function openDropClock(room, publish) {
  stopDeadline(room);
  const seconds = phaseSeconds(room, 'drop');
  room.pausedAt = 0;
  room.opened = Date.now();
  room.ends = seconds ? room.opened + Math.round(seconds * 1000 * dropScale()) : 0;
  room.clockVersion = (room.clockVersion ?? 0) + 1;
  if (room.ends) watchDeadline(room, () => expireEdge(room, publish));
}

// The next player (or the same player's next counter) to drop, or the next question when the round is done.
function nextDrop(room, publish) {
  const party = room.party;
  while (party.turn < party.order.length) {
    const unit = party.order[party.turn];
    if (party.loadedTurn !== party.turn) { party.loadedTurn = party.turn; party.pending = party.earned.get(unit) ?? 0; }
    const dropper = party.pending > 0 ? chooseDropper(room, unit) : undefined;
    if (dropper) {
      party.dropper = dropper;
      room.phase = 'edge-drop';
      openDropClock(room, publish);
      publish(room);
      return;
    }
    party.turn++;
  }
  party.pending = 0;
  party.dropper = undefined;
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

function credit(room, key, unit, points) {
  const party = room.party;
  const squad = squadOf(party, unit);
  if (!squad) { room.players.get(key).score += points; return; }
  // Team points: every member carries the team's total, and the room's team record holds it for placings.
  squad.points += points;
  for (const member of squad.keys) { const player = room.players.get(member); if (player) player.score = squad.points; }
  const team = room.teams?.find(entry => entry.id === squad.id);
  if (team) team.score = squad.points;
}

function drop(room, key, chuteId, {auto = false, now = Date.now()} = {}) {
  const party = room.party;
  const unit = party.order[party.turn];
  const squad = squadOf(party, unit);
  const chute = CHUTES.find(entry => entry.id === chuteId);
  const index = party.dropIndex;
  const landing = landingFor(party.seed, index, chute);
  const before = party.tray;
  const {tray, events, ticks} = runDrop(before, landing);
  const score = scoreEvents(events);
  stopDeadline(room);
  room.ends = 0;
  credit(room, key, unit, score.points);
  const stats = party.stats.get(key);
  stats.dropped++;
  stats.fell += score.counters;
  if (score.lighthouse) { stats.lighthouse = true; party.lighthouse = {key, round: room.index, team: squad?.id}; }
  if (squad) {
    squad.dropped++;
    squad.fell += score.counters;
    if (score.lighthouse) squad.lighthouse = true;
    // The next counter goes to the next member along.
    squad.next = (squad.keys.indexOf(key) + 1) % squad.keys.length;
  }
  party.lastChute.set(unit, chute.id);
  party.tray = tray;
  party.dropIndex++;
  party.pending--;
  party.dropper = undefined;
  const lead = EDGE_LEAD_MS * replayScale();
  const run = ticks * 1000 / TICK_HZ * replayScale();
  party.replayStarted = now;
  party.replayUntil = now + lead + run + EDGE_HOLD_MS * replayScale();
  party.last = {key, unit, chute: chute.id, index, landing, before, ticks, lead, run, auto: auto || undefined,
    gutters: events.filter(event => event.where === 'gutter').length, ...score};
  room.phase = 'edge-watch';
}

/** The chute a timed-out drop uses: the one this player (or team) used last, or chute 2. */
const autoChute = (party, unit) => party.lastChute.get(unit) ?? EDGE_DEFAULT_CHUTE;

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
    // The drop timer beat this tap: say so rather than just "wait".
    const last = party.last;
    if (last?.auto && last.key === key && data.drop === last.index) return [409, `Time ran out, so your counter dropped down chute ${last.chute} for you.`];
    if (room.phase !== 'edge-drop') return [409, 'Wait for your turn to drop.'];
    if (party.dropper !== key) return [403, party.squads && unitOf(party, key) === party.order[party.turn] ? 'It is a teammate’s turn to drop.' : 'It is another player’s drop.'];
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

// The dropper's phone has gone (past the reconnect grace). In Teams a connected teammate takes the drop. Otherwise
// their drop moves to the end of this round; if they are still away when it comes round again, their counters are
// kept for next round. Used by the host's button and by the drop timer.
function moveAwayDropper(room, publish) {
  const party = room.party;
  const unit = party.order[party.turn];
  if (party.squads) {
    const stand = chooseDropper(room, unit);
    if (stand && stand !== party.dropper && isConnected(room, stand)) {
      party.dropper = stand;
      openDropClock(room, publish);
      publish(room);
      return;
    }
  }
  const remaining = party.pending;
  if (!party.deferred.has(unit) && party.turn < party.order.length - 1) {
    party.deferred.add(unit);
    party.order.splice(party.turn, 1);
    party.order.push(unit);
    party.earned.set(unit, remaining);
    party.loadedTurn = -1;
  } else {
    // Kept, not lost: the counters wait for the next round (unused at the end of the game).
    party.carry.set(unit, (party.carry.get(unit) ?? 0) + remaining);
    party.earned.set(unit, 0);
    party.turn++;
  }
  nextDrop(room, publish);
}

// An away dropper: the TV host, or the captain while the TV is gone, acts for them.
function dropLater(room, key, data, publish) {
  const party = room.party;
  if (key !== room.host && !captainCovers(room, key)) return [403, 'Only the TV host can move an away player’s drop.'];
  if (room.phase !== 'edge-drop' || data.drop !== party.dropIndex || data.index !== room.index) return [409, 'This drop has moved on.'];
  const dropper = party.dropper;
  if (isConnected(room, dropper)) return [409, nameOf(room, dropper) + '’s phone is connected or has only just gone. Wait for them to drop.'];
  moveAwayDropper(room, publish);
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

/** A clock ran out: the optional answer timer closes the question; the drop timer drops (or applies the away rule). */
export function expireEdge(room, publish) {
  if (!isEdge(room) || !clockExpired(room)) return;
  if (room.phase === 'edge-question') return closeQuestion(room, publish);
  if (room.phase !== 'edge-drop') return;
  const party = room.party;
  const unit = party.order[party.turn];
  if (party.squads && !isConnected(room, party.dropper)) {
    const stand = chooseDropper(room, unit);
    if (stand && isConnected(room, stand)) party.dropper = stand;
  }
  if (!party.dropper || !isConnected(room, party.dropper)) return moveAwayDropper(room, publish);
  drop(room, party.dropper, autoChute(party, unit), {auto: true});
  armEdge(room, publish);
  publish(room);
}

export const edgeAdvanceRefusal = room => isEdge(room) && room.phase === 'edge-drop'
  ? (room.ends ? 'Waiting for the dropper to choose a chute. The drop timer drops for them when it runs out.'
    : 'Waiting for the dropper to choose a chute. If their phone has gone, use “Let them drop later” on the TV.') : undefined;

/** Players who answered at least one question: the only ones placed or given Game Night stars. */
export function edgeEntrants(room) {
  if (!isEdge(room)) return undefined;
  return new Set([...room.party.stats].filter(([, stats]) => stats.answered > 0).map(([key]) => room.players.get(key)?.id).filter(Boolean));
}

function seat(room, key) {
  const player = room.players.get(key);
  const stats = room.party.stats.get(key) ?? {};
  const squad = room.party.squads?.find(entry => entry.keys.includes(key));
  return {id: player?.id, name: player?.name ?? 'Player', avatar: player?.avatar, colour: room.party.colours.get(key),
    points: player?.score ?? 0, dropped: stats.dropped ?? 0, fell: stats.fell ?? 0, rightAnswers: stats.correct ?? 0,
    lighthouse: stats.lighthouse || undefined, connected: isConnected(room, key), team: squad?.id};
}

function teamRow(room, squad) {
  const party = room.party;
  return {id: squad.id, name: squad.name, colour: squad.colour, points: squad.points, dropped: squad.dropped, fell: squad.fell,
    lighthouse: squad.lighthouse || undefined,
    members: membersHere(room, squad).map(key => ({id: room.players.get(key).id, name: room.players.get(key).name, connected: isConnected(room, key)})),
    connected: membersHere(room, squad).some(key => isConnected(room, key)),
    counters: party.earned.get(TEAM + squad.id) ?? 0};
}
const compareRows = (a, b) => b.points - a.points || String(a.name).localeCompare(String(b.name));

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
  const dropperKey = room.phase === 'edge-watch' ? party.last?.key : room.phase === 'edge-drop' ? party.dropper : undefined;
  const currentUnit = ['edge-drop', 'edge-watch'].includes(room.phase) ? (room.phase === 'edge-watch' ? party.last?.unit : party.order[party.turn]) : undefined;
  const last = party.last;
  const seats = party.seats.filter(seatKey => room.players.has(seatKey));
  const teams = party.squads?.map(squad => teamRow(room, squad));
  const yourUnit = party.seats.includes(key) ? unitOf(party, key) : undefined;
  const yourTeam = party.squads && yourUnit ? teams.find(row => TEAM + row.id === yourUnit) : undefined;
  const unitSeat = unit => {
    const squad = squadOf(party, unit);
    return squad ? {...teamRow(room, squad), isTeam: true} : seat(room, unit);
  };
  const dropping = room.phase === 'edge-drop';
  const away = dropping && dropperKey !== undefined && !isConnected(room, dropperKey);
  const standIn = away && party.squads ? chooseDropper(room, currentUnit) : undefined;
  const view = {
    type: 'edge', round: room.index, rounds: room.count, step: party.dropIndex, drop: party.dropIndex,
    teamPlay: party.squads ? true : undefined,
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
    teamResults: revealed && party.teamResults ? party.teamResults.map(row => ({...row, carried: row.carried || undefined,
      name: squadOf(party, TEAM + row.id)?.name, colour: squadOf(party, TEAM + row.id)?.colour})) : undefined,
    order: ['edge-reveal', 'edge-drop', 'edge-watch'].includes(room.phase) ? party.order.map((unit, index) => ({...unitSeat(unit),
      counters: party.earned.get(unit) ?? 0, done: index < party.turn, current: index === party.turn, deferred: party.deferred.has(unit) || undefined,
      dropperName: index === party.turn && party.squads && dropperKey ? nameOf(room, dropperKey) : undefined})) : undefined,
    dropper: dropperKey ? {...seat(room, dropperKey), pending: party.pending, teamName: party.squads ? squadOf(party, currentUnit)?.name : undefined} : undefined,
    yourDrop: dropping && dropperKey === key,
    yourCounters: dropping && dropperKey === key ? party.pending : party.earned.get(yourUnit) ?? 0,
    // The drop timer: the countdown itself is the room clock (state.ends); this says what happens when it runs out.
    dropClock: dropping && room.ends ? {autoChute: autoChute(party, currentUnit), seconds: Math.round((room.ends - room.opened) / 1000)} : undefined,
    canLater: dropping && (host || captainCovers(room, key)) && away,
    laterKeeps: dropping && dropperKey !== undefined && (party.deferred.has(currentUnit) || party.turn >= party.order.length - 1),
    laterTo: standIn && standIn !== dropperKey && isConnected(room, standIn) ? nameOf(room, standIn) : undefined,
    picture: trayPicture(party.tray),
    replay: last && room.phase === 'edge-watch' ? {
      dropper: seat(room, last.key), chute: last.chute, index: last.index, ticks: last.ticks, landing: last.landing, auto: last.auto,
      teamName: party.squads ? squadOf(party, last.unit)?.name : undefined,
      startedIn: Math.max(0, party.replayStarted - Date.now()), elapsed: Math.max(0, Date.now() - party.replayStarted),
      lead: last.lead, run: last.run, endsIn: Math.max(0, party.replayUntil - Date.now()),
      points: last.points, counters: last.counters, gutters: last.gutters, lighthouse: last.lighthouse,
      // The TV re-runs the shared simulation from the tray before the drop; phones never need it.
      before: host ? last.before : undefined,
    } : undefined,
    lastDrop: last && room.phase !== 'edge-watch' ? {dropper: seat(room, last.key), chute: last.chute, points: last.points, counters: last.counters,
      gutters: last.gutters, lighthouse: last.lighthouse, auto: last.auto} : undefined,
    tray: host ? party.tray : undefined,
    lighthouse: party.lighthouse ? {by: seat(room, party.lighthouse.key), round: party.lighthouse.round + 1,
      teamName: party.lighthouse.team !== undefined ? squadOf(party, TEAM + party.lighthouse.team)?.name : undefined} : undefined,
    scores: seats.map(seatKey => seat(room, seatKey)).sort(compareRows),
    teams: teams?.sort(compareRows),
    you: party.seats.includes(key) ? seat(room, key) : undefined,
    yourTeam,
    canAdvance: controls(room, key) || captainCovers(room, key),
  };
  if (room.phase === 'finished') {
    if (teams) {
      const best = teams.length ? teams[0].points : undefined;
      view.winnerTeams = teams.filter(row => row.points === best).map(row => row.id);
      view.winners = party.squads.filter(squad => view.winnerTeams.includes(squad.id))
        .flatMap(squad => membersHere(room, squad).map(member => room.players.get(member).id));
      view.watching = [];
    } else {
      const entrants = edgeEntrants(room);
      const placed = view.scores.filter(row => entrants.has(row.id));
      const best = placed.length ? placed[0].points : undefined;
      view.winners = placed.filter(row => row.points === best).map(row => row.id);
      view.watching = view.scores.filter(row => !entrants.has(row.id)).map(row => row.id);
    }
  }
  return view;
}
