import {randomInt} from 'node:crypto';
import {makeGridBoard} from './grid-gambit-bank.js';
import {confirmedSource} from './confirmed-sources.js';
import {captainCovers, connectedPlayers, isConnected} from './room-presence.js';

// Play along (big groups, 19 December 2026). While the player on turn answers, everyone else seated may lock one
// private guess on their own phone. It scores nothing: one pick a lap each is the game, and a point a turn for 29
// onlookers would outweigh it. Nobody sees another phone's guess; the TV gets only how many are playing along and,
// at the reveal, how many of them were right. Each phone keeps its own running tally, shown at the finish.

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
    along:new Map(), alongTally:new Map(),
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
  party.along = new Map();
  room.index = party.used.size;
  room.phase = 'grid-pick';
}

function resolveTile(room, tile, choice, publish, {timedOut = false} = {}) {
  const party = room.party;
  const player = room.players.get(party.active);
  const points = choice === tile.question.correct ? tile.level * 100 : 0;
  party.used.add(party.selected);
  if (points) {
    player.score += points;
    player.wins++;
  }
  // Older sealed rooms predate play along.
  party.along ??= new Map();
  party.alongTally ??= new Map();
  let right = 0;
  for (const [key, option] of party.along) {
    const tally = party.alongTally.get(key) ?? {guessed:0, right:0};
    tally.guessed++;
    if (option === tile.question.correct) { tally.right++; right++; }
    party.alongTally.set(key, tally);
  }
  party.result = {correct:tile.question.correct, choice, points, skipped:choice === null, ...(timedOut && {timedOut:true}), guessers:party.along.size, guessedRight:right};
  room.phase = 'grid-reveal';
  publish(room);
}

export function expireGridQuestion(room, publish) {
  const party = room.party;
  if (party?.type !== 'gridgambit' || room.phase !== 'grid-question') return;
  const tile = findTile(party, party.selected);
  if (tile) resolveTile(room, tile, null, publish, {timedOut:true});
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
  if (data.action === 'along') {
    if (room.phase !== 'grid-question' || data.tile !== party.selected) return [409,'This question has closed.'];
    if (key === party.active) return [409,'Answer your own question.'];
    if (!party.order.includes(key)) return [403,'You joined after this game began. Play the next one.'];
    const tile = findTile(party, party.selected);
    if (!Number.isInteger(data.option) || data.option < 0 || data.option >= tile.question.options.length) return [400,'Choose one of the answers.'];
    party.along ??= new Map();
    if (party.along.has(key)) return [204];
    party.along.set(key, data.option);
    publish(room);
    return [204];
  }
  if (key !== party.active) return [403,'Wait for your turn.'];
  if (room.phase === 'grid-pick' && data.action === 'pick') {
    const tile = findTile(party, data.tile);
    if (!tile) return [400,'Choose a tile on the board.'];
    if (party.used.has(data.tile)) return [409,'That tile has already been played.'];
    party.selected = data.tile;
    party.along = new Map();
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
  // The TV shows the question to the room anyway; seated phones get it too, to play along.
  const seated = party.order.includes(key) && room.players.has(key);
  const privateQuestion = key === room.host || key === party.active || seated || revealed;
  const along = party.along ?? new Map();
  const ownGuess = seated && key !== party.active ? along.get(key) : undefined;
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
      ...(revealed && confirmedSource(tile.question.prompt) && {source:confirmedSource(tile.question.prompt)}),
    } : undefined,
    result:revealed ? party.result : undefined,
    // Play along: may this phone guess now, its own guess, and only a count for anyone else.
    canGuess:room.phase === 'grid-question' && seated && key !== party.active && !along.has(key),
    yourGuess:ownGuess !== undefined ? {option:ownGuess, right:revealed && party.result ? ownGuess === party.result.correct : undefined} : undefined,
    playingAlong:room.phase === 'grid-question' ? along.size : undefined,
    playAlong:seated ? party.alongTally?.get(key) : undefined,
  };
}
