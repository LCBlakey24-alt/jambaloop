// Retained-hand games share authenticated room plumbing, never private state.
import {randomInt, randomUUID} from 'node:crypto';
import * as circuit from './colour-circuit-game.js';
import * as relic from './relic-riot-game.js';
import {cardTableModes, maximumPlayers} from './public/game-config.js';
import {isConnected} from './room-presence.js';

const engineFor = mode => mode === 'colourcircuit' ? circuit : mode === 'relicriot' ? relic : undefined;
const activeKey = room => [...room.players].find(([, player]) => player.id === room.cardTable?.currentPlayerId)?.[0];
const live = room => cardTableModes.includes(room.mode) && Boolean(room.cardTable);
const statusFor = code => ['FORBIDDEN', 'NOT_YOUR_TURN'].includes(code) ? 403
  : ['INVALID_ACTION', 'INVALID_COLOUR', 'INVALID_COLOR', 'INVALID_TARGET', 'INVALID_CARD'].includes(code) ? 400 : 409;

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
  }
  publish(room);
  return [204];
}

export function startCardTable(room, publish, {trustedRandomInt = randomInt, gameId = 'table-' + randomUUID()} = {}) {
  const engine = engineFor(room.mode);
  if (!engine || room.playStyle !== 'individual' || room.players.size < 2 || room.players.size > maximumPlayers(room.mode)) {
    throw new TypeError('Choose a supported individual card table and player count.');
  }
  const state = engine.createGame({gameId, players:[...room.players.values()].map(({id,name}) => ({id,name}))}, {randomInt:trustedRandomInt});
  return apply(room, {ok:true, state, duplicate:false}, publish);
}

export function submitCardTable(room, key, body, publish, {trustedRandomInt = randomInt} = {}) {
  if (!room.players.has(key)) return [403, 'Join this game as a player to use a card.'];
  if (!live(room) || body?.game !== room.game) return [409, 'This card game has moved on.'];
  const allowed = room.mode === 'colourcircuit' ? ['play','draw','keep'] : ['play','end'];
  if (!allowed.includes(body?.type)) return [400, 'Choose one of the actions on your controller.'];
  return apply(room, engineFor(room.mode).act(room.cardTable,
    {role:'player', playerId:room.players.get(key).id}, body, {randomInt:trustedRandomInt}), publish);
}

export function passCardTable(room, key, body, publish, {trustedRandomInt = randomInt} = {}) {
  if (key !== room.host) return [403, 'Only the TV host can pass a disconnected turn.'];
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
  const activeConnected = isConnected(room, activeKey(room));
  const canPass = key === room.host && !activeConnected && view.phase === 'playing';
  const active = view.players.find(player => player.id === view.currentPlayerId);
  const passWarning = canPass ? room.mode === 'colourcircuit'
    ? `${active?.name ?? 'The player'} will keep any card already drawn this turn, or draw one card, then miss the rest of this turn.`
    : `${active?.name ?? 'The player'} will give up the remaining plays this turn. The arena storm still advances normally.` : undefined;
  return {...view, mode:room.mode, activeConnected, canPass, passWarning};
}

export function cardTableRanks(room) {
  if (!live(room) || room.cardTable.phase !== 'finished') return new Map();
  return new Map(engineFor(room.mode).publicView(room.cardTable).results.map(row => [row.id,row.rank]));
}
