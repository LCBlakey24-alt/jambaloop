/**
 * The Night Broker: the authoritative sealed-locker rules engine.
 * Rules: docs/BRIEF_THE_OFFER_2026-12-13.md, built with the brief's recommended defaults
 * (docs/THE_OFFER_BUILD_2026-12-13.md). Fictional points only: no money, prize or wager.
 *
 * The state returned here holds every locker value, every tipster's told locker and lean, and the
 * game's secret wobble. It never leaves the server: clients only ever receive publicView(), a
 * whitelist built afresh for each viewer. The room adapter (offer-room.js) authenticates the actor
 * and supplies node:crypto randomness and the clock.
 */
import {createHash} from 'node:crypto';
import {readOfferRules, resolvedOfferFormat} from './public/offer-rules.js';
export {readOfferRules, resolvedOfferFormat};

export const RULES_VERSION = 'offer-2026-12-13';
export const LADDERS = Object.freeze({
  full:Object.freeze([1, 2, 5, 10, 25, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2500, 5000, 7500, 10000]),
  quick:Object.freeze([1, 5, 25, 75, 150, 300, 500, 1000, 2500, 5000, 7500, 10000]),
});
/** Lockers opened in each round; an offer follows every round. */
export const SCHEDULES = Object.freeze({full:Object.freeze([5, 4, 3, 3, 2, 1]), quick:Object.freeze([4, 3, 2, 1])});
/** The Broker's rising factor by offer number, in hundredths (0.22 is 22). */
export const FACTORS = Object.freeze({full:Object.freeze([22, 34, 46, 60, 76, 90]), quick:Object.freeze([30, 50, 70, 88])});
/** Drawn once per game and the same for every contestant, in hundredths. */
export const TEMPERAMENTS = Object.freeze({cautious:-4, even:0, generous:4});
export const TEMPERAMENT_IDS = Object.freeze(['cautious', 'even', 'generous']);
export const WOBBLE_LIMIT = 6;
export const ASK_MS = 15_000;
export const REVEAL_STEP_MS = 2600;
export const SPOT_BONUS = 100;
export const CLAIM_BANDS = Object.freeze(['low', 'middle', 'high']);
export const TEAM_NAMES = Object.freeze([['Platform 1', '#f2c36b'], ['Platform 2', '#5fd3c4'], ['Platform 3', '#f29b8a'], ['Platform 4', '#a9b8ff']]);

const TOKEN = /^[A-Za-z0-9._:-]{1,96}$/;
const RECEIPT_LIMIT = 256;
const copy = value => structuredClone(value);
const sum = values => values.reduce((total, value) => total + value, 0);

/** Low 1–75, Middle up to 750, High 1,000 and over. The same edges serve both ladders. */
export const bandOf = value => value <= 75 ? 'low' : value < 1000 ? 'middle' : 'high';

/** Two significant figures (339 → 340, 1,234 → 1,200); values under 100 stay whole. */
export function round2sf(value) {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value < 100) return Math.max(1, Math.round(value));
  const step = 10 ** (Math.floor(Math.log10(value)) - 1);
  return Math.round(value / step) * step;
}

/**
 * The published formula. `unopened` is every unopened value including the contestant's own locker;
 * `offerIndex` counts from 0. Identical boards at the same offer number always get the same offer.
 */
export function brokerOffer({size, offerIndex, unopened, temperament, wobble}) {
  const factors = FACTORS[size];
  if (!factors || !Number.isInteger(offerIndex) || offerIndex < 0 || offerIndex >= factors.length) throw new RangeError('Unknown offer number.');
  if (!Array.isArray(unopened) || unopened.length < 2) throw new RangeError('An offer needs at least two unopened lockers.');
  const hundredths = factors[offerIndex] + (TEMPERAMENTS[temperament] ?? 0) + (wobble?.[offerIndex] ?? 0);
  const raw = sum(unopened) * hundredths / (100 * unopened.length);
  const clamped = Math.min(Math.max(raw, Math.min(...unopened)), Math.max(...unopened));
  return round2sf(clamped);
}

const digest = (seed, label) => createHash('sha256').update('the offer\0' + seed + '\0' + label).digest();

/** The game's temperament and secret wobble, derived from its private seed only. */
export function brokerMood(seed, size) {
  if (typeof seed !== 'string' || seed.length < 8) throw new TypeError('Supply a private seed for the Broker.');
  const temperament = TEMPERAMENT_IDS[digest(seed, 'temperament')[0] % TEMPERAMENT_IDS.length];
  const wobble = FACTORS[size].map((_, index) => digest(seed, 'wobble:' + index)[0] % (2 * WOBBLE_LIMIT + 1) - WOBBLE_LIMIT);
  return {temperament, wobble};
}

export const temperamentHint = temperament => ({
  cautious:'The Broker sounds cautious tonight.', even:'The Broker sounds even-handed tonight.', generous:'The Broker sounds generous tonight.',
})[temperament] ?? '';

