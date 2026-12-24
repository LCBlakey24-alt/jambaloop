// Symbol Dash in two dimensions (owner, 23 December 2026; docs/SYMBOL_DASH_FLAT_2026-12-23.md): one lane each on the TV.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { dashLanesMarkup, dashNearMarkup, dashView, easeTowards, LANE_LIMIT, LEADERS, mountDashLanes, NEAR_WINDOW, nearAt, nextToYou, RESULT_LIMIT, updateDashNear } from '../public/dash-lanes.js';
import { sharedFinales } from '../public/ceremony.js';
import { isOpenGame } from '../public/game-config.js';
import { onStage } from '../public/live-art.js';
import { quizRaceView } from '../public/quiz-race-view.js';
import { playerFinish } from '../public/result-highlights.js';
import { createQuizRace, raceFinish } from '../quiz-race.js';

const field = (count, extra = {}) => Array.from({ length: count }, (_, i) => ({ id: 'p' + i, name: 'Player ' + (i + 1), marker: i + 1, color: '#f40', avatar: 'fox', position: i + 1, distance: 100 - i, speed: 1, ...extra }));
const room = (count, extra = {}) => ({ mode: 'quizrace', phase: 'race', playerCount: count, code: '123456', player: { id: 'p1' }, race: { style: 'symbols', length: 100, track: 'city', racers: field(count) }, ...extra });
const options = { canControl: true, icons: () => '', replayButtons: () => '<button data-action="play-again">Play again</button>' };
const count = (html, pattern) => (html.match(pattern) ?? []).length;

