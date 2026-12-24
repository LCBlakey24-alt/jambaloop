// Tumble Tray (13 December 2026): the shared pusher simulation and the authoritative room adapter.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {
  CHUTES, EXTEND_TICKS, LIGHTHOUSE_POINTS, TRAY, WINDOW_TICKS, copyTray, createReplay, createTray, runDrop, scoreEvents,
  seededRandom, tickAt, trayMoving,
} from '../public/over-the-edge/pusher.js';
import {
  EDGE_LENGTHS, advanceEdge, armEdge, countersFor, edgeEntrants, edgeReady, expireEdge, landingFor, publicEdge,
  startEdge, submitEdge,
} from '../edge-room.js';
import {questionBand} from '../public/play-controls.js';
import {triviaFactId} from '../related-trivia-facts.js';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const landingAt = (chute, dx = 0, dy = 0) => ({x: CHUTES[chute - 1].x + dx, y: CHUTES[chute - 1].y + dy});

// ---------- The simulation ----------

test('the same tray and landing give the identical result every time (1,000 runs, plus full windows from many seeds)', () => {
  const start = createTray(seededRandom(4242));
  const landing = landingAt(2, 1.25, -0.5);
  const reference = createReplay(start, landing);
  reference.advanceTo(90);
  const expected = digest([reference.tray, reference.events]);
  for (let run = 0; run < 1000; run++) {
    const replay = createReplay(start, landing);
    replay.advanceTo(90);
    assert.equal(digest([replay.tray, replay.events]), expected, 'run ' + run);
  }
  // Whole windows: two independent passes over the same twelve seeds agree exactly.
  const pass = () => Array.from({length: 12}, (_, i) => {
    const tray = createTray(seededRandom(1000 + i));
    return digest(runDrop(tray, landingAt(1 + (i % 4), (i % 5) - 2, ((i * 3) % 7) / 8)));
  });
  assert.deepEqual(pass(), pass());
  assert.deepEqual(start, createTray(seededRandom(4242)), 'running a drop never changes the tray it started from');
});

test('a replay reaches the same tray at any frame rate, and elapsed time maps to whole ticks', () => {
  const start = createTray(seededRandom(77));
  const landing = landingAt(3, -1.5, 0.75);
  const result = runDrop(start, landing);
  const positions = tray => tray.discs.map(({id, kind, tier, x, y}) => [id, kind, tier, x, y]);
  for (const step of [1, 2, 7, 33, result.ticks]) {
    const replay = createReplay(start, landing);
    for (let tick = step; tick < result.ticks; tick += step) replay.advanceTo(tick);
    replay.advanceTo(result.ticks);
    assert.equal(replay.ticks, result.ticks);
    assert.deepEqual(positions(replay.tray), positions(result.tray), 'step ' + step);
    assert.deepEqual(replay.events, result.events, 'step ' + step);
  }
  // 30, 60 or 144 frames a second land on the same tick for the same elapsed time.
  for (const ms of [0, 16, 500, 1000, 2999, 6000]) {
    const at30 = Math.round(ms / (1000 / 30)) * (1000 / 30), at144 = Math.round(ms / (1000 / 144)) * (1000 / 144);
    assert.ok(Math.abs(tickAt(at30) - tickAt(ms)) <= 2 && Math.abs(tickAt(at144) - tickAt(ms)) <= 1);
  }
  assert.equal(tickAt(1000), 60);
});

test('every drop settles within its cap, and the stored tray is at rest', () => {
  let tray = createTray(seededRandom(9));
  let extended = 0;
  for (let index = 0; index < 40; index++) {
    const {tray: after, ticks} = runDrop(tray, landingAt(1 + (index % 4), ((index * 5) % 9) / 3 - 1.5, ((index * 7) % 5) / 4 - 0.5));
    assert.ok(ticks >= WINDOW_TICKS && ticks <= WINDOW_TICKS + EXTEND_TICKS, 'window ' + ticks);
    if (ticks > WINDOW_TICKS) extended++;
    assert.equal(trayMoving(after), false);
    assert.ok(after.discs.every(disc => disc.vx === 0 && disc.vy === 0));
    assert.ok(after.discs.every(disc => Number.isFinite(disc.x) && Number.isFinite(disc.y)));
    tray = after;
  }
  assert.ok(extended <= 40);
});

