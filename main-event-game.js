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
import {MOVE_MATCH, HIT_CHARGE, MATCH_MOVES, comparisonMove, potentialDamage, dealPrivateRatings} from './move-match.js';

export const RULES_VERSION = 'main-event-2026-12-19';
export const MODES = Object.freeze(['free-for-all', 'tag']);
/**
 * Match types (17 December 2026, docs/MAIN_EVENT_MATCH_TYPES_2026-12-17.md). Standard is the turn-based match (Free-for-all
 * or Tag Team) and stays the default. Battle Royal and Gauntlet are played in rounds: everyone in the ring locks in a
 * target and a move on their phone, then the server plays every move in a fresh D100 order. Tournament is a bracket of
 * short Standard bouts. Battle Royal, Gauntlet and Tournament are Free-for-all only.
 */
export const MATCH_TYPES = Object.freeze(['standard', 'battle-royal', 'gauntlet', 'tournament']);
/** Players each match type takes: [fewest, most]. */
export const MATCH_TYPE_PLAYERS = Object.freeze({standard:Object.freeze([2, 8]), 'battle-royal':Object.freeze([3, 8]),
  gauntlet:Object.freeze([3, 8]), tournament:Object.freeze([4, 8])});
const BRAWLS = new Set(['battle-royal', 'gauntlet']);
export const isBrawl = state => BRAWLS.has(state?.matchType);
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
  /** Battle Royal: starting hit points by player count, and the round the Final Bell rings after. */
  brawlHp:Object.freeze({3:100, 4:110, 5:110, 6:110, 7:110, 8:110}),
  brawlRounds:16,
  /** Gauntlet: two start in the ring; another enters after every `gauntletEvery` rounds, in the drawn order. */
  gauntletStart:2,
  gauntletEvery:2,
  /**
   * Gauntlet hit points: the last entrant starts with gauntletHp, and each earlier entry number adds gauntletEarly
   * (the first two in fight the longest). Tuned with the simulation so no entry number decides the match.
   */
  gauntletHp:100,
  gauntletEarly:10,
  /**
   * Gauntlet: hit points everyone already in the ring recovers when a new entrant comes down the ramp (never above
   * their start). HP alone could not make the first two in fair; this breather is what does it (simulation, 17 Dec).
   */
  gauntletRecover:45,
  /** Tournament: extra hit points in the next bout for a wrestler who has just won a triple threat. */
  survivorBonus:10,
  /** Rounds after the last entrant arrives before the Final Bell. */
  gauntletExtraRounds:14,
  /** Tournament: hit points in a singles bout and in a triple threat, and the lap limit for each bout. */
  tournamentHp:Object.freeze({2:70, 3:110}),
  tournamentLaps:12,
  /**
   * Tournament singles: the second wrestler's head start. Standard's [0, 4] is tuned for 100 hit points; at 70 it
   * handed the second wrestler 78% of bouts, and no head start gives 47/53 (simulation, 17 Dec).
   */
  tournamentStartMomentum:Object.freeze([0, 0]),
  /**
   * Battle Royal and Gauntlet crowd (19 December 2026, docs/BIG_GROUPS_TURNBUCKLE_2026-12-19.md): players whose
   * wrestler has gone over the top rope cheer for a wrestler still in the ring. When a round plays, the crowd's clear
   * favourite (the room tallies the cheers; a tie means no favourite) gets this much momentum before the moves.
   */
  crowdMomentum:1,
});
/**
 * Tournament first rounds by player count. Odd fields have a triple threat in place of a bye, so everyone fights in
 * the first round; winners then meet in fixed order (bout 1's winner with bout 2's, and so on).
 */
export const BRACKET_SIZES = Object.freeze({2:Object.freeze([2]), 3:Object.freeze([3]), 4:Object.freeze([2, 2]),
  5:Object.freeze([3, 2]), 6:Object.freeze([3, 3]), 7:Object.freeze([3, 2, 2]), 8:Object.freeze([2, 2, 2, 2])});
export const LAP_ORDERS = Object.freeze(['fixed', 'snake', 'rotate', 'reverse-second']);

