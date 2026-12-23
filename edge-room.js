// Tumble Tray: answer questions to earn counters, choose one of four chutes, and let the moving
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
//
// Pot mode (owner request, 15 December 2026; the room setting edgeStyle 'pot', shown to players as "Pot"): drop
// first, then answer. Players (or teams) take turns in seat order, starting one seat later each round. A turn is
// EDGE_POT_DROPS drops by one player; whatever falls off the front goes into their pot ("Ben is playing for 7").
// Then only that player answers one question (the same makeQuestions path, strict band, no repeats). Right: they
// bank the pot. Wrong, or the pot question timer runs out: the pot's counters (and the Lighthouse token, if it was in
// it) go back onto the tray, re-placed deterministically along the front of the bed (returnToTray in pusher.js), so
// the next dropper has them waiting on the brink. An empty pot asks no question. Everyone else may lock a private
// play-along guess; it scores nothing (a point a turn would outweigh the pots, about 4 on average) and is never
// shown to anyone until the answer is revealed. The game length setting maps to turns: about that many turns,
// rounded up to whole rounds so everyone gets the same number. The pot question uses the room's shared clock (the
// "Pot question timer" phase setting, 20 s by default) like the drop timer; the verdict hold reuses the replay
// hold (room.edgeTimer from party.replayUntil), so a sealed handover needs nothing new.
import {createHmac, randomBytes} from 'node:crypto';
import {makeQuestions} from './questions.js';
import {rememberTriviaFact, triviaFactId} from './related-trivia-facts.js';
import {clockExpired, questionLead, roomTask, stopDeadline, watchDeadline} from './room-clock.js';
import {captainCovers, isConnected, responseTarget} from './room-presence.js';
import {phaseSeconds} from './public/play-controls.js';
import {CHUTES, LANDING_SPREAD, TICK_HZ, createTray, returnToTray, runDrop, scoreEvents, seededRandom, trayPicture} from './public/over-the-edge/pusher.js';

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
/** Game styles: 'counters' (answer, then drop; the default) and 'pot' (drop, then answer for the pot). */
export const EDGE_STYLES = Object.freeze(['counters', 'pot']);
/** Pot mode: drops in one turn (three keeps empty pots to about one turn in eight; see the build record). */
export const EDGE_POT_DROPS = 3;
/** Pot mode: how long the TV holds a pot's verdict, and the shorter "nothing in the pot" note. */
export const EDGE_VERDICT_MS = 5000;
export const EDGE_EMPTY_MS = 2600;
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
const isPot = room => room.party?.style === 'pot';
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
  const style = room.edgeStyle === 'pot' ? 'pot' : 'counters';
  const seats = [...room.players.keys()];
  const squads = makeSquads(room, seats);
  // Pot mode: about `length` turns, rounded up to whole rounds so every player (or team) gets the same number.
  const units = squads ? squads.length : seats.length;
  let rounds = style === 'pot' ? Math.max(1, Math.ceil(length / Math.max(1, units))) : 0;
  // The shared selector: unseen first, then the oldest repeat, never outside the chosen difficulty band.
  const questions = makeQuestions(room.category ?? 'mixed', style === 'pot' ? rounds * Math.max(1, units) : length, room.seen, 'choice', room.includeChristmas, 'standard', room.questionDifficulty ?? 'mixed');
  if (style === 'pot') rounds = Math.max(1, Math.min(rounds, Math.floor(questions.length / Math.max(1, units))));
  const trayRandom = seededRandom(hmac(seed, 'tray').readUInt32BE(0));
  const colours = new Map(seats.map((key, index) => [key, seatColours[index % seatColours.length]]));
  // In Teams every member wears the team's colour, so the dropper's chip says which team is dropping.
  if (squads) for (const squad of squads) for (const key of squad.keys) colours.set(key, squad.colour);
  room.party = {
    type: 'edge', style, seed, seats, squads, questions, question: undefined, answers: new Map(), colours,
    tray: createTray(trayRandom), dropIndex: 0, receipts: new Map(),
    earned: new Map(), carry: new Map(), order: [], turn: 0, loadedTurn: -1, pending: 0, deferred: new Set(), dropper: undefined,
    lastChute: new Map(),
    stats: new Map(seats.map(key => [key, {correct: 0, answered: 0, dropped: 0, fell: 0, lighthouse: false}])),
    last: undefined, replayUntil: 0, replayStarted: 0, lighthouse: undefined, roundResults: undefined, teamResults: undefined,
    // Pot mode only (plain data, so a sealed handover keeps it).
    rounds, round: 0, potDrops: EDGE_POT_DROPS, dropsLeft: 0, pot: undefined, verdict: undefined, asked: 0, playAlong: new Map(),
  };
  room.index = 0;
  for (const player of room.players.values()) player.score = 0;
  if (squads) for (const team of room.teams) team.score = 0;
  if (style === 'pot') {
    // room.count stays the length setting (so Play again keeps it); room.index counts turns, for stale answers.
    room.count = length;
    if (!questions.length) return finish(room, publish);
    startPotRound(room);
    return nextPotTurn(room, publish);
  }
  room.count = questions.length;
  if (!questions.length) return finish(room, publish);
  openQuestion(room, publish);
}

