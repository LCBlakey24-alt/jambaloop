// Connection reliability, the sealed room copy (1 December 2026): every quiz game is stopped in the middle of
// a step that is waiting on a clock or on players, the server is replaced, and the TV gives its copy back.
// The new server must carry on by itself: every clock for that step running again, every locked answer kept,
// nothing private shown early, and nothing left out of the copy. test/room-handover.test.js already restores
// every game at its first step; this file restores the 16 quiz games mid-step.
// See docs/CONNECTION_RELIABILITY_2026-12-01_QUIZ.md.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { get } from 'node:http';
import { setTimeout as pause } from 'node:timers/promises';
import { after, before, describe, test } from 'node:test';
import { revealPlan, estimateRevealVersion } from '../public/so-close-reveal.js';
import { quickWheel } from './wheel-helpers.js';

const secret = 'reliability-quiz-seal-key-0123456789';
// Short legs and a short track, so the test sees them finish. Never set in production.
const env = { CATCH_UP_SECONDS: '5', RACE_LENGTH_SCALE: '0.12' };

async function startServer() {
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, ...quickWheel, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: secret, ROOMS_PER_MINUTE: '5000', MAX_ROOMS: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000', ...env },
    stdio: ['ignore', 'pipe', 'pipe'] });
  const warnings = [];
  child.stderr.on('data', chunk => { warnings.push(String(chunk)); });
  const [output] = await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(([code]) => assert.fail('server exited before listening: ' + code + ' ' + warnings.join('')))]);
  child.stdout.resume();
  const origin = String(output).match(/http:\/\/localhost:\d+/)[0];
  const call = async (path, { body, key } = {}) => {
    const response = await fetch(origin + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
      headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : undefined };
  };
  // A screen's live stream: every update the server pushes, with no request from this screen in between.
  const live = (code, key) => {
    const lines = [];
    let buffer = '';
    const request = get(origin + '/api/rooms/' + code + '/live', { headers: { 'x-game-key': key } });
    request.on('error', () => {});
    const ready = once(request, 'response').then(([response]) => {
      response.setEncoding('utf8');
      response.on('error', () => {});
      response.on('data', chunk => {
        buffer += chunk;
        for (let end; (end = buffer.indexOf('\n')) !== -1; buffer = buffer.slice(end + 1)) {
          const line = buffer.slice(0, end).trim();
          if (line) lines.push(JSON.parse(line));
        }
      });
      return response.statusCode;
    });
    return { lines, ready, last: () => lines.at(-1), close: () => request.destroy() };
  };
  const stop = async (signal = 'SIGTERM') => { if (child.exitCode === null && child.signalCode === null) { child.kill(signal); await once(child, 'exit'); } };
  return { origin, call, live, warnings, stop, crash: () => stop('SIGKILL') };
}

// The same room on whichever server currently has it.
function roomOn(server, { code, host, keys }) {
  const path = '/' + code;
  const state = async (key = host) => (await server.call(path, { key })).body;
  const post = (sub, key, body) => server.call(path + sub, { key, body });
  return { code, host, keys, state, post,
    press: async (key = host, at) => { at ??= await state(key); return post('/advance', key, { game: at.game, phase: at.phase, index: at.index, lobbyVersion: at.lobbyVersion }); },
    answer: (key, option, at) => post('/answer', key, { game: at.game, index: at.index, questionVersion: at.questionVersion, option }),
    party: (key, data, at) => post('/party', key, { game: at.game, index: at.index, ...data }),
    live: key => server.live(code, key) };
}

async function until(check, what, timeout = 9000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) assert.fail('Timed out waiting for ' + what);
    await pause(100);
  }
}

