import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rareRevealAt, rareRevealPlan, RARE_SHOWN } from '../public/rare-reveal.js';
import { advanceRare, armRare, publicRare, rareShowing } from '../rare-find.js';
import { rareFindBank } from '../rare-find-bank.js';
import { rareFindView } from '../public/rare-find-view.js';
import { momentsOf } from '../public/everyday-sounds.js';

const planets = rareFindBank.find(prompt => prompt.id === 'solar-planets');
const player = name => ({ id: 'id-' + name, name, score: 0, wins: 0, misses: 0, streak: 0, bestStreak: 0 });
// Alex and Bailey match; Casey is alone. Dee is turned down by the host.
const makeRoom = () => {
  const names = ['alex', 'bailey', 'casey', 'dee'];
  return { mode: 'rare', phase: 'rare-write', index: 0, count: 3, players: new Map(names.map(name => [name, player(name)])),
    livePlayers: new Map(), lastSeen: new Map(),
    party: { type: 'rare', prompt: planets, entries: new Map([['alex', 'Mercury'], ['bailey', 'Mercury'], ['casey', 'Venus'], ['dee', 'Narnia']]), decisions: new Map(), audit: [] } };
};
const staged = (t, run) => {
  const before = process.env.JAMBALOOP_RARE_REVEAL;
  process.env.JAMBALOOP_RARE_REVEAL = 'on';
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  t.after(() => { if (before === undefined) delete process.env.JAMBALOOP_RARE_REVEAL; else process.env.JAMBALOOP_RARE_REVEAL = before; });
  return run();
};
const openReveal = (room, publish) => {
  advanceRare(room, publish); // closes the entries: Narnia needs the host
  assert.equal(room.phase, 'rare-review');
  room.party.decisions.set('narnia', { kind: 'reject' });
  advanceRare(room, publish);
  assert.equal(room.phase, 'rare-reveal');
};

test('The reveal gives every answer its moment, holds its breath before the last, and stays short in a big room', () => {
  for (const count of [1, 2, 5, 8, 12, 60]) {
    const { at, duration } = rareRevealPlan(count);
    assert.equal(at.length, Math.min(RARE_SHOWN, count));
    for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= 1000, count + ' answers: a second to read each');
    if (at.length > 2) assert.ok(at.at(-1) - at.at(-2) > at[1] - at[0], 'the rarest waits longest');
    assert.ok(duration <= 22000, count + ' answers take ' + duration);
  }
  assert.deepEqual(rareRevealPlan(0), { at: [], duration: 0 });
  assert.equal(rareRevealAt(3, 0).up, 0);
  assert.equal(rareRevealAt(3, 99999).done, true);
});

test('Answers come up from the most common to the rarest, and nothing about the rest is sent before its turn', t => staged(t, () => {
  const room = makeRoom();
  let sent = 0;
  openReveal(room, () => sent++);
  const { at, duration } = rareRevealPlan(2);
  const seen = key => publicRare(room, key);

  let view = seen('host');
  assert.deepEqual([view.showing, view.results.groups.length, view.results.sealed], ['some', 0, 2]);
  assert.equal(view.results.invalid, undefined, 'who was turned down waits for the end');
  assert.doesNotMatch(JSON.stringify(view), /Mercury|Venus|Narnia/);
  for (const key of ['alex', 'casey', 'dee']) assert.equal(seen(key).earned, undefined, key + ' is not told early');
  assert.ok([...room.players.values()].every(row => row.score === 0), 'no score moves before the end');

  t.mock.timers.tick(at[0]);
  view = seen('host');
  assert.deepEqual(view.results.groups.map(group => group.answer), ['Mercury']);
  assert.equal(view.results.sealed, 1);
  assert.doesNotMatch(JSON.stringify(view), /Venus|casey/);
  assert.equal(seen('alex').earned, 100, 'their own answer is up');
  assert.equal(seen('casey').earned, undefined);

  t.mock.timers.tick(at[1] - at[0]);
  assert.deepEqual(seen('host').results.groups.map(group => group.answer), ['Venus', 'Mercury']);
  assert.equal(seen('casey').earned, 200);
  assert.equal(seen('host').showing, 'some', 'the last answer has its moment before the scores');

  t.mock.timers.tick(duration - at[1]);
  view = seen('host');
  assert.equal(view.showing, 'all');
  assert.equal(view.results.invalid[0].answer, 'Narnia');
  assert.equal(seen('dee').earned, 0);
  assert.deepEqual([...room.players.values()].map(row => row.score), [100, 100, 200, 0]);
  assert.deepEqual([...room.players.values()].map(row => row.misses), [0, 0, 0, 1]);
  const told = sent;
  t.mock.timers.tick(60000);
  assert.equal(sent, told, 'no timer is left running');
}));

test('Next during the reveal shows everything first, and the points are only ever given once', t => staged(t, () => {
  const room = makeRoom();
  openReveal(room, () => {});
  assert.equal(rareShowing(room), 'some');
  advanceRare(room, () => {});
  assert.equal(room.phase, 'rare-reveal', 'the round is not skipped');
  assert.equal(rareShowing(room), 'all');
  assert.equal(room.players.get('casey').score, 200);
  t.mock.timers.tick(60000);
  assert.equal(room.players.get('casey').score, 200);
  assert.equal(room.players.get('casey').wins, 1);
}));