/** Seconds for each step; the room adapter owns the clock. Relaxed is the existing slower setting. */
export const TIMING = Object.freeze({
  standard:Object.freeze({pick:20, spin:15, rolloff:6, turn:15, reaction:4, round:20, boutEnd:6}),
  relaxed:Object.freeze({pick:30, spin:20, rolloff:6, turn:25, reaction:6, round:30, boutEnd:8}),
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
/** Still in the match: in the ring, on a tag apron, or (Gauntlet and Tournament) waiting for an entrance or a bout. */
const alive = player => player.status === 'in' || player.status === 'apron' || player.status === 'waiting';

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
    teamFormat = 'two-teams', pace = 'standard', house = null, seed, teams = null, matchType = 'standard', ruleset = 'legacy'} = options;
  const compare = ruleset === MOVE_MATCH;
  const lapOrder = testing.lapOrder ?? (mode === 'tag' ? 'fixed' : RULES.lapOrder[players?.length] ?? 'fixed');
  const openingRule = testing.opening ?? RULES.opening[players?.length] ?? false;
  // The opening exchange is a Standard Free-for-all rule; Tournament sets it bout by bout.
  const opening = !compare && mode !== 'tag' && matchType === 'standard' && Boolean(openingRule);
  const openingBasics = opening && openingRule === 'basics';
  if (!LAP_ORDERS.includes(lapOrder)) throw new TypeError('Unknown lap order.');
  if (typeof gameId !== 'string' || !TOKEN.test(gameId)) throw new TypeError('Supply a fresh non-secret gameId for each match.');
  if (!Number.isInteger(seed)) throw new TypeError('Supply a secret integer seed from the server.');
  if (!MODES.includes(mode)) throw new TypeError('Choose Free-for-all or Tag Team.');
  if (!SELECTIONS.includes(selection)) throw new TypeError('Choose Pick or Pack wheel.');
  if (!PACES.includes(pace)) throw new TypeError('Choose the standard or relaxed pace.');
  if (!Array.isArray(players) || players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) throw new TypeError('Main Event takes 2 to 8 players.');
  if (!MATCH_TYPES.includes(matchType)) throw new TypeError('Choose Standard, Battle Royal, Gauntlet or Tournament.');
  if (matchType !== 'standard' && mode !== 'free-for-all') throw new TypeError('Battle Royal, Gauntlet and Tournament are Free-for-all matches.');
  const [fewest, most] = MATCH_TYPE_PLAYERS[matchType];
  if (players.length < fewest || players.length > most) throw new TypeError(`This match type takes ${fewest} to ${most} players.`);
  const ids = new Set();
  const roster = players.map(player => {
    if (!player || typeof player.id !== 'string' || !TOKEN.test(player.id) || ids.has(player.id)
      || typeof player.name !== 'string' || !player.name.trim() || player.name.length > 60) {
      throw new TypeError('Players need unique public ids and names of 1 to 60 characters.');
    }
    ids.add(player.id);
    return {id:player.id, name:player.name.trim(), wrestlerId:null, rarity:null, baseHp:0, hp:0, maxHp:0, momentum:0,
      team:null, status:'in', roll:null, lastHitBy:null, lastAerialSpecial:false, damageDealt:0, knockouts:0, outTurn:null,
      outSeq:null, autopilotTurns:0, entry:null, exitRound:null, boutRank:null, calls:0, survivor:false};
  });
  const count = roster.length;
  const checkedHouse = sanitiseHouse(house);
  const pool = offeredWrestlers(checkedHouse, {includePending:Boolean(testing.includePending)});
  if (pool.length < count) throw new RangeError('This house does not have enough wrestlers for every player.');

  const state = {
    schemaVersion:1, rulesVersion:RULES_VERSION, gameId, mode, matchType, selection, ...(compare && {ruleset:MOVE_MATCH}),
    // Defender reaction is for turn-based bouts; a round of locked-in moves has no single attacker to react to.
    reaction:!compare && Boolean(reaction) && !BRAWLS.has(matchType), pace,
    openAllTogether:Boolean(openAllTogether) && selection === 'pack' && count >= 6,
    teamFormat:mode === 'tag' ? teamFormat : null,
    rng:seed >>> 0, seq:0, turnId:'', revision:0, phase:selection,
    players:roster, pool:[...pool], seatOrder:[], seatIndex:0, packs:[],
    rolloff:null, order:[], lapOrder, opening, openingBasics, ring:[], teams:[], teamOrder:[], cursor:0, lap:0, turnNumber:0, activeId:null,
    pending:null, lastTurn:null, log:[], winnerIds:[], winningTeam:null, draw:false, endReason:null, results:null,
    house:checkedHouse, unlocks:null, receipts:[],
    // Battle Royal and Gauntlet: the round, every locked-in choice (private until the round plays) and the entrances.
    round:0, choices:{}, outCount:0, entryOrder:[], entered:0, nextEntryRound:null, roundLimit:null,
    // The crowd's favourite for the round being locked in ({playerId, cheers}), set by the room; private until it plays.
    crowd:null,
    // Tournament: the bracket (rounds of bouts) and the bout being fought.
    bracket:null, boutIndex:null,
  };
  // Tuning slots for the simulation only (tests and scripts/main-event-sim.mjs); the room never sets them.
  if (matchType === 'gauntlet') state.gauntletRules = {hp:testing.gauntletHp ?? RULES.gauntletHp, early:testing.gauntletEarly ?? RULES.gauntletEarly,
    every:testing.gauntletEvery ?? RULES.gauntletEvery, recover:testing.gauntletRecover ?? RULES.gauntletRecover,
    extra:testing.gauntletExtra ?? RULES.gauntletExtraRounds};
  if (matchType === 'tournament') {
    state.survivorBonus = testing.survivorBonus ?? RULES.survivorBonus;
    state.boutRules = {hp2:testing.tournamentHp2 ?? RULES.tournamentHp[2], hp3:testing.tournamentHp3 ?? RULES.tournamentHp[3],
      momentum2:testing.tournamentMomentum2 ?? RULES.tournamentStartMomentum};
  }

  if (mode === 'tag') setUpTeams(state, teamFormat, teams);
  else for (const player of state.players) player.baseHp = baseHpFor(state, count);

  state.seatOrder = shuffleIn(state, state.players.map(player => player.id));
  if (selection === 'pack') dealPacks(state);
  nextStep(state);
  return state;
}

