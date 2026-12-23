// Fair to absent players, the leftovers (owner, 8 December 2026). Three gaps the 5 December batch left as is:
//  1. Knockout teams divided their points by the whole team, away phones included.
//  2. Board Race's right answers per player (a tie-break) divided by the whole team.
//  3. A phone asleep with a half-open stream counted as here however long it had done nothing.
// The rules: an away member no longer pulls a Knockout team down (a knocked-out member still does: out of play,
// not away); Board Race's tie-break counts right answers per member who was here; and a phone with an open stream
// that has sat through two whole questions without a single request, and been silent for a minute, is treated as
// away until it next does anything. Results are unchanged when everyone is here. See
// docs/FAIR_TO_ABSENT_PLAYERS_2026-12-05.md.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { dozingMs, dozingQuestions, presentDuringQuestion, responseTarget, spendFreeMiss, touchPlayer, watchQuestionPresence } from '../room-presence.js';
import { makeRoom, openStream, startServer, until } from './fair-absent-helpers.js';
import { choiceRowsForAudit } from '../questions.js';

const trueQuiz = (title, count = 5) => ({ title, questions: Array.from({ length: count }, (_, i) => ({ type: 'boolean', prompt: `${title} statement ${i + 1} is true.`, correct: 0 })) });
// Test-only answers from the authored catalogue. Board Race intentionally does
// not accept custom quizzes, so exercise its real random draw without guessing.
const boardAnswers = new Map(choiceRowsForAudit().map(({row}) => [row[0], row[1]]));
const blankPlayer = name => ({ id: 'id-' + name, name, score: 0, wins: 0, streak: 0, bestStreak: 0, misses: 0, rounds: [], lives: 3 });
function engineRoom(names, here, lastSeenAgo = 0) {
  const players = new Map(names.map(name => [name, blankPlayer(name)]));
  return { players, waiting: new Map(), answers: new Map(), lastSeen: new Map(names.map(name => [name, Date.now() - lastSeenAgo])),
    liveConnections: new Map(here.map(name => [name, openStream()])), index: 0, phase: 'question' };
}

describe('a phone asleep with its stream still open', () => {
  test('counts as away only after two whole silent questions and a silent minute; any request brings it back at once', () => {
    assert.equal(dozingQuestions, 2);
    assert.ok(dozingMs >= 60_000, 'a minute at least, never seconds');
    // Both streams are open. Ada answers every question; Bo's phone never sends anything.
    const room = engineRoom(['Ada', 'Bo'], ['Ada', 'Bo'], 5 * 60_000);
    for (let question = 0; question < dozingQuestions; question++) {
      watchQuestionPresence(room);
      touchPlayer(room, 'Ada');
      assert.equal(presentDuringQuestion(room, 'Bo'), true, `question ${question + 1}: still counted as here`);
    }
    watchQuestionPresence(room);
    touchPlayer(room, 'Ada');
    assert.equal(presentDuringQuestion(room, 'Ada'), true, 'the player who keeps answering is here');
    assert.equal(presentDuringQuestion(room, 'Bo'), false, 'two whole questions without a request: away');
    assert.equal(spendFreeMiss(room, 'Bo'), true, 'so a missed answer is the free miss');
    // Any sign of life during the question counts: Bo is here again, and the count starts over.
    touchPlayer(room, 'Bo');
    assert.equal(presentDuringQuestion(room, 'Bo'), true);
    watchQuestionPresence(room);
    assert.equal(room.players.get('Bo').quietQuestions, 0);
    assert.equal(presentDuringQuestion(room, 'Bo'), true);
  });

  test('silent questions alone are not enough: a phone heard from within the minute is here', () => {
    const room = engineRoom(['Ada', 'Bo'], ['Ada', 'Bo'], 20_000);
    for (let question = 0; question <= dozingQuestions + 2; question++) watchQuestionPresence(room);
    assert.ok(room.players.get('Bo').quietQuestions > dozingQuestions);
    assert.equal(presentDuringQuestion(room, 'Bo'), true, 'quick questions, but only 20 seconds of silence');
  });

  test('never decides who the question waits for, so a slow player is never locked out', () => {
    const room = engineRoom(['Ada', 'Bo'], ['Ada', 'Bo'], 5 * 60_000);
    for (let question = 0; question <= dozingQuestions; question++) watchQuestionPresence(room);
    assert.equal(presentDuringQuestion(room, 'Bo'), false);
    room.answers.set('Ada', { option: 0 });
    assert.equal(responseTarget(room), 2, 'the question still waits for Bo as before');
  });

  test('a copy from an older server, with no record of activity, keeps everyone with an open stream as here', () => {
    const room = engineRoom(['Ada', 'Bo'], ['Ada', 'Bo'], 5 * 60_000);
    watchQuestionPresence(room);
    delete room.questionActivity;
    room.players.get('Bo').quietQuestions = 9;
    assert.equal(presentDuringQuestion(room, 'Bo'), true);
  });
});