function shuffled(list, randomInt) {
  const out = [...list];
  for (let index = out.length - 1; index > 0; index--) {
    const other = randomInt(index + 1);
    if (!Number.isInteger(other) || other < 0 || other > index) throw new RangeError('randomInt returned a value outside its requested range.');
    [out[index], out[other]] = [out[other], out[index]];
  }
  return out;
}

const parseKey = key => ({kind:key.slice(0, 1) === 't' ? 'team' : 'player', id:key.slice(2)});

/** Player IDs who play the contestant turn for this key. */
function membersOf(state, key) {
  const {kind, id} = parseKey(key);
  return kind === 'team' ? state.teams.find(team => team.id === id)?.members ?? [] : [id];
}

/**
 * In a team turn the locker hand rotates (big groups, 19 December 2026): one member picks the team's locker,
 * then each locker is opened by the next member along, so everyone on a big team takes part and each phone has
 * one current action instead of a race to tap. A member who is away (`present` is the set of connected player
 * IDs) is skipped. The team still votes together on every offer and the final swap. Returns the player ID who
 * holds the hand, or null outside a team turn's pick and open stages.
 */
export function teamHand(state, present) {
  const turn = state.turn;
  if (state.format !== 'teams' || state.phase !== 'turn' || !turn || !['pick', 'open', 'ask'].includes(turn.stage)) return null;
  const members = membersOf(state, turn.contestant);
  if (!members.length) return null;
  const start = (turn.moves ?? 0) % members.length;
  for (let step = 0; step < members.length; step++) {
    const id = members[(start + step) % members.length];
    if (!present || present.has(id)) return id;
  }
  return members[start];
}

function tipstersFor(state, key) {
  const members = new Set(membersOf(state, key));
  return state.players.filter(player => !members.has(player.id)).map(player => player.id);
}

/**
 * Start a game. `contestants` (draw format) is the adapter's fair draw of player IDs; `randomInt`
 * must be node:crypto.randomInt; `seed` a fresh private value per game.
 */
export function createGame({gameId, players, rules, contestants}, {randomInt, seed, now = Date.now()} = {}) {
  if (typeof gameId !== 'string' || !TOKEN.test(gameId)) throw new TypeError('Supply a fresh non-secret gameId.');
  if (typeof randomInt !== 'function') throw new TypeError('Supply a trusted randomInt.');
  const settled = readOfferRules(rules);
  if (!settled) throw new TypeError('Check The Night Broker rules.');
  if (!Array.isArray(players) || players.length < 2 || players.length > 30) throw new TypeError('The Night Broker needs 2–30 player slots.');
  const ids = new Set();
  const roster = players.map(player => {
    if (!player || typeof player.id !== 'string' || !TOKEN.test(player.id) || ids.has(player.id)
      || typeof player.name !== 'string' || !player.name.trim() || player.name.length > 60) throw new TypeError('Players need unique IDs and names.');
    ids.add(player.id);
    return {id:player.id, name:player.name.trim()};
  });
  const format = resolvedOfferFormat(settled, roster.length);
  const mood = brokerMood(seed, settled.size);
  let teams = [];
  let queue;
  if (format === 'teams') {
    const count = Math.max(2, Math.min(settled.teams, roster.length));
    const order = shuffled(roster.map(player => player.id), randomInt);
    teams = Array.from({length:count}, (_, index) => ({id:'team' + (index + 1), name:TEAM_NAMES[index][0], color:TEAM_NAMES[index][1], members:[], captainId:null}));
    order.forEach((id, index) => teams[index % count].members.push(id));
    for (const team of teams) team.captainId = team.members[0];
    queue = shuffled(teams.map(team => 't:' + team.id), randomInt);
  } else if (format === 'draw') {
    const drawn = Array.isArray(contestants) ? contestants.filter(id => ids.has(id)) : [];
    if (drawn.length < 1 || new Set(drawn).size !== drawn.length) throw new TypeError('Supply the drawn contestants.');
    queue = drawn.map(id => 'p:' + id);
  } else {
    queue = shuffled(roster.map(player => 'p:' + player.id), randomInt);
  }
  const state = {
    schemaVersion:1, rulesVersion:RULES_VERSION, gameId, rules:settled, format,
    seed, temperament:mood.temperament, wobble:mood.wobble,
    players:roster, teams, order:[...queue], queue, movedOn:[], played:[], didNotPlay:[],
    suspended:{}, results:{}, earnings:Object.fromEntries(roster.map(player => [player.id, 0])),
    honesty:Object.fromEntries(roster.map(player => [player.id, {checked:0, honest:0}])),
    leanBag:[], turnNumber:0, turnId:'', revision:0, phase:'turn', turn:null, latestEvent:null, receipts:[],
  };
  startNextTurn(state, randomInt, now);
  return state;
}

function drawLean(state, randomInt) {
  if (!state.leanBag.length) {
    const half = Math.max(1, Math.ceil(state.players.length / 2));
    state.leanBag = shuffled([...Array(half).fill('helper'), ...Array(half).fill('spoiler')], randomInt);
  }
  return state.leanBag.pop();
}

