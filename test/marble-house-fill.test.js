// Small fields get a pack (17 December 2026; a separate change that can be dropped). With fewer than four
// players, house marbles join so six race; the TV host or captain can switch "Fill the grid" off in the lobby.
// House marbles are ordinary catalogue marbles nobody picked, drawn from the heat's seed, on the next slots, under
// the same physics. A player's result is always reported among the players. Record:
// docs/MARBLE_HEAT_FINISH_2026-12-17.md.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHeat, heatClock, houseFill, houseMarbles, marbles, resolveCourse, seededRandom, standings} from '../public/marble-preview/heat.js';
import {marbleAction, marbleSnapshot, newMarbleRoom, playerWinners} from '../marble-room.js';

const everyoneHere = {get:() => ({destroyed:false, writableEnded:false})};
function table(picks, fill) {
  const players = new Map(['a', 'b', 'c', 'd', 'e'].map(key => [key, {name:key.toUpperCase()}]));
  const room = {code:'765432', host:'tv', captain:'a', players, lastSeen:new Map(), liveConnections:everyoneHere,
    marble:fill === undefined ? newMarbleRoom(2) : newMarbleRoom(2, 'random', fill)};
  picks.forEach((id, i) => assert.equal(marbleAction(room, 'abcde'[i], 'pick', {heat:2, id}, 0), undefined));
  return room;
}

test('house marbles: up to six for one to three players, none from four; unpicked, distinct and drawn from the seed', () => {
  assert.deepEqual(houseFill, {below:4, to:6});
  for (const size of [1, 2, 3, 4, 5, 12]) {
    const ids = marbles.slice(0, size).map(m => m.id).reverse();
    const house = houseMarbles(ids, seededRandom(size));
    assert.equal(house.length, size < 4 ? 6 - size : 0);
    assert.equal(new Set(house).size, house.length);
    assert.ok(house.every(id => !ids.includes(id) && marbles.some(m => m.id === id)));
    assert.deepEqual(houseMarbles(ids, seededRandom(size)), house, 'the same seed draws the same house marbles');
  }
  const draws = new Set(Array.from({length:40}, (_, k) => houseMarbles([0, 1], seededRandom(k + 1)).join(',')));
  assert.ok(draws.size > 20, 'different heats draw different house marbles');
});

test('Fill the grid is on by default: two players race with four labelled house marbles on the next slots', () => {
  const room = table([7, 2]);
  const lobby = marbleSnapshot(room, 'b', 0);
  assert.equal(lobby.fill, true);
  assert.equal(lobby.racers.length, 0);
  assert.equal(marbleAction(room, 'tv', 'start', {heat:2}, 0, seededRandom(9)), undefined);
  const view = marbleSnapshot(room, 'b', 5000);
  assert.equal(view.racers.length, 6);
  const house = view.racers.filter(r => r.house);
  assert.equal(house.length, 4);
  assert.deepEqual(view.racers.filter(r => !r.house).map(r => r.slot).sort(), [0, 1], 'players keep the first slots');
  assert.deepEqual(house.map(r => r.slot).sort(), [2, 3, 4, 5]);
  assert.deepEqual(view.picks.map(p => p.id), [7, 2], 'house marbles are not anyone’s pick');
  assert.ok(view.racers.filter(r => !r.house).every(r => !('house' in r)));
  // The same world as a reference heat drawn in the same order: the course, the house marbles, then the grid.
  const draw = seededRandom(9), course = resolveCourse('random', draw), ids = houseMarbles([7, 2], draw);
  const reference = createHeat(draw, [7, 2, ...ids], course, {house:ids});
  assert.deepEqual(view.racers.map(r => [r.id, r.progress, Boolean(r.house)]), standings(reference, 5000).map(r => [r.id, r.progress, Boolean(r.house)]));
  // Every viewer agrees, to the end.
  const end = marbleSnapshot(room, 'tv', 400000);
  assert.equal(end.phase, 'finished');
  assert.deepEqual(marbleSnapshot(room, 'a', 500000).racers, end.racers);
  assert.deepEqual(end.playerWinners, playerWinners(end.racers, true));
  assert.ok(end.playerWinners.every(id => [7, 2].includes(id)), 'a player always wins the headline');
});

test('a solo picker can start against five house marbles, but an empty or unfilled solo grid cannot start', () => {
  const room = table([]);
  assert.equal(marbleAction(room, 'tv', 'start', {heat:2}, 0)[0], 409);
  assert.equal(marbleAction(room, 'a', 'pick', {heat:2, id:7}, 0), undefined);
  assert.equal(marbleAction(room, 'a', 'fill', {heat:2, fill:false}, 0), undefined);
  assert.equal(marbleAction(room, 'tv', 'start', {heat:2}, 0)[0], 409);
  assert.equal(marbleAction(room, 'a', 'fill', {heat:2, fill:true}, 0), undefined);
  assert.equal(marbleAction(room, 'b', 'start', {heat:2}, 0)[0], 403);
  assert.equal(marbleAction(room, 'a', 'start', {heat:2}, 0, seededRandom(33)), undefined);
  for (const viewer of ['tv', 'a']) {
    const view = marbleSnapshot(room, viewer, 0);
    assert.equal(view.phase, 'racing');
    assert.equal(view.racers.length, 6);
    assert.equal(view.racers.filter(row => row.house).length, 5);
    assert.deepEqual(view.picks.map(row => row.id), [7]);
  }
  assert.equal(marbleSnapshot(room, 'a', 400000).phase, 'finished');
});

