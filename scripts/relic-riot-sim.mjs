/** Seeded Relic Riot simulations with a scripted player. Engineering probes, not predictions of human win rates. */
import assert from 'node:assert/strict';
import {act, createGame, movesFor, CHARACTERS} from '../relic-riot-game.js';

export const SECONDS_PER_TURN = 20;
export const random = seed => {
  let value = seed >>> 0 || 1;
  return max => {
    value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
    return (value >>> 0) % max;
  };
};
const percentile = (values, fraction) => values.length ? [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) * fraction)] : 0;

/** What one card is worth right now to a sensible but simple player. `aim` is 'leader', 'weakest' or 'any'. */
function value(state, me, card, target, friend, aim, sideIds) {
  let score = 0;
  const hitOn = (rival, amount, pierce) => {
    if (rival.guard) return 0.8;
    const blocked = pierce ? 0 : Math.min(rival.shield, amount);
    let through = amount - blocked;
    if (state.round === 1) {
      const already = state.turnDamage.find(item => item.playerId === rival.id)?.damage ?? 0;
      through = Math.max(0, Math.min(through, 2 - already, rival.health - state.table.openingFloor));
    }
    const damage = Math.min(rival.health, through);
    return damage + blocked * 0.5 + (damage >= rival.health ? 5 : 0);
  };
  if (target) {
    let shield = target.shield;
    if (card.breakShield) { score += shield * 0.6; shield = 0; }
    if (card.stealShield) { score += Math.min(shield, 5 - me.shield) * 0.7 + shield * 0.5; shield = 0; }
    if (card.hit) score += hitOn({...target, shield}, card.hit + (card.combo ? state.cardsPlayed : 0) + (card.hitPerShield ? me.shield : 0), card.pierce);
    if (card.discard) score += Math.min(card.discard, target.hand.length) * 0.6;
    const size = target.health + target.shield;
    score += aim === 'leader' ? size * 0.25 : aim === 'weakest' ? (17 - size) * 0.04 : 0;
  }
  if (card.hitSides) for (const id of sideIds) score += hitOn(state.players.find(item => item.id === id), card.hitSides, false);
  const heal = (who, amount) => Math.min(amount, who.maxHealth - who.health) * (who.health <= 6 ? 1.2 : 0.9);
  const shield = (who, amount) => Math.min(amount, 5 - who.shield) * 0.7;
  if (card.shield) score += shield(me, card.shield);
  if (card.shieldIfNone && me.shield === 0) score += 0.7;
  if (card.heal) score += heal(me, card.heal);
  if (card.friendHeal) score += heal(friend, card.friendHeal);
  if (card.friendShield) score += shield(friend, card.friendShield);
  if (card.teamHeal || card.teamShield) for (const other of state.players) {
    if (other.eliminated || (other !== me && (state.mode !== 'teams' || other.side !== me.side))) continue;
    if (card.teamHeal) score += heal(other, card.teamHeal);
    if (card.teamShield) score += shield(other, card.teamShield);
  }
  if (card.guard && !me.guard) score += 2.2;
  if (card.draw) score += Math.min(card.draw, 8 - me.hand.length) * 0.75;
  if (card.returnLast && me.discard.length) score += 1.5;
  return score;
}

/** The scripted player's move: Chain cards first while plays remain, otherwise the most useful card. */
export function chooseMove(state, rng, aim = state.mode === 'teams' ? 'weakest' : 'leader') {
  const me = state.players[state.activeIndex];
  const {hand, targetIds, friendIds, sideIds} = movesFor(state);
  const byId = id => state.players.find(item => item.id === id);
  let best = null;
  const chaining = state.cardsPlayed < 2 && hand.some(card => card.again);
  for (const card of hand) {
    if (chaining && !card.again) continue;
    const rival = Boolean(card.hit || card.stealShield || card.breakShield || card.discard);
    const friendly = Boolean(card.friendHeal || card.friendShield);
    for (const id of rival ? targetIds : friendly ? friendIds : [null]) {
      const other = id ? byId(id) : null;
      const score = value(state, me, card, rival ? other : null, friendly ? other : me, aim, sideIds) + rng(1000) / 5000
        + (aim === 'any' && rival ? rng(1000) / 100 : 0);
      if (!best || score > best.score) best = {score, cardId:card.id, targetId:id};
    }
  }
  return best;
}