describe('Knockout and Board Race teams on a real server', { concurrency: true }, () => {
  let server;
  before(async () => { server = await startServer(); });
  after(() => server?.stop());

  async function teamGame(settings, names) {
    const g = await makeRoom(server, settings, names);
    const ids = new Map();
    for (const key of g.keys) ids.set((await g.state(key)).player.id, key);
    assert.equal((await g.press()).status, 204);
    const tv = await g.state();
    const members = tv.teams.map(team => team.members.map(member => ids.get(member.id)));
    return { g, members };
  }

  // `plan[team][seat]`: 'answer' (known right), 'wrong', 'here' (awake, no answer) or 'away'.
  async function playQuestion(g, members, plan) {
    const at = await g.state();
    assert.equal(at.phase, 'question');
    let correctOption = 0; // The Knockout fixtures use True statements.
    if (at.mode === 'board') {
      assert.equal(at.question.correct, undefined, 'the live TV does not receive the answer key');
      assert.ok(boardAnswers.has(at.question.prompt), 'the authored catalogue covers this Board question');
      correctOption = at.question.options.indexOf(boardAnswers.get(at.question.prompt));
      assert.ok(correctOption >= 0, 'the authored answer appears in the actual shuffled options');
    }
    const earned = new Map();
    for (const [team, keys] of members.entries()) {
      for (const [seat, key] of keys.entries()) {
        const part = plan[team][seat] ?? 'away';
        if (part === 'here') assert.equal((await g.state(key)).phase, 'question');
        if (part === 'answer' || part === 'wrong') assert.equal((await g.answer(key,
          part === 'answer' ? correctOption : (correctOption + 1) % at.question.options.length, at)).status, 204);
      }
    }
    if ((await g.state()).phase === 'question') assert.equal((await g.press(g.host, at)).status, 204);
    // Knockout shows the hearts first; one more press brings its answers.
    if ((await g.state()).phase === 'hearts') assert.equal((await g.press()).status, 204);
    const tv = await g.state();
    assert.equal(tv.phase, 'reveal');
    for (const [team, keys] of members.entries()) for (const [seat, key] of keys.entries()) {
      if (plan[team][seat] === 'answer') earned.set(key, (await g.state(key)).earned ?? 0);
    }
    return { tv, at, earned };
  }

  test('Knockout teams: an away member no longer halves the team; everyone here gives the same average as before', async () => {
    const { g, members } = await teamGame({ mode: 'knockout', playStyle: 'teams', teamCount: 2, category: 'mixed', count: 5, seconds: 0, customQuiz: trueQuiz('Knockout') }, ['Ada', 'Bo', 'Cy', 'Di']);
    const first = await playQuestion(g, members, [['answer', 'answer'], ['answer', 'answer']]);
    for (const [team, keys] of members.entries()) {
      const sum = keys.reduce((total, key) => total + first.earned.get(key), 0);
      assert.equal(first.tv.teams[team].roundPoints, Math.round(sum / keys.length), 'everyone here: the whole-team average');
      assert.equal(first.tv.teams[team].roundPresent, keys.length);
    }
    assert.equal((await g.press(g.host, first.tv)).status, 204);
    const second = await playQuestion(g, members, [['answer', 'away'], ['answer', 'here']]);
    assert.deepEqual(second.tv.teams.map(team => team.roundPresent), [1, 2]);
    assert.equal(second.tv.teams[0].roundPoints, second.earned.get(members[0][0]), 'one member here: their full points, not half');
    const scores = second.tv.teams.map(team => team.score);
    assert.equal((await g.press(g.host, second.at)).status, 204);
    assert.deepEqual((await g.state()).teams.map(team => team.score), scores, 'scored exactly once');
  });

  test('Knockout teams: a knocked-out member still counts, because out of play is not away', async () => {
    const { g, members } = await teamGame({ mode: 'knockout', playStyle: 'teams', teamCount: 2, category: 'mixed', count: 5, seconds: 0, customQuiz: trueQuiz('Hearts') }, ['Ada', 'Bo', 'Cy', 'Di']);
    // Team 0's second member answers wrong three times and is out of hearts.
    for (let round = 0; round < 3; round++) {
      const { tv } = await playQuestion(g, members, [['answer', 'wrong'], ['answer', 'answer']]);
      assert.equal((await g.press(g.host, tv)).status, 204);
    }
    const out = (await g.state(members[0][1])).player;
    assert.equal(out.lives, 0, 'knocked out');
    const { tv, earned } = await playQuestion(g, members, [['answer', 'away'], ['answer', 'answer']]);
    assert.equal(tv.teams[0].roundPresent, 2);
    assert.equal(tv.teams[0].roundPoints, Math.round(earned.get(members[0][0]) / 2));
  });

  test('Board Race: right answers per member who was here, and unchanged when everyone is', async () => {
    const { g, members } = await teamGame({ mode: 'board', teamCount: 2, category: 'mixed', count: 12, seconds: 0 }, ['Ada', 'Bo', 'Cy', 'Di']);
    // One member is away on team 0; both members of team 1 answer. All three
    // submit the known right answer, so the presence denominator is tested on
    // the first question rather than hoping option 0 is right within ten rolls.
    const ready = await until(async () => { const now = await g.state(); return ['ready', 'question'].includes(now.phase) && now; }, 'the next Board Race turn');
    if (ready.phase === 'ready') {
      let rolled = await g.post('/roll', g.host, { game: ready.game, index: ready.index });
      // At the junction the team chooses a lane first.
      if (rolled.status === 409) {
        assert.equal((await g.post('/board-path', g.host, { game: ready.game, index: ready.index, path: 'questions' })).status, 204);
        rolled = await g.post('/roll', g.host, { game: ready.game, index: ready.index });
      }
      assert.equal(rolled.status, 204);
    }
    await until(async () => (await g.state()).phase === 'question', 'the Board Race question');
    const { tv } = await playQuestion(g, members, [['answer', 'away'], ['answer', 'answer']]);
    const [lone, full] = tv.teams;
    assert.equal(lone.rights, 1, 'the lone member answered correctly');
    assert.equal(full.rights, 2, 'both present members answered correctly');
    assert.equal(full.correct, (full.rights ?? 0) / full.size, 'everyone here: right answers per player, as before');
    assert.equal(lone.correct, lone.rights, 'one member here: their right answers per player, not halved');
    assert.ok(lone.correct > lone.rights / lone.size);
  });
});
