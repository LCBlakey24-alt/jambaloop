// Bank seat fairness and length check (big groups, 19 December 2026).
// node scripts/bank-balance.mjs [games per table size] [seat counts, comma separated]
// Plays the real engine (bank-game.js) with seeded shuffles and a sensible table strategy:
// change a middling or Joker starter, guess away from the middle, bank a run of three or more
// (or at the final banking total), and always bank when the next guess would lock Bank.
// Reports how often each seat wins, how many turns and card choices a game takes, and an
// estimated duration at 5 seconds a card choice and 6 seconds between turns. Rules checks only,
// not a playtest.
import {act, createDeck, createGame, publicView, shuffleDeck} from '../bank-game.js';

const games = Number(process.argv[2] ?? 2000);
const sizes = (process.argv[3] ?? '2,4,6,8,10,12').split(',').map(Number);
const target = Number(process.env.BANK_TARGET ?? 20);
const jokerCount = Number(process.env.BANK_JOKERS ?? 2);

function mulberry(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6D2B79F5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function choose(view) {
  const card = view.currentCard;
  if (view.phase === 'opening') {
    if (card.suit === 'joker' || (card.rank >= 5 && card.rank <= 9)) return {type:'replace'};
    return {type:'keep'};
  }
  const actions = view.availableActions;
  const total = view.bank + view.run;
  if (actions.includes('bank') && (view.run >= 3 || total === view.lastBankTotal)) return {type:'bank'};
  return {type:'predict', direction:card.rank < 7 ? 'higher' : card.rank > 7 ? 'lower' : (view.turnNumber % 2 ? 'higher' : 'lower')};
}

function percentile(values, share) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];
}

for (const seats of sizes) {
  const wins = Array(seats).fill(0);
  const turns = [], choices = [], minutes = [];
  for (let game = 0; game < games; game++) {
    const random = mulberry(seats * 1_000_003 + game);
    const randomInt = max => Math.floor(random() * max);
    const deckFactory = ({jokerCount:count}) => shuffleDeck(createDeck({jokerCount:count}), randomInt);
    const players = Array.from({length:seats}, (_, index) => ({id:'s' + index, name:'Seat ' + (index + 1)}));
    let state = createGame({gameId:'sim-' + game, players, target, jokerCount}, {deckFactory});
    let actionCount = 0, picks = 0;
    while (state.phase !== 'finished') {
      const view = publicView(state, state.currentPlayerId);
      const base = {gameId:state.gameId, turnId:state.turnId, revision:state.revision, actionId:'a' + actionCount++};
      let result;
      if (state.phase === 'turn-result') result = act(state, {role:'host'}, {...base, type:'advance'}, {deckFactory});
      else {
        picks++;
        result = act(state, {role:'player', playerId:state.currentPlayerId}, {...base, ...choose(view)}, {deckFactory});
      }
      if (!result.ok) throw new Error(result.error.message);
      state = result.state;
      if (state.turnNumber > 5000) throw new Error('Runaway game');
    }
    wins[state.players.findIndex(player => player.id === state.winnerId)]++;
    turns.push(state.turnNumber);
    choices.push(picks);
    minutes.push((picks * 5 + (state.turnNumber - 1) * 6) / 60);
  }
  const share = wins.map(count => (count / games * 100).toFixed(1) + '%');
  const fair = 100 / seats;
  const spread = Math.max(...wins.map(count => Math.abs(count / games * 100 - fair))).toFixed(1);
  console.log(`${seats} seats · target ${target} · ${jokerCount} Jokers · ${games} games`);
  console.log(`  turns median ${percentile(turns, 0.5)}, p90 ${percentile(turns, 0.9)} · card choices median ${percentile(choices, 0.5)}`
    + ` · est. minutes median ${percentile(minutes, 0.5).toFixed(1)}, p90 ${percentile(minutes, 0.9).toFixed(1)}`);
  console.log(`  wins by seat ${share.join(' ')} (fair ${fair.toFixed(1)}%, largest gap ${spread} points)`);
}
