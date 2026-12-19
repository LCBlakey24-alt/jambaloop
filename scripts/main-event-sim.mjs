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
//   --match-types  reports the Battle Royal, Gauntlet and Tournament rows instead (17 December 2026; default seed
//                  20261217); results in docs/MAIN_EVENT_MATCH_TYPES_2026-12-17.md
//   --stables      reports big groups instead (19 December 2026; default seed 20261219): eight stables of near-equal
//                  size voting by plurality, by stable size and by place, and the crowd's cheers in Battle Royal and
//                  Gauntlet; results in docs/BIG_GROUPS_TURNBUCKLE_2026-12-19.md
// Every match is reproducible: the same seed gives the same report.
import {pathToFileURL} from 'node:url';
import {act, createGame, playerById, publicView, roundPending, stepTimer} from '../main-event-game.js';
import {showBeatMs} from '../public/main-event-beats.js';
import {choose, react, STRATEGIES} from '../main-event-strategy.js';
import {WRESTLERS, wrestlerById} from '../main-event-roster.js';
import {leading} from '../turnbuckle-stables.js';
import {STABLE_EXTRA_SECONDS} from '../main-event-room.js';

export const SECONDS_PER_TURN = 15;
/** Match types' clock model: the share of a step's timer a player takes to choose (see playMatch). */
export const THINK_SHARE = 0.5;
export {STRATEGIES};
/** Every wrestler unlocked, pending ones included, so the simulation covers all 38 (Hall of Fame included). */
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
  seed = 1, strategies = null, house = FULL_HOUSE, strategy = 'greedy', lapOrder, opening, matchType = 'standard',
  stables = null, crowd = null, tieBreak = 'captain', ...tuning} = {}) {
  const ids = Array.from({length:players}, (_, index) => 'p' + index);
  const rng = seeded(seed ^ 0x5bd1e995);
  const plan = strategies ?? ids.map(() => strategy);
  let state = createGame({gameId:'sim-' + seed, players:ids.map(id => ({id, name:id})), mode, selection, reaction, teamFormat, house, seed, matchType},
    {includePending:true, ...(lapOrder && {lapOrder}), ...(opening !== undefined && {opening}), ...tuning});
  let steps = 0;
  let seconds = 0;
  let pops = 0;
  const seatOf = {};
  // Big groups: stables[i] is how many members share seat i's wrestler. Each member has their own strategy (drawn at
  // random, so every member has the same expected skill) and votes in a random order; the stable plays the plurality,
  // a tie going to the captain (member 0) as on the server, else to the choice voted first. One member is an ordinary
  // player. tieBreak 'first' drops the captain (the first rule tried; kept to show why the captain was added).
  const members = stables ? ids.map((_, index) => Array.from({length:stables[index]}, (__, member) => member === 0 ? plan[index] : rng.pick(STRATEGIES))) : null;
  const decide = (id, picture) => {
    const index = ids.indexOf(id);
    if (!members || members[index].length === 1) return choose(plan[index], picture, id, rng);
    const order = shuffled(members[index].map((name, voterId) => ({name, voterId})), rng);
    const votes = order.map(({name, voterId}) => { const choice = choose(name, picture, id, rng); return {voterId, key:JSON.stringify(choice), choice}; });
    return leading(votes, tieBreak === 'first' ? null : 0).vote.choice;
  };
  // The crowd: everyone whose wrestler is out cheers once a round (random: any wrestler still in; leader: the one with
  // the most hit points), and a unique favourite gets the room's crowd command before the round plays.
  const cheer = () => {
    if (!crowd || state.phase !== 'round') return;
    const inRing = state.players.filter(player => player.status === 'in');
    const tally = new Map();
    for (const player of state.players.filter(item => item.status === 'out')) {
      for (let member = 0; member < (stables ? stables[ids.indexOf(player.id)] : 1); member++) {
        const pickId = crowd === 'leader' ? inRing.reduce((top, item) => item.hp > top.hp ? item : top).id : rng.pick(inRing).id;
        tally.set(pickId, (tally.get(pickId) ?? 0) + 1);
      }
    }
    if (!tally.size) return;
    const top = Math.max(...tally.values());
    const leaders = [...tally].filter(([, count]) => count === top);
    if (leaders.length === 1) { state = send(state, host, 'crowd', {playerId:leaders[0][0], cheers:top}); pops++; }
  };
  // The clock model: a step where someone chooses takes THINK_SHARE of its timer, a step nobody presses (the roll-off,
  // a bout's result) its whole timer, and every step then adds the TV's show beat for what happened.
  const timed = (before, after, chooses) => {
    if (after.turnId === before.turnId) return after;
    const timer = stepTimer(before);
    const extra = stables && timer ? STABLE_EXTRA_SECONDS[timer.kind] ?? 0 : 0;
    seconds += (timer ? (timer.seconds + extra) * (chooses ? THINK_SHARE : 1) : 0) + showBeatMs(after.lastTurn?.events) / 1000;
    return after;
  };
  for (let guard = 0; guard < 20000 && state.phase !== 'finished'; guard++) {
    const before = state;
    if (state.phase === 'round') {
      // Everyone in the ring locks in from the same picture of the ring (the strategies read public numbers only).
      cheer();
      const picture = state;
      const choices = roundPending(state).map(id => [id, decide(id, picture)]);
      for (const [id, choice] of choices) state = send(state, {role:'player', playerId:id}, 'attack', choice);
      state = timed(before, state, true);
      steps++;
      continue;
    }
    if (state.phase === 'rolloff' && matchType === 'tournament' && state.boutIndex === 0 && !Object.keys(seatOf).length) {
      for (const bout of state.bracket.rounds[0].bouts) bout.players.forEach(id => { seatOf[id] = bout.players.length === 3 ? 'triple threat' : 'singles'; });
    }
    if (state.phase === 'pick' || state.phase === 'rolloff' || state.phase === 'bout-end') state = timed(before, send(state, host, 'timeout'), state.phase === 'pick');
    else if (state.phase === 'pack') state = timed(before, send(state, {role:'player', playerId:state.seatOrder[state.seatIndex]}, 'spin'), true);
    else if (state.phase === 'reaction') state = timed(before, send(state, {role:'player', playerId:state.pending.targetId}, 'react', react(rng)), true);
    else {
      const id = state.activeId;
      const choice = decide(id, state);
      state = timed(before, send(state, {role:'player', playerId:id}, choice.type, choice), true);
      steps++;
    }
  }
  if (state.phase !== 'finished') throw new Error('Match did not finish');
  const last = state.log.at(-1)?.events ?? [];
  const finalKo = [...last].reverse().find(event => event.type === 'knockout');
  const winners = new Set(state.winnerIds);
  const winningUnits = mode === 'tag' ? new Set(state.winnerIds.map(id => playerById(state, id).team)).size : winners.size;
  const brawl = matchType === 'battle-royal' || matchType === 'gauntlet';
  const position = player => matchType === 'gauntlet' ? player.entry - 1 : matchType === 'battle-royal' ? 'slot ' + (ids.indexOf(player.id) + 1)
    : matchType === 'tournament' ? seatOf[player.id] : mode === 'tag' ? state.teamOrder.indexOf(player.team) : state.order.indexOf(player.id);
  return {
    turns:brawl ? state.round : state.turnNumber, steps, seconds, pops, endReason:state.endReason, draw:state.draw,
    finisherEnded:state.endReason === 'knockout' && Boolean(finalKo?.finisher),
    finishers:state.log.flatMap(turn => turn.events).filter(event => event.type === 'attack' && event.tier === 'finisher').length,
    seats:state.players.map(player => ({id:player.id, wrestlerId:player.wrestlerId, rarity:player.rarity, strategy:plan[ids.indexOf(player.id)],
      set:wrestlerById.get(player.wrestlerId).set, position:position(player),
      team:player.team, lead:player.team === null || state.teams[player.team].members[0] === player.id,
      teamSize:player.team === null ? 1 : state.teams[player.team].members.length, won:winners.has(player.id), share:winners.has(player.id) ? 1 / winningUnits : 0,
      stableSize:stables ? stables[ids.indexOf(player.id)] : 1})),
    view:publicView(state),
  };
}

