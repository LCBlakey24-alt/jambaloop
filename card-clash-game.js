// Turnbuckle Tussle · Card Clash: the authoritative match engine (22 December 2026).
// Build record and every open decision: docs/TURNBUCKLE_CARD_CLASH_2026-12-22.md.
//
// The owner's design: Top Trumps, but with wrestling moves. Every card has an attack and a defence rating for each move,
// plus its own Signature and Finisher. On your turn you pick an opponent and a move; the server compares your attack
// for that move with their defence for the same move. Attack higher: they lose hit points (1, Signature 2, Finisher 3).
// Otherwise (a tie included) it is blocked and nothing happens. Three landed hits unlock the Signature; landing the
// Signature unlocks the Finisher. At 0 hit points the card is pinned (the TV counts 1, 2, 3) and is out.
//
// Pure functions over plain data: act(state, actor, command) returns a new state. No timers and no clock here; the
// room adapter (card-clash-room.js) owns time. Ratings are never stored in the state: they are looked up from the
// card id and rarity in card-clash-cards.js, and publicView puts them only in `me.card` for the card's own holder.
// A repeated actionId returns the earlier outcome without changing anything; a command for an earlier step is refused.
//
// Turn order (an open decision, chosen here): three or more cards take turns in a random order drawn at the bell
// (Tag Team: the corners alternate). Two cards, and a Battle Royal, play simultaneous rounds instead (see below).
import {ratingsFor} from './card-clash-cards.js';
import {DAMAGE, HITS_FOR_SIGNATURE, LEGENDS, MOVE_IDS, PICKABLE, BASICS, cardById, moveName, moveTier} from './public/card-clash-roster.js';

export const RULES_VERSION = 'card-clash-2026-12-22';
export const MATCH_TYPES = Object.freeze(['last-standing', 'triple-threat', 'battle-royal', 'tag-team', 'tournament']);
/** Seats (engine players) each match type takes. Rooms of 9 to 30 people fill these seats with stables. */
export const MATCH_SEATS = Object.freeze({'last-standing':Object.freeze([2, 8]), 'triple-threat':Object.freeze([3, 3]),
  'battle-royal':Object.freeze([3, 8]), 'tag-team':Object.freeze([4, 8]), tournament:Object.freeze([4, 8])});
export const MATCH_LABEL = Object.freeze({'last-standing':'Last card standing', 'triple-threat':'Triple threat',
  'battle-royal':'Battle Royal', 'tag-team':'Tag Team', tournament:'Tournament'});
export const PACES = Object.freeze(['standard', 'relaxed']);
export const MAX_SEATS = 8;

/**
 * The numbers the owner left open, chosen with scripts/card-clash-sim.mjs (all provisional until a group has played):
 *  - hp: starting hit points by match type and seat count. Tag Team gives each team the same total.
 *  - fired: every blocked attack adds this to the attacker's attack ratings until it next lands (stops stalling).
 *  - guard: every hit a card takes adds this to its defences until its own next turn (stops a pile-on).
 *  - rarity odds for Random, out of 100: Hall of Fame, then Foil, else a common.
 */
export const RULES = Object.freeze({
  hp:Object.freeze({'last-standing':Object.freeze({2:8, 3:7, 4:6, 5:5, 6:5, 7:4, 8:4}), 'triple-threat':7,
    'battle-royal':Object.freeze({3:6, 4:6, 5:5, 6:5, 7:5, 8:5}), singles:7, triple:7}),
  /** Tag Team: hit points per card by the bigger corner's size; a smaller corner's cards get tagShortHp more each. */
  tagHp:Object.freeze({2:6, 3:5, 4:5}), tagShortHp:2,
  /** Tournament: a triple-threat bout winner starts its next bout with this many extra hit points and Fired up this many
   *  times (hit points come in steps of a whole landed move, so a small Fired up start is the finer adjustment). */
  survivorHp:0, survivorFired:2,
  fired:5, firedMax:4,
  guard:6,
  /** Final Bell: hit points decide after this many turns (Battle Royal: rounds). */
  turnCap:Object.freeze({perSeat:14, rounds:18, tag:90, bout:36}),
  rarityOdds:Object.freeze({legend:8, foil:22}),
});
export const TIMING = Object.freeze({
  standard:Object.freeze({pick:45, turn:20, round:25, bout:7}),
  relaxed:Object.freeze({pick:60, turn:30, round:35, bout:9}),
});

const TOKEN = /^[A-Za-z0-9._:-]{1,96}$/;
const RECEIPT_LIMIT = 160;
const LOG_LIMIT = 8;
const copy = value => structuredClone(value);

