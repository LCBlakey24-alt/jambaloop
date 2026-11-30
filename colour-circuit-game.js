/**
 * Colour Circuit: an original matching-card table for 2–8 players.
 * All hands, future draws and action receipts are private server state.
 * Send only publicView() to a browser. Rules are documented independently in
 * docs/COLOUR_CIRCUIT_RULES_2026-11-30.md.
 */

export const CIRCUIT_COLOURS = Object.freeze([
  Object.freeze({id:'coral', name:'Coral', shape:'circle', hex:'#ff877d'}),
  Object.freeze({id:'amber', name:'Amber', shape:'diamond', hex:'#ffd166'}),
  Object.freeze({id:'teal', name:'Teal', shape:'triangle', hex:'#57dfc5'}),
  Object.freeze({id:'violet', name:'Violet', shape:'square', hex:'#b9a0ff'}),
]);
export const CIRCUIT_TURN_LIMIT = 400;
const colours = new Map(CIRCUIT_COLOURS.map(colour => [colour.id, colour]));
const TOKEN = /^[A-Za-z0-9._:-]{1,96}$/;
const RECEIPT_LIMIT = 128;
const LOG_LIMIT = 8;
const copy = value => structuredClone(value);
const wild = card => card.kind === 'wild' || card.kind === 'draw4';
const labels = {skip:'Jump', reverse:'Turnaround', draw2:'Charge +2', wild:'Prism', draw4:'Surge +4'};
const explanations = {
  skip:'Miss the next player. With two players, you play again.',
  reverse:'Change the direction of play. With two players, you play again.',
  draw2:'The next player draws two cards and misses their turn. Draw penalties do not stack.',
  wild:'Choose the next colour. You may play a Prism even when you have a matching card.',
  draw4:'Choose the next colour; the next player draws four and misses their turn. Legal only when you have no card in the active colour. Penalties do not stack.',
};

/** 104 original cards: 72 numbers, 24 coloured actions and eight colour changers. */
export function createDeck() {
  const deck = [];
  for (const {id:colour} of CIRCUIT_COLOURS) {
    for (let value = 1; value <= 9; value++) {
      for (let instance = 1; instance <= 2; instance++) deck.push({id:`${colour}-${value}-${instance}`, kind:'number', value, colour});
    }
    for (const kind of ['skip', 'reverse', 'draw2']) {
      for (let instance = 1; instance <= 2; instance++) deck.push({id:`${colour}-${kind}-${instance}`, kind, value:null, colour});
    }
  }
  for (const kind of ['wild', 'draw4']) {
    for (let instance = 1; instance <= 4; instance++) deck.push({id:`${kind}-${instance}`, kind, value:null, colour:null});
  }
  return deck;
}

function randomIndex(randomInt, max) {
  if (typeof randomInt !== 'function') throw new TypeError('Supply a trusted randomInt(maxExclusive) function.');
  const value = randomInt(max);
  if (!Number.isInteger(value) || value < 0 || value >= max) throw new RangeError('randomInt returned a value outside its requested range.');
  return value;
}

