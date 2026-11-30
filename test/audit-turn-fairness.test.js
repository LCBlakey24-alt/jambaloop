import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {test} from 'node:test';
import {advanceGridGambit, publicGridGambit, startGridGambit, submitGridGambit} from '../grid-gambit.js';
import {startBank} from '../bank-room.js';
import {createDeck} from '../bank-game.js';

// Audit 30 November 2026: games whose rules give each player or team turns
// must not hand an extra turn to whoever happens to sit (or join) first.

const publish = () => {};

function gridRoom(seats) {
  const players = new Map(Array.from({length:seats}, (_, i) => [
    'seat-key-' + i, {id:'p' + i, name:'Player ' + i, avatar:i, score:0, wins:0},
  ]));
  const room = {code:'FAIRGG', host:'host-key', game:1, mode:'gridgambit', count:36, index:0,
    players, seen:new Set(), lastSeen:new Map([...players.keys()].map(key => [key, Date.now()]))};
  startGridGambit(room, publish);
  return room;
}

function playGridToEnd(room) {
  const turns = new Map([...room.players.keys()].map(key => [key, 0]));
  for (let guard = 0; room.phase !== 'finished' && guard < 100; guard++) {
    const key = room.party.active;
    const base = {game:room.game, index:room.index, turn:room.party.turn};
    const tile = publicGridGambit(room, room.host).board.flatMap(column => column.tiles).find(entry => !entry.used);
    assert.equal(submitGridGambit(room, key, {...base, action:'pick', tile:tile.id}, publish)[0], 204);
    assert.equal(submitGridGambit(room, key, {...base, action:'answer', tile:tile.id, option:0}, publish)[0], 204);
    turns.set(key, turns.get(key) + 1);
    advanceGridGambit(room, publish);
  }
  return turns;
}

test('Grid Gambit gives every seat the same number of tiles for every supported player count', () => {
  for (let seats = 2; seats <= 12; seats++) {
    const room = gridRoom(seats);
    const turns = playGridToEnd(room);
    assert.equal(room.phase, 'finished', seats + ' players');
    const counts = new Set(turns.values());
    assert.equal(counts.size, 1, `${seats} players: tiles per player ${[...turns.values()].join('/')}`);
    // Only the final partial lap is left unplayed: never a whole extra lap.
    const played = [...turns.values()].reduce((sum, count) => sum + count, 0);
    assert.ok(36 - played < seats, `${seats} players played ${played} of 36 tiles`);
    assert.equal(publicGridGambit(room, room.host).remaining, 0);
  }
});

function bankRoom() {
  const players = new Map(['a', 'b', 'c'].map((name, index) => ['private-' + name, {id:'p' + index, name, score:0}]));
  const room = {mode:'bank', game:1, host:'tv', captain:'private-a', playStyle:'individual', bankTarget:20,
    bankJokerCount:2, players, waiting:new Map(), lastSeen:new Map(), liveConnections:new Map()};
  const cards = createDeck({jokerCount:2});
  startBank(room, publish, {deckFactory:() => structuredClone(cards), gameId:'fair-start'});
  return room;
}

test('Bank does not reserve the first turn of an immediate-win race for the first player to join', () => {
  const openers = new Set();
  for (let i = 0; i < 60 && openers.size < 3; i++) openers.add(bankRoom().bank.currentPlayerId);
  // With a fair random start the chance that 60 matches miss a seat is below 1e-10.
  assert.deepEqual([...openers].sort(), ['p0', 'p1', 'p2']);
  const room = bankRoom();
  assert.deepEqual(room.bank.players.map(player => player.id).sort(), ['p0', 'p1', 'p2'], 'every seat is still dealt in');
  assert.equal(room.bank.players[room.bank.activeIndex].id, room.bank.currentPlayerId);
});

async function server(t) {
  const child = spawn(process.execPath, ['server.js'], {env:{...process.env, PORT:'0', PUBLIC_URL:'', ROOMS_PER_MINUTE:'500'},
    stdio:['ignore', 'pipe', 'inherit']});
  t.after(() => child.kill());
  const [output] = await once(child.stdout, 'data');
  const origin = String(output).match(/http:\/\/localhost:\d+/)[0];
  return async (path, key, data) => {
    const response = await fetch(origin + '/api/rooms' + path, {method:data === undefined ? 'GET' : 'POST',
      headers:{...(key && {'x-game-key':key}), 'content-type':'application/json'}, body:data === undefined ? undefined : JSON.stringify(data)});
    return {status:response.status, body:response.status === 204 ? undefined : await response.json()};
  };
}

test('Board Race turn limits always finish a whole lap, so no piece or team gets an extra roll', async t => {
  const call = await server(t);
  for (const [playStyle, teamCount, people, count, expected] of [
    ['individual', 4, 5, 12, 15], ['individual', 4, 7, 12, 14], ['individual', 4, 4, 18, 20],
    ['individual', 4, 3, 12, 12], ['teams', 3, 6, 18, 18], ['teams', 8, 8, 12, 16], ['teams', 5, 5, 60, 60],
  ]) {
    const {body:{code, host}} = await call('', undefined, {mode:'board', category:'mixed', count, seconds:0, playStyle, teamCount, boardLength:24, format:'choice'});
    for (let i = 0; i < people; i++) assert.equal((await call('/' + code + '/join', undefined, {name:'Racer ' + i})).status, 201);
    const lobby = (await call('/' + code, host)).body;
    assert.equal(lobby.total, count, 'the lobby still shows the chosen length');
    assert.equal((await call('/' + code + '/advance', host, {game:lobby.game, phase:'lobby', index:0, lobbyVersion:lobby.lobbyVersion})).status, 204);
    const started = (await call('/' + code, host)).body;
    const label = `${playStyle} ${people} players, ${started.teams.length} pieces, ${count} turns`;
    assert.equal(started.phase, 'ready', label);
    assert.equal(started.total % started.teams.length, 0, label + ': whole laps only');
    assert.equal(started.total, expected, label);
  }
});
