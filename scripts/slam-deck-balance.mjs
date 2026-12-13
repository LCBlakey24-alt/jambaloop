// Turnbuckle Tussle balance probe (docs/BRIEF_SLAM_DECK_2026-12-13.md, "Balance notes"; results in docs/SLAM_DECK_BUILD_2026-12-13.md).
// Usage: node scripts/slam-deck-balance.mjs [bouts]   (default 300,000 per row, about a minute)
// - stats: two players, the chooser picks their own card's best stat, no specials or stun (the brief's rough probe;
//   the ring-size Guard still applies because it is part of resolveBout).
// - full: the real resolveBout with stun, the ring-size edge, Signature moves (each player who can afford and apply
//   their special uses it half the time; Curious Cat peeks at a random rival half the time and picks the stat that
//   beats them by most), strike order from simulated answers, for 2, 4 and 8 players.
// Reports each card's bout win rate (normalised to a two-player scale: share of wins × players / 2) and how often
// the chooser wins a decided bout. Stand-offs are nobody's win, so the average card sits at (1 − stand-offs) / 2.
// Seeded, so a run is repeatable; below about 300,000 bouts a card near a band edge can move by a point between seeds.
import {pathToFileURL} from 'node:url';
import {ROSTER, STATS} from '../public/slam-deck-roster.js';
import {chargeCost, deckFor, resolveBout, specialApplies, strikeOrder} from '../slam-deck-game.js';

/** A small seeded PRNG (mulberry32) giving randomInt(maxExclusive). */
export function seeded(seed = 20261213) {
  let a = seed >>> 0;
  const next = () => {
    a = a + 0x6D2B79F5 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  return {random:next, randomInt:max => Math.floor(next() * max)};
}

const wrestler = cardId => ROSTER.find(item => item.id === cardId.split('.')[0]);
const best = cardId => STATS.reduce((top, stat) => wrestler(cardId).stats[stat] > wrestler(cardId).stats[top] ? stat : top, STATS[0]);

export function simulate({players = 2, bouts = 20000, rules = 'stats', seed} = {}) {
  const rng = seeded(seed ?? players * 7919 + (rules === 'full' ? 1 : 0));
  const wins = new Map(ROSTER.map(item => [item.id, 0]));
  const plays = new Map(ROSTER.map(item => [item.id, 0]));
  let chooserWins = 0, decided = 0, standOffs = 0;
  const deck = deckFor(players);
  for (let bout = 0; bout < bouts; bout++) {
    // Each player gets a random current card and a random next card (for Tag Partner); piles vary in size.
    const drawn = [];
    const pool = [...deck];
    for (let index = 0; index < players * 2; index++) drawn.push(pool.splice(rng.randomInt(pool.length), 1)[0]);
    const ids = Array.from({length:players}, (_, index) => 'p' + index);
    const state = {
      players:ids.map((id, index) => ({id, name:id, pile:[drawn[index], drawn[players + index], ...Array(rng.randomInt(6)).fill(drawn[index])],
        charges:rules === 'full' ? 1 + rng.randomInt(2) : 0, correct:0, pinnedAt:null, withdrawn:false})),
      seatOrder:[...ids], ringside:[], bout:1, boutId:'sim:1', bell:'standard', question:{correct:0, options:['a', 'b', 'c', 'd']},
      boutCards:Object.fromEntries(ids.map((id, index) => [id, drawn[index]])), answers:{}, signatures:{}, peek:null, lastWinnerId:null,
    };
    let chooser;
    if (rules === 'full') {
      for (const id of ids) {
        const roll = rng.random();
        if (roll < .6) state.answers[id] = {choice:0, at:rng.randomInt(4000)};
        else if (roll < .85) state.answers[id] = {choice:1 + rng.randomInt(3), at:rng.randomInt(4000)};
      }
      Object.assign(state, strikeOrder(state));
      chooser = state.strike[0] ?? ids[rng.randomInt(players)];
      if (!state.strikeAll.length) state.strikeAll = [...ids];
    } else {
      chooser = ids[rng.randomInt(players)];
      state.strike = [chooser];
      state.strikeAll = [chooser, ...ids.filter(id => id !== chooser)];
    }
    state.chooserId = chooser;
    state.stat = best(state.boutCards[chooser]);
    // Curious Cat: half the time the chooser peeks at one random rival and picks the stat that beats them by most.
    const chooserCard = wrestler(state.boutCards[chooser]);
    if (rules === 'full' && chooserCard.special.id === 'curious-cat' && state.players.find(player => player.id === chooser).charges >= 1 && rng.random() < .5) {
      const rivals = ids.filter(id => id !== chooser);
      const targetId = rivals[rng.randomInt(rivals.length)];
      const rival = wrestler(state.boutCards[targetId]);
      state.stat = STATS.reduce((top, stat) => chooserCard.stats[stat] - rival.stats[stat] > chooserCard.stats[top] - rival.stats[top] ? stat : top, STATS[0]);
      state.peek = {byId:chooser, targetId, cardId:state.boutCards[targetId]};
    }
    if (rules === 'full') for (const id of ids) {
      const player = state.players.find(row => row.id === id);
      if (player.charges - (state.peek?.byId === id ? 1 : 0) >= chargeCost(state.boutCards[id]) && specialApplies(state, id, state.stat) && rng.random() < .5) state.signatures[id] = true;
    }
    const result = resolveBout(state, rng.randomInt);
    for (const id of ids) plays.set(wrestler(state.boutCards[id]).id, plays.get(wrestler(state.boutCards[id]).id) + 1);
    if (result.winnerId) {
      decided++;
      wins.set(wrestler(state.boutCards[result.winnerId]).id, wins.get(wrestler(state.boutCards[result.winnerId]).id) + 1);
      if (result.winnerId === chooser) chooserWins++;
    } else standOffs++;
  }
  const rates = ROSTER.map(item => ({id:item.id, name:item.name, rate:plays.get(item.id) ? wins.get(item.id) / plays.get(item.id) * players / 2 : 0}))
    .sort((a, b) => a.rate - b.rate);
  return {players, rules, bouts, rates, min:rates[0].rate, max:rates.at(-1).rate,
    chooserRate:decided ? chooserWins / decided : 0, standOffRate:standOffs / bouts};
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const bouts = Number(process.argv[2]) || 300000;
  const pct = value => (value * 100).toFixed(1) + '%';
  for (const [players, rules] of [[2, 'stats'], [2, 'full'], [4, 'full'], [8, 'full']]) {
    const run = simulate({players, rules, bouts});
    console.log(`\n${rules === 'stats' ? 'Stats only' : 'Full rules'} · ${players} players · ${bouts} bouts`);
    console.log(`  card win rate (two-player scale): ${pct(run.min)} to ${pct(run.max)}; chooser wins ${pct(run.chooserRate)} of decided bouts; stand-offs ${pct(run.standOffRate)}`);
    console.log('  ' + run.rates.map(row => `${row.name} ${pct(row.rate)}`).join(' · '));
  }
}
