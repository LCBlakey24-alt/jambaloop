/**
 * Turnbuckle Tussle · Main Event: the authoritative turn-based rules engine (stage 1, 16 December 2026).
 *
 * Design: docs/BRIEF_TURNBUCKLE_MAIN_EVENT_2026-12-13.md (Version 2) on claude/turnbuckle-main-event, with the
 * choices in docs/OWNER_DIRECTION_2026-12-16.md. Build record, final numbers and every change from the brief:
 * docs/MAIN_EVENT_BUILD_2026-12-16.md.
 *
 * Pure: no timers, no I/O, no clock and no Math.random. Every random draw comes from a seeded generator whose state
 * lives in the match state (`rng`), so a match is reproducible from its seed and identical for every viewer, and a
 * sealed handover carries it. State is plain data (objects, arrays, numbers, strings, booleans, null).
 *
 * The room adapter (stage 2) authenticates the actor, supplies a secret seed, arms one timer per step and calls
 * act(..., {type:'timeout'}) as the host when it fires. Never send the state itself to a client: use publicView().
 */
import {CLASSES, FINISHER_FLOOR, MOVE_SLOTS, matchUnlocks, moveDamage, moveOf, offeredWrestlers, sanitiseHouse,
  wrestlerById} from './main-event-roster.js';

export const RULES_VERSION = 'main-event-2026-12-17';
export const MODES = Object.freeze(['free-for-all', 'tag']);
export const SELECTIONS = Object.freeze(['pick', 'pack']);
export const PACES = Object.freeze(['standard', 'relaxed']);
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;

/**
 * Every tuned number in one place. The brief's first numbers are kept unless the build record says otherwise.
 * hp: starting hit points for a standard card, by player count (Free-for-all) and for Tag Team (the larger team;
 * a smaller team gets the same total, rounded to 5).
 */
export const RULES = Object.freeze({
  hp:Object.freeze({2:100, 3:150, 4:200, 5:170, 6:130, 7:120, 8:110}),
  tagHp:Object.freeze({2:100, 3:70, 4:50}),
  /** Tag Team in pairs (6 or 8 players), by number of teams. */
  pairsHp:Object.freeze({3:100, 4:80}),
  rarityBonus:Object.freeze({standard:0, foil:5, prism:10}),
  /** Out of 100: standard 0–79, foil 80–96, prism 97–99. */
  rarityOdds:Object.freeze({standard:80, foil:17, prism:3}),
  momentumMax:5,
  signatureCost:3,
  /** Momentum for landing a basic or special, and for being hit. */
  landMomentum:1,
  hitMomentum:1,
  /** A Grapple special needs the target at or below this share of their starting hit points (85 of 100). */
  grappleShare:0.85,
  /** A Finisher needs full momentum and the target at or below this many hit points. */
  finisherThreshold:35,
  finalBellLaps:16,
  braceShare:0.25,
  wrongCounterShare:0.25,
  reversalDamage:5,
  apronRecovery:3,
  tagMomentum:1,
  /**
   * Momentum each place in the turn order starts with, by Free-for-all player count (missing means 0). Not in the
   * brief: in a two-player match the second wrestler starts with 4, which took the first mover's edge from about
   * 21 points to about 6 in the simulation. Larger fields and Tag Team showed no gain from a head start.
   */
  startMomentum:Object.freeze({2:Object.freeze([0, 4])}),
  /** The same for Tag Team with two teams: the second team's first legal wrestler starts with 2. */
  tagStartMomentum:Object.freeze({2:Object.freeze([0, 2])}),
  /**
   * Free-for-all lap order by player count (missing means 'fixed', the roll-off order every lap). Stage 2 tuning
   * slot: 'snake' reverses the order every other lap, 'rotate' starts each lap one place later, 'reverse-second'
   * reverses lap two only. See docs/MAIN_EVENT_STAGE2_BUILD_2026-12-17.md for what the simulation showed.
   */
  lapOrder:Object.freeze({}),
  /**
   * Opening exchange, by Free-for-all player count (missing means off): in the first lap each wrestler must attack
   * the next wrestler in the order (the last attacks the first), so everyone deals and takes one hit before anyone
   * chooses a target. Stage 2 fairness rule (17 December 2026): it took the first mover's edge from 1.34 to 1.15
   * (3 players) and 1.30 to 1.10 (4 players) in mixed play; see docs/MAIN_EVENT_STAGE2_BUILD_2026-12-17.md. A lap
   * order that reverses or rotates did not help on its own, so lapOrder stays fixed.
   */
  opening:Object.freeze({3:true, 4:true, 5:true, 6:true, 7:true, 8:true}),
});
export const LAP_ORDERS = Object.freeze(['fixed', 'snake', 'rotate', 'reverse-second']);

/** Seconds for each step; the room adapter owns the clock. Relaxed is the existing slower setting. */
export const TIMING = Object.freeze({
  standard:Object.freeze({pick:20, spin:15, rolloff:6, turn:15, reaction:4}),
  relaxed:Object.freeze({pick:30, spin:20, rolloff:6, turn:25, reaction:6}),
});

/** Team sizes for Tag Team. 2 and 3 players play Free-for-all only. */
export const TEAM_SIZES = Object.freeze({
  4:Object.freeze({'two-teams':[2, 2]}),
  5:Object.freeze({'two-teams':[3, 2]}),
  6:Object.freeze({'two-teams':[3, 3], pairs:[2, 2, 2]}),
  7:Object.freeze({'two-teams':[4, 3]}),
  8:Object.freeze({'two-teams':[4, 4], pairs:[2, 2, 2, 2]}),
});
export const CORNERS = Object.freeze(['red', 'blue', 'gold', 'green']);
const WRAPPERS = Object.freeze(['silver', 'gold', 'holographic']);