/** A Free-for-all wrestler's starting hit points before a rare card's bonus, by match type. */
function baseHpFor(state, count, entry = null) {
  if (state.ruleset === MOVE_MATCH) return count <= 3 ? 5 : 4;
  if (state.matchType === 'battle-royal') return RULES.brawlHp[count];
  if (state.matchType === 'gauntlet') {
    const {hp, early} = state.gauntletRules ?? {hp:RULES.gauntletHp, early:RULES.gauntletEarly};
    // The first two enter together, so they share the top number.
    return hp + early * (count - 1 - Math.max(1, entry ?? 0));
  }
  if (state.matchType === 'tournament') return RULES.tournamentHp[2];
  return startingHp(count);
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
    for (const [place, id] of team.members.entries()) {
      const player = playerById(state, id);
      player.team = index;
      const teamLives = 3 * largest;
      player.baseHp = state.ruleset === MOVE_MATCH
        ? Math.floor(teamLives / team.members.length) + Number(place < teamLives % team.members.length)
        : startingHp(count, 'tag', team.members.length, largest, groups.length);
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
  player.maxHp = player.baseHp + (state.ruleset === MOVE_MATCH ? 0 : RULES.rarityBonus[rarity]);
  player.hp = player.maxHp;
}

function afterSelection(state) {
  state.seatIndex++;
  if (state.players.every(player => player.wrestlerId)) selectionDone(state);
  else nextStep(state);
}

/** Every wrestler is chosen: Battle Royal rings the bell, a Tournament draws its bracket, the rest roll the D100. */
function selectionDone(state) {
  if (state.ruleset === MOVE_MATCH) state.privateRatings = dealPrivateRatings(state.players.filter(p => p.wrestlerId),
    id => wrestlerById.get(id), (min, max) => min + randInt(state, max - min + 1));
  if (state.matchType === 'battle-royal') beginBrawl(state, [...(state.lastTurn?.events ?? [])]);
  else if (state.matchType === 'tournament') {
    drawBracket(state);
    startBout(state, [...(state.lastTurn?.events ?? []), bracketEvent(state)]);
  } else startRolloff(state);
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

/**
 * The D100 roll-off. Standard: turn order. Gauntlet: the entry order (highest roll enters first). Tournament: the
 * turn order for the next bout, among its wrestlers only. `events` are what this update showed before the roll.
 */
function startRolloff(state, ids = state.players.filter(alive).map(player => player.id), events = state.lastTurn?.events ?? []) {
  const rounds = [];
  const order = rankByRolls(state, ids, rounds);
  for (const player of state.players) player.roll = rounds[0].rolls[player.id] ?? null;
  state.rolloff = {rounds, order};
  state.phase = 'rolloff';
  const purpose = state.matchType === 'gauntlet' ? 'entry' : 'order';
  state.lastTurn = {turnNumber:state.turnNumber, events:[...events, {type:'rolloff', order:[...order], rolls:{...rounds[0].rolls},
    rerolls:rounds.length - 1, purpose, ...(state.boutIndex !== null && {boutId:currentBout(state).id})}]};
  nextStep(state);
}

function beginMatch(state) {
  if (state.matchType === 'gauntlet') { beginBrawl(state, []); return; }
  const order = state.rolloff.order.filter(id => alive(playerById(state, id)));
  if (state.matchType === 'tournament') {
    // A bout is a Standard match between its own wrestlers: the opening exchange only for a triple threat.
    state.opening = state.ruleset !== MOVE_MATCH && Boolean(RULES.opening[order.length]);
  }
  order.forEach((id, index) => {
    const player = playerById(state, id);
    player.momentum = state.ruleset === MOVE_MATCH ? 0 : (state.matchType === 'tournament' && order.length === 2 ? state.boutRules.momentum2 : RULES.startMomentum[order.length])?.[index] ?? 0;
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
      if (legal && state.ruleset !== MOVE_MATCH) playerById(state, legal).momentum = RULES.tagStartMomentum[state.teamOrder.length]?.[index] ?? 0;
    });
  }
  state.order = order;
  state.ring = lapRing(state, 1);
  state.cursor = 0;
  state.lap = 1;
  // A Tournament counts turns across its bouts, so every turn of the night has its own number.
  state.turnNumber = state.matchType === 'tournament' ? state.turnNumber + 1 : 1;
  state.phase = 'turn';
  const events = [{type:'opening-bell', order:[...order], ...(state.boutIndex !== null && {boutId:currentBout(state).id})}];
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
  if (state.ruleset === MOVE_MATCH) return [];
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
  if (state.ruleset === MOVE_MATCH) {
    if (!MATCH_MOVES.includes(moveId)) return {ok:false, reason:'Unknown move'};
    const locked = (moveId === 'signature' || moveId === 'finisher') && attacker.momentum < HIT_CHARGE;
    return locked ? {ok:false, reason:`Land ${HIT_CHARGE} basic hits (${attacker.momentum}/${HIT_CHARGE})`} : {ok:true, reason:null};
  }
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
  const compare = state.ruleset === MOVE_MATCH;
  return (compare ? MATCH_MOVES : MOVE_SLOTS).map(id => {
    const original = moveOf(attacker.wrestlerId, id);
    const move = compare ? comparisonMove(original) : original;
    const status = moveStatus(state, attacker, target, id);
    return {id, name:move.name, tier:move.tier, cls:move.cls, anim:move.anim,
      damage:compare ? potentialDamage(id) : moveDamage(attacker.wrestlerId, id), ok:status.ok, reason:status.reason};
  });
}

function strongestBasic(wrestlerId) {
  return ['basic-1', 'basic-2'].reduce((best, id) => moveDamage(wrestlerId, id) > moveDamage(wrestlerId, best) ? id : best, 'basic-1');
}

/** Autopilot: the strongest basic on the rival who last hit them, or a seeded rival. Draws from the match's rng. */
function autopilotChoice(state, player) {
  const targets = legalTargets(state, player.id);
  const targetId = targets.includes(player.lastHitBy) ? player.lastHitBy : targets[randInt(state, targets.length)];
  const basics = MATCH_MOVES.slice(0, 3);
  const moves = player.momentum >= HIT_CHARGE ? MATCH_MOVES : basics;
  return {targetId, moveId:state.ruleset === MOVE_MATCH ? moves[randInt(state, moves.length)] : strongestBasic(player.wrestlerId)};
}

function resolveAttack(state, attackerId, targetId, moveId, reaction, autopilot) {
  const attacker = playerById(state, attackerId);
  const target = playerById(state, targetId);
  const move = moveOf(attacker.wrestlerId, moveId);
  if (state.ruleset === MOVE_MATCH) {
    const card = comparisonMove(move);
    const potential = potentialDamage(moveId);
    const connected = state.privateRatings[attackerId][moveId].attack > state.privateRatings[targetId][moveId].defence;
    const damage = connected ? Math.min(target.hp, potential) : 0;
    if (potential > 1) attacker.momentum = 0;
    else if (connected) attacker.momentum = Math.min(HIT_CHARGE, attacker.momentum + 1);
    target.hp -= damage;
    if (damage) target.lastHitBy = attackerId;
    attacker.damageDealt += damage;
    const events = [{type:'attack', attackerId, targetId, moveId, moveName:card.name, tier:card.tier, cls:card.cls, anim:card.anim,
      damage, result:connected ? 'hit' : 'blocked', reaction:null, autopilot:Boolean(autopilot),
      attackerHp:attacker.hp, targetHp:target.hp, momentum:{[attackerId]:attacker.momentum, [targetId]:target.momentum}}];
    if (target.hp <= 0) events.push(...knockOut(state, target, attacker, card.tier === 'finisher', card.name));
    return events;
  }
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
  player.outSeq = ++state.outCount;
  by.knockouts++;
  // In a Battle Royal or Gauntlet a knocked-out wrestler goes over the top rope; the TV and announcer say so.
  const events = [{type:'knockout', playerId:player.id, byId:by.id, finisher, ...(moveName && {moveName}),
    ...(state.ruleset === MOVE_MATCH ? {how:'pin'} : BRAWLS.has(state.matchType) ? {how:'over-the-top'} : {})}];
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
  } else if (state.matchType === 'tournament') {
    if (state.players.filter(standing).length <= 1) { finishBout(state, 'knockout', events); return true; }
  } else if (state.players.filter(alive).length <= 1 || state.players.filter(standing).length <= 1 && !waitingIds(state).length) {
    finish(state, 'knockout', events);
    return true;
  }
  return false;
}

