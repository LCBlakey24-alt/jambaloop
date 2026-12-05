import {randomInt} from 'node:crypto';
import {makeGridBoard} from './grid-gambit-bank.js';
import {captainCovers, connectedPlayers, isConnected} from './room-presence.js';

const tileId = (category, level) => category + ':' + level;

function publicTile(column, level, used) {
  const id = tileId(column.category, level);
  return {id, level, points:level * 100, used:used.has(id)};
}

function findTile(party, id) {
  if (typeof id !== 'string') return;
  for (const column of party.columns) {
    const index = column.questions.findIndex((_, i) => tileId(column.category, i + 1) === id);
    if (index >= 0) return {column, level:index + 1, question:column.questions[index]};
  }
}

export function startGridGambit(room, publish) {
  const connected = connectedPlayers(room);
  const order = [...room.players.keys()];
  const columns = makeGridBoard(room.seen, {includeChristmas:room.includeChristmas});
  const tiles = columns.reduce((total, column) => total + column.questions.length, 0);
  // Play whole laps only: with 5, 7, 8, 10 or 11 seats, 36 tiles would give
  // the first seats one extra pick. The leftover tiles (fewer than one per
  // seat) stay unplayed, so every seat gets the same number of picks.
  room.count = tiles - tiles % Math.max(1, order.length);
  room.party = {
    type:'gridgambit', columns, used:new Set(), order,
    active:connected.length ? connected[randomInt(connected.length)] : order[0], turn:1,
  };
  room.phase = 'grid-pick';
  publish(room);
}

function nextConnected(room) {
  const {order, active} = room.party;
  const start = order.indexOf(active);
  for (let offset = 1; offset < order.length; offset++) {
    const key = order[(start + offset) % order.length];
    if (isConnected(room, key)) return key;
  }
}

function rotate(room, key) {
  const party = room.party;
  party.active = key;
  party.turn++;
  delete party.selected;
  delete party.result;
  room.index = party.used.size;
  room.phase = 'grid-pick';
}

function resolveTile(room, tile, choice, publish) {
  const party = room.party;
  const player = room.players.get(party.active);
  const points = choice === tile.question.correct ? tile.level * 100 : 0;
  party.used.add(party.selected);
  if (points) {
    player.score += points;
    player.wins++;
  }
  party.result = {correct:tile.question.correct, choice, points, skipped:choice === null};
  room.phase = 'grid-reveal';
  publish(room);
}

export function advanceGridGambit(room, publish) {
  const party = room.party;
  if (party?.type !== 'gridgambit' || room.phase !== 'grid-reveal') return;
  if (party.used.size === room.count) {
    room.phase = 'finished';
  } else {
    // If every other phone is offline, wait on the next registered seat so a lone
    // connected player cannot keep taking every remaining question.
    const following = (party.order.indexOf(party.active) + 1) % party.order.length;
    rotate(room, nextConnected(room) ?? party.order[following]);
  }
  publish(room);
}

export function submitGridGambit(room, key, data, publish) {
  const party = room.party;
  if (!room.players.has(key) && key !== room.host) return [403,'Join this game to play.'];
  if (party?.type !== 'gridgambit' || !['grid-pick','grid-question'].includes(room.phase)
    || data?.game !== room.game || data.index !== room.index || data.turn !== party.turn) return [409,'This turn has moved on.'];
  if (data.action === 'skip') {
    // While the TV is gone the captain may pass a stalled seat (owner, 5 December 2026), never a connected one.
    const covering = key !== room.host && captainCovers(room, key);
    if (key !== room.host && !covering) return [403,'Only the TV host can pass a turn.'];
    if (covering && isConnected(room, party.active)) return [403,'Only the TV host can pass a connected player’s turn.'];
    if (isConnected(room, party.active) && data.confirm !== true) return [409,'Confirm before passing a connected player’s turn.'];
    if (data.tile !== party.selected) return [409,'The selected tile has changed.'];
    if (room.phase === 'grid-question') {
      resolveTile(room, findTile(party, party.selected), null, publish);
    } else {
      const next = nextConnected(room);
      if (!next) return [409,'Waiting for a player to reconnect.'];
      rotate(room, next);
      publish(room);
    }
    return [204];
  }
  if (key !== party.active) return [403,'Wait for your turn.'];
  if (room.phase === 'grid-pick' && data.action === 'pick') {
    const tile = findTile(party, data.tile);
    if (!tile) return [400,'Choose a tile on the board.'];
    if (party.used.has(data.tile)) return [409,'That tile has already been played.'];
    party.selected = data.tile;
    room.seen.delete(tile.question.historyId);
    room.seen.add(tile.question.historyId);
    room.phase = 'grid-question';
    publish(room);
    return [204];
  }
  if (room.phase === 'grid-question' && data.action === 'answer') {
    if (data.tile !== party.selected) return [409,'The selected tile has changed.'];
    const tile = findTile(party, party.selected);
    if (!Number.isInteger(data.option) || data.option < 0 || data.option >= tile.question.options.length) {
      return [400,'Choose one of the answers.'];
    }
    resolveTile(room, tile, data.option, publish);
    return [204];
  }
  return [409,'That action is unavailable at this stage.'];
}

export function publicGridGambit(room, key) {
  const party = room.party;
  if (party?.type !== 'gridgambit') return;
  const active = room.players.get(party.active);
  const connected = isConnected(room, party.active);
  const tile = findTile(party, party.selected);
  const revealed = room.phase === 'grid-reveal' || room.phase === 'finished';
  const privateQuestion = key === room.host || key === party.active || revealed;
  const covering = key !== room.host && !connected && captainCovers(room, key);
  const canPass = (key === room.host || covering) && (room.phase === 'grid-question' || (room.phase === 'grid-pick' && Boolean(nextConnected(room))));
  return {
    type:'gridgambit', turn:party.turn, remaining:room.count - party.used.size,
    active:{id:active.id, name:active.name, avatar:active.avatar, connected}, isActive:key === party.active,
    canSkip:canPass && !connected, canPass:canPass && connected,
    board:party.columns.map(column => ({
      category:column.category, name:column.name,
      tiles:column.questions.map((_, index) => publicTile(column, index + 1, party.used)),
    })),
    selected:tile && {id:party.selected, category:tile.column.category, name:tile.column.name, level:tile.level, points:tile.level * 100},
    question:tile && privateQuestion ? {
      prompt:tile.question.prompt, options:tile.question.options, historyId:tile.question.historyId,
      ...(revealed && tile.question.source && {source:tile.question.source}),
    } : undefined,
    result:revealed ? party.result : undefined,
  };
}