const TOKEN = /^[A-Za-z0-9._:-]{1,96}$/;
const RECEIPT_LIMIT = 128;
const LOG_LIMIT = 8;
const copy = value => structuredClone(value);
const round5 = value => Math.round(value / 5) * 5;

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
const standing = player => player.status === 'in';
const alive = player => player.status === 'in' || player.status === 'apron';

export function startingHp(playerCount, mode = 'free-for-all', teamSize = null, largestTeam = null, teamCount = 2) {
  if (mode !== 'tag') return RULES.hp[playerCount];
  if (teamCount > 2) return RULES.pairsHp[teamCount];
  const base = RULES.tagHp[largestTeam];
  return teamSize === largestTeam ? base : round5(base * largestTeam / teamSize);
}

function rollRarity(state) {
  const roll = randInt(state, 100);
  if (roll < RULES.rarityOdds.standard) return 'standard';
  if (roll < RULES.rarityOdds.standard + RULES.rarityOdds.foil) return 'foil';
  return 'prism';
}

function nextStep(state) {
  state.seq++;
  state.turnId = state.gameId + ':' + state.seq;
}

// ---------- Setup ----------

/**
 * options: gameId, players [{id, name}], mode 'free-for-all' | 'tag', selection 'pick' | 'pack', reaction (Defender
 * reaction, off by default), openAllTogether (Pack wheel, 6+ players), teamFormat 'two-teams' | 'pairs' (6 or 8 in
 * Tag Team), pace 'standard' | 'relaxed', house (the TV's collection, checked here), seed (a secret 32-bit integer
 * from the server), teams (optional explicit [[ids], [ids]] for Tag Team).
 * testing: {includePending} offers pending wrestlers; only tests and the simulation may set it.
 */
export function createGame(options = {}, testing = {}) {
  const {gameId, players, mode = 'free-for-all', selection = 'pick', reaction = false, openAllTogether = false,
    teamFormat = 'two-teams', pace = 'standard', house = null, seed, teams = null} = options;
  const lapOrder = testing.lapOrder ?? (mode === 'tag' ? 'fixed' : RULES.lapOrder[players?.length] ?? 'fixed');
  const openingRule = testing.opening ?? RULES.opening[players?.length] ?? false;
  const opening = mode !== 'tag' && Boolean(openingRule);
  const openingBasics = opening && openingRule === 'basics';
  if (!LAP_ORDERS.includes(lapOrder)) throw new TypeError('Unknown lap order.');
  if (typeof gameId !== 'string' || !TOKEN.test(gameId)) throw new TypeError('Supply a fresh non-secret gameId for each match.');
  if (!Number.isInteger(seed)) throw new TypeError('Supply a secret integer seed from the server.');
  if (!MODES.includes(mode)) throw new TypeError('Choose Free-for-all or Tag Team.');
  if (!SELECTIONS.includes(selection)) throw new TypeError('Choose Pick or Pack wheel.');
  if (!PACES.includes(pace)) throw new TypeError('Choose the standard or relaxed pace.');
  if (!Array.isArray(players) || players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) throw new TypeError('Main Event takes 2 to 8 players.');
  const ids = new Set();
  const roster = players.map(player => {
    if (!player || typeof player.id !== 'string' || !TOKEN.test(player.id) || ids.has(player.id)
      || typeof player.name !== 'string' || !player.name.trim() || player.name.length > 60) {
      throw new TypeError('Players need unique public ids and names of 1 to 60 characters.');
    }
    ids.add(player.id);
    return {id:player.id, name:player.name.trim(), wrestlerId:null, rarity:null, baseHp:0, hp:0, maxHp:0, momentum:0,
      team:null, status:'in', roll:null, lastHitBy:null, lastAerialSpecial:false, damageDealt:0, knockouts:0, outTurn:null,
      autopilotTurns:0};
  });
  const count = roster.length;
  const checkedHouse = sanitiseHouse(house);
  const pool = offeredWrestlers(checkedHouse, {includePending:Boolean(testing.includePending)});
  if (pool.length < count) throw new RangeError('This house does not have enough wrestlers for every player.');

  const state = {
    schemaVersion:1, rulesVersion:RULES_VERSION, gameId, mode, selection, reaction:Boolean(reaction), pace,
    openAllTogether:Boolean(openAllTogether) && selection === 'pack' && count >= 6,
    teamFormat:mode === 'tag' ? teamFormat : null,
    rng:seed >>> 0, seq:0, turnId:'', revision:0, phase:selection,
    players:roster, pool:[...pool], seatOrder:[], seatIndex:0, packs:[],
    rolloff:null, order:[], lapOrder, opening, openingBasics, ring:[], teams:[], teamOrder:[], cursor:0, lap:0, turnNumber:0, activeId:null,
    pending:null, lastTurn:null, log:[], winnerIds:[], winningTeam:null, draw:false, endReason:null, results:null,
    house:checkedHouse, unlocks:null, receipts:[],
  };

  if (mode === 'tag') setUpTeams(state, teamFormat, teams);
  else for (const player of state.players) player.baseHp = startingHp(count);

  state.seatOrder = shuffleIn(state, state.players.map(player => player.id));
  if (selection === 'pack') dealPacks(state);
  nextStep(state);
  return state;
}

