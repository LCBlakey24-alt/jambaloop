// Authenticated room adapter for Bank. Future cards and action receipts stay here
// on the server; publicBank is the only client projection of the engine state.
import {randomInt, randomUUID} from 'node:crypto';
import {act, createDeck, createGame, publicView, shuffleDeck} from './bank-game.js';
import {captainCovers} from './room-presence.js';
import {maximumPlayers} from './public/game-config.js';
import {callerKey, crewOfPlayer, hasCrews, passCall, publicCrews, seatConnected, seatOfKey, seatPlayers, viewerCrew} from './table-crews.js';

const secureDeck = ({jokerCount}) => shuffleDeck(createDeck({jokerCount}), randomInt);
/** Up to this many players, everyone has their own seat (the settled rules). */
export const BANK_SEATS = 12;
/**
 * A bigger group plays in this many crews (19 December 2026). Each crew plays Bank's settled rules on one seat;
 * the call passes along the crew after every card decision. Six seats keep a big group's game near a 6-player
 * game's length (scripts/bank-balance.mjs: about 36 minutes median at 6 seats against 58 at 12).
 */
export const BANK_CREW_SEATS = 6;
/** The room key that may make the active seat's next card decision (the crew's caller, or the seat's own player). */
export const bankCallerKey = room => room.bank ? callerKey(room, room.bank.currentPlayerId) : undefined;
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
  // A crew's members all carry their seat's score, so they share its place.
  for (const player of room.players.values()) player.score = scores.get(hasCrews(room) ? crewOfPlayer(room, player.id)?.id : player.id) ?? 0;
  if (bank.phase === 'finished') {
    room.ceremony = {starts:Date.now(), skipped:false};
    // Bank has no quiz answers, answer-speed awards or quiz statistics.
    room.awards = [];
  }
  publish(room);
  return [204];
}

export function startBank(room, publish, {deckFactory = secureDeck, gameId = 'bank-' + randomUUID(), seatRandomInt = randomInt} = {}) {
  if (room.mode !== 'bank' || room.playStyle !== 'individual' || room.players.size < 2 || room.players.size > maximumPlayers('bank')) {
    throw new TypeError(`Bank needs 2–${maximumPlayers('bank')} players.`);
  }
  // Up to twelve players each have a seat; a bigger group is dealt at random into crews (table-crews.js).
  const players = [...room.players.values()].map(({id, name}) => ({id, name}));
  const {seats, crews} = seatPlayers(players, players.length > BANK_SEATS ? BANK_CREW_SEATS : BANK_SEATS, seatRandomInt);
  room.tableCrews = crews;
  // The first player to reach the target wins at once, so the opening seat is
  // an advantage. Shuffle the seating, as the other card tables do, instead of
  // always giving the first turn to whoever joined first (and again in rematches).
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
  const seat = seatOfKey(room, key);
  if (seat === undefined) return [403, 'You are watching this Bank game. You will be dealt into the next one.'];
  // In a crew, only the member whose call it is may decide; a retry of their accepted action still answers quietly.
  const crewCall = hasCrews(room) && seat === room.bank.currentPlayerId;
  if (crewCall && key !== bankCallerKey(room) && !isRetry(room.bank, seat, body)) {
    return [403, `It is ${room.players.get(bankCallerKey(room))?.name ?? 'a crewmate'}’s call for your crew.`];
  }
  const result = act(room.bank, {role:'player', playerId:seat}, body);
  // The call passes along the crew after every accepted card decision.
  if (crewCall && result.ok && !result.duplicate) passCall(room, seat);
  return apply(room, result, publish);
}

const isRetry = (bank, seat, body) => bank.receipts.some(receipt => receipt.key === JSON.stringify(['player:' + seat, body?.actionId]));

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
    allowDisconnectedPass:!seatConnected(room, room.bank.currentPlayerId),
  });
  return apply(room, result, publish);
}

export function publicBank(room, key) {
  if (!liveBank(room) || room.waiting.has(key) || key !== room.host && !room.players.has(key)) return undefined;
  const crew = viewerCrew(room, key, room.bank.currentPlayerId);
  const view = publicView(room.bank, seatOfKey(room, key));
  // Only the crew's caller has the buttons; crewmates watch the same card and who is calling.
  if (crew && !crew.isCaller) view.availableActions = [];
  const activeConnected = seatConnected(room, room.bank.currentPlayerId);
  const canPass = mayPass(room, key) && !activeConnected && ['opening', 'playing'].includes(view.phase);
  const seatName = view.players.find(player => player.id === view.currentPlayerId).name;
  // A crew is plural: "the Foxes have", "the Foxes’ turn".
  const [name, whose] = hasCrews(room) ? ['The ' + seatName, 'the ' + seatName + '’'] : [seatName, seatName + '’s'];
  const passWarning = canPass ? view.currentCard.suit === 'joker'
    ? name + (hasCrews(room) ? ' have' : ' has') + ' an opening Joker. Passing keeps that Joker and erases all ' + view.bank + ' banked points. No replacement will be drawn.'
    : 'End ' + whose + ' disconnected turn: lose ' + view.run + ' run points and keep ' + view.bank + ' banked points. No card will be drawn.'
    : undefined;
  return {...view, activeConnected, canPass, passWarning,
    canAdvance:controls(room, key) && view.phase === 'turn-result',
    ...(hasCrews(room) && {crews:publicCrews(room, view.currentPlayerId), ...(crew && {crew})})};
}
