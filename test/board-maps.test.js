// Board Race's four painted boards (public/board-maps.js, board-view.js; owner, 24 December 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boardCorners, boardFork, boardLengths, boardPath } from '../public/board-route.js';
import { SHEET, SIGNPOST, boardMap, boardMaps, boardPlace, boardPlaces, routeMark } from '../public/board-maps.js';
import { boardView, nextSpaces, rideTimes, standing } from '../public/board-view.js';
import { boardRollDuration } from '../public/game-config.js';
import { setRoster } from '../public/player-face.js';
import { teamAssignments } from '../public/team-play.js';

const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** How far a point is from a box given by its left, top, width and height. */
const fromBox = ([x, y], [left, top, width, height]) => Math.hypot(Math.max(left - x, 0, x - left - width), Math.max(top - y, 0, y - top - height));

for (const spaces of boardLengths) {
  const map = boardMap(spaces), { main, questions } = boardPlaces(spaces), { start, rejoin, extra } = boardFork(spaces);
  test(`${map.name}: every space of both lanes has its own place, clear of the others, the sign and the lanes' posts`, () => {
    assert.equal(main.length, spaces + 1);
    assert.equal(questions.length, rejoin - start + extra + 1);
    assert.deepEqual([questions[0], questions.at(-1)], [main[start], main[rejoin]], 'the trail leaves at the fork and comes back where the lanes meet');
    const all = [...main, ...questions.slice(1, -1)], posts = Object.values(map.signs).map(([x, y]) => [x - SIGNPOST.width / 2, y - SIGNPOST.height / 2, SIGNPOST.width, SIGNPOST.height]);
    all.forEach((place, index) => {
      for (let other = index + 1; other < all.length; other++) assert.ok(apart(place, all[other]) > map.space * .86, `spaces ${index} and ${other} are ${Math.round(apart(place, all[other]))} apart`);
      assert.ok(place[0] > map.space / 2 && place[1] > map.space / 2 && place[0] < SHEET.width - map.space / 2 && place[1] < SHEET.height - map.space / 2, `space ${index} is on the board`);
      for (const box of [map.sign, ...posts]) assert.ok(fromBox(place, box) >= map.space / 2, `space ${index} is clear of ${box}`);
    });
  });
  test(`${map.name}: its picture was drawn from this route`, () => {
    const art = readFileSync(new URL(`../public/boards/${map.id}.svg`, import.meta.url), 'utf8');
    assert.ok(art.includes(`data-route="${routeMark(spaces)}"`), 'the route has changed: run node scripts/draw-board-maps.mjs');
    assert.doesNotMatch(art, /<(script|image|foreignObject)|https?:\/\/(?!www\.w3\.org)/, 'plain shapes only');
    assert.ok(art.length < 120000, 'light enough for a TV stick');
  });
  test(`${map.name}: a piece follows the lane its team took, and both lanes end on the finish`, () => {
    assert.deepEqual(boardPlace(spaces, 0), main[0]);
    assert.deepEqual(boardPlace(spaces, start + 1, 'power'), main[start + 1]);
    assert.deepEqual(boardPlace(spaces, start + 1, 'questions'), questions[1]);
    assert.deepEqual(boardPlace(spaces, rejoin + extra, 'questions'), main[rejoin]);
    assert.deepEqual(boardPlace(spaces, spaces + extra, 'questions'), main[spaces]);
    assert.deepEqual(boardPlace(spaces, spaces, 'power'), main[spaces]);
  });
}

test('there is a board for every length, each with its own name and picture', () => {
  assert.deepEqual(Object.keys(boardMaps).map(Number), boardLengths);
  for (const key of ['id', 'name', 'length']) assert.equal(new Set(Object.values(boardMaps).map(map => map[key])).size, boardLengths.length);
});

test('no two spaces in a row on the Question Trail ask about the same thing', () => {
  for (const spaces of boardLengths) for (const christmas of [true, false]) {
    const { start, rejoin, extra } = boardFork(spaces), topics = boardPath(spaces, christmas, 'questions').map(tile => tile.category);
    for (let space = start + 1; space <= rejoin + extra; space++) assert.notEqual(topics[space], topics[space - 1], `${spaces} spaces, space ${space}`);
    if (!christmas) assert.ok(!topics.includes('christmas'));
  }
});