function setUpTeams(state, teamFormat, explicit) {
  const count = state.players.length;
  const sizes = TEAM_SIZES[count]?.[teamFormat];
  if (!sizes) throw new TypeError('Tag Team needs 4 to 8 players; pairs are for 6 or 8 players.');
  let groups;
  if (explicit) {
    const flat = explicit.flat();
    const ok = Array.isArray(explicit) && explicit.length === sizes.length
      && [...explicit].map(group => group.length).sort().join() === [...sizes].sort().join()
      && flat.length === count && new Set(flat).size === count && flat.every(id => playerById(state, id));
    if (!ok) throw new TypeError('Teams must use every player once, in the sizes this player count allows.');
    groups = explicit.map(group => [...group]);
  } else {
    const shuffled = shuffleIn(state, state.players.map(player => player.id));
    let at = 0;
    groups = sizes.map(size => shuffled.slice(at, at += size));
  }
  const largest = Math.max(...groups.map(group => group.length));
  state.teams = groups.map((members, index) => ({id:'team-' + (index + 1), corner:CORNERS[index], members:[...members],
    startTotal:0, out:false, outTurn:null}));
  state.teams.forEach((team, index) => {
    for (const id of team.members) {
      const player = playerById(state, id);
      player.team = index;
      player.baseHp = startingHp(count, 'tag', team.members.length, largest, groups.length);
    }
  });
}

/** Pack wheel: the server decides every pack before anyone spins. Contents stay out of every view until opened. */
function dealPacks(state) {
  const count = state.players.length;
  const size = Math.min(state.pool.length, Math.max(count, Math.min(10, Math.max(6, count + 2))));
  const dealt = shuffleIn(state, state.pool).slice(0, size);
  state.packs = dealt.map((wrestlerId, slot) => ({slot, wrapper:WRAPPERS[randInt(state, WRAPPERS.length)], wrestlerId,
    rarity:rollRarity(state), forId:null, opened:false}));
  // Which pack each seat will open is also fixed now; the spin is theatre.
  const slots = shuffleIn(state, state.packs.map(pack => pack.slot));
  state.seatOrder.forEach((id, index) => { state.packs[slots[index]].forId = id; });
}

function assignWrestler(state, player, wrestlerId, rarity) {
  player.wrestlerId = wrestlerId;
  player.rarity = rarity;
  player.maxHp = player.baseHp + RULES.rarityBonus[rarity];
  player.hp = player.maxHp;
}

function afterSelection(state) {
  state.seatIndex++;
  if (state.players.every(player => player.wrestlerId)) startRolloff(state);
  else nextStep(state);
}

function openPack(state, player, by) {
  const pack = state.packs.find(item => item.forId === player.id);
  pack.opened = true;
  assignWrestler(state, player, pack.wrestlerId, pack.rarity);
  return {type:'pack-opened', playerId:player.id, slot:pack.slot, wrestlerId:pack.wrestlerId, rarity:pack.rarity, by};
}

// ---------- Roll-off and order ----------

function rankByRolls(state, ids, rounds) {
  const rolls = {};
  for (const id of ids) rolls[id] = 1 + randInt(state, 100);
  rounds.push({ids:[...ids], rolls});
  const values = [...new Set(Object.values(rolls))].sort((a, b) => b - a);
  const out = [];
  for (const value of values) {
    const group = ids.filter(id => rolls[id] === value);
    out.push(...(group.length > 1 ? rankByRolls(state, group, rounds) : group));
  }
  return out;
}

function startRolloff(state) {
  const rounds = [];
  const ids = state.players.filter(alive).map(player => player.id);
  const order = rankByRolls(state, ids, rounds);
  for (const player of state.players) player.roll = rounds[0].rolls[player.id] ?? null;
  state.rolloff = {rounds, order};
  state.phase = 'rolloff';
  state.lastTurn = {turnNumber:0, events:[...(state.lastTurn?.events ?? []), {type:'rolloff', order:[...order], rolls:{...rounds[0].rolls}, rerolls:rounds.length - 1}]};
  nextStep(state);
}

function beginMatch(state) {
  const order = state.rolloff.order.filter(id => alive(playerById(state, id)));
  order.forEach((id, index) => {
    const player = playerById(state, id);
    player.momentum = RULES.startMomentum[order.length]?.[index] ?? 0;
  });
  if (state.mode === 'tag') {
    for (const team of state.teams) {
      team.members.sort((a, b) => state.rolloff.order.indexOf(a) - state.rolloff.order.indexOf(b));
      team.startTotal = team.members.reduce((sum, id) => sum + playerById(state, id).maxHp, 0);
      const legal = team.members.find(id => alive(playerById(state, id)));
      for (const id of team.members) {
        const player = playerById(state, id);
        if (alive(player)) player.status = id === legal ? 'in' : 'apron';
      }
    }
    // The team with the highest single roll starts; the teams then alternate in that order.
    state.teamOrder = state.teams.map((team, index) => index)
      .sort((a, b) => firstPlace(state.teams[a], order) - firstPlace(state.teams[b], order));
    for (const player of state.players) player.momentum = 0;
    state.teamOrder.forEach((teamIndex, index) => {
      const legal = state.teams[teamIndex].members.find(id => playerById(state, id).status === 'in');
      if (legal) playerById(state, legal).momentum = RULES.tagStartMomentum[state.teamOrder.length]?.[index] ?? 0;
    });
  }
  state.order = order;
  state.ring = lapRing(state, 1);
  state.cursor = 0;
  state.lap = 1;
  state.turnNumber = 1;
  state.phase = 'turn';
  const events = [{type:'opening-bell', order:[...order]}];
  if (state.mode === 'tag') {
    state.activeId = legalOf(state, state.teamOrder[0]);
    events.push(...apronRecovery(state, state.teamOrder[0]));
  } else state.activeId = state.ring[0];
  if (endIfDecided(state, events)) { state.lastTurn = {turnNumber:0, events}; return; }
  state.lastTurn = {turnNumber:0, events};
  nextStep(state);
}

/** A team's best place in the roll-off order (a team with nobody left sorts last). */
const firstPlace = (team, order) => Math.min(order.length, ...team.members.map(id => order.indexOf(id)).filter(index => index >= 0));
const legalOf = (state, teamIndex) => state.teams[teamIndex].members.find(id => playerById(state, id).status === 'in') ?? null;