test('scoring: front falls score one each, the Lighthouse token 15, gutters nothing', () => {
  assert.deepEqual(scoreEvents([]), {points: 0, counters: 0, lighthouse: false});
  assert.deepEqual(scoreEvents([{where: 'front', kind: 'counter'}, {where: 'gutter', kind: 'counter'}, {where: 'front', kind: 'counter'}]),
    {points: 2, counters: 2, lighthouse: false});
  assert.deepEqual(scoreEvents([{where: 'front', kind: 'lighthouse'}, {where: 'gutter', kind: 'lighthouse'}]),
    {points: LIGHTHOUSE_POINTS, counters: 0, lighthouse: true});
  assert.equal(LIGHTHOUSE_POINTS, 15);
});

// ---------- The room ----------

function table(size, {seed = 'edge-test-seed', count = 6, difficulty = 'mixed', seen = new Set()} = {}) {
  const now = Date.now();
  const room = {mode: 'edge', game: 1, phase: 'lobby', category: 'mixed', includeChristmas: false, seen, count,
    questionDifficulty: difficulty, players: new Map(), lastSeen: new Map(), liveConnections: new Map(), waiting: new Map(),
    host: 'host', pausedAt: 0, ends: 0, index: 0};
  for (let i = 0; i < size; i++) { room.players.set('k' + i, {id: 'p' + i, name: 'Player ' + i, score: 0, wins: 0}); room.lastSeen.set('k' + i, now); }
  const published = [];
  const publish = (r, quiet) => published.push(quiet ? 'quiet' : r.phase);
  startEdge(room, publish, {seed});
  const party = room.party;
  const submit = (key, data) => submitEdge(room, key, {game: room.game, index: room.index, ...data}, publish);
  const answer = (key, right = true) => submit(key, {action: 'answer', option: right ? party.question.correct : (party.question.correct + 1) % party.question.options.length});
  let dropIds = 0;
  const drop = (key, chute = 1, extra = {}) => submit(key, {action: 'drop', chute, drop: party.dropIndex, dropId: 'drop-' + (++dropIds), ...extra});
  const go = () => advanceEdge(room, publish);
  const dropper = () => party.order[party.turn];
  // Ends the current replay straight away (the host's Skip).
  const skip = () => { if (room.phase === 'edge-watch') go(); };
  const stop = () => { clearTimeout(room.edgeTimer); clearTimeout(room.deadline); };
  return {room, party, publish, published, submit, answer, drop, go, dropper, skip, stop};
}

test('answers close the question; right answers earn counters (two at levels 5–6); the reveal shows the key', () => {
  const t = table(3);
  const {room, party} = t;
  assert.equal(room.phase, 'edge-question');
  assert.equal(room.count, 6);
  assert.deepEqual(EDGE_LENGTHS, [6, 10, 15]);
  assert.deepEqual(t.answer('k0', true), [204]);
  assert.deepEqual(t.answer('k0', false), [204], 'a second tap keeps the first answer');
  assert.equal(party.answers.get('k0'), party.question.correct);
  t.answer('k1', false);
  assert.equal(room.phase, 'edge-question');
  t.answer('k2', true);
  assert.equal(room.phase, 'edge-reveal', 'everyone answered, so the question closes');
  const earn = countersFor(party.question);
  assert.equal(earn, party.question.difficulty >= 5 ? 2 : 1);
  const view = publicEdge(room, 'k1');
  assert.equal(view.correct, party.question.correct);
  assert.deepEqual(view.order.map(row => [row.id, row.counters]), [['p0', earn], ['p2', earn]]);
  assert.equal(view.results.find(row => row.id === 'p1').right, false);
  assert.equal(countersFor({difficulty: 5}), 2);
  assert.equal(countersFor({difficulty: 6}), 2);
  assert.equal(countersFor({difficulty: 4}), 1);
  t.stop();
});