test('with Fill the grid off the heat is exactly as before, and four players never get house marbles', () => {
  for (const [picks, fill] of [[[7, 2], false], [[4, 9, 1], false], [[0, 1, 2, 3], undefined]]) {
    const room = table(picks, fill);
    assert.equal(marbleAction(room, 'tv', 'start', {heat:2}, 0, seededRandom(31)), undefined);
    const draw = seededRandom(31), course = resolveCourse('random', draw);
    const reference = createHeat(draw, picks, course);
    const view = marbleSnapshot(room, 'tv', 60000);
    assert.equal(view.racers.length, picks.length);
    assert.ok(view.racers.every(r => !r.house));
    assert.deepEqual(view.racers.map(r => [r.id, r.progress]), standings(reference, 60000).map(r => [r.id, r.progress]));
  }
});

test('only the TV host or captain switches it, only in the lobby, and a rematch keeps the choice', () => {
  const room = table([3]);
  assert.deepEqual(marbleAction(room, 'b', 'fill', {heat:2, fill:false}, 0), [403, 'Only the TV host or captain can do that.']);
  assert.equal(marbleAction(room, 'tv', 'fill', {heat:2, fill:'no'}, 0)[0], 400);
  assert.equal(marbleAction(room, 'a', 'fill', {heat:2, fill:false}, 0), undefined, 'the captain may');
  assert.equal(marbleSnapshot(room, 'b', 0).fill, false);
  assert.equal(marbleAction(room, 'tv', 'fill', {heat:2, fill:false}, 0), undefined, 'retry-safe');
  marbleAction(room, 'b', 'pick', {heat:2, id:5}, 0);
  assert.equal(marbleAction(room, 'tv', 'start', {heat:2}, 0, seededRandom(4)), undefined);
  assert.equal(marbleAction(room, 'tv', 'fill', {heat:2, fill:true}, 10)[0], 409, 'the grid is set once the heat starts');
  marbleSnapshot(room, 'tv', 400000);
  assert.equal(marbleAction(room, 'tv', 'rematch', {heat:2}, 400000), undefined);
  assert.equal(marbleSnapshot(room, 'tv', 400000).fill, false, 'kept for the next heat, like the course');
});

test('the headline is the best-placed player, even when a house marble crosses first', () => {
  assert.deepEqual(playerWinners([]), []);
  const rows = [{id:9, house:true, finished:true, finish:50000}, {id:2, finished:true, finish:51000}, {id:7, finished:true, finish:51000}, {id:4, house:true, finished:false}];
  assert.deepEqual(playerWinners(rows), [2, 7], 'tied players share it');
  const houseAhead = [{id:9, house:true, finished:true, finish:50000}, {id:2, finished:false}, {id:7, finished:false}];
  assert.deepEqual(playerWinners(houseAhead), [], 'no player has won while every player is still rolling');
  assert.deepEqual(playerWinners(houseAhead, true), [2], 'once the heat is over a player still rolling at the cut-off can be the best placed');
  assert.deepEqual(playerWinners([{id:2, finished:false}, {id:9, house:true, finished:false}], true), [2]);
  // Find real heats where a house marble crosses first.
  let houseFirst = 0;
  for (let seed = 1; seed <= 12 && houseFirst < 2; seed++) {
    const room = table([7, 2]);
    marbleAction(room, 'tv', 'start', {heat:2}, 0, seededRandom(seed * 101));
    const end = marbleSnapshot(room, 'tv', 400000);
    if (!end.racers[0].house) continue;
    houseFirst++;
    assert.deepEqual(end.winners, [end.racers[0].id], 'the marble that crossed first is still recorded');
    const best = end.racers.find(r => !r.house);
    assert.equal(end.playerWinners[0], best.id);
  }
  assert.ok(houseFirst > 0, 'a house marble crossed first in at least one seeded heat');
});

test('in a filled heat the countdown starts when the first player crosses, not a house marble', () => {
  let houseFirst = 0;
  for (let seed = 1; seed <= 60 && houseFirst < 4; seed++) {
    const random = seededRandom(seed * 7919);
    const ids = [7, 2];
    const house = houseMarbles(ids, random);
    const racers = createHeat(random, [...ids, ...house], 'switchback', {house});
    standings(racers, 400000);
    const finished = racers.filter(r => r.body.finish != null);
    const first = Math.min(...finished.map(r => r.body.finish));
    const players = racers.filter(r => !r.house);
    assert.ok(players.some(r => r.body.finish != null), `seed ${seed}: a player crossed the line before the heat ended`);
    const firstPlayer = Math.min(...players.filter(r => r.body.finish != null).map(r => r.body.finish));
    const {cutoffMs} = heatClock(racers);
    assert.ok(cutoffMs >= firstPlayer + 15000 && cutoffMs < firstPlayer + 15000 + 17, `seed ${seed}: the cut-off is 15 s after the first player`);
    if (first < firstPlayer) houseFirst++;
  }
  assert.ok(houseFirst > 0, 'a house marble crossed first in at least one seeded heat');
});
