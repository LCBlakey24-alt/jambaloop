// Turnbuckle Tussle · Main Event: the simple strategies the balance simulation plays (scripts/main-event-sim.mjs) and
// the room's computer players use (computer-room.js), so a bot plays exactly as the simulation measured.
// Each reads only what every viewer may see (hit points, momentum, who last hit whom) plus the active wrestler's own
// legal moves. `rng` is {random, int, pick}; see rngFrom.
import {legalTargets, moveOptions, playerById} from './main-event-game.js';

export const STRATEGIES = Object.freeze(['random', 'greedy', 'saver', 'avenger']);

/** Wrap a plain random() function as the {random, int, pick} the strategies take. */
export function rngFrom(random) {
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
export function react(rng) {
  const roll = rng.random();
  if (roll < 0.5) return {reaction:'brace'};
  if (roll < 0.8) return {reaction:'counter', cls:rng.pick(['strike', 'grapple', 'aerial'])};
  return {reaction:'none'};
}

