// Retained-hand games share authenticated room plumbing, never private state.
import {randomInt, randomUUID} from 'node:crypto';
import * as circuit from './colour-circuit-game.js';
import * as relic from './relic-riot-game.js';
import {cardTableModes, maximumPlayers} from './public/game-config.js';
import {captainCovers, isConnected} from './room-presence.js';

const engineFor = mode => mode === 'colourcircuit' ? circuit : mode === 'relicriot' ? relic : undefined;
const activeKey = room => [...room.players].find(([, player]) => player.id === room.cardTable?.currentPlayerId)?.[0];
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
  room.cardTable = result.state;
  const table = room.cardTable;
  room.phase = table.phase === 'finished' ? 'finished' : 'card-table';
  room.index = Math.max(0, (table.turnNumber ?? 1) - 1);
  room.opened = 0;
  room.ends = 0;
  if (table.phase === 'finished') {
    const view = engineFor(room.mode).publicView(table);
    const ranks = new Map((view.results ?? []).map(row => [row.id, row.rank]));
    for (const player of room.players.values()) player.score = ranks.has(player.id) ? room.players.size + 1 - ranks.get(player.id) : 0;
    room.ceremony = {starts:Date.now(), skipped:false};
    room.awards = [];
    // The lobby clears the table, so the rematch highlight is kept beside it.
    if (room.mode === 'relicriot') room.relicLast = characters(table);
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
  const last = room.mode === 'relicriot' ? characters(room.cardTable) ?? room.relicLast ?? {} : {};
  const state = engine.createGame({gameId, players:[...room.players.values()].map(({id,name}) => ({id,name,
    ...(typeof last[id] === 'string' && {lastCharacterId:last[id]})})),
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
  return apply(room, engineFor(room.mode).act(room.cardTable,
    dealing ? {role:'host'} : {role:'player', playerId:room.players.get(key).id}, body, {randomInt:trustedRandomInt}), publish);
}

// As Bank: the captain makes the TV's pass only while the TV is gone (owner, 5 December 2026).
const mayPass = (room, key) => key === room.host || captainCovers(room, key);

export function passCardTable(room, key, body, publish, {trustedRandomInt = randomInt} = {}) {
  if (!mayPass(room, key)) return [403, 'Only the TV host can pass a disconnected turn.'];
  if (!live(room) || body?.game !== room.game) return [409, 'This card game has moved on.'];
  if (body?.confirm !== true) return [400, 'Confirm the disconnected turn before passing.'];
  return apply(room, engineFor(room.mode).act(room.cardTable, {role:'host'}, {...body,type:'pass'}, {
    randomInt:trustedRandomInt, allowDisconnectedPass:!isConnected(room, activeKey(room)),
  }), publish);
}

export function publicCardTable(room, key) {
  if (!live(room) || room.waiting.has(key) || key !== room.host && !room.players.has(key)) return undefined;
  const view = engineFor(room.mode).publicView(room.cardTable, room.players.get(key)?.id);
  const roster = new Map([...room.players.values()].map(player => [player.id,player]));
  // These avatar paths are the existing authenticated room photos. The engine
  // receives public IDs and names only and never needs session credentials.
  view.players = view.players.map(player => ({...player, ...(roster.get(player.id)?.avatar && {avatar:roster.get(player.id).avatar})}));
  const activeConnected = view.phase !== 'playing' || isConnected(room, activeKey(room));
  const canPass = mayPass(room, key) && !activeConnected && view.phase === 'playing';
  if (view.phase === 'picking') {
    view.canDeal = mayDeal(room, key);
    // Who has not chosen yet and is away: the TV can see why the pick is waiting.
    view.awayIds = [...room.players].filter(([playerKey, player]) => !isConnected(room, playerKey)
      && !view.players.find(seat => seat.id === player.id)?.ready).map(([, player]) => player.id);
  }
  const active = view.players.find(player => player.id === view.currentPlayerId);
  const passWarning = canPass ? room.mode === 'colourcircuit'
    ? `${active?.name ?? 'The player'} will keep any card already drawn this turn, or draw one card, then miss the rest of this turn.`
    : `${active?.name ?? 'The player'} will give up the rest of this turn. The storm still moves on as normal.` : undefined;
  return {...view, mode:room.mode, activeConnected, canPass, passWarning};
}

export function cardTableRanks(room) {
  if (!live(room) || room.cardTable.phase !== 'finished') return new Map();
  return new Map(engineFor(room.mode).publicView(room.cardTable).results.map(row => [row.id,row.rank]));
}