const people = names => new Map(names.map((name, index) => ['key' + index, { id: 'id' + index, name }]));
const game = (names, change = {}, style = 'individual') => {
  const teams = teamAssignments(people(names), 'board', style, style === 'teams' ? names.length : undefined).groups.map(team => ({ ...team, powers: { fifty: 0, skip: 0, points: 0, half: 0 } }));
  return { mode: 'board', playStyle: style, teams, activeTeam: 0, boardLength: 24, includeChristmas: true, ...change };
};

test('the sign lists what each number would land on; numbers that end on the same space share a line', () => {
  const state = game(['Ada', 'Ben']), path = boardPath(24, true);
  assert.deepEqual(nextSpaces(state).map(({ first, last, to }) => [first, last, to]), [[1, 1, 1], [2, 2, 2], [3, 3, 3], [4, 4, 4], [5, 6, 5]], 'a five or a six stops at the fork');
  assert.deepEqual(nextSpaces(state).map(line => line.category), [1, 2, 3, 4, 5].map(space => path[space].category));
  state.teams[0].position = 5;
  assert.deepEqual(nextSpaces(state), [], 'at the fork the lane is chosen first');
  assert.match(boardView(state), /Which way\?/);
  Object.assign(state.teams[0], { position: 26, pathChoice: 'questions' });
  assert.deepEqual(nextSpaces(state).map(({ first, last, to, finish }) => [first, last, to, finish]), [[1, 1, 27, false], [2, 6, 28, true]], 'near the end the rest of the numbers finish');
  assert.match(boardView(state), /Finish!/);
});

test('the board shows a piece for every team or player: a mascot when everyone plays for themselves', () => {
  setRoster([{ id: 'id0', name: 'Ada', avatar: 'fox' }]);
  const alone = boardView(game(['Ada', 'Ben']));
  assert.equal(alone.match(/class="board-piece"/g).length, 2);
  assert.match(alone, /data-room-avatar="fox"/);
  assert.ok(alone.indexOf('data-piece="1"') < alone.indexOf('data-piece="0" data-turn'), 'whoever’s turn it is stands on top');
  assert.doesNotMatch(boardView(game(['Ada', 'Ben'], {}, 'teams')), /data-room-avatar/, 'a team has its mark');
  setRoster([]);
  const hostile = boardView(game(['<img src=x onerror=alert(1)>', 'Ben'], { motion: { die: 3, from: 0, to: 3, category: 'science', points: 3, difficulty: 3 } }));
  assert.ok(!hostile.includes('<img src=x'), 'a name is never markup');
});

test('a roll says the topic, the level and the points, or the power-up, and marks its space once', () => {
  const roll = change => boardView(game(['Ada', 'Ben'], { motion: { die: 3, from: 0, to: 3, category: 'geography', points: 3, difficulty: 3, pathMultiplier: 1, ...change } }));
  assert.match(roll({}), /Rolled 3<\/strong><b>Geography<\/b><small>Level 3 · 3 points</);
  assert.match(roll({ to: 5, reward: 'fifty' }), /<small>\+ 50\/50</);
  assert.match(roll({ junction: true, to: 5 }), /Pick a lane next/);
  assert.match(roll({ from: 5, to: 7, pathMultiplier: 2, pathChoice: 'power' }), /×2 Power Lane!/);
  for (const html of [roll({}), roll({ from: 5, to: 8, pathChoice: 'questions' })]) assert.equal(html.match(/data-landing="true"/g).length, 1);
  assert.doesNotMatch(roll({}), /Where will it land/, 'the roll takes the sign’s place');
});

test('pieces sharing a space stay near it and get smaller; the ride is over well before the question', () => {
  for (let count = 1; count <= 8; count++) {
    const spots = Array.from({ length: count }, (_, index) => standing(index, count));
    assert.equal(new Set(spots.map(({ x, y }) => x.toFixed(2) + ',' + y.toFixed(2))).size, count, count + ' pieces, ' + count + ' spots');
    for (const { x, y, size } of spots) assert.ok(Math.hypot(x, y) < .56 && size >= .48);
  }
  for (let die = 1; die <= 6; die++) assert.ok(rideTimes(4, 4 + die).lands <= boardRollDuration - 1200, 'time to read where a ' + die + ' landed');
  assert.equal(rideTimes(4, 4).hops, 0);
});
