// Turnbuckle Tussle · Main Event balance simulation (stage 1, 16 December 2026).
// Plays whole matches through the real engine (main-event-game.js act()), with seeded simple strategies, and reports
// match length, win rates by wrestler, rarity, turn-order position and strategy, Finisher endings and Final Bells.
// Results and the numbers they led to: docs/MAIN_EVENT_BUILD_2026-12-16.md.
//
// Strategies: random (any legal move on any rival), greedy (knock out if possible, else the most damage, at the
// lowest bar), saver (greedy, but a Signature only when it knocks out, so momentum builds to the Finisher) and
// avenger (greedy, but hits back at whoever last hit them).
// Usage: node scripts/main-event-sim.mjs [--matches N] [--seed S] [--reaction]
//   --matches  matches per row and yardstick (default 2000, as in the build record)
//   --seed     base seed (default 20261216); each row and match derives its own seed from it
//   --reaction also runs a row with the optional Defender reaction switched on
// Every match is reproducible: the same seed gives the same report.
import {pathToFileURL} from 'node:url';
import {act, createGame, legalTargets, moveOptions, playerById, publicView} from '../main-event-game.js';
import {WRESTLERS} from '../main-event-roster.js';

export const SECONDS_PER_TURN = 15;
export const STRATEGIES = Object.freeze(['random', 'greedy', 'saver', 'avenger']);
/** Every wrestler unlocked, pending ones included, so the simulation covers all 32. */
export const FULL_HOUSE = Object.freeze({matches:20, unlocked:WRESTLERS.map(item => item.id)});