test('the answer key, the seed and the exact tray stay private', () => {
  const t = table(3, {seed: 'a-very-private-seed-0001'});
  const {room} = t;
  for (const viewer of ['host', 'k0', 'k2']) {
    const view = publicEdge(room, viewer);
    const text = JSON.stringify(view);
    assert.equal(view.correct, undefined);
    assert.ok(!('correct' in view.question));
    assert.doesNotMatch(text, /"correct"/);
    // The secret itself, and any field that would carry it; a question may well be about garden seeds.
    assert.doesNotMatch(text, /a-very-private-seed|"[a-z]*seed[a-z]*":/i);
    if (viewer !== 'host') assert.equal(view.tray, undefined, 'phones get only a rounded picture');
    assert.ok(Array.isArray(view.picture));
  }
  assert.ok(publicEdge(room, 'host').tray, 'the TV gets the exact tray to draw');
  for (const key of ['k0', 'k1', 'k2']) t.answer(key, true);
  t.go();
  t.drop(t.dropper(), 2);
  assert.equal(room.phase, 'edge-watch');
  assert.ok(publicEdge(room, 'host').replay.before, 'the TV replays from the tray before the drop');
  for (const key of ['k0', 'k1']) {
    const view = publicEdge(room, key);
    assert.equal(view.replay.before, undefined);
    assert.equal(view.tray, undefined);
    assert.doesNotMatch(JSON.stringify(view), /seed/);
  }
  // Landing offsets come from the seed alone: different seeds land differently, the same seed the same.
  assert.deepEqual(landingFor('s1', 3, CHUTES[0]), landingFor('s1', 3, CHUTES[0]));
  const spread = new Set(Array.from({length: 20}, (_, i) => JSON.stringify(landingFor('s' + i, 0, CHUTES[0]))));
  assert.ok(spread.size > 10);
  for (let i = 0; i < 50; i++) {
    const point = landingFor('seed-' + i, i, CHUTES[i % 4]);
    assert.ok(Math.abs(point.x - CHUTES[i % 4].x) <= 3 && Math.abs(point.y - CHUTES[i % 4].y) <= 3);
    assert.equal(point.x * 8, Math.round(point.x * 8), 'whole eighths');
  }
  t.stop();
});

test('only the active dropper drops, once per earned counter; stale and repeated drops are refused', () => {
  const t = table(3);
  const {room, party} = t;
  for (const key of ['k0', 'k1', 'k2']) t.answer(key, true);
  t.go();
  assert.equal(room.phase, 'edge-drop');
  const first = t.dropper();
  const other = party.order[1];
  assert.equal(t.drop(other)[0], 403, 'another player cannot drop');
  assert.equal(t.drop('host')[0], 403, 'the TV cannot drop');
  assert.equal(t.drop(first, 9)[0], 400, 'only chutes 1 to 4');
  assert.equal(t.drop(first, 1, {drop: party.dropIndex + 1})[0], 409, 'a drop for a later slot is refused');
  assert.equal(t.drop(first, 1, {dropId: 'x'})[0], 400, 'a drop needs a readable receipt');
  const before = party.dropIndex;
  assert.deepEqual(t.drop(first, 3, {dropId: 'receipt-one'}), [204]);
  assert.equal(party.dropIndex, before + 1);
  assert.equal(room.phase, 'edge-watch');
  // A retry with the same receipt changes nothing; someone else reusing it is refused.
  assert.deepEqual(t.drop(first, 3, {dropId: 'receipt-one', drop: before}), [204]);
  assert.equal(t.drop(other, 3, {dropId: 'receipt-one', drop: before})[0], 409);
  assert.equal(party.dropIndex, before + 1, 'never dropped twice');
  assert.equal(t.drop(first, 2, {drop: before})[0], 409, 'during the replay nothing drops');
  assert.equal(t.drop(first, 2, {drop: before + 1})[0], 409);
  t.skip();
  // One counter each (or two at Hard): the first dropper's turn is over once their counters are spent.
  if (countersFor(party.question) === 1) {
    assert.equal(t.dropper(), other);
    assert.equal(t.drop(first, 1)[0], 403, 'no extra drop beyond the counters earned');
  } else {
    assert.equal(t.dropper(), first);
    assert.deepEqual(t.drop(first, 1), [204]);
    t.skip();
    assert.equal(t.dropper(), other);
    assert.equal(t.drop(first, 1)[0], 403);
  }
  t.stop();
});