test('everyone has a lane up to the limit; a crowd shares the last one', () => {
  assert.equal(count(dashLanesMarkup(field(LANE_LIMIT)), /data-dash="/g), LANE_LIMIT);
  assert.doesNotMatch(dashLanesMarkup(field(LANE_LIMIT)), /dash-rest|data-crowd/);
  const crowd = dashLanesMarkup(field(LANE_LIMIT + 1));
  assert.match(crowd, new RegExp(`data-crowd\\s+style="--lanes:${LEADERS + 1}"`));
  assert.match(crowd, /dash-rest[\s\S]*Everyone else/);
  assert.equal(count(crowd, /data-dash-dot="/g), LANE_LIMIT + 1, 'anyone can drop into the shared lane or climb out of it');
});

test('lanes stay in starting order while places change, and names are safe', () => {
  const racers = field(4).reverse();
  racers[0].name = '<img src=x>';
  const html = dashLanesMarkup(racers);
  assert.deepEqual([...html.matchAll(/data-dash="(\w+)"/g)].map(([, id]) => id), ['p0', 'p1', 'p2', 'p3']);
  assert.doesNotMatch(html, /<img src=x>/);
});

test('karts slide between server updates, and a big jump is taken at once', () => {
  assert.equal(easeTowards(undefined, .4, 16), .4);
  assert.equal(easeTowards(.1, .6, 16), .6, 'a new race or a replay');
  assert.equal(easeTowards(.4, .42, 2000), .42, 'the TV was asleep');
  const next = easeTowards(.4, .42, 16);
  assert.ok(next > .4 && next < .42);
});

/** Just enough of a page for the moving part. */
function lanesPage(racers, crowd = false) {
  const element = () => { const attributes = new Set(); return { style: { setProperty(name, value) { this[name] = value; } }, dataset: {}, textContent: '',
    hasAttribute: name => attributes.has(name), toggleAttribute(name, on = !attributes.has(name)) { attributes[on ? 'add' : 'delete'](name); } }; };
  const lanes = racers.map(racer => { const lane = element(), parts = { '[data-dash-place]': element(), '.dash-trail': element(), '.dash-car': element(), '.dash-kart': element() };
    lane.dataset.dash = racer.id; lane.querySelector = selector => parts[selector]; lane.parts = parts; return lane; });
  const dots = Object.fromEntries(racers.map(racer => [racer.id, element()]));
  const board = { hasAttribute: () => crowd, querySelectorAll: () => lanes, querySelector: selector => crowd ? dots[selector.match(/"(\w+)"/)[1]] : null };
  return { root: { querySelector: () => board }, lanes, dots };
}

test('the lanes draw exactly where the server says each kart is', t => {
  globalThis.CSS ??= { escape: value => value }; t.after(() => { if (globalThis.CSS.escape('x') === 'x' && !globalThis.CSS.supports) delete globalThis.CSS; });
  const racers = field(3), page = lanesPage(racers); let at = 0;
  const view = mountDashLanes(page.root, () => at);
  view.update([{ ...racers[0], distance: 50, speed: 1.4 }, { ...racers[1], distance: 25, speed: .5 }, { ...racers[2], distance: 140, finishedAt: 9000 }], 100);
  assert.deepEqual(page.lanes.map(lane => lane.parts['.dash-car'].style.transform), ['translate3d(50.00%,0,0)', 'translate3d(25.00%,0,0)', 'translate3d(100.00%,0,0)'], 'never past the flag');
  assert.equal(page.lanes[0].parts['[data-dash-place]'].textContent, 1);
  assert.ok(page.lanes[0].hasAttribute('data-boosting') && page.lanes[1].hasAttribute('data-slowed') && page.lanes[2].hasAttribute('data-home'));
  at = 16; view.update([{ ...racers[0], distance: 52, position: 2 }], 100, 0, true);
  assert.equal(page.lanes[0].parts['.dash-car'].style.transform, 'translate3d(52.00%,0,0)', 'reduced motion does not slide');
  assert.equal(page.lanes[0].dataset.place, 2);
  assert.doesNotThrow(() => mountDashLanes({ querySelector: () => null }).update(racers, 100));
});

test('in a crowd the leaders have the lanes and the rest are dots', t => {
  globalThis.CSS ??= { escape: value => value };
  const racers = field(20), page = lanesPage(racers, true);
  mountDashLanes(page.root, () => 0).update(racers, 100);
  assert.equal(page.lanes.filter(lane => !lane.hasAttribute('data-off')).length, LEADERS);
  assert.equal(Object.values(page.dots).filter(dot => !dot.hasAttribute('data-off')).length, 20 - LEADERS);
  assert.equal(page.lanes[4].style['--slot'], 4);
  if (!globalThis.CSS.supports) delete globalThis.CSS;
});

test('the TV’s pages: the race, the result, the league table and the replay', () => {
  const race = dashView(room(4), options);
  assert.match(race, /Tap the matching symbol!/); assert.match(race, /data-race-clock/); assert.match(race, /Pause race/);
  assert.doesNotMatch(race, /<canvas|race-track/);
  assert.match(dashView(room(4, { phase: 'race-countdown' }), options), /data-race-countdown/);
  const result = dashView(room(4, { phase: 'finished' }), options);
  assert.match(result, /Player 1 wins the dash!/); assert.match(result, /Play again/); assert.match(result, /dash-again" data-action="replay-again"/);
  const table = field(3).map((racer, index) => ({ id: racer.id, name: racer.name, position: index + 1, points: 9 - index, gained: 3 }));
  const league = dashView(room(3, { phase: 'race-standings', league: { round: 1, races: 3, next: 'medium', table } }), options);
  assert.match(league, /Player 1 wins race 1!/); assert.match(league, /Start race 2/); assert.match(league, /\+3/);
  assert.match(dashView(room(4, { phase: 'finished' }), { ...options, replaying: true }), /Watch it again[\s\S]*data-replay-progress/);
  assert.doesNotMatch(dashView(room(4, { phase: 'finished' }), { ...options, canControl: false }), /data-action="(replay-again|play-again)"/);
});

test('a result names as many as fit the screen and says how many more there are', () => {
  for (const [people, columns] of [[12, 1], [13, 2], [25, 3], [37, 4]]) {
    const html = dashView(room(people, { phase: 'finished' }), options);
    assert.equal(html.match(/--columns:(\d)/)?.[1], columns === 1 ? undefined : String(columns), people + ' players');
    assert.equal(count(html, /<li>/g), people);
  }
  const full = dashView(room(60, { phase: 'finished' }), options);
  assert.equal(count(full, /<li>/g), RESULT_LIMIT);
  assert.match(full, new RegExp(`and ${60 - RESULT_LIMIT} more`));
});

test('the lanes are the only race view: no page marker, address or setting brings another', () => {
  const tv = quizRaceView(room(3), { ...options, host: true });
  assert.equal(tv, dashView(room(3), options));
  assert.match(tv, /dash-lanes/);
  const [view, app, config] = ['quiz-race-view', 'app', 'game-config'].map(name => readFileSync(new URL(`../public/${name}.js`, import.meta.url), 'utf8'));
  assert.doesNotMatch(view + app + config, /flatRace|flatViewsOnly|race-3d|race-driver|Track theme/);
  assert.match(dashView(room(3, { race: { ...room(3).race, style: 'quiz' } }), options), /Answer on your phone!/, 'a question race is not told to tap symbols');
});

test('a phone shows the racers next to you: one ahead and one behind, or the two nearest at either end', () => {
  const places = (id, people) => nextToYou(field(people).reverse(), id).map(racer => racer.position);
  assert.deepEqual(places('p3', 8), [3, 4, 5]);
  assert.deepEqual(places('p0', 8), [1, 2, 3], 'the leader sees who is chasing');
  assert.deepEqual(places('p7', 8), [6, 7, 8], 'the last sees who to catch');
  assert.deepEqual(places('p1', 2), [1, 2]);
  assert.deepEqual(places('nobody', 8), []);
});

test('on the strip you are in the middle, and somebody far away waits at the edge', () => {
  assert.equal(nearAt(40, 40, 100), 50);
  assert.equal(nearAt(40 + 100 * NEAR_WINDOW / 2, 40, 100), 75);
  assert.equal(nearAt(95, 40, 100), 100);
  assert.equal(nearAt(0, 40, 100), 0);
  const racers = field(4); racers[2].name = '<b>x</b>';
  const html = dashNearMarkup(racers, 'p1', 100);
  assert.match(html, /data-near="p1" data-own[\s\S]*?<span>You<\/span>/);
  assert.equal(count(html, /class="dash-near-row"/g), 3);
  assert.doesNotMatch(html, /<b>x<\/b>/);
});

test('the strip follows the race without rebuilding, and marks who a shove would hit', () => {
  const part = () => { const on = new Set(); return { style: {}, dataset: {}, hidden: true, has: name => on.has(name), toggleAttribute(name, to) { on[to ? 'add' : 'delete'](name); } }; };
  const racers = field(3), rows = racers.map(racer => { const row = part(), car = part(), flag = part(); row.dataset.near = racer.id;
    return Object.assign(row, { car, flag, querySelector: name => name === '.dash-near-car' ? car : flag }); });
  const strip = { dataset: {}, children: rows, set innerHTML(_) { throw Error('rebuilt'); } }, root = { querySelector: () => strip };
  updateDashNear(root, racers.map((racer, i) => ({ ...racer, distance: [45, 40, 35][i], speed: [1.4, 1, .5][i] })), 'p1', 100, 0, true, 'Player 1');
  assert.deepEqual(rows.map(row => row.car.style.transform), ['translate3d(75.0%,0,0)', 'translate3d(50.0%,0,0)', 'translate3d(25.0%,0,0)']);
  assert.deepEqual(rows.map(row => row.has('data-target')), [true, false, false]);
  assert.ok(rows[0].has('data-boosting') && rows[2].has('data-slowed') && rows.every(row => row.flag.hidden), 'the flag is out of sight');
  updateDashNear(root, racers.map((racer, i) => ({ ...racer, distance: [99, 95, 90][i] })), 'p1', 100, 0, true);
  assert.ok(rows.every(row => !row.flag.hidden && row.flag.style.transform === 'translate3d(75.0%,0,0)'), 'and comes into view near the end');
  assert.ok(rows.every(row => !row.has('data-target')));
  assert.doesNotThrow(() => updateDashNear({ querySelector: () => null }, racers, 'p1', 100));
});

test('a finish is a time, or how far you got: on the podium, on the TV and on your own phone', () => {
  const race = createQuizRace([['ka', { id: 'a', name: 'Ada' }], ['kb', { id: 'b', name: 'Bo' }]], [], { length: 'short', style: 'symbols' });
  const [a, b] = race.racers.values();
  a.finishedAt = 44310; b.distance = race.length;
  assert.equal(raceFinish(race, 'a'), '41.31 s');
  assert.equal(raceFinish(race, 'b'), '99%', 'only the line is a hundred per cent');
  assert.equal(raceFinish(race, 'nobody'), undefined);
  const card = finish => playerFinish({ mode: 'quizrace', rank: 2, playerCount: 4, player: { score: 25, finish } }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(card('41.31 s'), /YOUR TIME 41\.31 seconds/);
  assert.match(card('72%'), /YOU GOT TO 72% of the way/);
  assert.doesNotMatch(card('41.31 s'), /points/);
  const teams = [{ id: 0, name: 'Ruby', color: '#f00', distance: 100, finishedAt: 44310 }, { id: 1, name: 'Sapphire', color: '#00f', distance: 61 }];
  const result = dashView(room(4, { phase: 'finished', playStyle: 'teams', raceTeams: teams, teamWinners: [0], teams: teams.map(team => ({ ...team, members: [] })) }), options);
  assert.match(result, /Team Ruby<\/span><strong class="team-points">41\.31 s/);
  assert.match(result, /Team Sapphire<\/span><strong class="team-points">61%/);
});

test('Symbol Dash is open, on the stage, and ends on the podium like the others', () => {
  assert.ok(isOpenGame('quizrace') && sharedFinales.includes('quizrace'));
  assert.equal(onStage('quizrace'), true);
});

test('nothing that moves makes the TV lay the page out again', () => {
  const source = readFileSync(new URL('../public/dash-lanes.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /style\.(left|top|width|height|margin)|getBoundingClientRect|offsetWidth/);
  assert.doesNotMatch(source, /three|canvas\b.*getContext/);
});
