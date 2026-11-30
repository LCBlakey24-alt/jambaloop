/** Reproducible engineering probes, not predictions of human win rates. */
import assert from 'node:assert/strict';
import {act, createGame, publicView, HEROES} from '../relic-riot-game.js';

const samples = Number(process.argv[2] ?? 400);
if (!Number.isInteger(samples) || samples < 1 || samples > 10000) throw new Error('Choose 1–10000 matches per seat-count and policy.');
const random = seed => {
  let value = seed >>> 0 || 1;
  return max => {
    value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
    return (value >>> 0) % max;
  };
};
const percentile = (values, fraction) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) * fraction)];
const policies = ['random', 'tactical', 'defensive'];
const report = [];
for (const count of [2, 3, 4]) for (const [policyIndex, policy] of policies.entries()) {
  const metrics = {seats:count, policy, matches:samples, ties:0, stormFinishes:0, firstTurnKnockouts:0,
    heroes:Object.fromEntries(HEROES.map(hero => [hero.id, {starts:0, winCredit:0}])),
    openingSeats:Array.from({length:count}, () => 0), turns:[], rounds:[], actions:[], eliminationWaitTurns:[]};
  for (let sample = 1; sample <= samples; sample++) {
    const rulesRandom = random(count * 1000003 + sample * 6113 + policyIndex * 7919);
    const decisionRandom = random(count * 7919 + sample * 103 + policyIndex * 541);
    let state = createGame({gameId:`probe-${count}-${policyIndex}-${sample}`,
      players:Array.from({length:count}, (_, index) => ({id:`p${index}`, name:`Seat ${index + 1}`}))}, {randomInt:rulesRandom});
    let actionCount = 0;
    const knockedOutAt = new Map();
    for (const player of state.players) metrics.heroes[player.heroId].starts++;
    while (state.phase === 'playing' && actionCount < 240) {
      const view = publicView(state, state.currentPlayerId);
      const actor = view.players.find(player => player.id === state.currentPlayerId);
      const targets = view.players.filter(player => view.targetIds.includes(player.id));
      const choices = view.hand.flatMap(card => (card.requiresTarget ? targets : [null]).map(target => {
        const attack = target ? Math.min(target.health, Math.max(0, card.attack - target.shield),
          view.openingProtection ? Math.max(0, 2 - (state.turnDamage.find(item => item.playerId === target.id)?.damage ?? 0)) : 12) : 0;
        const healed = Math.min(card.heal, 12 - actor.health);
        const shield = card.shieldIfEmpty && actor.shield > 0 ? 0 : Math.min(card.shield, 5 - actor.shield);
        const score = policy === 'defensive'
          ? healed * 2 + shield * 1.5 + attack * 0.75 + card.draw * 0.7 + (view.cardsPlayed < 2 ? card.extraPlays * 1.2 : 0)
          : attack + healed + shield * 0.75 + card.draw * 0.65 + (view.cardsPlayed < 2 ? card.extraPlays * 1.2 : 0)
            + (target && attack >= target.health ? 4 : 0);
        return {card, target, score};
      }));
      const best = policy === 'random' ? choices : choices.filter(choice => choice.score === Math.max(...choices.map(item => item.score)));
      const selected = best[decisionRandom(best.length)];
      const outcome = act(state, {role:'player', playerId:state.currentPlayerId}, {
        gameId:state.gameId, turnId:state.turnId, revision:state.revision, actionId:`action-${actionCount}`,
        type:'play', cardId:selected.card.id, ...(selected.target ? {targetId:selected.target.id} : {}),
      }, {randomInt:rulesRandom});
      assert.equal(outcome.ok, true, outcome.error?.message);
      state = outcome.state;
      actionCount++;
      for (const player of state.players) if (player.eliminated && !knockedOutAt.has(player.id)) {
        knockedOutAt.set(player.id, state.turnNumber);
        if (player.turnsTaken === 0) metrics.firstTurnKnockouts++;
      }
    }
    assert.equal(state.phase, 'finished', `Game did not finish: ${state.gameId}`);
    assert.ok(state.round <= 20);
    metrics.ties += Number(state.winnerIds.length > 1);
    metrics.stormFinishes += Number(state.log.at(-2)?.type === 'storm');
    metrics.turns.push(state.turnNumber);
    metrics.rounds.push(state.round);
    metrics.actions.push(actionCount);
    for (const turn of knockedOutAt.values()) metrics.eliminationWaitTurns.push(state.turnNumber - turn);
    for (const winner of state.winnerIds) {
      const index = state.players.findIndex(player => player.id === winner);
      metrics.heroes[state.players[index].heroId].winCredit += 1 / state.winnerIds.length;
      metrics.openingSeats[index] += 1 / state.winnerIds.length;
    }
  }
  const summary = {
    seats:count, policy, matches:samples, ties:metrics.ties, stormFinishes:metrics.stormFinishes,
    knockoutsBeforeOwnFirstTurn:metrics.firstTurnKnockouts,
    turns:{median:percentile(metrics.turns, 0.5), p90:percentile(metrics.turns, 0.9), max:Math.max(...metrics.turns)},
    rounds:{median:percentile(metrics.rounds, 0.5), max:Math.max(...metrics.rounds)},
    actions:{median:percentile(metrics.actions, 0.5), max:Math.max(...metrics.actions)},
    eliminationWaitTurns:{median:percentile(metrics.eliminationWaitTurns, 0.5), p90:percentile(metrics.eliminationWaitTurns, 0.9), max:Math.max(...metrics.eliminationWaitTurns)},
    heroWinCredit: Object.fromEntries(Object.entries(metrics.heroes).map(([id, stats]) => [id,
      {appearances:stats.starts, shareOfOwnMatches:Number((stats.winCredit / stats.starts).toFixed(4))}])),
    openingSeatWinCredit:metrics.openingSeats.map(value => Number((value / samples).toFixed(4))),
  };
  report.push(summary);
}
console.log(JSON.stringify({note:'Seeded software-policy probes. Shared wins split one win credit. Not human-balance evidence.', report}, null, 2));
