// One free miss for a sleeping phone (owner, 5 December 2026). In Knockout, Brain Ladder, Way Off and More or
// Less elimination, a player whose phone was away for the whole question and who did not answer loses nothing
// the first time in a game. After that the usual rules apply, and a player who was here at any point during
// the question gets no free miss. The bookkeeping travels in the TV's sealed copy mid-question.
// See docs/FAIR_TO_ABSENT_PLAYERS_2026-12-05.md.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { advanceBrain, startBrainGame, submitBrain, publicBrain } from '../brain-ladder.js';
import { advanceMoreLess, publicMoreLess, startMoreLess, voteMoreLess } from '../more-less.js';
import { noteQuestionPresence, presentDuringQuestion, spendFreeMiss, touchPlayer, watchQuestionPresence } from '../room-presence.js';
import { makeRoom, openStream, roomOn, startServer, until } from './fair-absent-helpers.js';

const blankPlayer = name => ({ id: 'id-' + name, name, score: 0, wins: 0, streak: 0, bestStreak: 0, misses: 0, rounds: [] });
// A hand-built room: `here` have an open live stream, everyone else's phone is away.
function engineRoom(names, here, extra = {}) {
  const players = new Map(names.map(name => [name, blankPlayer(name)]));
  return { players, waiting: new Map(), lastSeen: new Map(names.map(name => [name, Date.now()])),
    liveConnections: new Map(here.map(name => [name, openStream()])), index: 0, count: 5, game: 1, seen: new Set(), phase: 'lobby', ...extra };
}
const noPublish = () => {};

describe('the presence record and the free miss', () => {
  test('a phone counts as here if its stream was open when the question opened, or it was seen at any point during it', () => {
    const room = engineRoom(['Ada', 'Bo', 'Cy'], ['Ada']);
    watchQuestionPresence(room);
    assert.deepEqual(['Ada', 'Bo', 'Cy'].map(key => presentDuringQuestion(room, key)), [true, false, false]);
    // Bo's phone wakes for a moment and sends one request, then sleeps again: Bo was here.
    touchPlayer(room, 'Bo');
    // The reconnect grace does not count as being here: Cy's last request was just before the question.
    assert.deepEqual(['Ada', 'Bo', 'Cy'].map(key => presentDuringQuestion(room, key)), [true, true, false]);
    // A new question starts a new record.
    room.liveConnections.clear();
    watchQuestionPresence(room);
    assert.deepEqual(['Ada', 'Bo', 'Cy'].map(key => presentDuringQuestion(room, key)), [false, false, false]);
    // Waiting players and unknown keys are never recorded.
    noteQuestionPresence(room, 'host-key');
    assert.equal(room.questionPresence.size, 0);
  });

  test('once per game, only for a player away for the whole question; a copy with no record gives none', () => {
    const room = engineRoom(['Ada', 'Cy'], ['Ada']);
    watchQuestionPresence(room);
    assert.equal(spendFreeMiss(room, 'Ada'), false, 'here: no free miss');
    assert.equal(spendFreeMiss(room, 'Cy', 0), true, 'away: the first miss is free');
    assert.deepEqual([room.players.get('Cy').freeMissUsed, room.players.get('Cy').freeMissAt], [true, 0]);
    room.index = 1;
    watchQuestionPresence(room);
    assert.equal(spendFreeMiss(room, 'Cy'), false, 'away again: the usual rules apply');
    const older = engineRoom(['Di'], []);
    assert.equal(spendFreeMiss(older, 'Di'), false, 'no record of who was here: nobody is given one on a guess');
  });
});