/** Plays `games` seeded matches and returns the numbers the rules document quotes. */
export function simulate({mode = 'ffa', count = 4, games = 1000, seed = 1, aim, characters, table} = {}) {
  const stats = {turns:[], laps:[], firstOutWait:[], everyOutWait:[], stormFinishes:0, sharedWins:0, outBeforeFirstTurn:0,
    characters:Object.fromEntries(CHARACTERS.map(item => [item.id, {games:0, credit:0}])),
    seats:Array.from({length:count}, () => 0), sides:{heroes:0, monsters:0, draw:0}, firstSideWins:0, smallSide:{games:0, credit:0}};
  for (let game = 1; game <= games; game++) {
    const rules = random(seed * 1000003 + game * 6113 + count * 97 + (mode === 'teams' ? 7 : 0));
    const mind = random(seed * 7919 + game * 103 + count * 13);
    let state = createGame({gameId:`sim-${game}`, mode, pick:Boolean(characters), trialTable:table,
      players:Array.from({length:count}, (_, index) => ({id:`p${index}`, name:`Seat ${index + 1}`}))}, {randomInt:rules});
    if (characters) {
      // A character ID asks for that character; null asks for a surprise. The cards are dealt after the last choice.
      Array.from({length:count}, (_, index) => characters[index] ?? null).forEach((characterId, index) => {
        const result = act(state, {role:'player', playerId:`p${index}`}, {gameId:state.gameId, turnId:state.turnId, revision:state.revision,
          actionId:`pick-${index}`, type:'pick', characterId}, {randomInt:rules});
        assert.equal(result.ok, true, result.error?.message);
        state = result.state;
      });
    }
    const order = state.players.map(player => player.id);
    const outAt = new Map();
    let actions = 0;
    while (state.phase === 'playing') {
      assert.ok(++actions < 2000, 'a game always ends');
      const move = chooseMove(state, mind, aim);
      const result = act(state, {role:'player', playerId:state.currentPlayerId}, {gameId:state.gameId, turnId:state.turnId, revision:state.revision,
        actionId:`a${actions}`, type:'play', cardId:move.cardId, ...(move.targetId ? {targetId:move.targetId} : {})}, {randomInt:rules});
      assert.equal(result.ok, true, result.error?.message);
      state = result.state;
      for (const player of state.players) if (player.eliminated && !outAt.has(player.id)) {
        outAt.set(player.id, state.turnNumber);
        if (player.turnsTaken === 0) stats.outBeforeFirstTurn++;
      }
    }
    stats.turns.push(state.turnNumber);
    stats.laps.push(state.round);
    const waits = [...outAt.values()].map(turn => state.turnNumber - turn);
    stats.firstOutWait.push(waits.length ? Math.max(...waits) : 0);
    stats.everyOutWait.push(...waits);
    stats.stormFinishes += Number(state.log.at(-2)?.type === 'storm');
    const winners = new Set(state.winnerIds);
    if (mode === 'teams') {
      stats.sides[state.winningSide ?? 'draw']++;
      stats.firstSideWins += state.winningSide === state.players[0].side ? 1 : state.winningSide ? 0 : 0.5;
      const heroes = state.players.filter(player => player.side === 'heroes').length, monsters = count - heroes;
      if (heroes !== monsters) {
        stats.smallSide.games++;
        stats.smallSide.credit += state.winningSide === (heroes < monsters ? 'heroes' : 'monsters') ? 1 : state.winningSide ? 0 : 0.5;
      }
    } else stats.sharedWins += Number(winners.size > 1);
    for (const player of state.players) {
      const entry = stats.characters[player.characterId];
      entry.games++;
      const credit = !winners.has(player.id) ? 0 : mode === 'teams' ? (state.winningSide ? 1 : 0.5) : 1 / winners.size;
      entry.credit += credit;
      stats.seats[order.indexOf(player.id)] += credit;
    }
  }
  const even = mode === 'teams' ? 0.5 : 1 / count;
  return {
    mode, count, games, even,
    turns:{median:percentile(stats.turns, 0.5), p90:percentile(stats.turns, 0.9), max:Math.max(...stats.turns)},
    minutes:{median:percentile(stats.turns, 0.5) * SECONDS_PER_TURN / 60, p90:percentile(stats.turns, 0.9) * SECONDS_PER_TURN / 60},
    laps:{median:percentile(stats.laps, 0.5), max:Math.max(...stats.laps)},
    firstOutWait:{median:percentile(stats.firstOutWait, 0.5), p90:percentile(stats.firstOutWait, 0.9)},
    everyOutWait:{median:percentile(stats.everyOutWait, 0.5), p90:percentile(stats.everyOutWait, 0.9)},
    stormFinishes:stats.stormFinishes / games, sharedWins:stats.sharedWins / games, outBeforeFirstTurn:stats.outBeforeFirstTurn,
    characters:Object.fromEntries(Object.entries(stats.characters).map(([id, entry]) => [id, {games:entry.games, rate:entry.games ? entry.credit / entry.games : even}])),
    seats:stats.seats.map(credit => credit / games),
    sides:{heroes:(stats.sides.heroes + stats.sides.draw / 2) / games, draws:stats.sides.draw / games},
    firstSide:stats.firstSideWins / games, smallSide:stats.smallSide.games ? stats.smallSide.credit / stats.smallSide.games : null,
  };
}
