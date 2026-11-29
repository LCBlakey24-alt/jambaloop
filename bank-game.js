/**
 * Bank's authoritative card-only rules engine, shared with the local review.
 * Rules: docs/GAME_EXPANSION_ROADMAP_2026.md, creator update 28 November 2026.
 * The network adapter must authenticate the actor and supply secure deck shuffling.
 * Never send this private state to a client: use publicView().
 */

const SUITS = Object.freeze(['clubs', 'diamonds', 'hearts', 'spades']);
const TARGETS = Object.freeze([20, 30, 40]);
const TOKEN = /^[A-Za-z0-9._:-]{1,96}$/;
const RECEIPT_LIMIT = 128;
const copy = value => structuredClone(value);
const isJoker = card => card.suit === 'joker';

function requireJokers(jokerCount) {
  if (![1, 2].includes(jokerCount)) throw new TypeError('Choose one or two Jokers explicitly; the count is still a playtest setting.');
}

export function createDeck({jokerCount} = {}) {
  requireJokers(jokerCount);
  const deck = SUITS.flatMap(suit => Array.from({length:13}, (_, index) => ({
    id:suit + '-' + (index + 1), rank:index + 1, suit,
  })));
  for (let index = 1; index <= jokerCount; index++) deck.push({id:'joker-' + index, rank:0, suit:'joker'});
  return deck;
}