describe('Brain Ladder and More or Less engines', () => {
  test('Brain Ladder: an away phone keeps its lives once; the next miss costs a life; a phone seen during the puzzle pays', () => {
    const room = engineRoom(['Ada', 'Bo', 'Cy'], ['Ada'], { mode: 'brain', count: 5 });
    startBrainGame(room, noPublish);
    touchPlayer(room, 'Bo'); // Bo's phone is seen during the puzzle but Bo never answers.
    const option = room.party.question.correct;
    assert.deepEqual(submitBrain(room, 'Ada', { action: 'answer', index: 0, option }, noPublish), [204]);
    advanceBrain(room, noPublish);
    assert.equal(room.phase, 'brain-reveal');
    const out = Object.fromEntries(room.party.outcomes.map(row => [row.name, row]));
    assert.deepEqual([out.Ada.lives, out.Bo.lives, out.Cy.lives], [2, 1, 2]);
    assert.deepEqual([out.Bo.freeMiss, out.Cy.freeMiss], [undefined, true]);
    assert.equal(room.players.get('Cy').misses, 0, 'a free miss is not counted as a miss');
    // The TV sees who was away; Cy's phone gets its own verdict from the public outcomes.
    assert.equal(publicBrain(room, 'Cy').outcomes.find(row => row.name === 'Cy').freeMiss, true);
    advanceBrain(room, noPublish);
    assert.equal(room.phase, 'brain-question');
    assert.deepEqual(submitBrain(room, 'Ada', { action: 'answer', index: 1, option: room.party.question.correct }, noPublish), [204]);
    advanceBrain(room, noPublish);
    const second = Object.fromEntries(room.party.outcomes.map(row => [row.name, row]));
    assert.deepEqual([second.Cy.lives, second.Cy.freeMiss], [1, undefined], 'the second miss counts');
  });

  test('More or Less elimination: an away phone stays in once, then goes; a shared miss spends nobody\'s free miss', () => {
    const room = engineRoom(['Ada', 'Bo', 'Cy'], ['Ada', 'Bo'], { mode: 'moreless', moreLessStyle: 'elimination', moreLessDifficulty: 'easy', count: 6 });
    startMoreLess(room, noPublish);
    const right = q => { const [a, b] = q.options; return (q.direction === 'less' ? a.value < b.value : a.value > b.value) ? 0 : 1; };
    // Round 1: everybody here is wrong, so everyone stays in anyway and Cy's free miss is not spent.
    const wrong = 1 - right(room.party.question);
    for (const key of ['Ada', 'Bo']) assert.deepEqual(voteMoreLess(room, key, { game: 1, index: 0, action: 'vote', option: wrong }, noPublish), [204]);
    if (room.phase === 'moreless-vote') advanceMoreLess(room, noPublish);
    assert.equal(room.party.reprieve, true);
    assert.equal(room.players.get('Cy').freeMissUsed, undefined);
    advanceMoreLess(room, noPublish);
    // Round 2: Ada right, Bo wrong, Cy away. Bo goes; Cy stays on the free miss.
    const correct = right(room.party.question);
    voteMoreLess(room, 'Ada', { game: 1, index: 1, action: 'vote', option: correct }, noPublish);
    voteMoreLess(room, 'Bo', { game: 1, index: 1, action: 'vote', option: 1 - correct }, noPublish);
    if (room.phase === 'moreless-vote') advanceMoreLess(room, noPublish);
    assert.deepEqual([...room.moreLessAlive].sort(), ['Ada', 'Cy']);
    assert.equal(room.party.lastRound, false, 'two still in: the game goes on');
    assert.equal(publicMoreLess(room, 'Cy').freeMiss, true);
    assert.deepEqual(publicMoreLess(room, 'host').freeMisses, ['Cy']);
    assert.equal(publicMoreLess(room, 'Ada').freeMiss, undefined);
    advanceMoreLess(room, noPublish);
    // Round 3: Cy away again and Ada right: Cy goes.
    voteMoreLess(room, 'Ada', { game: 1, index: 2, action: 'vote', option: right(room.party.question) }, noPublish);
    if (room.phase === 'moreless-vote') advanceMoreLess(room, noPublish);
    assert.deepEqual([...room.moreLessAlive], ['Ada']);
    assert.equal(room.party.lastRound, true);
  });
});