/** The lap limit: the Final Bell for a Standard match, the end of a Tournament bout. */
const lapLimit = state => state.matchType === 'tournament' ? RULES.tournamentLaps : RULES.finalBellLaps;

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
  if (state.lap > lapLimit(state)) {
    state.lap = lapLimit(state);
    events.push({type:'final-bell', laps:lapLimit(state), ...(state.boutIndex !== null && {boutId:currentBout(state).id})});
    if (state.matchType === 'tournament') finishBout(state, 'final-bell', events);
    else finish(state, 'final-bell', events);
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
  if (state.ruleset !== MOVE_MATCH) partner.momentum = Math.min(RULES.momentumMax, partner.momentum + RULES.tagMomentum);
  completeTurn(state, [{type:'tag', fromId:player.id, toId:partner.id, teamId:state.teams[player.team].id, momentum:partner.momentum}]);
}


// ---------- Battle Royal and Gauntlet: rounds of locked-in moves ----------

const waitingIds = state => state.entryOrder.filter(id => playerById(state, id)?.status === 'waiting');
const inRing = state => state.players.filter(standing).map(player => player.id);

/** Who still has to lock in a move this round (the room's away check and the computer players read this). */
export function roundPending(state) {
  return state.phase === 'round' ? inRing(state).filter(id => !state.choices[id]) : [];
}

/**
 * The opening bell of a round-based match. Battle Royal: everyone is in the ring. Gauntlet: the roll-off order is the
 * entry order; the first two start, everyone else waits and enters one at a time after every RULES.gauntletEvery rounds.
 */
function beginBrawl(state, events) {
  const count = state.players.length;
  if (state.matchType === 'gauntlet') {
    state.entryOrder = state.rolloff.order.filter(id => alive(playerById(state, id)));
    state.entryOrder.forEach((id, index) => {
      const player = playerById(state, id);
      player.entry = index + 1;
      player.baseHp = baseHpFor(state, count, index);
      player.maxHp = player.baseHp + (state.ruleset === MOVE_MATCH ? 0 : RULES.rarityBonus[player.rarity ?? 'standard']);
      player.hp = player.maxHp;
      player.status = 'waiting';
    });
    state.order = [...state.entryOrder];
    state.entered = 0;
  } else {
    state.order = state.players.filter(alive).map(player => player.id);
  }
  for (const player of state.players) player.momentum = 0;
  state.round = 1;
  state.lap = 1;
  state.turnNumber = 1;
  state.phase = 'round';
  state.choices = {};
  events.push({type:'opening-bell', order:[...state.order], matchType:state.matchType});
  if (state.matchType === 'gauntlet') {
    for (let index = 0; index < RULES.gauntletStart; index++) events.push(...enterNext(state));
    state.nextEntryRound = 1 + state.gauntletRules.every;
    state.roundLimit = state.gauntletRules.every * Math.max(0, state.entryOrder.length - RULES.gauntletStart) + state.gauntletRules.extra;
  } else state.roundLimit = RULES.brawlRounds;
  state.lastTurn = {turnNumber:0, events};
  nextStep(state);
}

/**
 * The next wrestler in the Gauntlet's entry order climbs in. Everyone already in the ring catches their breath while
 * the entrant comes down the ramp (gauntletRecover hit points, never above their start), so the early entrants are
 * not simply worn down for the late ones. Returns the events.
 */
function enterNext(state) {
  const events = [];
  const recover = state.ruleset === MOVE_MATCH ? 0 : state.gauntletRules.recover;
  if (recover) for (const player of state.players.filter(standing)) {
    const gained = Math.min(recover, player.maxHp - player.hp);
    if (gained <= 0) continue;
    player.hp += gained;
    events.push({type:'recover', playerId:player.id, gained, hp:player.hp});
  }
  const id = waitingIds(state)[0];
  const player = playerById(state, id);
  player.status = 'in';
  state.entered++;
  events.push({type:'entrance', playerId:id, number:player.entry, of:state.entryOrder.length, round:state.round});
  return events;
}