test('A room that comes back after a restart carries on with the reveal; an older saved room is not scored twice', t => staged(t, () => {
  const room = makeRoom();
  openReveal(room, () => {});
  clearTimeout(room.rareTimer);
  room.rareTimer = undefined;
  let sent = 0;
  armRare(room, () => sent++);
  for (let i = 0; i < 40; i++) t.mock.timers.tick(200);
  assert.equal(rareShowing(room), 'all');
  assert.equal(sent, 3, 'two answers, then the scores');
  assert.equal(room.players.get('alex').score, 100);
  const old = makeRoom();
  old.phase = 'rare-reveal';
  old.party.results = room.party.results;
  old.party.earned = new Map([['alex', 100]]);
  armRare(old, () => assert.fail('nothing to do'));
  assert.equal(old.rareTimer, undefined);
  assert.equal(publicRare(old, 'alex').earned, 100);
}));

test('The kept copy leaves the timer behind, and the server picks the reveal up again', () => {
  assert.match(readFileSync(new URL('../room-handover.js', import.meta.url), 'utf8'), /'rareTimer'/);
  const server = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  assert.match(server.slice(server.indexOf('function resumeTimers')), /armRare\(room, publish\)/);
  assert.match(server, /room\.party\.reveal\.starts \+= gap/);
  assert.match(server, /req\.body\?\.showing==='some' && rareShowing\(room\)!=='some'/);
});

const show = (party, host, extra = {}) => rareFindView({ phase: 'rare-reveal', index: 0, total: 3, players: [], player: { id: 'id-alex' }, party: { type: 'rare', prompt: 'P?', answered: true, ownAnswer: 'Mercury', ...party } , ...extra },
  { host, canControl: host, escape: String, icons: () => '', reply: '' });
const group = (answer, names, points) => ({ answer, count: names.length, points, members: names.map(name => ({ id: 'id-' + name, name })) });

test('On the TV a closed drawer waits for each answer still to come, and the button says what it will do', () => {
  const html = show({ showing: 'some', results: { groups: [group('Mercury', ['alex', 'bailey'], 100)], sealed: 2, responded: 4 } }, true);
  assert.equal(html.match(/class="rare-drawer"/g).length, 2);
  assert.match(html, /Show them all/);
  assert.doesNotMatch(html, /is-rarest/, 'nothing is called the rarest until they are all up');
  const done = show({ showing: 'all', results: { groups: [group('Venus', ['casey'], 200), group('Mercury', ['alex', 'bailey'], 100)], invalid: [{ answer: 'Narnia', name: 'Dee' }], responded: 4 } }, true);
  assert.ok(done.indexOf('Mercury') < done.indexOf('Venus'), 'the rarest stands last');
  assert.equal(done.match(/is-rarest/g).length, 1);
  assert.match(done, /Not accepted: Narnia \(Dee\)/);
  assert.match(done, /Next round/);
  assert.match(show({ showing: 'all', results: { groups: [], invalid: [], responded: 0 } }, true), /Nobody answered this round/);
});

test('A big room sees its twelve rarest answers; the rest are counted', () => {
  const groups = Array.from({ length: 15 }, (_, i) => group('Answer ' + i, ['p' + i], 200));
  const html = show({ showing: 'all', results: { groups, invalid: [], responded: 15 } }, true);
  assert.equal(html.match(/class="rare-answer-row/g).length, RARE_SHOWN);
  assert.match(html, /3 more answers from 3 players/);
});

test('A phone keeps quiet about its own answer until the TV has shown it', () => {
  const waiting = show({ showing: 'some', earned: undefined, results: { groups: [], sealed: 2, responded: 2 } }, false);
  assert.match(waiting, /How rare is yours\?/);
  assert.doesNotMatch(waiting, /pts/);
  assert.match(show({ showing: 'some', earned: 100, results: { groups: [group('Mercury', ['alex', 'bailey'], 100)], sealed: 1, responded: 2 } }, false), /\+100 pts.*2 players chose this/s);
  assert.match(show({ showing: 'all', earned: 0, results: { groups: [], invalid: [], responded: 1 } }, false), /didn’t count/);
});

test('Each answer has its sound as it comes up, and the last one has its own', () => {
  const state = (showing, up, sealed) => ({ mode: 'rare', phase: 'rare-reveal', index: 0, total: 3, players: [], party: { type: 'rare', showing, results: { groups: Array(up).fill({}), sealed, valid: up } } });
  assert.deepEqual(momentsOf(state('some', 0, 2), state('some', 1, 1)), [['place', 0]]);
  assert.deepEqual(momentsOf(state('some', 1, 1), state('some', 2, 0)), [['reveal', 0]]);
  assert.equal(momentsOf(state('some', 2, 0), state('all', 2, 0))[0][0], 'right');
  assert.deepEqual(momentsOf(state('some', 1, 1), state('some', 1, 1)), []);
});