const names = ['Ada', 'Bo', 'Cy', 'Di'];
// How long the So Close reveal takes for these players, with a little over for a busy computer.
const revealTime = revealPlan({ count: names.length, version: estimateRevealVersion }).duration + 4000;
const trueFalse = title => ({ title, questions: Array.from({ length: 5 }, (_, i) => ({ type: 'boolean', prompt: `${title} statement ${i + 1} is true.`, correct: 0 })) });
const roll = async g => { const at = await g.state(); assert.equal((await g.post('/roll', g.host, { game: at.game, index: at.index })).status, 204); };
const guessAll = async g => {
  const at = await g.state();
  for (const [seat, key] of g.keys.entries()) assert.equal((await g.answer(key, 10 + seat * 10, at)).status, 204);
  assert.equal((await g.press(g.host, at)).status, 204);
};
const lockOne = move => async g => { assert.equal((await g.party(g.keys[0], move, await g.state())).status, 204); };

// For each game: its settings, how to reach the middle of a waiting step, the step the copy must hold, and
// what the new server must do by itself, shown on the TV's stream with no request from any screen.
const cases = {
  classic: { settings: { mode: 'classic', category: 'mixed', count: 5, seconds: 30 }, step: 'question',
    reach: async g => { assert.equal((await g.answer(g.keys[0], 2, await g.state())).status, 204); },
    kept: (view, mine) => assert.deepEqual([view.answered, mine.selection], [1, 2]),
    then: line => line.phase === 'reveal', within: 34000 },
  'classic (everyone answered, auto-reveal pending)': { settings: { mode: 'classic', category: 'mixed', count: 5, seconds: 0, autoReveal: true }, step: 'question',
    reach: async g => { const at = await g.state(); await Promise.all(g.keys.map(key => g.answer(key, 1, at))); },
    kept: view => assert.equal(view.answered, 4),
    then: line => line.phase === 'reveal', within: 5000 },
  'classic (paused)': { settings: { mode: 'classic', category: 'mixed', count: 5, seconds: 30 }, step: 'question',
    reach: async g => { const at = await g.state(); assert.equal((await g.post('/pause', g.host, { game: at.game, phase: at.phase, index: at.index, clockVersion: at.clockVersion, paused: true })).status, 204); },
    kept: (view, _mine, before) => { assert.ok(view.pausedAt, 'still paused'); assert.equal(view.ends, before.ends, 'a paused clock is not moved'); } },
  knockout: { settings: { mode: 'knockout', category: 'mixed', count: 60, seconds: 30 }, step: 'question',
    reach: async g => { assert.equal((await g.answer(g.keys[0], 0, await g.state())).status, 204); },
    kept: (view, mine) => assert.deepEqual([view.answered, mine.selection, mine.player.lives, view.remaining], [1, 0, 3, 4]),
    // The clock closes the question, then the hearts move on to the answers by themselves too.
    then: line => line.phase === 'hearts', within: 34000 },
  'knockout (hearts)': { settings: { mode: 'knockout', category: 'mixed', count: 60, seconds: 0 }, step: 'hearts',
    reach: async g => { const at = await g.state(); for (const [i, key] of g.keys.entries()) assert.equal((await g.answer(key, i % 2, at)).status, 204); if ((await g.state()).phase === 'question') assert.equal((await g.press()).status, 204); },
    kept: (view, mine, before) => { assert.deepEqual(view.hearts, before.hearts, 'the same hearts'); assert.equal(view.question?.correct, undefined, 'the answer is still held back'); assert.equal(mine.answerCorrect, undefined); },
    then: line => line.phase === 'reveal' && line.picks?.length > 1, within: 14000 },
  showdown: { settings: { mode: 'showdown', category: 'mixed', count: 5, seconds: 30, teamCount: 2 }, step: 'question',
    reach: async g => { assert.equal((await g.answer(g.keys[0], 3, await g.state())).status, 204); },
    kept: (view, mine) => assert.deepEqual([view.answered, mine.selection, view.teams.map(team => team.size)], [1, 3, [2, 2]]),
    then: line => line.phase === 'reveal', within: 34000 },
  wheel: { settings: { mode: 'wheel', category: 'mixed', count: 5, seconds: 0 }, step: 'rolling', reach: roll,
    kept: (view, _mine, before) => assert.equal(view.motion.category, before.motion.category, 'the same spin'),
    then: line => line.phase === 'question', within: 6000 },
  dice: { settings: { mode: 'dice', category: 'mixed', count: 5, seconds: 0 }, step: 'rolling', reach: roll,
    kept: (view, _mine, before) => assert.deepEqual(view.motion.dice, before.motion.dice, 'the same dice'),
    then: line => line.phase === 'question', within: 6000 },
  board: { settings: { mode: 'board', category: 'mixed', count: 12, seconds: 0, teamCount: 2 }, step: 'rolling', reach: roll,
    kept: (view, _mine, before) => assert.deepEqual([view.motion.die, view.motion.to, view.teams[0].position], [before.motion.die, before.motion.to, before.teams[0].position], 'the same die and move'),
    then: line => line.phase === 'question', within: 9000 },
  soclose: { settings: { mode: 'soclose', category: 'mixed', count: 5, seconds: 0 }, step: 'reveal', reach: guessAll,
    kept: (view, mine) => {
      assert.deepEqual([view.estimateReveal.stage, view.question.correct, mine.answerCorrect, mine.selection], ['guesses', undefined, undefined, 10], 'the answer is still held back');
      assert.deepEqual(view.players.map(row => row.score), [0, 0, 0, 0], 'and so are the scores');
    },
    then: line => line.estimateReveal?.stage === 'results' && typeof line.question.correct === 'number', within: revealTime },
  wayoff: { settings: { mode: 'wayoff', category: 'mixed', count: 5, seconds: 0 }, step: 'reveal', reach: guessAll,
    kept: view => assert.deepEqual([view.estimateReveal.stage, view.question.correct, view.wayOut, view.stillIn], ['guesses', undefined, undefined, 4], 'nobody is shown as out yet'),
    then: line => line.estimateReveal?.stage === 'results' && line.wayOut?.length === 1 && line.stillIn === 3, within: revealTime },
  catchup: { settings: { mode: 'catchup', category: 'mixed', count: 1, seconds: 0 }, step: 'catch-leg',
    reach: async g => {
      assert.equal((await g.press()).status, 204);
      const at = await g.state();
      const views = await Promise.all(g.keys.map(key => g.state(key)));
      assert.equal((await g.party(g.keys[views.findIndex(view => view.party.canAnswer)], { action: 'answer', option: 0, step: at.party.step }, at)).status, 204);
    },
    kept: (view, _mine, before) => assert.deepEqual([view.party.step, view.party.count, view.party.question.prompt], [before.party.step, before.party.count, before.party.question.prompt]),
    then: (line, before) => line.phase === 'catch-ready' && line.party.target === before.party.count, within: 9000 },
  moreless: { settings: { mode: 'moreless', category: 'mixed', count: 3, seconds: 0, phaseTimers: { answer: 30 } }, step: 'moreless-vote',
    reach: lockOne({ action: 'vote', option: 1 }),
    kept: (view, mine) => assert.deepEqual([view.party.count, mine.party.locked, mine.party.ownVote, mine.party.correct], [1, true, 1, undefined]),
    then: line => line.phase === 'moreless-reveal' && line.party.counts[1] === 1, within: 34000 },
  brain: { settings: { mode: 'brain', category: 'mixed', count: 5, seconds: 0, phaseTimers: { answer: 30 } }, step: 'brain-question',
    reach: lockOne({ action: 'answer', option: 2 }),
    kept: (view, mine) => assert.deepEqual([view.party.submissions, mine.party.answered, mine.party.ownAnswer, mine.party.ownLives], [1, true, 2, 2]),
    then: line => line.phase === 'brain-reveal' && line.party.outcomes.length === 4, within: 34000 },
  topanswers: { settings: { mode: 'topanswers', category: 'mixed', count: 3, seconds: 0, phaseTimers: { poll: 30, guess: 30 } }, step: 'top-poll',
    reach: lockOne({ action: 'poll', option: 3 }),
    kept: (view, mine) => assert.deepEqual([view.party.pollCount, mine.party.pollLocked, mine.party.ownPoll], [1, true, 3]),
    // The vote closes on its clock and the prediction step starts with a clock of its own.
    then: line => line.phase === 'top-guess' && line.ends > line.now + 10_000, within: 34000 },
  rare: { settings: { mode: 'rare', category: 'mixed', count: 3, seconds: 0, phaseTimers: { write: 30 } }, step: 'rare-write',
    reach: lockOne({ action: 'write', text: 'Zxqv not on any list' }),
    kept: (view, mine) => { assert.deepEqual([view.party.submissions, mine.party.ownAnswer], [1, 'Zxqv not on any list']); assert.ok(!JSON.stringify(view).includes('Zxqv'), 'the TV still cannot read it'); },
    then: line => line.phase === 'rare-review' && line.party.reviews.length === 1, within: 34000 },
  spotlight: { settings: { mode: 'spotlight', category: 'mixed', count: 1, seconds: 0, phaseTimers: { advice: 30, answer: 30 } }, step: 'spotlight-expert',
    // The phones come back too: a contestant who stays away is skipped after the grace, about when this clock ends.
    phones: true,
    reach: async g => { assert.equal((await g.press()).status, 204); },
    kept: (view, _mine, before) => assert.deepEqual([view.party.contestant, view.party.expert, view.party.question.prompt, view.party.question.correct], [before.party.contestant, before.party.expert, before.party.question.prompt, undefined]),
    then: line => line.phase === 'spotlight-answer' && line.ends > line.now + 10_000, within: 34000 },
  gridgambit: { settings: { mode: 'gridgambit', category: 'mixed', count: 36, seconds: 0 }, step: 'grid-question',
    reach: async g => {
      const at = await g.state();
      const views = await Promise.all(g.keys.map(key => g.state(key)));
      assert.equal((await g.party(g.keys[views.findIndex(view => view.party.isActive)], { action: 'pick', turn: at.party.turn, tile: at.party.board[2].tiles[1].id }, at)).status, 204);
    },
    kept: (view, _mine, before) => assert.deepEqual([view.party.turn, view.party.active.id, view.party.selected, view.party.question.prompt, view.party.result], [before.party.turn, before.party.active.id, before.party.selected, before.party.question.prompt, undefined]) },
  quizrace: { settings: { mode: 'quizrace', category: 'mixed', count: 5, seconds: 0, raceLength: 'short' }, step: 'race',
    reach: async g => {
      const racing = await until(async () => { const now = await g.state(g.keys[0]); return now.phase === 'race' && now.race.own.question && now; }, 'the race to start');
      assert.equal((await g.post('/race-answer', g.keys[0], { game: racing.game, questionId: racing.race.own.question.id, option: 0 })).status, 204);
    },
    kept: (view, mine, before) => {
      assert.ok(view.race.time >= before.race.time - 300 && view.race.time < before.race.time + 1500, `the race clock carries on from where it stopped, without the time away (${before.race.time} to ${view.race.time})`);
      assert.equal(mine.race.own.correct + mine.race.own.wrong, 1, 'the answer already given still counts');
      for (const racer of view.race.racers) assert.ok(racer.distance >= before.race.racers.find(row => row.id === racer.id).distance, 'no kart goes backwards');
    },
    then: line => line.phase === 'finished' && line.race.finished, within: 30000 },
};