// ---------- Pot mode ----------

// The units still in the room, in seat (or team) order, starting one later each round.
function startPotRound(room) {
  const party = room.party;
  const units = party.squads ? party.squads.filter(squad => membersHere(room, squad).length).map(squad => TEAM + squad.id)
    : party.seats.filter(key => room.players.has(key));
  const start = units.length ? party.round % units.length : 0;
  party.order = [...units.slice(start), ...units.slice(0, start)];
  // One turn each, plus any turn kept from last round for a player who was away.
  party.earned = new Map(party.order.map(unit => [unit, 1 + (party.carry.get(unit) ?? 0)]));
  party.carry = new Map();
  party.turn = 0;
  party.loadedTurn = -1;
  party.pending = 0;
  party.deferred = new Set();
  party.dropper = undefined;
}

// The next turn (a carried turn goes straight after the first), the next round, or the final scores.
function nextPotTurn(room, publish) {
  const party = room.party;
  while (party.turn < party.order.length) {
    const unit = party.order[party.turn];
    if (party.loadedTurn !== party.turn) { party.loadedTurn = party.turn; party.pending = party.earned.get(unit) ?? 0; }
    const dropper = party.pending > 0 ? chooseDropper(room, unit) : undefined;
    if (dropper) {
      party.pot = {key: dropper, unit, points: 0, before: 0, counters: 0, lighthouse: false, items: [], drops: 0};
      party.dropsLeft = party.potDrops;
      party.dropper = dropper;
      party.verdict = undefined;
      party.question = undefined;
      party.answers = new Map();
      party.last = undefined;
      party.stats.get(dropper).turns = (party.stats.get(dropper).turns ?? 0) + 1;
      room.phase = 'edge-drop';
      openClock(room, publish, 'drop');
      publish(room);
      return;
    }
    party.turn++;
  }
  party.pending = 0;
  party.dropper = undefined;
  party.pot = undefined;
  if (party.round + 1 >= party.rounds) return finish(room, publish);
  party.round++;
  startPotRound(room);
  return nextPotTurn(room, publish);
}

// After a drop's replay: the same player's next drop, or their pot question.
function afterPotDrop(room, publish) {
  const party = room.party;
  if (party.dropsLeft > 0) {
    party.dropper = party.pot.key;
    room.phase = 'edge-drop';
    openClock(room, publish, 'drop');
    publish(room);
    return;
  }
  openPot(room, publish);
}

function holdVerdict(room, publish, ms) {
  const party = room.party;
  const now = Date.now();
  party.replayStarted = now;
  party.replayUntil = now + ms * replayScale();
  room.phase = 'edge-verdict';
  armEdge(room, publish);
  publish(room);
}