function startNextTurn(state, randomInt, now) {
  const key = state.queue.shift();
  if (!key) {
    finishGame(state);
    return;
  }
  state.turnNumber++;
  state.turnId = state.gameId + ':' + state.turnNumber;
  const saved = state.suspended[key];
  if (saved) {
    delete state.suspended[key];
    state.turn = saved;
    state.turn.ask = null;
    if (state.turn.stage === 'ask') state.turn.stage = 'open';
    state.turn.votes = {};
    state.phase = 'turn';
    state.latestEvent = {type:'turn-resume', contestant:key};
    return;
  }
  const values = shuffled(LADDERS[state.rules.size], randomInt);
  state.turn = {
    contestant:key, stage:'pick', lockers:values, own:null, opened:[], round:0, openedThisRound:0, askedRound:-1, moves:0,
    offers:[], tips:{}, leans:{}, claims:[], ask:null, votes:{}, voteOrder:[], decision:null, spotGuess:null,
    reveal:null, earnings:{}, spotBonus:0,
  };
  for (const id of shuffled(tipstersFor(state, key), randomInt)) state.turn.leans[id] = drawLean(state, randomInt);
  state.phase = 'turn';
  state.latestEvent = {type:'turn-start', contestant:key};
}

/** Unopened locker indexes other than the contestant's own. */
const closedOthers = turn => turn.lockers.map((_, index) => index).filter(index => index !== turn.own && !turn.opened.includes(index));
const unopenedValues = turn => turn.lockers.filter((_, index) => !turn.opened.includes(index));

/** Deal a locker to each tipster without one (or whose locker has opened), preferring lockers nobody knows. */
function dealTips(state, randomInt) {
  const turn = state.turn;
  const candidates = closedOthers(turn);
  if (!candidates.length) return;
  const known = new Map(candidates.map(index => [index, 0]));
  for (const index of Object.values(turn.tips)) if (known.has(index)) known.set(index, known.get(index) + 1);
  for (const id of shuffled(Object.keys(turn.leans), randomInt)) {
    if (known.has(turn.tips[id])) continue;
    const least = Math.min(...known.values());
    const pool = candidates.filter(index => known.get(index) === least);
    const pick = pool[randomInt(pool.length)];
    turn.tips[id] = pick;
    known.set(pick, known.get(pick) + 1);
  }
}

function setVerdicts(state, lockerIndex) {
  const turn = state.turn;
  for (const claim of turn.claims) {
    if (claim.band === null || claim.locker !== lockerIndex || claim.verdict) continue;
    claim.verdict = bandOf(turn.lockers[lockerIndex]) === claim.band ? 'honest' : 'bluff';
    const record = state.honesty[claim.playerId];
    if (record) { record.checked++; if (claim.verdict === 'honest') record.honest++; }
  }
}

function makeOffer(state) {
  const turn = state.turn;
  const offer = brokerOffer({size:state.rules.size, offerIndex:turn.offers.length, unopened:unopenedValues(turn),
    temperament:state.temperament, wobble:state.wobble});
  turn.offers.push(offer);
  turn.stage = 'offer';
  turn.votes = {};
  turn.voteOrder = [];
  state.latestEvent = {type:'offer', offer, offerNumber:turn.offers.length};
}

function decide(state, choice, now) {
  const turn = state.turn;
  const final = turn.lockers.map((_, index) => index).filter(index => !turn.opened.includes(index));
  if (choice === 'take') {
    const offer = turn.offers.at(-1);
    turn.decision = {kind:'deal', result:offer, offerNumber:turn.offers.length, locker:turn.own};
  } else if (choice === 'play') {
    if (turn.round < SCHEDULES[state.rules.size].length) {
      turn.stage = 'open';
      turn.openedThisRound = 0;
      state.latestEvent = {type:'play-on', offerNumber:turn.offers.length};
      return;
    }
    if (state.rules.finalSwap) {
      turn.stage = 'final';
      turn.votes = {};
      turn.voteOrder = [];
      state.latestEvent = {type:'final'};
      return;
    }
    turn.decision = {kind:'keep', result:turn.lockers[turn.own], locker:turn.own};
  } else {
    const other = final.find(index => index !== turn.own);
    const locker = choice === 'swap' ? other : turn.own;
    turn.decision = {kind:choice, result:turn.lockers[locker], locker};
  }
  turn.votes = {};
  turn.voteOrder = [];
  if (state.rules.spot && Object.keys(turn.leans).length) {
    turn.stage = 'spot';
    state.latestEvent = {type:'decided', kind:turn.decision.kind};
    return;
  }
  beginReveal(state, now);
}

function beginReveal(state, now) {
  const turn = state.turn;
  turn.stage = 'reveal';
  turn.reveal = {stage:1, nextAt:now + REVEAL_STEP_MS};
  // Every claim is checked as its locker comes out of the hall.
  for (const index of closedOthers(turn)) setVerdicts(state, index);
  state.latestEvent = {type:'reveal', kind:turn.decision.kind};
}