test('the dropper scores every counter that falls in their window, including ones a rival left at the brink; Lighthouse is 15', () => {
  const t = table(2);
  const {room, party} = t;
  for (const key of ['k0', 'k1']) t.answer(key, true);
  t.go();
  const dropper = t.dropper();
  const rival = party.order.find(key => key !== dropper);
  // A column of counters from the shelf to the lip (left there by earlier drops), with the Lighthouse at the front:
  // the shelf pushes the whole column, so the front counters fall during this drop.
  const tray = copyTray(party.tray);
  tray.discs = [];
  let id = 1;
  for (let y = TRAY.shelfFront + TRAY.radius + 0.2; y < TRAY.front - TRAY.lighthouseRadius; y += 2 * TRAY.radius) tray.discs.push({id: id++, kind: 'counter', tier: 1, x: 50, y, vx: 0, vy: 0});
  tray.discs.push({id: id++, kind: 'lighthouse', tier: 1, x: 50, y: TRAY.front - 0.4, vx: 0, vy: 0});
  tray.nextId = id;
  party.tray = tray;
  const expected = scoreEvents(runDrop(tray, landingFor(party.seed, party.dropIndex, CHUTES[0])).events);
  assert.ok(expected.lighthouse, 'the crafted column pushes the Lighthouse over');
  const rivalBefore = room.players.get(rival).score;
  t.drop(dropper, 1);
  assert.equal(room.players.get(dropper).score, expected.points);
  assert.ok(expected.points >= LIGHTHOUSE_POINTS);
  assert.equal(room.players.get(rival).score, rivalBefore, 'the rival scores nothing on someone else’s drop');
  const view = publicEdge(room, 'host');
  assert.equal(view.replay.points, expected.points);
  assert.equal(view.lighthouse.by.id, room.players.get(dropper).id);
  assert.equal(party.tray.discs.some(disc => disc.kind === 'lighthouse'), false, 'the token is gone once it falls');
  t.stop();
});

test('a whole random game: each drop scores exactly its front falls (gutters score nobody), and the scores add up', () => {
  let gutterSeen = false, frontSeen = false;
  for (const seed of ['g1', 'g2', 'g3', 'g4']) {
    const t = table(3, {seed, count: 6});
    const {room, party} = t;
    let guard = 0;
    while (room.phase !== 'finished' && guard++ < 500) {
      if (room.phase === 'edge-question') { for (const key of ['k0', 'k1', 'k2']) t.answer(key, true); continue; }
      if (room.phase === 'edge-reveal') { t.go(); continue; }
      if (room.phase === 'edge-drop') {
        const key = t.dropper();
        const before = room.players.get(key).score;
        const others = [...room.players].filter(([k]) => k !== key).map(([, p]) => p.score);
        assert.deepEqual(t.drop(key, 1 + (party.dropIndex % 4)), [204]);
        const last = party.last;
        assert.equal(room.players.get(key).score - before, last.counters + (last.lighthouse ? 15 : 0));
        assert.deepEqual([...room.players].filter(([k]) => k !== key).map(([, p]) => p.score), others);
        if (last.gutters) gutterSeen = true;
        if (last.counters) frontSeen = true;
        t.skip();
      }
    }
    assert.equal(room.phase, 'finished');
    const view = publicEdge(room, 'host');
    const best = Math.max(...view.scores.map(row => row.points));
    assert.deepEqual(view.winners, view.scores.filter(row => row.points === best).map(row => row.id));
    t.stop();
  }
  assert.ok(frontSeen, 'counters fell over the front in these games');
  assert.ok(gutterSeen, 'and some slipped into a gutter');
});

test('the starting seat moves on one each round', () => {
  const t = table(4, {count: 6});
  const {room, party} = t;
  const firsts = [];
  while (room.phase !== 'finished') {
    if (room.phase === 'edge-question') { for (const key of party.seats) t.answer(key, true); continue; }
    if (room.phase === 'edge-reveal') { firsts.push(party.order[0]); assert.equal(party.order.length, 4); t.go(); continue; }
    if (room.phase === 'edge-drop') { t.drop(t.dropper(), 2); t.skip(); }
  }
  assert.deepEqual(firsts, ['k0', 'k1', 'k2', 'k3', 'k0', 'k1']);
  t.stop();
});