// The pot question: only the player whose turn it is answers. An empty pot asks nothing.
function openPot(room, publish) {
  const party = room.party;
  const pot = party.pot;
  party.dropper = undefined;
  party.dropsLeft = 0;
  stopDeadline(room);
  room.ends = 0;
  if (!pot.points) {
    party.verdict = {key: pot.key, unit: pot.unit, empty: true, points: 0, counters: 0};
    return holdVerdict(room, publish, EDGE_EMPTY_MS);
  }
  const question = party.questions[party.asked];
  if (!question || !room.players.has(pot.key)) {
    // No question left in the chosen band (a very thin topic), or the player has left the room.
    party.question = undefined;
    return settlePot(room, publish, {answered: false, right: Boolean(!question && room.players.has(pot.key)), noQuestion: !question});
  }
  party.asked++;
  party.question = question;
  party.answers = new Map();
  rememberTriviaFact(room.seen, question.prompt);
  room.phase = 'edge-pot';
  openClock(room, publish, 'pot');
  publish(room);
}

// Bank the pot, or put it back on the tray, and hold the verdict on the TV.
function settlePot(room, publish, {answered, right, choice, timedOut = false, noQuestion = false}) {
  const party = room.party;
  const pot = party.pot;
  const stats = party.stats.get(pot.key);
  const squad = squadOf(party, pot.unit);
  let returned = [];
  if (right) {
    credit(room, pot.key, pot.unit, pot.points);
    stats.banked = (stats.banked ?? 0) + pot.points;
    if (pot.lighthouse) {
      stats.lighthouse = true;
      if (squad) squad.lighthouse = true;
      party.lighthouse = {key: pot.key, round: party.round, team: squad?.id};
    }
  } else if (pot.items.length) {
    const result = returnToTray(party.tray, pot.items);
    party.tray = result.tray;
    returned = result.placed;
  }
  let guessers = 0, guessedRight = 0;
  for (const [key, option] of party.answers) {
    if (key === pot.key || !party.question) continue;
    const record = party.playAlong.get(key) ?? {guessed: 0, right: 0};
    record.guessed++;
    guessers++;
    if (option === party.question.correct) { record.right++; guessedRight++; }
    party.playAlong.set(key, record);
  }
  party.verdict = {key: pot.key, unit: pot.unit, right, answered, choice, timedOut: timedOut || undefined, noQuestion: noQuestion || undefined,
    points: pot.points, counters: pot.counters, lighthouse: pot.lighthouse || undefined, returned, guessers, guessedRight};
  holdVerdict(room, publish, EDGE_VERDICT_MS);
}

function closePot(room, publish, {timedOut = false} = {}) {
  const party = room.party;
  if (room.phase !== 'edge-pot') return;
  stopDeadline(room);
  room.ends = 0;
  const pot = party.pot;
  const stats = party.stats.get(pot.key);
  const choice = party.answers.get(pot.key);
  const answered = choice !== undefined;
  const right = answered && choice === party.question.correct;
  if (answered) stats.answered++;
  if (right) { stats.correct++; const player = room.players.get(pot.key); if (player) player.wins = stats.correct; }
  settlePot(room, publish, {answered, right, choice, timedOut: timedOut && !answered});
}