describe('Knockout and Way Off on a real server', { concurrency: true }, () => {
  let server;
  before(async () => { server = await startServer({ KNOCKOUT_PER_LEVEL: '3' }); });
  after(() => server?.stop());

  test('Knockout: a phone away for the whole question keeps its heart once, the TV and that phone say so, and the next miss costs a heart', async () => {
    const g = await makeRoom(server, { mode: 'knockout', category: 'mixed', count: 60, seconds: 0 }, ['Ada', 'Bo', 'Cy', 'Di']);
    const [ada, bo, cy, di] = g.keys;
    const streams = [g.live(ada), g.live(bo)];
    await Promise.all(streams.map(stream => stream.ready));
    assert.equal((await g.press()).status, 204);
    let at = await g.state();
    assert.equal(at.phase, 'question');
    // Di's phone wakes during the question (one request) but Di never answers: Di was here.
    assert.equal((await g.state(di)).phase, 'question');
    for (const key of [ada, bo]) assert.equal((await g.answer(key, 0, at)).status, 204);
    assert.equal((await g.press(g.host, at)).status, 204);
    const hearts = await g.state();
    assert.equal(hearts.phase, 'hearts', 'the hearts come before the answers');
    assert.deepEqual(hearts.freeMisses.map(row => row.name), ['Cy'], 'the TV names who was away');
    assert.equal(hearts.hearts.players.find(row => row.name === 'Cy').freeMiss, true);
    assert.equal((await g.press(g.host, hearts)).status, 204);
    const tv = await g.state();
    assert.equal(tv.phase, 'reveal');
    const cyView = await g.state(cy);
    assert.deepEqual([cyView.freeMiss, cyView.player.lives, cyView.lostLife], [true, 3, undefined], 'Cy kept the heart and is told why');
    assert.equal(cyView.freeMisses, undefined, 'only the TV gets the list');
    const diView = await g.state(di);
    assert.deepEqual([diView.freeMiss, diView.player.lives, diView.lostLife], [undefined, 2, true], 'here at some point: no free miss');
    // Question 2: Cy is away again. The usual rules apply.
    assert.equal((await g.press(g.host, tv)).status, 204);
    at = await g.state();
    assert.equal(at.phase, 'question');
    for (const key of [ada, bo, di]) assert.equal((await g.answer(key, 0, at)).status, 204);
    assert.equal((await g.press(g.host, at)).status, 204);
    const second = await g.state(cy);
    assert.deepEqual([second.freeMiss, second.player.lives, second.lostLife], [undefined, 2, true]);
    assert.equal((await g.state()).freeMisses, undefined);
    streams.forEach(stream => stream.close());
  });

  test('Way Off: a phone away for the whole round stays in once, the round is still contested by the guessers, and the next silence puts it out', async () => {
    const g = await makeRoom(server, { mode: 'wayoff', category: 'mixed', count: 5, seconds: 0 }, ['Ada', 'Bo', 'Cy', 'Di']);
    const [ada, bo, cy, di] = g.keys;
    const streams = [g.live(ada), g.live(bo), g.live(di)];
    await Promise.all(streams.map(stream => stream.ready));
    assert.equal((await g.press()).status, 204);
    const round = async guesses => {
      const at = await g.state();
      assert.equal(at.phase, 'question');
      for (const [key, guess] of guesses) assert.equal((await g.answer(key, guess, at)).status, 204);
      if ((await g.state()).phase === 'question') assert.equal((await g.press(g.host, at)).status, 204);
      const shown = await g.state();
      // Held back until the results stage, then shown.
      assert.equal(shown.freeMisses, undefined, 'nothing about the round before its results');
      assert.equal((await g.post('/estimate-reveal-skip', g.host, { game: shown.game, index: shown.index })).status, 204);
      return g.state();
    };
    const tv = await round([[ada, 10], [bo, 1e9], [di, 1e9 + 1]]);
    assert.deepEqual(tv.freeMisses.map(row => row.name), ['Cy']);
    assert.equal(tv.wayOut.length, 1, 'the guessers still contest the round');
    assert.ok(!tv.wayOut.some(row => row.name === 'Cy'));
    const cyView = await g.state(cy);
    assert.deepEqual([cyView.freeMiss, cyView.out], [true, false]);
    assert.equal((await g.press(g.host, tv)).status, 204);
    const living = (await g.state()).stillIn;
    const next = await round([[ada, 10]].concat(tv.wayOut.some(row => row.name === 'Di') ? [[bo, 11]] : [[di, 11]]));
    assert.ok(next.wayOut.some(row => row.name === 'Cy'), 'away a second time: out');
    assert.equal(next.freeMisses, undefined);
    assert.equal((await g.state(cy)).out, true);
    assert.ok(living >= 3);
    streams.forEach(stream => stream.close());
  });
});

