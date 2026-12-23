// Pass on Danger (owner, 6 December 2026): on a Spin the Wheel Danger question each phone may Pass.
// docs/WHEEL_AND_DICE_TWISTS_2026-12-06.md, "Pass on Danger".
// - A pass counts as answered for the automatic reveal, scores nothing and loses nothing.
// - While answers are open a pass can become an answer; an answer is locked in and can never become a pass.
// - Only Danger questions take a pass; classic rules and the other twists refuse it.
// - Until the reveal a pass looks exactly like an answer to every other screen; afterwards the TV may say "passed".
// Engine rules first, then a real server, stale and duplicate requests, and a sealed handover mid-question.
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { after, before, describe, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { gameGuides } from '../public/guide-scripts.js';
import { outdatedFilms, outdatedTakes } from '../public/outdated-recordings.js';
import { canPass, wheelTwist } from '../public/quiz-twists.js';
import { reactionFor } from '../public/show-moments.js';
import { publicTwist, scoreDanger } from '../quiz-twists-room.js';
import { makeRoom, roomOn, startServer, until } from './fair-absent-helpers.js';

const quickSettings = { category: 'mixed', count: 5, seconds: 0, format: 'boolean' };
const advance = (g, at) => g.post('/advance', g.host, { game: at.game, phase: at.phase, index: at.index, lobbyVersion: at.lobbyVersion, clockVersion: at.clockVersion });
const roll = (g, key, at) => g.post('/roll', key, { game: at.game, index: at.index });
const pass = (g, key, at, extra = {}) => g.post('/pass', key, { game: at.game, index: at.index, questionVersion: at.questionVersion, ...extra });
const toPhase = (g, phase) => until(async () => { const at = await g.state(); return at.phase === phase && at; }, phase, 8000);
const spin = async (g, at) => { assert.equal((await roll(g, g.host, at)).status, 204); return toPhase(g, 'question'); };

describe('Pass on Danger: the rules', () => {
  test('only a Spin the Wheel Danger question with twist rules takes a pass', () => {
    assert.equal(canPass('wheel', false, { twist: 'danger' }), true);
    assert.equal(canPass('wheel', undefined, { twist: 'danger' }), true);
    assert.equal(canPass('wheel', true, { twist: 'danger' }), false, 'classic rules');
    for (const twist of ['double', 'steal', 'straight', undefined]) assert.equal(canPass('wheel', false, { twist }), false, twist);
    assert.equal(canPass('dice', false, { twist: 'danger' }), false);
    assert.equal(canPass('classic', false, { twist: 'danger' }), false);
  });

  test('Danger charges a wrong answer, never a pass or a missing answer', () => {
    const player = (id, score) => ({ id, name: id, score });
    const room = { mode: 'wheel', scoring: { base: 500 }, teams: [],
      players: new Map([['a', player('a', 800)], ['b', player('b', 800)], ['c', player('c', 800)], ['d', player('d', 800)]]),
      answers: new Map([['a', { won: false, option: 1 }], ['b', { pass: true, points: 0 }], ['c', { won: true }]]) };
    const result = scoreDanger(room, { type: 'choice' }, []);
    assert.deepEqual([...room.players.values()].map(entry => entry.score), [300, 800, 800, 800]);
    assert.equal(room.answers.get('b').lost, undefined, 'a pass is not told it lost anything');
    assert.deepEqual(result, { twist: 'danger', cost: 500, wrong: 1, passed: 1, type: 'choice' });
  });

  test('a phone sees only its own pass; the TV sees the count of passes only after the reveal', () => {
    const room = { mode: 'wheel', phase: 'question', motion: { twist: 'danger' }, players: new Map([['a', {}], ['b', {}]]),
      answers: new Map([['a', { pass: true, points: 0 }], ['b', { option: 0, points: 1000 }]]) };
    assert.deepEqual(publicTwist(room, 'a', { isHost: false }), { rules: 'twist', twist: 'danger', passed: true });
    assert.deepEqual(publicTwist(room, 'b', { isHost: false }), { rules: 'twist', twist: 'danger' });
    assert.deepEqual(publicTwist(room, 'host', { isHost: true }), { rules: 'twist', twist: 'danger' });
    Object.assign(room, { phase: 'reveal', twistResult: { twist: 'danger', cost: 1000, wrong: 1, passed: 1 } });
    assert.deepEqual(publicTwist(room, 'host', { isHost: true }).result, { twist: 'danger', cost: 1000, wrong: 1, passed: 1 });
  });
});

describe('Pass on Danger: words', () => {
  test('the TV makes no call that a pass would make untrue, and every description mentions Pass', async () => {
    const reveal = (twist, extra) => ({ mode: 'wheel', phase: 'reveal', lockIns: [{ id: 'a' }], lockCount: 2, lockRight: 0, twist, ...extra });
    assert.equal(reactionFor(reveal({ twist: 'straight' })), 'nobody');
    assert.equal(reactionFor(reveal({ twist: 'danger', result: { twist: 'danger', wrong: 2, passed: 0 } })), 'nobody', 'all wrong: still a clean sweep');
    assert.equal(reactionFor(reveal({ twist: 'danger', result: { twist: 'danger', wrong: 1, passed: 1 } })), undefined, 'not "a clean sweep of wrong answers"');
    assert.equal(reactionFor(reveal({ twist: 'danger' }, { lockIns: [], lockCount: 0 })), undefined, 'not "a guess costs nothing"');
    assert.equal(reactionFor(reveal({ twist: 'straight' }, { lockIns: [], lockCount: 0 })), 'noanswers');
    assert.match(gameGuides.wheel.find(line => line[2] === 'danger')[1], /Pass/);
    const source = path => readFile(new URL('../public/' + path, import.meta.url), 'utf8');
    assert.match((await source('learning.js')).match(/^  wheel: '.*$/m)[0], /Danger: .*Pass/, 'How to play');
    assert.match((await source('learning.js')).match(/'Science & Nature · Danger', '[^']*'/)[0], /Pass/, 'the practice demo');
    assert.match((await source('home-launcher.js')).match(/^  wheel: .*$/m)[0], /tap Pass if unsure/, 'the launcher steps');
    assert.match(await source('guide-show.js'), /NOT SURE\? PASS/);
    assert.match(wheelTwist('danger').rule, /Pass/);
    assert.ok(outdatedTakes.has('guide-wheel') && outdatedFilms.has('wheel'), 'the wheel guide recording stays muted');
  });
});

describe('Pass on Danger on a real server', { concurrency: true }, () => {
  let server;
  // Question 1 Straight, 2 Danger, 3 Steal (tests only; a real wheel draws from its bag).
  before(async () => { server = await startServer({ TEST_WHEEL_TWISTS: 'straight,danger,steal' }); });
  after(() => server?.stop());

  test('a pass counts towards the automatic reveal, scores nothing, loses nothing and stays private until the reveal', async () => {
    const g = await makeRoom(server, { mode: 'wheel', ...quickSettings, autoReveal: true }, ['Ada', 'Bo', 'Cy']);
    const [ada, bo, cy] = g.keys;
    assert.equal((await g.press()).status, 204);
    // 1 · Straight: no Pass. Ada and Bo answer opposite ways, so one of them leads with 1000; Cy answers too.
    let at = await spin(g, await toPhase(g, 'ready'));
    assert.equal(at.twist.twist, 'straight');
    const refused = await pass(g, ada, at);
    assert.deepEqual([refused.status, refused.body.error], [409, 'Pass is only for Danger questions.']);
    await g.answer(ada, 0, at); await g.answer(bo, 1, at); await g.answer(cy, 0, at);
    let shown = await toPhase(g, 'reveal');
    const leader = (await g.state(ada)).answerCorrect ? ada : bo;
    const others = [ada, bo, cy].filter(key => key !== leader);
    assert.equal((await g.state(leader)).player.score, 1000);

    // 2 · Danger. The leader passes: the safe way to keep 1000.
    assert.equal((await advance(g, shown)).status, 204);
    at = await spin(g, await toPhase(g, 'ready'));
    assert.equal(at.twist.twist, 'danger');
    assert.equal((await pass(g, g.host, at)).status, 403, 'the TV cannot pass');
    assert.equal((await pass(g, leader, { ...at, index: at.index - 1 })).status, 409, 'an earlier question');
    assert.equal((await pass(g, leader, { ...at, game: at.game + 1 })).status, 409, 'another game');
    assert.equal((await pass(g, leader, at, { questionVersion: 99 })).status, 409, 'a replaced card');
    assert.equal((await pass(g, leader, at)).status, 204);
    let mine = await g.state(leader);
    assert.deepEqual([mine.twist.passed, mine.selection], [true, undefined]);
    let tv = await g.state();
    assert.equal(tv.answered, 1, 'a pass counts as answered');
    assert.equal(tv.lockIns.length, 1);
    assert.equal(tv.lockIns[0].passed, undefined, 'the TV sees a lock-in, not a pass');
    assert.ok(!JSON.stringify(tv).includes('passed'), 'nothing on the TV says anyone passed');
    for (const key of others) assert.ok(!JSON.stringify(await g.state(key)).includes('passed'), 'nor on another phone');
    // A repeated pass changes nothing and publishes nothing. The room's own presence check, every 3 seconds, may
    // publish once in that quarter second (its first round always does), but never in two of them running.
    const quietPass = async () => {
      const { revision } = await g.state();
      assert.equal((await pass(g, leader, at)).status, 204);
      await pause(250);
      return (await g.state()).revision === revision;
    };
    assert.ok(await quietPass() || await quietPass(), 'a duplicate pass publishes nothing');
    assert.equal((await g.state()).answered, 1);
    // An answer locks in on the first tap: once one is in, a pass is refused and the answer stands.
    // (A pass becoming an answer is covered by the handover test below.)
    assert.equal((await g.answer(others[0], 0, at)).status, 204);
    assert.equal((await pass(g, others[0], at)).status, 409, 'an answer cannot be swapped for a pass');
    const locked = await g.state(others[0]);
    assert.deepEqual([locked.twist.passed, locked.selection], [undefined, 0]);
    // The last player answers the other way; with everyone answered or passed the reveal comes by itself.
    await g.answer(others[1], 1, at);
    shown = await toPhase(g, 'reveal');
    assert.equal(shown.twist.result.passed, 1);
    assert.equal(shown.twist.result.wrong, 1);
    assert.deepEqual(shown.lockIns.find(row => row.passed), { ...shown.lockIns.find(row => row.passed), won: false, passed: true });
    assert.equal(shown.lockIns.filter(row => row.passed).length, 1, 'after the reveal the TV may show who passed');
    mine = await g.state(leader);
    assert.equal(mine.player.score, 1000, 'a pass loses nothing');
    assert.deepEqual([mine.twist.passed, mine.twist.lost, mine.earned, mine.answerCorrect], [true, undefined, undefined, false]);
    assert.equal((await pass(g, leader, at)).status, 409, 'too late after the reveal');
    // Scored once: another reveal press and a fresh read change nothing.
    await advance(g, at);
    assert.equal((await g.state(leader)).player.score, 1000);

    // 3 · Steal: no Pass.
    assert.equal((await advance(g, shown)).status, 204);
    at = await spin(g, await toPhase(g, 'ready'));
    assert.equal(at.twist.twist, 'steal');
    assert.equal((await pass(g, leader, at)).status, 409);
  });

  test('a pass alone cannot score: everyone passing reveals with no points won or lost', async () => {
    const g = await makeRoom(server, { mode: 'wheel', ...quickSettings, autoReveal: true }, ['Ada', 'Bo']);
    assert.equal((await g.press()).status, 204);
    let at = await spin(g, await toPhase(g, 'ready'));
    for (const key of g.keys) await g.answer(key, 0, at);
    let shown = await toPhase(g, 'reveal');
    const before = await Promise.all(g.keys.map(async key => (await g.state(key)).player.score));
    assert.equal((await advance(g, shown)).status, 204);
    at = await spin(g, await toPhase(g, 'ready'));
    for (const key of g.keys) assert.equal((await pass(g, key, at)).status, 204);
    shown = await toPhase(g, 'reveal');
    assert.deepEqual([shown.twist.result.wrong, shown.twist.result.passed], [0, 2]);
    assert.deepEqual(await Promise.all(g.keys.map(async key => (await g.state(key)).player.score)), before);
  });

  test('classic rules have no Pass', async () => {
    const plain = await makeRoom(server, { mode: 'wheel', ...quickSettings, classicRules: true }, ['Ada']);
    assert.equal((await plain.press()).status, 204);
    const at = await spin(plain, await toPhase(plain, 'ready'));
    assert.equal((await pass(plain, plain.keys[0], at)).status, 409);
  });
});

describe('Pass on Danger across a sealed handover', () => {
  const secret = 'danger-pass-seal-key-0123456789abcdef';
  let first, second;
  after(async () => { await first?.stop(); await second?.stop(); });

  test('a pass made before the handover comes back private, can still be swapped, and scores nothing', async () => {
    first = await startServer({ ROOM_SEAL_KEY: secret, TEST_WHEEL_TWISTS: 'danger' });
    const wheel = await makeRoom(first, { mode: 'wheel', ...quickSettings }, ['Ada', 'Bo']);
    const [ada, bo] = wheel.keys;
    assert.equal((await wheel.press()).status, 204);
    const at = await spin(wheel, await toPhase(wheel, 'ready'));
    assert.equal(at.twist.twist, 'danger');
    assert.equal((await pass(wheel, ada, at)).status, 204);
    assert.equal((await pass(wheel, bo, at)).status, 204);
    const copy = (await first.call('/' + wheel.code + '/keep', { key: wheel.host })).body;
    assert.deepEqual(first.warnings.filter(line => /left out/.test(line)), [], 'nothing but timers is left out of the copy');
    await first.stop();
    await pause(300);
    second = await startServer({ ROOM_SEAL_KEY: secret, TEST_WHEEL_TWISTS: 'danger' });
    assert.equal((await second.call('/restore', { key: wheel.host, body: copy })).status, 201);
    const w = roomOn(second, wheel);
    const back = await w.state();
    assert.deepEqual([back.phase, back.twist.twist, back.answered], ['question', 'danger', 2]);
    assert.ok(!JSON.stringify(back).includes('passed'), 'the TV still cannot tell a pass from an answer');
    assert.equal((await w.state(ada)).twist.passed, true, 'Ada’s pass came back');
    assert.equal((await w.state(bo)).twist.passed, true);
    // Bo changes his mind after the handover; a duplicate pass from Ada changes nothing.
    assert.equal((await w.answer(bo, 0, back)).status, 204);
    assert.equal((await pass(w, ada, back)).status, 204);
    assert.equal((await advance(w, back)).status, 204);
    const done = await toPhase(w, 'reveal');
    assert.equal(done.twist.result.passed, 1);
    const ada2 = await w.state(ada);
    assert.deepEqual([ada2.player.score, ada2.twist.passed, ada2.twist.lost], [0, true, undefined]);
    const bo2 = await w.state(bo);
    assert.equal(bo2.player.score, bo2.answerCorrect ? bo2.earned : 0, 'Bo’s answer scored once, as an answer');
  });
});
