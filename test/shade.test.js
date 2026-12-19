import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceShade, publicShade, startShade, submitShade, SHADE_MAX_ROUNDS } from '../shade-game.js';
import { SHADE_COLUMNS, SHADE_ROWS, shadeColour, shadeDistance, shadeName, shadePoints, validSquare } from '../public/shade-grid.js';

function table(size) {
  const room = { mode: 'shade', game: 1, phase: 'lobby', players: new Map(), lastSeen: new Map(), liveConnections: new Map(), waiting: new Map(), host: 'host', pausedAt: 0, ends: 0, index: 0 };
  for (let i = 0; i < size; i++) { room.players.set('k' + i, { id: 'p' + i, name: 'Player ' + i, score: 0, wins: 0 }); room.lastSeen.set('k' + i, Date.now()); }
  const publish = () => {};
  startShade(room, publish);
  // A fixed target well inside the board, so offsets in these tests always land on it.
  if (room.party) room.party.target = [10, 8];
  const guess = (key, square) => submitShade(room, key, { game: 1, action: 'guess', step: room.party.step, square }, publish);
  return { room, guess, go: () => advanceShade(room, publish) };
}
const offset = (target, dc, dr) => [target[0] + dc, target[1] + dr];

test('the board: 480 distinct squares, named by row letter and column number', () => {
  const colours = new Set();
  for (let c = 0; c < SHADE_COLUMNS; c++) for (let r = 0; r < SHADE_ROWS; r++) colours.add(shadeColour(c, r));
  assert.equal(colours.size, SHADE_COLUMNS * SHADE_ROWS, 'no two squares are the same colour');
  assert.equal(shadeName(0, 0), 'A1');
  assert.equal(shadeName(29, 15), 'P30');
  assert.ok(validSquare([29, 15]) && !validSquare([30, 0]) && !validSquare([0, -1]) && !validSquare([1.5, 2]) && !validSquare('A1'));
  assert.deepEqual([0, 1, 2, 3].map(shadePoints), [3, 2, 1, 0], 'exact 3, one away 2, two away 1');
  assert.equal(shadeDistance([5, 5], [6, 4]), 1, 'diagonals count as one step');
});

test('the target is the clue-giver’s secret until the reveal', () => {
  const { room, go } = table(4);
  const giver = room.party.giver;
  const other = [...room.players.keys()].find(key => key !== giver);
  assert.equal(room.phase, 'shade-clue');
  assert.deepEqual(publicShade(room, giver).target, room.party.target, 'the clue-giver sees it');
  assert.equal(publicShade(room, other).target, undefined, 'a guesser does not');
  assert.equal(publicShade(room, 'host').target, undefined, 'nor does the TV');
  assert.equal(JSON.stringify(publicShade(room, 'host')).includes(JSON.stringify(room.party.target)), false, 'it is nowhere in the TV state');
  go(); go(); go();
  assert.equal(room.phase, 'shade-reveal');
  assert.deepEqual(publicShade(room, 'host').target, room.party.target);
});

test('one guess after each of three one-word clues, and the round moves on by itself', () => {
  const { room, guess } = table(3);
  const { giver, target } = room.party;
  const [a, b] = [...room.players.keys()].filter(key => key !== giver);
  assert.equal(guess(giver, target)[0], 403, 'the clue-giver cannot guess');
  assert.equal(guess(a, [99, 0])[0], 400);
  assert.equal(guess(a, target)[0], 204);
  assert.equal(guess(a, offset(target, 1, 0))[0], 409, 'only one guess on the first clue');
  assert.equal(publicShade(room, 'host').guesses.length, 1, 'guesses land on the shared board');
  assert.equal(publicShade(room, a).left, 0);
  assert.equal(guess(b, offset(target, 2, 2))[0], 204);
  assert.equal(room.phase, 'shade-clue2', 'everyone has guessed, so the second word opens');
  assert.equal(publicShade(room, a).left, 1);
  assert.equal(publicShade(room, 'host').clue, 2);
  assert.equal(guess(a, target)[0], 409, 'not the same square twice');
  assert.equal(guess(a, offset(target, 1, 1))[0], 204);
  assert.equal(guess(a, offset(target, 3, 0))[0], 409, 'one guess per word');
  assert.equal(guess(b, offset(target, -1, 0))[0], 204);
  assert.equal(room.phase, 'shade-clue3', 'then the third word');
  assert.equal(guess(a, offset(target, 3, 0))[0], 204);
  assert.equal(room.phase, 'shade-clue3');
  assert.equal(guess(b, offset(target, 0, -2))[0], 204);
  assert.equal(room.phase, 'shade-reveal', 'all guesses in, so the square is revealed');
});