const pct = value => (value * 100).toFixed(1) + '%';
/** A fair (Fisher–Yates) shuffle with a seeded generator. */
function shuffled(items, rng) {
  const list = [...items];
  for (let index = list.length - 1; index > 0; index--) {
    const other = rng.int(index + 1);
    [list[index], list[other]] = [list[other], list[index]];
  }
  return list;
}

/** Run `matches` matches of one configuration and aggregate. */
export function runRow({label, matches = 2000, seed = 20261216, mixed = false, ...config}) {
  const rng = seeded(seed);
  const rows = [];
  for (let index = 0; index < matches; index++) {
    const strategies = mixed ? Array.from({length:config.players}, () => rng.pick(STRATEGIES)) : null;
    // A stable's size is not tied to its seat: the room deals people into stables at random each match.
    const stables = config.stables ? shuffled(config.stables, rng) : undefined;
    rows.push(playMatch({...config, seed:(seed * 7919 + index * 104729) >>> 0, strategies, ...(stables && {stables})}));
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
    byPosition:tally(seat => typeof seat.position === 'string' ? seat.position : 'position ' + (seat.position + 1), teams),
    bySet:tally(seat => seat.set),
    clock:(() => { const list = rows.map(row => row.seconds / 60).sort((a, b) => a - b);
      return {mean:list.reduce((sum, value) => sum + value, 0) / list.length, p10:list[Math.floor(list.length * 0.1)], p90:list[Math.floor(list.length * 0.9)]}; })(),
    byTeamSize:teams ? tally(seat => 'team of ' + seat.teamSize, true) : null,
    byStrategy:mixed ? tally(seat => seat.strategy) : null,
    byStableSize:config.stables ? tally(seat => 'stable of ' + seat.stableSize, teams) : null,
    pops:rows.reduce((sum, row) => sum + row.pops, 0) / matches,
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

/** The match types (17 December 2026): Battle Royal, Gauntlet and Tournament at each player count they allow. */
export const MATCH_TYPE_ROWS = Object.freeze([3, 4, 5, 6, 7, 8].map(players => ({label:`Battle Royal, ${players} players`, players, matchType:'battle-royal'}))
  .concat([3, 4, 5, 6, 7, 8].map(players => ({label:`Gauntlet, ${players} players`, players, matchType:'gauntlet'})))
  .concat([4, 5, 6, 7, 8].map(players => ({label:`Tournament, ${players} players`, players, matchType:'tournament'}))));

export function matchTypesReport({matches = 2000, seed = 20261217} = {}) {
  const lines = [`Main Event match types · seed ${seed} · ${matches} matches a row, mixed strategies`, '',
    'Minutes use the clock model (half of each choice timer, plus the TV show beat for what happened). "By place" is the',
    'grid slot for a Battle Royal, the entry number for a Gauntlet, and the first-round bout for a Tournament. 1.00 is an',
    'even share.', '',
    '| Row | Minutes mean (p10–p90) | Final Bell | By place (1.00 = even) | By set (1.00 = even) |', '| --- | --- | --- | --- | --- |'];
  MATCH_TYPE_ROWS.forEach((row, index) => {
    const result = runRow({...row, matches, seed:seed + index * 1000, mixed:true});
    const places = [...result.byPosition].sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, {numeric:true}))
      .map(item => `${item.name.replace('position ', 'No. ')} ${item.relative.toFixed(2)}`).join(', ');
    const sets = result.bySet.map(item => `${item.name} ${item.relative.toFixed(2)}`).join(', ');
    lines.push(`| ${row.label} | ${result.clock.mean.toFixed(1)} (${result.clock.p10.toFixed(1)}–${result.clock.p90.toFixed(1)}) | ${pct(result.finalBell)} | ${places} | ${sets} |`);
  });
  return lines.join('\n');
}