function apronRecovery(state, teamIndex) {
  const events = [];
  for (const id of state.teams[teamIndex].members) {
    const player = playerById(state, id);
    if (player.status !== 'apron' || player.hp >= player.maxHp) continue;
    const gained = Math.min(RULES.apronRecovery, player.maxHp - player.hp);
    player.hp += gained;
    events.push({type:'apron-recovery', playerId:id, gained, hp:player.hp});
  }
  return events;
}

// ---------- Moves ----------

/** Can `attacker` use `moveId` on `target` now? Returns {ok, reason}. Reasons are the phone's words. */
export function moveStatus(state, attacker, target, moveId) {
  const move = moveOf(attacker.wrestlerId, moveId);
  if (!move) return {ok:false, reason:'Unknown move'};
  if (state.openingBasics && move.tier !== 'basic' && openingTarget(state, attacker.id)) return {ok:false, reason:'Opening exchange: basics only'};
  if (move.tier === 'special' && move.cls === 'grapple') {
    const limit = grappleLimit(target);
    if (target.hp > limit) return {ok:false, reason:`Target must be at ${limit} HP or less`};
  }
  if (move.tier === 'special' && move.cls === 'aerial' && attacker.lastAerialSpecial) return {ok:false, reason:'Used last turn'};
  if (move.tier === 'signature' && attacker.momentum < RULES.signatureCost) {
    return {ok:false, reason:`Needs ${RULES.signatureCost} momentum (you have ${attacker.momentum})`};
  }
  if (move.tier === 'finisher' && (attacker.momentum < RULES.momentumMax || target.hp > RULES.finisherThreshold)) {
    return {ok:false, reason:`Needs full momentum and target at ${RULES.finisherThreshold} HP or less`};
  }
  return {ok:true, reason:null};
}

export const grappleLimit = target => Math.floor(target.maxHp * RULES.grappleShare);

/** Rivals the active wrestler may attack. */
export function legalTargets(state, attackerId = state.activeId) {
  const attacker = playerById(state, attackerId);
  if (!attacker || !standing(attacker)) return [];
  const rivals = state.players.filter(player => player.id !== attacker.id && standing(player)
    && (state.mode !== 'tag' || player.team !== attacker.team)).map(player => player.id);
  const next = openingTarget(state, attackerId);
  return next && rivals.includes(next) ? [next] : rivals;
}

/** In the opening exchange (first lap only), the one rival this wrestler must attack: the next one standing. */
export function openingTarget(state, attackerId) {
  if (!state.opening || state.mode === 'tag' || state.lap !== 1 || state.phase === 'finished') return null;
  const ring = state.ring?.length ? state.ring : state.order;
  const at = ring.indexOf(attackerId);
  if (at < 0) return null;
  for (let step = 1; step < ring.length; step++) {
    const id = ring[(at + step) % ring.length];
    if (standing(playerById(state, id))) return id;
  }
  return null;
}

export function moveOptions(state, attackerId, targetId) {
  const attacker = playerById(state, attackerId);
  const target = playerById(state, targetId);
  return MOVE_SLOTS.map(id => {
    const move = moveOf(attacker.wrestlerId, id);
    const status = moveStatus(state, attacker, target, id);
    return {id, name:move.name, tier:move.tier, cls:move.cls, anim:move.anim, damage:moveDamage(attacker.wrestlerId, id), ok:status.ok, reason:status.reason};
  });
}

function strongestBasic(wrestlerId) {
  return ['basic-1', 'basic-2'].reduce((best, id) => moveDamage(wrestlerId, id) > moveDamage(wrestlerId, best) ? id : best, 'basic-1');
}

/** Autopilot: the strongest basic on the rival who last hit them, or a seeded rival. Draws from the match's rng. */
function autopilotChoice(state, player) {
  const targets = legalTargets(state, player.id);
  const targetId = targets.includes(player.lastHitBy) ? player.lastHitBy : targets[randInt(state, targets.length)];
  return {targetId, moveId:strongestBasic(player.wrestlerId)};
}

function resolveAttack(state, attackerId, targetId, moveId, reaction, autopilot) {
  const attacker = playerById(state, attackerId);
  const target = playerById(state, targetId);
  const move = moveOf(attacker.wrestlerId, moveId);
  const base = moveDamage(attacker.wrestlerId, moveId);
  const events = [];
  let damage = base;
  let result = 'hit';
  let reactionInfo = null;
  if (reaction && move.tier !== 'finisher') {
    if (reaction.kind === 'brace') {
      damage = Math.max(1, Math.round(base * (1 - RULES.braceShare)));
      reactionInfo = {kind:'brace', applied:true};
    } else if (reaction.kind === 'counter') {
      if (move.tier === 'signature') reactionInfo = {kind:'counter', cls:reaction.cls, applied:false};
      else if (reaction.cls === move.cls) {
        result = 'reversed';
        damage = 0;
        reactionInfo = {kind:'counter', cls:reaction.cls, applied:true, correct:true};
      } else {
        damage = Math.round(base * (1 + RULES.wrongCounterShare));
        reactionInfo = {kind:'counter', cls:reaction.cls, applied:true, correct:false};
      }
    }
  } else if (reaction) reactionInfo = {kind:reaction.kind, ...(reaction.cls && {cls:reaction.cls}), applied:false};

  if (move.tier === 'signature') attacker.momentum -= RULES.signatureCost;
  if (move.tier === 'finisher') attacker.momentum = 0;
  attacker.lastAerialSpecial = move.tier === 'special' && move.cls === 'aerial';

  const attack = {type:'attack', attackerId, targetId, moveId, moveName:move.name, tier:move.tier, cls:move.cls, anim:move.anim,
    base, damage, result, reaction:reactionInfo, autopilot:Boolean(autopilot)};
  events.push(attack);
  if (result === 'reversed') {
    const lost = Math.min(attacker.hp, RULES.reversalDamage);
    attacker.hp -= lost;
    target.damageDealt += lost;
    attack.reversalDamage = lost;
    attack.attackerHp = attacker.hp;
    attack.targetHp = target.hp;
    attack.momentum = {[attackerId]:attacker.momentum, [targetId]:target.momentum};
    if (attacker.hp <= 0) events.push(...knockOut(state, attacker, target, false));
    return events;
  }
  const lost = Math.min(target.hp, damage);
  target.hp -= lost;
  attacker.damageDealt += lost;
  if (move.tier === 'basic' || move.tier === 'special') attacker.momentum = Math.min(RULES.momentumMax, attacker.momentum + RULES.landMomentum);
  if (target.hp > 0) {
    target.momentum = Math.min(RULES.momentumMax, target.momentum + RULES.hitMomentum);
    target.lastHitBy = attackerId;
  }
  attack.attackerHp = attacker.hp;
  attack.targetHp = target.hp;
  attack.momentum = {[attackerId]:attacker.momentum, [targetId]:target.momentum};
  if (target.hp <= 0) events.push(...knockOut(state, target, attacker, move.tier === 'finisher', move.name));
  return events;
}

