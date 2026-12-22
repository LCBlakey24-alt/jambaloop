// Computer players (bots), phases 1, 2 and 3. Owner approval 13 December 2026; the brief is
// docs/BRIEF_COMPUTER_PLAYERS_2026-12-13.md and the build record docs/COMPUTER_PLAYERS_BUILD_2026-12-13.md.
//
// Rule-based and deterministic for a given seed: no runtime AI, no network, no paid service. This file holds
// the decisions only. It never touches the room's private state itself: computer-room.js hands each function
// the same projection a phone in that seat receives (Bank's publicView, Colour Circuit's own-hand view, a race
// racer's own question), plus, for a quiz answer, the answer key read at the moment the bot answers.

import { ROSTER, STATS } from './public/slam-deck-roster.js';
import { choose as mainEventChoose, react as mainEventReact, rngFrom } from './main-event-strategy.js';
import { AIM_SPREAD } from './public/strike-meters.js';
import { aimSpreadFor, stormRack } from './public/strike-modes.js';

/** Bot keys carry this prefix. Real keys are hex tokens, and the HTTP layer refuses any key with this prefix. */
export const COMPUTER_KEY_PREFIX = 'computer:';
export const isComputerKey = key => typeof key === 'string' && key.startsWith(COMPUTER_KEY_PREFIX);
export const isComputer = player => Boolean(player?.computer);

/** The robot face every screen shows for a bot (public/computer-player.svg). Never a room photo address. */
export const COMPUTER_AVATAR = '/computer-player.svg';
/** Up to seven bots in one room (owner decision in the brief). */
export const COMPUTER_LIMIT = 7;
export const COMPUTER_LEVELS = Object.freeze(['easy', 'medium', 'hard']);
export const computerLevelName = level => ({ easy: 'Easy', medium: 'Medium', hard: 'Hard' })[level] ?? 'Medium';
/**
 * Games with computer players: phase 1 (the first six), phase 2 (Spin the Wheel, Dice Rally, So Close, Way Off,
 * More or Less, Brain Ladder, Grid Gambit) and phase 3 (the four games added on 13 December 2026). Every other game
 * hides the control and seats the bots on the bench.
 */
export const computerModes = Object.freeze(['classic', 'knockout', 'quizrace', 'board', 'bank', 'colourcircuit',
  'wheel', 'dice', 'soclose', 'wayoff', 'moreless', 'brain', 'gridgambit',
  // Phase 3 (16 December 2026): Pinfall Party, The Night Broker, Tumble Tray, Turnbuckle Tussle.
  'strike', 'offer', 'edge', 'slamdeck']);
export const supportsComputers = mode => computerModes.includes(mode);
/** Fixed, original robot names. Never a real person's name. */
export const COMPUTER_NAMES = Object.freeze(['Bolt', 'Widget', 'Sprocket', 'Pixel', 'Gizmo', 'Rivet', 'Dynamo', 'Cog', 'Servo', 'Byte']);

/**
 * Probability of choosing the correct option, by bot level and question level 1–6 (the brief's starting
 * table; tune after real play). Questions with no authored level (a saved quiz) count as level 3.
 */
export const COMPUTER_ACCURACY = Object.freeze({
  easy: Object.freeze([0.70, 0.55, 0.40, 0.30, 0.20, 0.15]),
  medium: Object.freeze([0.85, 0.75, 0.62, 0.50, 0.40, 0.30]),
  hard: Object.freeze([0.95, 0.90, 0.82, 0.72, 0.62, 0.52]),
});
export const questionLevel = question => Number.isInteger(question?.difficulty) && question.difficulty >= 1 && question.difficulty <= 6 ? question.difficulty : 3;
export const accuracyFor = (level, question) => (COMPUTER_ACCURACY[level] ?? COMPUTER_ACCURACY.medium)[questionLevel(question) - 1];

/** Never answers sooner than this after the question appeared on the TV. */
export const MIN_THINK_MS = 1800;
/** With no clock running, a bot answers within this. */
export const NO_TIMER_CAP_MS = 12_000;
/** And never later than this before a running deadline. */
export const DEADLINE_MARGIN_MS = 400;
// The level-based part of the think time: a log-normal delay roughly inside these bounds (ms).
const thinkDelay = { easy: [4000, 8000], medium: [3000, 6000], hard: [2000, 4000] };
// The symbol race is a visual search, not a question: a tap after a level-based search time, with misses.
const symbolSearch = { easy: [1400, 2400], medium: [1000, 1700], hard: [750, 1200] };
const symbolMiss = { easy: 0.15, medium: 0.08, hard: 0.04 };
// A card or dice turn: a short pause so people can follow what the bot did.
const turnPause = { easy: [2600, 3800], medium: [2200, 3200], hard: [1900, 2800] };

