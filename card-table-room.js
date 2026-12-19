// Retained-hand games share authenticated room plumbing, never private state.
import {randomInt, randomUUID} from 'node:crypto';
import * as circuit from './colour-circuit-game.js';
import * as relic from './relic-riot-game.js';
import {cardTableModes, maximumPlayers} from './public/game-config.js';
import {captainCovers, isConnected} from './room-presence.js';
import {callerKey, expandToMembers, hasCrews, membersOf, passCall, publicCrews, seatConnected, seatOfKey, seatPlayers, viewerCrew} from './table-crews.js';

const engineFor = mode => mode === 'colourcircuit' ? circuit : mode === 'relicriot' ? relic : undefined;
/**
 * The seats each table's rules were balanced for (Colour Circuit's deck deals eight hands of seven; Relic Riot's
 * storm, reach and head starts are measured for 2–12). Up to this many players everyone has a seat; a bigger group
 * is dealt into crews that share a seat and its hand, with the call rotating every turn (table-crews.js).
 */
export const CARD_TABLE_SEATS = Object.freeze({colourcircuit:8, relicriot:relic.PLAYER_LIMITS.max});
/** The room key that may act for the active seat now (its crew's caller, or the seat's own player). */
export const cardTableCallerKey = room => room.cardTable ? callerKey(room, room.cardTable.currentPlayerId) : undefined;
const live = room => cardTableModes.includes(room.mode) && Boolean(room.cardTable);
const statusFor = code => ['FORBIDDEN', 'NOT_YOUR_TURN'].includes(code) ? 403
  : ['INVALID_ACTION', 'INVALID_COLOUR', 'INVALID_COLOR', 'INVALID_TARGET', 'INVALID_CARD', 'INVALID_CHARACTER'].includes(code) ? 400 : 409;
const picking = room => room.mode === 'relicriot' && room.cardTable?.phase === 'picking';
// Relic Riot opens with a pick phase. The TV host or the captain may deal the characters nobody has chosen yet.
const dealer = (room, key) => key === room.host || key === room.captain && room.players.has(key);
const mayDeal = (room, key) => picking(room) && dealer(room, key);

// Who played which Relic Riot character, as plain data; undefined before the characters are dealt.
const characters = table => table?.rulesVersion === relic.RULES_VERSION && table.phase !== 'picking'
  ? Object.fromEntries(table.players.map(player => [player.id, player.characterId])) : undefined;

function apply(room, result, publish) {
  if (!result.ok) return [statusFor(result.error.code), result.error.message];
  if (result.duplicate) return [204];
  const before = room.cardTable;
  room.cardTable = result.state;
  const table = room.cardTable;
  // A crew's call moves to its next member once its turn is over (a new turn, or the end of the game).
  if (before?.phase === 'playing' && (before.turnId !== table.turnId || table.phase === 'finished')) passCall(room, before.currentPlayerId);
  room.phase = table.phase === 'finished' ? 'finished' : 'card-table';
  room.index = Math.max(0, (table.turnNumber ?? 1) - 1);
  room.opened = 0;
  room.ends = 0;
  if (table.phase === 'finished') {
    const view = engineFor(room.mode).publicView(table);
    // A crew's members share their seat's place.
    const ranks = expandToMembers(room, new Map((view.results ?? []).map(row => [row.id, row.rank])));
    const seats = table.players.length;
    for (const player of room.players.values()) player.score = ranks.has(player.id) ? seats + 1 - ranks.get(player.id) : 0;
    room.ceremony = {starts:Date.now(), skipped:false};
    room.awards = [];
    // The lobby clears the table, so the rematch highlight is kept beside it.
    if (room.mode === 'relicriot') room.relicLast = memberCharacters(room, characters(table));
  }
  publish(room);
  return [204];
}

export function startCardTable(room, publish, {trustedRandomInt = randomInt, gameId = 'table-' + randomUUID()} = {}) {
  const engine = engineFor(room.mode);
  if (!engine || room.playStyle !== 'individual' || room.players.size < 2 || room.players.size > maximumPlayers(room.mode)) {
    throw new TypeError('Choose a supported individual card table and player count.');
  }
  // A Relic Riot rematch remembers who each player was last time, only to highlight it in the new pick.
  const last = room.mode === 'relicriot' ? memberCharacters(room, characters(room.cardTable)) ?? room.relicLast ?? {} : {};
  const {seats, crews} = seatPlayers([...room.players.values()], CARD_TABLE_SEATS[room.mode], trustedRandomInt);
  room.tableCrews = crews;
  // A crew is newly dealt each game, so its seat has no single "last time" character to highlight.
  const state = engine.createGame({gameId, players:seats.map(({id,name}) => ({id,name,
    ...(!crews && typeof last[id] === 'string' && {lastCharacterId:last[id]})})),
    ...(room.mode === 'relicriot' && {mode:room.relicBattle === 'teams' ? 'teams' : 'ffa'})}, {randomInt:trustedRandomInt});
  return apply(room, {ok:true, state, duplicate:false}, publish);
}

