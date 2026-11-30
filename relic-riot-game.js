/**
 * Relic Riot's original, authoritative card-battle rules.
 * Private engine state must never be sent to a browser; use publicView().
 * The room adapter authenticates actors and supplies node:crypto.randomInt.
 */

const TOKEN = /^[A-Za-z0-9._:-]{1,96}$/;
const RECEIPT_LIMIT = 128;
const LOG_LIMIT = 8;
const HEALTH = 12;
const SHIELD_LIMIT = 5;
const HAND_LIMIT = 7;
const PLAY_LIMIT = 3;
const STORM_START = 9;
const copy = value => structuredClone(value);

export const HEROES = Object.freeze([
  Object.freeze({id:'lantern', name:'Luma Reed', title:'Lantern Scout', colour:'#f8c66a', symbol:'lantern',
    description:'A fearless bog explorer whose lantern packs a bright little punch.',
    signature:'Lantern Lunge', signatureDescription:'Deal 4 damage to one rival.', attack:4, shield:0, heal:0, draw:0}),
  Object.freeze({id:'brass', name:'Bramble-8', title:'Brass Gardener', colour:'#8edcb1', symbol:'sprout',
    description:'A cheerful garden automaton who grows protection while causing a little chaos.',
    signature:'Hedge Hammer', signatureDescription:'Deal 3 damage to one rival. If you have no shield, gain 1.', attack:3, shield:1, shieldIfEmpty:true, heal:0, draw:0}),
  Object.freeze({id:'cloud', name:'Nimbus Nell', title:'Cloud Shepherd', colour:'#91c9ff', symbol:'cloud',
    description:'A skyward wanderer who finds a soft landing in the middle of every scuffle.',
    signature:'Cloud Cushion', signatureDescription:'Deal 3 damage to one rival and recover 1 health.', attack:3, shield:0, heal:1, draw:0}),
  Object.freeze({id:'spore', name:'Mox Cap', title:'Mushroom Courier', colour:'#ef9ed6', symbol:'mushroom',
    description:'A speedy forest courier with one more surprise tucked inside every parcel.',
    signature:'Parcel Pounce', signatureDescription:'Deal 1 damage to one rival, draw 2 cards, then you may play another. At most 3 cards this turn.', attack:1, shield:0, heal:0, draw:2, extraPlays:1}),
]);

export const CARD_TYPES = Object.freeze({
  rattle:Object.freeze({label:'Relic Rattle', description:'Deal 3 damage to one rival.', icon:'swords', count:7, attack:3}),
  ward:Object.freeze({label:'Pocket Ward', description:'Gain 2 shield, up to 5. Shield stays until it blocks damage.', icon:'shield', count:3, shield:2}),
  mend:Object.freeze({label:'Campfire Snack', description:'Recover 2 health, up to 12.', icon:'heart', count:3, heal:2}),
  idea:Object.freeze({label:'Bright Idea', description:'Draw 1 card, then you may play another. At most 3 cards this turn.', icon:'sparkles', count:3, draw:1, extraPlays:1}),
  jab:Object.freeze({label:'Quick Jab', description:'Deal 1 damage to one rival, then you may play another. At most 3 cards this turn.', icon:'zap', count:4, attack:1, extraPlays:1}),
  signature:Object.freeze({label:'Hero trick', description:'Your hero’s own trick.', icon:'star', count:4}),
});

const heroFor = id => HEROES.find(hero => hero.id === id);

function publicHero(id) {
  const hero = heroFor(id);
  return {id:hero.id, name:hero.name, title:hero.title, colour:hero.colour, symbol:hero.symbol,
    description:hero.description, signature:hero.signature, signatureDescription:hero.signatureDescription};
}

