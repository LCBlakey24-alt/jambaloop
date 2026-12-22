// Connection reliability, quiz games with their own engines (1 December 2026): Spotlight Wheel, Brain Ladder,
// Top Answers, Rare Find, Catch Up, More or Less, Grid Gambit and Quiz Race. Each test runs a real server and
// plays the awkward part of a game night: a phone that goes to sleep, a player who leaves for good, a page
// reload, a late joiner, a TV that drops, and a second or late tap. See
// docs/CONNECTION_RELIABILITY_2026-12-01_QUIZ.md for the full table.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { get } from 'node:http';
import { setTimeout as pause } from 'node:timers/promises';
import { after, before, describe, test } from 'node:test';
import { advancePartyWhenReady, startParty, submitParty } from '../party-games.js';
import { reconnectWindow } from '../room-presence.js';

// A phone counts as gone once it has been silent for the reconnect grace; the server notices within 3 seconds.
const GONE_MS = reconnectWindow + 9000;
let server;

async function startServer(env = {}) {
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOMS_PER_MINUTE: '5000', MAX_ROOMS: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000', ...env },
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
  const room = async (settings, names, { start = true } = {}) => {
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
    // Sent with the round the TV shows, so asking does not count as a sign of life from the player.
    const party = async (key, data, at) => {
      at ??= await state();
      return call(path + '/party', { key, body: { game: at.game, index: at.index, ...data } });
    };
    if (start) assert.equal((await press()).status, 204, settings.mode + ' starts');
    const ids = new Map();
    if (start) for (const key of keys) ids.set((await state(key)).player.id, key);
    return { code, path, host, keys, ids, state, press, party, call: (sub, options) => call(path + sub, options), live: key => live(code, key) };
  };
  return { origin, call, room, stop: async () => { if (child.exitCode === null) { child.kill('SIGTERM'); await once(child, 'exit'); } } };
}

async function until(check, what, timeout = 8000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) assert.fail('Timed out waiting for ' + what);
    await pause(100);
  }
}

const names = ['Ada', 'Bo', 'Cy', 'Di'];
// A stale press must leave the TV's view exactly as it was (the clock reading and update counter aside).
async function unchanged(g, expected) {
  const now = await g.state();
  assert.deepEqual({ ...now, now: 0, revision: 0 }, { ...expected, now: 0, revision: 0 }, 'a stale press changes nothing');
}
const noAnswerKey = (view, what) => assert.ok(!/"correct":/.test(JSON.stringify(view.party?.question ?? {})), what + ': no answer key');

// ---- Brain Ladder regression, at the engine ----

test('Brain Ladder: the question closes once the only player who has not answered has left', () => {
  const now = Date.now();
  const keys = ['a', 'b', 'c'];
  const room = { mode: 'brain', game: 1, index: 0, count: 5, phase: 'lobby', host: 'tv', seen: new Set(), pausedAt: 0, ends: 0,
    players: new Map(keys.map((key, i) => [key, { id: 'p' + i, name: 'Player ' + i, score: 0, wins: 0, streak: 0, bestStreak: 0, misses: 0 }])),
    waiting: new Map(), liveConnections: new Map(), lastSeen: new Map(keys.map(key => [key, now])) };
  let published = 0;
  const publish = () => { published++; };
  startParty(room, publish);
  assert.equal(room.phase, 'brain-question');
  for (const key of ['a', 'b']) assert.deepEqual(submitParty(room, key, { game: 1, index: 0, action: 'answer', option: 0 }, publish), [204]);
  assert.equal(room.phase, 'brain-question', 'still waiting for the third player while their phone is here');
  // No change in who is here: nothing moves.
  assert.equal(advancePartyWhenReady(room, publish), false);
  assert.equal(room.phase, 'brain-question');
  // The third phone has been silent past the reconnect grace. The presence check now closes the question,
  // as it already does for Top Answers, Rare Find and More or Less.
  room.lastSeen.set('c', now - reconnectWindow - 1);
  const before = published;
  assert.equal(advancePartyWhenReady(room, publish), true);
  assert.equal(room.phase, 'brain-reveal');
  assert.ok(published > before, 'every screen is told');
  // Away for the whole puzzle and the first time in this game: a free miss (owner, 5 December 2026).
  assert.equal(room.party.lives.get('c'), 2, 'the absent player keeps the life the first time');
  assert.equal(room.party.outcomes.find(row => row.id === 'p2').freeMiss, true);
  assert.equal(advancePartyWhenReady(room, publish), false, 'and it is revealed once only');
  assert.equal(room.party.outcomes.length, 3);
});