test('scoring: 3, 2, 1 by distance, and the clue-giver earns one per guess on or beside the target', () => {
  const { room, guess } = table(3);
  const { giver, target } = room.party;
  const [a, b] = [...room.players.keys()].filter(key => key !== giver);
  guess(a, target); guess(b, offset(target, 2, 0));
  guess(a, offset(target, 1, 1)); guess(b, offset(target, -1, 0));
  guess(a, offset(target, 3, 3)); guess(b, offset(target, 0, 2));
  assert.equal(room.players.get(a).score, 3 + 2 + 0);
  assert.equal(room.players.get(b).score, 1 + 2 + 1);
  assert.equal(room.players.get(giver).score, 3, 'three guesses were on or beside the target');
  const result = publicShade(room, 'host').result;
  assert.deepEqual(result.rows.map(row => row.points), [5, 4]);
  assert.equal(result.giverPoints, 3);
  assert.equal(publicShade(room, a).earned, undefined, 'totals wait for the end');
});

test('everyone gives clues once (up to a cap), then the game ends; a stale or late action is refused', () => {
  const { room, guess, go } = table(3);
  const givers = [];
  for (let round = 0; round < 3; round++) {
    givers.push(room.party.giver);
    assert.equal(room.index, round);
    const stale = room.party.step - 1;
    assert.equal(submitShade(room, 'k0', { game: 1, action: 'guess', step: stale, square: [1, 1] }, () => {})[0] >= 403, true);
    go(); go(); go();
    assert.equal(room.phase, 'shade-reveal');
    assert.equal(guess('k1', [2, 2])[0], 409, 'no guessing at the reveal');
    go();
  }
  assert.equal(new Set(givers).size, 3, 'a different clue-giver every round');
  assert.equal(room.phase, 'finished');
  assert.equal(typeof publicShade(room, 'k0').earned, 'number');
  assert.equal(submitShade(room, 'k0', { game: 2, action: 'guess', step: 1, square: [1, 1] }, () => {})[0], 409);
  const big = table(12);
  assert.equal(big.room.count, SHADE_MAX_ROUNDS, 'a big room does not run all night');
  assert.equal(table(1).room.phase, 'finished', 'not enough players to play');
});

// Owner, 1 December 2026: no massive advantage for the clue-giver in a big room. Their round is capped at a
// perfect guesser's nine; rooms of up to four players are unchanged.
test('a big room cannot hand the clue-giver more than a perfect guesser\'s round', async () => {
  const { SHADE_GIVER_CAP } = await import('../shade-game.js');
  assert.equal(SHADE_GIVER_CAP, 9);
  const { room, guess } = table(10);
  const { giver, target } = room.party;
  const others = [...room.players.keys()].filter(key => key !== giver);
  // Every guess lands on the target or right beside it (each player's three guesses are different squares).
  for (const square of [target, offset(target, 1, 0), offset(target, 0, 1)]) for (const key of others) guess(key, square);
  assert.equal(room.phase, 'shade-reveal');
  assert.equal(room.players.get(giver).score, 9, '27 guesses on or beside the target, capped at 9');
  assert.equal(room.players.get(others[0]).score, 3 + 2 + 2, 'each guesser scores as before');
  assert.equal(publicShade(room, 'host').result.giverPoints, 9);
});