/** Stable sizes for a room of `people`: dealt round eight seats, so sizes differ by at most one. */
export const stableSizes = people => Array.from({length:8}, (_, index) => Math.floor(people / 8) + (index < people % 8 ? 1 : 0));

/** Big groups (19 December 2026): eight stables at 9, 16, 20 and 30 players, and the crowd's cheers. */
export const STABLE_ROWS = Object.freeze([
  ...[9, 20, 30].map(people => ({label:`Battle Royal, ${people} players`, players:8, matchType:'battle-royal', stables:stableSizes(people), crowd:'random'})),
  ...[9, 20, 30].map(people => ({label:`Gauntlet, ${people} players`, players:8, matchType:'gauntlet', stables:stableSizes(people), crowd:'random'})),
  ...[9, 20, 30].map(people => ({label:`Tournament, ${people} players`, players:8, matchType:'tournament', stables:stableSizes(people)})),
  {label:'Free-for-all, 30 players', players:8, stables:stableSizes(30)},
  {label:'Tag Team 4 v 4, 30 players', players:8, mode:'tag', stables:stableSizes(30)},
  {label:'Tag Team, four pairs, 30 players', players:8, mode:'tag', teamFormat:'pairs', stables:stableSizes(30)},
  ...[9, 20].map(people => ({label:`Tournament, ${people} players, tie to the first vote (no captain)`, players:8, matchType:'tournament',
    stables:stableSizes(people), tieBreak:'first'})),
]);
/** The crowd at eight individual players: off (the 17 December numbers), random cheers, and everyone backing the leader. */
export const CROWD_ROWS = Object.freeze(['battle-royal', 'gauntlet'].flatMap(matchType => [null, 'random', 'leader'].map(crowd =>
  ({label:`${matchType === 'gauntlet' ? 'Gauntlet' : 'Battle Royal'}, 8 players, crowd ${crowd ?? 'off'}`, players:8, matchType, crowd}))));

