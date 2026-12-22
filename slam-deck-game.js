import {STANDARD_QUESTION_SECONDS} from './public/play-controls.js';
/**
 * Turnbuckle Tussle's authoritative rules engine (owner approved the build on 13 December 2026).
 * Rules: docs/BRIEF_SLAM_DECK_2026-12-13.md and docs/SLAM_DECK_BUILD_2026-12-13.md.
 *
 * Pure functions over plain data. The room adapter (slam-room.js) authenticates the actor, supplies the
 * server receipt time, node:crypto randomInt and the next bell question, and arms one timer for `deadline`.
 * Never send this state to a client: piles, the current question's answer key, everyone's answers and
 * Signature choices are private. publicView() is the only projection.
 */
import {ROSTER, STATS, STAT_LABELS, wrestlerOf} from './public/slam-deck-roster.js';

export const RULES_VERSION = 'slam-2026-12-13';
export const MATCHES = Object.freeze(['timed', 'title']);
export const BELLS = Object.freeze(['standard', 'relaxed']);
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const MATCH_BOUTS = Object.freeze({timed:15, title:25});
/** Milliseconds. "Relaxed bell" is the brief's accessibility setting: a 45-second bell and a 1-second photo finish. */
export const TIMING = Object.freeze({
  standard:Object.freeze({deal:4000, bell:STANDARD_QUESTION_SECONDS * 1000, band:250, choose:6000, signature:5000, reveal:7000}),
  relaxed:Object.freeze({deal:4000, bell:45000, band:1000, choose:10000, signature:8000, reveal:8000}),
});
const TOKEN = /^[A-Za-z0-9._:-]{1,96}$/;
const RECEIPT_LIMIT = 256;
const MAX_CHARGES = 2;
const copy = value => structuredClone(value);

// Specials that change the bout stat, and the stat each one changes it to.
const STAT_CHANGERS = Object.freeze({'ramp-rocket':'agility', 'crowd-roar':'crowd', 'rain-delay':'stamina'});
const SELF_BONUS = Object.freeze({'night-flight':[['agility'], 15], 'afterburner':[['speed', 'agility'], 12],
  'not-on-the-list':[['power'], 12], 'stampede':[['power', 'stamina'], 10]});
/** Every special in the roster, so tests can check none is missing an implementation. */
export const IMPLEMENTED_SPECIALS = Object.freeze(['cuppa-break', 'after-you', 'ramp-rocket', 'curious-cat', 'slow-and-steady',
  'shh', 'crowd-roar', 'night-flight', 'cold-snap', 'wobble', 'afterburner', 'not-on-the-list', 'second-wind', 'loot-drop',
  'rain-delay', 'knot-trick', 'stampede', 'tag-partner', 'topsy-turvy', 'jam-tomorrow']);

/**
 * The ring-size edge (balance pass, 13 December 2026). Without it the chooser won 83% of decided two-wrestler bouts
 * and 38% of eight-wrestler bouts, because picking your own best stat beats one rival easily but seven rarely.
 * Rivals get a Guard in two- and three-wrestler bouts; the chooser gets First strike in bouts of six or more, which
 * holds the chooser near 60% at every size (scripts/slam-deck-balance.mjs). Keyed by the number of wrestlers in
 * the bout, so it follows the room as players are pinned.
 */
export const RING_EDGE = Object.freeze({2:{guard:15}, 3:{guard:5}, 4:{}, 5:{}, 6:{strike:3}, 7:{strike:5}, 8:{strike:8}});
export const ringEdge = count => RING_EDGE[Math.min(8, Math.max(2, count))] ?? {};

const special = cardId => wrestlerOf(cardId).special.id;
/** Signature charges a card's special spends: two for Crowd Roar and Rain Delay, one for the rest. */
export const chargeCost = cardId => wrestlerOf(cardId).special.cost ?? 1;
const statOf = (cardId, stat) => wrestlerOf(cardId).stats[stat];
const activePlayers = state => state.players.filter(player => !player.withdrawn && player.pinnedAt === null);
const playerById = (state, id) => state.players.find(player => player.id === id);
const highestStat = cardId => STATS.reduce((best, stat) => statOf(cardId, stat) > statOf(cardId, best) ? stat : best, STATS[0]);
// timeScale shortens every step for automated browser checks only (SLAM_TIME_SCALE); the photo-finish band never scales.
const timing = state => {
  const base = TIMING[state.bell] ?? TIMING.standard;
  const scale = Number.isFinite(state.timeScale) && state.timeScale > 0 ? state.timeScale : 1;
  return scale === 1 ? base : Object.fromEntries(Object.entries(base).map(([key, value]) => [key, key === 'band' ? value : Math.round(value * scale)]));
};