// The verdict has been held: the turn is over.
function endPotTurn(room, publish) {
  const party = room.party;
  const pot = party.pot;
  const squad = pot && squadOf(party, pot.unit);
  // In Teams the next turn goes to the next member along.
  if (squad && squad.keys.includes(pot.key)) squad.next = (squad.keys.indexOf(pot.key) + 1) % squad.keys.length;
  party.pending--;
  room.index++;
  party.pot = undefined;
  party.question = undefined;
  party.answers = new Map();
  nextPotTurn(room, publish);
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

// The drop timer (and Pot mode's question timer): the room's shared clock, opened afresh for every counter.
function openClock(room, publish, id = 'drop') {
  stopDeadline(room);
  const seconds = phaseSeconds(room, id);
  room.pausedAt = 0;
  // Pot mode's question stands alone first, as every question does; a drop's clock starts at once.
  room.opened = Date.now() + (id === 'pot' ? questionLead() : 0);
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
      openClock(room, publish, 'drop');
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
  if (!isEdge(room) || !['edge-watch', 'edge-verdict'].includes(room.phase)) return;
  clearTimeout(room.edgeTimer);
  room.edgeTimer = undefined;
  room.party.replayUntil = 0;
  if (!isPot(room)) return nextDrop(room, publish);
  if (room.phase === 'edge-verdict') return endPotTurn(room, publish);
  afterPotDrop(room, publish);
}

/** (Re-)arm the replay hold from its stored wall-clock end: after a drop, and after a sealed handover. */
export function armEdge(room, publish, now = Date.now()) {
  clearTimeout(room.edgeTimer);
  room.edgeTimer = undefined;
  if (!isEdge(room) || !['edge-watch', 'edge-verdict'].includes(room.phase) || !room.party.replayUntil) return;
  room.edgeTimer = setTimeout(() => roomTask(room, 'drop replay', () => finishReplay(room, publish)), Math.max(0, room.party.replayUntil - now));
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
  const pot = isPot(room) ? party.pot : undefined;
  const stats = party.stats.get(key);
  stats.dropped++;
  stats.fell += score.counters;
  if (pot) {
    // Pot mode: nothing scores yet. What fell waits in the pot until the question is answered.
    pot.before = pot.points;
    pot.points += score.points;
    pot.counters += score.counters;
    pot.lighthouse ||= score.lighthouse;
    pot.drops++;
    for (const event of events) if (event.where === 'front') pot.items.push({id: event.id, kind: event.kind});
    party.dropsLeft--;
  } else {
    credit(room, key, unit, score.points);
    if (score.lighthouse) { stats.lighthouse = true; party.lighthouse = {key, round: room.index, team: squad?.id}; }
    party.pending--;
  }
  if (squad) {
    squad.dropped++;
    squad.fell += score.counters;
    if (!pot && score.lighthouse) squad.lighthouse = true;
    // The next counter goes to the next member along (in Pot mode, the next turn does: see endPotTurn).
    if (!pot) squad.next = (squad.keys.indexOf(key) + 1) % squad.keys.length;
  }
  party.lastChute.set(unit, chute.id);
  party.tray = tray;
  party.dropIndex++;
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
  if (data.action === 'answer' && isPot(room)) return potAnswer(room, key, data, publish);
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
    if ((isPot(room) ? party.dropsLeft : party.pending) < 1) return [409, 'You have no counters left to drop this round.'];
    drop(room, key, data.chute);
    party.receipts.set(data.dropId, {key, index: party.dropIndex - 1});
    while (party.receipts.size > RECEIPT_LIMIT) party.receipts.delete(party.receipts.keys().next().value);
    armEdge(room, publish);
    publish(room);
    return [204];
  }
  return [409, 'This action is no longer available.'];
}

// Pot mode: the player whose turn it is answers for the pot (the question closes at once); anyone else seated may
// lock one private play-along guess, which scores nothing and is shown to nobody until the reveal.
function potAnswer(room, key, data, publish) {
  const party = room.party;
  if (room.phase !== 'edge-pot' || data.index !== room.index) return [409, 'That question has closed.'];
  if (!party.seats.includes(key)) return [403, 'You joined after this game started. Play the next one.'];
  if (!Number.isInteger(data.option) || data.option < 0 || data.option >= party.question.options.length) return [400, 'Choose one of the answers.'];
  if (party.answers.has(key)) return [204];
  party.answers.set(key, data.option);
  if (key === party.pot.key) closePot(room, publish);
  else publish(room, true);
  return [204];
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
      if (isPot(room)) party.pot.key = stand; // the teammate finishes the turn and answers for the pot
      openClock(room, publish, 'drop');
      publish(room);
      return;
    }
  }
  if (isPot(room)) {
    // Part-way through a turn: no more drops; their question opens with what is already in the pot.
    if (party.pot?.drops > 0) return openPot(room, publish);
    party.pot = undefined;
  }
  const remaining = party.pending;
  if (!party.deferred.has(unit) && party.turn < party.order.length - 1) {
    party.deferred.add(unit);
    party.order.splice(party.turn, 1);
    party.order.push(unit);
    party.earned.set(unit, remaining);
    party.loadedTurn = -1;
  } else {
    // Kept, not lost: the counters (in Pot mode, the turns) wait for the next round (unused at the end of the game).
    party.carry.set(unit, (party.carry.get(unit) ?? 0) + remaining);
    party.earned.set(unit, 0);
    party.turn++;
  }
  if (isPot(room)) return nextPotTurn(room, publish);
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
  if (room.phase === 'edge-pot') return closePot(room, publish);
  if (room.phase === 'edge-watch' || room.phase === 'edge-verdict') return finishReplay(room, publish);
}

