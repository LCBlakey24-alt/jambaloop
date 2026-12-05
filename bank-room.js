// Authenticated room adapter for Bank. Future cards and action receipts stay here
// on the server; publicBank is the only client projection of the engine state.
import {randomInt, randomUUID} from 'node:crypto';
import {act, createDeck, createGame, publicView, shuffleDeck} from './bank-game.js';
import {captainCovers, isConnected} from './room-presence.js';

const secureDeck = ({jokerCount}) => shuffleDeck(createDeck({jokerCount}), randomInt);
const activeKey = room => [...room.players].find(([, player]) => player.id === room.bank?.currentPlayerId)?.[0];
const controls = (room, key) => key === room.host || Boolean(room.captain && key === room.captain);
const liveBank = room => room.mode === 'bank' && Boolean(room.bank);
const cardActions = ['keep', 'replace', 'predict', 'bank'];
const statusFor = code => ['FORBIDDEN', 'NOT_YOUR_TURN'].includes(code) ? 403
  : ['INVALID_ACTION', 'INVALID_DIRECTION'].includes(code) ? 400 : 409;

function apply(room, result, publish) {
  if (!result.ok) return [statusFor(result.error.code), result.error.message];
  if (result.duplicate) return [204];
  room.bank = result.state;
  const bank = room.bank;
  room.phase = bank.phase === 'finished' ? 'finished' : bank.phase === 'turn-result' ? 'bank-result' : 'bank-turn';
  room.index = bank.turnNumber - 1;
  room.opened = 0;
  room.ends = 0;
  const scores = new Map(bank.players.map(player => [player.id, player.bank
    + (bank.phase === 'finished' && bank.winnerId === player.id ? bank.run : 0)]));
  for (const player of room.players.values()) player.score = scores.get(player.id) ?? 0;
  if (bank.phase === 'finished') {
    room.ceremony = {starts:Date.now(), skipped:false};
    // Bank has no quiz answers, answer-speed awards or quiz statistics.
    room.awards = [];
  }
  publish(room);
  return [204];
}

export function startBank(room, publish, {deckFactory = secureDeck, gameId = 'bank-' + randomUUID(), seatRandomInt = randomInt} = {}) {
  if (room.mode !== 'bank' || room.playStyle !== 'individual' || room.players.size < 2 || room.players.size > 12) {
    throw new TypeError('Bank needs 2–12 individual players.');
  }
  // The first player to reach the target wins at once, so the opening seat is
  // an advantage. Shuffle the seating, as the other card tables do, instead of
  // always giving the first turn to whoever joined first (and again in rematches).
  const seats = [...room.players.values()].map(({id, name}) => ({id, name}));
  for (let index = seats.length - 1; index > 0; index--) {
    const other = seatRandomInt(index + 1);
    [seats[index], seats[other]] = [seats[other], seats[index]];
  }
  const state = createGame({gameId, players:seats,
    target:room.bankTarget, jokerCount:room.bankJokerCount}, {deckFactory});
  return apply(room, {ok:true, state, duplicate:false}, publish);
}

/** Called with the authenticated x-game-key, never an actor sent in the body. */
export function submitBank(room, key, body, publish) {
  if (!room.players.has(key)) return [403, 'Join Bank as a player to take a card action.'];
  if (!liveBank(room) || body?.game !== room.game) return [409, 'This Bank game has moved on.'];
  if (!cardActions.includes(body?.type)) return [400, 'Choose Keep, Change, Higher, Lower or Bank.'];
  const result = act(room.bank, {role:'player', playerId:room.players.get(key).id}, body);
  return apply(room, result, publish);
}

/** Existing /advance has already bound this request to its room game/phase/index. */
export function advanceBank(room, key, publish, {deckFactory = secureDeck} = {}) {
  if (!controls(room, key)) return [403, 'Only the captain or TV host can advance Bank.'];
  if (!liveBank(room) || room.bank.phase !== 'turn-result') return [409, 'Wait for the active player to finish their Bank turn.'];
  const bank = room.bank;
  const result = act(bank, {role:'host'}, {gameId:bank.gameId, turnId:bank.turnId, revision:bank.revision,
    actionId:'advance:' + bank.turnId, type:'advance'}, {deckFactory});
  return apply(room, result, publish);
}

// The TV host passes a disconnected turn. While the TV itself is gone (room-presence.js tvGone) the captain may
// make exactly the same pass, with the same confirmation, retry and freshness checks (owner, 5 December 2026).
const mayPass = (room, key) => key === room.host || captainCovers(room, key);

export function passBank(room, key, body, publish) {
  if (!mayPass(room, key)) return [403, 'Only the TV host can pass a disconnected Bank turn.'];
  if (!liveBank(room) || body?.game !== room.game) return [409, 'This Bank game has moved on.'];
  if (body?.confirm !== true) return [400, 'Confirm the disconnected turn and its point loss before passing.'];
  const result = act(room.bank, {role:'host'}, {...body, type:'pass'}, {
    allowDisconnectedPass:!isConnected(room, activeKey(room)),
  });
  return apply(room, result, publish);
}

export function publicBank(room, key) {
  if (!liveBank(room) || room.waiting.has(key) || key !== room.host && !room.players.has(key)) return undefined;
  const view = publicView(room.bank, room.players.get(key)?.id);
  const activeConnected = isConnected(room, activeKey(room));
  const canPass = mayPass(room, key) && !activeConnected && ['opening', 'playing'].includes(view.phase);
  const name = view.players.find(player => player.id === view.currentPlayerId).name;
  const passWarning = canPass ? view.currentCard.suit === 'joker'
    ? name + ' has an opening Joker. Passing keeps that Joker and erases all ' + view.bank + ' banked points. No replacement will be drawn.'
    : 'End ' + name + '’s disconnected turn: lose ' + view.run + ' run points and keep ' + view.bank + ' banked points. No card will be drawn.'
    : undefined;
  return {...view, activeConnected, canPass, passWarning,
    canAdvance:controls(room, key) && view.phase === 'turn-result'};
}
