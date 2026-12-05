// Shared fixtures for the Relic Riot engine tests (rules version original-2026-12-02).
import assert from 'node:assert/strict';
import {act, cardView, createDeck, createGame, CHARACTERS} from '../relic-riot-game.js';

export const random = seed => {
  // Scramble the seed first: neighbouring seeds would otherwise open with similar numbers.
  let value = Math.imul(seed + 0x9e3779b9, 0x85ebca6b) >>> 0 || 1;
  return max => {
    value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
    return (value >>> 0) % max;
  };
};
export const roster = count => Array.from({length:count}, (_, index) => ({id:`p${index + 1}`, name:`Player ${index + 1}`}));
export const HERO_IDS = CHARACTERS.filter(item => item.side === 'heroes').map(item => item.id);
export const MONSTER_IDS = CHARACTERS.filter(item => item.side === 'monsters').map(item => item.id);
export const ALL_IDS = CHARACTERS.map(item => item.id);
/** A balanced cast for a table of `count`: heroes and monsters alternately. */
export const cast = count => Array.from({length:count}, (_, index) => (index % 2 ? MONSTER_IDS : HERO_IDS)[Math.floor(index / 2)]);

let sequence = 0;
export const command = (state, type, extra = {}) => ({gameId:state.gameId, turnId:state.turnId,
  revision:state.revision, actionId:`request-${++sequence}`, type, ...extra});
export const asPlayer = id => ({role:'player', playerId:id});
export const HOST = Object.freeze({role:'host'});

/** A game still in its pick phase. */
export const picking = (count, {mode = 'ffa', seed = 7, trialTable, gameId = 'relic-test'} = {}) =>
  createGame({gameId, players:roster(count), mode, trialTable}, {randomInt:random(seed)});

/** A dealt game in which player N has the Nth character asked for (the wishes must not clash). */
export function dealt(characters, {mode = 'ffa', seed = 7, trialTable} = {}) {
  const rng = random(seed);
  let state = createGame({gameId:'relic-test', players:roster(characters.length), mode, trialTable}, {randomInt:rng});
  characters.forEach((characterId, index) => {
    const result = act(state, asPlayer(`p${index + 1}`), command(state, 'pick', {characterId}), {randomInt:rng});
    assert.equal(result.ok, true, result.error?.message);
    state = result.state;
  });
  assert.equal(state.phase, 'playing');
  characters.forEach((characterId, index) => assert.equal(state.players.find(player => player.id === `p${index + 1}`).characterId, characterId));
  return state;
}

export const seat = (state, characterId) => state.players.find(player => player.characterId === characterId);
export const keyOf = id => cardView(id).key;

/** Gives a player exactly these cards (by card key) from their own deck; the rest become their draw pile. */
export function setHand(player, keys) {
  const pile = createDeck(player.characterId);
  player.hand = keys.map(key => {
    const index = pile.findIndex(id => keyOf(id) === key);
    assert.notEqual(index, -1, `${player.characterId} owns a ${key} card`);
    return pile.splice(index, 1)[0];
  });
  player.deck = pile;
  player.discard = [];
}

/**
 * A copy of the game with `characterId` on turn, holding `keys`, after the opening lap unless told otherwise.
 * Everybody is set to 10 health with no shield or guard so each test starts from the same plain position.
 */
export function stage(state, characterId, keys, {round = 2, health = 10} = {}) {
  const next = structuredClone(state);
  const player = seat(next, characterId);
  next.activeIndex = next.players.indexOf(player);
  next.currentPlayerId = player.id;
  if (next.mode === 'teams') next.sideSeats[player.side] = (next.activeIndex - 1 + next.players.length) % next.players.length;
  Object.assign(next, {round, cardsPlayed:0, playsRemaining:1, turnDamage:[], lapTurns:0});
  for (const other of next.players) if (!other.eliminated) Object.assign(other, {health, shield:0, guard:false});
  setHand(player, keys);
  return next;
}

export function attempt(state, type, extra = {}, {actor, randomInt = random(99), allowDisconnectedPass = false} = {}) {
  return act(state, actor ?? asPlayer(state.currentPlayerId), command(state, type, extra), {randomInt, allowDisconnectedPass});
}
export function move(state, type, extra, options) {
  const result = attempt(state, type, extra, options);
  assert.equal(result.ok, true, result.error?.message);
  return result.state;
}
/** The active player plays the first card in hand with this key. */
export function play(state, key, targetId, options) {
  const cardId = state.players[state.activeIndex].hand.find(id => keyOf(id) === key);
  assert.ok(cardId, `the active player holds a ${key} card`);
  return move(state, 'play', {cardId, ...(targetId ? {targetId} : {})}, options);
}
/** The TV host passes the active (absent) player's turn: the quiet way to move a test game along. */
export const pass = state => move(state, 'pass', {}, {actor:HOST, allowDisconnectedPass:true});
export const refused = (state, type, extra, options) => {
  const before = JSON.stringify(state);
  const result = attempt(state, type, extra, options);
  assert.equal(result.ok, false, 'the request is refused');
  assert.equal(result.state, state, 'a refused request returns the same state');
  assert.equal(JSON.stringify(state), before, 'a refused request changes nothing');
  return result.error.code;
};

/** The card (shared or named) that first carries an effect field, with a character who owns it. */
export function cardWith(field, {side} = {}) {
  for (const item of CHARACTERS) {
    if (side && item.side !== side) continue;
    for (const id of createDeck(item.id)) {
      const key = keyOf(id);
      const own = item.own.find(card => card.key === key);
      if (own && own[field]) return {characterId:item.id, key, card:own};
    }
  }
  throw new Error(`no card has ${field}`);
}
export const ownCard = (characterId, key) => CHARACTERS.find(item => item.id === characterId).own.find(card => card.key === key);
/** A character whose deck holds this shared card. */
export const ownerOf = key => CHARACTERS.find(item => item.mix[key] > 0).id;

export function invariants(state) {
  for (const player of state.players) {
    assert.deepEqual([...player.hand, ...player.deck, ...player.discard].sort(), createDeck(player.characterId).sort(), 'every card is in exactly one pile');
    assert.ok(player.health >= 0 && player.health <= player.maxHealth, 'health stays within its limits');
    assert.ok(player.shield >= 0 && player.shield <= 5, 'shield stays within its limits');
    assert.ok(player.hand.length <= 7, 'a hand never passes seven cards');
    assert.equal(player.eliminated, player.health === 0, 'a character is out exactly when their health is gone');
  }
  if (state.phase === 'playing') {
    const active = state.players[state.activeIndex];
    assert.equal(active.id, state.currentPlayerId);
    assert.equal(active.eliminated, false);
    assert.ok(state.cardsPlayed < 3 && state.playsRemaining > 0 && state.playsRemaining <= 3 - state.cardsPlayed);
    assert.ok(state.lapTurns < state.lapLength);
  }
}