/** A locked-in move for this round. The choice stays private (only its owner sees it) until the round is played. */
function lockIn(state, player, targetId, moveId, autopilot) {
  state.choices[player.id] = {targetId, moveId, autopilot:Boolean(autopilot)};
  if (autopilot) player.autopilotTurns++;
}

/**
 * Play every locked-in move of the round. A fresh D100 roll sets the order; a wrestler knocked over the top rope
 * before their move comes up loses it. A move whose target has already gone goes to the rival who last hit them (or
 * a seeded rival), with the strongest basic if the chosen move is not allowed on the new target.
 */
function resolveRound(state) {
  const fighters = inRing(state);
  const events = [];
  // The crowd's favourite gets its pop before the order is rolled (only a wrestler still in the ring).
  const favourite = state.crowd && playerById(state, state.crowd.playerId);
  if (state.ruleset !== MOVE_MATCH && favourite && standing(favourite)) {
    favourite.momentum = Math.min(RULES.momentumMax, favourite.momentum + RULES.crowdMomentum);
    events.push({type:'crowd', playerId:favourite.id, cheers:state.crowd.cheers, momentum:favourite.momentum, round:state.round});
  }
  state.crowd = null;
  const rolls = [];
  const order = rankByRolls(state, fighters, rolls);
  events.push({type:'round-order', round:state.round, order:[...order], rolls:{...rolls[0].rolls}, rerolls:rolls.length - 1});
  const decided = () => state.players.filter(standing).length <= 1 && !waitingIds(state).length;
  for (const id of order) {
    if (decided()) break;
    const player = playerById(state, id);
    const choice = state.choices[id];
    if (!standing(player)) { events.push({type:'missed', playerId:id, round:state.round}); continue; }
    const targets = legalTargets(state, id);
    if (!targets.length || !choice) continue;
    let {targetId, moveId} = choice;
    let redirected = false;
    if (!targets.includes(targetId)) {
      targetId = targets.includes(player.lastHitBy) ? player.lastHitBy : targets[randInt(state, targets.length)];
      redirected = true;
    }
    if (!moveStatus(state, player, playerById(state, targetId), moveId).ok) moveId = strongestBasic(player.wrestlerId);
    const result = resolveAttack(state, id, targetId, moveId, null, choice.autopilot);
    result[0].brawl = true;
    result[0].round = state.round;
    if (redirected) result[0].redirected = true;
    events.push(...result);
  }
  state.choices = {};
  if (endIfDecided(state, events)) { record(state, events); return; }
  if (state.round >= state.roundLimit) {
    events.push({type:'final-bell', rounds:state.roundLimit});
    finish(state, 'final-bell', events);
    record(state, events);
    return;
  }
  state.round++;
  state.lap = state.round;
  state.turnNumber = state.round;
  if (state.matchType === 'gauntlet') {
    // On the round, the next entrant; and never fewer than two in the ring while anyone is still to come.
    if (waitingIds(state).length && state.round >= state.nextEntryRound) {
      events.push(...enterNext(state));
      state.nextEntryRound = state.round + state.gauntletRules.every;
    }
    while (inRing(state).length < 2 && waitingIds(state).length) {
      events.push(...enterNext(state));
      state.nextEntryRound = state.round + state.gauntletRules.every;
    }
  }
  events.push({type:'next-round', round:state.round});
  state.phase = 'round';
  record(state, events);
  nextStep(state);
}

// ---------- Tournament: a bracket of short Standard bouts ----------

/** Round names by the number of bouts in the round (the last round is always the Final). */
function roundName(bouts, isLast) {
  if (isLast) return 'Final';
  return bouts === 2 ? 'Semi-finals' : bouts === 4 ? 'Quarter-finals' : 'First round';
}

/**
 * Draw the bracket from the match's seed: a random seating into the first-round bouts (BRACKET_SIZES), then each later
 * round's bouts fed by the earlier bouts' winners in order. Plain data: rounds of {id, players, from, winnerId, ...}.
 */
function drawBracket(state) {
  const ids = shuffleIn(state, state.players.filter(alive).map(player => player.id));
  const rounds = [];
  let at = 0;
  rounds.push(BRACKET_SIZES[ids.length].map(size => ids.slice(at, at += size)));
  let feeders = rounds[0].length;
  while (feeders > 1) {
    const sizes = BRACKET_SIZES[feeders];
    rounds.push(sizes.map(size => Array.from({length:size}, () => null)));
    feeders = sizes.length;
  }
  let number = 0;
  let fedFrom = 0;
  state.bracket = {rounds:rounds.map((bouts, roundIndex) => {
    const out = bouts.map(players => {
      number++;
      const from = roundIndex === 0 ? [] : players.map(() => 'b' + (fedFrom++ + 1));
      return {id:'b' + number, round:roundIndex, players:roundIndex === 0 ? players : players.map(() => null), from,
        winnerId:null, endReason:null, status:'waiting', calls:{}, calledRight:null, ranks:null};
    });
    return {name:roundName(bouts.length, roundIndex === rounds.length - 1), bouts:out};
  })};
  for (const player of state.players) if (alive(player)) player.status = 'waiting';
  state.boutIndex = null;
}

const allBouts = state => state.bracket?.rounds.flatMap(round => round.bouts) ?? [];
function currentBout(state) { return state.boutIndex === null ? null : allBouts(state)[state.boutIndex] ?? null; }
const bracketEvent = state => ({type:'bracket', rounds:state.bracket.rounds.map(round => ({name:round.name,
  bouts:round.bouts.map(bout => ({id:bout.id, players:[...bout.players], from:[...bout.from]}))}))});

/**
 * Set up the next bout that still has wrestlers: reset their hit points and momentum to the bout's numbers and roll
 * for its turn order. A bout left with one wrestler (only after withdrawals) is a walkover.
 */