function settleTurn(state) {
  const turn = state.turn;
  const result = turn.decision.result;
  const best = Math.max(0, ...turn.offers);
  const earnings = {};
  for (const [id, lean] of Object.entries(turn.leans)) {
    earnings[id] = lean === 'helper' ? Math.round(result / 10) : Math.round(Math.max(0, best - result) / 10);
    state.earnings[id] = (state.earnings[id] ?? 0) + earnings[id];
  }
  turn.earnings = earnings;
  if (turn.spotGuess && turn.spotGuess !== 'none' && turn.leans[turn.spotGuess] === 'spoiler') turn.spotBonus = SPOT_BONUS;
  state.results[turn.contestant] = {result, bestOffer:best, kind:turn.decision.kind, offerNumber:turn.decision.offerNumber ?? null,
    spotBonus:turn.spotBonus, offers:[...turn.offers]};
  state.played.push(turn.contestant);
}

/** Advance due timers: the claim window closing and staged reveal steps. Returns true when anything changed. */
export function tick(state, {now = Date.now(), present} = {}) {
  const turn = state.turn;
  if (!turn || state.phase !== 'turn') return false;
  let changed = false;
  if (turn.stage === 'ask' && turn.ask) {
    const waiting = Object.keys(turn.leans).filter(id => !(id in turn.ask.claims) && (!present || present.has(id)));
    if (now >= turn.ask.endsAt || !waiting.length) { closeAsk(state); changed = true; }
  }
  if (['offer', 'final'].includes(turn.stage) && state.format === 'teams' && present && settleVotes(state, present, now)) changed = true;
  while (turn.stage === 'reveal' && turn.reveal && turn.reveal.stage < 3 && now >= turn.reveal.nextAt) {
    turn.reveal.stage++;
    turn.reveal.nextAt = turn.reveal.stage < 3 ? turn.reveal.nextAt + REVEAL_STEP_MS : null;
    if (turn.reveal.stage === 3) finishReveal(state);
    changed = true;
  }
  if (changed) state.revision++;
  return changed;
}

/** The next moment tick() has something to do, or undefined. */
export function nextDeadline(state) {
  const turn = state.turn;
  if (!turn || state.phase !== 'turn') return undefined;
  if (turn.stage === 'ask' && turn.ask) return turn.ask.endsAt;
  if (turn.stage === 'reveal' && turn.reveal?.nextAt) return turn.reveal.nextAt;
  return undefined;
}

/** Move stored deadlines on by the time a sealed room spent away (a restore). */
export function shiftDeadlines(state, gap) {
  const turn = state?.turn;
  if (!turn || !(gap > 0)) return;
  if (turn.ask?.endsAt) turn.ask.endsAt += gap;
  if (turn.reveal?.nextAt) turn.reveal.nextAt += gap;
}

function closeAsk(state) {
  const turn = state.turn;
  const {round, claims} = turn.ask;
  for (const id of Object.keys(turn.leans)) {
    const band = claims[id] ?? null;
    turn.claims.push({playerId:id, round, band:CLAIM_BANDS.includes(band) ? band : null,
      locker:CLAIM_BANDS.includes(band) ? turn.tips[id] : null, verdict:null});
  }
  turn.ask = null;
  turn.stage = 'open';
  state.latestEvent = {type:'claims', round};
}

function finishReveal(state) {
  settleTurn(state);
  state.turn.stage = 'done';
  state.phase = 'turn-result';
  state.latestEvent = {type:'turn-result', contestant:state.turn.contestant};
}

function finishGame(state) {
  state.phase = 'finished';
  state.turn = null;
  state.latestEvent = {type:'finished'};
}

/** Majority of the present team's votes, once every present member has voted. Ties go to the team captain. */
function settleVotes(state, present, now) {
  const turn = state.turn;
  const members = membersOf(state, turn.contestant);
  const voters = Object.keys(turn.votes);
  if (!voters.length || members.some(id => present.has(id) && !(id in turn.votes))) return false;
  const tally = {};
  for (const choice of Object.values(turn.votes)) tally[choice] = (tally[choice] ?? 0) + 1;
  const top = Math.max(...Object.values(tally));
  const leaders = Object.keys(tally).filter(choice => tally[choice] === top);
  const team = state.teams.find(entry => entry.id === parseKey(turn.contestant).id);
  const choice = leaders.length === 1 ? leaders[0]
    : leaders.includes(turn.votes[team?.captainId]) ? turn.votes[team.captainId]
    : turn.votes[turn.voteOrder.find(id => leaders.includes(turn.votes[id]))];
  decide(state, choice, now);
  return true;
}

function reject(state, code, message) {
  return {ok:false, state, duplicate:false, error:{code, message}};
}

const fingerprint = command => JSON.stringify([command.gameId, command.turnId, command.revision ?? null, command.type,
  command.locker ?? null, command.choice ?? null, command.band ?? null, command.target ?? null]);

/** Actions that do not need the latest revision: concurrent claims and team votes check their own round instead. */
const looseTypes = new Set(['claim', 'vote']);

/**
 * trustedActor is server-derived: {role:'player', playerId} or {role:'host'}. A failed or retried call never
 * changes its input. `present` is the set of connected player IDs (claim windows and team votes settle on it).
 * Only the adapter may set allowDisconnectedPass, after checking the contestant is away and the TV (or a covering
 * captain) asked.
 */