function shuffle(items, randomInt) {
  const list = [...items];
  for (let index = list.length - 1; index > 0; index--) {
    const other = randomInt(index + 1);
    if (!Number.isInteger(other) || other < 0 || other > index) throw new RangeError('randomInt returned a value outside its range.');
    [list[index], list[other]] = [list[other], list[index]];
  }
  return list;
}

/** The deck for a player count: the 20-card roster for 2–4 players, two copies (40 cards) for 5–8. */
export function deckFor(playerCount) {
  const copies = playerCount >= 5 ? 2 : 1;
  return Array.from({length:copies}, (_, copy) => ROSTER.map(item => item.id + '.' + (copy + 1))).flat();
}

export function createGame({gameId, players, match = 'timed', bell = 'standard', timeScale = 1} = {}, {randomInt, now = Date.now()} = {}) {
  if (typeof gameId !== 'string' || !TOKEN.test(gameId)) throw new TypeError('Supply a fresh non-secret gameId.');
  if (!MATCHES.includes(match) || !BELLS.includes(bell)) throw new TypeError('Choose a supported match and bell.');
  if (typeof randomInt !== 'function') throw new TypeError('Supply a trusted randomInt(maxExclusive).');
  if (!Array.isArray(players) || players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) throw new TypeError('Turnbuckle Tussle needs 2–8 players.');
  const ids = new Set();
  for (const player of players) {
    if (!player || typeof player.id !== 'string' || !TOKEN.test(player.id) || ids.has(player.id)
      || typeof player.name !== 'string' || !player.name.trim() || player.name.length > 60) throw new TypeError('Players need unique public IDs and names.');
    ids.add(player.id);
  }
  // Deal face down from a server shuffle; cards that cannot be dealt evenly start in the ringside pile.
  const deck = shuffle(deckFor(players.length), randomInt);
  const each = Math.floor(deck.length / players.length);
  const roster = players.map((player, seat) => ({id:player.id, name:player.name.trim(),
    pile:deck.slice(seat * each, seat * each + each), charges:1, correct:0, pinnedAt:null, withdrawn:false}));
  const state = {
    schemaVersion:1, rulesVersion:RULES_VERSION, gameId, match, bell, timeScale, maxBouts:MATCH_BOUTS[match],
    players:roster, ringside:deck.slice(players.length * each),
    // Seat order for photo finishes and other ties, shuffled once at the start.
    seatOrder:shuffle(roster.map(player => player.id), randomInt),
    bout:0, boutId:gameId + ':0', phase:'deal', phaseStarted:now, deadline:now + timing({bell, timeScale}).deal,
    question:null, answers:{}, boutCards:{}, strike:[], strikeAll:[], chooserId:null, chooserReason:null,
    stat:null, statBy:null, peek:null, eligible:[], signatures:{}, result:null, history:[], lastWinnerId:null,
    winnerIds:[], revision:0, receipts:[],
  };
  return state;
}

function openBell(state, now, drawQuestion) {
  const question = drawQuestion?.();
  if (!question || typeof question.prompt !== 'string' || !Array.isArray(question.options) || !Number.isInteger(question.correct)) {
    throw new TypeError('Supply a multiple-choice bell question for every bout.');
  }
  state.bout++;
  state.boutId = state.gameId + ':' + state.bout;
  state.question = {prompt:question.prompt, options:[...question.options], correct:question.correct,
    category:question.category ?? null, difficulty:question.difficulty ?? null};
  state.answers = {};
  state.boutCards = Object.fromEntries(activePlayers(state).map(player => [player.id, player.pile[0]]));
  Object.assign(state, {strike:[], strikeAll:[], chooserId:null, chooserReason:null, stat:null, statBy:null,
    peek:null, eligible:[], signatures:{}, phase:'bell', phaseStarted:now, deadline:now + timing(state).bell});
}

/** Strike order: correct answers by server receipt, a photo-finish band favouring fewer cards, then seat order. */
export function strikeOrder(state) {
  const band = timing(state).band;
  const seat = id => state.seatOrder.indexOf(id);
  const cards = id => playerById(state, id).pile.length;
  const inBout = Object.keys(state.boutCards);
  const correct = inBout.filter(id => state.answers[id]?.choice === state.question.correct)
    .sort((a, b) => state.answers[a].at - state.answers[b].at || seat(a) - seat(b));
  const order = [];
  for (let index = 0; index < correct.length;) {
    const start = state.answers[correct[index]].at;
    let end = index;
    while (end < correct.length && state.answers[correct[end]].at - start <= band) end++;
    order.push(...correct.slice(index, end).sort((a, b) => cards(a) - cards(b) || seat(a) - seat(b)));
    index = end;
  }
  const rest = inBout.filter(id => !order.includes(id)).sort((a, b) => seat(a) - seat(b));
  return {strike:order, strikeAll:[...order, ...rest]};
}