function startBout(state, events) {
  const bouts = allBouts(state);
  for (let index = state.boutIndex === null ? 0 : state.boutIndex + 1; index < bouts.length; index++) {
    const bout = bouts[index];
    state.boutIndex = index;
    const players = bout.players.filter(id => id && alive(playerById(state, id)));
    if (players.length === 0) { bout.status = 'done'; advanceWinner(state, bout, null); continue; }
    if (players.length === 1) {
      bout.status = 'done';
      bout.endReason = 'walkover';
      advanceWinner(state, bout, players[0]);
      events.push({type:'bout-winner', boutId:bout.id, winnerId:players[0], reason:'walkover'});
      continue;
    }
    bout.status = 'live';
    const size = players.length;
    for (const id of players) {
      const player = playerById(state, id);
      player.baseHp = state.ruleset === MOVE_MATCH ? 5 : size >= 3 ? state.boutRules.hp3 : state.boutRules.hp2;
      // Winning a triple threat is harder than winning a singles bout, so it carries a small edge into the next bout.
      player.survivor = Boolean(state.survivorBonus) && allBouts(state).some(done => done.winnerId === id && done.players.filter(Boolean).length === 3);
      if (player.survivor && state.ruleset !== MOVE_MATCH) player.baseHp += state.survivorBonus;
      player.maxHp = player.baseHp + (state.ruleset === MOVE_MATCH ? 0 : RULES.rarityBonus[player.rarity ?? 'standard']);
      Object.assign(player, {hp:player.maxHp, momentum:0, lastHitBy:null, lastAerialSpecial:false, status:'in'});
    }
    state.order = [];
    state.ring = [];
    state.lap = 0;
    state.activeId = null;
    startRolloff(state, players, events);
    return;
  }
  // No bout left to fight: the last bout's winner is the champion.
  finish(state, 'knockout', events);
  state.lastTurn = {turnNumber:state.turnNumber, events};
}

function advanceWinner(state, bout, winnerId) {
  bout.winnerId = winnerId;
  for (const next of allBouts(state)) {
    const slot = next.from.indexOf(bout.id);
    if (slot >= 0) next.players[slot] = winnerId;
  }
}

/**
 * A bout is over (knock-out, or its lap limit by hit points): the winner waits for the next round, the others leave
 * the tournament. Losers are ranked inside the bout (still standing above knocked out, later knock-outs higher), which
 * the final placings use. Ringside calls are revealed now. The bout's result shows for a short step (bout-end).
 */
function finishBout(state, reason, events) {
  const bout = currentBout(state);
  const fighters = bout.players.filter(Boolean).map(id => playerById(state, id)).filter(player => player.status !== 'withdrawn');
  const up = fighters.filter(standing).sort((a, b) => b.hp / b.maxHp - a.hp / a.maxHp || b.damageDealt - a.damageDealt);
  const down = fighters.filter(player => player.status === 'out').sort((a, b) => b.outSeq - a.outSeq);
  const ranked = [...up, ...down];
  const winner = ranked[0] ?? null;
  bout.status = 'done';
  bout.endReason = reason;
  bout.ranks = ranked.map(player => player.id);
  ranked.forEach((player, index) => {
    if (index === 0) { player.status = 'waiting'; return; }
    if (player.status === 'in') { player.status = 'out'; player.outTurn = state.turnNumber; player.outSeq = ++state.outCount; }
    player.exitRound = bout.round;
    player.boutRank = index + 1;
  });
  advanceWinner(state, bout, winner?.id ?? null);
  bout.calledRight = Object.entries(bout.calls).filter(([, pick]) => pick === winner?.id).map(([id]) => id);
  for (const id of bout.calledRight) playerById(state, id).calls++;
  state.activeId = null;
  state.pending = null;
  events.push({type:'bout-winner', boutId:bout.id, winnerId:winner?.id ?? null, reason, calledRight:[...bout.calledRight],
    calls:Object.keys(bout.calls).length, final:bout.round === state.bracket.rounds.length - 1});
  if (bout.round === state.bracket.rounds.length - 1 || state.players.filter(alive).length <= 1) {
    finish(state, reason, events);
    return;
  }
  state.phase = 'bout-end';
  nextStep(state);
}

/** Ringside calls are open for a bout from its roll-off to the end of its first lap. */
const callsOpen = state => state.matchType === 'tournament' && currentBout(state)?.status === 'live'
  && (state.phase === 'rolloff' || ['turn', 'reaction'].includes(state.phase) && state.lap === 1);

function finishTournament(state) {
  const champion = [...allBouts(state)].reverse().find(bout => bout.winnerId)?.winnerId ?? null;
  const rounds = state.bracket.rounds.length;
  const placed = state.players.filter(player => player.status !== 'withdrawn');
  const reach = player => player.id === champion ? rounds + 1 : player.exitRound ?? -1;
  const ranked = [...placed].sort((a, b) => reach(b) - reach(a) || (a.boutRank ?? 9) - (b.boutRank ?? 9) || b.calls - a.calls);
  state.winnerIds = champion ? [champion] : [];
  state.draw = false;
  const same = (a, b) => reach(a) === reach(b) && a.boutRank === b.boutRank && a.calls === b.calls;
  const results = [];
  ranked.forEach((player, index) => {
    const previous = results[index - 1];
    const tied = previous && same(ranked[index - 1], player);
    results.push({playerId:player.id, place:tied ? previous.place : index + 1, hp:player.hp, damageDealt:player.damageDealt,
      knockouts:player.knockouts, reached:player.id === champion ? 'Champion' : state.bracket.rounds[player.exitRound]?.name ?? null,
      calls:player.calls});
  });
  state.results = results;
}

// ---------- Ending and results ----------