function knockOut(state, player, by, finisher, moveName = null) {
  player.status = 'out';
  player.hp = 0;
  player.outTurn = state.turnNumber;
  by.knockouts++;
  const events = [{type:'knockout', playerId:player.id, byId:by.id, finisher, ...(moveName && {moveName})}];
  if (state.mode === 'tag') events.push(...climbIn(state, player.team));
  return events;
}

/** In Tag Team, the next partner on the apron climbs in when the legal wrestler is out. */
function climbIn(state, teamIndex) {
  const team = state.teams[teamIndex];
  if (team.members.some(id => playerById(state, id).status === 'in')) return [];
  const next = team.members.find(id => playerById(state, id).status === 'apron');
  if (!next) {
    team.out = true;
    team.outTurn = state.turnNumber;
    return [{type:'team-out', teamId:team.id}];
  }
  playerById(state, next).status = 'in';
  return [{type:'climb-in', teamId:team.id, playerId:next}];
}

// ---------- Turn flow ----------

function endIfDecided(state, events) {
  if (state.mode === 'tag') {
    const left = state.teams.filter(team => team.members.some(id => alive(playerById(state, id))));
    if (left.length <= 1) { finish(state, 'knockout', events); return true; }
  } else if (state.players.filter(standing).length <= 1) { finish(state, 'knockout', events); return true; }
  return false;
}

/**
 * The Free-for-all order for one lap: the roll-off order, changed by the lap order style. Everyone keeps a place in
 * every lap; knocked-out wrestlers are skipped as they come up.
 */
function lapRing(state, lap) {
  const order = state.order;
  const style = state.lapOrder ?? 'fixed';
  if (style === 'snake' && lap % 2 === 0) return [...order].reverse();
  if (style === 'reverse-second' && lap === 2) return [...order].reverse();
  if (style === 'rotate') { const shift = (lap - 1) % order.length; return [...order.slice(shift), ...order.slice(0, shift)]; }
  return order;
}

/** Move to the next turn, counting laps; the Final Bell rings after RULES.finalBellLaps laps. */
function advanceTurn(state, events) {
  if (endIfDecided(state, events)) return;
  let ring = state.mode === 'tag' ? state.teamOrder : state.ring ?? state.order;
  const ok = state.mode === 'tag'
    ? index => state.teams[ring[index]].members.some(id => playerById(state, id).status === 'in')
    : index => standing(playerById(state, ring[index]));
  let index = state.cursor;
  // Two passes at most: a new lap can bring a new ring, and someone is always standing (endIfDecided above).
  for (let step = 0; step < ring.length * 2; step++) {
    index = (index + 1) % ring.length;
    if (index === 0) {
      state.lap++;
      if (state.mode !== 'tag') ring = state.ring = lapRing(state, state.lap);
    }
    if (ok(index)) break;
  }
  if (state.lap > RULES.finalBellLaps) {
    state.lap = RULES.finalBellLaps;
    events.push({type:'final-bell', laps:RULES.finalBellLaps});
    finish(state, 'final-bell', events);
    return;
  }
  state.cursor = index;
  state.turnNumber++;
  state.phase = 'turn';
  state.pending = null;
  if (state.mode === 'tag') {
    state.activeId = legalOf(state, ring[index]);
    events.push(...apronRecovery(state, ring[index]));
  } else state.activeId = ring[index];
  events.push({type:'next-turn', playerId:state.activeId, turnNumber:state.turnNumber, lap:state.lap});
  nextStep(state);
}

function record(state, events) {
  state.lastTurn = {turnNumber:state.turnNumber, events};
  state.log.push(copy(state.lastTurn));
  if (state.log.length > LOG_LIMIT) state.log.splice(0, state.log.length - LOG_LIMIT);
}

function completeTurn(state, events) {
  const turnNumber = state.turnNumber;
  advanceTurn(state, events);
  state.lastTurn = {turnNumber, events};
  state.log.push(copy(state.lastTurn));
  if (state.log.length > LOG_LIMIT) state.log.splice(0, state.log.length - LOG_LIMIT);
}