describe('the sealed room copy, mid-step', { concurrency: true }, () => {
  let first, second;
  const rooms = new Map();

  before(async () => {
    first = await startServer();
    for (const [name, entry] of Object.entries(cases)) {
      const made = await first.call('', { body: { seenQuestions: [], ...entry.settings } });
      assert.equal(made.status, 201, name + ': ' + JSON.stringify(made.body));
      const keys = [];
      for (const player of names) keys.push((await first.call('/' + made.body.code + '/join', { body: { name: player, seenQuestions: [] } })).body.key);
      const g = roomOn(first, { ...made.body, keys });
      assert.equal((await g.press()).status, 204, name + ' starts');
      await entry.reach(g);
      // What the TV shows, then the copy it holds, taken in the middle of the step.
      const before = await g.state();
      assert.equal(before.phase, entry.step, name + ' is mid-step when its copy is taken');
      const copy = await first.call('/' + g.code + '/keep', { key: g.host });
      assert.equal(copy.status, 200, name);
      rooms.set(name, { ...entry, name, code: g.code, host: g.host, keys, copy: copy.body, before, copiedAt: Date.now() });
    }
    // A room with no question clock: one player answers (correctly) before the server goes away.
    const untimed = await first.call('', { body: { seenQuestions: [], mode: 'classic', category: 'mixed', count: 5, seconds: 0, customQuiz: trueFalse('Pace') } });
    const keys = [];
    for (const player of ['Ada', 'Bo']) keys.push((await first.call('/' + untimed.body.code + '/join', { body: { name: player, seenQuestions: [] } })).body.key);
    const g = roomOn(first, { ...untimed.body, keys });
    assert.equal((await g.press()).status, 204);
    const at = await g.state();
    assert.equal((await g.answer(keys[0], 0, at)).status, 204);
    rooms.set('untimed', { name: 'untimed', code: g.code, host: g.host, keys, copy: (await first.call('/' + g.code + '/keep', { key: g.host })).body, before: at, copiedAt: Date.now() });
    await first.stop();
    // The room is away for a few seconds, as in a deploy.
    await pause(2500);
    second = await startServer();
    for (const room of rooms.values()) {
      // At least this long passed between the copy and the room coming back.
      room.away = Date.now() - room.copiedAt;
      room.returning = Date.now();
      const restored = await second.call('/restore', { key: room.host, body: room.copy });
      assert.equal(restored.status, 201, room.name + ': ' + JSON.stringify(restored.body));
      room.g = roomOn(second, room);
      // The TV reconnects, and the first player's phone reloads, as soon as the room is back.
      room.tv = room.g.live(room.host);
      room.mine = await room.g.state(room.keys[0]);
      if (room.phones) room.phoneScreens = room.keys.map(key => room.g.live(key));
    }
    for (const room of rooms.values()) assert.equal(await room.tv.ready, 200, room.name);
  });
  after(async () => {
    for (const room of rooms.values()) for (const screen of [room.tv, ...room.phoneScreens ?? []]) screen?.close();
    await first?.stop();
    await second?.stop();
  });

  test('every copy is complete: nothing but timers and connections is left out', () => {
    assert.deepEqual(first.warnings.filter(line => /left out/.test(line)), []);
  });

  for (const [name, entry] of Object.entries(cases)) {
    test(`${name}: comes back at ${entry.step} with its answers, and carries on by itself`, { concurrency: true }, async () => {
      const room = rooms.get(name);
      const { before, mine, away } = room;
      // What the TV is sent first on the new server, and what the first player's phone got on its reload.
      const view = await until(() => room.tv.lines[0], name + ' first update');
      assert.deepEqual([view.phase, view.index, view.game, view.mode, view.playerCount], [before.phase, before.index, before.game, before.mode, 4], name);
      assert.equal(mine.phase, before.phase, name);
      entry.kept(view, mine, before);
      if (before.ends && !before.pausedAt) {
        // The clock is moved on by the time away: the same time left, not less.
        assert.ok(view.ends >= before.ends + away, name + ': the deadline moved on by the time away');
        assert.ok(view.ends - view.now <= before.ends - before.now, name + ': and nobody gained time either');
      }
      if (!entry.then) return;
      // No request from any screen: the step ends on the new server's own clock.
      const moved = await until(() => room.tv.lines.find(line => entry.then(line, before)), name + ' to carry on by itself', entry.within);
      assert.equal(moved.game, before.game, name);
      if (before.ends && !before.pausedAt && moved.phase !== before.phase) assert.ok(moved.now >= view.ends - 50, name + ': not before its deadline');
    });
  }

  test('a paused question stays paused on the new server and resumes with the time it had left', async () => {
    const room = rooms.get('classic (paused)');
    const { g, before } = room;
    const left = before.ends - before.pausedAt;
    const paused = await g.state();
    assert.equal(paused.phase, 'question');
    assert.equal((await g.answer(room.keys[0], 0, paused)).status, 409, 'no answers while paused');
    const captain = room.keys[0];
    assert.equal((await g.post('/pause', captain, { game: paused.game, phase: paused.phase, index: paused.index, clockVersion: paused.clockVersion, paused: false })).status, 204, 'the captain resumes');
    const running = await g.state();
    assert.equal(running.pausedAt, undefined);
    const remaining = running.ends - running.now;
    assert.ok(remaining <= left && remaining > left - 2000, `the time left is what it was when paused (${remaining} of ${left})`);
    const revealed = await until(() => room.tv.lines.find(line => line.phase === 'reveal'), 'the resumed clock to run out by itself', left + 3000);
    assert.ok(revealed.now >= running.ends - 50);
  });

  test('a question with no clock: the time the room was away is not counted as a player\'s thinking time', async () => {
    const room = rooms.get('untimed');
    const { g, before, away } = room;
    const [ada, bo] = room.keys;
    const back = await g.state(bo);
    assert.deepEqual([back.phase, back.index, back.answered], ['question', 0, 1]);
    // Ada answered just before the room went away. Bo answers (correctly) once it is back.
    assert.equal((await g.answer(bo, 0, back)).status, 204);
    // The time Bo really had the question: before the room went away, plus since it came back.
    const thinking = (room.copiedAt - before.opened) + (Date.now() - room.returning);
    assert.equal((await g.press(g.host, back)).status, 204);
    const table = (await g.state()).players;
    const pace = Object.fromEntries(table.map(row => [row.name, row.pace]));
    assert.deepEqual(table.map(row => row.score), [table[0].score, table[0].score], 'both answered correctly');
    assert.ok(pace.Ada < 1500, 'Ada answered at once: ' + pace.Ada);
    // The pace decides places between players level on points. Bo's must not include the seconds away.
    assert.ok(away > 2000);
    assert.ok(pace.Bo <= thinking + 600, `Bo had the question for about ${thinking} ms but is timed at ${pace.Bo} ms: the ${away} ms away were counted`);
    assert.ok(back.opened >= before.opened + away, 'the question\'s start moved on by the time away');
    assert.equal((await g.state(ada)).selection, 0);
  });
});