function closeBell(state, now, randomInt, present) {
  const {strike, strikeAll} = strikeOrder(state);
  state.strike = strike;
  state.strikeAll = strikeAll;
  for (const id of strike) {
    const player = playerById(state, id);
    player.correct++;
    if (player.correct % 3 === 0) player.charges = Math.min(MAX_CHARGES, player.charges + 1);
  }
  const inBout = Object.keys(state.boutCards);
  if (strike.length) [state.chooserId, state.chooserReason] = [strike[0], 'fastest'];
  else if (state.lastWinnerId && inBout.includes(state.lastWinnerId)) [state.chooserId, state.chooserReason] = [state.lastWinnerId, 'last-winner'];
  else [state.chooserId, state.chooserReason] = [inBout[randomInt(inBout.length)], 'random'];
  state.phase = 'choose';
  state.phaseStarted = now;
  state.deadline = now + timing(state).choose;
  // An away chooser cannot pick: the server takes their card's highest stat at once.
  if (!present.has(state.chooserId)) choose(state, highestStat(state.boutCards[state.chooserId]), 'away', now, present, randomInt);
}

/** Whether a wrestler's special can apply in the Signature window for the chosen stat. */
export function specialApplies(state, playerId, stat = state.stat) {
  const id = special(state.boutCards[playerId]);
  if (id === 'curious-cat') return false;
  if (STAT_CHANGERS[id]) return STAT_CHANGERS[id] !== stat;
  if (SELF_BONUS[id]) return SELF_BONUS[id][0].includes(stat);
  if (id === 'slow-and-steady') return stat === 'speed';
  if (id === 'second-wind') return fewestCards(state, playerId);
  if (id === 'tag-partner') return playerById(state, playerId).pile.length >= 2;
  return true;
}

function fewestCards(state, playerId) {
  const counts = Object.keys(state.boutCards).map(id => playerById(state, id).pile.length);
  return playerById(state, playerId).pile.length <= Math.min(...counts);
}

function choose(state, stat, by, now, present, randomInt) {
  state.stat = stat;
  state.statBy = by;
  state.eligible = Object.keys(state.boutCards).filter(id => playerById(state, id).charges >= chargeCost(state.boutCards[id]) && specialApplies(state, id, stat));
  const waiting = state.eligible.filter(id => present.has(id));
  if (waiting.length) {
    state.phase = 'signature';
    state.phaseStarted = now;
    state.deadline = now + timing(state).signature;
  } else resolve(state, now, randomInt);
}

/**
 * Resolve the bout in the brief's fixed order: (a) Shh!, (b) stat changes (earliest striker wins),
 * (c) reversals, (d) bonuses and penalties including the stun, (e) compare, (f) result effects.
 * Bonuses and penalties are applied as an advantage: under a reversal (lowest wins) a bonus still helps
 * and a stun still hurts, so a wrong answer is never rewarded.
 */