test('the phone lens keeps a private preview across updates but never across words or rematches', async () => {
  const {shadeView, shadeLens} = await import('../public/shade-view.js');
  const party = {step:1, clue:1, left:1, giver:{name:'Al'}, mine:[]};
  const render = (game = 1) => shadeView({game, phase:'shade-clue', index:0, total:3, party},
    {host:false, canControl:false, escape:String});
  const fresh = render();
  assert.equal((fresh.match(/data-action="shade-select"/g) ?? []).length, 49);
  assert.doesNotMatch(fresh, /shade-giving|shade-context|data-action="shade-zoom"/);
  assert.match(fresh, /data-action="shade-place" disabled/);
  shadeLens(1, {centre:[29,15], picked:[29,15]});
  assert.match(render(), /Place guess on P30/);
  party.clue = 2;
  assert.match(render(), /data-action="shade-place" disabled/);
  shadeLens(1, {picked:[28,15]});
  assert.match(render(), /Place guess on P29/);
  assert.match(render(2), /data-action="shade-place" disabled/);
});

test('big groups (19 December 2026): thirty players all guess every round and the clue-giver stays capped', async () => {
  const { maximumPlayers, capacityError } = await import('../public/game-config.js');
  assert.equal(maximumPlayers('shade'), 30);
  assert.equal(capacityError('shade', 'individual', 30), undefined);
  assert.match(capacityError('shade', 'individual', 31), /Shade supports up to 30 players/);
  const { room, guess } = table(30);
  assert.equal(room.party.seats.length, 30, 'every player is seated');
  assert.equal(room.count, SHADE_MAX_ROUNDS, 'still eight clue-givers a match, so the length does not grow with the room');
  const { giver, target } = room.party;
  const guessers = [...room.players.keys()].filter(key => key !== giver);
  assert.equal(publicShade(room, 'host').responseTarget, 29);
  // Everyone lands on or beside the target with all three guesses: 87 near guesses, capped at 9 for the clue-giver.
  for (const step of [0, 1, 2]) {
    for (const key of guessers) assert.equal(guess(key, offset(target, step, 0))[0], 204);
  }
  assert.equal(room.phase, 'shade-reveal', 'the round closes once all 29 guessers are in');
  assert.equal(room.party.result.rows.length, 29);
  assert.equal(room.party.result.giverPoints, 9);
  assert.equal(room.players.get(giver).score, 9);
  // The TV gets every guess (public, like pieces on a board) but never more than a guesser could see.
  const tv = publicShade(room, 'host');
  assert.equal(tv.guesses.length, 29);
  assert.ok(tv.guesses.every(row => row.squares.length === 3));
});

test('Shade honours shared first places, shows the full TV table and gives a phone its own rank outside the top ten', async () => {
  const {shadeView} = await import('../public/shade-view.js');
  const players = Array.from({length:30}, (_,i) => ({name:'Guest '+(i+1), score:i<2?30:30-i, rank:i<2?1:i+1}));
  const state = {phase:'finished', players, playerCount:30, party:{}};
  const tv = shadeView(state, {host:true, escape:String});
  assert.match(tv,/A tie for first place/);
  assert.doesNotMatch(tv,/has the best eye/);
  assert.equal((tv.match(/<li value="1">/g) ?? []).length, 2);
  assert.match(tv,/Guest 30/);
  const phone = shadeView({...state, players:players.slice(0,10), rank:30, party:{earned:1}}, {host:false, escape:String});
  assert.match(phone,/Rank 30 of 30 · 1 point</);
  assert.match(phone,/Top 10/);
  players[1].rank = 2;
  assert.match(shadeView(state, {host:true, escape:String}), /Guest 1 has the best eye/);
});