export function stablesReport({matches = 2000, seed = 20261219} = {}) {
  const lines = [`Turnbuckle Tussle big groups · seed ${seed} · ${matches} matches a row, mixed strategies`, '',
    'Each member of a stable has their own strategy, drawn at random, and the stable plays the plurality of its members\' votes.',
    'Stable sizes are dealt at random each match. Minutes use the clock model with the stables\' extra seconds. 1.00 is an even share.', '',
    '| Row | Stable sizes | Minutes mean (p10–p90) | By stable size | By place | Crowd pops a match |', '| --- | --- | --- | --- | --- | --- |'];
  const places = result => [...result.byPosition].sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, {numeric:true}))
    .map(item => `${String(item.name).replace('position ', 'No. ')} ${item.relative.toFixed(2)}`).join(', ');
  STABLE_ROWS.forEach((row, index) => {
    const result = runRow({...row, matches, seed:seed + index * 1000, mixed:true});
    const sizes = result.byStableSize.map(item => `${item.name} ${item.relative.toFixed(2)}`).join(', ');
    lines.push(`| ${row.label} | ${[...row.stables].sort((a, b) => b - a).join('/')} | ${result.clock.mean.toFixed(1)} (${result.clock.p10.toFixed(1)}–${result.clock.p90.toFixed(1)}) | ${sizes} | ${places(result)} | ${row.crowd ? result.pops.toFixed(1) : '–'} |`);
  });
  lines.push('', 'The crowd at eight individual players (seats 1.00 = even):', '',
    '| Row | Minutes mean (p10–p90) | Final Bell | By place | Crowd pops a match |', '| --- | --- | --- | --- | --- |');
  CROWD_ROWS.forEach((row, index) => {
    const result = runRow({...row, matches, seed:seed + 50000 + index * 1000, mixed:true});
    lines.push(`| ${row.label} | ${result.clock.mean.toFixed(1)} (${result.clock.p10.toFixed(1)}–${result.clock.p90.toFixed(1)}) | ${pct(result.finalBell)} | ${places(result)} | ${row.crowd ? result.pops.toFixed(1) : '–'} |`);
  });
  return lines.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = name => { const index = process.argv.indexOf(name); return index > 0 ? Number(process.argv[index + 1]) : undefined; };
  if (process.argv.includes('--stables')) console.log(stablesReport({matches:arg('--matches') ?? 2000, seed:arg('--seed') ?? 20261219}));
  else if (process.argv.includes('--match-types')) console.log(matchTypesReport({matches:arg('--matches') ?? 2000, seed:arg('--seed') ?? 20261217}));
  else console.log(report({matches:arg('--matches') ?? 2000, seed:arg('--seed') ?? 20261216, reaction:process.argv.includes('--reaction')}));
}