export function resolveBout(state, randomInt) {
  const order = state.strikeAll.length ? state.strikeAll : Object.keys(state.boutCards);
  const inBout = order.filter(id => state.boutCards[id]);
  const rank = id => order.indexOf(id);
  const name = id => playerById(state, id).name;
  const used = inBout.filter(id => state.signatures[id] === true);
  const steps = [];
  const status = Object.fromEntries(used.map(id => [id, 'used']));
  const originalStat = state.stat;
  let stat = state.stat;
  // (a) Shh! cancels every other special, including another Shh!'s target.
  const shushers = used.filter(id => special(state.boutCards[id]) === 'shh');
  let live = used;
  if (shushers.length) {
    const cancelled = used.filter(id => !shushers.includes(id));
    for (const id of cancelled) status[id] = 'cancelled';
    for (const id of shushers) status[id] = 'used';
    live = [];
    steps.push(cancelled.length ? `Shh! cancels ${[...new Set(cancelled.map(id => wrestlerOf(state.boutCards[id]).special.name))].join(', ')}`
      : 'Shh! The ring falls silent');
  }
  const has = (id, specialId) => live.includes(id) && special(state.boutCards[id]) === specialId;
  // (b) Stat changes: the earliest striker's change applies.
  const changers = live.filter(id => STAT_CHANGERS[special(state.boutCards[id])]).sort((a, b) => rank(a) - rank(b));
  if (changers.length) {
    const [first, ...others] = changers;
    stat = STAT_CHANGERS[special(state.boutCards[first])];
    steps.push(`${wrestlerOf(state.boutCards[first]).special.name} changes the bout to ${STAT_LABELS[stat].toUpperCase()}`);
    for (const id of others) { status[id] = 'no-effect'; steps.push(`${wrestlerOf(state.boutCards[id]).special.name} is too late`); }
  }
  // (c) Reversals.
  const reversers = live.filter(id => special(state.boutCards[id]) === 'topsy-turvy'
    || special(state.boutCards[id]) === 'slow-and-steady' && stat === 'speed');
  for (const id of live.filter(id => special(state.boutCards[id]) === 'slow-and-steady' && stat !== 'speed')) status[id] = 'no-effect';
  const lowestWins = reversers.length > 0;
  if (lowestWins) steps.push(`${[...new Set(reversers.map(id => wrestlerOf(state.boutCards[id]).special.name))].join(' and ')}: the LOWEST ${STAT_LABELS[stat]} wins`);
  // (d) Bonuses and penalties.
  const base = Object.fromEntries(inBout.map(id => [id, statOf(state.boutCards[id], stat)]));
  const adjust = Object.fromEntries(inBout.map(id => [id, 0]));
  const notes = Object.fromEntries(inBout.map(id => [id, []]));
  const add = (id, amount, note) => { adjust[id] += amount; notes[id].push(note); };
  for (const id of live) {
    const specialId = special(state.boutCards[id]);
    const label = wrestlerOf(state.boutCards[id]).special.name;
    if (SELF_BONUS[specialId]) {
      const [stats, amount] = SELF_BONUS[specialId];
      if (stats.includes(stat)) add(id, amount, `${label} +${amount}`);
      else status[id] = 'no-effect';
    } else if (specialId === 'second-wind') {
      if (fewestCards(state, id)) add(id, 20, `${label} +20`); else status[id] = 'no-effect';
    } else if (specialId === 'tag-partner') {
      const next = playerById(state, id).pile[1];
      if (next) {
        const amount = Math.floor(statOf(next, stat) / 4);
        add(id, amount, `${label} +${amount} from ${wrestlerOf(next).name}`);
      } else status[id] = 'no-effect';
    }
  }
  for (const id of inBout) {
    const answer = state.answers[id];
    if (answer && answer.choice !== state.question.correct) add(id, -10, 'Stunned −10');
  }
  for (const id of live.filter(id => special(state.boutCards[id]) === 'cold-snap')) {
    for (const rival of inBout) if (rival !== id) add(rival, -8, 'Cold Snap −8');
    steps.push(`Cold Snap chills every rival −8`);
  }
  // Ring size: in a small bout every rival gets a Guard against the chooser's stat; in a big one the chooser
  // gets a First strike bonus, so choosing matters about as much in a two-wrestler bout as in an eight.
  const edge = ringEdge(inBout.length);
  if (edge.guard) for (const id of inBout) if (id !== state.chooserId) add(id, edge.guard, `Guard +${edge.guard}`);
  if (edge.strike && state.chooserId && inBout.includes(state.chooserId)) add(state.chooserId, edge.strike, `First strike +${edge.strike}`);
  const score = id => (lowestWins ? -base[id] : base[id]) + adjust[id];
  for (const id of live.filter(id => special(state.boutCards[id]) === 'knot-trick')) {
    const rivals = inBout.filter(rival => rival !== id);
    if (!rivals.length) { status[id] = 'no-effect'; continue; }
    const target = rivals.reduce((best, rival) => score(rival) > score(best) ? rival : best, rivals[0]);
    add(target, -12, 'Knot Trick −12');
    steps.push(`Knot Trick ties up ${name(target)} −12`);
  }
  // (e) Compare.
  const best = Math.max(...inBout.map(score));
  const tied = inBout.filter(id => score(id) === best);
  let winnerId = null;
  let decidedBy = 'value';
  if (tied.length === 1) [winnerId] = tied;
  else {
    const polite = tied.filter(id => has(id, 'after-you'));
    const correct = tied.filter(id => state.strike.includes(id)).sort((a, b) => rank(a) - rank(b));
    if (polite.length) { winnerId = polite.sort((a, b) => rank(a) - rank(b))[0]; decidedBy = 'after-you'; steps.push(`After You! ${name(winnerId)} wins the tie`); }
    else if (correct.length) { [winnerId] = correct; decidedBy = 'strike'; steps.push(`Tie: ${name(winnerId)} struck first`); }
    else { decidedBy = 'stand-off'; steps.push('Tie with no first strike: stand-off'); }
  }
  for (const id of tied) if (tied.length > 1 && has(id, 'after-you') && id !== winnerId) status[id] = 'no-effect';
  for (const id of inBout) if (has(id, 'after-you') && tied.length === 1) status[id] = 'no-effect';
  // (f) Result effects.
  const wobblers = live.filter(id => special(state.boutCards[id]) === 'wobble');
  for (const id of wobblers) if (!winnerId || winnerId === id) status[id] = 'no-effect';
  if (winnerId && wobblers.some(id => id !== winnerId)) {
    const wobbler = wobblers.find(id => id !== winnerId);
    steps.push(`Wobble! ${name(wobbler)} will not go down: stand-off`);
    winnerId = null;
    decidedBy = 'wobble';
  }
  const pot = inBout.map(id => {
    const player = playerById(state, id);
    if (player.pile[0] !== state.boutCards[id]) throw new Error('Bout card out of step with its pile.');
    player.pile.shift();
    return state.boutCards[id];
  });
  const kept = [];
  for (const id of live.filter(id => special(state.boutCards[id]) === 'cuppa-break')) {
    if (id === winnerId) { status[id] = 'no-effect'; continue; }
    const card = state.boutCards[id];
    pot.splice(pot.indexOf(card), 1);
    playerById(state, id).pile.push(card);
    kept.push(id);
    steps.push(`Cuppa Break: ${name(id)} keeps ${wrestlerOf(card).name}`);
  }
  let loot = null;
  let won = 0;
  // What the headline counts: the bout cards (the winner's own included), any ringside pile and a Loot Drop card.
  const prizeParts = {bout:0, ringside:0, loot:0};
  if (winnerId) {
    const winner = playerById(state, winnerId);
    const prize = [...pot, ...state.ringside];
    prizeParts.bout = pot.length;
    prizeParts.ringside = state.ringside.length;
    won = prize.length;
    winner.pile.push(...shuffle(prize, randomInt));
    state.ringside = [];
    if (has(winnerId, 'loot-drop')) {
      const rivals = inBout.filter(id => id !== winnerId && playerById(state, id).pile.length > 0)
        .sort((a, b) => playerById(state, b).pile.length - playerById(state, a).pile.length
          || state.seatOrder.indexOf(a) - state.seatOrder.indexOf(b));
      if (rivals.length) {
        const card = playerById(state, rivals[0]).pile.pop();
        winner.pile.push(card);
        loot = {fromId:rivals[0], cardId:card};
        won++;
        prizeParts.loot = 1;
        steps.push(`Loot Drop: ${name(winnerId)} also takes ${wrestlerOf(card).name} from ${name(rivals[0])}`);
      } else status[winnerId] = 'no-effect';
    }
    state.lastWinnerId = winnerId;
  } else {
    state.ringside.push(...pot);
    for (const id of live.filter(id => special(state.boutCards[id]) === 'loot-drop')) status[id] = 'no-effect';
  }
  for (const id of live.filter(id => special(state.boutCards[id]) === 'loot-drop' && id !== winnerId)) status[id] = 'no-effect';
  for (const id of live.filter(id => special(state.boutCards[id]) === 'jam-tomorrow' && id === winnerId)) status[id] = 'no-effect';
  // Charges: every used special spends its cost (two for Crowd Roar and Rain Delay), cancelled or not; Curious Cat's peek spends one.
  for (const id of used) playerById(state, id).charges -= chargeCost(state.boutCards[id]);
  if (state.peek) playerById(state, state.peek.byId).charges--;
  for (const id of live.filter(id => special(state.boutCards[id]) === 'jam-tomorrow' && id !== winnerId)) {
    const player = playerById(state, id);
    player.charges = Math.min(MAX_CHARGES, player.charges + 2);
    steps.push(`Jam Tomorrow: ${name(id)} gains a Signature charge`);
  }
  const pinned = [];
  for (const id of inBout) {
    const player = playerById(state, id);
    if (!player.pile.length) { player.pinnedAt = state.bout; pinned.push(id); }
  }
  const finalValue = id => lowestWins ? -score(id) : score(id);
  return {
    bout:state.bout, boutId:state.boutId, stat, originalStat, lowestWins, winnerId, standOff:!winnerId, decidedBy, won, prize:prizeParts,
    ringside:state.ringside.length, steps, kept, loot, pinned,
    peek:state.peek ? {byId:state.peek.byId, targetId:state.peek.targetId} : null,
    cards:inBout.map(id => ({playerId:id, cardId:state.boutCards[id], wrestlerId:wrestlerOf(state.boutCards[id]).id,
      base:base[id], final:finalValue(id), notes:notes[id], stunned:Boolean(state.answers[id] && state.answers[id].choice !== state.question.correct),
      special:status[id] ? {id:special(state.boutCards[id]), status:status[id]} : null})),
  };
}

