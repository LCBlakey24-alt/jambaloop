// Connection reliability, shared-question quiz games (1 December 2026): Classic Quiz, Spin the Wheel, Board
// Race, Dice Rally, Knockout, Team Showdown, So Close and Way Off. Each test runs a real server and plays the
// awkward part of a game night: a phone that goes to sleep, a player who leaves for good, a page reload, a
// late joiner, a TV that drops, and a second or late tap. See docs/CONNECTION_RELIABILITY_2026-12-01_QUIZ.md
// for the full table; reliability-quiz-turns.test.js and reliability-quiz-handover.test.js cover the rest.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { get } from 'node:http';
import { setTimeout as pause } from 'node:timers/promises';
import { after, before, describe, test } from 'node:test';
import { reconnectWindow } from '../room-presence.js';
import { revealPlan, estimateRevealVersion } from '../public/so-close-reveal.js';
import { quickWheel } from './wheel-helpers.js';

// A phone counts as gone once it has been silent for the reconnect grace; the server notices within 3 seconds.
const GONE_MS = reconnectWindow + 9000;
let server;

async function startServer(env = {}) {
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, ...quickWheel, PORT: '0', PUBLIC_URL: '', ROOMS_PER_MINUTE: '5000', MAX_ROOMS: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000', ...env },
    stdio: ['ignore', 'pipe', 'inherit'] });
  const [output] = await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(([code]) => assert.fail('server exited before listening: ' + code))]);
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
  // A room with these players, started by the TV. The first to join is the captain.
  const room = async (settings, names) => {
    const made = await call('', { body: { seenQuestions: [], ...settings } });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    const { code, host } = made.body;
    const path = '/' + code;
    const keys = [];
    for (const name of names) {
      const joined = await call(path + '/join', { body: { name, seenQuestions: [] } });
      assert.equal(joined.status, 201, JSON.stringify(joined.body));
      keys.push(joined.body.key);
    }
    const state = async (key = host) => (await call(path, { key })).body;
    const press = async (key = host, at) => {
      at ??= await state(key);
      return call(path + '/advance', { key, body: { game: at.game, phase: at.phase, index: at.index, lobbyVersion: at.lobbyVersion } });
    };
    const roll = async (key = host, at) => {
      at ??= await state();
      return call(path + '/roll', { key, body: { game: at.game, index: at.index } });
    };
    // Sent with the question the TV shows, so asking does not count as a sign of life from the player.
    const answer = async (key, option, at) => {
      at ??= await state();
      return call(path + '/answer', { key, body: { game: at.game, index: at.index, questionVersion: at.questionVersion, option } });
    };
    assert.equal((await press()).status, 204, settings.mode + ' starts');
    const g = { code, path, host, keys, state, press, roll, answer, call: (sub, options) => call(path + sub, options), live: key => live(code, key) };
    // Wheel, Dice and Board roll before every question: the TV rolls and the question follows by itself.
    g.toQuestion = async (roller = host) => {
      const at = await state();
      if (at.phase === 'ready') assert.equal((await roll(roller, at)).status, 204, settings.mode + ' rolls');
      return until(async () => { const now = await state(); return now.phase === 'question' && now; }, settings.mode + ' question');
    };
    return g;
  };
  return { origin, call, room, stop: async () => { if (child.exitCode === null) { child.kill('SIGTERM'); await once(child, 'exit'); } } };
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
const games = {
  classic: { mode: 'classic', category: 'mixed', count: 5 },
  wheel: { mode: 'wheel', category: 'mixed', count: 5 },
  dice: { mode: 'dice', category: 'mixed', count: 5 },
  board: { mode: 'board', category: 'mixed', count: 12, teamCount: 2 },
  knockout: { mode: 'knockout', category: 'mixed', count: 60 },
  showdown: { mode: 'showdown', category: 'mixed', count: 5, teamCount: 2 },
  soclose: { mode: 'soclose', category: 'mixed', count: 5 },
  wayoff: { mode: 'wayoff', category: 'mixed', count: 5 },
};
const estimates = ['soclose', 'wayoff'];
// Any valid answer for this question; estimates differ per player so one guess is closest.
const anAnswer = (question, seat = 0) => question.type === 'estimate' ? 10 + seat : question.type === 'order' ? question.options.map((_, i) => i) : 0;
// So Close and Way Off stage their reveal; the TV's "skip" brings the results up at once.
const toResults = async g => {
  const at = await g.state();
  if (at.estimateReveal && at.estimateReveal.stage !== 'results') assert.equal((await g.call('/estimate-reveal-skip', { key: g.host, body: { game: at.game, index: at.index } })).status, 204);
  return g.state();
};
const each = run => Promise.all(Object.entries(games).map(([mode, settings]) => run(mode, settings)));