test('questions keep strictly to the chosen difficulty band and do not repeat across games', () => {
  for (const difficulty of ['easy', 'medium', 'hard']) {
    const [low, high] = questionBand(difficulty);
    const seen = new Set();
    const t1 = table(2, {difficulty, count: 15, seen});
    const first = t1.party.questions;
    assert.equal(first.length, 15);
    assert.ok(first.every(q => q.difficulty >= low && q.difficulty <= high && q.type === 'choice' && q.options.length >= 2), difficulty);
    if (difficulty === 'hard') assert.ok(first.every(q => countersFor(q) === 2), 'every Hard question is worth two counters');
    // Play the first game through (nobody right, so no drops) so every question asked is remembered.
    while (t1.room.phase !== 'finished') {
      if (t1.room.phase === 'edge-question') { t1.answer('k0', false); t1.answer('k1', false); } else t1.go();
    }
    t1.stop();
    // Then start another game in the same room history.
    const t2 = table(2, {difficulty, count: 15, seen});
    const second = t2.party.questions;
    assert.ok(second.every(q => q.difficulty >= low && q.difficulty <= high), difficulty + ' second game');
    const firstIds = new Set(first.map(q => triviaFactId(q.prompt)));
    assert.equal(second.filter(q => firstIds.has(triviaFactId(q.prompt))).length, 0, difficulty + ': no repeats while unseen questions remain');
    t2.stop();
  }
});

test('an away dropper is moved to the end of the round, then keeps their counters for the next round', () => {
  const t = table(3, {count: 6});
  const {room, party} = t;
  for (const key of ['k0', 'k1', 'k2']) t.answer(key, true);
  t.go();
  const away = t.dropper();
  const counters = party.pending;
  // Connected (or only just gone): nobody can move their drop.
  assert.equal(t.submit('host', {action: 'later', drop: party.dropIndex})[0], 409);
  room.lastSeen.set(away, Date.now() - 60_000);
  assert.equal(t.submit('k1' === away ? 'k2' : 'k1', {action: 'later', drop: party.dropIndex})[0], 403, 'a player cannot move another player’s drop while the TV is here');
  assert.equal(publicEdge(room, 'host').canLater, true);
  assert.deepEqual(t.submit('host', {action: 'later', drop: party.dropIndex}), [204]);
  assert.equal(party.order.at(-1), away, 'their drop moved to the end');
  assert.notEqual(t.dropper(), away);
  while (t.dropper() !== away) { t.drop(t.dropper(), 1); t.skip(); }
  assert.equal(publicEdge(room, 'host').laterKeeps, true);
  const scoreBefore = room.players.get(away).score;
  assert.deepEqual(t.submit('host', {action: 'later', drop: party.dropIndex}), [204]);
  assert.equal(room.players.get(away).score, scoreBefore, 'skipped without penalty');
  assert.equal(room.phase, 'edge-question', 'the round is over');
  // Next round: they are back and answer wrongly, but still drop the kept counters.
  room.lastSeen.set(away, Date.now());
  for (const key of ['k0', 'k1', 'k2']) t.answer(key, key !== away);
  const row = publicEdge(room, away).results.find(result => result.id === room.players.get(away).id);
  assert.equal(row.carried, counters);
  assert.equal(row.counters, counters);
  assert.ok(party.order.includes(away));
  t.stop();
});

test('placings count only players who answered; the replay hold re-arms from its stored end', () => {
  const t = table(3, {count: 6});
  const {room, party, publish} = t;
  t.answer('k0', true); t.answer('k1', false);
  assert.equal(room.phase, 'edge-question', 'waiting for the third player, who is still here');
  room.lastSeen.set('k2', Date.now() - 60_000);
  assert.equal(edgeReady(room, publish), true, 'once they have gone, the two answers in are enough');
  assert.equal(room.phase, 'edge-reveal');
  assert.deepEqual([...edgeEntrants(room)].sort(), ['p0', 'p1']);
  t.go();
  t.drop('k0', 4);
  assert.equal(room.phase, 'edge-watch');
  // A handover drops the timer; armEdge sets it again from party.replayUntil.
  clearTimeout(room.edgeTimer); room.edgeTimer = undefined;
  party.replayUntil = Date.now() - 1;
  armEdge(room, publish);
  assert.ok(room.edgeTimer, 'the replay hold is armed again');
  return new Promise(resolve => setTimeout(() => {
    assert.notEqual(room.phase, 'edge-watch', 'the overdue replay moved on by itself');
    // The optional answer timer only closes a question once its clock has run out.
    if (room.phase === 'edge-question') {
      room.ends = Date.now() + 60_000;
      expireEdge(room, publish);
      assert.equal(room.phase, 'edge-question');
    }
    t.stop();
    resolve();
  }, 30));
});