function resolve(state, now, randomInt) {
  state.result = resolveBout(state, randomInt);
  state.history.push({bout:state.bout, stat:state.result.stat, winnerId:state.result.winnerId, won:state.result.won});
  if (state.history.length > 30) state.history.splice(0, state.history.length - 30);
  state.phase = 'reveal';
  state.phaseStarted = now;
  state.deadline = now + timing(state).reveal;
}

function finish(state, now) {
  state.phase = 'finished';
  state.phaseStarted = now;
  state.deadline = null;
  const results = ranks(state);
  state.winnerIds = results.filter(row => row.rank === 1).map(row => row.id);
}

/** Placings: most cards first; pinned players by the bout they were pinned in (later is better). Withdrawn players are not placed. */
export function ranks(state) {
  const rows = state.players.filter(player => !player.withdrawn).map(player => ({id:player.id, name:player.name,
    cards:player.pile.length, pinnedAt:player.pinnedAt}));
  const key = row => row.pinnedAt === null ? [1, row.cards] : [0, row.pinnedAt];
  rows.sort((a, b) => key(b)[0] - key(a)[0] || key(b)[1] - key(a)[1]);
  return rows.map(row => ({...row, rank:1 + rows.filter(other => key(other)[0] > key(row)[0]
    || key(other)[0] === key(row)[0] && key(other)[1] > key(row)[1]).length}));
}