describe('shared-question quiz games on a real server', { concurrency: true }, () => {
  before(async () => { server = await startServer(); });
  after(() => server?.stop());

  test('a phone asleep for a moment, or a page reload: the same seat, answer, question and clock, and nothing extra', () => each(async (mode, settings) => {
    const g = await server.room({ ...settings, seconds: 30 }, names);
    const [ada, bo] = g.keys;
    const at = await g.toQuestion();
    const stream = g.live(ada);
    assert.equal(await stream.ready, 200, mode);
    const mine = anAnswer(at.question, 3);
    assert.equal((await g.answer(ada, mine, at)).status, 204, mode);
    // The phone sleeps: its stream drops. Inside the grace the room still counts it.
    stream.close();
    const tv = await g.state();
    assert.deepEqual([tv.connected, tv.responseTarget, tv.answered, tv.phase], [4, 4, 1, 'question'], mode);
    // It wakes (or the page reloads): one request with the same key brings everything back.
    const back = await g.state(ada);
    assert.deepEqual([back.phase, back.index, back.selection, back.ends, back.opened], ['question', at.index, mine, at.ends, at.opened], mode + ': same question, own answer, same clock');
    // Its stream reopens once the server has let go of the old one, and starts with the same view.
    let again;
    await until(async () => { again?.close(); again = g.live(ada); return (await again.ready) === 200; }, mode + ': the stream to reopen after the drop');
    const first = await until(() => again.lines[0], mode + ': the first update on the new stream');
    assert.deepEqual([first.phase, first.selection, first.ends], ['question', mine, at.ends], mode);
    again.close();
    assert.ok(back.ends - back.now > 0 && back.ends - back.now <= 30_000, mode + ': the time left is the server\'s');
    assert.equal(back.player.name, 'Ada');
    // Nothing a phone should not have: no answer key, no other answers, none of the TV's boards.
    assert.ok(!('correct' in back.question) || back.question.correct === undefined, mode + ': no answer key');
    for (const hidden of ['breakdown', 'lockIns', 'liveGuesses', 'estimateGuesses', 'knockout', 'qr']) assert.equal(back[hidden], undefined, mode + ': no ' + hidden);
    assert.equal((await g.state(bo)).selection, undefined, mode + ': nobody else has it');
    // A second tap after the reload cannot change the locked answer.
    assert.equal((await g.answer(ada, anAnswer(at.question, 1), at)).status, 204, mode);
    assert.deepEqual((await g.state(ada)).selection, mine, mode + ': the first answer stands');
    assert.equal((await g.state()).answered, 1, mode + ': counted once');
    if (estimates.includes(mode)) {
      // Owner-approved: the TV alone shows the live guess. A late wheel update cannot move a locked guess.
      assert.equal((await g.call('/draft', { key: ada, body: { game: at.game, index: at.index, value: 999 } })).status, 204);
      assert.deepEqual((await g.state()).liveGuesses.rows.map(row => [row.name, row.value, row.locked]), [['Ada', mine, true]]);
    }
  }));

  test('Team Showdown private questions: a reload returns that phone\'s own question, and the TV has none', async () => {
    const g = await server.room({ ...games.showdown, seconds: 0, privateQuestions: true }, names);
    const first = await Promise.all(g.keys.map(key => g.state(key)));
    assert.equal(new Set(first.map(view => view.question.prompt)).size, 4, 'four different questions');
    assert.equal((await g.state()).question, undefined);
    assert.equal((await g.answer(g.keys[1], 1, first[1])).status, 204);
    const again = await Promise.all(g.keys.map(key => g.state(key)));
    assert.deepEqual(again.map(view => view.question.prompt), first.map(view => view.question.prompt), 'the same question after a reload');
    assert.deepEqual(again.map(view => view.selection), [undefined, 1, undefined, undefined]);
    for (const view of again) assert.equal(view.question.correct, undefined);
  });

  test('a player who leaves for good: with auto-reveal the round closes without them, and they can pick up when they return', async () => {
    const rooms = [];
    for (const [mode, settings] of Object.entries(games)) {
      const g = await server.room({ ...settings, seconds: 0, autoReveal: true }, names);
      rooms.push({ mode, g });
    }
    // Three answer. The fourth phone has gone: no stream and no request from it again.
    await Promise.all(rooms.map(async room => {
      const { mode, g } = room;
      room.at = await g.toQuestion();
      for (const [seat, key] of g.keys.slice(0, 3).entries()) assert.equal((await g.answer(key, anAnswer(room.at.question, seat), room.at)).status, 204, mode);
      const waiting = await g.state();
      assert.deepEqual([waiting.phase, waiting.answered], ['question', 3], mode + ': waits while the fourth player may still be here');
    }));
    await Promise.all(rooms.map(async ({ mode, g, at }) => {
      const closed = await until(async () => { const now = await g.state(); return now.phase === 'reveal' && now; }, mode + ' to reveal without the absent player', GONE_MS);
      assert.deepEqual([closed.index, closed.answered, closed.responseTarget], [at.index, 3, 3], mode);
    }));
    for (const { mode, g, at } of rooms) {
      const gone = g.keys[3];
      const shown = await toResults(g);
      // The absent phone comes back to the right screen, with nothing recorded for it and no late answer taken.
      const back = await g.state(gone);
      assert.deepEqual([back.phase, back.index, back.selection, back.answerCorrect, back.player.score], ['reveal', at.index, undefined, undefined, 0], mode);
      assert.equal((await g.answer(gone, anAnswer(at.question), at)).status, 409, mode + ': the closed question takes no late answer');
      assert.equal((await g.state()).answered, 3, mode);
      // Away for the whole question, the first time in the game: a free miss (owner, 5 December 2026). The TV and
      // their phone say so. test/fair-absent-free-miss.test.js covers the second miss, which counts as usual.
      if (mode === 'knockout') {
        assert.deepEqual([back.lostLife, back.freeMiss], [undefined, true], 'the first unanswered Knockout question while away is free');
        assert.equal(back.player.lives, 3);
        assert.deepEqual(shown.freeMisses.map(row => row.name), ['Di']);
      }
      if (mode === 'wayoff') {
        assert.ok(!shown.wayOut.some(row => row.name === 'Di'), 'the absent player keeps their place this once');
        assert.deepEqual([back.out, back.freeMiss], [false, true]);
      }
      if (!['classic', 'showdown', 'soclose', 'knockout', 'wayoff'].includes(mode)) continue;
      // The next question: they are counted again and can answer, unless the game has put them out.
      assert.equal((await g.press()).status, 204, mode);
      const next = await g.state();
      assert.deepEqual([next.phase, next.index], ['question', at.index + 1], mode);
      const late = await g.answer(gone, anAnswer(next.question), next);
      assert.equal(late.status, 204, mode);
      assert.equal((await g.state(gone)).selection, anAnswer(next.question), mode);
    }
  });

  test('a late joiner waits for the next game and changes no count, team or turn', () => each(async (mode, settings) => {
    const g = await server.room({ ...settings, seconds: 0, autoReveal: true }, names);
    const at = await g.toQuestion();
    const before = await g.state();
    const late = (await g.call('/join', { body: { name: 'Eve', seenQuestions: [] } })).body.key;
    const waiting = await g.state(late);
    assert.deepEqual([waiting.phase, waiting.question, waiting.selection, waiting.player.name], ['waiting', undefined, undefined, 'Eve'], mode);
    assert.equal((await g.answer(late, anAnswer(at.question), at)).status, 403, mode);
    assert.equal((await g.roll(late, at)).status, 403, mode);
    assert.equal((await g.press(late, at)).status, 403, mode);
    if (mode === 'board') assert.equal((await g.call('/predict', { key: late, body: { game: at.game, index: at.index, guess: 'low' } })).status, 403);
    const tv = await g.state();
    assert.deepEqual([tv.playerCount, tv.waitingCount, tv.responseTarget, tv.answered, tv.total], [4, 1, 4, 0, before.total], mode);
    assert.deepEqual(tv.teams, before.teams, mode + ': the teams are untouched');
    assert.deepEqual([tv.remaining, tv.stillIn, tv.activeTeam], [before.remaining, before.stillIn, before.activeTeam], mode);
    // All four players answer: the round closes without waiting for the newcomer.
    for (const [seat, key] of g.keys.entries()) assert.equal((await g.answer(key, anAnswer(at.question, seat), at)).status, 204, mode);
    const closed = await until(async () => { const now = await g.state(); return now.phase === (mode === 'knockout' ? 'hearts' : 'reveal') && now; }, mode + ' to close');
    assert.equal(closed.answered, 4, mode);
    assert.equal((await g.state(late)).phase, 'waiting', mode);
    if (mode !== 'classic') return;
    // The game ends; the newcomer is in the next one.
    for (let turn = 0; turn < 12 && (await g.state()).phase !== 'finished'; turn++) assert.equal((await g.press()).status, 204);
    const finished = await g.state();
    assert.equal(finished.phase, 'finished');
    assert.equal(finished.players.length, 4, 'the finished table is the four who played');
    assert.equal((await g.call('/rematch', { key: g.host, body: { game: finished.game, sameGame: true } })).status, 204);
    const lobby = await g.state();
    assert.deepEqual([lobby.phase, lobby.playerCount, lobby.waitingCount], ['lobby', 5, 0]);
    assert.equal((await g.state(late)).phase, 'lobby');
  }));

  test('the TV drops mid-question: the clock runs out on the server, the captain moves on once, and the TV returns to the same screen', async () => {
    const g = await server.room({ ...games.classic, seconds: 30 }, names);
    const [captain, bo] = g.keys;
    const tvStream = g.live(g.host);
    const phone = g.live(captain);
    assert.deepEqual([await tvStream.ready, await phone.ready], [200, 200]);
    const at = await g.state();
    assert.equal((await g.answer(bo, 0, at)).status, 204);
    tvStream.close();
    await until(() => phone.last()?.tvAway === true, 'the captain\'s phone to learn the TV has gone');
    // Nobody asks the server anything. The reveal arrives on the phone when the clock runs out.
    const revealed = await until(() => phone.lines.find(line => line.phase === 'reveal'), 'the clock to run out with no TV', 33000);
    assert.ok(revealed.now >= at.ends, 'not before the deadline');
    assert.deepEqual([revealed.index, revealed.answered], [0, 1]);
    assert.equal((await g.answer(g.keys[2], 0, at)).status, 409, 'an answer after the bell');
    // The captain double-taps Next: one question on, not two.
    assert.equal((await g.press(captain, revealed)).status, 204);
    assert.equal((await g.press(captain, revealed)).status, 204);
    const next = await until(() => phone.lines.find(line => line.phase === 'question' && line.index === 1), 'the next question');
    assert.equal((await g.state()).index, 1, 'the second tap was ignored');
    // The TV comes back (a refresh): the same question and the same deadline as the phones.
    const tv = await g.state();
    assert.deepEqual([tv.phase, tv.index, tv.ends, tv.question.historyId, tv.question.options], ['question', 1, next.ends, next.question.historyId, next.question.options]);
    assert.ok(tv.ends - tv.now > 12_000, 'a fresh clock for the new question, not a restarted old one');
    const again = g.live(g.host);
    assert.equal(await again.ready, 200, 'the TV\'s stream reopens');
    await until(() => phone.last()?.tvAway === undefined && phone.last()?.index === 1, 'the captain\'s phone to learn the TV is back');
    again.close();
    phone.close();
  });

  test('the TV drops before a roll: the captain rolls once, the roll finishes on the server, and a refresh shows the same dice', async () => {
    await Promise.all(['wheel', 'dice', 'board'].map(async mode => {
      const g = await server.room({ ...games[mode], seconds: 0 }, names);
      const captain = g.keys[0];
      const phone = g.live(captain);
      assert.equal(await phone.ready, 200, mode);
      const ready = await g.state();
      assert.equal(ready.phase, 'ready', mode);
      assert.equal((await g.state(captain)).tvAway, true, mode + ': no TV stream');
      // Spin the Wheel deals the spin to one player; the captain may cover it here, nobody else may.
      const ids = await Promise.all(g.keys.map(async key => (await g.state(key)).player.id));
      const other = g.keys.find((key, seat) => seat && seat !== ids.indexOf(ready.wheelTurn?.spinners[0].id) && (mode !== 'board' || seat === 1));
      assert.equal((await g.roll(other, ready)).status, 403, mode + ': not this phone\'s roll');
      // A double tap: one roll.
      assert.deepEqual([(await g.roll(captain, ready)).status, (await g.roll(captain, ready)).status], [204, 204], mode);
      const rolling = await g.state();
      assert.equal(rolling.phase, 'rolling', mode);
      // The TV refreshes during the roll and sees the same result.
      assert.deepEqual((await g.state()).motion, rolling.motion, mode + ': one roll, the same after a refresh');
      if (mode === 'board') assert.equal((await g.call('/predict', { key: g.keys[1], body: { game: ready.game, index: ready.index, guess: 'low' } })).status, 409, 'a prediction after the roll');
      // No further request: the question arrives on the phone when the roll ends.
      const asked = await until(() => phone.lines.find(line => line.phase === 'question'), mode + ' question after the roll');
      assert.ok(asked.now >= rolling.motion.ends - 50, mode + ': not before the roll has finished');
      assert.equal(asked.index, 0, mode);
      assert.equal((await g.roll(captain, ready)).status, 204, mode + ': a late roll tap');
      assert.deepEqual([(await g.state()).phase, (await g.state()).motion.ends], ['question', rolling.motion.ends], mode + ': changes nothing');
      phone.close();
    }));
  });

  test('Board Race: the TV rolls for a team whose phones have all gone, and only that team or the TV chooses its lane', async () => {
    const g = await server.room({ ...games.board, seconds: 0 }, names);
    // Ruby (Ada and Cy) roll first. Play their turn, then Sapphire (Bo and Di) are away for theirs.
    const first = await g.toQuestion(g.keys[0]);
    assert.equal(first.activeTeam, 0);
    assert.equal((await g.press(g.host, first)).status, 204);
    assert.equal((await g.press()).status, 204);
    const turn = await g.state();
    assert.deepEqual([turn.phase, turn.index, turn.activeTeam], ['ready', 1, 1]);
    assert.equal((await g.roll(g.keys[0], turn)).status, 403, 'a rival (even the captain) cannot roll for them');
    assert.equal((await g.call('/board-path', { key: g.keys[0], body: { game: turn.game, index: turn.index, path: 'power' } })).status, 403);
    assert.equal((await g.roll(g.host, turn)).status, 204, 'the TV host can');
    assert.equal((await g.state()).phase, 'rolling');
  });

  test('So Close and Way Off: the staged reveal runs on the server with the TV gone; skip and Next are safe to tap twice', async () => {
    const plan = revealPlan({ count: names.length, version: estimateRevealVersion });
    await Promise.all(estimates.map(async mode => {
      const g = await server.room({ ...games[mode], seconds: 0 }, names);
      const captain = g.keys[0];
      const phone = g.live(captain);
      assert.equal(await phone.ready, 200);
      const at = await g.state();
      for (const [seat, key] of g.keys.entries()) assert.equal((await g.answer(key, 10 + seat * 10, at)).status, 204);
      assert.equal((await g.press(captain, at)).status, 204, mode + ': the captain reveals with no TV');
      const started = await g.state(captain);
      assert.deepEqual([started.phase, started.estimateReveal.stage, started.question.correct, started.answerCorrect, started.closest], ['reveal', 'guesses', undefined, undefined, undefined], mode + ': the answer is held back');
      // No request: the answer and then the results are released on the server's clock.
      const answer = await until(() => phone.lines.find(line => line.estimateReveal?.stage === 'answer'), mode + ' answer stage', plan.duration - plan.actual + 4000);
      assert.equal(typeof answer.question.correct, 'number');
      assert.equal(answer.answerCorrect, undefined, mode + ': but not yet who won');
      const results = await until(() => phone.lines.find(line => line.estimateReveal?.stage === 'results'), mode + ' results stage', plan.actual + 2000);
      assert.equal(typeof results.answerCorrect, 'boolean');
      // Next, tapped twice: one round on.
      assert.deepEqual([(await g.press(captain, results)).status, (await g.press(captain, results)).status], [204, 204]);
      const next = await g.state();
      assert.deepEqual([next.phase, next.index], ['question', 1], mode);
      // This round the TV is back and skips the staging, twice; then a stale skip arrives after Next.
      for (const [seat, key] of g.keys.entries()) await g.answer(key, 10 + seat * 10, next);
      assert.equal((await g.press(g.host, next)).status, 204);
      const skip = () => g.call('/estimate-reveal-skip', { key: g.host, body: { game: next.game, index: next.index } });
      assert.deepEqual([(await skip()).status, (await skip()).status], [204, 204], mode);
      const shown = await g.state();
      assert.deepEqual([shown.phase, shown.index, shown.estimateReveal.stage, shown.estimateReveal.skipped], ['reveal', 1, 'results', true], mode + ': still this round\'s results');
      if (shown.lastTurn) return phone.close();
      assert.equal((await g.press(g.host, shown)).status, 204);
      assert.equal((await skip()).status, 409, mode + ': a skip for a reveal that has gone');
      assert.deepEqual([(await g.state()).phase, (await g.state()).index], ['question', 2], mode);
      phone.close();
    }));
  });

  test('second, late and stale taps: answers, Next and score checkpoints', async () => {
    const g = await server.room({ ...games.classic, seconds: 0, scoreInterval: 3 }, names);
    const [ada, bo] = g.keys;
    const first = await g.state();
    assert.equal((await g.answer(ada, 2, first)).status, 204);
    assert.equal((await g.answer(ada, 3, first)).status, 204, 'a second tap is accepted quietly');
    assert.equal((await g.state(ada)).selection, 2, 'and changes nothing');
    assert.equal((await g.answer(bo, 0, { ...first, index: 4 })).status, 409, 'an answer for another question');
    assert.equal((await g.answer(bo, 0, { ...first, game: first.game + 1 })).status, 409, 'an answer for another game');
    assert.equal((await g.press(g.host, { ...first, phase: 'reveal' })).status, 204, 'Next for a screen the room is not on');
    assert.equal((await g.state()).phase, 'question', 'is ignored');
    assert.equal((await g.press(bo, first)).status, 403, 'only the captain or TV moves the game on');
    // Reveal, tapped twice: the reveal, not the next question.
    assert.deepEqual([(await g.press(g.host, first)).status, (await g.press(g.host, first)).status], [204, 204]);
    const revealed = await g.state();
    assert.deepEqual([revealed.phase, revealed.index, revealed.answered], ['reveal', 0, 1]);
    assert.equal((await g.answer(bo, 0, first)).status, 409, 'an answer after the reveal');
    assert.equal((await g.state()).answered, 1);
    assert.equal((await g.state(bo)).player.score, 0);
    // On to the score checkpoint after question three: each press is one step, however many times it lands.
    const seen = [];
    for (let step = 0; step < 6; step++) {
      const at = await g.state();
      seen.push(at.phase + ' ' + at.index);
      if (at.phase === 'score-break') {
        // A phone reloads on the checkpoint: its own row, never the whole table.
        const own = await g.state(ada);
        assert.deepEqual([own.phase, own.scoreBreak.entries, own.scoreBreak.own.name], ['score-break', undefined, 'Ada']);
        assert.deepEqual([(await g.press(ada, at)).status, (await g.press(ada, at)).status], [204, 204], 'the captain double-taps');
        assert.deepEqual([(await g.state()).phase, (await g.state()).index], ['question', 3], 'one question on');
        break;
      }
      assert.deepEqual([(await g.press(g.host, at)).status, (await g.press(g.host, at)).status], [204, 204]);
    }
    assert.deepEqual(seen, ['reveal 0', 'question 1', 'reveal 1', 'question 2', 'reveal 2', 'score-break 2']);
  });

  test('Knockout: a player who is out is not waited for, cannot answer, and keeps their place on a reload', async () => {
    // A saved quiz of true-or-false questions whose answer is always "True", so the test knows the key.
    const customQuiz = { title: 'Hearts', questions: Array.from({ length: 6 }, (_, i) => ({ type: 'boolean', prompt: `Statement ${i + 1} is true.`, correct: 0 })) };
    const g = await server.room({ ...games.knockout, seconds: 0, autoReveal: true, customQuiz }, names);
    const out = g.keys[3];
    const living = g.keys.slice(0, 3);
    // Di misses four questions in a row (their phone is in their pocket): the first is a free miss (owner,
    // 5 December 2026), then all three hearts go.
    for (let round = 0; round < 4; round++) {
      const at = await g.state();
      assert.deepEqual([at.phase, at.index, at.responseTarget], ['question', round, 4]);
      for (const key of living) assert.equal((await g.answer(key, 0, at)).status, 204);
      // The question closes, the hearts break, the answers are shown, and on to the next question.
      assert.equal((await g.press(g.host, at)).status, 204);
      for (const step of ['hearts', 'reveal']) { assert.equal((await g.state()).phase, step); assert.equal((await g.press()).status, 204); }
    }
    const next = await g.state();
    assert.equal(next.phase, 'question');
    const back = await g.state(out);
    assert.deepEqual([back.player.lives, back.phase], [0, 'question'], 'out, and still watching the right screen');
    assert.equal((await g.answer(out, 0, next)).status, 409);
    assert.equal((await g.call('/draft', { key: out, body: { game: next.game, index: next.index, value: 5 } })).status, 204);
    assert.equal(next.responseTarget, 3, 'the room waits for the three still in, though all four phones are here');
    for (const key of living) assert.equal((await g.answer(key, 0, next)).status, 204);
    const closed = await until(async () => { const now = await g.state(); return now.phase === 'hearts' && now; }, 'Knockout to check the hearts once the three still in have answered');
    assert.deepEqual([closed.index, closed.answered], [4, 3]);
  });
});