function cardView(card) {
  const base = CARD_TYPES[card.type];
  const hero = heroFor(card.heroId);
  const effect = card.type === 'signature' ? hero : base;
  return {id:card.id, type:card.type,
    label:card.type === 'signature' ? hero.signature : base.label,
    description:card.type === 'signature' ? hero.signatureDescription : base.description,
    icon:base.icon, attack:effect.attack ?? 0, shield:effect.shield ?? 0, heal:effect.heal ?? 0,
    draw:effect.draw ?? 0, extraPlays:effect.extraPlays ?? 0, shieldIfEmpty:effect.shieldIfEmpty === true,
    requiresTarget:(effect.attack ?? 0) > 0};
}

/** Every hero has 24 unique cards: 20 common cards and four original hero tricks. */
export function createDeck(heroId) {
  if (!heroFor(heroId)) throw new TypeError('Choose one of Relic Riot’s four heroes.');
  return Object.entries(CARD_TYPES).flatMap(([type, card]) => Array.from({length:card.count}, (_, index) => ({
    id:`${heroId}-${type}-${index + 1}`, type, heroId,
  })));
}

function shuffle(items, randomInt) {
  if (typeof randomInt !== 'function') throw new TypeError('Supply a trusted randomInt(maxExclusive) function.');
  const result = copy(items);
  for (let index = result.length - 1; index > 0; index--) {
    const other = randomInt(index + 1);
    if (!Number.isInteger(other) || other < 0 || other > index) throw new RangeError('randomInt returned an invalid index.');
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function drawCards(player, count, randomInt) {
  let drawn = 0;
  while (drawn < count && player.hand.length < HAND_LIMIT) {
    if (!player.deck.length) {
      if (!player.discard.length) break;
      player.deck = shuffle(player.discard, randomInt);
      player.discard = [];
    }
    player.hand.push(player.deck.shift());
    drawn++;
  }
  return drawn;
}

function addEvent(state, event) {
  const entry = {...event, id:`${state.gameId}:event:${++state.eventNumber}`, round:state.round,
    turnNumber:state.turnNumber};
  state.latestEvent = entry;
  state.log.push(entry);
  if (state.log.length > LOG_LIMIT) state.log.splice(0, state.log.length - LOG_LIMIT);
}

function beginTurn(state, randomInt) {
  const player = state.players[state.activeIndex];
  state.currentPlayerId = player.id;
  state.turnNumber++;
  state.turnId = `${state.gameId}:${state.turnNumber}`;
  state.cardsPlayed = 0;
  state.playsRemaining = 1;
  state.turnDamage = [];
  drawCards(player, 1, randomInt);
}

export function createGame({gameId, players} = {}, {randomInt} = {}) {
  if (typeof gameId !== 'string' || !TOKEN.test(gameId)) throw new TypeError('Supply a fresh, non-secret game ID.');
  if (!Array.isArray(players) || players.length < 2 || players.length > 4) throw new TypeError('Relic Riot supports 2–4 players.');
  const seen = new Set();
  const roster = players.map(player => {
    if (!player || typeof player.id !== 'string' || !TOKEN.test(player.id) || seen.has(player.id)
      || typeof player.name !== 'string' || !player.name.trim() || player.name.length > 60) {
      throw new TypeError('Players need unique public IDs and names of 1–60 characters.');
    }
    seen.add(player.id);
    return {id:player.id, name:player.name.trim()};
  });
  const heroIds = shuffle(HEROES.map(hero => hero.id), randomInt);
  const assigned = shuffle(roster, randomInt).map((player, index) => ({
    ...player, heroId:heroIds[index], health:HEALTH, maxHealth:HEALTH, shield:0,
    hand:[], deck:shuffle(createDeck(heroIds[index]), randomInt), discard:[],
    eliminated:false, eliminatedRound:null, rank:null, turnsTaken:0,
  }));
  // A visible duel-only starting buffer offsets having the second turn.
  if (assigned.length === 2) assigned[1].shield = 1;
  for (const player of assigned) drawCards(player, 3, randomInt);
  const state = {
    schemaVersion:1, rulesVersion:'original-2026-11-30', gameId, phase:'playing', revision:0,
    players:assigned, activeIndex:0, currentPlayerId:assigned[0].id, turnNumber:0, turnId:'', round:1,
    cardsPlayed:0, playsRemaining:1, turnDamage:[], winnerIds:[], finishReason:null,
    receipts:[], log:[], latestEvent:null, eventNumber:0,
  };
  beginTurn(state, randomInt);
  addEvent(state, {type:'started', playerId:state.currentPlayerId,
    message:`${assigned[0].name} begins. Opening-lap damage is limited to 2 per rival each turn.`});
  return state;
}

const living = state => state.players.filter(player => !player.eliminated);

function eliminate(state, candidates) {
  const knockedOut = candidates.filter(player => !player.eliminated && player.health <= 0);
  if (!knockedOut.length) return [];
  const rank = living(state).length - knockedOut.length + 1;
  for (const player of knockedOut) {
    player.health = 0;
    player.shield = 0;
    player.eliminated = true;
    player.eliminatedRound = state.round;
    player.rank = rank;
  }
  return knockedOut.map(player => player.id);
}

function finish(state, winnerIds, reason) {
  state.phase = 'finished';
  state.winnerIds = [...winnerIds];
  state.finishReason = reason;
  state.playsRemaining = 0;
  for (const player of state.players) if (winnerIds.includes(player.id)) player.rank = 1;
  const names = state.players.filter(player => winnerIds.includes(player.id)).map(player => player.name);
  addEvent(state, {type:'finished', winnerIds:[...winnerIds], reason,
    message:winnerIds.length === 1 ? `${names[0]} wins Relic Riot!`
      : `${names.join(' and ')} share the win after the final storm.`});
}

function finishIfOneRemains(state) {
  const survivors = living(state);
  if (survivors.length !== 1) return false;
  finish(state, [survivors[0].id], 'last-standing');
  return true;
}

function storm(state) {
  if (state.round < STORM_START) return;
  const damage = state.round - STORM_START + 1;
  const survivors = living(state);
  const effects = survivors.map(player => {
    const lost = Math.min(damage, player.health);
    player.health -= lost;
    return {playerId:player.id, damage:lost};
  });
  const eliminatedIds = eliminate(state, survivors);
  addEvent(state, {type:'storm', damage, effects, eliminatedIds,
    message:`The round ${state.round} storm deals ${damage} damage to every remaining hero. Shield cannot stop it.`});
  if (!living(state).length) finish(state, survivors.map(player => player.id), 'storm-draw');
  else finishIfOneRemains(state);
}

function endTurn(state, randomInt) {
  state.players[state.activeIndex].turnsTaken++;
  if (finishIfOneRemains(state)) return;
  for (let steps = 0; steps < state.players.length; steps++) {
    state.activeIndex = (state.activeIndex + 1) % state.players.length;
    if (state.activeIndex === 0) {
      state.round++;
      storm(state);
      if (state.phase === 'finished') return;
    }
    if (!state.players[state.activeIndex].eliminated) {
      beginTurn(state, randomInt);
      return;
    }
  }
  throw new Error('No active hero remained.');
}

function reject(state, code, message) {
  return {ok:false, state, duplicate:false, error:{code, message}};
}

const fingerprint = command => JSON.stringify([command.gameId, command.turnId, command.revision,
  command.type, command.cardId ?? null, command.targetId ?? null]);

/** Mutations are immutable and authenticated by the adapter, never a body-supplied actor. */
export function act(state, trustedActor, command, {randomInt, allowDisconnectedPass = false} = {}) {
  const actorKey = trustedActor?.role === 'host' ? 'host'
    : trustedActor?.role === 'player' && state.players.some(player => player.id === trustedActor.playerId)
      ? 'player:' + trustedActor.playerId : null;
  if (!actorKey) return reject(state, 'FORBIDDEN', 'Join this game before taking an action.');
  if (!command || typeof command.actionId !== 'string' || !TOKEN.test(command.actionId)) {
    return reject(state, 'INVALID_ACTION', 'Supply a valid action ID.');
  }
  const receiptKey = JSON.stringify([actorKey, command.actionId]);
  const signature = fingerprint(command);
  const previous = state.receipts.find(receipt => receipt.key === receiptKey);
  if (previous) return previous.signature === signature
    ? {ok:true, state, duplicate:true, event:copy(previous.event)}
    : reject(state, 'ACTION_ID_REUSED', 'This action ID was already used for a different request.');
  if (command.gameId !== state.gameId || command.turnId !== state.turnId || command.revision !== state.revision) {
    return reject(state, 'STALE_ACTION', 'This game or turn has moved on. Refresh your controller.');
  }
  if (state.phase !== 'playing') return reject(state, 'GAME_FINISHED', 'This Relic Riot game has finished.');
  if (!['play', 'end', 'pass'].includes(command.type)) return reject(state, 'INVALID_ACTION', 'Choose a card or finish your chain.');
  if (command.type === 'pass') {
    if (trustedActor.role !== 'host') return reject(state, 'FORBIDDEN', 'Only the TV host can pass a disconnected turn.');
    if (!allowDisconnectedPass) return reject(state, 'PLAYER_CONNECTED', 'Wait for the active phone to reconnect before passing.');
  } else if (trustedActor.role !== 'player' || trustedActor.playerId !== state.currentPlayerId) {
    return reject(state, 'NOT_YOUR_TURN', 'Wait for your turn.');
  }
  const player = state.players[state.activeIndex];
  if (command.type === 'end' && state.cardsPlayed < 1) return reject(state, 'PLAY_REQUIRED', 'Play one card before finishing your chain.');
  let card;
  let effect;
  if (command.type === 'play') {
    card = player.hand.find(item => item.id === command.cardId);
    if (!card) return reject(state, 'CARD_UNAVAILABLE', 'Choose a card from your own hand.');
    if (state.cardsPlayed >= PLAY_LIMIT || state.playsRemaining < 1) return reject(state, 'PLAY_LIMIT', 'Your three-card limit has been reached.');
    effect = cardView(card);
    if (effect.requiresTarget) {
      if (!state.players.some(target => target.id === command.targetId && target.id !== player.id && !target.eliminated)) {
        return reject(state, 'INVALID_TARGET', 'Choose a rival who is still playing.');
      }
    } else if (command.targetId != null) return reject(state, 'INVALID_TARGET', 'This card helps your own hero; it does not need a target.');
  }
  const next = copy(state);
  const current = next.players[next.activeIndex];
  try {
    if (command.type === 'pass' || command.type === 'end') {
      addEvent(next, {type:command.type === 'pass' ? 'passed' : 'ended', playerId:current.id,
        reason:command.type === 'pass' ? 'disconnected' : 'chain-ended',
        message:command.type === 'pass' ? `${current.name}’s disconnected turn was passed by the TV host.`
          : `${current.name} finishes their chain.`});
      endTurn(next, randomInt);
    } else {
      current.hand.splice(current.hand.findIndex(item => item.id === card.id), 1);
      next.cardsPlayed++;
      next.playsRemaining = Math.min(PLAY_LIMIT - next.cardsPlayed,
        next.playsRemaining - 1 + effect.extraPlays);
      const effects = [];
      let eliminatedIds = [];
      if (effect.attack) {
        const target = next.players.find(item => item.id === command.targetId);
        const blocked = Math.min(target.shield, effect.attack);
        target.shield -= blocked;
        const damageRecord = next.turnDamage.find(item => item.playerId === target.id);
        const openingAllowance = next.round === 1 ? Math.max(0, 2 - (damageRecord?.damage ?? 0)) : HEALTH;
        const allowedDamage = Math.min(effect.attack - blocked, openingAllowance);
        const damage = Math.min(target.health, allowedDamage);
        target.health -= damage;
        if (damageRecord) damageRecord.damage += damage;
        else next.turnDamage.push({playerId:target.id, damage});
        effects.push({playerId:target.id, damage, blocked, openingPrevented:effect.attack - blocked - allowedDamage});
        eliminatedIds = eliminate(next, [target]);
      }
      const shieldGained = effect.shieldIfEmpty && current.shield > 0 ? 0 : Math.min(effect.shield, SHIELD_LIMIT - current.shield);
      const healed = Math.min(effect.heal, HEALTH - current.health);
      current.shield += shieldGained;
      current.health += healed;
      // The card being resolved is not in the discard pile yet, so it cannot draw itself.
      const drawn = drawCards(current, effect.draw, randomInt);
      if (shieldGained || healed || drawn) effects.push({playerId:current.id, shieldGained, healed, drawn});
      current.discard.push(copy(card));
      addEvent(next, {type:'played', playerId:current.id, card:effect, targetId:command.targetId ?? null,
        effects, eliminatedIds, message:`${current.name} plays ${effect.label}${command.targetId
          ? ' against ' + next.players.find(item => item.id === command.targetId).name : ''}.`});
      if (!finishIfOneRemains(next) && (next.playsRemaining < 1 || next.cardsPlayed >= PLAY_LIMIT || !current.hand.length)) {
        endTurn(next, randomInt);
      }
    }
  } catch {
    return reject(state, 'DECK_UNAVAILABLE', 'The next draw could not be prepared. Try again when the host is ready.');
  }
  next.revision++;
  next.receipts.push({key:receiptKey, signature, event:copy(next.latestEvent)});
  if (next.receipts.length > RECEIPT_LIMIT) next.receipts.splice(0, next.receipts.length - RECEIPT_LIMIT);
  return {ok:true, state:next, duplicate:false, event:copy(next.latestEvent)};
}

/** A detached whitelist projection; no opponent hand, draw order, or action receipt is exposed. */
export function publicView(state, viewerId = null) {
  const owner = state.players.find(player => player.id === viewerId);
  const active = state.phase === 'playing' && owner?.id === state.currentPlayerId && !owner.eliminated;
  const players = state.players.map(player => ({
    id:player.id, name:player.name, heroId:player.heroId, hero:publicHero(player.heroId),
    health:player.health, maxHealth:HEALTH, shield:player.shield, handCount:player.hand.length,
    deckCount:player.deck.length, discardCount:player.discard.length,
    eliminated:player.eliminated, eliminatedRound:player.eliminatedRound, rank:player.rank,
  }));
  return {
    schemaVersion:state.schemaVersion, rulesVersion:state.rulesVersion,
    gameId:state.gameId, turnId:state.turnId, revision:state.revision, turnNumber:state.turnNumber,
    phase:state.phase, currentPlayerId:state.currentPlayerId, round:state.round,
    players, hand:owner ? owner.hand.map(cardView) : [],
    legalCardIds:active ? owner.hand.map(card => card.id) : [],
    targetIds:active ? players.filter(player => !player.eliminated && player.id !== viewerId).map(player => player.id) : [],
    canEnd:Boolean(active && state.cardsPlayed > 0),
    cardsPlayed:state.cardsPlayed, playsRemaining:state.playsRemaining,
    maxPlays:PLAY_LIMIT, maxHealth:HEALTH, maxShield:SHIELD_LIMIT, handLimit:HAND_LIMIT,
    openingProtection:state.phase === 'playing' && state.round === 1,
    openingDamageLimit:2, stormStartsRound:STORM_START,
    stormDamage:Math.max(0, state.round - STORM_START + 1),
    nextStormDamage:Math.max(0, state.round - STORM_START + 2),
    winnerIds:[...state.winnerIds], finishReason:state.finishReason,
    results:state.phase === 'finished' ? players.map(player => ({id:player.id, name:player.name,
      rank:player.rank, health:player.health, shield:player.shield, eliminated:player.eliminated,
      heroId:player.heroId, handCount:player.handCount})).sort((a, b) => a.rank - b.rank) : [],
    latestEvent:copy(state.latestEvent), log:copy(state.log),
  };
}