export function act(state, trustedActor, command, {randomInt, now = Date.now(), present, allowDisconnectedPass = false} = {}) {
  const actorKey = trustedActor?.role === 'host' ? 'host' : trustedActor?.role === 'player'
    && state.players.some(player => player.id === trustedActor.playerId) ? 'player:' + trustedActor.playerId : null;
  if (!actorKey) return reject(state, 'FORBIDDEN', 'Join this game before taking an action.');
  if (!command || typeof command.actionId !== 'string' || !TOKEN.test(command.actionId)) return reject(state, 'INVALID_ACTION', 'Supply a valid action ID.');
  const receiptKey = JSON.stringify([actorKey, command.actionId]);
  const signature = fingerprint(command);
  const previous = state.receipts.find(receipt => receipt.key === receiptKey);
  if (previous) return previous.signature === signature ? {ok:true, state, duplicate:true}
    : reject(state, 'ACTION_ID_REUSED', 'This action ID was already used for a different request.');
  if (command.gameId !== state.gameId || command.turnId !== state.turnId
    || (!looseTypes.has(command.type) && command.revision !== state.revision)) {
    return reject(state, 'STALE_ACTION', 'The game has moved on. Your screen has the latest view.');
  }
  if (state.phase === 'finished') return reject(state, 'GAME_FINISHED', 'This game has finished.');
  if (typeof randomInt !== 'function') return reject(state, 'UNAVAILABLE', 'The server could not prepare this action.');
  const turn = state.turn;
  const playerId = trustedActor.role === 'player' ? trustedActor.playerId : null;
  const members = turn ? membersOf(state, turn.contestant) : [];
  const isContestant = playerId !== null && members.includes(playerId);
  const teams = state.format === 'teams';
  const type = command.type;

  if (type === 'advance') {
    if (trustedActor.role !== 'host') return reject(state, 'FORBIDDEN', 'Only the TV host or captain moves on.');
    if (!(state.phase === 'turn-result' || turn?.stage === 'reveal')) return reject(state, 'WRONG_PHASE', 'Finish this turn first.');
  } else if (type === 'pass') {
    if (trustedActor.role !== 'host') return reject(state, 'FORBIDDEN', 'Only the TV host can move on from an away contestant.');
    if (state.phase !== 'turn' || ['reveal', 'done'].includes(turn.stage)) return reject(state, 'WRONG_PHASE', 'This turn has already been decided.');
    if (!allowDisconnectedPass) return reject(state, 'PLAYER_CONNECTED', 'Wait for the contestant’s phone to reconnect.');
  } else if (type === 'claim') {
    if (state.phase !== 'turn' || turn.stage !== 'ask' || !turn.ask) return reject(state, 'WRONG_PHASE', 'The room is not being asked right now.');
    if (command.round !== turn.ask.round) return reject(state, 'STALE_ACTION', 'That question to the room has closed.');
    if (!playerId || !(playerId in turn.leans)) return reject(state, 'FORBIDDEN', 'Only tipsters answer the room.');
    if (playerId in turn.ask.claims) return reject(state, 'ALREADY_CLAIMED', 'You have already answered.');
    if (command.band !== 'none' && !CLAIM_BANDS.includes(command.band)) return reject(state, 'INVALID_BAND', 'Choose Low, Middle, High or No comment.');
  } else if (type === 'vote') {
    if (!teams) return reject(state, 'INVALID_ACTION', 'Votes are for team turns.');
    if (state.phase !== 'turn' || !['offer', 'final'].includes(turn.stage)) return reject(state, 'WRONG_PHASE', 'There is nothing to vote on.');
    if (!isContestant) return reject(state, 'NOT_YOUR_TURN', 'Only the playing team votes.');
    if (command.offerNumber !== turn.offers.length || command.stage !== turn.stage) return reject(state, 'STALE_ACTION', 'That vote has closed.');
    const allowed = turn.stage === 'offer' ? ['take', 'play'] : ['keep', 'swap'];
    if (!allowed.includes(command.choice)) return reject(state, 'INVALID_CHOICE', 'Choose one of the buttons.');
  } else {
    if (!isContestant) return reject(state, 'NOT_YOUR_TURN', 'Only the contestant can do that.');
    if (state.phase !== 'turn') return reject(state, 'WRONG_PHASE', 'Wait for the next turn.');
    const hand = ['pick', 'open', 'ask'].includes(type) ? teamHand(state, present) : null;
    if (hand && hand !== playerId) {
      const name = state.players.find(player => player.id === hand)?.name ?? 'A teammate';
      return reject(state, 'NOT_YOUR_TURN', `${name} has the lockers for your team just now. Your vote counts on the offers.`);
    }
    const lockerOk = Number.isInteger(command.locker) && command.locker >= 0 && command.locker < turn.lockers.length;
    if (type === 'pick') {
      if (turn.stage !== 'pick') return reject(state, 'WRONG_PHASE', 'Your locker is already chosen.');
      if (!lockerOk) return reject(state, 'INVALID_LOCKER', 'Choose a locker on the grid.');
    } else if (type === 'open') {
      if (turn.stage !== 'open') return reject(state, 'WRONG_PHASE', 'You cannot open a locker now.');
      if (!lockerOk || command.locker === turn.own || turn.opened.includes(command.locker)) return reject(state, 'INVALID_LOCKER', 'Choose a closed locker that is not yours.');
    } else if (type === 'ask') {
      if (turn.stage !== 'open' || turn.openedThisRound !== 0 || turn.askedRound === turn.round) return reject(state, 'WRONG_PHASE', 'Ask the room once, before opening this round.');
      if (!Object.keys(turn.leans).length) return reject(state, 'WRONG_PHASE', 'There is nobody to ask.');
    } else if (type === 'decide') {
      if (teams) return reject(state, 'INVALID_ACTION', 'Your team votes on this.');
      const allowed = turn.stage === 'offer' ? ['take', 'play'] : turn.stage === 'final' ? ['keep', 'swap'] : [];
      if (!allowed.includes(command.choice)) return reject(state, 'WRONG_PHASE', 'Choose one of the buttons.');
    } else if (type === 'spot') {
      if (turn.stage !== 'spot') return reject(state, 'WRONG_PHASE', 'There is no spoiler to spot now.');
      if (teams && playerId !== state.teams.find(team => team.id === parseKey(turn.contestant).id)?.captainId) return reject(state, 'NOT_YOUR_TURN', 'Your team captain names the spoiler.');
      if (command.target !== 'none' && !(command.target in turn.leans)) return reject(state, 'INVALID_TARGET', 'Choose a tipster, or No guess.');
    } else return reject(state, 'INVALID_ACTION', 'That action is not available.');
  }

  const next = copy(state);
  const nextTurn = next.turn;
  try {
    if (type === 'advance') {
      if (nextTurn?.stage === 'reveal') {
        // An early Next completes the staged reveal; the following press moves on.
        nextTurn.reveal.stage = 3;
        nextTurn.reveal.nextAt = null;
        finishReveal(next);
      } else {
        next.turn = null;
        startNextTurn(next, randomInt, now);
      }
    } else if (type === 'pass') {
      const key = nextTurn.contestant;
      const othersFresh = next.queue.some(entry => !next.movedOn.includes(entry));
      if (othersFresh || (next.queue.length && !next.movedOn.includes(key))) {
        nextTurn.ask = null;
        if (nextTurn.stage === 'ask') nextTurn.stage = 'open';
        next.suspended[key] = nextTurn;
        next.queue.push(key);
        if (!next.movedOn.includes(key)) next.movedOn.push(key);
        next.latestEvent = {type:'moved-on', contestant:key};
      } else {
        next.didNotPlay.push(key);
        next.latestEvent = {type:'did-not-play', contestant:key};
      }
      const event = next.latestEvent;
      next.turn = null;
      startNextTurn(next, randomInt, now);
      next.latestEvent = {...next.latestEvent, after:event};
    } else if (type === 'claim') {
      nextTurn.ask.claims[playerId] = command.band;
      const waiting = Object.keys(nextTurn.leans).filter(id => !(id in nextTurn.ask.claims) && (!present || present.has(id)));
      if (!waiting.length) closeAsk(next);
    } else if (type === 'vote') {
      if (!(playerId in nextTurn.votes)) nextTurn.voteOrder.push(playerId);
      nextTurn.votes[playerId] = command.choice;
      settleVotes(next, present ?? new Set(members), now);
    } else if (type === 'pick') {
      nextTurn.own = command.locker;
      nextTurn.moves = (nextTurn.moves ?? 0) + 1;
      nextTurn.stage = 'open';
      dealTips(next, randomInt);
      next.latestEvent = {type:'picked', locker:command.locker};
    } else if (type === 'open') {
      nextTurn.opened.push(command.locker);
      nextTurn.moves = (nextTurn.moves ?? 0) + 1;
      nextTurn.openedThisRound++;
      setVerdicts(next, command.locker);
      next.latestEvent = {type:'opened', locker:command.locker, value:nextTurn.lockers[command.locker]};
      if (nextTurn.openedThisRound >= SCHEDULES[next.rules.size][nextTurn.round]) {
        nextTurn.round++;
        nextTurn.openedThisRound = 0;
        makeOffer(next);
        // A tipster whose locker came out is dealt a new one with the offer.
        dealTips(next, randomInt);
      }
    } else if (type === 'ask') {
      nextTurn.askedRound = nextTurn.round;
      nextTurn.stage = 'ask';
      nextTurn.ask = {round:nextTurn.round, endsAt:now + ASK_MS, claims:{}};
      next.latestEvent = {type:'ask', round:nextTurn.round};
      // Nobody to hear the question: it closes at once, every claim "No comment".
      if (present && !Object.keys(nextTurn.leans).some(id => present.has(id))) closeAsk(next);
    } else if (type === 'decide') {
      decide(next, command.choice, now);
    } else if (type === 'spot') {
      nextTurn.spotGuess = command.target;
      beginReveal(next, now);
    }
  } catch {
    return reject(state, 'UNAVAILABLE', 'The server could not prepare this action.');
  }
  next.revision++;
  next.receipts.push({key:receiptKey, signature});
  if (next.receipts.length > RECEIPT_LIMIT) next.receipts.splice(0, next.receipts.length - RECEIPT_LIMIT);
  return {ok:true, state:next, duplicate:false};
}

