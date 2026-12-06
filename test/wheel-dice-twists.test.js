// Spin the Wheel and Dice Rally each have a rule of their own (owner, 6 December 2026):
// docs/WHEEL_AND_DICE_TWISTS_2026-12-06.md.
// - The wheel lands on a topic and a twist: Double, Steal, Danger or Straight.
// - Dice Rally: before the roll each player privately banks ×1 or rides the dice (7–10 ×2, 11–12 ×3, else ×0).
// Engine rules first, then a real server: scoring exactly once, privacy of the choice, stale and duplicate
// requests, absent players, classic rules, and a sealed handover in the middle of each game.
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { after, before, describe, test } from 'node:test';
import { classicStake, drawWheelTwist, rideStake, stakeFor, usesTwists, wheelTwists } from '../public/quiz-twists.js';
import { answerValue } from '../public/scoring.js';
import { answerStake, publicTwist, rideResult, scoreDanger, scoreSteal } from '../quiz-twists-room.js';
import { makeRoom, roomOn, startServer, until } from './fair-absent-helpers.js';

describe('twist rules', () => {
  test('the wheel never opens on Steal or Danger, never puts Danger on a closest-number question, and deals each twist once per four spins', () => {
    for (let run = 0; run < 50; run++) {
      const first = drawWheelTwist([], { index: 0, questionType: 'choice', pick: n => Math.floor(Math.random() * n) });
      assert.ok(['double', 'straight'].includes(first), first);
      assert.notEqual(drawWheelTwist([], { index: 3, questionType: 'estimate', pick: n => Math.floor(Math.random() * n) }), 'danger');
      const bag = [];
      const four = Array.from({ length: 4 }, (_, i) => drawWheelTwist(bag, { index: i + 1, questionType: 'choice', pick: n => Math.floor(Math.random() * n) }));
      assert.deepEqual([...four].sort(), wheelTwists.map(twist => twist.id).sort());
    }
    // A bag holding only twists that do not fit this question gives a Straight question and keeps them.
    const bag = ['danger'];
    assert.equal(drawWheelTwist(bag, { index: 2, questionType: 'estimate', pick: () => 0 }), 'straight');
    assert.deepEqual(bag, ['danger']);
  });

  test('the ride busts at 6 or under, doubles at 7–10 and trebles at 11–12; banking and no choice are ×1', () => {
    assert.deepEqual([2, 6, 7, 10, 11, 12].map(rideStake), [0, 0, 2, 2, 3, 3]);
    assert.deepEqual([2, 6, 7, 10, 11, 12].map(classicStake), [1, 1, 2, 2, 3, 3]);
    assert.equal(stakeFor('ride', { ride: 0 }), 0);
    assert.equal(stakeFor('ride', { ride: 3 }), 3);
    assert.equal(stakeFor('bank', { ride: 3 }), 1);
    assert.equal(stakeFor(undefined, { ride: 3 }), 1);
    assert.equal(usesTwists('dice'), true);
    assert.equal(usesTwists('dice', true), false);
    assert.equal(usesTwists('classic'), false);
    // Riding pays more on average (×1.25) but busts five times in twelve: a real choice, not a free upgrade.
    let total = 0, busts = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { total += rideStake(a + b); busts += rideStake(a + b) === 0; }
    assert.deepEqual([total / 36, busts], [1.25, 15]);
  });

  test('points: a stake and a Double twist multiply the usual value', () => {
    const room = { mode: 'dice', scoring: { base: 500, bonus: 500, doubles: 'off' }, index: 0, count: 5, opened: 0, ends: 20000, motion: { ride: 2 } };
    assert.equal(answerValue(room, { type: 'choice' }, 0), 1000);
    assert.equal(answerValue(room, { type: 'choice' }, 0, 2), 2000);
    assert.equal(answerValue(room, { type: 'choice' }, 0, 0), 0);
    assert.equal(answerValue({ ...room, mode: 'wheel', motion: { twist: 'double' } }, { type: 'choice' }, 10000), 1500);
    assert.equal(answerValue({ ...room, mode: 'dice', motion: { multiplier: 3 } }, { type: 'choice' }, 20000), 1500, 'the classic multiplier is unchanged');
    const twisting = { mode: 'dice', motion: { ride: 3 }, diceChoices: new Map([['a', 'ride'], ['b', 'bank']]) };
    assert.deepEqual(['a', 'b', 'c'].map(key => answerStake(twisting, key)), [3, 1, 1]);
    assert.equal(answerStake({ ...twisting, classicRules: true }, 'a'), 1, 'classic rules ignore a stale choice');
  });

  const player = (id, score = 0, team) => ({ id, name: id.toUpperCase(), avatar: undefined, score, team });
  const hand = ({ players, answers, teams = [], here = [] }) => ({
    mode: 'wheel', scoring: { base: 500 }, teams, players: new Map(players.map(entry => [entry.id, entry])),
    answers: new Map(answers), questionPresence: new Set(here), liveConnections: new Map(),
  });
  const byScore = (a, b) => b.score - a.score;

  test('Danger: a wrong answer loses the base points, never below zero; no answer loses nothing', () => {
    const room = hand({ players: [player('a', 800), player('b', 200), player('c', 900), player('d', 0)],
      answers: [['a', { won: false }], ['b', { won: false }], ['d', { won: false }], ['e', { won: true }]] });
    const result = scoreDanger(room, { type: 'choice' }, []);
    assert.deepEqual([...room.players.values()].map(entry => entry.score), [300, 0, 900, 0]);
    assert.deepEqual([room.answers.get('a').lost, room.answers.get('b').lost, room.answers.get('d').lost], [500, 200, 0]);
    assert.deepEqual(result, { twist: 'danger', cost: 500, wrong: 3, passed: 0, type: 'choice' });
    // Teams: the loss comes out of the team's tally before it is averaged.
    const teams = hand({ players: [player('a', 800, 0), player('b', 100, 1)], teams: [{ id: 0 }, { id: 1 }], answers: [['a', { won: false }], ['b', { won: false }]] });
    const tallies = [0, 0];
    scoreDanger(teams, { type: 'boolean' }, tallies);
    assert.deepEqual(tallies, [-500, -100]);
  });

  test('Steal: the fastest right answer takes from the leader who was here, at most what the leader has', () => {
    const room = hand({ players: [player('a', 1500), player('b', 2000), player('c', 300), player('d', 5000)],
      answers: [['c', { won: true, elapsed: 900 }], ['a', { won: true, elapsed: 400 }], ['b', { won: false, elapsed: 100 }]], here: ['a', 'b', 'c'] });
    const result = scoreSteal(room, { comparePlayers: byScore, compareTeams: byScore, present: [] });
    // d leads but slept through the question, so b (here, and the leader among those here) is robbed by a (fastest right).
    assert.deepEqual([result.outcome, result.thief.id, result.victim.id, result.amount], ['stolen', 'a', 'b', 500]);
    assert.deepEqual([...room.players.values()].map(entry => entry.score), [2000, 1500, 300, 5000]);
    assert.equal(room.answers.get('a').stole, 500);
    // The thief leading already robs the next highest; a leader with 120 loses 120.
    const poor = hand({ players: [player('a', 900), player('b', 120)], answers: [['a', { won: true, elapsed: 5 }]], here: ['a', 'b'] });
    assert.equal(scoreSteal(poor, { comparePlayers: byScore, compareTeams: byScore, present: [] }).amount, 120);
    assert.deepEqual([poor.players.get('a').score, poor.players.get('b').score], [1020, 0]);
    // Nobody right, or nobody with points to take.
    assert.equal(scoreSteal(hand({ players: [player('a', 900)], answers: [['a', { won: false, elapsed: 5 }]] }), { comparePlayers: byScore, compareTeams: byScore, present: [] }).outcome, 'nobody');
    assert.equal(scoreSteal(hand({ players: [player('a'), player('b')], answers: [['a', { won: true, elapsed: 5 }]], here: ['b'] }), { comparePlayers: byScore, compareTeams: byScore, present: [] }).outcome, 'empty');
    // Teams: the thief's team takes from the leading team that had someone here.
    const teams = [{ id: 0, score: 100 }, { id: 1, score: 3000 }, { id: 2, score: 800 }];
    const teamRoom = hand({ players: [player('a', 0, 0), player('b', 0, 1), player('c', 0, 2)], teams, answers: [['a', { won: true, elapsed: 50 }]] });
    const stolen = scoreSteal(teamRoom, { comparePlayers: byScore, compareTeams: byScore, present: [1, 0, 1] });
    assert.deepEqual([stolen.team, stolen.victimTeam, stolen.amount], [0, 2, 500], 'team 1 had nobody here');
    assert.deepEqual(teams.map(team => team.score), [600, 3000, 300]);
  });

  test('what each screen may see: the TV a count, then riders after the reveal; a phone only its own choice', () => {
    const room = { mode: 'dice', phase: 'ready', players: new Map([['a', player('a')], ['b', player('b')]]), answers: new Map(),
      diceChoices: new Map([['a', 'ride']]), motion: null };
    assert.deepEqual(publicTwist(room, 'host', { isHost: true }), { rules: 'ride', chosen: 1 });
    assert.deepEqual(publicTwist(room, 'a', { isHost: false }), { rules: 'ride', chosen: 1, own: 'ride' });
    assert.deepEqual(publicTwist(room, 'b', { isHost: false }), { rules: 'ride', chosen: 1, own: null });
    Object.assign(room, { phase: 'question', motion: { dice: [5, 6], sum: 11, ride: 3 } });
    assert.deepEqual(publicTwist(room, 'host', { isHost: true }), { rules: 'ride' });
    assert.deepEqual(publicTwist(room, 'b', { isHost: false }), { rules: 'ride', own: null, stake: 1 });
    room.answers.set('a', { won: true, points: 3000 });
    room.twistResult = rideResult(room);
    room.phase = 'reveal';
    assert.deepEqual(publicTwist(room, 'host', { isHost: true }).result.riders.map(row => [row.id, row.won, row.points]), [['a', true, 3000]]);
    assert.equal(publicTwist(room, 'b', { isHost: false }).result, undefined, 'never on another phone');
    assert.equal(publicTwist({ ...room, classicRules: true }, 'host', { isHost: true }), undefined);
  });
});