function gameOver(state) {
  return activePlayers(state).length <= 1 || state.bout >= state.maxBouts;
}

/** One phase step when its deadline has passed (or `early` is true). */
function step(state, now, deps) {
  const present = deps.present ?? new Set(state.players.map(player => player.id));
  if (state.phase === 'deal') openBell(state, now, deps.drawQuestion);
  else if (state.phase === 'bell') closeBell(state, now, deps.randomInt, present);
  else if (state.phase === 'choose') choose(state, highestStat(state.boutCards[state.chooserId]), present.has(state.chooserId) ? 'timeout' : 'away', now, present, deps.randomInt);
  else if (state.phase === 'signature') resolve(state, now, deps.randomInt);
  else if (state.phase === 'reveal') {
    if (gameOver(state)) finish(state, now);
    else openBell(state, now, deps.drawQuestion);
  }
}

function readyEarly(state, present) {
  if (state.phase === 'bell') {
    const waiting = Object.keys(state.boutCards).filter(id => present.has(id));
    return waiting.length > 0 && waiting.every(id => state.answers[id]);
  }
  if (state.phase === 'choose') return !present.has(state.chooserId);
  if (state.phase === 'signature') return state.eligible.filter(id => present.has(id)).every(id => id in state.signatures);
  return false;
}

/**
 * Move the match on to `now`: every phase whose deadline has passed, and any step everyone present has
 * already finished. Returns {state, changed}. Never mutates its input.
 */
export function advance(state, now, deps = {}) {
  if (state.phase === 'finished') return {state, changed:false};
  const next = copy(state);
  const present = deps.present ?? new Set(next.players.map(player => player.id));
  let changed = false;
  for (let guard = 0; guard < 12 && next.phase !== 'finished'; guard++) {
    if (activePlayers(next).length <= 1 && next.phase !== 'reveal') { finish(next, now); changed = true; break; }
    if (!(next.deadline <= now) && !readyEarly(next, present)) break;
    step(next, now, {...deps, present});
    changed = true;
  }
  if (!changed) return {state, changed:false};
  next.revision++;
  return {state:next, changed:true};
}

function reject(state, code, message) {
  return {ok:false, state, duplicate:false, error:{code, message}};
}

const fingerprint = command => JSON.stringify([command.boutId, command.type, command.choice ?? null, command.stat ?? null,
  command.use ?? null, command.targetId ?? null, command.playerId ?? null]);

/**
 * trustedActor is server-derived: {role:'player', playerId} or {role:'host'}.
 * Commands: answer {choice}, choose {stat}, peek {targetId}, signature {use}, and host withdraw {playerId}.
 * Freshness is the boutId: answers arrive together, so a per-answer revision would refuse honest taps.
 */