// ---------- Seeded randomness (mulberry32), its state kept in the match ----------
function nextRandom(state) {
  state.rng = (state.rng + 0x6D2B79F5) >>> 0;
  let t = state.rng;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const randInt = (state, max) => Math.floor(nextRandom(state) * max);
function shuffleIn(state, items) {
  const out = [...items];
  for (let index = out.length - 1; index > 0; index--) {
    const other = randInt(state, index + 1);
    [out[index], out[other]] = [out[other], out[index]];
  }
  return out;
}

// ---------- Helpers ----------
export const playerById = (state, id) => state.players.find(player => player.id === id) ?? null;
const standing = player => player?.status === 'in';
const isTag = state => state.matchType === 'tag-team';
const isBrawl = state => state.matchType === 'battle-royal';
const isTournament = state => state.matchType === 'tournament';
const teamOf = (state, id) => isTag(state) ? state.teams.findIndex(team => team.members.includes(id)) : -1;
const nextStepId = state => { state.seq++; state.turnId = state.gameId + ':' + state.seq; };

/** The opponents a card may attack now: every other card still in, never a tag partner. */
export function legalTargets(state, attackerId) {
  const attacker = playerById(state, attackerId);
  if (!standing(attacker)) return [];
  const team = teamOf(state, attackerId);
  return state.players.filter(player => player.id !== attackerId && standing(player) && (team < 0 || teamOf(state, player.id) !== team))
    .map(player => player.id);
}

/** Whether a move is ready for this card, and why not. */
export function moveStatus(player, moveId) {
  if (!MOVE_IDS.includes(moveId)) return {ok:false, reason:'Choose one of your moves.'};
  if (moveId === 'signature' && !player.sig) return {ok:false, reason:`Land ${HITS_FOR_SIGNATURE} hits to unlock (${player.hits}/${HITS_FOR_SIGNATURE})`};
  if (moveId === 'finisher' && !player.fin) return {ok:false, reason:'Land your Signature to unlock'};
  return {ok:true, reason:null};
}

/** A card's effective ratings in this match: its own card, plus Fired up on attack and Guard up on defence. */
function effective(player, moveId) {
  const row = ratingsFor(player.cardId, player.rarity)[moveId];
  return {attack:row.attack + RULES.fired * player.fired, defence:row.defence + RULES.guard * player.guard};
}

// ---------- Setup ----------

export function startingHp(state, count) {
  const table = RULES.hp[state.matchType];
  return typeof table === 'number' ? table : table[count];
}

/**
 * options: {gameId, players:[{id, name}] (2–8 seats), matchType, pace, seed}. The match opens on the private pick.
 */
export function createGame(options = {}) {
  const {gameId, players, matchType = 'last-standing', pace = 'standard', seed = 1} = options;
  if (typeof gameId !== 'string' || !TOKEN.test(gameId)) throw new TypeError('A valid gameId is required.');
  if (!MATCH_TYPES.includes(matchType)) throw new TypeError('Unknown match type.');
  if (!PACES.includes(pace)) throw new TypeError('Unknown pace.');
  if (!Array.isArray(players)) throw new TypeError('Players are required.');
  const [fewest, most] = MATCH_SEATS[matchType];
  if (players.length < fewest || players.length > most) throw new RangeError(`${MATCH_LABEL[matchType]} takes ${fewest} to ${most} cards.`);
  const ids = new Set();
  for (const player of players) {
    if (!player || typeof player.id !== 'string' || !TOKEN.test(player.id) || ids.has(player.id)) throw new TypeError('Each player needs a unique id.');
    ids.add(player.id);
  }
  const state = {
    schemaVersion:1, rulesVersion:RULES_VERSION, gameId, matchType, pace, rng:seed >>> 0, seq:0, turnId:null, revision:0,
    phase:'pick', turnNumber:0, round:0, turnCap:0, order:[], activeId:null, teamTurn:0, teamNext:[0, 0],
    players:players.map(player => ({id:player.id, name:String(player.name ?? 'Player').trim().slice(0, 60) || 'Player', cardId:null,
      rarity:null, random:false, status:'in', hp:0, maxHp:0, hits:0, sig:false, fin:false, fired:0, guard:0,
      landed:0, blocked:0, damageDealt:0, pins:0, pinnedBy:null, pinnedAt:null, reached:0, boutPlace:null, survivor:false})),
    teams:null, bracket:null, boutRef:null, choices:{}, notes:{}, lastTurn:null, log:[], receipts:[], results:null, endReason:null, winnerId:null, winnerTeam:null,
  };
  if (matchType === 'tag-team') {
    const shuffled = shuffleIn(state, state.players.map(player => player.id));
    const half = Math.ceil(shuffled.length / 2);
    state.teams = [{id:'team-red', name:'Red corner', members:shuffled.slice(0, half)}, {id:'team-blue', name:'Blue corner', members:shuffled.slice(half)}];
  }
  nextStepId(state);
  state.lastTurn = {n:0, events:[{type:'pick-open'}]};
  return state;
}

/** Cards nobody holds yet. */
const takenIds = state => new Set(state.players.map(player => player.cardId).filter(Boolean));

function dealRandom(state, player) {
  const taken = takenIds(state);
  const roll = randInt(state, 100);
  const legends = LEGENDS.filter(id => !taken.has(id));
  const commons = PICKABLE.filter(id => !taken.has(id));
  let rarity = roll < RULES.rarityOdds.legend && legends.length ? 'legend' : roll < RULES.rarityOdds.legend + RULES.rarityOdds.foil ? 'foil' : 'common';
  const pool = rarity === 'legend' ? legends : commons;
  if (!pool.length) rarity = 'legend';
  const from = pool.length ? pool : legends;
  player.cardId = from[randInt(state, from.length)];
  player.rarity = rarity;
  player.random = true;
}

function pickDone(state) {
  return state.players.every(player => player.cardId);
}

function resetForBout(state, player, hp) {
  Object.assign(player, {status:'in', hp, maxHp:hp, hits:0, sig:false, fin:false, fired:0, guard:0});
}

function beginMatch(state, events) {
  events.push({type:'reveal', cards:state.players.map(player => ({playerId:player.id, cardId:player.cardId, rarity:player.rarity, random:player.random}))});
  if (isTournament(state)) { drawBracket(state); return startBout(state, events); }
  const count = state.players.length;
  if (isTag(state)) {
    const largest = Math.max(...state.teams.map(team => team.members.length));
    for (const team of state.teams) for (const id of team.members) {
      resetForBout(state, playerById(state, id), RULES.tagHp[largest] + (team.members.length < largest ? RULES.tagShortHp : 0));
    }
    state.teamTurn = randInt(state, 2);
    state.teams.forEach((team, index) => { team.members = shuffleIn(state, team.members); state.teamNext[index] = 0; });
    state.turnCap = RULES.turnCap.tag;
  } else {
    for (const player of state.players) resetForBout(state, player, startingHp(state, count));
    state.turnCap = isBrawl(state) || count === 2 ? RULES.turnCap.rounds : RULES.turnCap.perSeat * count;
  }
  state.order = shuffleIn(state, state.players.map(player => player.id));
  events.push({type:'bell', order:[...state.order], teams:state.teams?.map(team => ({id:team.id, members:[...team.members]})) ?? null,
    hp:Object.fromEntries(state.players.map(player => [player.id, player.hp]))});
  if (isBrawl(state) || (count === 2 && !isTag(state))) return openRound(state, events);
  state.activeId = isTag(state) ? nextTagActor(state) : state.order[0];
  state.phase = 'turn';
  state.turnNumber = 1;
}

// ---------- Tournament ----------
export const BRACKET_SIZES = Object.freeze({2:[2], 3:[3], 4:[2, 2], 5:[3, 2], 6:[3, 3], 7:[3, 2, 2], 8:[2, 2, 2, 2]});
function roundName(count, isLast) {
  if (isLast) return 'Final';
  return count === 2 ? 'Semi-final' : count === 4 ? 'Quarter-final' : 'First round';
}
function makeRound(state, ids, roundIndex) {
  const sizes = BRACKET_SIZES[ids.length];
  let at = 0;
  const isLast = sizes.length === 1;
  return sizes.map((size, index) => {
    const players = ids.slice(at, at + size);
    at += size;
    return {id:`r${roundIndex}b${index}`, round:roundIndex, roundName:roundName(sizes.length, isLast), players, winnerId:null, out:[]};
  });
}
function drawBracket(state) {
  state.bracket = [makeRound(state, shuffleIn(state, state.players.map(player => player.id)), 0)];
  state.boutRef = {round:0, index:0};
  for (const player of state.players) player.status = 'waiting';
}
export const currentBout = state => state.bracket && state.boutRef ? state.bracket[state.boutRef.round]?.[state.boutRef.index] ?? null : null;

function startBout(state, events) {
  const bout = currentBout(state);
  const hp = bout.players.length >= 3 ? RULES.hp.triple : RULES.hp.singles;
  for (const player of state.players) if (player.status === 'in') player.status = 'waiting';
  for (const id of bout.players) {
    const player = playerById(state, id);
    resetForBout(state, player, hp + (player.survivor ? RULES.survivorHp : 0));
    if (player.survivor) player.fired = RULES.survivorFired;
    player.survivor = false;
    player.reached = bout.round;
  }
  state.order = shuffleIn(state, [...bout.players]);
  state.turnCap = bout.players.length === 2 ? RULES.turnCap.rounds : RULES.turnCap.bout;
  state.turnNumber = 1;
  state.round = 0;
  events.push({type:'bout-start', boutId:bout.id, roundName:bout.roundName, players:[...bout.players], order:[...state.order],
    hp:Object.fromEntries(bout.players.map(id => [id, playerById(state, id).hp]))});
  // A two-card bout is played in exchanges, like a two-card match (see usesRounds).
  if (bout.players.length === 2) return openRound(state, events);
  state.activeId = state.order[0];
  state.phase = 'turn';
}

function finishBout(state, winnerId, events, reason) {
  const bout = currentBout(state);
  bout.winnerId = winnerId;
  const winner = playerById(state, winnerId);
  winner.status = 'waiting';
  winner.boutPlace = 1;
  winner.survivor = bout.players.length >= 3;
  // Everyone else in the bout is out of the Tournament, last pinned placed highest.
  const losers = bout.players.filter(id => id !== winnerId);
  const order = losers.sort((a, b) => (playerById(state, b).pinnedAt ?? Infinity) - (playerById(state, a).pinnedAt ?? Infinity));
  order.forEach((id, index) => { const player = playerById(state, id); player.status = 'pinned'; player.boutPlace = index + 2; });
  events.push({type:'bout-end', boutId:bout.id, winnerId, roundName:bout.roundName, reason});
  const roundBouts = state.bracket[state.boutRef.round];
  if (state.boutRef.index + 1 < roundBouts.length) {
    state.boutRef = {round:state.boutRef.round, index:state.boutRef.index + 1};
  } else {
    const winners = roundBouts.map(item => item.winnerId);
    if (winners.length === 1) return finish(state, reason, events, winners[0]);
    state.bracket.push(makeRound(state, winners, state.boutRef.round + 1));
    state.boutRef = {round:state.boutRef.round + 1, index:0};
  }
  state.phase = 'bout-end';
  state.activeId = null;
}

// ---------- Turns ----------

function nextTagActor(state) {
  for (let tries = 0; tries < 2; tries++) {
    const index = state.teamTurn;
    const team = state.teams[index];
    const alive = team.members.filter(id => standing(playerById(state, id)));
    if (alive.length) {
      for (let step = 0; step < team.members.length; step++) {
        const at = (state.teamNext[index] + step) % team.members.length;
        if (standing(playerById(state, team.members[at]))) { state.teamNext[index] = at + 1; return team.members[at]; }
      }
    }
    state.teamTurn = 1 - state.teamTurn;
  }
  return null;
}

function advanceTurn(state, events) {
  const previous = state.activeId;
  state.turnNumber++;
  if (state.turnNumber > state.turnCap) return finalBell(state, events);
  if (isTag(state)) {
    state.teamTurn = 1 - state.teamTurn;
    state.activeId = nextTagActor(state);
  } else {
    const order = state.order;
    const from = order.indexOf(previous);
    for (let step = 1; step <= order.length; step++) {
      const id = order[(from + step) % order.length];
      if (standing(playerById(state, id))) { state.activeId = id; break; }
    }
  }
  // A card's guard drops when its own turn comes round.
  const active = playerById(state, state.activeId);
  if (active) active.guard = 0;
}

/** Resolve one attack. Returns the events it made. Never touches a rating other than through effective(). */
function resolveAttack(state, attacker, target, moveId, events, {autopilot = false} = {}) {
  const tier = moveTier(moveId);
  const attack = effective(attacker, moveId).attack;
  const defence = effective(target, moveId).defence;
  const hit = attack > defence;
  const damage = hit ? DAMAGE[tier] : 0;
  if (hit) {
    target.hp = Math.max(0, target.hp - damage);
    target.guard++;
    attacker.fired = 0;
    attacker.landed++;
    attacker.damageDealt += damage;
  } else {
    attacker.fired = Math.min(RULES.firedMax, attacker.fired + 1);
    attacker.blocked++;
  }
  ((state.notes[attacker.id] ??= {})[target.id] ??= {})[moveId] = hit ? 'hit' : 'blocked';
  events.push({type:'attack', attackerId:attacker.id, targetId:target.id, moveId, moveName:moveName(attacker.cardId, moveId), tier,
    result:hit ? 'hit' : 'blocked', damage, hp:target.hp, fired:attacker.fired, guard:target.guard, ...(autopilot && {autopilot:true})});
  if (tier === 'basic') {
    if (hit && !attacker.sig) {
      attacker.hits = Math.min(HITS_FOR_SIGNATURE, attacker.hits + 1);
      if (attacker.hits >= HITS_FOR_SIGNATURE) { attacker.sig = true; events.push({type:'unlock', playerId:attacker.id, move:'signature', name:moveName(attacker.cardId, 'signature')}); }
    }
  } else if (tier === 'signature') {
    attacker.sig = false;
    attacker.hits = 0;
    if (hit) { if (!attacker.fin) events.push({type:'unlock', playerId:attacker.id, move:'finisher', name:moveName(attacker.cardId, 'finisher')}); attacker.fin = true; }
    else events.push({type:'spent', playerId:attacker.id, move:'signature'});
  } else {
    attacker.fin = false;
    if (!hit) events.push({type:'spent', playerId:attacker.id, move:'finisher'});
  }
  if (hit && target.hp === 0) {
    target.status = 'pinned';
    target.pinnedBy = attacker.id;
    target.pinnedAt = state.seq * 100 + events.length;
    attacker.pins++;
    events.push({type:'pin', playerId:target.id, by:attacker.id, moveId, count:3});
  }
}

/** The match (or bout) is decided: true when it has ended. */
function endIfDecided(state, events) {
  const left = state.players.filter(standing);
  if (isTag(state)) {
    const teamsLeft = state.teams.map((team, index) => team.members.some(id => standing(playerById(state, id))) ? index : -1).filter(index => index >= 0);
    if (teamsLeft.length <= 1) { finish(state, 'pin', events, null, teamsLeft[0] ?? 0); return true; }
    return false;
  }
  if (left.length > 1) return false;
  if (isTournament(state)) finishBout(state, left[0].id, events, 'pin');
  else finish(state, 'pin', events, left[0]?.id ?? null);
  return true;
}

/** Hit points left decide it (team total in Tag Team); then damage dealt; then the judges (the match's own seed). */
function finalBell(state, events) {
  events.push({type:'final-bell'});
  if (isTag(state)) {
    const score = team => team.members.reduce((sum, id) => sum + playerById(state, id).hp, 0);
    const dealt = team => team.members.reduce((sum, id) => sum + playerById(state, id).damageDealt, 0);
    const [a, b] = state.teams;
    const order = score(a) - score(b) || dealt(a) - dealt(b) || (randInt(state, 2) ? 1 : -1);
    return finish(state, 'final-bell', events, null, order > 0 ? 0 : 1);
  }
  const live = state.players.filter(standing);
  const ranked = live.map(player => ({player, draw:nextRandom(state)}))
    .sort((a, b) => b.player.hp - a.player.hp || b.player.damageDealt - a.player.damageDealt || a.draw - b.draw);
  // The others are placed below the winner by hit points (pinnedAt orders them for the results).
  ranked.forEach((row, index) => { row.player.finalRank = index; });
  const winner = ranked[0].player.id;
  if (isTournament(state)) {
    // Cards still standing at the bell place above cards pinned earlier in the bout.
    for (const row of ranked.slice(1)) { row.player.status = 'pinned'; row.player.pinnedAt = 1e9 - row.player.finalRank; }
    return finishBout(state, winner, events, 'final-bell');
  }
  return finish(state, 'final-bell', events, winner);
}

function finish(state, reason, events, winnerId, winnerTeam = null) {
  state.phase = 'finished';
  state.activeId = null;
  state.endReason = reason;
  state.winnerId = winnerId;
  state.winnerTeam = winnerTeam;
  state.results = results(state);
  events.push({type:'winner', ...(winnerId ? {playerId:winnerId} : {}), ...(winnerTeam !== null ? {teamId:state.teams[winnerTeam].id} : {}), reason});
}

function results(state) {
  if (isTag(state)) {
    return state.teams.map((team, index) => ({teamId:team.id, place:index === state.winnerTeam ? 1 : 2,
      hpLeft:team.members.reduce((sum, id) => sum + playerById(state, id).hp, 0), members:[...team.members]}))
      .sort((a, b) => a.place - b.place);
  }
  const key = player => {
    if (isTournament(state)) return [player.id === state.winnerId ? 1 : 0, player.reached, -(player.boutPlace ?? 9)];
    return [player.id === state.winnerId ? 1 : 0, player.status === 'in' ? 1 : 0, player.status === 'in' ? player.hp : 0,
      player.status === 'in' ? -(player.finalRank ?? 0) : player.pinnedAt ?? 0];
  };
  const rows = state.players.map(player => ({player, key:key(player)}))
    .sort((a, b) => { for (let i = 0; i < a.key.length; i++) if (a.key[i] !== b.key[i]) return b.key[i] - a.key[i]; return 0; });
  let place = 0;
  let last = null;
  return rows.map((row, index) => {
    const same = last && row.key.every((value, i) => value === last[i]);
    if (!same) place = index + 1;
    last = row.key;
    const p = row.player;
    return {playerId:p.id, place, hp:p.hp, landed:p.landed, blocked:p.blocked, pins:p.pins, damageDealt:p.damageDealt,
      ...(isTournament(state) && {reached:p.id === state.winnerId ? 'Champion' : state.bracket[p.reached]?.[0]?.roundName ?? 'First round'})};
  });
}

// ---------- Rounds: a Battle Royal, and every two-card match or bout ----------
// Every card still in locks in a target and a move privately; then the round plays out one attack at a time in a
// freshly shuffled order. A card pinned before its attack comes up loses it. Two-card contests use rounds because
// turn by turn they were close to a race the first card always won (first card 0.62–0.90 of duels in the simulation,
// whatever head start the second card was given): docs/TURNBUCKLE_CARD_CLASH_2026-12-22.md.

function openRound(state, events) {
  state.round++;
  state.phase = 'round';
  state.choices = {};
  state.activeId = null;
  for (const player of state.players) if (standing(player)) player.guard = 0;
  if (state.round > state.turnCap) return finalBell(state, events);
}

/** Players still to lock in this Battle Royal round. */
export function roundPending(state) {
  if (state.phase !== 'round') return [];
  return state.players.filter(player => standing(player) && !state.choices[player.id]).map(player => player.id);
}

function autopilotChoice(state, player) {
  const targets = legalTargets(state, player.id);
  const targetId = targets[randInt(state, targets.length)];
  const moveId = player.fin ? 'finisher' : player.sig ? 'signature' : BASICS[randInt(state, BASICS.length)].id;
  return {targetId, moveId};
}

function resolveRound(state, events) {
  const order = shuffleIn(state, state.players.filter(standing).map(player => player.id));
  events.push({type:'round', round:state.round, order:[...order]});
  for (const id of order) {
    const attacker = playerById(state, id);
    if (!standing(attacker)) { events.push({type:'skipped', playerId:id}); continue; }
    let {targetId, moveId, autopilot} = state.choices[id] ?? {...autopilotChoice(state, attacker), autopilot:true};
    if (!standing(playerById(state, targetId))) {
      const targets = legalTargets(state, id);
      if (!targets.length) break;
      targetId = targets[randInt(state, targets.length)];
      events.push({type:'redirect', playerId:id, targetId});
    }
    if (!moveStatus(attacker, moveId).ok) moveId = BASICS[0].id;
    resolveAttack(state, attacker, playerById(state, targetId), moveId, events, {autopilot:Boolean(autopilot)});
    if (state.players.filter(standing).length <= 1) break;
  }
  state.turnNumber++;
  if (!endIfDecided(state, events)) openRound(state, events);
}

// ---------- Commands ----------

function reject(state, code, message) {
  return {ok:false, state, duplicate:false, error:{code, message}};
}
const fingerprint = command => JSON.stringify([command.gameId, command.turnId, command.type, command.cardId ?? null,
  command.targetId ?? null, command.moveId ?? null]);

function record(state, events) {
  state.lastTurn = {n:(state.lastTurn?.n ?? 0) + 1, events};
  state.log.push(state.lastTurn);
  if (state.log.length > LOG_LIMIT) state.log.splice(0, state.log.length - LOG_LIMIT);
}

/**
 * trustedActor is server-derived: {role:'player', playerId} or {role:'host'}. Every command carries {gameId, turnId,
 * actionId, type}. Player commands: pick {cardId}, random, attack {targetId, moveId} (a Battle Royal round locks it in).
 * Host commands: begin (the next Tournament bout), timeout (the room's clock for the current step).
 */
export function act(state, trustedActor, command) {
  const actorKey = trustedActor?.role === 'host' ? 'host' : trustedActor?.role === 'player'
    && state.players.some(player => player.id === trustedActor.playerId) ? 'player:' + trustedActor.playerId : null;
  if (!actorKey) return reject(state, 'FORBIDDEN', 'Join this match before taking an action.');
  if (!command || typeof command.actionId !== 'string' || !TOKEN.test(command.actionId)) return reject(state, 'INVALID_ACTION', 'Supply a valid action id.');
  const receiptKey = JSON.stringify([actorKey, command.actionId]);
  const signature = fingerprint(command);
  const previous = state.receipts.find(receipt => receipt.key === receiptKey);
  if (previous) {
    return previous.signature === signature ? {ok:true, state, duplicate:true}
      : reject(state, 'ACTION_ID_REUSED', 'This action id was already used for a different request.');
  }
  if (command.gameId !== state.gameId || command.turnId !== state.turnId) return reject(state, 'STALE_ACTION', 'The match has moved on.');
  if (state.phase === 'finished') return reject(state, 'GAME_FINISHED', 'This match has finished.');
  const next = copy(state);
  const outcome = trustedActor.role === 'host' ? hostAction(next, command) : playerAction(next, trustedActor.playerId, command);
  if (outcome) return reject(state, outcome[0], outcome[1]);
  next.revision++;
  next.receipts.push({key:receiptKey, signature});
  if (next.receipts.length > RECEIPT_LIMIT) next.receipts.splice(0, next.receipts.length - RECEIPT_LIMIT);
  return {ok:true, state:next, duplicate:false};
}

function playerAction(state, playerId, command) {
  const player = playerById(state, playerId);
  switch (command.type) {
  case 'pick':
  case 'random': {
    if (state.phase !== 'pick') return ['WRONG_PHASE', 'Cards are chosen.'];
    if (player.cardId) return ['ALREADY_CHOSEN', 'Your card is chosen.'];
    if (command.type === 'pick') {
      if (!PICKABLE.includes(command.cardId)) return ['INVALID_CARD', 'Choose one of the cards on your phone.'];
      if (takenIds(state).has(command.cardId)) return ['CARD_TAKEN', 'That card has just been taken. Choose another, or take Random.'];
      Object.assign(player, {cardId:command.cardId, rarity:'common', random:false});
    } else dealRandom(state, player);
    // The pick stays private: the step (turnId) does not move until every card is chosen, so nobody learns whose
    // choice it was from a new step. Only "how many have chosen" is public.
    if (pickDone(state)) {
      const events = [];
      beginMatch(state, events);
      nextStepId(state);
      record(state, events);
    }
    return null;
  }
  case 'attack': {
    if (state.phase === 'round') {
      if (!standing(player)) return ['NOT_IN', 'Your card is out of this match.'];
      if (state.choices[playerId]) return ['LOCKED', 'Your move is locked in.'];
      if (!legalTargets(state, playerId).includes(command.targetId)) return ['INVALID_TARGET', 'Choose an opponent who is still in.'];
      const status = moveStatus(player, command.moveId);
      if (!status.ok) return ['INVALID_MOVE', status.reason];
      state.choices[playerId] = {targetId:command.targetId, moveId:command.moveId};
      if (!roundPending(state).length) {
        const events = [];
        resolveRound(state, events);
        nextStepId(state);
        record(state, events);
      }
      return null;
    }
    if (state.phase !== 'turn') return ['WRONG_PHASE', 'Wait for your turn.'];
    if (state.activeId !== playerId) return ['NOT_YOUR_TURN', 'Wait for your turn.'];
    if (!legalTargets(state, playerId).includes(command.targetId)) return ['INVALID_TARGET', 'Choose an opponent who is still in.'];
    const status = moveStatus(player, command.moveId);
    if (!status.ok) return ['INVALID_MOVE', status.reason];
    playTurn(state, player, command.targetId, command.moveId, false);
    return null;
  }
  default:
    return ['INVALID_ACTION', 'Choose one of the actions on your controller.'];
  }
}

function playTurn(state, player, targetId, moveId, autopilot) {
  const events = [];
  resolveAttack(state, player, playerById(state, targetId), moveId, events, {autopilot});
  if (!endIfDecided(state, events)) advanceTurn(state, events);
  nextStepId(state);
  record(state, events);
}

function hostAction(state, command) {
  switch (command.type) {
  case 'begin': {
    if (state.phase !== 'bout-end') return ['WRONG_PHASE', 'Nothing to start.'];
    const events = [];
    startBout(state, events);
    nextStepId(state);
    record(state, events);
    return null;
  }
  case 'timeout':
    return timeout(state);
  default:
    return ['INVALID_ACTION', 'Unknown host action.'];
  }
}

/** The room's clock for the current step: Random for every unchosen card, autopilot, or the next bout. */
function timeout(state) {
  if (state.phase === 'pick') {
    for (const player of state.players) if (!player.cardId) dealRandom(state, player);
    const events = [{type:'pick-timeout'}];
    beginMatch(state, events);
    nextStepId(state);
    record(state, events);
    return null;
  }
  if (state.phase === 'turn') {
    const player = playerById(state, state.activeId);
    const {targetId, moveId} = autopilotChoice(state, player);
    playTurn(state, player, targetId, moveId, true);
    return null;
  }
  if (state.phase === 'round') {
    for (const id of roundPending(state)) state.choices[id] = {...autopilotChoice(state, playerById(state, id)), autopilot:true};
    const events = [];
    resolveRound(state, events);
    nextStepId(state);
    record(state, events);
    return null;
  }
  if (state.phase === 'bout-end') return hostAction(state, {type:'begin'});
  return ['WRONG_PHASE', 'Nothing is waiting on the clock.'];
}

/** The step's clock: {kind, seconds}, or null. */
export function stepTimer(state) {
  const pace = TIMING[state.pace] ?? TIMING.standard;
  if (state.phase === 'pick') return {kind:'pick', seconds:pace.pick};
  if (state.phase === 'turn') return {kind:'turn', seconds:pace.turn};
  if (state.phase === 'round') return {kind:'round', seconds:pace.round};
  if (state.phase === 'bout-end') return {kind:'bout', seconds:pace.bout};
  return null;
}

/** Who must act at this step (seat ids). */
export function stepActors(state) {
  if (state.phase === 'pick') return state.players.filter(player => !player.cardId).map(player => player.id);
  if (state.phase === 'turn') return [state.activeId].filter(Boolean);
  if (state.phase === 'round') return roundPending(state);
  return [];
}

// ---------- Views ----------

/**
 * What every screen may see of a card: the card's identity (once the pick is over), hit points, the hit counter and
 * unlocks, Fired up and Guard up counts, and its tallies. Never a rating, never another card's choice.
 */
function publicPlayer(state, player) {
  const revealed = state.phase !== 'pick';
  return {id:player.id, name:player.name, cardId:revealed ? player.cardId : null, rarity:revealed ? player.rarity : null,
    random:revealed ? player.random : null, chosen:Boolean(player.cardId), status:player.status, hp:player.hp, maxHp:player.maxHp,
    hits:player.hits, sigReady:player.sig, finReady:player.fin, fired:player.fired, guard:player.guard,
    team:isTag(state) ? state.teams.findIndex(team => team.members.includes(player.id)) : null,
    landed:player.landed, blocked:player.blocked, pins:player.pins};
}

/** What this card has learned by attacking each opponent: the last result of each move (public knowledge). */
const notesFor = (state, viewerId) => copy(state.notes[viewerId] ?? {});

/**
 * The only view any screen gets. viewerId null is the TV. A holder (`viewerId`, a seat id) gets `me.card` with its own
 * card's ratings, effective attack now, and which moves are ready. Nothing else in here is private.
 */
export function publicView(state, viewerId = null) {
  const bout = currentBout(state);
  const view = {
    rulesVersion:state.rulesVersion, gameId:state.gameId, turnId:state.turnId, revision:state.revision, seq:state.seq,
    phase:state.phase, matchType:state.matchType, pace:state.pace, turnNumber:state.turnNumber, round:state.round, turnCap:state.turnCap,
    players:state.players.map(player => publicPlayer(state, player)), order:[...state.order], activeId:state.activeId,
    teams:state.teams?.map(team => ({id:team.id, name:team.name, members:[...team.members]})) ?? null,
    bracket:state.bracket?.map(round => round.map(item => ({id:item.id, roundName:item.roundName, players:[...item.players], winnerId:item.winnerId}))) ?? null,
    bout:bout ? {id:bout.id, roundName:bout.roundName, players:[...bout.players]} : null,
    lockedIds:state.phase === 'round' ? Object.keys(state.choices) : [],
    chosenCount:state.players.filter(player => player.cardId).length,
    lastTurn:state.lastTurn ? {n:state.lastTurn.n, events:copy(state.lastTurn.events)} : null,
    results:state.results ? copy(state.results) : null, endReason:state.endReason, winnerId:state.winnerId,
    winnerTeam:state.winnerTeam === null ? null : state.teams?.[state.winnerTeam]?.id ?? null,
    rules:{fired:RULES.fired, guard:RULES.guard, hitsForSignature:HITS_FOR_SIGNATURE, damage:DAMAGE},
    me:null,
  };
  const viewer = viewerId ? playerById(state, viewerId) : null;
  if (!viewer) return view;
  const me = {id:viewer.id, canPick:state.phase === 'pick' && !viewer.cardId, canAct:false, canLock:false, locked:null, targets:[], moves:[], card:null};
  if (viewer.cardId) {
    const ratings = ratingsFor(viewer.cardId, viewer.rarity);
    const card = cardById.get(viewer.cardId);
    me.card = {cardId:viewer.cardId, rarity:viewer.rarity, random:viewer.random, name:card.name, style:card.style,
      moves:MOVE_IDS.map(id => ({id, name:moveName(viewer.cardId, id), tier:moveTier(id), attack:ratings[id].attack, defence:ratings[id].defence}))};
  }
  if (state.phase === 'turn' && state.activeId === viewer.id) me.canAct = true;
  if (state.phase === 'round' && standing(viewer)) {
    me.locked = state.choices[viewer.id] ? {targetId:state.choices[viewer.id].targetId, moveId:state.choices[viewer.id].moveId} : null;
    me.canLock = !me.locked;
  }
  if (me.canAct || me.canLock) {
    me.targets = legalTargets(state, viewer.id);
    me.moves = MOVE_IDS.map(id => {
      const status = moveStatus(viewer, id);
      return {id, name:moveName(viewer.cardId, id), tier:moveTier(id), attack:effective(viewer, id).attack, ok:status.ok, reason:status.reason};
    });
    me.notes = notesFor(state, viewer.id);
  }
  if (bout) me.inBout = bout.players.includes(viewer.id);
  view.me = me;
  return view;
}

export {isTag, isBrawl, isTournament};