/** Each ranked player's score under the room's ranking rule. */
/** Best result only (host setting), and always for a contestant draw, where contestants rank by result alone. */
const bestOnly = state => state.rules.ranking === 'best' || state.format === 'draw';

export function scores(state) {
  const rows = [];
  for (const player of state.players) {
    const key = [...state.played].find(entry => membersOf(state, entry).includes(player.id));
    if (!key) continue;
    const outcome = state.results[key];
    const earned = state.earnings[player.id] ?? 0;
    const total = outcome.result + outcome.spotBonus + earned;
    rows.push({id:player.id, result:outcome.result, earned, spotBonus:outcome.spotBonus, total,
      score:bestOnly(state) ? outcome.result : total});
  }
  return rows;
}

/** Final places by player ID. Equal scores share a place; Best result breaks ties on tipster earnings. */
export function ranks(state) {
  if (state.phase !== 'finished') return new Map();
  const rows = scores(state);
  const compare = (a, b) => b.score - a.score || (bestOnly(state) ? b.earned - a.earned : 0);
  rows.sort(compare);
  const places = new Map();
  rows.forEach((row, index) => places.set(row.id, index && compare(rows[index - 1], row) === 0 ? places.get(rows[index - 1].id) : index + 1));
  return places;
}

function contestantInfo(state, key) {
  if (!key) return null;
  const {kind, id} = parseKey(key);
  if (kind === 'team') {
    const team = state.teams.find(entry => entry.id === id);
    return {key, kind, id, name:team?.name ?? 'Team', color:team?.color, members:[...(team?.members ?? [])], captainId:team?.captainId};
  }
  return {key, kind, id, name:state.players.find(player => player.id === id)?.name ?? 'Player', members:[id]};
}

