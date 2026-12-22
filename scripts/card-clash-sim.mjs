// Turnbuckle Tussle · Card Clash balance simulation (22 December 2026). Whole matches through the real engine
// (card-clash-game.js), each seat choosing from its own phone's view only (card-clash-strategy.js), strategies mixed at
// random per seat. Reports win share by turn-order place (seat), by card, by rarity, block rate, Final Bell rate and match
// length (turns, and minutes with a simple clock model: half the choice timer plus the TV's show beat).
//   node scripts/card-clash-sim.mjs [--matches 2000] [--seed 20261222] [--json]
import {act, createGame, publicView, stepActors, MATCH_SEATS, isBrawl} from '../card-clash-game.js';
import {STRATEGIES, chooseAttack, choosePick, rngFrom} from '../card-clash-strategy.js';
import {PICKABLE, cardById} from '../public/card-clash-roster.js';
import {showBeatMs} from '../public/card-clash-beats.js';

const arg = (name, fallback) => { const at = process.argv.indexOf('--' + name); return at > 0 ? process.argv[at + 1] : fallback; };
const MATCHES = Number(arg('matches', 2000));
const SEED = Number(arg('seed', 20261222));
const JSON_OUT = process.argv.includes('--json');

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function playMatch(matchType, count, seed, random) {
  const rng = rngFrom(random);
  const players = Array.from({length:count}, (_, i) => ({id:'p' + i, name:'P' + i}));
  const strategy = Object.fromEntries(players.map(p => [p.id, STRATEGIES[rng.int(STRATEGIES.length)]]));
  let s = createGame({gameId:'sim-' + seed, players, matchType, seed});
  let n = 0;
  let ms = 0;
  let attacks = 0, blocks = 0, sigs = 0, fins = 0;
  const choiceMs = {pick:12000, turn:7000, round:9000, bout:3000};
  const send = (actor, command) => {
    const result = act(s, actor, {gameId:s.gameId, turnId:s.turnId, actionId:'a' + (++n), ...command});
    if (!result.ok) throw new Error(result.error.message + ' ' + JSON.stringify(command));
    s = result.state;
  };
  for (let guard = 0; guard < 5000 && s.phase !== 'finished'; guard++) {
    const before = s.turnId;
    const phase = s.phase;
    if (phase === 'pick') {
      for (const id of stepActors(s)) {
        const pick = choosePick(publicView(s, id), rng, {pickable:PICKABLE});
        try { send({role:'player', playerId:id}, pick.random ? {type:'random'} : {type:'pick', cardId:pick.cardId}); }
        catch { send({role:'player', playerId:id}, {type:'random'}); }
        if (s.turnId !== before) break;
      }
    } else if (phase === 'turn' || phase === 'round') {
      for (const id of stepActors(s)) {
        const view = publicView(s, id);
        const choice = chooseAttack(strategy[id], view, rng);
        send({role:'player', playerId:id}, {type:'attack', ...choice});
        if (s.turnId !== before) break;
      }
    } else if (phase === 'bout-end') send({role:'host'}, {type:'begin'});
    if (s.turnId !== before) {
      const events = s.lastTurn.events;
      ms += (choiceMs[phase] ?? 0) + showBeatMs(events);
      for (const e of events) if (e.type === 'attack') { attacks++; if (e.result === 'blocked') blocks++; if (e.tier === 'signature' && e.result === 'hit') sigs++; if (e.tier === 'finisher' && e.result === 'hit') fins++; }
    }
  }
  if (s.phase !== 'finished') throw new Error('Match did not finish');
  return {s, ms, attacks, blocks, sigs, fins, strategy};
}

const ROWS = [
  ['last-standing', 2], ['last-standing', 3], ['last-standing', 4], ['last-standing', 6], ['last-standing', 8],
  ['triple-threat', 3],
  ['battle-royal', 3], ['battle-royal', 5], ['battle-royal', 8],
  ['tag-team', 4], ['tag-team', 5], ['tag-team', 6], ['tag-team', 7], ['tag-team', 8],
  ['tournament', 4], ['tournament', 5], ['tournament', 6], ['tournament', 7], ['tournament', 8],
];

