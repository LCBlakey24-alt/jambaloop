// Deterministic rules smoke simulation, not a model of human strategy or latency.
import assert from 'node:assert/strict';
import {CIRCUIT_COLOURS, CIRCUIT_TURN_LIMIT, createGame, act, publicView} from '../colour-circuit-game.js';

function seeded(seed) {
  let value = seed >>> 0;
  return max => {
    value += 0x6D2B79F5;
    let mixed = value;
    mixed = Math.imul(mixed ^ mixed >>> 15, mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61);
    return Math.floor(((mixed ^ mixed >>> 14) >>> 0) / 4294967296 * max);
  };
}
const runs = Number(process.argv[2] ?? 200);
if (!Number.isInteger(runs) || runs < 1 || runs > 10000) throw new TypeError('Choose 1–10000 runs per player count.');
const report = [];
for (const count of [2, 4, 8]) {
  const turns = [];
  const endings = {};
  const winsBySeat = Array(count).fill(0);
  let starterWins = 0;
  let ties = 0;
  let recycleGames = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const randomInt = seeded(seed * 131 + count);
    let state = createGame({gameId:`balance-${count}-${seed}`, players:Array.from({length:count}, (_, index) => ({id:`p${index + 1}`, name:`Player ${index + 1}`}))}, {randomInt});
    const starter = state.currentPlayerId;
    let actions = 0;
    let recycled = false;
    while (state.phase === 'playing') {
      const own = publicView(state, state.currentPlayerId);
      const playable = own.hand.filter(card => card.legal);
      let request;
      if (playable.length) {
        const card = playable[randomInt(playable.length)];
        const counts = CIRCUIT_COLOURS.map(colour => ({id:colour.id, count:own.hand.filter(card => card.colour === colour.id).length}));
        // Randomise equal-frequency colour choices so the first palette colour
        // does not gain a systematic advantage in the simulation itself.
        const maximum = Math.max(...counts.map(colour => colour.count));
        const favourites = counts.filter(colour => colour.count === maximum);
        const colour = favourites[randomInt(favourites.length)].id;
        request = {type:'play', cardId:card.id, ...(['wild','draw4'].includes(card.kind) ? {colour} : {})};
      } else request = {type:own.canKeep ? 'keep' : 'draw'};
      const result = act(state, {role:'player',playerId:state.currentPlayerId}, {
        gameId:state.gameId, turnId:state.turnId, revision:state.revision,
        actionId:`action-${actions}`, ...request,
      }, {randomInt});
      assert.equal(result.ok, true, JSON.stringify(result.error));
      if (result.state.deck.length > state.deck.length) recycled = true;
      state = result.state;
      const all = [...state.deck, ...state.discard, ...state.players.flatMap(player => player.hand)];
      assert.equal(all.length, 104);
      assert.equal(new Set(all.map(card => card.id)).size, 104);
      assert.ok(++actions <= CIRCUIT_TURN_LIMIT * 2);
    }
    turns.push(state.completedTurns);
    endings[state.finishReason] = (endings[state.finishReason] ?? 0) + 1;
    if (state.winnerIds.includes(starter)) starterWins += 1 / state.winnerIds.length;
    for (const id of state.winnerIds) winsBySeat[Number(id.slice(1)) - 1] += 1 / state.winnerIds.length;
    if (state.winnerIds.length > 1) ties++;
    if (recycled) recycleGames++;
  }
  turns.sort((a, b) => a - b);
  const percentile = fraction => turns[Math.max(0, Math.ceil(turns.length * fraction) - 1)];
  report.push({players:count, games:runs, turns:{min:turns[0], median:percentile(.5), p90:percentile(.9), max:turns.at(-1), mean:Number((turns.reduce((sum, value) => sum + value, 0) / runs).toFixed(1))},
    endings, ties, recycledDrawPileGames:recycleGames, starterWinShare:Number((starterWins / runs).toFixed(3)),
    winShareBySeat:winsBySeat.map(wins => Number((wins / runs).toFixed(3)))});
}
console.log(JSON.stringify({method:'Seeded random legal play; choose a most-held colour, randomising equal counts. Not human balance or time estimates.', report}, null, 2));