test('sealed copy mid-question: who was here and who has used their free miss both travel to the new server', async () => {
  const secret = 'fair-absent-seal-key-0123456789abcdef';
  const env = { ROOM_SEAL_KEY: secret, KNOCKOUT_PER_LEVEL: '3' };
  const first = await startServer(env);
  let second;
  try {
    const g = await makeRoom(first, { mode: 'knockout', category: 'mixed', count: 60, seconds: 0 }, ['Ada', 'Bo', 'Cy', 'Di', 'Ei']);
    const [ada, bo, cy, di, ei] = g.keys;
    const streams = [g.live(ada), g.live(bo)];
    await Promise.all(streams.map(stream => stream.ready));
    assert.equal((await g.press()).status, 204);
    // Question 1 on the first server: Cy is away and spends the free miss; everyone else answers.
    let at = await g.state();
    for (const key of [ada, bo, di, ei]) assert.equal((await g.answer(key, 0, at)).status, 204);
    if ((await g.state()).phase === 'question') assert.equal((await g.press(g.host, at)).status, 204);
    assert.deepEqual((await g.state()).freeMisses.map(row => row.name), ['Cy']);
    const livesBefore = Object.fromEntries((await g.state()).hearts.players.map(row => [row.name, row.lives]));
    assert.equal((await g.press()).status, 204, 'to the answers');
    assert.equal((await g.press()).status, 204, 'to the next question');
    // Question 2: Di's phone is seen once (and never answers or comes back); Ei and Cy are away.
    at = await g.state();
    assert.equal(at.phase, 'question');
    assert.equal((await g.state(di)).phase, 'question');
    const copy = (await first.call('/' + g.code + '/keep', { key: g.host })).body;
    assert.ok(copy?.room, 'the TV holds a sealed copy');
    streams.forEach(stream => stream.close());
    await first.crash();
    second = await startServer(env);
    assert.equal((await second.call('/restore', { key: g.host, body: copy })).status, 201);
    assert.deepEqual(second.warnings.filter(line => /left out/i.test(line)), [], 'nothing left out of the copy');
    const h = roomOn(second, g);
    const back = await h.state();
    assert.equal(back.phase, 'question');
    // Only Ada and Bo come back after the restart, and answer.
    for (const key of [ada, bo]) assert.equal((await h.answer(key, 0, back)).status, 204);
    assert.equal((await h.press(h.host, back)).status, 204);
    const tv = await h.state();
    assert.equal(tv.phase, 'hearts');
    assert.deepEqual(tv.freeMisses.map(row => row.name), ['Ei'], 'Ei was away for the whole question, before and after the restart');
    const lives = Object.fromEntries(tv.hearts.players.map(row => [row.name, row.lives]));
    assert.equal(lives.Ei, livesBefore.Ei, 'Ei keeps the heart');
    assert.equal(lives.Cy, livesBefore.Cy - 1, 'Cy had already used the free miss before the restart');
    assert.equal(lives.Di, livesBefore.Di - 1, 'Di was seen before the restart, so gets no free miss after it');
    assert.equal((await h.state(ei)).freeMiss, true);
    assert.equal((await h.state(cy)).freeMiss, undefined);
  } finally {
    await first.stop();
    await second?.stop();
  }
});