/** A clock ran out: the optional answer timer closes the question; the drop timer drops (or applies the away rule). */
export function expireEdge(room, publish) {
  if (!isEdge(room) || !clockExpired(room)) return;
  if (room.phase === 'edge-question') return closeQuestion(room, publish);
  if (room.phase === 'edge-pot') return closePot(room, publish, {timedOut: true});
  if (room.phase !== 'edge-drop') return;
  const party = room.party;
  const unit = party.order[party.turn];
  if (party.squads && !isConnected(room, party.dropper)) {
    const stand = chooseDropper(room, unit);
    if (stand && isConnected(room, stand)) { party.dropper = stand; if (isPot(room)) party.pot.key = stand; }
  }
  if (!party.dropper || !isConnected(room, party.dropper)) return moveAwayDropper(room, publish);
  drop(room, party.dropper, autoChute(party, unit), {auto: true});
  armEdge(room, publish);
  publish(room);
}

export const edgeAdvanceRefusal = room => {
  if (!isEdge(room)) return undefined;
  if (room.phase === 'edge-drop') return room.ends ? 'Waiting for the dropper to choose a chute. The drop timer drops for them when it runs out.'
    : 'Waiting for the dropper to choose a chute. If their phone has gone, use “Let them drop later” on the TV.';
  // Pot mode: while the pot timer runs and the answerer is here, only they (or the timer) close the question.
  if (room.phase === 'edge-pot' && room.ends && isConnected(room, room.party.pot?.key))
    return `Waiting for ${nameOf(room, room.party.pot.key)} to answer. The pot timer closes the question when it runs out.`;
  return undefined;
};