/** Server callers use node:crypto.randomInt. Seeded randomInt is useful for tests. */
export function shuffleDeck(cards, randomInt) {
  const shuffled = copy(cards);
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = randomIndex(randomInt, index + 1);
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

function visibleCard(card) {
  const colour = colours.get(card.colour);
  const label = card.kind === 'number' ? `${colour.name} ${card.value}`
    : `${colour ? colour.name + ' ' : ''}${labels[card.kind]}`;
  return {id:card.id, kind:card.kind, value:card.value, number:card.value, colour:card.colour,
    shape:colour?.shape ?? 'spectrum', label,
    description:card.kind === 'number' ? `Match ${colour.name.toLowerCase()}, the ${colour.shape} symbol, or the number ${card.value}.` : explanations[card.kind]};
}

function topCard(state) { return state.discard[state.discard.length - 1]; }
function activePlayer(state) { return state.players[state.activeIndex]; }
function setTurnId(state) { state.turnId = `${state.gameId}:${state.turnNumber}`; }

export function createGame({gameId, players} = {}, {randomInt} = {}) {
  if (typeof gameId !== 'string' || !TOKEN.test(gameId)) throw new TypeError('Supply a fresh non-secret game ID.');
  if (!Array.isArray(players) || players.length < 2 || players.length > 8) throw new TypeError('Colour Circuit needs 2–8 players.');
  const ids = new Set();
  const roster = players.map(player => {
    if (!player || typeof player.id !== 'string' || !TOKEN.test(player.id) || ids.has(player.id)
      || typeof player.name !== 'string' || !player.name.trim() || player.name.length > 60) {
      throw new TypeError('Players need unique public IDs and names of 1–60 characters.');
    }
    ids.add(player.id);
    return {id:player.id, name:player.name.trim(), hand:[]};
  });
  const deck = shuffleDeck(createDeck(), randomInt);
  // Round-robin dealing is explicit even though a uniform shuffle makes either
  // order fair. The opening card must be numbered, with no surprise penalty.
  for (let card = 0; card < 7; card++) for (const player of roster) player.hand.push(deck.pop());
  const openingIndex = deck.findIndex(card => card.kind === 'number');
  const opening = deck.splice(openingIndex, 1)[0];
  const activeIndex = randomIndex(randomInt, roster.length);
  const state = {
    schemaVersion:1, rulesVersion:'circuit-2026-11-30', gameId, players:roster,
    deck, discard:[opening], activeColour:opening.colour, direction:1,
    activeIndex, currentPlayerId:roster[activeIndex].id, phase:'playing',
    turnNumber:1, completedTurns:0, turnLimit:CIRCUIT_TURN_LIMIT, turnId:'', revision:0,
    drawnCardId:null, stalledTurns:0, winnerIds:[], results:[], finishReason:null,
    latestEvent:{type:'started', playerId:roster[activeIndex].id, card:visibleCard(opening)},
    log:[], receipts:[],
  };
  setTurnId(state);
  state.latestEvent.message = eventMessage(state, state.latestEvent);
  state.log.push(copy(state.latestEvent));
  return state;
}

/** Only effects already public at the table belong in event narration. */
function eventMessage(state, event) {
  const name = id => state.players.find(player => player.id === id)?.name ?? 'A player';
  const who = name(event.playerId);
  let message;
  if (event.type === 'started') message = `${who} starts. Match ${event.card.label.toLowerCase()}.`;
  else if (event.type === 'played') {
    message = `${who} played ${event.card.label}.`;
    if (wild(event.card)) message += ` ${colours.get(event.colour).name} is the next colour.`;
    if (event.penaltyPlayerId) message += ` ${name(event.penaltyPlayerId)} drew ${event.drawn}${event.drawn < event.penalty ? ` of ${event.penalty} penalty cards` : ' cards'} and misses this turn.`;
    else if (event.card.kind === 'reverse') message += state.players.length === 2 ? ` ${who} plays again.` : ' The direction has changed.';
    else if (event.skippedPlayerId) message += ` ${name(event.skippedPlayerId)} misses this turn.`;
    if (event.lastCard) message += ` One card left for ${who}!`;
  } else if (event.type === 'kept') message = `${who} kept the drawn card.`;
  else if (event.type === 'passed') message = event.keptDrawnCard
    ? `${who} is disconnected. Their drawn card was kept and their turn passed.`
    : `${who} is disconnected. ${event.drawn ? 'They drew one card and' : 'No card was available; they'} passed this turn.`;
  else message = event.drawn ? `${who} drew one card.` : `${who} could not draw: the pile is empty.`;
  if (state.phase === 'finished') {
    if (state.finishReason === 'turn-limit') message += ` The ${state.turnLimit}-turn circuit is complete.`;
    if (state.finishReason === 'stalled') message += ' Everyone has passed with an empty draw pile.';
    const winners = state.winnerIds.map(name).join(' and ');
    message += ` ${winners} ${state.winnerIds.length === 1 ? 'wins' : 'share the win'}!`;
  }
  return message;
}

function matching(state, player, card) {
  if (card.kind === 'draw4') return !player.hand.some(other => other.colour === state.activeColour);
  if (card.kind === 'wild') return true;
  if (card.colour === state.activeColour) return true;
  const top = topCard(state);
  return card.kind === 'number' ? top.kind === 'number' && card.value === top.value
    : card.kind === top.kind;
}

function legalCard(state, player, card) {
  return state.phase === 'playing' && player.id === state.currentPlayerId
    && (!state.drawnCardId || state.drawnCardId === card.id) && matching(state, player, card);
}

function unavailableReason(state, player, card) {
  if (state.phase === 'finished') return 'This round has finished.';
  if (player.id !== state.currentPlayerId) return 'Wait for your turn.';
  if (state.drawnCardId && card.id !== state.drawnCardId) return 'After drawing, play only the card you just drew, or keep it.';
  if (card.kind === 'draw4' && !matching(state, player, card)) return `You still have a ${colours.get(state.activeColour).name.toLowerCase()} card. Play it before a Surge.`;
  if (!matching(state, player, card)) return 'Match the active colour, number or action symbol, or play a Prism.';
  return null;
}

function drawCards(state, player, amount, randomInt) {
  const drawn = [];
  for (let index = 0; index < amount; index++) {
    if (!state.deck.length && state.discard.length > 1) {
      const last = state.discard.pop();
      state.deck = shuffleDeck(state.discard, randomInt);
      state.discard = [last];
    }
    if (!state.deck.length) break;
    const card = state.deck.pop();
    player.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

function position(state, steps = 1) {
  const length = state.players.length;
  return ((state.activeIndex + state.direction * steps) % length + length) % length;
}

function finish(state, reason) {
  state.phase = 'finished';
  state.finishReason = reason;
  state.drawnCardId = null;
  const ordered = state.players.map(player => ({id:player.id, name:player.name, handCount:player.hand.length}))
    .sort((a, b) => a.handCount - b.handCount);
  let rank = 1;
  state.results = ordered.map((player, index) => {
    if (index && player.handCount !== ordered[index - 1].handCount) rank = index + 1;
    return {...player, rank};
  });
  state.winnerIds = state.results.filter(player => player.rank === 1).map(player => player.id);
}

function endTurn(state, steps = 1) {
  state.completedTurns++;
  state.drawnCardId = null;
  if (activePlayer(state).hand.length === 0) finish(state, 'empty-hand');
  else if (state.stalledTurns >= state.players.length) finish(state, 'stalled');
  else if (state.completedTurns >= state.turnLimit) finish(state, 'turn-limit');
  if (state.phase === 'finished') return;
  state.activeIndex = position(state, steps);
  state.currentPlayerId = activePlayer(state).id;
  state.turnNumber++;
  setTurnId(state);
}

function reject(state, code, message) { return {ok:false, state, duplicate:false, error:{code, message}}; }
function fingerprint(command) {
  return JSON.stringify([command.gameId, command.turnId, command.revision, command.type,
    command.cardId ?? null, command.colour ?? null]);
}

/** Authenticated actor IDs come from the room adapter, never the request body. */
export function act(state, trustedActor, command, {randomInt, allowDisconnectedPass = false} = {}) {
  const actorKey = trustedActor?.role === 'host' ? 'host' : trustedActor?.role === 'player'
    && state.players.some(player => player.id === trustedActor.playerId) ? `player:${trustedActor.playerId}` : null;
  if (!actorKey) return reject(state, 'FORBIDDEN', 'Join this table before taking an action.');
  if (!command || typeof command.actionId !== 'string' || !TOKEN.test(command.actionId)) return reject(state, 'INVALID_ACTION', 'Supply a valid action ID.');
  const receiptKey = JSON.stringify([actorKey, command.actionId]);
  const signature = fingerprint(command);
  const previous = state.receipts.find(receipt => receipt.key === receiptKey);
  if (previous) return previous.signature === signature ? {ok:true, state, duplicate:true, event:copy(previous.event)}
    : reject(state, 'ACTION_ID_REUSED', 'This action ID was already used for a different request.');
  if (command.gameId !== state.gameId || command.turnId !== state.turnId || command.revision !== state.revision) return reject(state, 'STALE_ACTION', 'This table has moved on. Refresh your cards.');
  if (state.phase !== 'playing') return reject(state, 'GAME_FINISHED', 'This round has finished.');
  const player = activePlayer(state);
  let selected;
  if (command.type === 'pass') {
    if (trustedActor.role !== 'host') return reject(state, 'FORBIDDEN', 'Only the TV host can pass a disconnected turn.');
    if (!allowDisconnectedPass) return reject(state, 'PLAYER_CONNECTED', 'Wait for the active phone to reconnect before passing.');
  } else {
    if (trustedActor.role !== 'player' || trustedActor.playerId !== player.id) return reject(state, 'NOT_YOUR_TURN', 'Wait for your turn.');
    if (command.type === 'play') {
      selected = player.hand.find(card => card.id === command.cardId);
      if (!selected) return reject(state, 'INVALID_CARD', 'Choose a card from your own hand.');
      if (!legalCard(state, player, selected)) return reject(state, 'ILLEGAL_CARD', unavailableReason(state, player, selected));
      if (wild(selected) && !colours.has(command.colour)) return reject(state, 'INVALID_COLOUR', 'Choose Coral, Amber, Teal or Violet before playing this card.');
      if (!wild(selected) && command.colour != null) return reject(state, 'INVALID_COLOUR', 'Only a Prism or Surge chooses the next colour.');
    } else if (command.type === 'draw') {
      if (state.drawnCardId) return reject(state, 'ALREADY_DREW', 'Play the card you just drew, or keep it. You cannot draw again this turn.');
    } else if (command.type === 'keep') {
      if (!state.drawnCardId) return reject(state, 'NO_DRAWN_CARD', 'Draw a card before choosing to keep it.');
    } else return reject(state, 'INVALID_ACTION', 'Choose a card, Draw, or Keep.');
  }

  const next = copy(state);
  const actor = activePlayer(next);
  try {
    if (command.type === 'play') {
      const index = actor.hand.findIndex(card => card.id === selected.id);
      const card = actor.hand.splice(index, 1)[0];
      next.discard.push(card);
      next.activeColour = wild(card) ? command.colour : card.colour;
      next.stalledTurns = 0;
      let steps = 1;
      const event = {type:'played', playerId:actor.id, card:visibleCard(card), colour:next.activeColour,
        lastCard:actor.hand.length === 1, handCount:actor.hand.length};
      if (card.kind === 'reverse') {
        next.direction *= -1;
        event.direction = next.direction;
        if (next.players.length === 2) steps = 2;
      } else if (card.kind === 'skip') {
        event.skippedPlayerId = next.players[position(next)].id;
        steps = 2;
      } else if (card.kind === 'draw2' || card.kind === 'draw4') {
        const recipient = next.players[position(next)];
        const amount = card.kind === 'draw2' ? 2 : 4;
        const drawn = drawCards(next, recipient, amount, randomInt);
        event.penaltyPlayerId = recipient.id;
        event.penalty = amount;
        event.drawn = drawn.length;
        event.skippedPlayerId = recipient.id;
        steps = 2;
      }
      next.latestEvent = event;
      endTurn(next, steps);
    } else if (command.type === 'keep') {
      next.latestEvent = {type:'kept', playerId:actor.id, handCount:actor.hand.length};
      endTurn(next);
    } else {
      // An already-drawn playable card is simply kept on disconnected pass.
      // Reconnecting or retrying can never grant another card or a free play.
      const alreadyDrew = Boolean(next.drawnCardId);
      const drawn = alreadyDrew ? [] : drawCards(next, actor, 1, randomInt);
      if (!alreadyDrew) next.stalledTurns = drawn.length ? 0 : next.stalledTurns + 1;
      next.latestEvent = {type:command.type === 'pass' ? 'passed' : 'drew', playerId:actor.id,
        drawn:drawn.length, handCount:actor.hand.length,
        ...(command.type === 'pass' ? {reason:'disconnected', keptDrawnCard:alreadyDrew} : {})};
      if (command.type === 'draw' && drawn.length && matching(next, actor, drawn[0])) next.drawnCardId = drawn[0].id;
      else endTurn(next);
    }
  } catch (error) {
    if (error instanceof TypeError || error instanceof RangeError) return reject(state, 'DECK_UNAVAILABLE', 'The draw pile could not be prepared. Try again.');
    throw error;
  }
  if (next.phase === 'finished') Object.assign(next.latestEvent, {finishReason:next.finishReason, winnerIds:[...next.winnerIds]});
  next.latestEvent.message = eventMessage(next, next.latestEvent);
  next.revision++;
  next.log.push(copy(next.latestEvent));
  if (next.log.length > LOG_LIMIT) next.log.splice(0, next.log.length - LOG_LIMIT);
  next.receipts.push({key:receiptKey, signature, event:copy(next.latestEvent)});
  if (next.receipts.length > RECEIPT_LIMIT) next.receipts.splice(0, next.receipts.length - RECEIPT_LIMIT);
  return {ok:true, state:next, duplicate:false, event:copy(next.latestEvent)};
}

/** Detached, explicit whitelist. Only the verified viewer receives their hand. */
export function publicView(state, viewerId = null) {
  const player = state.players.find(player => player.id === viewerId);
  const isActive = state.phase === 'playing' && player?.id === state.currentPlayerId;
  const hand = player?.hand.map(card => ({...visibleCard(card), legal:legalCard(state, player, card),
    unavailableReason:unavailableReason(state, player, card)}));
  return {
    schemaVersion:state.schemaVersion, rulesVersion:state.rulesVersion,
    gameId:state.gameId, turnId:state.turnId, turnNumber:state.turnNumber, revision:state.revision,
    phase:state.phase, currentPlayerId:state.currentPlayerId,
    players:state.players.map(player => ({id:player.id, name:player.name, handCount:player.hand.length})),
    ...(hand ? {hand} : {}), legalCardIds:hand?.filter(card => card.legal).map(card => card.id) ?? [],
    canDraw:Boolean(isActive && !state.drawnCardId), canKeep:Boolean(isActive && state.drawnCardId),
    ...(isActive && state.drawnCardId ? {drawnCardId:state.drawnCardId} : {}),
    topCard:visibleCard(topCard(state)), activeColour:state.activeColour, direction:state.direction,
    drawCount:state.deck.length, discardCount:state.discard.length,
    completedTurns:state.completedTurns, turnLimit:state.turnLimit, stalledTurns:state.stalledTurns,
    latestEvent:copy(state.latestEvent), log:copy(state.log),
    winnerIds:[...state.winnerIds], results:copy(state.results), finishReason:state.finishReason,
  };
}