const quickSettings = { category: 'mixed', count: 5, seconds: 0 };
const advance = (g, at) => g.post('/advance', g.host, { game: at.game, phase: at.phase, index: at.index, lobbyVersion: at.lobbyVersion, clockVersion: at.clockVersion });
const roll = (g, key, at) => g.post('/roll', key, { game: at.game, index: at.index });
const choose = (g, key, choice, at) => g.post('/dice-choice', key, { game: at.game, index: at.index, choice });
const toPhase = (g, phase) => until(async () => { const at = await g.state(); return at.phase === phase && at; }, phase, 8000);

describe('Dice Rally on a real server', { concurrency: true }, () => {
  let server;
  // Question 1 rolls 3 + 4 (riders ×2), question 2 rolls 1 + 2 (riders bust), question 3 rolls 6 + 6 (×3).
  before(async () => { server = await startServer({ TEST_DICE_ROLLS: '3-4,1-2,6-6' }); });
  after(() => server?.stop());

  // Everyone answers True: a quiz of true statements, so every answer is right and the stake alone differs.
  const truths = { title: 'Truths', questions: Array.from({ length: 5 }, (_, i) => ({ type: 'boolean', prompt: `Twist truth ${i + 1} is true.`, correct: 0 })) };

  test('bank or ride: private until the reveal, scored once, with absent and undecided players banked', async () => {
    const g = await makeRoom(server, { mode: 'dice', ...quickSettings, customQuiz: truths }, ['Ada', 'Bo', 'Cy', 'Di']);
    const [ada, bo, cy, di] = g.keys;
    assert.equal((await g.press()).status, 204);
    let at = await g.state();
    assert.deepEqual([at.phase, at.twist], ['ready', { rules: 'ride', chosen: 0 }]);
    assert.equal(at.classicRules, false);

    // Stale, invalid and unauthorised choices.
    assert.equal((await choose(g, ada, 'maybe', at)).status, 400);
    assert.equal((await choose(g, g.host, 'ride', at)).status, 403, 'the TV is not a player');
    assert.equal((await g.post('/dice-choice', ada, { game: at.game, index: at.index + 1, choice: 'ride' })).status, 409);
    assert.equal((await g.post('/dice-choice', ada, { game: at.game - 1, index: at.index, choice: 'ride' })).status, 409);
    // A change of mind before the roll, then a double tap.
    assert.equal((await choose(g, ada, 'bank', at)).status, 204);
    assert.equal((await choose(g, ada, 'ride', at)).status, 204);
    assert.equal((await choose(g, ada, 'ride', at)).status, 204);
    assert.equal((await choose(g, bo, 'bank', at)).status, 204);
    // Cy is here but never chooses; Di's phone is away for the whole game.
    const tv = await g.state();
    assert.deepEqual(tv.twist, { rules: 'ride', chosen: 2 }, 'the TV counts, and never says who');
    const boView = await g.state(bo);
    assert.deepEqual(boView.twist, { rules: 'ride', chosen: 2, own: 'bank' });
    const cyView = await g.state(cy);
    assert.equal(cyView.twist.own, null);
    for (const view of [tv, boView, cyView]) assert.doesNotMatch(JSON.stringify(view), /"ride","won"|riders/, 'no rider list before the reveal');
    assert.equal((await g.state(ada)).twist.own, 'ride');

    assert.equal((await roll(g, ada, at)).status, 204);
    assert.equal((await choose(g, bo, 'ride', at)).status, 409, 'choices lock with the roll');
    at = await toPhase(g, 'question');
    assert.deepEqual([at.motion.dice, at.motion.sum, at.motion.ride, at.motion.multiplier], [[3, 4], 7, 2, undefined]);
    assert.equal(at.twist.result, undefined);
    assert.deepEqual([(await g.state(ada)).twist.stake, (await g.state(bo)).twist.stake, (await g.state(cy)).twist.stake], [2, 1, 1]);
    for (const key of [ada, bo, cy]) assert.equal((await g.answer(key, 0, at)).status, 204);
    assert.equal((await advance(g, at)).status, 204);
    assert.equal((await advance(g, at)).status, 204, 'a double press of Reveal');
    const shown = await g.state();
    assert.equal(shown.phase, 'reveal');
    const earned = await Promise.all([ada, bo, cy].map(async key => (await g.state(key)).earned));
    assert.deepEqual(earned, [2000, 1000, 1000], 'the rider doubled; Bo banked and Cy, undecided, banked too');
    assert.deepEqual(shown.players.map(row => [row.name, row.score]).sort(), [['Ada', 2000], ['Bo', 1000], ['Cy', 1000], ['Di', 0]]);
    assert.deepEqual(shown.twist.result.riders.map(row => [row.name, row.won]), [['Ada', true]]);
    assert.deepEqual([shown.twist.result.riderCount, shown.twist.result.banked, shown.twist.result.ride], [1, 3, 2]);
    assert.equal((await g.state(bo)).twist.result, undefined, 'the rider list is for the TV only');
    assert.match(JSON.stringify(await g.state(cy)), /"own":null/);

    // Question 2: everyone rides and the dice bust.
    assert.equal((await advance(g, shown)).status, 204);
    at = await toPhase(g, 'ready');
    assert.deepEqual(at.twist, { rules: 'ride', chosen: 0 }, 'a fresh choice for every roll');
    assert.equal((await g.state(ada)).twist.own, null);
    for (const key of [ada, bo]) assert.equal((await choose(g, key, 'ride', at)).status, 204);
    assert.equal((await roll(g, g.host, at)).status, 204, 'the TV can roll too');
    at = await toPhase(g, 'question');
    assert.equal(at.motion.ride, 0);
    for (const key of [ada, bo, cy]) assert.equal((await g.answer(key, 0, at)).status, 204);
    assert.equal((await advance(g, at)).status, 204);
    await toPhase(g, 'reveal');
    assert.deepEqual(await Promise.all([ada, bo, cy].map(async key => (await g.state(key)).earned)), [0, 0, 1000], 'riders bust, the undecided player banked');
    const after2 = await g.state();
    assert.deepEqual(after2.players.map(row => [row.name, row.score]).sort(), [['Ada', 2000], ['Bo', 1000], ['Cy', 2000], ['Di', 0]]);
    assert.equal(after2.players.find(row => row.name === 'Di').score, 0, 'absent all game: banked, nothing lost');
    void di;
  });

  test('classic rules: the roll sets everyone’s multiplier and there is no choice to make', async () => {
    const g = await makeRoom(server, { mode: 'dice', ...quickSettings, classicRules: true, customQuiz: truths }, ['Ada', 'Bo']);
    assert.equal((await g.press()).status, 204);
    let at = await g.state();
    assert.deepEqual([at.classicRules, at.twist], [true, undefined]);
    assert.equal((await choose(g, g.keys[0], 'ride', at)).status, 409);
    assert.equal((await roll(g, g.keys[0], at)).status, 204);
    at = await toPhase(g, 'question');
    assert.deepEqual([at.motion.multiplier, at.motion.ride], [2, undefined]);
    for (const key of g.keys) assert.equal((await g.answer(key, 0, at)).status, 204);
    assert.equal((await advance(g, at)).status, 204);
    await toPhase(g, 'reveal');
    assert.deepEqual(await Promise.all(g.keys.map(async key => (await g.state(key)).earned)), [2000, 2000]);
    assert.equal((await server.call('', { body: { seenQuestions: [], mode: 'dice', ...quickSettings, classicRules: 'yes' } })).status, 400);
  });

  test('teams: each player stakes for themselves and the team averages over those here', async () => {
    const g = await makeRoom(server, { mode: 'dice', ...quickSettings, playStyle: 'teams', teamCount: 2, customQuiz: truths }, ['Ada', 'Bo', 'Cy', 'Di']);
    const ids = new Map();
    for (const key of g.keys) ids.set((await g.state(key)).player.id, key);
    assert.equal((await g.press()).status, 204);
    let at = await g.state();
    const members = at.teams.map(team => team.members.map(member => ids.get(member.id)));
    // Team 0: one rider, one banker. Team 1: one banker, the other away.
    assert.equal((await choose(g, members[0][0], 'ride', at)).status, 204);
    assert.equal((await choose(g, members[0][1], 'bank', at)).status, 204);
    assert.equal((await choose(g, members[1][0], 'bank', at)).status, 204);
    assert.equal((await roll(g, g.host, at)).status, 204);
    at = await toPhase(g, 'question');
    for (const key of [members[0][0], members[0][1], members[1][0]]) assert.equal((await g.answer(key, 0, at)).status, 204);
    assert.equal((await advance(g, at)).status, 204);
    const shown = await toPhase(g, 'reveal');
    assert.deepEqual(shown.teams.map(team => team.roundPoints), [1500, 1000], '(2000 + 1000) / 2, and 1000 / 1 present');
  });
});