export function submitCardTable(room, key, body, publish, {trustedRandomInt = randomInt} = {}) {
  const dealing = body?.type === 'deal' && room.mode === 'relicriot';
  if (dealing ? key !== room.host && !room.players.has(key) : !room.players.has(key)) return [403, 'Join this game as a player to use a card.'];
  if (!live(room) || body?.game !== room.game) return [409, 'This card game has moved on.'];
  const allowed = room.mode === 'colourcircuit' ? ['play','draw','keep'] : ['play','end','pick','deal'];
  if (!allowed.includes(body?.type)) return [400, 'Choose one of the actions on your controller.'];
  // The engine answers a retried deal quietly and refuses a second one; here we only decide who may ask.
  if (dealing && !dealer(room, key)) return [403, 'Only the TV host or captain can deal the characters.'];
  const seat = dealing ? undefined : seatOfKey(room, key);
  if (!dealing && seat === undefined) return [403, 'You are watching this game. You will be dealt into the next one.'];
  // In a crew, anyone may ask for the crew's character; only the member whose call it is plays the crew's cards.
  // A retry of an action the caller already made still answers quietly after the call has moved on.
  if (!dealing && body.type !== 'pick' && hasCrews(room) && seat === room.cardTable.currentPlayerId
    && key !== cardTableCallerKey(room) && !isRetry(room.cardTable, seat, body)) {
    return [403, `It is ${room.players.get(cardTableCallerKey(room))?.name ?? 'a crewmate'}’s turn to play for your crew.`];
  }
  return apply(room, engineFor(room.mode).act(room.cardTable,
    dealing ? {role:'host'} : {role:'player', playerId:seat}, body, {randomInt:trustedRandomInt}), publish);
}

const isRetry = (table, seat, body) => table.receipts?.some(receipt => receipt.key === JSON.stringify(['player:' + seat, body?.actionId]));

// Relic Riot's rematch highlight is kept per person: a crew's character is remembered for each of its members.
function memberCharacters(room, bySeat) {
  if (!bySeat || !hasCrews(room)) return bySeat;
  return Object.fromEntries(Object.entries(bySeat).flatMap(([seatId, characterId]) => membersOf(room, seatId).map(id => [id, characterId])));
}

// As Bank: the captain makes the TV's pass only while the TV is gone (owner, 5 December 2026).
const mayPass = (room, key) => key === room.host || captainCovers(room, key);

export function passCardTable(room, key, body, publish, {trustedRandomInt = randomInt} = {}) {
  if (!mayPass(room, key)) return [403, 'Only the TV host can pass a disconnected turn.'];
  if (!live(room) || body?.game !== room.game) return [409, 'This card game has moved on.'];
  if (body?.confirm !== true) return [400, 'Confirm the disconnected turn before passing.'];
  return apply(room, engineFor(room.mode).act(room.cardTable, {role:'host'}, {...body,type:'pass'}, {
    randomInt:trustedRandomInt, allowDisconnectedPass:!seatConnected(room, room.cardTable.currentPlayerId),
  }), publish);
}

export function publicCardTable(room, key) {
  if (!live(room) || room.waiting.has(key) || key !== room.host && !room.players.has(key)) return undefined;
  // A crew's phones all see the crew's seat (its hand included); no other phone and never the TV does.
  const view = engineFor(room.mode).publicView(room.cardTable, seatOfKey(room, key));
  const roster = new Map([...room.players.values()].map(player => [player.id,player]));
  // These avatar paths are the existing authenticated room photos. The engine
  // receives public IDs and names only and never needs session credentials.
  view.players = view.players.map(player => ({...player, ...(roster.get(player.id)?.avatar && {avatar:roster.get(player.id).avatar})}));
  const crew = viewerCrew(room, key, view.currentPlayerId);
  if (hasCrews(room)) {
    const rosters = new Map(publicCrews(room, view.currentPlayerId).map(row => [row.id, row]));
    view.players = view.players.map(player => ({...player, members:rosters.get(player.id)?.members.map(member => member.name) ?? [],
      ...(rosters.get(player.id)?.callerName && {callerName:rosters.get(player.id).callerName})}));
    view.crews = [...rosters.values()];
    if (crew) view.crew = crew;
    // Only the crew's caller has the controls; crewmates see the same hand and who is playing it.
    if (crew && !crew.isCaller && view.phase === 'playing') Object.assign(view, {legalCardIds:[], targetIds:[], friendIds:[], canDraw:false, canKeep:false, canEnd:false,
      ...(view.hand && {hand:view.hand.map(card => 'legal' in card ? {...card, legal:false} : card)})});
  }
  const activeConnected = view.phase !== 'playing' || seatConnected(room, view.currentPlayerId);
  const canPass = mayPass(room, key) && !activeConnected && view.phase === 'playing';
  if (view.phase === 'picking') {
    view.canDeal = mayDeal(room, key);
    // Who has not chosen yet and is away: the TV can see why the pick is waiting.
    view.awayIds = hasCrews(room)
      ? view.players.filter(seat => !seat.ready && !seatConnected(room, seat.id)).map(seat => seat.id)
      : [...room.players].filter(([playerKey, player]) => !isConnected(room, playerKey)
        && !view.players.find(seat => seat.id === player.id)?.ready).map(([, player]) => player.id);
  }
  const active = view.players.find(player => player.id === view.currentPlayerId);
  const who = active ? hasCrews(room) ? 'The ' + active.name : active.name : 'The player';
  const passWarning = canPass ? room.mode === 'colourcircuit'
    ? `${who} will keep any card already drawn this turn, or draw one card, then miss the rest of this turn.`
    : `${who} will give up the rest of this turn. The storm still moves on as normal.` : undefined;
  return {...view, mode:room.mode, activeConnected, canPass, passWarning};
}

export function cardTableRanks(room) {
  if (!live(room) || room.cardTable.phase !== 'finished') return new Map();
  return expandToMembers(room, new Map(engineFor(room.mode).publicView(room.cardTable).results.map(row => [row.id,row.rank])));
}