function finish(state, reason, events) {
  state.phase = 'finished';
  state.endReason = reason;
  state.pending = null;
  state.activeId = null;
  state.choices = {};
  state.crowd = null;
  if (state.mode === 'tag') finishTeams(state);
  else if (state.matchType === 'tournament') finishTournament(state);
  else finishSingles(state);
  const pulled = state.packs.filter(pack => pack.opened && pack.rarity !== 'standard').map(pack => ({id:pack.wrestlerId, rarity:pack.rarity}));
  state.unlocks = matchUnlocks(state.house, pulled);
  events.push({type:'winner', winnerIds:[...state.winnerIds], ...(state.winningTeam && {teamId:state.winningTeam}), draw:state.draw, reason});
  nextStep(state);
}

function finishSingles(state) {
  const placed = state.players.filter(player => player.status !== 'withdrawn');
  // A Gauntlet entrant still waiting when it ends (only after withdrawals) counts as standing with full hit points.
  const up = player => standing(player) || player.status === 'waiting';
  const stand = placed.filter(up).sort((a, b) => b.hp - a.hp || b.damageDealt - a.damageDealt);
  // Later knock-outs place higher: by the order they happened (several can go in one Battle Royal round).
  const out = placed.filter(player => player.status === 'out').sort((a, b) => b.outSeq - a.outSeq || b.damageDealt - a.damageDealt);
  const top = stand[0];
  state.winnerIds = top ? stand.filter(player => player.hp === top.hp && player.damageDealt === top.damageDealt).map(player => player.id) : [];
  state.draw = state.winnerIds.length > 1;
  const ranked = [...stand, ...out];
  const results = [];
  ranked.forEach((player, index) => {
    const previous = results[index - 1];
    const tied = previous && (up(player)
      ? up(ranked[index - 1]) && ranked[index - 1].hp === player.hp && ranked[index - 1].damageDealt === player.damageDealt
      : ranked[index - 1].status === 'out' && ranked[index - 1].outSeq === player.outSeq);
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
  command.playerId ?? null, command.winnerId ?? null, command.cheers ?? null]);

/**
 * trustedActor is server-derived: {role:'player', playerId} or {role:'host'}.
 * Every command carries {gameId, turnId, actionId, type}. turnId is the step it answers; a repeated actionId
 * returns the earlier outcome without changing anything, and a command for an earlier step is refused.
 * Player commands: pick {wrestlerId}, spin, attack {targetId, moveId}, tag {partnerId}, react {reaction:'brace'|
 * 'counter'|'none', cls}. Host commands: begin (after the roll-off), open-all (Pack wheel, 6+), withdraw
 * {playerId}, crowd {playerId|null, cheers} (the room's tally of a round's crowd cheers; the step does not move), and
 * timeout (the room's timer for the current step: random pick, spin for them, begin, autopilot, or no reaction).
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
    if (state.phase === 'round') {
      // Battle Royal and Gauntlet: lock in this round's move. It plays when everyone has locked in or the clock ends.
      if (!standing(player)) return ['NOT_IN_RING', player.status === 'waiting' ? 'Wait for your entrance.' : 'You are out of the ring.'];
      if (state.choices[playerId]) return ['LOCKED_IN', 'Your move is locked in for this round.'];
      if (!legalTargets(state, playerId).includes(command.targetId)) return ['INVALID_TARGET', 'Choose a rival who is in the ring.'];
      if (!MOVE_SLOTS.includes(command.moveId)) return ['INVALID_MOVE', 'Choose one of your moves.'];
      const status = moveStatus(state, player, playerById(state, command.targetId), command.moveId);
      if (!status.ok) return ['MOVE_UNAVAILABLE', status.reason];
      lockIn(state, player, command.targetId, command.moveId, false);
      if (!roundPending(state).length) resolveRound(state);
      return null;
    }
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
  case 'call': {
    // Tournament ringside call: anyone not in the bout names who will win it, once, before the first lap is over.
    if (!callsOpen(state)) return ['WRONG_PHASE', 'Calls are closed for this bout.'];
    const bout = currentBout(state);
    if (bout.players.includes(playerId)) return ['IN_BOUT', 'You are in this bout.'];
    if (Object.hasOwn(bout.calls, playerId)) return ['CALLED', 'Your call is in.'];
    if (!bout.players.includes(command.winnerId) || !standing(playerById(state, command.winnerId))) return ['INVALID_TARGET', 'Call one of the wrestlers in this bout.'];
    bout.calls[playerId] = command.winnerId;
    return null;
  }
  default:
    return ['INVALID_ACTION', 'That action is not available.'];
  }
}

function hostAction(state, command) {
  switch (command.type) {
  case 'begin':
    if (state.phase === 'bout-end') { startBout(state, []); return null; }
    if (state.phase !== 'rolloff') return ['WRONG_PHASE', 'The roll-off is not showing.'];
    beginMatch(state);
    return null;
  case 'open-all': {
    if (state.phase !== 'pack' || !state.openAllTogether) return ['WRONG_PHASE', 'Open all together is not on.'];
    const events = [];
    for (const id of state.seatOrder.slice(state.seatIndex)) events.push(openPack(state, playerById(state, id), 'all'));
    state.seatIndex = state.seatOrder.length;
    state.lastTurn = {turnNumber:0, events};
    selectionDone(state);
    return null;
  }
  case 'withdraw':
    return withdraw(state, command.playerId);
  case 'crowd': {
    // The room's tally of the crowd's cheers for this round: a favourite still in the ring, or null for none. It does
    // not move the step on; resolveRound applies it. Only a Battle Royal or Gauntlet round has a crowd.
    if (state.phase !== 'round') return ['WRONG_PHASE', 'The crowd cheers during a round.'];
    if (command.playerId === null || command.playerId === undefined) { state.crowd = null; return null; }
    const favourite = playerById(state, command.playerId);
    if (!favourite || !standing(favourite)) return ['INVALID_TARGET', 'Cheer for a wrestler who is in the ring.'];
    const cheers = Number.isInteger(command.cheers) && command.cheers > 0 ? Math.min(command.cheers, 99) : 1;
    state.crowd = {playerId:favourite.id, cheers};
    return null;
  }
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
  else if (state.phase === 'bout-end') startBout(state, []);
  else if (state.phase === 'round') {
    // Everyone who has not locked in plays the autopilot move (drawn in ring order, so it is the same on every replay).
    for (const id of roundPending(state)) {
      const player = playerById(state, id);
      const choice = autopilotChoice(state, player);
      lockIn(state, player, choice.targetId, choice.moveId, true);
    }
    resolveRound(state);
  } else if (state.phase === 'turn') {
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
  if (!['rolloff', 'turn', 'round', 'bout-end'].includes(state.phase)) return ['WRONG_PHASE', 'Withdraw between turns, after the roll-off.'];
  const wasIn = player.status === 'in';
  player.status = 'withdrawn';
  player.outTurn = state.turnNumber;
  const events = [{type:'withdrawn', playerId}];
  if (state.phase === 'round') {
    // A round-based match: their locked-in move goes with them; the round plays at once if nobody else is left to lock in.
    delete state.choices[playerId];
    if (endIfDecided(state, events)) { record(state, events); return null; }
    if (state.matchType === 'gauntlet') while (inRing(state).length < 2 && waitingIds(state).length) events.push(...enterNext(state));
    state.lastTurn = {turnNumber:state.turnNumber, events};
    if (!roundPending(state).length) { resolveRound(state); return null; }
    nextStep(state);
    return null;
  }
  if (state.matchType === 'tournament' && (state.phase === 'bout-end' || !currentBout(state)?.players.includes(playerId))) {
    // Not in the bout being fought: they simply leave the bracket (their next bout may become a walkover).
    if (state.players.filter(alive).length <= 1) { finish(state, 'knockout', events); record(state, events); return null; }
    state.lastTurn = {turnNumber:state.turnNumber, events};
    nextStep(state);
    return null;
  }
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
    status:player.status, roll:player.roll, damageDealt:player.damageDealt, knockouts:player.knockouts,
    // Gauntlet entry number (public from the roll-off that draws it).
    ...(player.entry !== null && {entry:player.entry})};
}

/** Which step the room's timer is running, and for how long. */
export function stepTimer(state) {
  const seconds = TIMING[state.pace];
  const kind = {pick:'pick', pack:'spin', rolloff:'rolloff', turn:'turn', reaction:'reaction', round:'round', 'bout-end':'boutEnd'}[state.phase];
  const extra = state.ruleset === MOVE_MATCH && ['turn', 'round'].includes(kind) ? 5 : 0;
  return kind ? {kind, seconds:seconds[kind] + extra} : null;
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
    pace:state.pace, ...(state.ruleset === MOVE_MATCH && {ruleset:MOVE_MATCH}), openAllTogether:state.openAllTogether, teamFormat:state.teamFormat,
    matchType:state.matchType, round:state.round, roundLimit:state.roundLimit,
    timer:stepTimer(state), lap:state.lap, finalBellLaps:lapLimit(state), turnNumber:state.turnNumber,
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
    // Round-based matches: who has locked in (never what they chose) and the Gauntlet's entrances.
    lockedIn:state.phase === 'round' ? Object.keys(state.choices) : [],
    gauntlet:state.matchType === 'gauntlet' && state.entryOrder.length ? {entryOrder:[...state.entryOrder], entered:state.entered,
      every:state.gauntletRules.every, nextId:waitingIds(state)[0] ?? null,
      nextIn:waitingIds(state).length && state.phase !== 'finished' ? Math.max(0, state.nextEntryRound - state.round) : null} : null,
    // Tournament: the bracket (a bout's calls stay hidden until it is over) and the bout on now.
    bracket:state.bracket ? {rounds:state.bracket.rounds.map(round => ({name:round.name, bouts:round.bouts.map(bout => ({
      id:bout.id, players:[...bout.players], from:[...bout.from], winnerId:bout.winnerId, endReason:bout.endReason, status:bout.status,
      ranks:bout.ranks ? [...bout.ranks] : null, calls:Object.keys(bout.calls).length,
      calledRight:bout.status === 'done' && bout.calledRight ? [...bout.calledRight] : null}))}))} : null,
    boutId:currentBout(state)?.id ?? null,
    callsOpen:callsOpen(state),
  };
  if (viewer) {
    const me = {id:viewer.id, status:viewer.status, hp:viewer.hp, maxHp:viewer.maxHp, momentum:viewer.momentum,
      wrestlerId:viewer.wrestlerId, rarity:viewer.rarity,
      canPick:state.phase === 'pick' && currentSeat(state) === viewer.id,
      canSpin:state.phase === 'pack' && currentSeat(state) === viewer.id,
      canAct:state.phase === 'turn' && state.activeId === viewer.id
        || state.phase === 'round' && standing(viewer) && !state.choices[viewer.id],
      canReact:state.phase === 'reaction' && state.pending.targetId === viewer.id,
      targets:[], moves:{}, tagPartners:[], entry:viewer.entry,
      // Only the player's own locked-in move, and only their own ringside call.
      locked:state.phase === 'round' && state.choices[viewer.id] ? {targetId:state.choices[viewer.id].targetId, moveId:state.choices[viewer.id].moveId} : null,
      canCall:callsOpen(state) && !currentBout(state).players.includes(viewer.id) && !Object.hasOwn(currentBout(state).calls, viewer.id),
      call:currentBout(state)?.calls[viewer.id] ?? null};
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

export {legalOf, currentBout};