function startAttack(state, attackerId, targetId, moveId, autopilot) {
  const attacker = playerById(state, attackerId);
  if (autopilot) attacker.autopilotTurns++;
  if (state.reaction) {
    state.phase = 'reaction';
    state.pending = {attackerId, targetId, moveId, autopilot:Boolean(autopilot)};
    state.lastTurn = {turnNumber:state.turnNumber, events:[{type:'incoming', attackerId, targetId, autopilot:Boolean(autopilot)}]};
    nextStep(state);
    return;
  }
  completeTurn(state, resolveAttack(state, attackerId, targetId, moveId, null, autopilot));
}

function resolvePending(state, reaction) {
  const {attackerId, targetId, moveId, autopilot} = state.pending;
  state.pending = null;
  completeTurn(state, resolveAttack(state, attackerId, targetId, moveId, reaction, autopilot));
}

function doTag(state, player, partnerId) {
  const partner = playerById(state, partnerId);
  player.status = 'apron';
  player.lastAerialSpecial = false;
  partner.status = 'in';
  partner.momentum = Math.min(RULES.momentumMax, partner.momentum + RULES.tagMomentum);
  completeTurn(state, [{type:'tag', fromId:player.id, toId:partner.id, teamId:state.teams[player.team].id, momentum:partner.momentum}]);
}

// ---------- Ending and results ----------

function finish(state, reason, events) {
  state.phase = 'finished';
  state.endReason = reason;
  state.pending = null;
  state.activeId = null;
  if (state.mode === 'tag') finishTeams(state);
  else finishSingles(state);
  const pulled = state.packs.filter(pack => pack.opened && pack.rarity !== 'standard').map(pack => ({id:pack.wrestlerId, rarity:pack.rarity}));
  state.unlocks = matchUnlocks(state.house, pulled);
  events.push({type:'winner', winnerIds:[...state.winnerIds], ...(state.winningTeam && {teamId:state.winningTeam}), draw:state.draw, reason});
  nextStep(state);
}

function finishSingles(state) {
  const placed = state.players.filter(player => player.status !== 'withdrawn');
  const stand = placed.filter(standing).sort((a, b) => b.hp - a.hp || b.damageDealt - a.damageDealt);
  const out = placed.filter(player => player.status === 'out').sort((a, b) => b.outTurn - a.outTurn || b.damageDealt - a.damageDealt);
  const top = stand[0];
  state.winnerIds = top ? stand.filter(player => player.hp === top.hp && player.damageDealt === top.damageDealt).map(player => player.id) : [];
  state.draw = state.winnerIds.length > 1;
  const ranked = [...stand, ...out];
  const results = [];
  ranked.forEach((player, index) => {
    const previous = results[index - 1];
    const tied = previous && (player.status === 'in'
      ? ranked[index - 1].status === 'in' && ranked[index - 1].hp === player.hp && ranked[index - 1].damageDealt === player.damageDealt
      : ranked[index - 1].status === 'out' && ranked[index - 1].outTurn === player.outTurn && ranked[index - 1].damageDealt === player.damageDealt);
    results.push({playerId:player.id, place:tied ? previous.place : index + 1, hp:player.hp, damageDealt:player.damageDealt, knockouts:player.knockouts});
  });
  state.results = results;
}

function teamScore(state, team) {
  const left = team.members.reduce((sum, id) => sum + (alive(playerById(state, id)) ? playerById(state, id).hp : 0), 0);
  const dealt = team.members.reduce((sum, id) => sum + playerById(state, id).damageDealt, 0);
  return {left, share:team.startTotal ? left / team.startTotal : 0, dealt};
}

function finishTeams(state) {
  const rows = state.teams.map((team, index) => ({index, team, ...teamScore(state, team)}));
  const standingRows = rows.filter(row => row.left > 0).sort((a, b) => b.share - a.share || b.dealt - a.dealt);
  const outRows = rows.filter(row => row.left <= 0).sort((a, b) => (b.team.outTurn ?? 0) - (a.team.outTurn ?? 0) || b.dealt - a.dealt);
  const ranked = [...standingRows, ...outRows];
  const top = ranked[0];
  const winners = standingRows.filter(row => row.share === top.share && row.dealt === top.dealt);
  state.draw = winners.length > 1;
  state.winningTeam = state.draw ? null : top.team.id;
  state.winnerIds = winners.flatMap(row => row.team.members.filter(id => playerById(state, id).status !== 'withdrawn'));
  state.results = ranked.map((row, index) => ({teamId:row.team.id, place:winners.includes(row) ? 1 : index + 1,
    hpLeft:row.left, share:Math.round(row.share * 1000) / 1000, damageDealt:row.dealt}));
}

// ---------- Actions ----------

function reject(state, code, message) {
  return {ok:false, state, duplicate:false, error:{code, message}};
}

const fingerprint = command => JSON.stringify([command.gameId, command.turnId, command.type, command.wrestlerId ?? null,
  command.targetId ?? null, command.moveId ?? null, command.partnerId ?? null, command.reaction ?? null, command.cls ?? null,
  command.playerId ?? null]);