/**
 * Test-only speed-up (like RACE_LENGTH_SCALE and LONG_AWAY_MS): every bot delay, the 1.8-second floor included,
 * is multiplied by COMPUTER_TIME_SCALE. Never set in production, where it is 1.
 */
export function timeScale(env = process.env.COMPUTER_TIME_SCALE) {
  const value = Number(env);
  return env !== undefined && env !== '' && Number.isFinite(value) && value > 0 && value <= 1 ? value : 1;
}

// ---- Seeded randomness ----
// A mulberry32 generator whose whole state is one number, kept on the room (`room.computerSeed`) so it travels in
// the sealed copy as plain data and tests can replay a game. Production seeds come from node:crypto.
export function nextRandom(holder) {
  let t = holder.computerSeed = (Number(holder.computerSeed) + 0x6D2B79F5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const randomSource = holder => () => nextRandom(holder);
const normal = random => {
  const u = Math.max(random(), 1e-12), v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
// A log-normal draw whose middle 80% falls roughly between lo and hi.
function logNormal([lo, hi], random) {
  const median = Math.sqrt(lo * hi);
  const sigma = Math.log(hi / lo) / 2.56;
  return Math.min(hi * 1.35, Math.max(lo * 0.75, median * Math.exp(sigma * normal(random))));
}
const pick = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
// One index from a list of weights.
function weighted(weights, random) {
  let roll = random() * weights.reduce((sum, weight) => sum + weight, 0);
  for (let at = 0; at < weights.length; at++) { roll -= weights[at]; if (roll <= 0) return at; }
  return weights.length - 1;
}

// ---- Timing ----
const words = text => String(text ?? '').trim().split(/\s+/).filter(Boolean).length;

/**
 * Milliseconds after the question opened at which this bot answers: reading time (words ÷ 3.5 per second) plus
 * a level-based delay. Never under MIN_THINK_MS, never past the deadline margin, and capped at NO_TIMER_CAP_MS
 * when no clock runs. `window` is the question's answer time in ms (0 for none).
 */
export function answerDelay(level, question, random, { window = 0, scale = 1 } = {}) {
  const reading = 1000 * words(question?.prompt) / 3.5;
  const think = reading + logNormal(thinkDelay[level] ?? thinkDelay.medium, random);
  const cap = window > 0 ? window - DEADLINE_MARGIN_MS : NO_TIMER_CAP_MS;
  return Math.round(scale * Math.max(MIN_THINK_MS, Math.min(cap, think)));
}
/** A symbol race tap: a level-based search time inside the tap window. Sixteen symbols take a bot longer too. */
export function symbolDelay(level, random, { window = 0, scale = 1, tiles = 0 } = {}) {
  const search = logNormal(symbolSearch[level] ?? symbolSearch.medium, random) * (tiles > 12 ? 1.2 : 1);
  return Math.round(scale * (window > 0 ? Math.min(window - DEADLINE_MARGIN_MS / 2, search) : search));
}
/** The pause before a bot takes a card or board turn. */
export const turnDelay = (level, random, scale = 1) => Math.round(scale * Math.max(MIN_THINK_MS, logNormal(turnPause[level] ?? turnPause.medium, random)));

// ---- Quiz answers ----
const numberIn = text => {
  const match = /-?\d[\d,]*(?:\.\d+)?/.exec(String(text ?? ''));
  return match ? Number(match[0].replace(/,/g, '')) : undefined;
};
/** A wrong option, weighted towards the closest distractor when the options are numbers. */
function wrongOption(question, random) {
  const others = question.options.map((_, index) => index).filter(index => index !== question.correct);
  const target = numberIn(question.options[question.correct]);
  const values = others.map(index => numberIn(question.options[index]));
  if (target === undefined || values.some(value => value === undefined)) return pick(others, random);
  const ranked = others.map((index, at) => ({ index, gap: Math.abs(values[at] - target) })).sort((a, b) => a.gap - b.gap);
  const weights = ranked.map((_, rank) => 1 / (rank + 1));
  let roll = random() * weights.reduce((sum, weight) => sum + weight, 0);
  for (let at = 0; at < ranked.length; at++) { roll -= weights[at]; if (roll <= 0) return ranked[at].index; }
  return ranked.at(-1).index;
}
function swappedOrder(correct, swaps, random) {
  const order = [...correct];
  if (order.length < 2) return order;
  for (let attempt = 0; attempt < 6; attempt++) {
    for (let swap = 0; swap < swaps; swap++) {
      const at = Math.floor(random() * (order.length - 1));
      [order[at], order[at + 1]] = [order[at + 1], order[at]];
    }
    if (order.some((item, index) => item !== correct[index])) return order;
  }
  [order[0], order[1]] = [correct[1], correct[0]];
  return order;
}
// The spread (sigma of a log-normal factor) of an estimate, by bot level, widening with the question's level.
const estimateSpread = { easy: 0.55, medium: 0.32, hard: 0.18 };
export function estimateGuess(level, question, random, limit = Number.MAX_SAFE_INTEGER) {
  const sigma = (estimateSpread[level] ?? estimateSpread.medium) * (1 + 0.15 * (questionLevel(question) - 1));
  const answer = Number(question.correct);
  const raw = answer > 0 ? answer * Math.exp(sigma * normal(random)) : answer + sigma * normal(random) * Math.max(5, Math.abs(answer));
  const floor = Math.min(0, Number.isFinite(question.min) ? question.min : 0);
  return Math.max(floor, Math.min(limit, Math.round(raw)));
}

/**
 * The bot's answer, decided at its answer time from the answer key and one draw against the accuracy table.
 * Multiple choice and true/false pick the correct option with the table's probability; ordering questions are
 * right with that probability, otherwise one adjacent swap (two for Easy); estimates are a guess around the answer.
 */
export function chooseAnswer(level, question, random, { estimateLimit } = {}) {
  if (question.type === 'estimate') return estimateGuess(level, question, random, estimateLimit);
  const right = random() < accuracyFor(level, question);
  if (question.type === 'order') return right ? [...question.correct] : swappedOrder(question.correct, level === 'easy' ? 2 : 1, random);
  return right || question.options.length < 2 ? question.correct : wrongOption(question, random);
}

// ---- Phase 2 ----

/**
 * Spin the Wheel, Danger: should the bot hold back? Decided from its own confidence for this question's level
 * only (the accuracy table), never from whether its answer would be right: the draw happens before the answer's
 * own draw and does not look at the answer key. A wrong answer costs the base points, so answering pays when
 * confidence is above about one half: Hard is a little cautious near that line, Medium bolder, Easy boldest.
 */
export function dangerPass(level, question, random) {
  const confidence = accuracyFor(level, question);
  const line = { easy: 0.25, medium: 0.46, hard: 0.6 }[level] ?? 0.46;
  return random() < Math.min(0.9, Math.max(0, (line - confidence) / 0.2));
}

/**
 * Dice Rally: bank a safe ×1 or ride the dice (6 or under scores nothing, 7–10 doubles, 11–12 trebles). Riding
 * is worth about ×1.25 on average, so bots lean towards it, more when behind and less when well ahead near the end.
 * `scores` are only what the TV shows everyone (checkpoint scores while scores are hidden); the dice are not known.
 */
export function diceChoice(level, { own = 0, best = 0, left = 1 } = {}, random) {
  let ride = { easy: 0.5, medium: 0.6, hard: 0.7 }[level] ?? 0.6;
  if (level !== 'easy') {
    const gap = best - own;
    if (gap > 0) ride += level === 'hard' ? 0.25 : 0.15;
    else if (gap < 0 && left <= 3) ride -= level === 'hard' ? 0.45 : 0.25;
  }
  return random() < Math.min(0.95, Math.max(0.05, ride)) ? 'ride' : 'bank';
}

/**
 * A two-way choice (More or Less): the bot knows the answer with the table's probability for the question's
 * level, and otherwise guesses, so it is never worse than a coin. (A four-option quiz question uses the table
 * directly, as in phase 1.)
 */
export const twoWayAccuracy = (level, question) => {
  const known = accuracyFor(level, question);
  return known + (1 - known) / 2;
};
export function moreLessVote(level, question, correct, random) {
  return random() < twoWayAccuracy(level, question) ? correct : 1 - correct;
}

/** Brain Ladder's ten rungs on the six trivia levels (rung 1 → L1 … rung 10 → L6). */
export const brainQuestionLevel = rung => Math.min(6, Math.max(1, Math.ceil(Number(rung) * 0.6)));
/** A Brain Ladder answer: the quiz rule (closest numeric distractor when wrong) at the rung's level. */
export function brainAnswer(level, puzzle, random) {
  return chooseAnswer(level, { type: 'choice', options: puzzle.options, correct: puzzle.correct, difficulty: brainQuestionLevel(puzzle.level) }, random);
}

/**
 * Grid Gambit: which square to take, from the board a phone sees (topics, square values, used flags; never the
 * questions). Easy prefers cheap squares; Medium weighs each square's value by its chance of being right; Hard
 * does the same but reaches higher when behind and plays safe when ahead near the end. `scores` as for Dice Rally.
 */
export function gridPick(level, board, { own = 0, best = 0, left = 36 } = {}, random) {
  const open = board.flatMap(column => column.tiles.filter(tile => !tile.used));
  if (!open.length) return undefined;
  const behind = best - own;
  const weight = tile => {
    const value = tile.points * accuracyFor(level, { difficulty: tile.level });
    if (level === 'easy') return 1 / tile.level ** 1.6;
    if (level === 'medium') return Math.exp(value / 60) * (tile.level >= 5 ? 0.5 : 1);
    const reach = behind > 300 ? 1.6 : behind < -400 && left <= 8 ? 0.5 : 1;
    return Math.exp((value * (tile.level >= 4 ? reach : 1)) / 50);
  };
  const weights = open.map(weight);
  let roll = random() * weights.reduce((sum, value) => sum + value, 0);
  for (let at = 0; at < open.length; at++) { roll -= weights[at]; if (roll <= 0) return open[at].id; }
  return open.at(-1).id;
}

/** The symbol race: tap the target found on the bot's own grid, with an occasional miss. */
export function symbolTap(level, symbols, random) {
  const right = symbols.tiles.indexOf(symbols.target);
  if (right < 0 || random() >= (symbolMiss[level] ?? symbolMiss.medium)) return right;
  const others = symbols.tiles.map((_, index) => index).filter(index => index !== right);
  return others.length ? pick(others, random) : right;
}

/** Board Race: which lane at the fork. */
export function boardLane(level, random) {
  const power = { easy: 0.5, medium: 0.65, hard: 0.85 }[level] ?? 0.65;
  return random() < power ? 'power' : 'questions';
}

// ---- Bank ----
// How likely a higher/lower call from this rank is to succeed, ignoring Jokers and pairs (a fresh deck each turn).
const bankOdds = rank => Math.max(13 - rank, rank - 1) / 13;
/**
 * Bank, from the bot's own publicView only (never the deck). Predicts higher on 1–6, lower on 8–13, either on 7;
 * banks by a level-based run threshold, and at the final banking chance (bank + run = target − 5) unless a rival
 * is one turn from winning. Returns a command type and, for a prediction, a direction.
 */
export function bankMove(level, view, random) {
  const actions = new Set(view.availableActions ?? []);
  const card = view.currentCard ?? {};
  const joker = card.suit === 'joker';
  if (actions.has('replace') || actions.has('keep')) {
    if (joker) return { type: 'replace' };
    // Change a middling first card (Easy never bothers).
    const middle = level === 'hard' ? card.rank >= 5 && card.rank <= 9 : level === 'medium' ? card.rank >= 6 && card.rank <= 8 : false;
    if (middle && actions.has('replace')) return { type: 'replace' };
    if (!actions.has('higher')) return { type: 'keep' };
  }
  if (actions.has('bank')) {
    const rivalClose = (view.players ?? []).some(player => player.id !== view.currentPlayerId && player.bank >= view.target - 3);
    if (view.finalBankDecision && !rivalClose) return { type: 'bank' };
    const leader = Math.max(0, ...(view.players ?? []).filter(player => player.id !== view.currentPlayerId).map(player => player.bank));
    const behind = leader - view.bank;
    const threshold = level === 'easy' ? 1 + Math.floor(random() * 4)
      : level === 'medium' ? 3
      : behind >= 8 ? 5 : bankOdds(card.rank) < 0.62 ? 2 : 4;
    if (view.run >= threshold && !(rivalClose && level !== 'easy')) return { type: 'bank' };
  }
  if (actions.has('higher') || actions.has('lower')) {
    let direction = card.rank < 7 ? 'higher' : card.rank > 7 ? 'lower' : random() < 0.5 ? 'higher' : 'lower';
    // Easy sometimes calls the long shot.
    if (level === 'easy' && random() < 0.15) direction = direction === 'higher' ? 'lower' : 'higher';
    return { type: 'predict', direction };
  }
  if (actions.has('keep')) return { type: 'keep' };
  if (actions.has('bank')) return { type: 'bank' };
  return undefined;
}

// ---- Colour Circuit ----
const isWild = card => card.kind === 'wild' || card.kind === 'draw4';
const isAction = card => ['skip', 'reverse', 'draw2', 'draw4'].includes(card.kind);
function favouriteColour(hand, random) {
  const counts = new Map();
  for (const card of hand) if (card.colour) counts.set(card.colour, (counts.get(card.colour) ?? 0) + 1);
  const best = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  return best ?? pick(['coral', 'amber', 'teal', 'violet'], random);
}
/**
 * Colour Circuit, from the bot's own-hand view only (its hand with legal flags, the public table). Plays a legal
 * card by simple priorities, otherwise draws; after drawing, plays the drawn card if it may, or keeps it.
 * Easy plays any legal card; Medium keeps wilds for when nothing else fits; Hard also hits a rival who is low on
 * cards with action cards and keeps the colour it holds most of.
 */
export function circuitMove(level, view, random) {
  const hand = view.hand ?? [];
  const legal = hand.filter(card => card.legal);
  if (view.canKeep && !legal.length) return { type: 'keep' };
  if (!legal.length) return view.canDraw ? { type: 'draw' } : undefined;
  const players = view.players ?? [];
  const seat = players.findIndex(player => player.id === view.currentPlayerId);
  const next = players[((seat + (view.direction ?? 1)) % players.length + players.length) % players.length];
  const rivalLow = next && next.id !== view.currentPlayerId && next.handCount <= 2;
  let card;
  if (level === 'easy') card = pick(legal, random);
  else {
    const plain = legal.filter(item => !isWild(item));
    const pool = plain.length ? plain : legal;
    const counts = new Map();
    for (const item of hand) if (item.colour) counts.set(item.colour, (counts.get(item.colour) ?? 0) + 1);
    const score = item => (rivalLow && isAction(item) ? 100 : 0) + (level === 'hard' ? (counts.get(item.colour) ?? 0) * 2 : 0)
      + (item.kind === 'number' ? item.value / 10 : rivalLow ? 0 : -1) + random() * 0.5;
    card = [...pool].sort((a, b) => score(b) - score(a))[0];
    if (level === 'hard' && rivalLow) {
      const surge = legal.find(item => item.kind === 'draw4');
      if (surge && !legal.some(item => isAction(item) && !isWild(item))) card = surge;
    }
  }
  return { type: 'play', cardId: card.id, ...(isWild(card) ? { colour: level === 'easy' ? pick(['coral', 'amber', 'teal', 'violet'], random) : favouriteColour(hand.filter(item => item.id !== card.id), random) } : {}) };
}

/** The next free robot name in this room (case-insensitive against every seat). */
export function computerName(taken) {
  const used = new Set([...taken].map(name => String(name).toLowerCase()));
  const free = COMPUTER_NAMES.find(name => !used.has(name.toLowerCase()));
  if (free) return free;
  for (let number = 2; number < 100; number++) {
    const name = COMPUTER_NAMES.find(base => !used.has((base + ' ' + number).toLowerCase()));
    if (name) return name + ' ' + number;
  }
  return undefined;
}

// ---- Phase 3 (16 December 2026): the four new games ----
// Each function takes only the projection a phone in the bot's seat receives (publicStrike, publicOffer, the Tumble
// Tray party view, publicSlam) and the room's seeded random source. computer-room.js rebuilds that projection at the
// moment the bot acts. Answer keys are read only for the bell and tray questions, at the bot's own answer time, as
// for every quiz bot.

// Pinfall Party. A bot lines up a good target (the pocket for a full rack, the middle of what is left otherwise),
// works out the aim that line needs from its own start spot, and stops the power bar on the perfect zone's centre,
// then adds seeded noise by level. Aim noise is in metres at the pins; power noise is on the 0–1 bar.
const bowlNoise = { easy: { aim: 0.3, power: 0.26 }, medium: { aim: 0.19, power: 0.16 }, hard: { aim: 0.1, power: 0.09 } };
const POCKET = 0.11; // metres either side of the head pin, where a full rack falls best (strike-sim.js)
const clampUnit = (value, low, high) => Math.min(high, Math.max(low, value));
const round3 = value => Math.round(value * 1000) / 1000;

/** The x (metres) a bot aims at, from the pins it can see. */
export function bowlTarget(pins, { fullRack = false, spot = 0, random } = {}) {
  if (!pins?.length) return 0;
  if (fullRack || pins.length === 10) return spot < 0 ? -POCKET : spot > 0 ? POCKET : random() < 0.5 ? -POCKET : POCKET;
  // The middle of the nearest rows still standing: it carries the most pins.
  const front = Math.min(...pins.map(pin => pin.y));
  const near = pins.filter(pin => pin.y <= front + 0.6);
  return near.reduce((sum, pin) => sum + pin.x, 0) / near.length;
}

/**
 * The ball a bot's phone is showing it, from its own publicStrike view: start spot, perfect-zone centre, the pins in
 * front of it and how far the aim arrow reaches on this lane, plus the throwId its phone would send. Undefined when
 * it is not this bot's ball.
 */
export function bowlView(view, playerId) {
  if (!view || view.phase !== 'aim') return undefined;
  if (view.volley) {
    const volley = view.volley;
    if (!volley.throwId || volley.locked) return undefined;
    const spread = aimSpreadFor(view.lane);
    // Pin Storm: about the middle of the giant rack, leaning a little to its own side so the balls spread out.
    // Last Pin Standing: straight at the one pin.
    const target = view.mode === 'lastpin' && volley.pins?.length ? volley.pins[0].x : volley.spot * 0.3;
    return { throwId: volley.throwId, spot: volley.spot, zoneCentre: volley.zoneCentre, spread, target,
      pins: view.mode === 'lastpin' ? volley.pins : stormRack() };
  }
  const active = view.active;
  if (!active || active.id !== playerId || !active.throwId) return undefined;
  if (view.mode === 'finalpin') return { throwId: active.throwId, spot: active.spot, zoneCentre: active.zoneCentre, spread: aimSpreadFor(view.lane), pins: view.pins };
  return { throwId: active.throwId, spot: active.spot, zoneCentre: active.zoneCentre, spread: AIM_SPREAD, pins: active.pins, fullRack: active.fullRack };
}

/**
 * Pinfall Party: one ball's {aim, power, style} from the bot's own view. `shot` is what its phone shows for this
 * ball: {spot, zoneCentre, pins, spread, distance, fullRack}. The values go through the same validation and the
 * same seeded simulation as a phone's; a bot never sees the match seed or anyone else's throw.
 */
export function bowlShot(level, shot, random) {
  const noise = bowlNoise[level] ?? bowlNoise.medium;
  const spread = shot.spread ?? 0.5;
  const target = shot.target ?? bowlTarget(shot.pins, { fullRack: shot.fullRack, spot: shot.spot, random });
  const aimed = target + noise.aim * normal(random);
  const aim = round3(clampUnit((aimed - shot.spot) / spread, -1, 1));
  const power = round3(clampUnit(shot.zoneCentre + noise.power * normal(random), 0, 1));
  return { aim, power, style: 'standard' };
}

// The Night Broker. Values on the departure board that are still in play (the board a phone shows: every ladder
// value not yet gone), so every bot weighs the same public information as a person.
const boardLeft = view => (view.turn?.board ?? []).filter(entry => !entry.gone).map(entry => entry.value);
const bandMeans = values => Object.fromEntries(['low', 'middle', 'high'].map(band => {
  const inBand = values.filter(value => (value <= 75 ? 'low' : value < 1000 ? 'middle' : 'high') === band);
  return [band, inBand.length ? inBand.reduce((sum, value) => sum + value, 0) / inBand.length : undefined];
}));
/**
 * What the bot thinks its own locker is worth. Easy and Medium: the plain average of the values still in play.
 * Hard: a cautious "certainty value" (between the average and the geometric mean, as a person who dislikes risk),
 * nudged by this turn's public claims on lockers still closed, each weighted by that tipster's public honesty record.
 */
export function brokerWorth(level, view) {
  const left = boardLeft(view);
  if (!left.length) return 0;
  const mean = left.reduce((sum, value) => sum + value, 0) / left.length;
  if (level !== 'hard') return mean;
  const geometric = Math.exp(left.reduce((sum, value) => sum + Math.log(Math.max(1, value)), 0) / left.length);
  let worth = (mean + geometric) / 2;
  // A trusted "High" on another locker makes ours less likely to be high, and a trusted "Low" more likely.
  const means = bandMeans(left);
  const players = new Map((view.players ?? []).map(player => [player.id, player]));
  const closed = new Set((view.turn.lockers ?? []).filter(locker => !locker.opened && !locker.own).map(locker => locker.number));
  for (const claim of view.turn.claims ?? []) {
    if (!claim.band || !closed.has(claim.locker) || claim.verdict || !means[claim.band]) continue;
    const record = players.get(claim.playerId)?.honesty ?? { checked: 0, honest: 0 };
    const trust = (record.honest + 1) / (record.checked + 2) - 0.5; // −0.5 … +0.5, 0 with no record
    worth -= trust * (means[claim.band] - mean) / Math.max(1, left.length - 1);
  }
  return Math.max(Math.min(...left), worth);
}

/**
 * The Night Broker: the bot's next command from its own view (publicOffer for its seat), or undefined. Only what a
 * phone in that seat knows: opened values, offers, public claims and honesty records, and, as a tipster, its own
 * told locker and lean. Never another locker's value, another tipster's lean or the Broker's seed.
 */
export function brokerMove(level, view, random) {
  const actions = new Set(view.availableActions ?? []);
  const turn = view.turn;
  if (actions.has('claim')) {
    const mine = view.mine ?? {};
    if (!mine.band || mine.opened) return { type: 'claim', band: 'none' };
    // Helpers tell the truth. Spoilers bluff: Easy always the opposite band, Medium usually, Hard mixes in truth.
    const truthful = mine.lean === 'helper' || random() < ({ easy: 0, medium: 0.2, hard: 0.35 }[level] ?? 0.2);
    if (truthful) return { type: 'claim', band: mine.band };
    const opposite = { low: 'high', high: 'low', middle: random() < 0.5 ? 'low' : 'high' }[mine.band];
    return { type: 'claim', band: level === 'easy' || random() < 0.7 ? opposite : pick(['low', 'middle', 'high'].filter(band => band !== mine.band), random) };
  }
  if (!turn) return undefined;
  if (actions.has('pick')) return { type: 'pick', locker: pick(turn.lockers.filter(locker => !locker.opened), random).number - 1 };
  // A bot contestant always asks the room once a round, before opening (the brief).
  if (actions.has('ask')) return { type: 'ask' };
  if (actions.has('open')) return { type: 'open', locker: pick(turn.lockers.filter(locker => !locker.opened && !locker.own), random).number - 1 };
  const choice = actions.has('decide') ? 'decide' : actions.has('vote') ? 'vote' : undefined;
  if (choice && turn.stage === 'offer') {
    const offer = turn.offers.at(-1);
    const worth = brokerWorth(level, view);
    const offerNumber = turn.offers.length;
    let take;
    if (level === 'easy') take = offerNumber >= 3 && offer > 0.6 * worth ? random() < 0.75 : random() < 0.08;
    else if (level === 'medium') take = offer >= 0.85 * worth || boardLeft(view).filter(value => value >= 1000).length <= 1 && offerNumber >= 2;
    else take = offer >= worth * (0.97 - 0.04 * random());
    return { type: choice, choice: take ? 'take' : 'play', stage: turn.stage, offerNumber };
  }
  if (choice && turn.stage === 'final') {
    // Keep or swap: no locker value is known, so a coin, except that Hard follows a trusted public claim on the other locker.
    let swap = random() < 0.5;
    if (level === 'hard') {
      const other = turn.lockers.find(locker => !locker.opened && !locker.own)?.number;
      const claim = (turn.claims ?? []).filter(entry => entry.locker === other && entry.band && !entry.verdict).at(-1);
      if (claim?.band === 'high') swap = true;
      if (claim?.band === 'low') swap = false;
    }
    return { type: choice, choice: swap ? 'swap' : 'keep', stage: turn.stage, offerNumber: turn.offers.length };
  }
  if (actions.has('spot')) {
    // Name the tipster with the most claims already shown to be bluffs this turn; with none, no guess.
    const bluffs = new Map();
    for (const claim of turn.claims ?? []) if (claim.verdict === 'bluff') bluffs.set(claim.playerId, (bluffs.get(claim.playerId) ?? 0) + 1);
    const top = [...bluffs].sort((a, b) => b[1] - a[1])[0];
    return { type: 'spot', target: top && (level !== 'easy' || random() < 0.6) ? top[0] : 'none' };
  }
  return undefined;
}

// Tumble Tray. The chute choice uses only the rounded tray picture every phone receives ([lighthouse, tier, x, y]
// per counter), never the exact tray, the seed or a landing offset.
const CHUTE_XS = Object.freeze({ 1: 20, 2: 40, 3: 60, 4: 80 });
const TRAY_FRONT_ZONE = 14; // counters on the bed this close to the front edge are "on the brink"
/** How good each chute looks from the picture: counters on the brink in front of it, the Lighthouse token counting five. */
export function chuteScores(picture, front) {
  return Object.fromEntries(Object.entries(CHUTE_XS).map(([id, x]) => [id, (picture ?? []).reduce((sum, [lighthouse, tier, cx, cy]) =>
    sum + (tier === 1 && cx >= x - 10 && cx <= x + 10 && cy > front - TRAY_FRONT_ZONE ? (lighthouse ? 5 : 1) : 0), 0)]));
}
/** Tumble Tray: which chute. Easy any chute; Medium leans to the best-looking one; Hard takes it, with a little noise. */
export function trayChute(level, picture, front, random) {
  const ids = Object.keys(CHUTE_XS).map(Number);
  if (level === 'easy') return pick(ids, random);
  const scores = chuteScores(picture, front);
  const sharp = level === 'hard' ? 3 : 1;
  return ids[weighted(ids.map(id => Math.exp(sharp * scores[id] / 2) + (level === 'hard' ? 0.05 : 0.4)), random)];
}

// Turnbuckle Tussle. A stat's value against the whole public roster (0 = the lowest anyone has, 1 = the highest).
const statRank = (stat, value) => {
  const values = ROSTER.map(item => item.stats[stat]);
  return values.filter(other => other < value).length / Math.max(1, values.length - 1);
};
/**
 * Turnbuckle Tussle: the stat to call from the bot's own card (its phone's `me.card`, a public card face), with a
 * seeded bias towards its best stat. Easy weighs stats by value (often not the best); Medium takes its highest stat
 * three times in four; Hard the stat where its card ranks highest against the roster.
 */
export function slamStat(level, stats, random) {
  const values = STATS.map(stat => stats[stat]);
  if (level === 'easy') return STATS[weighted(values.map(value => value ** 2), random)];
  if (level === 'medium') {
    const order = STATS.map((stat, at) => ({ stat, value: values[at] })).sort((a, b) => b.value - a.value);
    return random() < 0.75 ? order[0].stat : order[1].stat;
  }
  return STATS.map(stat => ({ stat, rank: statRank(stat, stats[stat]) + stats[stat] / 1000 })).sort((a, b) => b.rank - a.rank)[0].stat;
}
/** Use a Signature special when eligible: Easy rarely; Medium when its stat for this bout is weak; Hard when it is not already strong. */
export function slamSignature(level, stats, stat, random) {
  const rank = stats && stat ? statRank(stat, stats[stat]) : 0.5;
  if (level === 'easy') return random() < 0.25;
  if (level === 'medium') return rank < 0.5 || random() < 0.2;
  return rank < 0.8;
}

/**
 * Turnbuckle Tussle · Main Event: the bot's next step, from its own phone's view (`view.me`) and the strategies the
 * balance simulation measured (main-event-strategy.js), which read only public hit points and momentum and the
 * bot's own legal moves. Easy plays the random strategy, Medium the avenger (hits back), Hard the saver (keeps
 * momentum for a Finisher). Picks are any free wrestler; reactions are the simulation's guesses.
 */
export const MAIN_EVENT_STRATEGY = Object.freeze({ easy: 'random', medium: 'avenger', hard: 'saver' });
export function mainEventMove(level, view, state, random) {
  const me = view.me;
  const rng = rngFrom(random);
  if (me.canPick) {
    const free = (view.pool ?? []).filter(item => !item.takenBy);
    return free.length ? { type: 'pick', wrestlerId: rng.pick(free).id } : undefined;
  }
  if (me.canSpin) return { type: 'spin' };
  // Out of a Battle Royal or Gauntlet: cheer for a wrestler still in the ring (Hard backs the one with the most hit points).
  if (me.canCheer) {
    const inRing = view.players.filter(player => player.status === 'in');
    if (!inRing.length) return undefined;
    const pick = level === 'hard' ? inRing.reduce((best, item) => item.hp > best.hp ? item : best) : rng.pick(inRing);
    return { type: 'cheer', winnerId: pick.id };
  }
  if (me.canReact) return { type: 'react', ...mainEventReact(rng) };
  // Tournament ringside call: any wrestler in the bout on now (Hard backs the one with the most hit points).
  if (me.canCall) {
    const bout = view.bracket?.rounds.flatMap(round => round.bouts).find(item => item.id === view.boutId);
    const fighters = (bout?.players ?? []).map(id => view.players.find(player => player.id === id)).filter(Boolean);
    if (!fighters.length) return undefined;
    const pick = level === 'hard' ? fighters.reduce((best, item) => item.hp > best.hp ? item : best) : rng.pick(fighters);
    return { type: 'call', winnerId: pick.id };
  }
  if (me.canAct && view.ruleset === 'move-match') {
    const options = me.targets.flatMap(targetId => (me.moves[targetId] ?? []).filter(move => move.ok)
      .map(move => ({targetId, moveId:move.id, damage:move.damage})));
    if (!options.length) return undefined;
    const outcomes = new Map((state?.log ?? view.log ?? (view.lastTurn ? [view.lastTurn] : [])).flatMap(entry => entry.events).filter(e => e.type === 'attack' && e.attackerId === me.id)
      .map(e => [e.targetId + ':' + e.moveId, e.result]));
    const weight = option => {
      const seen = outcomes.get(option.targetId + ':' + option.moveId);
      return seen === 'hit' ? 6 + option.damage : seen === 'blocked' ? 0 : 2 + option.damage;
    };
    const best = Math.max(...options.map(weight));
    const pick = rng.pick(level === 'easy' ? options : options.filter(option => weight(option) === best));
    return {type:'attack', targetId:pick.targetId, moveId:pick.moveId};
  }
  if (me.canAct) {
    const choice = mainEventChoose(MAIN_EVENT_STRATEGY[level] ?? 'greedy', state, me.id, rng);
    return choice.type === 'tag' ? { type: 'tag', partnerId: choice.partnerId } : { type: 'attack', targetId: choice.targetId, moveId: choice.moveId };
  }
  return undefined;
}