// Every screen ignores an update older than the one it is showing (public/app.js, `receive`). After a crash
// the TV's copy can be a few seconds, and so a few updates, behind what the screens last saw. The restored
// room's updates must still count as newer, or every screen stays frozen on a step the room is no longer at.
test('after a crash the restored room is newer than anything a screen saw before, so no screen ignores it', async t => {
  const first = await startServer();
  t.after(() => first.stop());
  const made = await first.call('', { body: { seenQuestions: [], mode: 'classic', category: 'mixed', count: 5, seconds: 0 } });
  const keys = [];
  for (const player of names) keys.push((await first.call('/' + made.body.code + '/join', { body: { name: player, seenQuestions: [] } })).body.key);
  let g = roomOn(first, { ...made.body, keys });
  assert.equal((await g.press()).status, 204);
  const at = await g.state();
  // The TV's last copy. Then the room moves on: four answers and the reveal, which every screen sees.
  const copy = (await first.call('/' + g.code + '/keep', { key: g.host })).body;
  for (const key of keys) assert.equal((await g.answer(key, 0, at)).status, 204);
  assert.equal((await g.press(g.host, at)).status, 204);
  const seen = await g.state(keys[0]);
  assert.equal(seen.phase, 'reveal');
  assert.ok(seen.revision > copy.revision, 'the screens are ahead of the copy');
  // The server dies without handing over.
  await first.crash();
  const second = await startServer();
  t.after(() => second.stop());
  assert.equal((await second.call('/restore', { key: g.host, body: copy })).status, 201);
  g = roomOn(second, g);
  const back = await g.state(keys[0]);
  assert.deepEqual([back.phase, back.index, back.answered], ['question', 0, 0], 'the room is back at the step in the copy');
  assert.ok(back.revision > seen.revision, `the restored update (${back.revision}) must not look older than the last one seen (${seen.revision})`);
  // The copy the TV is given next carries on from there too.
  const next = (await second.call('/' + g.code + '/keep', { key: g.host })).body;
  assert.ok(next.revision > copy.revision);
});
