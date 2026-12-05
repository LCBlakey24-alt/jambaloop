// Team averages and absent players (owner, 5 December 2026). In Classic teams, Team Showdown and Board Race a
// team's points for a question are divided by the members who were here during the question or answered, not by
// the full team size. A team with nobody here scores 0. Scored once, at the reveal, from the server's own record.
// See docs/FAIR_TO_ABSENT_PLAYERS_2026-12-05.md.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { scoreShowdownRound } from '../public/showdown.js';
import { makeRoom, startServer, until } from './fair-absent-helpers.js';

const trueQuiz = title => ({ title, questions: Array.from({ length: 5 }, (_, i) => ({ type: 'boolean', prompt: `${title} statement ${i + 1} is true.`, correct: 0 })) });

describe('Team Showdown round scoring', () => {
  test('averages over the members who were here; without that record the whole team counts, as before', () => {
    const teams = () => [{ id: 0, size: 2, score: 0 }, { id: 1, size: 2, score: 0 }];
    // Team 0: one member scored 900, the other was away. Team 1: both here, 1000 between them.
    const fair = teams();
    assert.equal(scoreShowdownRound(fair, [900, 1000], 0, false, [1, 2]).winner, 0, '900 each beats 500 each');
    const old = teams();
    assert.equal(scoreShowdownRound(old, [900, 1000], 0, false).winner, 1, 'an older room keeps the full-size rule');
    // A team with nobody here has an average of 0, not a tie with everyone.
    const empty = teams();
    assert.equal(scoreShowdownRound(empty, [0, 400], 0, false, [0, 2]).winner, 1);
    assert.equal(scoreShowdownRound(teams(), [0, 0], 0, false, [0, 0]).margin, 'empty');
  });
});