/**
 * trustedActor is server-derived: {role:'player', playerId} or {role:'host'}.
 * Every command carries {gameId, turnId, actionId, type}. turnId is the step it answers; a repeated actionId
 * returns the earlier outcome without changing anything, and a command for an earlier step is refused.
 * Player commands: pick {wrestlerId}, spin, attack {targetId, moveId}, tag {partnerId}, react {reaction:'brace'|
 * 'counter'|'none', cls}. Host commands: begin (after the roll-off), open-all (Pack wheel, 6+), withdraw
 * {playerId}, and timeout (the room's timer for the current step: random pick, spin for them, begin, autopilot, or
 * no reaction).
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
  return {ok:true, state:next, duplicate:false, events:copy(next.lastTurn?.events ?? [])};
}

const currentSeat = state => state.seatOrder[state.seatIndex];

function playerAction(state, playerId, command) {
  const player = playerById(state, playerId);
  switch (command.type) {
  case 'pick': {
    if (state.phase !== 'pick') return ['WRONG_PHASE', 'Picking is over.'];
    if (currentSeat(state) !== playerId) return ['NOT_YOUR_TURN', 'Wait for your pick.'];
    if (!state.pool.includes(command.wrestlerId)) return ['INVALID_WRESTLER', 'Choose a wrestler this house has.'];
    const taken = state.players.find(item => item.wrestlerId === command.wrestlerId);
    if (taken) return ['TAKEN', 'Taken by ' + taken.name + '.'];
    assignWrestler(state, player, command.wrestlerId, 'standard');
    state.lastTurn = {turnNumber:0, events:[{type:'picked', playerId, wrestlerId:command.wrestlerId, by:'player'}]};
    afterSelection(state);
    return null;
  }
  case 'spin': {
    if (state.phase !== 'pack') return ['WRONG_PHASE', 'The wheel is closed.'];
    if (currentSeat(state) !== playerId) return ['NOT_YOUR_TURN', 'Wait for your spin.'];
    state.lastTurn = {turnNumber:0, events:[openPack(state, player, 'player')]};
    afterSelection(state);
    return null;
  }
  case 'attack': {
    if (state.phase !== 'turn') return ['WRONG_PHASE', 'Wait for your turn.'];
    if (state.activeId !== playerId) return ['NOT_YOUR_TURN', 'Wait for your turn.'];
    if (!legalTargets(state, playerId).includes(command.targetId)) return ['INVALID_TARGET', 'Choose a rival who is in the ring.'];
    if (!MOVE_SLOTS.includes(command.moveId)) return ['INVALID_MOVE', 'Choose one of your moves.'];
    const status = moveStatus(state, player, playerById(state, command.targetId), command.moveId);
    if (!status.ok) return ['MOVE_UNAVAILABLE', status.reason];
    startAttack(state, playerId, command.targetId, command.moveId, false);
    return null;
  }
  case 'tag': {
    if (state.mode !== 'tag') return ['INVALID_ACTION', 'Tags are for Tag Team.'];
    if (state.phase !== 'turn' || state.activeId !== playerId) return ['NOT_YOUR_TURN', 'Wait for your turn.'];
    const partner = playerById(state, command.partnerId);
    if (!partner || partner.team !== player.team || partner.status !== 'apron') return ['INVALID_PARTNER', 'Choose a partner on your apron.'];
    doTag(state, player, partner.id);
    return null;
  }
  case 'react': {
    if (state.phase !== 'reaction') return ['WRONG_PHASE', 'There is nothing to react to.'];
    if (state.pending.targetId !== playerId) return ['NOT_TARGETED', 'Only the wrestler under attack can react.'];
    if (command.reaction === 'none') { resolvePending(state, null); return null; }
    if (command.reaction === 'brace') { resolvePending(state, {kind:'brace'}); return null; }
    if (command.reaction === 'counter') {
      if (!Object.hasOwn(CLASSES, command.cls)) return ['INVALID_CLASS', 'Counter a Strike, a Grapple or an Aerial.'];
      resolvePending(state, {kind:'counter', cls:command.cls});
      return null;
    }
    return ['INVALID_ACTION', 'Brace, Counter or do nothing.'];
  }
  default:
    return ['INVALID_ACTION', 'That action is not available.'];
  }
}

function hostAction(state, command) {
  switch (command.type) {
  case 'begin':
    if (state.phase !== 'rolloff') return ['WRONG_PHASE', 'The roll-off is not showing.'];
    beginMatch(state);
    return null;
  case 'open-all': {
    if (state.phase !== 'pack' || !state.openAllTogether) return ['WRONG_PHASE', 'Open all together is not on.'];
    const events = [];
    for (const id of state.seatOrder.slice(state.seatIndex)) events.push(openPack(state, playerById(state, id), 'all'));
    state.seatIndex = state.seatOrder.length;
    state.lastTurn = {turnNumber:0, events};
    startRolloff(state);
    return null;
  }
  case 'withdraw':
    return withdraw(state, command.playerId);
  case 'timeout':
    return timeout(state);
  default:
    return ['INVALID_ACTION', 'That action is not available.'];
  }
}

function timeout(state) {
  if (state.phase === 'pick') {
    const free = state.pool.filter(id => !state.players.some(player => player.wrestlerId === id));
    const player = playerById(state, currentSeat(state));
    const wrestlerId = free[randInt(state, free.length)];
    assignWrestler(state, player, wrestlerId, 'standard');
    state.lastTurn = {turnNumber:0, events:[{type:'picked', playerId:player.id, wrestlerId, by:'timeout'}]};
    afterSelection(state);
  } else if (state.phase === 'pack') {
    state.lastTurn = {turnNumber:0, events:[openPack(state, playerById(state, currentSeat(state)), 'host')]};
    afterSelection(state);
  } else if (state.phase === 'rolloff') beginMatch(state);
  else if (state.phase === 'turn') {
    const player = playerById(state, state.activeId);
    const choice = autopilotChoice(state, player);
    startAttack(state, player.id, choice.targetId, choice.moveId, true);
  } else if (state.phase === 'reaction') resolvePending(state, null);
  else return ['WRONG_PHASE', 'Nothing is waiting.'];
  return null;
}

function withdraw(state, playerId) {
  const player = playerById(state, playerId);
  if (!player || !alive(player)) return ['INVALID_TARGET', 'Choose a player who is still in the match.'];
  if (!['rolloff', 'turn'].includes(state.phase)) return ['WRONG_PHASE', 'Withdraw between turns, after the roll-off.'];
  const wasIn = player.status === 'in';
  player.status = 'withdrawn';
  player.outTurn = state.turnNumber;
  const events = [{type:'withdrawn', playerId}];
  if (state.phase === 'rolloff') {
    state.lastTurn = {turnNumber:0, events};
    if (state.mode === 'tag') {
      const team = state.teams[player.team];
      if (!team.members.some(id => alive(playerById(state, id)))) { team.out = true; team.outTurn = 0; }
    }
    if (endIfDecided(state, events)) return null;
    nextStep(state);
    return null;
  }
  if (state.mode === 'tag' && wasIn) events.push(...climbIn(state, player.team));
  else if (state.mode === 'tag') {
    const team = state.teams[player.team];
    if (!team.members.some(id => alive(playerById(state, id)))) { team.out = true; team.outTurn = state.turnNumber; }
  }
  if (state.activeId === playerId) { completeTurn(state, events); return null; }
  if (endIfDecided(state, events)) { record(state, events); return null; }
  // Someone else's turn carries on; the roster change is the latest news.
  state.lastTurn = {turnNumber:state.turnNumber, events};
  nextStep(state);
  return null;
}

// ---------- Views ----------

function publicPlayer(state, player, revealWrestler) {
  return {id:player.id, name:player.name,
    wrestlerId:revealWrestler ? player.wrestlerId : null, rarity:revealWrestler ? player.rarity : null,
    hp:player.hp, maxHp:player.maxHp, momentum:player.momentum, team:player.team === null ? null : state.teams[player.team].id,
    status:player.status, roll:player.roll, damageDealt:player.damageDealt, knockouts:player.knockouts};
}

/** Which step the room's timer is running, and for how long. */
export function stepTimer(state) {
  const seconds = TIMING[state.pace];
  const kind = {pick:'pick', pack:'spin', rolloff:'rolloff', turn:'turn', reaction:'reaction'}[state.phase];
  return kind ? {kind, seconds:seconds[kind]} : null;
}

