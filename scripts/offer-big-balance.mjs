/**
 * The Night Broker with a big room (19 December 2026, docs/BIG_GROUPS_CARD_TABLES_2026-12-19.md): seeded games of
 * the real engine with 30 players in teams. Checks that turn order (which team plays first) and team size do not
 * tilt who wins, and estimates the length. One scripted strategy, not a prediction of how people play.
 *
 *   node scripts/offer-big-balance.mjs [games] [players] [teams] [size]
 *
 * The scripted team takes the Broker's offer once it reaches 90% of the unopened average, the locker holder picks
 * and opens at random, and every tipster answers each round at random. Minutes assume 6 seconds a pick or open,
 * 25 seconds for a team vote, 15 seconds when the room is asked and 12 seconds for the staged reveal.
 */
import {act, createGame, ranks, REVEAL_STEP_MS, teamHand, tick} from '../offer-game.js';

const games = Number(process.argv[2] ?? 300);
const playerCount = Number(process.argv[3] ?? 30);
const teamCount = Number(process.argv[4] ?? 3);
const size = process.argv[5] ?? 'full';

function seeded(seed) {
  let value = seed >>> 0;
  return max => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value % max; };
}
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const p90 = values => [...values].sort((a, b) => a - b)[Math.floor(values.length * 0.9)];

const firstByPosition = Array(teamCount).fill(0);
const winByPosition = Array(teamCount).fill(0);
const resultByPosition = Array.from({length:teamCount}, () => []);
const personWins = new Map();
const bySize = new Map();
const minutes = [];
for (let game = 0; game < games; game++) {
  const randomInt = seeded(20261219 + game * 7919);
  const players = Array.from({length:playerCount}, (_, index) => ({id:'p' + (index + 1), name:'Player ' + (index + 1)}));
  let state = createGame({gameId:'big-' + game, players, rules:{size, format:'teams', teams:teamCount, spot:false}},
    {randomInt, seed:'big-offer-seed-' + String(game).padStart(6, '0'), now:1_000_000});
  let now = 1_000_000, counter = 0, seconds = 0;
  const run = (playerId, type, extra = {}) => {
    const result = act(state, playerId ? {role:'player', playerId} : {role:'host'}, {gameId:state.gameId, turnId:state.turnId,
      revision:state.revision, actionId:'a' + (++counter), type, ...extra}, {randomInt, now});
    if (!result.ok) throw new Error(type + ': ' + result.error.message);
    state = result.state;
  };
  const order = [];
  while (state.phase !== 'finished') {
    if (state.phase === 'turn-result') { run(null, 'advance'); continue; }
    const turn = state.turn;
    const team = state.teams.find(entry => entry.id === turn.contestant.slice(2));
    if (!order.includes(team.id)) order.push(team.id);
    const holder = () => teamHand(state);
    if (turn.stage === 'pick') { run(holder(), 'pick', {locker:randomInt(turn.lockers.length)}); seconds += 6; continue; }
    if (turn.stage === 'open') {
      if (turn.askedRound < turn.round) {
        run(holder(), 'ask'); seconds += 15;
        for (const id of Object.keys(state.turn.leans)) if (state.turn.stage === 'ask') run(id, 'claim', {band:['low', 'middle', 'high', 'none'][randomInt(4)], round:state.turn.ask.round});
        continue;
      }
      const sealed = turn.lockers.map((_, index) => index).filter(index => index !== turn.own && !turn.opened.includes(index));
      run(holder(), 'open', {locker:sealed[randomInt(sealed.length)]}); seconds += 6; continue;
    }
    if (turn.stage === 'offer' || turn.stage === 'final') {
      const unopened = turn.lockers.filter((_, index) => !turn.opened.includes(index));
      const average = unopened.reduce((sum, value) => sum + value, 0) / unopened.length;
      const choice = turn.stage === 'final' ? 'keep' : turn.offers.at(-1) >= average * 0.9 ? 'take' : 'play';
      for (const id of team.members) if (state.turn?.stage === turn.stage && state.turn.offers.length === turn.offers.length) {
        run(id, 'vote', {choice, offerNumber:turn.offers.length, stage:turn.stage});
      }
      seconds += 25; continue;
    }
    if (turn.stage === 'reveal') { now += REVEAL_STEP_MS * 3; tick(state, {now}); seconds += 12; continue; }
    if (turn.stage === 'done') { run(null, 'advance'); continue; }
    throw new Error('unexpected stage ' + turn.stage);
  }
  minutes.push(seconds / 60);
  const places = ranks(state);
  const results = order.map(id => state.results[state.played.find(key => key.slice(2) === id)].result);
  const best = Math.max(...results);
  results.forEach((result, position) => {
    resultByPosition[position].push(result);
    if (result === best) firstByPosition[position] += 1 / results.filter(value => value === best).length;
  });
  for (const [id, place] of places) {
    const team = state.teams.find(entry => entry.members.includes(id));
    const position = order.indexOf(team.id);
    if (place === 1) { winByPosition[position] += 1; personWins.set(id, (personWins.get(id) ?? 0) + 1); }
    const row = bySize.get(team.members.length) ?? {people:0, wins:0};
    row.people += 1; row.wins += place === 1 ? 1 : 0;
    bySize.set(team.members.length, row);
  }
}
const pct = value => (value * 100).toFixed(1) + '%';
console.log(`The Night Broker · ${games} games · ${playerCount} players · ${teamCount} teams · ${size} hall`);
console.log(`Minutes (median / 90th): ${median(minutes).toFixed(1)} / ${p90(minutes).toFixed(1)}`);
console.log('Best team result by turn position (even ' + pct(1 / teamCount) + '): ' + firstByPosition.map(value => pct(value / games)).join(' · '));
console.log('Median team result by turn position: ' + resultByPosition.map(values => median(values)).join(' · '));
console.log('A player finishes first, by team size: ' + [...bySize].sort(([a], [b]) => a - b).map(([teamSize, row]) => `${teamSize} a team: ${pct(row.wins / row.people)}`).join(' · '));