describe('team averages on a real server', { concurrency: true }, () => {
  let server;
  before(async () => { server = await startServer(); });
  after(() => server?.stop());

  // Seat the players, learn each one's public id in the lobby (before any question is open, so it is not a sign of
  // life during one), start, and return who is in which team.
  async function teamGame(settings, names) {
    const g = await makeRoom(server, settings, names);
    const ids = new Map();
    for (const key of g.keys) ids.set((await g.state(key)).player.id, key);
    assert.equal((await g.press()).status, 204);
    const tv = await g.state();
    const members = tv.teams.map(team => team.members.map(member => ids.get(member.id)));
    return { g, members };
  }

  // Play one question: `plan` gives each team's members a part, in member order: 'answer' (answers option 0),
  // 'here' (the phone is awake during the question but does not answer) or 'away' (nothing at all).
  async function playQuestion(g, members, plan, at) {
    const answering = [];
    for (const [team, keys] of members.entries()) {
      for (const [seat, key] of keys.entries()) {
        const part = plan[team][seat] ?? 'away';
        if (part === 'here') assert.equal((await g.state(key)).phase, 'question');
        if (part === 'answer') { assert.equal((await g.answer(key, 0, at)).status, 204); answering.push(key); }
      }
    }
    if ((await g.state()).phase === 'question') assert.equal((await g.press(g.host, at)).status, 204);
    const tv = await g.state();
    assert.equal(tv.phase, 'reveal');
    const earned = new Map();
    for (const key of answering) earned.set(key, (await g.state(key)).earned ?? 0);
    return { tv, earned };
  }

  const expected = (members, plan, earned, precision) => members.map((keys, team) => {
    const present = keys.filter((_, seat) => (plan[team][seat] ?? 'away') !== 'away').length;
    const sum = keys.reduce((total, key) => total + (earned.get(key) ?? 0), 0);
    return { present, points: present ? Math.round(precision * sum / present) / precision : 0 };
  });

  test('Classic teams: divided by those here, a team with nobody here scores 0, and the score is taken once', async () => {
    const { g, members } = await teamGame({ mode: 'classic', playStyle: 'teams', teamCount: 3, category: 'mixed', count: 5, seconds: 0, customQuiz: trueQuiz('Teams') }, ['Ada', 'Bo', 'Cy', 'Di', 'Ed', 'Flo']);
    assert.deepEqual(members.map(keys => keys.length), [2, 2, 2]);
    const at = await g.state();
    const plan = [['answer', 'away'], ['answer', 'here'], ['away', 'away']];
    const { tv, earned } = await playQuestion(g, members, plan, at);
    for (const key of earned.keys()) assert.ok(earned.get(key) > 0, 'True is right');
    const want = expected(members, plan, earned, 1);
    assert.deepEqual(tv.teams.map(team => team.roundPresent), want.map(row => row.present));
    assert.deepEqual(tv.teams.map(team => team.roundPoints), want.map(row => row.points));
    assert.equal(tv.teams[0].roundPoints, earned.get(members[0][0]), 'one member here: their full points, not half');
    assert.equal(tv.teams[2].roundPoints, 0);
    const scores = tv.teams.map(team => team.score);
    assert.deepEqual(scores, want.map(row => row.points));
    // A late, duplicate Reveal and the away phones waking after the reveal change nothing.
    assert.equal((await g.press(g.host, at)).status, 204);
    for (const key of members.flat()) await g.state(key);
    assert.deepEqual((await g.state()).teams.map(team => team.score), scores, 'scored exactly once');
  });

  test('Board Race: divided by those here, to the hundredth, scored once', async () => {
    const { g, members } = await teamGame({ mode: 'board', teamCount: 2, category: 'mixed', count: 12, seconds: 0 }, ['Ada', 'Bo', 'Cy', 'Di']);
    const ready = await g.state();
    assert.equal(ready.phase, 'ready');
    assert.equal((await g.post('/roll', g.host, { game: ready.game, index: ready.index })).status, 204);
    const at = await until(async () => { const now = await g.state(); return now.phase === 'question' && now; }, 'the Board Race question');
    const plan = [['answer', 'away'], ['answer', 'here']];
    const { tv, earned } = await playQuestion(g, members, plan, at);
    const want = expected(members, plan, earned, 100);
    assert.deepEqual(tv.teams.map(team => team.roundPresent), [1, 2]);
    assert.deepEqual(tv.teams.map(team => team.roundPoints), want.map(row => row.points));
    const scores = tv.teams.map(team => team.score);
    assert.equal((await g.press(g.host, at)).status, 204);
    assert.deepEqual((await g.state()).teams.map(team => team.score), scores, 'scored exactly once');
  });

  test('Team Showdown: the round goes to the better average of those here, even when the absent member\'s team answered slower', async () => {
    const { g, members } = await teamGame({ mode: 'showdown', teamCount: 2, category: 'mixed', count: 5, seconds: 0, customQuiz: trueQuiz('Showdown') }, ['Ada', 'Bo', 'Cy', 'Di']);
    const at = await g.state();
    assert.equal(at.phase, 'question');
    // Team 1 answers first (faster) with one member here and not answering; team 0 answers later with its other
    // member away. Under the old full-size rule team 1 would take the round on speed; now team 0 does.
    assert.equal((await g.state(members[1][1])).phase, 'question');
    assert.equal((await g.answer(members[1][0], 0, at)).status, 204);
    await new Promise(resolve => setTimeout(resolve, 400));
    assert.equal((await g.answer(members[0][0], 0, at)).status, 204);
    assert.equal((await g.press(g.host, at)).status, 204);
    const tv = await g.state();
    assert.deepEqual(tv.teams.map(team => team.roundPresent), [1, 2]);
    assert.equal(tv.showdownRound.winner, tv.teams[0].id);
    assert.deepEqual(tv.teams.map(team => team.score), [1, 0]);
    assert.equal((await g.press(g.host, at)).status, 204);
    assert.deepEqual((await g.state()).teams.map(team => team.score), [1, 0], 'scored exactly once');
  });
});