/**
 * A detached whitelist projection for the TV and every phone. viewerId is a public roster id, never a session
 * key. Unopened packs never show their wrestler or rarity (not even to the player they are for), and the move in
 * a pending attack is shown only to its attacker until it resolves.
 */
export function publicView(state, viewerId = null) {
  const viewer = playerById(state, viewerId);
  const view = {
    schemaVersion:state.schemaVersion, rulesVersion:state.rulesVersion, gameId:state.gameId, turnId:state.turnId,
    revision:state.revision, phase:state.phase, mode:state.mode, selection:state.selection, reaction:state.reaction,
    pace:state.pace, openAllTogether:state.openAllTogether, teamFormat:state.teamFormat,
    timer:stepTimer(state), lap:state.lap, finalBellLaps:RULES.finalBellLaps, turnNumber:state.turnNumber,
    opening:Boolean(state.opening), openingLap:Boolean(state.opening) && state.lap === 1 && ['turn', 'reaction'].includes(state.phase),
    players:state.players.map(player => publicPlayer(state, player, Boolean(player.wrestlerId))),
    seatOrder:[...state.seatOrder], currentSeatId:['pick', 'pack'].includes(state.phase) ? currentSeat(state) : null,
    pool:state.selection === 'pick' ? state.pool.map(id => ({id, takenBy:state.players.find(player => player.wrestlerId === id)?.id ?? null})) : null,
    packs:state.packs.map(pack => pack.opened
      ? {slot:pack.slot, wrapper:pack.wrapper, opened:true, openedBy:pack.forId, wrestlerId:pack.wrestlerId, rarity:pack.rarity}
      : {slot:pack.slot, wrapper:pack.wrapper, opened:false}),
    rolloff:state.rolloff ? copy(state.rolloff) : null,
    order:[...state.order],
    teams:state.teams.map(team => ({id:team.id, corner:team.corner, members:[...team.members], out:team.out,
      legalId:team.members.find(id => playerById(state, id).status === 'in') ?? null})),
    teamOrder:state.teamOrder.map(index => state.teams[index].id),
    activeId:state.activeId,
    incoming:state.phase === 'reaction' ? {attackerId:state.pending.attackerId, targetId:state.pending.targetId} : null,
    lastTurn:state.lastTurn ? copy(state.lastTurn) : null,
    log:copy(state.log),
    winnerIds:[...state.winnerIds], winningTeam:state.winningTeam, draw:state.draw, endReason:state.endReason,
    results:state.results ? copy(state.results) : null,
    unlocks:state.phase === 'finished' && state.unlocks ? copy(state.unlocks) : null,
  };
  if (viewer) {
    const me = {id:viewer.id, status:viewer.status, hp:viewer.hp, maxHp:viewer.maxHp, momentum:viewer.momentum,
      wrestlerId:viewer.wrestlerId, rarity:viewer.rarity,
      canPick:state.phase === 'pick' && currentSeat(state) === viewer.id,
      canSpin:state.phase === 'pack' && currentSeat(state) === viewer.id,
      canAct:state.phase === 'turn' && state.activeId === viewer.id,
      canReact:state.phase === 'reaction' && state.pending.targetId === viewer.id,
      targets:[], moves:{}, tagPartners:[]};
    if (me.canAct) {
      me.targets = legalTargets(state, viewer.id);
      for (const targetId of me.targets) me.moves[targetId] = moveOptions(state, viewer.id, targetId);
      if (state.mode === 'tag') me.tagPartners = state.teams[viewer.team].members.filter(id => playerById(state, id).status === 'apron');
    }
    if (state.phase === 'reaction' && state.pending.attackerId === viewer.id) me.pendingMoveId = state.pending.moveId;
    view.me = me;
  }
  return view;
}

/** Wrestler ids any viewer has been shown (for privacy tests). */
export const revealedWrestlers = state => state.players.filter(player => player.wrestlerId).map(player => player.wrestlerId);

export {legalOf};