export function act(state, trustedActor, command, deps = {}) {
  const now = deps.now ?? Date.now();
  const actorKey = trustedActor?.role === 'host' ? 'host' : trustedActor?.role === 'player'
    && state.players.some(player => player.id === trustedActor.playerId) ? 'player:' + trustedActor.playerId : null;
  if (!actorKey) return reject(state, 'FORBIDDEN', 'Join this match before taking an action.');
  if (!command || typeof command.actionId !== 'string' || !TOKEN.test(command.actionId)) return reject(state, 'INVALID_ACTION', 'Supply a valid action ID.');
  const receiptKey = JSON.stringify([actorKey, command.actionId]);
  const previous = state.receipts.find(receipt => receipt.key === receiptKey);
  const signature = fingerprint(command);
  if (previous) return previous.signature === signature ? {ok:true, state, duplicate:true}
    : reject(state, 'ACTION_ID_REUSED', 'This action ID was already used for a different request.');
  if (command.gameId !== state.gameId || command.boutId !== state.boutId) return reject(state, 'STALE_ACTION', 'This bout has moved on.');
  if (state.phase === 'finished') return reject(state, 'GAME_FINISHED', 'This match has finished.');
  // A deadline that has already passed closes its step, even if the timer has not fired yet.
  if (state.deadline !== null && state.deadline <= now) return reject(state, 'WINDOW_CLOSED', 'Too late: the bell has moved on.');
  const next = copy(state);
  if (command.type === 'withdraw') {
    if (trustedActor.role !== 'host') return reject(state, 'FORBIDDEN', 'Only the TV host can withdraw an away player.');
    const player = playerById(next, command.playerId);
    if (!player || player.withdrawn) return reject(state, 'INVALID_TARGET', 'Choose a player who is still in the match.');
    player.withdrawn = true;
    next.ringside.push(...player.pile);
    player.pile = [];
    delete next.boutCards[player.id];
    next.strike = next.strike.filter(id => id !== player.id);
    next.strikeAll = next.strikeAll.filter(id => id !== player.id);
    next.eligible = next.eligible.filter(id => id !== player.id);
    delete next.signatures[player.id];
    if (next.peek?.targetId === player.id) next.peek = {...next.peek, targetId:null};
    // A withdrawn chooser hands the choice to the next player in strike order, on the same clock.
    if (next.chooserId === player.id && next.phase === 'choose') { next.chooserId = next.strikeAll[0]; next.peek = null; }
    if (next.peek?.byId === player.id) next.peek = null;
    if (activePlayers(next).length <= 1) finish(next, now);
  } else {
    if (trustedActor.role !== 'player') return reject(state, 'FORBIDDEN', 'Only players act in the ring.');
    const player = playerById(next, trustedActor.playerId);
    if (!Object.hasOwn(next.boutCards, player.id)) return reject(state, 'NOT_IN_BOUT', 'You are watching this bout.');
    if (command.type === 'answer') {
      if (next.phase !== 'bell') return reject(state, 'WINDOW_CLOSED', 'The bell question has closed.');
      if (next.answers[player.id]) return reject(state, 'ALREADY_ANSWERED', 'Your answer is already locked in.');
      if (!Number.isInteger(command.choice) || command.choice < 0 || command.choice >= next.question.options.length) return reject(state, 'INVALID_CHOICE', 'Choose one of the answers.');
      // deps.answerAt (server only): a stable's answer counts at its members' average answer time (19 December 2026).
      const at = Number.isFinite(deps.answerAt) ? Math.max(next.phaseStarted, Math.min(now, deps.answerAt)) : now;
      next.answers[player.id] = {choice:command.choice, at};
    } else if (command.type === 'choose') {
      if (next.phase !== 'choose') return reject(state, 'WRONG_PHASE', 'There is no stat to choose right now.');
      if (next.chooserId !== player.id) return reject(state, 'NOT_CHOOSER', 'Only the first striker chooses the stat.');
      if (!STATS.includes(command.stat)) return reject(state, 'INVALID_STAT', 'Choose Power, Speed, Agility, Stamina or Crowd.');
      // With nobody able to use a special, the bout resolves straight away.
      choose(next, command.stat, 'player', now, deps.present ?? new Set(next.players.map(item => item.id)), deps.randomInt);
    } else if (command.type === 'peek') {
      if (next.phase !== 'choose' || next.chooserId !== player.id) return reject(state, 'WRONG_PHASE', 'Only the first striker can peek, before choosing.');
      if (special(next.boutCards[player.id]) !== 'curious-cat') return reject(state, 'NO_SPECIAL', 'Your wrestler cannot peek.');
      if (next.peek) return reject(state, 'ALREADY_USED', 'You have already peeked this bout.');
      if (player.charges < 1) return reject(state, 'NO_CHARGE', 'You need a Signature charge.');
      if (typeof command.targetId !== 'string' || command.targetId === player.id || !Object.hasOwn(next.boutCards, command.targetId)) return reject(state, 'INVALID_TARGET', 'Choose a rival in this bout.');
      next.peek = {byId:player.id, targetId:command.targetId, cardId:next.boutCards[command.targetId]};
    } else if (command.type === 'signature') {
      if (next.phase !== 'signature') return reject(state, 'WRONG_PHASE', 'The Signature window is closed.');
      if (!next.eligible.includes(player.id)) return reject(state, 'NO_SPECIAL', 'Your special cannot be used this bout.');
      if (Object.hasOwn(next.signatures, player.id)) return reject(state, 'ALREADY_USED', 'Your Signature choice is locked in.');
      if (typeof command.use !== 'boolean') return reject(state, 'INVALID_ACTION', 'Use it or save it.');
      next.signatures[player.id] = command.use;
    } else return reject(state, 'INVALID_ACTION', 'That action is not available.');
  }
  next.revision++;
  next.receipts.push({key:receiptKey, signature});
  if (next.receipts.length > RECEIPT_LIMIT) next.receipts.splice(0, next.receipts.length - RECEIPT_LIMIT);
  // An action can complete a step (everyone present has answered): move straight on.
  const moved = advance(next, now, deps);
  return {ok:true, state:moved.state, duplicate:false};
}