/** Players who answered at least one question: the only ones placed or given Game Night stars. */
export function edgeEntrants(room) {
  if (!isEdge(room)) return undefined;
  // Pot mode: anyone who took a turn (dropped or answered) is placed.
  const entered = stats => stats.answered > 0 || (isPot(room) && stats.dropped > 0);
  return new Set([...room.party.stats].filter(([, stats]) => entered(stats)).map(([key]) => room.players.get(key)?.id).filter(Boolean));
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
  const pot = isPot(room) ? party.pot : undefined;
  const potAsking = room.phase === 'edge-pot';
  const asking = room.phase === 'edge-question' || potAsking;
  // Pot mode: the answer key arrives with the verdict, never while the pot question is open.
  const revealed = ['edge-reveal', 'edge-drop', 'edge-watch', 'edge-verdict'].includes(room.phase) || (room.phase === 'finished' && party.roundResults);
  const dropperKey = room.phase === 'edge-watch' ? party.last?.key : room.phase === 'edge-drop' ? party.dropper : undefined;
  const currentUnit = ['edge-drop', 'edge-watch'].includes(room.phase) ? (room.phase === 'edge-watch' ? party.last?.unit : party.order[party.turn]) : undefined;
  const verdict = room.phase === 'edge-verdict' ? party.verdict : undefined;
  const ownGuess = party.answers.get(key);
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
    type: 'edge', style: party.style ?? 'counters', round: isPot(room) ? party.round : room.index, rounds: isPot(room) ? party.rounds : room.count,
    step: party.dropIndex, drop: party.dropIndex,
    teamPlay: party.squads ? true : undefined,
    chutes: CHUTES.map(({id, symbol, shape, colour, name}) => ({id, symbol, shape, colour, name})),
    question: question && (asking || revealed) ? {prompt: question.prompt, options: question.options, category: question.category,
      difficulty: question.difficulty, historyId: triviaFactId(question.prompt), counters: countersFor(question)} : undefined,
    correct: revealed && question ? question.correct : undefined,
    selected: party.answers.has(key) ? party.answers.get(key) : undefined,
    answered: room.phase === 'edge-question' ? party.answers.size : undefined,
    responseTarget: room.phase === 'edge-question' ? responseTarget(room, party.answers) : undefined,
    canAnswer: potAsking ? key === pot?.key && !party.answers.has(key) : asking && party.seats.includes(key) && !party.answers.has(key),
    // Pot mode: everyone else may lock a private play-along guess (it scores nothing). The TV sees only how many.
    canGuess: potAsking && key !== pot?.key && party.seats.includes(key) && room.players.has(key) && !party.answers.has(key),
    playingAlong: potAsking ? [...party.answers.keys()].filter(answerKey => answerKey !== pot?.key).length : undefined,
    results: revealed && party.roundResults ? party.roundResults.filter(row => room.players.has(row.key)).map(row => ({
      ...seat(room, row.key), answered: row.answered, right: row.right, carried: row.carried || undefined, counters: row.counters})) : undefined,
    teamResults: revealed && party.teamResults ? party.teamResults.map(row => ({...row, carried: row.carried || undefined,
      name: squadOf(party, TEAM + row.id)?.name, colour: squadOf(party, TEAM + row.id)?.colour})) : undefined,
    order: ['edge-reveal', 'edge-drop', 'edge-watch', 'edge-pot', 'edge-verdict'].includes(room.phase) ? party.order.map((unit, index) => ({...unitSeat(unit),
      counters: party.earned.get(unit) ?? 0, done: index < party.turn, current: index === party.turn, deferred: party.deferred.has(unit) || undefined,
      dropperName: index === party.turn && party.squads && dropperKey ? nameOf(room, dropperKey) : undefined})) : undefined,
    dropper: dropperKey ? {...seat(room, dropperKey), pending: pot ? party.dropsLeft : party.pending, teamName: party.squads ? squadOf(party, currentUnit)?.name : undefined} : undefined,
    yourDrop: dropping && dropperKey === key,
    yourCounters: dropping && dropperKey === key ? (pot ? party.dropsLeft : party.pending) : party.earned.get(yourUnit) ?? 0,
    // Pot mode: this turn's pot. During a replay `before` is the pot until this drop's counters land on the TV.
    pot: pot && ['edge-drop', 'edge-watch', 'edge-pot', 'edge-verdict'].includes(room.phase) ? {
      player: seat(room, pot.key), teamName: party.squads ? squadOf(party, pot.unit)?.name : undefined, yours: pot.key === key,
      points: pot.points, before: room.phase === 'edge-watch' ? pot.before : pot.points, counters: pot.counters, lighthouse: pot.lighthouse || undefined,
      drops: pot.drops, dropsTotal: party.potDrops, dropNumber: room.phase === 'edge-drop' ? pot.drops + 1 : pot.drops} : undefined,
    verdict: verdict ? {player: seat(room, verdict.key), teamName: party.squads ? squadOf(party, verdict.unit)?.name : undefined, yours: verdict.key === key,
      empty: verdict.empty || undefined, right: verdict.right, answered: verdict.answered, choice: verdict.choice, timedOut: verdict.timedOut,
      noQuestion: verdict.noQuestion, points: verdict.points, counters: verdict.counters, lighthouse: verdict.lighthouse,
      returned: verdict.returned?.length ?? 0, returnedIds: host ? verdict.returned : undefined, guessers: verdict.guessers, guessedRight: verdict.guessedRight,
      yourGuess: key !== verdict.key && ownGuess !== undefined && party.question ? {option: ownGuess, right: ownGuess === party.question.correct} : undefined} : undefined,
    playAlong: isPot(room) ? party.playAlong.get(key) : undefined,
    // Pot mode's question clock: the countdown is the room clock (state.ends); this says it is running.
    potClock: potAsking && room.ends ? {seconds: Math.round((room.ends - room.opened) / 1000)} : undefined,
    turn: isPot(room) ? room.index : undefined,
    // The drop timer: the countdown itself is the room clock (state.ends); this says what happens when it runs out.
    dropClock: dropping && room.ends ? {autoChute: autoChute(party, currentUnit), seconds: Math.round((room.ends - room.opened) / 1000)} : undefined,
    canLater: dropping && (host || captainCovers(room, key)) && away,
    laterSkips: dropping && pot ? pot.drops > 0 : undefined,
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