/** Supply node:crypto.randomInt on the server, never a client-chosen shuffle. */
export function shuffleDeck(deck, randomInt) {
  if (typeof randomInt !== 'function') throw new TypeError('Supply a trusted randomInt(maxExclusive) function.');
  const shuffled = copy(deck);
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = randomInt(index + 1);
    if (!Number.isInteger(other) || other < 0 || other > index) throw new RangeError('randomInt returned a value outside its requested range.');
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

export function describeCard(card) {
  if (isJoker(card)) return 'Joker';
  const rank = {1:'Ace', 11:'Jack', 12:'Queen', 13:'King'}[card.rank] ?? String(card.rank);
  return rank + ' of ' + card.suit;
}

function visibleCard(card) {
  return {id:card.id, rank:card.rank, suit:card.suit, label:describeCard(card)};
}

// Only cards which have already been face up belong here. Older sealed rooms
// predate the trail: start their presentation with the known current card,
// without inspecting or reconstructing anything from the private draw pile.
function turnTrail(state) {
  return Array.isArray(state.turnTrail) ? state.turnTrail
    : [{kind:'seen', card:state.currentCard}];
}

function publicTrail(state) {
  return turnTrail(state).map(entry => ({
    kind:entry.kind, card:visibleCard(entry.card),
    ...(entry.direction && {direction:entry.direction}),
    ...(entry.outcome && {outcome:entry.outcome}),
  }));
}

function freshDeck(state, deckFactory) {
  if (typeof deckFactory !== 'function') throw new TypeError('Supply a trusted deckFactory for every new turn.');
  const expected = createDeck({jokerCount:state.jokerCount});
  const byId = new Map(expected.map(card => [card.id, card]));
  const result = deckFactory({jokerCount:state.jokerCount, turnNumber:state.turnNumber, playerId:state.currentPlayerId});
  if (!Array.isArray(result) || result.length !== expected.length) throw new TypeError('Each turn needs one complete fresh deck.');
  const seen = new Set();
  const deck = result.map(card => {
    const canonical = card && byId.get(card.id);
    if (!canonical || seen.has(card.id) || canonical.rank !== card.rank || canonical.suit !== card.suit) {
      throw new TypeError('A deck must contain every standard card and the configured Jokers exactly once.');
    }
    seen.add(card.id);
    return {...canonical};
  });
  return deck;
}

function startTurn(state, deckFactory) {
  state.currentPlayerId = state.players[state.activeIndex].id;
  state.turnId = state.gameId + ':' + state.turnNumber;
  state.deck = freshDeck(state, deckFactory);
  state.cursor = 1;
  state.currentCard = {...state.deck[0]};
  state.turnTrail = [{kind:'opening', card:{...state.currentCard}}];
  state.run = 0;
  state.phase = 'opening';
  state.latestEvent = {type:'turn-start', playerId:state.currentPlayerId, card:visibleCard(state.currentCard)};
}

export function createGame({gameId, players, target, jokerCount} = {}, {deckFactory} = {}) {
  if (typeof gameId !== 'string' || !TOKEN.test(gameId)) throw new TypeError('Supply a fresh non-secret gameId for each match.');
  if (!TARGETS.includes(target)) throw new TypeError('The target must be 20, 30 or 40.');
  requireJokers(jokerCount);
  if (!Array.isArray(players) || players.length < 2 || players.length > 30) throw new TypeError('The Bank engine supports 2–30 player slots; the room adapter enforces its release limit.');
  const ids = new Set();
  const roster = players.map(player => {
    if (!player || typeof player.id !== 'string' || !TOKEN.test(player.id) || ids.has(player.id)
      || typeof player.name !== 'string' || !player.name.trim() || player.name.length > 60) {
      throw new TypeError('Players need unique public IDs and names of 1–60 characters.');
    }
    ids.add(player.id);
    return {id:player.id, name:player.name.trim(), bank:0};
  });
  const state = {
    schemaVersion:1, rulesVersion:'creator-2026-11-28', gameId, target, jokerCount,
    players:roster, activeIndex:0, currentPlayerId:roster[0].id,
    turnNumber:1, turnId:'', revision:0, phase:'opening', run:0,
    winnerId:null, deck:[], cursor:0, currentCard:null, latestEvent:null, receipts:[],
  };
  startTurn(state, deckFactory);
  return state;
}

function canBank(state) {
  const bank = state.players[state.activeIndex].bank;
  return state.phase === 'playing' && state.run > 0 && bank + state.run <= state.target - 5;
}

function endFailedTurn(state, type) {
  const player = state.players[state.activeIndex];
  const runLost = state.run;
  const bankLost = type === 'joker' ? player.bank : 0;
  if (type === 'joker') player.bank = 0;
  state.run = 0;
  state.phase = 'turn-result';
  state.latestEvent = {type, playerId:player.id, card:visibleCard(state.currentCard), runLost, bankLost, bank:player.bank};
}

function reject(state, code, message) {
  return {ok:false, state, duplicate:false, error:{code, message}};
}

function fingerprint(command) {
  return JSON.stringify([command.gameId, command.turnId, command.revision, command.type, command.direction ?? null]);
}

/**
 * trustedActor is server-derived: {role:'player',playerId} or {role:'host'}.
 * command contains only public freshness tokens and the requested action.
 * A successful call returns new state. Failure/retry never mutates its input.
 * Only the room adapter may enable allowDisconnectedPass, after checking that
 * the TV host requested it and the active phone's reconnect grace has expired.
 */
export function act(state, trustedActor, command, {deckFactory, allowDisconnectedPass = false} = {}) {
  const actorKey = trustedActor?.role === 'host' ? 'host' : trustedActor?.role === 'player'
    && state.players.some(player => player.id === trustedActor.playerId) ? 'player:' + trustedActor.playerId : null;
  if (!actorKey) return reject(state, 'FORBIDDEN', 'Join this game before taking an action.');
  if (!command || typeof command.actionId !== 'string' || !TOKEN.test(command.actionId)) {
    return reject(state, 'INVALID_ACTION', 'Supply a valid action ID.');
  }
  const receiptKey = JSON.stringify([actorKey, command.actionId]);
  const previous = state.receipts.find(receipt => receipt.key === receiptKey);
  const signature = fingerprint(command);
  if (previous) {
    return previous.signature === signature
      ? {ok:true, state, duplicate:true, event:copy(previous.event)}
      : reject(state, 'ACTION_ID_REUSED', 'This action ID was already used for a different request.');
  }
  if (command.gameId !== state.gameId || command.turnId !== state.turnId || command.revision !== state.revision) {
    return reject(state, 'STALE_ACTION', 'This game or turn has moved on. Refresh the controller state.');
  }
  if (state.phase === 'finished') return reject(state, 'GAME_FINISHED', 'This game has finished.');
  if (command.type === 'advance') {
    if (trustedActor.role !== 'host') return reject(state, 'FORBIDDEN', 'Only the authenticated host can advance the result.');
    if (state.phase !== 'turn-result') return reject(state, 'WRONG_PHASE', 'Finish this turn before starting the next one.');
  } else if (command.type === 'pass') {
    if (trustedActor.role !== 'host') return reject(state, 'FORBIDDEN', 'Only the TV host can pass a disconnected turn.');
    if (!['opening', 'playing'].includes(state.phase)) return reject(state, 'WRONG_PHASE', 'This turn has already ended.');
    if (!allowDisconnectedPass) return reject(state, 'PLAYER_CONNECTED', 'Wait for the active phone to reconnect before passing its turn.');
  } else {
    if (trustedActor.role !== 'player' || trustedActor.playerId !== state.currentPlayerId) {
      return reject(state, 'NOT_YOUR_TURN', 'Wait for your turn.');
    }
    if (!['opening', 'playing'].includes(state.phase)) return reject(state, 'WRONG_PHASE', 'Wait for the next turn.');
    if (command.type === 'keep' || command.type === 'replace') {
      if (state.phase !== 'opening') return reject(state, 'REPLACEMENT_USED', 'The first-card choice is over.');
    } else if (command.type === 'bank') {
      if (!canBank(state)) return reject(state, 'BANK_UNAVAILABLE', 'Bank after a correct guess, at or below the final banking total.');
    } else if (command.type === 'predict') {
      if (!['higher', 'lower'].includes(command.direction)) return reject(state, 'INVALID_DIRECTION', 'Choose Higher or Lower.');
      if (isJoker(state.currentCard)) return reject(state, 'OPENING_JOKER', 'Replace the opening Joker, or keep it and lose your bank.');
    } else return reject(state, 'INVALID_ACTION', 'That action is not available.');
  }

  const next = copy(state);
  next.turnTrail = copy(turnTrail(state));
  const player = next.players[next.activeIndex];
  if (command.type === 'advance') {
    next.activeIndex = (next.activeIndex + 1) % next.players.length;
    next.turnNumber++;
    try { startTurn(next, deckFactory); }
    catch { return reject(state, 'DECK_UNAVAILABLE', 'The next turn could not be prepared. Try again once the host is ready.'); }
  } else if (command.type === 'pass') {
    // Recovery never draws or banks. An unaccepted opening Joker is kept,
    // so disconnecting cannot provide a free escape from its existing penalty.
    endFailedTurn(next, isJoker(next.currentCard) ? 'joker' : 'passed');
    next.latestEvent.reason = 'disconnected';
  } else if (command.type === 'keep') {
    if (isJoker(next.currentCard)) endFailedTurn(next, 'joker');
    else {
      next.phase = 'playing';
      next.latestEvent = {type:'kept', playerId:player.id, card:visibleCard(next.currentCard)};
    }
  } else if (command.type === 'replace') {
    next.currentCard = {...next.deck[next.cursor++]};
    next.phase = 'playing';
    if (isJoker(next.currentCard)) endFailedTurn(next, 'joker');
    else next.latestEvent = {type:'replaced', playerId:player.id, card:visibleCard(next.currentCard)};
    next.turnTrail.push({kind:'replacement', card:{...next.currentCard}, outcome:next.latestEvent.type});
  } else if (command.type === 'bank') {
    const banked = next.run;
    player.bank += banked;
    next.run = 0;
    next.phase = 'turn-result';
    next.latestEvent = {type:'banked', playerId:player.id, banked, bank:player.bank};
  } else {
    const previousCard = next.currentCard;
    next.currentCard = {...next.deck[next.cursor++]};
    next.phase = 'playing';
    if (isJoker(next.currentCard)) endFailedTurn(next, 'joker');
    else if (next.currentCard.rank === previousCard.rank) endFailedTurn(next, 'pair');
    else if ((command.direction === 'higher') !== (next.currentCard.rank > previousCard.rank)) endFailedTurn(next, 'wrong');
    else {
      next.run++;
      const combined = player.bank + next.run;
      if (combined >= next.target) {
        next.phase = 'finished';
        next.winnerId = player.id;
      }
      next.latestEvent = {
        type:next.winnerId ? 'won' : 'correct', playerId:player.id,
        card:visibleCard(next.currentCard), run:next.run, bank:player.bank, combined,
      };
    }
    next.latestEvent.direction = command.direction;
    next.latestEvent.previousCard = visibleCard(previousCard);
    next.turnTrail.push({kind:'prediction', card:{...next.currentCard}, direction:command.direction,
      outcome:next.latestEvent.type});
  }
  next.revision++;
  next.receipts.push({key:receiptKey, signature, event:copy(next.latestEvent)});
  if (next.receipts.length > RECEIPT_LIMIT) next.receipts.splice(0, next.receipts.length - RECEIPT_LIMIT);
  return {ok:true, state:next, duplicate:false, event:copy(next.latestEvent)};
}

/** A detached whitelist projection. Viewer IDs are public roster IDs, never session keys. */
export function publicView(state, viewerId = null) {
  const player = state.players[state.activeIndex];
  const combined = player.bank + state.run;
  const availableActions = [];
  if (viewerId === player.id) {
    if (state.phase === 'opening') availableActions.push('replace', 'keep');
    if (['opening', 'playing'].includes(state.phase) && !isJoker(state.currentCard)) availableActions.push('higher', 'lower');
    if (canBank(state)) availableActions.push('bank');
  }
  return {
    schemaVersion:state.schemaVersion, rulesVersion:state.rulesVersion,
    gameId:state.gameId, turnId:state.turnId, turnNumber:state.turnNumber, revision:state.revision,
    phase:state.phase, target:state.target, lastBankTotal:state.target - 5, jokerCount:state.jokerCount,
    currentPlayerId:player.id, currentCard:visibleCard(state.currentCard), bank:player.bank, run:state.run,
    combined, finalBankDecision:state.phase === 'playing' && state.run > 0 && combined === state.target - 5,
    finalStretch:state.phase === 'playing' && combined > state.target - 5,
    players:state.players.map(item => ({id:item.id, name:item.name, bank:item.bank})),
    winnerId:state.winnerId, availableActions, canAdvance:state.phase === 'turn-result',
    latestEvent:copy(state.latestEvent), turnTrail:publicTrail(state).slice(-6), trailTotal:turnTrail(state).length,
  };
}