test('Brain Ladder: nobody has answered and everyone is away: the question waits rather than costing every player a life', () => {
  const now = Date.now();
  const keys = ['a', 'b'];
  const room = { mode: 'brain', game: 1, index: 0, count: 5, phase: 'lobby', host: 'tv', seen: new Set(), pausedAt: 0, ends: 0,
    players: new Map(keys.map((key, i) => [key, { id: 'p' + i, name: 'Player ' + i, score: 0, wins: 0, streak: 0, bestStreak: 0, misses: 0 }])),
    waiting: new Map(), liveConnections: new Map(), lastSeen: new Map(keys.map(key => [key, now - 60_000])) };
  startParty(room, () => {});
  assert.equal(advancePartyWhenReady(room, () => {}), false);
  assert.equal(room.phase, 'brain-question');
  assert.deepEqual([...room.party.lives.values()], [2, 2]);
});

// ---- Real server ----

describe('quiz games with their own engines, on a real server', { concurrency: true }, () => {
  before(async () => { server = await startServer({ CATCH_UP_SECONDS: '5', RACE_LENGTH_SCALE: '0.1' }); });
  after(() => server?.stop());

  test('a player who leaves for good: Brain Ladder, Top Answers, Rare Find and More or Less finish the step without them, and they can pick up when they return', async () => {
    const play = {
      brain: [{ mode: 'brain', category: 'mixed', count: 5, seconds: 0 }, { action: 'answer', option: 0 }, 'brain-reveal'],
      topanswers: [{ mode: 'topanswers', category: 'mixed', count: 3, seconds: 0 }, { action: 'poll', option: 0 }, 'top-guess'],
      rare: [{ mode: 'rare', category: 'mixed', count: 3, seconds: 0 }, { action: 'write', text: 'Zxqv not on any list' }, 'rare-review'],
      moreless: [{ mode: 'moreless', category: 'mixed', count: 3, seconds: 0 }, { action: 'vote', option: 0 }, 'moreless-reveal'],
    };
    const rooms = [];
    for (const [mode, [settings, move, next]] of Object.entries(play)) {
      const g = await server.room(settings, names);
      const at = await g.state();
      // Three answer. The fourth phone has gone: no stream and no request from it again.
      for (const key of g.keys.slice(0, 3)) assert.equal((await g.party(key, move, at)).status, 204, mode);
      assert.equal((await g.state()).phase, at.phase, mode + ': waits for the fourth player while they may still be here');
      rooms.push({ mode, g, at, next, move });
    }
    await Promise.all(rooms.map(async ({ mode, g, at, next }) => {
      const moved = await until(async () => { const now = await g.state(); return now.phase !== at.phase && now; }, mode + ' to move on without the absent player', GONE_MS);
      assert.equal(moved.phase, next, mode);
      assert.equal(moved.index, at.index, mode + ': the same round');
    }));
    for (const { mode, g, at, move } of rooms) {
      const gone = g.keys[3];
      // The absent phone comes back: the right screen, nothing of theirs recorded, and a late answer is refused.
      const back = await g.state(gone);
      assert.equal(back.phase, (await g.state()).phase, mode);
      assert.equal((await g.party(gone, move, at)).status, 409, mode + ': the closed step takes no late answer');
      if (mode === 'brain') {
        assert.equal(back.party.ownLives, 1, 'a missed puzzle costs a life');
        assert.equal(back.party.answered, false);
        assert.equal(back.player.score, 0);
      }
      if (mode === 'topanswers') {
        const now = await g.state();
        assert.equal((await g.party(gone, { action: 'guess', option: 1 }, now)).status, 204, 'they predict with everyone else');
        assert.equal((await g.state(gone)).party.predictionLocked, true);
        assert.equal((await g.state(gone)).party.pollLocked, false, 'their missed vote stays missed');
      }
      if (mode === 'moreless') assert.equal(back.party.locked, false);
      if (mode === 'rare') assert.equal(back.party.answered, false);
    }
  });

  test('Brain Ladder: reload, second tap, late answer and late joiner', async () => {
    const g = await server.room({ mode: 'brain', category: 'mixed', count: 5, seconds: 0 }, names);
    const [ada, bo] = g.keys;
    const at = await g.state();
    assert.equal(at.phase, 'brain-question');
    assert.equal((await g.party(ada, { action: 'answer', option: 2 }, at)).status, 204);
    assert.equal((await g.party(ada, { action: 'answer', option: 1 }, at)).status, 409, 'a second tap cannot change the answer');
    // The page reloads: the same key gets its own locked answer back and nobody else's.
    const mine = await g.state(ada);
    assert.deepEqual([mine.phase, mine.party.answered, mine.party.ownAnswer, mine.party.ownLives], ['brain-question', true, 2, 2]);
    noAnswerKey(mine, 'reloaded phone');
    const theirs = await g.state(bo);
    assert.deepEqual([theirs.party.answered, theirs.party.ownAnswer, theirs.party.submissions], [false, undefined, 1]);
    const tv = await g.state();
    assert.equal(tv.party.ownAnswer, undefined);
    noAnswerKey(tv, 'TV after a refresh');
    // Someone arrives mid-game: they wait for the next game and change no count.
    const late = (await g.call('/join', { body: { name: 'Eve', seenQuestions: [] } })).body.key;
    const waiting = await g.state(late);
    assert.deepEqual([waiting.phase, waiting.party, waiting.question], ['waiting', undefined, undefined]);
    assert.equal((await g.party(late, { action: 'answer', option: 0 }, at)).status, 403);
    const counted = await g.state();
    assert.deepEqual([counted.playerCount, counted.waitingCount, counted.party.responseTarget, counted.party.roster.length], [4, 1, 4, 4]);
    // The TV closes the question; a late answer and a stale press change nothing.
    assert.equal((await g.press(g.host, at)).status, 204);
    const revealed = await g.state();
    assert.equal(revealed.phase, 'brain-reveal');
    assert.equal((await g.party(bo, { action: 'answer', option: 0 }, at)).status, 409);
    assert.equal((await g.press(g.host, at)).status, 204, 'a second tap of "close" is ignored');
    await unchanged(g, revealed);
  });

  test('Top Answers: reload during the vote and the prediction, second taps and a late vote', async () => {
    const g = await server.room({ mode: 'topanswers', category: 'mixed', count: 3, seconds: 0 }, names);
    const [ada, bo, cy, di] = g.keys;
    const at = await g.state();
    assert.equal((await g.party(ada, { action: 'poll', option: 3 }, at)).status, 204);
    assert.equal((await g.party(ada, { action: 'poll', option: 0 }, at)).status, 409);
    const mine = await g.state(ada);
    assert.deepEqual([mine.phase, mine.party.pollLocked, mine.party.ownPoll, mine.party.counts], ['top-poll', true, 3, undefined]);
    assert.deepEqual([(await g.state(bo)).party.ownPoll, (await g.state()).party.ownPoll], [undefined, undefined], 'a vote is private to its phone');
    for (const key of [bo, cy]) assert.equal((await g.party(key, { action: 'poll', option: 1 }, at)).status, 204);
    // A late joiner waits for the next game and is not waited for.
    const late = (await g.call('/join', { body: { name: 'Eve', seenQuestions: [] } })).body.key;
    assert.deepEqual([(await g.state(late)).phase, (await g.state(late)).party], ['waiting', undefined]);
    assert.equal((await g.party(late, { action: 'poll', option: 1 }, at)).status, 403);
    assert.deepEqual([(await g.state()).party.pollResponseTarget, (await g.state()).party.pollCount], [4, 3]);
    // The TV closes the vote before the last player taps: their late vote is refused, not counted.
    assert.equal((await g.press(g.host, at)).status, 204);
    assert.equal((await g.press(g.host, at)).status, 204, 'the second tap does not also close the predictions');
    const guessing = await g.state();
    assert.equal(guessing.phase, 'top-guess');
    assert.equal((await g.party(di, { action: 'poll', option: 1 }, at)).status, 409);
    assert.equal(guessing.party.pollCount, 3);
    for (const key of g.keys) assert.equal((await g.party(key, { action: 'guess', option: 1 }, guessing)).status, 204);
    const result = await g.state();
    assert.equal(result.phase, 'top-reveal', 'everyone predicted: the result comes up by itself');
    assert.deepEqual(result.party.counts.reduce((sum, count) => sum + count, 0), 3, 'only the three votes cast in time');
    assert.equal((await g.party(ada, { action: 'guess', option: 0 }, guessing)).status, 409);
    assert.equal((await g.state(ada)).party.earned, (await g.state(bo)).party.earned, 'the same prediction earns the same');
  });

  test('Rare Find: reload keeps a typed answer private and locked; the TV keeps its review decisions after a refresh', async () => {
    const g = await server.room({ mode: 'rare', category: 'mixed', count: 3, seconds: 0 }, names);
    const [ada, bo] = g.keys;
    const at = await g.state();
    assert.equal((await g.party(ada, { action: 'write', text: 'Zxqv one' }, at)).status, 204);
    assert.equal((await g.party(ada, { action: 'write', text: 'Changed my mind' }, at)).status, 409);
    const mine = await g.state(ada);
    assert.deepEqual([mine.party.answered, mine.party.ownAnswer], [true, 'Zxqv one']);
    assert.ok(!JSON.stringify(await g.state(bo)).includes('Zxqv'), 'another phone never sees it');
    assert.ok(!JSON.stringify(await g.state()).includes('Zxqv'), 'nor does the TV while answers are open');
    // A late joiner waits for the next game: the round still closes when the four players have answered.
    const late = (await g.call('/join', { body: { name: 'Eve', seenQuestions: [] } })).body.key;
    assert.deepEqual([(await g.state(late)).phase, (await g.state(late)).party], ['waiting', undefined]);
    assert.equal((await g.party(late, { action: 'write', text: 'Zxqv three' }, at)).status, 403);
    for (const key of g.keys.slice(1)) assert.equal((await g.party(key, { action: 'write', text: 'Zxqv two' }, at)).status, 204);
    let tv = await g.state();
    assert.equal(tv.phase, 'rare-review', 'everyone answered: straight to the review');
    assert.equal((await g.party(g.host, { action: 'review', token: tv.party.reviews[0].token, decision: 'reject' }, tv)).status, 204);
    // The TV refreshes mid-review: its decision is still there and the undecided answer still waits.
    tv = await g.state();
    assert.deepEqual(tv.party.reviews.map(row => row.decision), ['reject', undefined]);
    assert.equal((await g.press(g.host, tv)).status, 204);
    assert.equal((await g.state()).phase, 'rare-review', 'the review cannot be skipped with an answer undecided');
    assert.equal((await g.party(g.host, { action: 'review', token: tv.party.reviews[1].token, decision: 'reject' }, tv)).status, 204);
    assert.equal((await g.press(g.host, tv)).status, 204);
    const revealed = await g.state();
    assert.equal(revealed.phase, 'rare-reveal');
    assert.equal((await g.party(ada, { action: 'write', text: 'Too late' }, at)).status, 409);
    assert.equal((await g.press(g.host, tv)).status, 204, 'a stale press does not start the next round');
    assert.deepEqual([(await g.state()).phase, (await g.state()).index], ['rare-reveal', 0]);
  });

  test('More or Less: reload keeps the locked choice; a second tap and a late vote change nothing', async () => {
    const g = await server.room({ mode: 'moreless', category: 'mixed', count: 3, seconds: 0, moreLessStyle: 'elimination' }, names);
    const [ada, bo, cy, di] = g.keys;
    const at = await g.state();
    assert.equal((await g.party(ada, { action: 'vote', option: 1 }, at)).status, 204);
    assert.equal((await g.party(ada, { action: 'vote', option: 0 }, at)).status, 409);
    const mine = await g.state(ada);
    assert.deepEqual([mine.phase, mine.party.locked, mine.party.ownVote, mine.party.correct, mine.party.values], ['moreless-vote', true, 1, undefined, undefined]);
    assert.deepEqual([(await g.state(bo)).party.ownVote, (await g.state()).party.count], [undefined, 1]);
    const late = (await g.call('/join', { body: { name: 'Eve', seenQuestions: [] } })).body.key;
    assert.equal((await g.state(late)).phase, 'waiting');
    assert.equal((await g.party(late, { action: 'vote', option: 0 }, at)).status, 403);
    assert.equal((await g.state()).party.target, 4, 'a late joiner is not waited for');
    for (const key of [bo, cy]) assert.equal((await g.party(key, { action: 'vote', option: 1 }, at)).status, 204);
    // The captain closes the vote from their phone; the fourth player's tap arrives afterwards.
    assert.equal((await g.press(ada, at)).status, 204);
    assert.equal((await g.press(ada, at)).status, 204);
    const revealed = await g.state();
    assert.deepEqual([revealed.phase, revealed.index], ['moreless-reveal', 0], 'the double tap did not skip the result');
    // Refused either way: the round has closed (409), or they are now watching after the elimination (403).
    assert.ok([403, 409].includes((await g.party(di, { action: 'vote', option: 1 }, at)).status));
    assert.deepEqual((await g.state()).party.counts, [0, 3]);
  });

  test('Spotlight Wheel: reload keeps advice and answer private; an absent expert or contestant is skipped once, never twice', async () => {
    const g = await server.room({ mode: 'spotlight', category: 'mixed', format: 'choice', count: 1, seconds: 0 }, names);
    const tvStream = g.live(g.host);
    assert.equal(await tvStream.ready, 200);
    assert.equal((await g.press()).status, 204, 'spin');
    let tv = await g.state();
    assert.equal(tv.phase, 'spotlight-expert');
    const contestant = g.ids.get(tv.party.contestant.id), expert = g.ids.get(tv.party.expert.id);
    const watcher = g.keys.find(key => key !== contestant && key !== expert);
    assert.equal((await g.party(contestant, { action: 'advice', option: 0 }, tv)).status, 403, 'only the expert advises');
    assert.equal((await g.party(expert, { action: 'advice', option: 1 }, tv)).status, 204);
    assert.equal((await g.party(expert, { action: 'advice', option: 2 }, tv)).status, 409, 'advice is given once');
    // Everyone reloads at the answer step.
    const views = { expert: await g.state(expert), contestant: await g.state(contestant), watcher: await g.state(watcher), tv: await g.state() };
    for (const [who, view] of Object.entries(views)) {
      assert.equal(view.phase, 'spotlight-answer', who);
      noAnswerKey(view, who);
    }
    assert.deepEqual([views.expert.party.advice, views.contestant.party.advice, views.watcher.party.advice, views.tv.party.advice], [1, 1, undefined, undefined]);
    assert.deepEqual([views.contestant.party.contestantTurn, views.expert.party.expertSubmitted], [true, true]);
    // The TV drops. The contestant has wandered off, so the captain moves the turn on from their phone.
    tvStream.close();
    const captain = g.keys[0];
    await until(async () => (await g.state(captain)).tvAway, 'the captain to see the TV has gone');
    const stuck = await g.state();
    if (captain !== contestant) {
      assert.equal((await g.press(captain, stuck)).status, 204);
      assert.equal((await g.press(captain, stuck)).status, 204, 'second tap');
    } else {
      assert.equal((await g.press(g.host, stuck)).status, 204);
      assert.equal((await g.press(g.host, stuck)).status, 204, 'second tap');
    }
    const revealed = await g.state();
    assert.deepEqual([revealed.phase, revealed.index, revealed.party.points, revealed.party.choice], ['spotlight-reveal', 0, 0, null], 'skipped once: no answer, no points, same round');
    assert.equal((await g.party(contestant, { action: 'answer', option: revealed.party.question.correct }, stuck)).status, 409, 'the late answer is refused');
    assert.equal((await g.state(contestant)).player.score, 0);
    // A late joiner waits and is in nobody's turn order.
    const late = (await g.call('/join', { body: { name: 'Eve', seenQuestions: [] } })).body.key;
    assert.equal((await g.state(late)).phase, 'waiting');
    assert.deepEqual([(await g.state()).party.roster.length, (await g.state()).total], [4, 4]);
    // The next round: an expert who never advises is skipped by one press, and the contestant still plays.
    assert.equal((await g.press()).status, 204);
    assert.equal((await g.press()).status, 204);
    tv = await g.state();
    assert.deepEqual([tv.phase, tv.index], ['spotlight-expert', 1]);
    assert.equal((await g.press(g.host, tv)).status, 204);
    assert.equal((await g.press(g.host, tv)).status, 204);
    const answering = await g.state();
    assert.equal(answering.phase, 'spotlight-answer', 'the double tap skipped the expert only');
    const next = g.ids.get(answering.party.contestant.id);
    assert.equal((await g.party(g.ids.get(answering.party.expert.id), { action: 'advice', option: 0 }, tv)).status, 409, 'late advice is refused');
    assert.equal((await g.party(next, { action: 'answer', option: 0 }, answering)).status, 204);
    assert.equal((await g.party(next, { action: 'answer', option: 1 }, answering)).status, 409);
    const done = await g.state();
    assert.deepEqual([done.phase, done.party.choice, done.party.advice], ['spotlight-reveal', 0, null]);
  });

  test('Catch Up: the leg clock runs with no TV, either side member answers, and a second or late tap is refused', async () => {
    const g = await server.room({ mode: 'catchup', category: 'mixed', count: 1, seconds: 0 }, names);
    const tvStream = g.live(g.host);
    assert.equal(await tvStream.ready, 200);
    assert.equal((await g.state()).phase, 'catch-ready');
    const captain = g.keys[0];
    assert.equal((await g.press(captain)).status, 204, 'the captain starts the leg');
    const leg = await g.state();
    assert.equal(leg.phase, 'catch-leg');
    const views = await Promise.all(g.keys.map(key => g.state(key)));
    const runners = g.keys.filter((_, i) => views[i].party.canAnswer), chasers = g.keys.filter((_, i) => !views[i].party.canAnswer);
    assert.deepEqual([runners.length, chasers.length], [2, 2], 'two a side');
    for (const view of views) {
      assert.equal(view.ends, leg.ends, 'every phone has the same deadline');
      assert.ok(view.party.question.prompt && !('correct' in view.party.question));
    }
    // The TV drops and a late joiner arrives; the leg carries on.
    tvStream.close();
    const late = (await g.call('/join', { body: { name: 'Eve', seenQuestions: [] } })).body.key;
    assert.equal((await g.state(late)).phase, 'waiting');
    assert.equal((await g.party(late, { action: 'answer', option: 0, step: leg.party.step }, leg)).status, 403);
    assert.equal((await g.party(chasers[0], { action: 'answer', option: 0, step: leg.party.step }, leg)).status, 403, 'not the other side');
    assert.equal((await g.party(runners[0], { action: 'answer', option: 0, step: leg.party.step }, leg)).status, 204);
    // A team-mate's tap for the same question arrives a moment later: it never lands on the next question.
    assert.equal((await g.party(runners[1], { action: 'answer', option: 0, step: leg.party.step }, leg)).status, 409);
    const after = await g.state(runners[1]);
    assert.equal(after.party.step, leg.party.step + 1);
    assert.equal(after.party.count + (after.party.last.correct ? 0 : 1), 1, 'one answer counted');
    assert.equal(after.ends, leg.ends, 'answers never restart the clock');
    // Nobody is connected by stream except one phone; the leg ends on the server's clock.
    const phone = g.live(runners[1]);
    assert.equal(await phone.ready, 200);
    const ended = await until(() => phone.lines.find(line => line.phase === 'catch-ready'), 'the leg to end by itself', 9000);
    assert.equal(ended.party.chasing, true);
    assert.equal(ended.party.target, after.party.count, 'the target is what the runners scored');
    phone.close();
    assert.equal((await g.party(runners[0], { action: 'answer', option: 0, step: after.party.step }, leg)).status, 409, 'a tap after the bell');
    assert.equal((await g.state(captain)).tvAway, true);
    assert.equal((await g.press(captain, ended)).status, 204, 'the captain starts the chase with the TV away');
    assert.equal((await g.press(captain, ended)).status, 204);
    const chase = await g.state(chasers[0]);
    assert.deepEqual([chase.phase, chase.party.canAnswer, chase.party.leg], ['catch-leg', true, 1], 'the second tap did not end the chase');
  });

  test('Grid Gambit: reload keeps the open tile; a second tap is refused; an absent player is passed once by the TV and their late tap ignored', async () => {
    const g = await server.room({ mode: 'gridgambit', category: 'mixed', count: 36, seconds: 0 }, ['Ada', 'Bo', 'Cy']);
    let tv = await g.state();
    assert.equal(tv.phase, 'grid-pick');
    let active = g.ids.get(tv.party.active.id);
    const tile = tv.party.board[0].tiles[0].id;
    const turn = tv.party.turn;
    const other = g.keys.find(key => key !== active);
    assert.equal((await g.party(other, { action: 'pick', turn, tile }, tv)).status, 403);
    assert.equal((await g.party(active, { action: 'pick', turn, tile }, tv)).status, 204);
    assert.equal((await g.party(active, { action: 'pick', turn, tile: tv.party.board[1].tiles[0].id }, tv)).status, 409, 'a second pick cannot swap the tile');
    // Reload: the player whose turn it is and the TV have the question. Since 19 December 2026 the other seated
    // phones have it too, to play along privately (the TV shows it to the room anyway). No one has the key.
    const mine = await g.state(active), theirs = await g.state(other);
    tv = await g.state();
    assert.deepEqual([mine.phase, mine.party.isActive, mine.party.selected.id], ['grid-question', true, tile]);
    assert.ok(mine.party.question.prompt && tv.party.question.prompt);
    assert.equal(theirs.party.question.prompt, tv.party.question.prompt);
    assert.deepEqual([theirs.party.isActive, theirs.party.canGuess], [false, true], 'play along, not answer');
    for (const view of [mine, theirs, tv]) assert.equal(view.party.question.correct, undefined);
    for (const view of [mine, theirs, tv]) assert.equal(view.party.result, undefined);
    assert.deepEqual([tv.party.canPass, tv.party.canSkip], [true, false], 'a connected player is only passed after a confirmation');
    assert.equal((await g.party(g.host, { action: 'skip', turn, tile }, tv)).status, 409);
    assert.equal((await g.party(active, { action: 'answer', turn, tile, option: 0 }, tv)).status, 204);
    assert.equal((await g.party(active, { action: 'answer', turn, tile, option: 1 }, tv)).status, 409);
    const revealed = await g.state();
    assert.deepEqual([revealed.phase, revealed.party.remaining, revealed.party.result.choice], ['grid-reveal', 35, 0]);
    assert.equal((await g.state(active)).player.score, revealed.party.result.points, 'scored once');
    // Two connected phones keep their streams. The next player's phone goes dark for good.
    const captain = g.keys[0];
    assert.equal((await g.press(captain, revealed)).status, 204);
    assert.equal((await g.press(captain, revealed)).status, 204, 'second tap');
    tv = await g.state();
    assert.deepEqual([tv.phase, tv.index, tv.party.turn], ['grid-pick', 1, turn + 1], 'one turn on, not two');
    active = g.ids.get(tv.party.active.id);
    if (active === captain) {
      // The captain takes their own turn first, so the player who then stalls is somebody else.
      const next = tv.party.board[1].tiles[0].id;
      assert.equal((await g.party(captain, { action: 'pick', turn: tv.party.turn, tile: next }, tv)).status, 204);
      assert.equal((await g.party(captain, { action: 'answer', turn: tv.party.turn, tile: next, option: 0 }, tv)).status, 204);
      assert.equal((await g.press(captain)).status, 204);
      tv = await g.state();
      active = g.ids.get(tv.party.active.id);
    }
    const used = 36 - tv.party.remaining;
    const here = g.keys.filter(key => key !== active).map(key => g.live(key));
    for (const stream of here) assert.equal(await stream.ready, 200);
    const stalled = await until(async () => { const now = await g.state(); return now.party.canSkip && now; }, 'the TV to be offered the pass', GONE_MS);
    assert.deepEqual([stalled.phase, stalled.party.turn, stalled.party.active.connected], ['grid-pick', tv.party.turn, false], 'the turn waited for them');
    const pass = { action: 'skip', turn: stalled.party.turn };
    assert.equal((await g.party(captain, pass, stalled)).status, 403, 'passing a turn stays with the TV');
    assert.equal((await g.party(g.host, pass, stalled)).status, 204);
    assert.equal((await g.party(g.host, pass, stalled)).status, 409, 'the second tap does not pass the next player too');
    const passed = await g.state();
    assert.deepEqual([passed.phase, passed.party.turn, 36 - passed.party.remaining, passed.party.active.connected], ['grid-pick', tv.party.turn + 1, used, true]);
    assert.notEqual(passed.party.active.id, stalled.party.active.id);
    // The absent phone wakes with its old screen: its pick for the passed turn is refused and the board is untouched.
    assert.equal((await g.party(active, { action: 'pick', turn: stalled.party.turn, tile: tv.party.board[2].tiles[0].id }, stalled)).status, 409);
    const back = await g.state(active);
    assert.deepEqual([back.phase, back.party.isActive, back.party.turn], ['grid-pick', false, tv.party.turn + 1]);
    for (const stream of here) stream.close();
  });

  test('Symbol Dash: the race runs on the server with every screen gone, a returning phone has its own symbol, and old taps are refused', async () => {
    const g = await server.room({ mode: 'quizrace', category: 'mixed', count: 5, seconds: 0, raceLength: 'short' }, ['Ada', 'Bo', 'Cy']);
    const [ada, bo] = g.keys;
    assert.equal((await g.state()).phase, 'race-countdown');
    const late = (await g.call('/join', { body: { name: 'Eve', seenQuestions: [] } })).body.key;
    // Nobody asks the server anything during the countdown: it still starts.
    await pause(3600);
    const racing = await g.state(ada);
    assert.equal(racing.phase, 'race');
    const question = racing.race.own.question;
    assert.ok(question?.id && question.prompt && !('correct' in question));
    assert.equal(racing.race.racers.length, 3);
    assert.deepEqual([(await g.state(late)).phase, (await g.state(late)).race.own], ['waiting', undefined], 'a late joiner watches');
    const send = (key, body) => g.call('/race-answer', { key, body: { game: racing.game, ...body } });
    assert.equal((await send(late, { questionId: question.id, option: 0 })).status, 403);
    assert.equal((await send(ada, { questionId: question.id, option: 0 })).status, 204);
    assert.equal((await send(ada, { questionId: question.id, option: 1 })).status, 409, 'second tap on the same question');
    const answered = (await g.state(ada)).race.own;
    assert.equal(answered.correct + answered.wrong, 1, 'counted once');
    assert.equal((await g.state()).race.own, undefined, 'the TV never holds a phone question');
    // A reload mid-race: the same key gets its own question, not someone else's.
    const theirs = (await g.state(bo)).race.own;
    assert.ok(theirs.question?.id);
    assert.equal(theirs.correct + theirs.wrong, 0);
    // Every screen goes quiet. One phone only listens: the race finishes on the server's clock.
    const phone = g.live(bo);
    assert.equal(await phone.ready, 200);
    const finished = await until(() => phone.lines.find(line => line.phase === 'finished'), 'the race to finish by itself', 25000);
    phone.close();
    assert.equal(finished.race.finished, true);
    assert.equal(finished.race.racers.length, 3);
    assert.equal((await send(bo, { questionId: theirs.question.id, option: 0 })).status, 409, 'a tap after the flag');
    assert.equal((await g.state(late)).phase, 'waiting');
  });

  test('Symbol Dash league: the captain pauses and resumes with the TV away, and a double tap starts one next race', async () => {
    const g = await server.room({ mode: 'quizrace', category: 'mixed', count: 5, seconds: 0, raceLength: 'short', raceLeague: true }, ['Ada', 'Bo']);
    const [captain, bo] = g.keys;
    const racing = await until(async () => { const now = await g.state(captain); return now.phase === 'race' && now.race.own.question && now; }, 'the first race to start');
    assert.equal(racing.tvAway, true);
    const pauseRace = (at, paused) => g.call('/pause', { key: captain, body: { game: at.game, phase: at.phase, index: at.index, clockVersion: at.clockVersion, paused } });
    assert.equal((await pauseRace(racing, true)).status, 204);
    assert.equal((await pauseRace(racing, true)).status, 409, 'a second tap does not un-pause it');
    const held = await g.state(captain);
    assert.equal(held.race.paused, true);
    assert.equal((await g.call('/race-answer', { key: bo, body: { game: held.game, questionId: (await g.state(bo)).race.own.question.id, option: 0 } })).status, 409, 'no answers while paused');
    await pause(400);
    assert.equal((await g.state()).race.time, held.race.time, 'the race clock is stopped on the server');
    assert.equal((await pauseRace(held, false)).status, 204);
    // Nobody presses anything else: the race finishes and the league table comes up by itself.
    const phone = g.live(bo);
    assert.equal(await phone.ready, 200);
    const table = await until(() => phone.lines.find(line => line.phase === 'race-standings'), 'the league table', 25000);
    assert.deepEqual([table.league.round, table.league.table.length], [1, 2]);
    assert.deepEqual([(await g.press(captain, table)).status, (await g.press(captain, table)).status], [204, 204]);
    const next = await g.state(captain);
    assert.deepEqual([next.phase, next.league.round], ['race-countdown', 1], 'one new race');
    assert.ok(next.race.time < 1500, 'and its countdown was not restarted by the second tap');
    // A tap left over from the first race is not taken as an answer in the second.
    await until(async () => (await g.state(bo)).race.own.question, 'the second race to ask a question');
    const now = await g.state(bo);
    assert.equal((await g.call('/race-answer', { key: bo, body: { game: now.game, questionId: now.race.own.question.id, option: 0 } })).status, 409, 'an answer without this race\'s number');
    assert.equal((await g.call('/race-answer', { key: bo, body: { game: now.game, raceRound: 1, questionId: now.race.own.question.id, option: 0 } })).status, 204);
    phone.close();
  });
});