/**
 * A detached whitelist for one viewer. `viewerId` is a public roster ID (never a session key); the TV passes
 * null and gets a neutral view. Nothing unopened, no tip and no lean appears unless its reveal stage has come,
 * except the viewer's own tip and lean.
 */
export function publicView(state, viewerId = null, {present} = {}) {
  const turn = state.turn;
  const names = new Map(state.players.map(player => [player.id, player.name]));
  const ladder = LADDERS[state.rules.size];
  const view = {
    schemaVersion:state.schemaVersion, rulesVersion:state.rulesVersion, gameId:state.gameId, turnId:state.turnId,
    turnNumber:state.turnNumber, revision:state.revision, phase:state.phase, size:state.rules.size,
    finalSwap:state.rules.finalSwap, ranking:bestOnly(state) ? 'best' : 'total', spot:state.rules.spot, format:state.format,
    schedule:[...SCHEDULES[state.rules.size]], ladder:[...ladder], temperamentHint:temperamentHint(state.temperament),
    players:state.players.map(player => ({id:player.id, name:player.name, earned:state.earnings[player.id] ?? 0,
      honesty:{...state.honesty[player.id]}, team:state.teams.find(team => team.members.includes(player.id))?.id})),
    teams:state.teams.map(team => ({id:team.id, name:team.name, color:team.color, members:[...team.members], captainId:team.captainId})),
    queue:state.queue.map(key => ({...contestantInfo(state, key), movedOn:state.movedOn.includes(key)})),
    played:state.played.map(key => ({...contestantInfo(state, key), result:state.results[key].result,
      kind:state.results[key].kind, bestOffer:state.results[key].bestOffer, spotBonus:state.results[key].spotBonus})),
    didNotPlay:state.didNotPlay.map(key => contestantInfo(state, key)),
    latestEvent:state.latestEvent ? whitelistEvent(state.latestEvent) : null,
    availableActions:[],
  };
  if (state.phase === 'finished') {
    const places = ranks(state);
    view.standings = scores(state).map(row => ({...row, name:names.get(row.id), rank:places.get(row.id)}))
      .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
    const tipsters = state.players.map(player => ({id:player.id, name:player.name, earned:state.earnings[player.id] ?? 0}))
      .filter(row => row.earned > 0).sort((a, b) => b.earned - a.earned);
    view.sharpest = tipsters.length ? tipsters.filter(row => row.earned === tipsters[0].earned).map(row => ({id:row.id, name:row.name, earned:row.earned})) : [];
    return view;
  }
  if (!turn) return view;
  const contestant = contestantInfo(state, turn.contestant);
  const isContestant = viewerId !== null && contestant.members.includes(viewerId);
  const revealStage = turn.stage === 'done' ? 3 : turn.stage === 'reveal' ? turn.reveal.stage : 0;
  const decided = turn.decision;
  const showOthers = revealStage >= 1;
  const showOwn = revealStage >= 2;
  const showLeans = revealStage >= 3;
  const openedValues = new Set(turn.opened.map(index => turn.lockers[index]));
  const lockers = turn.lockers.map((value, index) => {
    const opened = turn.opened.includes(index);
    const own = index === turn.own;
    const visible = opened || (showOthers && !own) || (own && showOwn);
    return {number:index + 1, own, opened, ...(visible && {value}), ...(visible && !opened && {revealed:true}),
      ...(decided && decided.locker === index && showOwn && {final:true})};
  });
  view.turn = {
    contestant, stage:turn.stage, lockerCount:turn.lockers.length, own:turn.own === null ? null : turn.own + 1,
    round:turn.round, rounds:SCHEDULES[state.rules.size].length,
    toOpen:turn.stage === 'open' ? SCHEDULES[state.rules.size][turn.round] - turn.openedThisRound : 0,
    lockers, openedOrder:turn.opened.map(index => ({number:index + 1, value:turn.lockers[index]})),
    // The departure board clears in one go at the second reveal step, so it never singles out the kept value.
    board:ladder.map(value => ({value, gone:openedValues.has(value) || showOwn})),
    offers:[...turn.offers], offer:['offer'].includes(turn.stage) ? turn.offers.at(-1) : undefined,
    canAskThisRound:turn.stage === 'open' && turn.openedThisRound === 0 && turn.askedRound !== turn.round && Object.keys(turn.leans).length > 0,
    claims:turn.claims.map(claim => ({playerId:claim.playerId, name:names.get(claim.playerId), round:claim.round, band:claim.band,
      locker:claim.locker === null ? null : claim.locker + 1, verdict:claim.verdict})),
    ask:turn.ask ? {round:turn.ask.round, endsAt:turn.ask.endsAt, answered:Object.keys(turn.ask.claims).length,
      tipsters:Object.keys(turn.leans).length, answeredIds:Object.keys(turn.ask.claims)} : null,
    tipsterIds:Object.keys(turn.leans),
    ...(teamHand(state, present) && {handId:teamHand(state, present), handName:names.get(teamHand(state, present))}),
    votes:state.format === 'teams' && ['offer', 'final'].includes(turn.stage) ? {count:Object.keys(turn.votes).length, of:contestant.members.length} : null,
    decision:decided ? {kind:decided.kind, offerNumber:decided.offerNumber ?? null,
      ...((decided.kind === 'deal' || showOwn) && {result:decided.result}), ...(showOwn && {locker:decided.locker + 1})} : null,
    reveal:turn.stage === 'reveal' ? {stage:turn.reveal.stage, nextAt:turn.reveal.nextAt} : turn.stage === 'done' ? {stage:3, nextAt:null} : null,
    spot:turn.stage === 'spot' || showLeans ? {guess:showLeans ? turn.spotGuess : undefined, bonus:showLeans ? turn.spotBonus : undefined} : null,
  };
  if (showLeans) {
    view.turn.leans = Object.entries(turn.leans).map(([id, lean]) => ({id, name:names.get(id), lean, earned:turn.earnings[id] ?? 0}));
    view.turn.result = decided.result;
  }
  // The viewer's own secret: their told locker and lean. Never anyone else's.
  if (viewerId !== null && viewerId in turn.leans) {
    const tip = turn.tips[viewerId];
    view.mine = {lean:turn.leans[viewerId], ...(Number.isInteger(tip) && {locker:tip + 1, value:turn.lockers[tip], band:bandOf(turn.lockers[tip]), opened:turn.opened.includes(tip)})};
    if (turn.ask && !(viewerId in turn.ask.claims)) view.availableActions.push('claim');
    if (turn.ask && viewerId in turn.ask.claims) view.mine.claimed = turn.ask.claims[viewerId];
  }
  if (isContestant && state.phase === 'turn') {
    const teams = state.format === 'teams';
    // A team's locker hand rotates: only the member holding it picks, asks and opens.
    const holdsHand = !teams || view.turn.handId === viewerId;
    if (turn.stage === 'pick' && holdsHand) view.availableActions.push('pick');
    if (turn.stage === 'open' && holdsHand) view.availableActions.push('open');
    if (view.turn.canAskThisRound && holdsHand) view.availableActions.push('ask');
    if (turn.stage === 'offer') view.availableActions.push(teams ? 'vote' : 'decide');
    if (turn.stage === 'final') view.availableActions.push(teams ? 'vote' : 'decide');
    if (teams && viewerId in turn.votes) view.myVote = turn.votes[viewerId];
    if (turn.stage === 'spot' && (!teams || contestant.captainId === viewerId)) view.availableActions.push('spot');
  }
  return view;
}

function whitelistEvent(event) {
  // Only fields that are public when the event happens. An opened locker's value is public; nothing else is.
  const allowed = ['type', 'locker', 'value', 'offer', 'offerNumber', 'round', 'kind', 'contestant'];
  const out = Object.fromEntries(Object.entries(event).filter(([key]) => allowed.includes(key)));
  if (event.after) out.after = whitelistEvent(event.after);
  // A decided swap or keep result stays hidden until its reveal stage; picked lockers are public numbers.
  if (typeof out.locker === 'number') out.locker += 1;
  return out;
}