/** A small seeded generator for the strategies' own choices (separate from the match's rng). */
export function seeded(seed) {
  let a = seed >>> 0;
  const random = () => {
    a = a + 0x6D2B79F5 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  return {random, int:max => Math.floor(random() * max), pick:items => items[Math.floor(random() * items.length)]};
}

/** One choice for the active wrestler: {type:'attack', targetId, moveId} or {type:'tag', partnerId}. */
export function choose(strategy, state, playerId, rng) {
  const me = playerById(state, playerId);
  const targets = legalTargets(state, playerId);
  const options = targets.flatMap(targetId => moveOptions(state, playerId, targetId).filter(move => move.ok)
    .map(move => ({targetId, target:playerById(state, targetId), ...move})));
  if (state.mode === 'tag') {
    const partners = state.teams[me.team].members.map(id => playerById(state, id)).filter(player => player.status === 'apron');
    if (strategy === 'random' && partners.length && rng.random() < 0.1) return {type:'tag', partnerId:rng.pick(partners).id};
    if (strategy !== 'random' && partners.length) {
      const best = partners.reduce((top, player) => player.hp > top.hp ? player : top);
      const finisherReady = options.some(move => move.tier === 'finisher');
      if (!finisherReady && me.hp < me.maxHp * 0.3 && best.hp > me.hp + 20) return {type:'tag', partnerId:best.id};
    }
  }
  if (strategy === 'random') {
    const move = rng.pick(options);
    return {type:'attack', targetId:move.targetId, moveId:move.id};
  }
  // Greedy and saver: knock out if possible, else the most damage, aimed at the rival whose bar is lowest (the share
  // of their starting hit points, as the TV shows it). Equal choices are broken at random, so a rare card's few
  // extra hit points do not make it the last target every time.
  const value = move => {
    const landed = Math.min(move.damage, move.target.hp);
    const ko = move.damage >= move.target.hp ? 1000 : 0;
    // The saver keeps momentum for a Finisher: a Signature only when it knocks the target out.
    if (strategy === 'saver' && move.tier === 'signature' && !ko) return -1;
    // The avenger hits back at whoever last hit them, while that rival is still in the ring.
    const grudge = strategy === 'avenger' && move.targetId === me.lastHitBy ? 500 : 0;
    return ko + grudge + landed * 10 - Math.round(move.target.hp / move.target.maxHp * 20) / 20;
  };
  const top = Math.max(...options.map(value));
  const tied = options.filter(move => value(move) === top);
  const best = tied[rng.int(tied.length)];
  return {type:'attack', targetId:best.targetId, moveId:best.id};
}

/** The defender's optional reaction in the simulation: brace half the time, otherwise guess a class. */
function react(rng) {
  const roll = rng.random();
  if (roll < 0.5) return {reaction:'brace'};
  if (roll < 0.8) return {reaction:'counter', cls:rng.pick(['strike', 'grapple', 'aerial'])};
  return {reaction:'none'};
}

let actionCounter = 0;
function send(state, actor, type, extra = {}) {
  const result = act(state, actor, {gameId:state.gameId, turnId:state.turnId, actionId:'s' + (++actionCounter).toString(36), type, ...extra});
  if (!result.ok) throw new Error(`${type} refused: ${result.error.code} ${result.error.message}`);
  return result.state;
}
const host = {role:'host'};

/**
 * Play one match to the end. strategies: one per seat in player order. Returns a summary row.
 */
export function playMatch({players = 4, mode = 'free-for-all', selection = 'pick', reaction = false, teamFormat = 'two-teams',
  seed = 1, strategies = null, house = FULL_HOUSE, strategy = 'greedy', lapOrder, opening} = {}) {
  const ids = Array.from({length:players}, (_, index) => 'p' + index);
  const rng = seeded(seed ^ 0x5bd1e995);
  const plan = strategies ?? ids.map(() => strategy);
  let state = createGame({gameId:'sim-' + seed, players:ids.map(id => ({id, name:id})), mode, selection, reaction, teamFormat, house, seed},
    {includePending:true, ...(lapOrder && {lapOrder}), ...(opening !== undefined && {opening})});
  for (let guard = 0; guard < 5000 && state.phase !== 'finished'; guard++) {
    if (state.phase === 'pick' || state.phase === 'rolloff') state = send(state, host, 'timeout');
    else if (state.phase === 'pack') state = send(state, {role:'player', playerId:state.seatOrder[state.seatIndex]}, 'spin');
    else if (state.phase === 'reaction') state = send(state, {role:'player', playerId:state.pending.targetId}, 'react', react(rng));
    else {
      const id = state.activeId;
      const choice = choose(plan[ids.indexOf(id)], state, id, rng);
      state = send(state, {role:'player', playerId:id}, choice.type, choice);
    }
  }
  if (state.phase !== 'finished') throw new Error('Match did not finish');
  const last = state.log.at(-1)?.events ?? [];
  const finalKo = [...last].reverse().find(event => event.type === 'knockout');
  const winners = new Set(state.winnerIds);
  const winningUnits = mode === 'tag' ? new Set(state.winnerIds.map(id => playerById(state, id).team)).size : winners.size;
  return {
    turns:state.turnNumber, endReason:state.endReason, draw:state.draw,
    finisherEnded:state.endReason === 'knockout' && Boolean(finalKo?.finisher),
    finishers:state.log.flatMap(turn => turn.events).filter(event => event.type === 'attack' && event.tier === 'finisher').length,
    seats:state.players.map(player => ({id:player.id, wrestlerId:player.wrestlerId, rarity:player.rarity, strategy:plan[ids.indexOf(player.id)],
      position:mode === 'tag' ? state.teamOrder.indexOf(player.team) : state.order.indexOf(player.id),
      team:player.team, lead:player.team === null || state.teams[player.team].members[0] === player.id,
      teamSize:player.team === null ? 1 : state.teams[player.team].members.length, won:winners.has(player.id), share:winners.has(player.id) ? 1 / winningUnits : 0})),
    view:publicView(state),
  };
}

const pct = value => (value * 100).toFixed(1) + '%';

/** Run `matches` matches of one configuration and aggregate. */
export function runRow({label, matches = 2000, seed = 20261216, mixed = false, ...config}) {
  const rng = seeded(seed);
  const rows = [];
  for (let index = 0; index < matches; index++) {
    const strategies = mixed ? Array.from({length:config.players}, () => rng.pick(STRATEGIES)) : null;
    rows.push(playMatch({...config, seed:(seed * 7919 + index * 104729) >>> 0, strategies}));
  }
  const teams = config.mode === 'tag';
  const units = teams ? (config.teamFormat === 'pairs' ? config.players / 2 : 2) : config.players;
  const turns = rows.map(row => row.turns).sort((a, b) => a - b);
  const q = share => turns[Math.min(turns.length - 1, Math.floor(share * turns.length))];
  // Tag Team rows count each team once (its first member), so a bigger team does not weigh more.
  const tally = (key, perTeam = false) => {
    const map = new Map();
    for (const row of rows) for (const seat of row.seats) {
      if (perTeam && !seat.lead) continue;
      const name = key(seat);
      const item = map.get(name) ?? {plays:0, wins:0};
      item.plays++;
      item.wins += seat.share;
      map.set(name, item);
    }
    // Relative to an even share: 1.00 is exactly average.
    return [...map].map(([name, item]) => ({name, plays:item.plays, rate:item.wins / item.plays, relative:item.wins / item.plays * units}))
      .sort((a, b) => b.relative - a.relative);
  };
  return {
    label, matches, config,
    turns:{mean:turns.reduce((sum, value) => sum + value, 0) / turns.length, p10:q(0.1), median:q(0.5), p90:q(0.9)},
    minutes:{mean:turns.reduce((sum, value) => sum + value, 0) / turns.length * SECONDS_PER_TURN / 60, p10:q(0.1) * SECONDS_PER_TURN / 60,
      p90:q(0.9) * SECONDS_PER_TURN / 60},
    finisherEnded:rows.filter(row => row.finisherEnded).length / matches,
    finalBell:rows.filter(row => row.endReason === 'final-bell').length / matches,
    draws:rows.filter(row => row.draw).length / matches,
    byWrestler:tally(seat => seat.wrestlerId),
    byRarity:tally(seat => seat.rarity),
    byPosition:tally(seat => 'position ' + (seat.position + 1), teams),
    byTeamSize:teams ? tally(seat => 'team of ' + seat.teamSize, true) : null,
    byStrategy:mixed ? tally(seat => seat.strategy) : null,
  };
}

export const ROWS = Object.freeze([
  {label:'Free-for-all, 2 players', players:2},
  {label:'Free-for-all, 3 players', players:3},
  {label:'Free-for-all, 4 players', players:4},
  {label:'Free-for-all, 5 players', players:5},
  {label:'Free-for-all, 6 players', players:6},
  {label:'Free-for-all, 7 players', players:7},
  {label:'Free-for-all, 8 players', players:8},
  {label:'Tag Team 2 v 2', players:4, mode:'tag'},
  {label:'Tag Team 3 v 2', players:5, mode:'tag'},
  {label:'Tag Team 3 v 3', players:6, mode:'tag'},
  {label:'Tag Team 4 v 3', players:7, mode:'tag'},
  {label:'Tag Team 4 v 4', players:8, mode:'tag'},
  {label:'Tag Team, three pairs', players:6, mode:'tag', teamFormat:'pairs'},
  {label:'Tag Team, four pairs', players:8, mode:'tag', teamFormat:'pairs'},
]);

function spread(list) {
  const top = list[0], bottom = list.at(-1);
  return `${top.name} ${top.relative.toFixed(2)} … ${bottom.name} ${bottom.relative.toFixed(2)}`;
}

export function report({matches = 2000, seed = 20261216, reaction = false} = {}) {
  const lines = [`Main Event simulation · seed ${seed} · ${matches} matches a row and yardstick · ${SECONDS_PER_TURN} s a turn`, '',
    'Equal skill is measured two ways. Mixed: each seat plays one of the four strategies, drawn at random, so every seat',
    'has the same expected skill. Greedy: every seat plays the greedy strategy (a stress test: identical, nearly',
    'deterministic play exaggerates the turn order).', ''];
  lines.push('| Row | Turns mean (p10–p90) | Minutes mean (p10–p90) | Finisher ends | Final Bell | Turn order, mixed (first … last) | Turn order, greedy | Wrestler spread, mixed (best … worst) | Wrestler spread, greedy |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  const orderOf = result => [...result.byPosition].sort((a, b) => a.name.localeCompare(b.name)).map(item => item.relative.toFixed(2)).join(' / ');
  const rows = [...ROWS, ...(reaction ? [{label:'Free-for-all, 4 players, Defender reaction on', players:4, reaction:true}] : [])];
  let detail = null;
  rows.forEach((row, index) => {
    const mixed = runRow({...row, matches, seed:seed + index * 1000, mixed:true});
    const greedy = runRow({...row, matches, seed:seed + index * 1000 + 500});
    lines.push(`| ${row.label} | ${mixed.turns.mean.toFixed(1)} (${mixed.turns.p10}–${mixed.turns.p90}) | ${mixed.minutes.mean.toFixed(1)} (${mixed.minutes.p10.toFixed(1)}–${mixed.minutes.p90.toFixed(1)}) | ${pct(mixed.finisherEnded)} | ${pct(mixed.finalBell)} | ${orderOf(mixed)} | ${orderOf(greedy)} | ${spread(mixed.byWrestler)} | ${spread(greedy.byWrestler)} |`);
    if (row.players === 4 && !row.mode && !row.reaction) detail = {mixed, greedy};
    if (mixed.byTeamSize?.length > 1) lines.push(`| ↳ by team size, mixed | ${mixed.byTeamSize.map(item => item.name + ' ' + item.relative.toFixed(2)).join(', ')} | | | | | | | |`);
  });
  const packMixed = runRow({label:'Pack wheel, 4 players', players:4, selection:'pack', mixed:true, matches:matches * 2, seed:seed + 50000});
  const packGreedy = runRow({label:'Pack wheel, 4 players', players:4, selection:'pack', matches:matches * 2, seed:seed + 55000});
  const tagMixed = runRow({label:'Mixed strategies, Tag Team 2 v 2', players:4, mode:'tag', mixed:true, matches, seed:seed + 70000});
  lines.push('', `Win rate relative to an even share (1.00 = average), Free-for-all 4 players, ${matches} matches each:`, '');
  lines.push('| Wrestler | Mixed | Greedy |', '| --- | --- | --- |');
  for (const item of detail.mixed.byWrestler) {
    lines.push(`| ${item.name} | ${item.relative.toFixed(2)} | ${detail.greedy.byWrestler.find(row => row.name === item.name).relative.toFixed(2)} |`);
  }
  lines.push('', `Rarity, Pack wheel, 4 players, ${packMixed.matches} matches each:`, '', '| Rarity | Plays (mixed) | Mixed | Greedy |', '| --- | --- | --- | --- |');
  for (const item of packMixed.byRarity) lines.push(`| ${item.name} | ${item.plays} | ${item.relative.toFixed(2)} | ${packGreedy.byRarity.find(row => row.name === item.name).relative.toFixed(2)} |`);
  lines.push('', `Strategy, mixed tables: Free-for-all 4 players (${detail.mixed.matches} matches) and Tag Team 2 v 2 (${tagMixed.matches}):`, '',
    '| Strategy | Free-for-all | Tag Team |', '| --- | --- | --- |');
  for (const item of detail.mixed.byStrategy) {
    const tag = tagMixed.byStrategy.find(row => row.name === item.name);
    lines.push(`| ${item.name} | ${item.relative.toFixed(2)} | ${tag.relative.toFixed(2)} |`);
  }
  return lines.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = name => { const index = process.argv.indexOf(name); return index > 0 ? Number(process.argv[index + 1]) : undefined; };
  console.log(report({matches:arg('--matches') ?? 2000, seed:arg('--seed') ?? 20261216, reaction:process.argv.includes('--reaction')}));
}