describe('Spin the Wheel on a real server', { concurrency: true }, () => {
  let server;
  // Question 1 Straight, 2 Steal, 3 Danger, 4 Double (tests only; a real wheel draws from its bag).
  before(async () => { server = await startServer({ TEST_WHEEL_TWISTS: 'straight,steal,danger,double' }); });
  after(() => server?.stop());

  // True or false questions: of two players answering opposite ways, exactly one is right.
  const spin = async (g, at) => { assert.equal((await roll(g, g.host, at)).status, 204); return toPhase(g, 'question'); };
  const reveal = async (g, at) => { assert.equal((await advance(g, at)).status, 204); assert.equal((await advance(g, at)).status, 204, 'double press'); return toPhase(g, 'reveal'); };
  const scores = async (g, keys) => Promise.all(keys.map(async key => (await g.state(key)).player.score));

  test('Straight, Steal, Danger and Double, each scored once; absent players are never robbed or charged', async () => {
    const g = await makeRoom(server, { mode: 'wheel', ...quickSettings, format: 'boolean' }, ['Ada', 'Bo', 'Cy', 'Di', 'Ed']);
    const [ada, bo, cy, di, ed] = g.keys;
    assert.equal((await g.press()).status, 204);
    let at = await toPhase(g, 'ready');
    assert.deepEqual(at.twist, { rules: 'twist' }, 'no twist until the spin');
    // 1 · Straight: Ada says True, Bo says False. One of them leads with 1000.
    at = await spin(g, at);
    assert.equal(at.twist.twist, 'straight');
    assert.equal(at.question.type, 'boolean');
    await g.answer(ada, 0, at); await g.answer(bo, 1, at);
    let shown = await reveal(g, at);
    const [leader, other] = (await g.state(ada)).answerCorrect ? [ada, bo] : [bo, ada];
    assert.deepEqual(await scores(g, [leader, other]), [1000, 0]);
    // 2 · Steal: Cy and Di answer first (one of them right, and fastest right); the leader is here but slow.
    assert.equal((await advance(g, shown)).status, 204);
    at = await spin(g, await toPhase(g, 'ready'));
    assert.equal(at.twist.twist, 'steal');
    const cyView = await g.state(cy);
    assert.equal(cyView.twist.twist, 'steal', 'every phone sees the twist');
    await g.answer(cy, 0, at); await g.answer(di, 1, at);
    await g.state(leader);
    shown = await reveal(g, at);
    const thief = (await g.state(cy)).answerCorrect ? cy : di;
    const thiefName = thief === cy ? 'Cy' : 'Di';
    assert.deepEqual(await scores(g, [leader, thief]), [0, 2000], 'the leader’s 1000 taken, on top of the thief’s own 1000');
    assert.equal(shown.twist.result.outcome, 'stolen');
    assert.equal(shown.twist.result.thief.name, thiefName);
    assert.equal(shown.twist.result.amount, 1000);
    assert.equal((await g.state(thief)).twist.stole, 1000);
    assert.equal((await g.state(leader)).twist.robbed, 1000);
    assert.equal((await g.state(ed)).twist.robbed, undefined, 'nobody else is told they were robbed');
    // 3 · Danger: the thief answers both ways via two players; a wrong answer costs 1000; Ed (away) loses nothing.
    assert.equal((await advance(g, shown)).status, 204);
    at = await spin(g, await toPhase(g, 'ready'));
    assert.equal(at.twist.twist, 'danger');
    const victim = thief === cy ? di : cy;
    await g.answer(thief, 0, at); await g.answer(victim, 1, at);
    shown = await reveal(g, at);
    const thiefRight = (await g.state(thief)).answerCorrect;
    const [thiefScore] = await scores(g, [thief]);
    assert.equal(thiefScore, thiefRight ? 3000 : 1000, 'right: +1000; wrong: −1000');
    assert.equal(shown.twist.result.wrong, 1);
    // The wrong one loses 1000, or nothing if they had nothing (the earlier wrong answerer still has 0).
    assert.equal((await g.state(thiefRight ? victim : thief)).twist.lost, thiefRight ? 0 : 1000);
    // 4 · Double.
    assert.equal((await advance(g, shown)).status, 204);
    at = await spin(g, await toPhase(g, 'ready'));
    assert.equal(at.twist.twist, 'double');
    await g.answer(ada, 0, at); await g.answer(bo, 1, at);
    await reveal(g, at);
    const doubled = (await g.state(ada)).answerCorrect ? ada : bo;
    assert.equal((await g.state(doubled)).earned, 2000);
    assert.equal((await g.state(ed)).player.score, 0, 'away all game: never charged or robbed');
  });

  test('Steal names nobody while scores are hidden between checkpoints, and classic rules have no twist', async () => {
    const g = await makeRoom(server, { mode: 'wheel', ...quickSettings, format: 'boolean', scoreInterval: 3 }, ['Ada', 'Bo', 'Cy', 'Di']);
    const [ada, bo, cy, di] = g.keys;
    assert.equal((await g.press()).status, 204);
    let at = await spin(g, await toPhase(g, 'ready'));
    await g.answer(ada, 0, at); await g.answer(bo, 1, at);
    let shown = await reveal(g, at);
    const leader = (await g.state(ada)).answerCorrect ? ada : bo;
    assert.equal((await advance(g, shown)).status, 204);
    at = await spin(g, await toPhase(g, 'ready'));
    await g.answer(cy, 0, at); await g.answer(di, 1, at); await g.state(leader);
    shown = await reveal(g, at);
    assert.equal(shown.twist.result.outcome, 'stolen');
    assert.equal(shown.twist.result.victim, undefined, 'the leader is not named while scores are hidden');
    assert.equal((await g.state(leader)).twist.robbed, undefined);

    const plain = await makeRoom(server, { mode: 'wheel', ...quickSettings, classicRules: true }, ['Ada']);
    assert.equal((await plain.press()).status, 204);
    at = await spin(plain, await toPhase(plain, 'ready'));
    assert.deepEqual([at.classicRules, at.twist, at.motion.twist], [true, undefined, undefined]);
  });
});