const random = mulberry(SEED);
const report = [];
const byCard = new Map();
const byRarity = new Map();
const byStrategy = new Map();
const tally = (map, key, won, share) => { const row = map.get(key) ?? {played:0, won:0, expected:0}; row.played++; row.won += won; row.expected += share; map.set(key, row); };
const only = arg('rows', '');
for (const [matchType, count] of ROWS) {
  if (only && !only.split(',').some(item => `${matchType}:${count}`.startsWith(item))) continue;
  const [lo, hi] = MATCH_SEATS[matchType];
  if (count < lo || count > hi) continue;
  const seatWins = Array(count).fill(0);
  const teamWins = [0, 0];
  const minutes = [];
  let turns = 0, attacks = 0, blocks = 0, bells = 0, sigs = 0, fins = 0;
  for (let m = 0; m < MATCHES; m++) {
    const r = playMatch(matchType, count, SEED + m * 7919 + count * 31, random);
    const s = r.s;
    minutes.push(r.ms / 60000);
    turns += s.turnNumber; attacks += r.attacks; blocks += r.blocks; sigs += r.sigs; fins += r.fins;
    if (s.endReason === 'final-bell' || s.log.some(t => t.events.some(e => e.type === 'final-bell'))) bells++;
    const winners = s.matchType === 'tag-team' ? s.teams.find(t => t.id === publicView(s).winnerTeam).members : [s.winnerId];
    if (s.matchType === 'tag-team') teamWins[s.teams.findIndex(t => t.id === publicView(s).winnerTeam)]++;
    // Seat = place in the first turn order (Tournament: place in the first-round draw).
    const seatList = s.matchType === 'tournament' ? s.bracket[0].flatMap(b => b.players) : s.order.length ? s.order : s.players.map(p => p.id);
    const firstOrder = s.matchType === 'tournament' ? seatList : (s.log.find(t => t.events.some(e => e.type === 'bell'))?.events.find(e => e.type === 'bell')?.order ?? seatList);
    for (const id of winners) seatWins[firstOrder.indexOf(id)] += 1 / winners.length * (s.matchType === 'tag-team' ? winners.length / count * 2 : 1) ;
    const share = s.matchType === 'tag-team' ? 0.5 : 1 / count;
    for (const p of s.players) {
      const won = winners.includes(p.id) ? (s.matchType === 'tag-team' ? 1 : 1) : 0;
      const pShare = s.matchType === 'tag-team' ? 0.5 : share;
      tally(byCard, p.cardId, won, pShare);
      tally(byRarity, p.rarity, won, pShare);
      tally(byStrategy, r.strategy[p.id], won, pShare);
    }
  }
  minutes.sort((a, b) => a - b);
  const q = f => minutes[Math.floor(f * (minutes.length - 1))].toFixed(1);
  const mean = minutes.reduce((a, b) => a + b, 0) / minutes.length;
  const row = {matchType, count, minutesMean:+mean.toFixed(1), p10:+q(.1), p90:+q(.9), turns:+(turns / MATCHES).toFixed(1),
    blockRate:+(blocks / attacks).toFixed(2), finalBell:+(bells / MATCHES).toFixed(3), signaturesPerMatch:+(sigs / MATCHES).toFixed(2), finishersPerMatch:+(fins / MATCHES).toFixed(2),
    bySeat:matchType === 'tag-team' ? null : seatWins.map(w => +(w / MATCHES * count).toFixed(2)),
    byTeam:matchType === 'tag-team' ? teamWins.map(w => +(w / MATCHES * 2).toFixed(2)) : null};
  report.push(row);
}
const shareRows = map => [...map].map(([key, row]) => [key, +(row.won / row.expected).toFixed(2), row.played]).sort((a, b) => b[1] - a[1]);
const out = {matches:MATCHES, seed:SEED, rows:report, byRarity:shareRows(byRarity), byStrategy:shareRows(byStrategy),
  byCard:shareRows(byCard).map(([id, share, played]) => [cardById.get(id)?.name ?? id, share, played])};
if (JSON_OUT) console.log(JSON.stringify(out, null, 1));
else {
  console.log(`Card Clash simulation: ${MATCHES} matches a row, seed ${SEED}. 1.00 is an even share.`);
  for (const r of report) console.log(`${r.matchType.padEnd(14)} ${String(r.count).padStart(2)} | ${r.minutesMean} min (${r.p10}–${r.p90}) | ${r.turns} turns | blocked ${r.blockRate} | sig ${r.signaturesPerMatch} fin ${r.finishersPerMatch} | bell ${r.finalBell} | ${r.bySeat ? 'seat ' + r.bySeat.join(' ') : 'team ' + r.byTeam.join(' ')}`);
  console.log('By rarity:', out.byRarity.map(r => r.join(' ')).join(' | '));
  console.log('By strategy:', out.byStrategy.map(r => r.join(' ')).join(' | '));
  console.log('By card (share, appearances):');
  for (const row of out.byCard) console.log('  ' + row.join('  '));
}
export {isBrawl};