const publicCard = cardId => {
  const item = wrestlerOf(cardId);
  return {cardId, id:item.id};
};

/** A detached whitelist projection. viewerId is a public roster ID, never a session key. */
export function publicView(state, viewerId = null) {
  const inBout = id => Object.hasOwn(state.boutCards, id);
  const showAnswer = !['deal', 'bell'].includes(state.phase);
  const revealed = ['reveal', 'finished'].includes(state.phase);
  const viewer = playerById(state, viewerId);
  const pendingPeek = state.peek && !revealed;
  const view = {
    schemaVersion:state.schemaVersion, rulesVersion:state.rulesVersion, gameId:state.gameId, boutId:state.boutId,
    bout:state.bout, maxBouts:state.maxBouts, match:state.match, bell:state.bell, phase:state.phase, revision:state.revision,
    deadline:state.deadline, phaseStarted:state.phaseStarted, timing:{...timing(state)},
    ringside:state.ringside.length,
    players:state.players.map(player => ({id:player.id, name:player.name,
      cards:player.pile.length,
      // Charges spent this bout stay hidden until the reveal, so the TV cannot give away a Signature choice.
      charges:player.charges, correct:player.correct,
      pinned:player.pinnedAt !== null, pinnedAt:player.pinnedAt, withdrawn:player.withdrawn, inBout:inBout(player.id),
      ...(state.phase === 'bell' && {answered:Boolean(state.answers[player.id])})})),
    seatOrder:[...state.seatOrder],
    question:state.question && state.phase !== 'deal' ? {prompt:state.question.prompt, options:[...state.question.options],
      category:state.question.category, ...(showAnswer && {correct:state.question.correct})} : null,
    strike:showAnswer ? [...state.strike] : [],
    chooserId:showAnswer ? state.chooserId : null, chooserReason:showAnswer ? state.chooserReason : null,
    stat:['signature', 'reveal', 'finished'].includes(state.phase) ? state.stat : null, statBy:state.stat ? state.statBy : null,
    signatureOpen:state.phase === 'signature',
    // The ring-size edge for the wrestlers in this bout (public: it depends only on how many are in the ring).
    edge:Object.keys(state.boutCards ?? {}).length ? {...ringEdge(Object.keys(state.boutCards).length)} : null,
    result:revealed && state.result ? copy(state.result) : null,
    history:state.history.slice(-6).map(row => ({...row})),
    winnerIds:state.phase === 'finished' ? [...state.winnerIds] : [],
    results:state.phase === 'finished' ? ranks(state) : null,
    lastWinnerId:state.lastWinnerId,
  };
  if (showAnswer) view.answers = Object.fromEntries(Object.entries(state.answers).map(([id, answer]) => [id, answer.choice === state.question.correct]));
  if (viewer) {
    const top = viewer.pile[0];
    const card = state.boutCards[viewer.id] ?? top;
    const canSignature = state.phase === 'signature' && state.eligible.includes(viewer.id) && !(viewer.id in state.signatures);
    const canPeek = state.phase === 'choose' && state.chooserId === viewer.id && !state.peek && viewer.charges >= 1
      && card && special(card) === 'curious-cat';
    view.me = {id:viewer.id, cards:viewer.pile.length, charges:viewer.charges, correct:viewer.correct,
      pinned:viewer.pinnedAt !== null, withdrawn:viewer.withdrawn, inBout:inBout(viewer.id),
      card:card ? publicCard(card) : null, nextCards:Math.max(0, viewer.pile.length - 1),
      answer:state.answers[viewer.id]?.choice ?? null,
      canAnswer:state.phase === 'bell' && inBout(viewer.id) && !state.answers[viewer.id],
      canChoose:state.phase === 'choose' && state.chooserId === viewer.id,
      canPeek, peekTargets:canPeek ? Object.keys(state.boutCards).filter(id => id !== viewer.id) : [],
      canSignature, signature:viewer.id in state.signatures ? state.signatures[viewer.id] : null,
      specialEligible:state.eligible.includes(viewer.id),
      // Curious Cat: only the peeking phone ever sees the rival's card before the reveal.
      ...(pendingPeek && state.peek.byId === viewer.id && state.peek.cardId && {peek:{targetId:state.peek.targetId, card:publicCard(state.peek.cardId)}}),
    };
  }
  if (pendingPeek && state.peek.byId === viewerId) view.me.peekUsed = true;
  return view;
}