describe('a sealed handover in the middle of each game', () => {
  const secret = 'wheel-dice-twists-seal-key-0123456789';
  let first, second;
  after(async () => { await first?.stop(); await second?.stop(); });

  test('Dice Rally keeps every private choice before the roll; the wheel keeps its twist mid-question', async () => {
    first = await startServer({ ROOM_SEAL_KEY: secret, TEST_DICE_ROLLS: '5-6', TEST_WHEEL_TWISTS: 'double' });
    const truths = { title: 'Seal', questions: Array.from({ length: 5 }, (_, i) => ({ type: 'boolean', prompt: `Sealed truth ${i + 1} is true.`, correct: 0 })) };
    const dice = await makeRoom(first, { mode: 'dice', ...quickSettings, customQuiz: truths }, ['Ada', 'Bo']);
    assert.equal((await dice.press()).status, 204);
    let at = await dice.state();
    assert.equal((await choose(dice, dice.keys[0], 'ride', at)).status, 204);
    const wheel = await makeRoom(first, { mode: 'wheel', ...quickSettings }, ['Ada']);
    assert.equal((await wheel.press()).status, 204);
    const spun = await (async () => { assert.equal((await roll(wheel, wheel.host, await wheel.state())).status, 204); return toPhase(wheel, 'question'); })();
    assert.equal(spun.twist.twist, 'double');
    const copies = await Promise.all([dice, wheel].map(async g => (await first.call('/' + g.code + '/keep', { key: g.host })).body));
    assert.deepEqual(first.warnings.filter(line => /left out/.test(line)), [], 'nothing but timers is left out of the copy');
    await first.stop();
    await pause(300);
    second = await startServer({ ROOM_SEAL_KEY: secret, TEST_DICE_ROLLS: '5-6', TEST_WHEEL_TWISTS: 'double' });
    for (const [g, copy] of [[dice, copies[0]], [wheel, copies[1]]]) assert.equal((await second.call('/restore', { key: g.host, body: copy })).status, 201);
    const d = roomOn(second, dice);
    at = await d.state();
    assert.deepEqual([at.phase, at.twist], ['ready', { rules: 'ride', chosen: 1 }], 'the TV still sees only a count');
    assert.equal((await d.state(dice.keys[0])).twist.own, 'ride', 'Ada’s choice came back');
    assert.equal((await d.state(dice.keys[1])).twist.own, null, 'and Bo still cannot see it');
    assert.equal((await roll(d, d.host, at)).status, 204);
    at = await toPhase(d, 'question');
    for (const key of dice.keys) assert.equal((await d.answer(key, 0, at)).status, 204);
    assert.equal((await advance(d, at)).status, 204);
    await toPhase(d, 'reveal');
    assert.deepEqual(await Promise.all(dice.keys.map(async key => (await d.state(key)).earned)), [3000, 1000], '11 trebles the rider');

    const w = roomOn(second, wheel);
    const back = await w.state();
    assert.deepEqual([back.phase, back.twist.twist], ['question', 'double']);
    const answer = await w.answer(wheel.keys[0], 0, back);
    assert.equal(answer.status, 204);
    assert.equal((await advance(w, back)).status, 204);
    const done = await toPhase(w, 'reveal');
    const mine = await w.state(wheel.keys[0]);
    if (mine.answerCorrect) assert.equal(mine.earned, 2000, 'Double after the handover');
    assert.equal(done.twist.twist, 'double');
  });
});
