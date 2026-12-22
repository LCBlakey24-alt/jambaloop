// Tumble Tray, Pot mode (owner request, 15 December 2026): drop first, then answer for the pot. A turn is three drops
// by one player; whatever falls goes into their pot; one question: right banks the pot, wrong (or the pot timer)
// puts the pot's counters back on the tray, re-placed deterministically along the front of the bed.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {EDGE_POT_DROPS, advanceEdge, edgeAdvanceRefusal, edgeEntrants, expireEdge, finishReplay, landingFor, publicEdge, startEdge, submitEdge} from '../edge-room.js';
import {CHUTES, LIGHTHOUSE_POINTS, TRAY, copyTray, radiusOf, returnToTray, runDrop, scoreEvents, shelfFace} from '../public/over-the-edge/pusher.js';
import {phaseTimerField} from '../public/play-controls.js';
import {teamAssignments} from '../public/team-play.js';

function table(size, {teams = 0, seed = 'pot-seed', count = 6, difficulty = 'easy', phaseTimers, style = 'pot'} = {}) {
  const now = Date.now();
  const room = {mode: 'edge', game: 1, phase: 'lobby', category: 'mixed', includeChristmas: false, seen: new Set(), count,
    questionDifficulty: difficulty, players: new Map(), lastSeen: new Map(), liveConnections: new Map(), waiting: new Map(),
    host: 'host', pausedAt: 0, ends: 0, index: 0, clockVersion: 0, playStyle: teams ? 'teams' : 'individual', teams: [], phaseTimers, edgeStyle: style};
  for (let i = 0; i < size; i++) { room.players.set('k' + i, {id: 'p' + i, name: 'Player ' + i, score: 0, wins: 0}); room.lastSeen.set('k' + i, now); }
  if (teams) {
    const allocation = teamAssignments(room.players, 'edge', 'teams', teams);
    room.teams = allocation.groups;
    for (const [key, player] of room.players) player.team = allocation.ids.get(key);
  }
  const publish = () => {};
  startEdge(room, publish, {seed});
  const party = room.party;
  const submit = (key, data) => submitEdge(room, key, {game: room.game, index: room.index, ...data}, publish);
  let ids = 0;
  const drop = (key, chute = 1, extra = {}) => submit(key, {action: 'drop', chute, drop: party.dropIndex, dropId: 'pdrop-' + (++ids), ...extra});
  const answer = (key, right = true) => submit(key, {action: 'answer', option: right ? party.question.correct : (party.question.correct + 1) % party.question.options.length});
  const go = () => advanceEdge(room, publish);
  const expire = () => { room.ends = Date.now() - 1; expireEdge(room, publish); };
  const away = key => room.lastSeen.set(key, Date.now() - 60_000);
  const stop = () => { clearTimeout(room.edgeTimer); clearTimeout(room.deadline); };
  // Drops the whole turn (skipping each replay) and returns the pot.
  const turn = (chutes = [1, 2, 3]) => {
    const key = party.dropper;
    for (const chute of chutes) { assert.equal(room.phase, 'edge-drop'); assert.equal(drop(key, chute)[0], 204); go(); }
    return {key, pot: party.pot};
  };
  // A tray with a column of counters from the shelf face to the lip, so the next drop pushes some over.
  const column = (lighthouse = false) => {
    const tray = copyTray(party.tray);
    tray.discs = [];
    let id = 1;
    for (let y = TRAY.shelfFront + TRAY.radius + 0.2; y < TRAY.front - TRAY.lighthouseRadius; y += 2 * TRAY.radius) tray.discs.push({id: id++, kind: 'counter', tier: 1, x: 50, y, vx: 0, vy: 0});
    tray.discs.push({id: id++, kind: lighthouse ? 'lighthouse' : 'counter', tier: 1, x: 50, y: TRAY.front - 0.4, vx: 0, vy: 0});
    tray.nextId = id;
    party.tray = tray;
  };
  return {room, party, publish, submit, drop, answer, go, expire, away, stop, turn, column};
}

test('Pot mode starts on a drop; the length maps to whole rounds of one turn each; the pot timer is its own 30-second clock', () => {
  const field = phaseTimerField('edge', 'edge-pot');
  assert.equal(field.id, 'pot');
  assert.equal(field.seconds, 30);
  assert.equal(field.optional, false);
  for (const [players, count, rounds] of [[2, 6, 3], [6, 10, 2], [12, 10, 1], [1, 15, 15], [4, 15, 4]]) {
    const t = table(players, {count});
    assert.equal(t.party.style, 'pot');
    assert.equal(t.party.rounds, rounds, `${players} players, ${count} → ${rounds} rounds`);
    assert.equal(t.room.count, count, 'the room keeps the length setting for Play again');
    assert.equal(t.room.phase, 'edge-drop');
    assert.ok(t.party.questions.length >= rounds * players);
    t.stop();
  }
  // Teams: rounds by team.
  const teams = table(9, {teams: 3, count: 10});
  assert.equal(teams.party.rounds, 4);
  teams.stop();
  // The default style is unchanged.
  const classic = table(2, {style: 'counters'});
  assert.equal(classic.party.style, 'counters');
  assert.equal(classic.room.phase, 'edge-question');
  classic.stop();
});

test('a turn is three drops by one player; the pot is the server’s own sum and nobody scores until the answer', () => {
  const t = table(2);
  const {room, party} = t;
  const key = party.dropper;
  assert.equal(key, 'k0', 'round 1 starts at the first seat');
  let expected = 0;
  for (let n = 0; n < EDGE_POT_DROPS; n++) {
    const landing = landingFor(party.seed, party.dropIndex, CHUTES[n]);
    expected += scoreEvents(runDrop(party.tray, landing).events).points;
    const view = publicEdge(room, key);
    assert.equal(view.yourDrop, true);
    assert.equal(view.pot.dropNumber, n + 1);
    assert.equal(publicEdge(room, 'k1').yourDrop, false);
    assert.equal(t.drop('k1', 1)[0], 403, 'only the turn’s player drops');
    assert.equal(t.drop(key, n + 1)[0], 204);
    assert.equal(room.phase, 'edge-watch');
    assert.equal(publicEdge(room, 'host').pot.before + publicEdge(room, 'host').replay.points, party.pot.points);
    t.go();
  }
  assert.equal(party.pot.points, expected);
  assert.equal(room.players.get(key).score, 0, 'nothing is banked yet');
  // A fourth drop is refused: the turn has moved on to its question (or to the empty-pot note).
  assert.equal(t.drop(key, 1, {drop: party.dropIndex})[0], 409);
  t.stop();
});

test('right answer banks the pot; wrong puts the counters back along the front of the bed, the same way every time', () => {
  const run = right => {
    const t = table(2, {seed: 'pot-bank'});
    const {room, party} = t;
    t.column();
    const {key, pot} = t.turn([3, 3, 3]);
    assert.ok(pot.points > 0, 'the crafted column fills the pot');
    assert.equal(room.phase, 'edge-pot');
    const before = copyTray(party.tray);
    const host = publicEdge(room, 'host');
    assert.equal(host.pot.points, pot.points);
    assert.equal(host.pot.player.id, room.players.get(key).id);
    assert.equal(host.correct, undefined, 'no answer key while the pot question is open');
    t.answer(key, right);
    assert.equal(room.phase, 'edge-verdict');
    const verdict = publicEdge(room, 'host').verdict;
    assert.equal(verdict.right, right);
    assert.equal(typeof publicEdge(room, 'k1').correct, 'number', 'the answer is revealed with the verdict');
    return {t, room, party, key, pot, before, verdict};
  };
  const won = run(true);
  assert.equal(won.room.players.get(won.key).score, won.pot.points);
  assert.deepEqual(won.party.tray, won.before, 'a banked pot leaves the tray alone');
  won.t.stop();

  const lost = run(false);
  assert.equal(lost.room.players.get(lost.key).score, 0);
  assert.equal(lost.verdict.returned, lost.pot.counters);
  const back = lost.party.tray.discs.filter(disc => lost.pot.items.some(item => item.id === disc.id));
  assert.equal(back.length, lost.pot.items.length, 'every counter in the pot is back on the tray');
  assert.equal(lost.party.tray.discs.length, lost.before.discs.length + lost.pot.items.length);
  const face = shelfFace(lost.party.tray.tick);
  for (const disc of back) {
    assert.equal(disc.tier, 1);
    assert.ok(disc.y + radiusOf(disc) <= TRAY.front && disc.y - radiusOf(disc) >= face, 'on the bed, short of the edge');
    assert.ok(disc.y > TRAY.front - 25, 'near the front, waiting for the next dropper');
    for (const other of lost.party.tray.discs) if (other !== disc && other.tier === 1)
      assert.ok(Math.hypot(other.x - disc.x, other.y - disc.y) >= radiusOf(other) + radiusOf(disc) - 1e-9, 'touching nothing');
  }
  // Deterministic: the same seed and the same choices give the same tray.
  const again = run(false);
  assert.deepEqual(again.party.tray, lost.party.tray);
  again.t.stop();
  // And the next dropper benefits: the verdict hold ends, the next player is up on that tray.
  lost.t.go();
  assert.equal(lost.room.phase, 'edge-drop');
  assert.equal(lost.party.dropper, 'k1');
  lost.t.stop();
});

test('returnToTray is pure and deterministic, and never loses a counter even on a packed tray', () => {
  const t = table(1);
  const tray = t.party.tray;
  const items = [{id: 9001, kind: 'counter'}, {id: 9002, kind: 'lighthouse'}, {id: 9003, kind: 'counter'}];
  const copy = copyTray(tray);
  const a = returnToTray(tray, items);
  assert.deepEqual(tray, copy, 'the input tray is not changed');
  assert.deepEqual(a, returnToTray(copyTray(tray), items));
  assert.deepEqual(a.placed, [9002, 9001, 9003], 'the Lighthouse token is placed first');
  const many = Array.from({length: 40}, (_, index) => ({id: 10_000 + index, kind: 'counter'}));
  const packed = returnToTray(tray, many);
  assert.equal(packed.placed.length, 40);
  t.stop();
});

test('the Lighthouse token in the pot: 15 points if banked, back on the tray if missed', () => {
  for (const right of [true, false]) {
    const t = table(2, {seed: 'pot-lighthouse'});
    const {room, party} = t;
    t.column(true);
    const {key, pot} = t.turn([3, 3, 3]);
    assert.equal(pot.lighthouse, true, 'the crafted column tips the token into the pot');
    assert.ok(pot.points >= LIGHTHOUSE_POINTS);
    assert.equal(party.tray.discs.some(disc => disc.kind === 'lighthouse'), false);
    assert.equal(publicEdge(room, 'host').pot.lighthouse, true);
    t.answer(key, right);
    if (right) {
      assert.equal(room.players.get(key).score, pot.points);
      assert.equal(publicEdge(room, 'host').lighthouse.by.id, room.players.get(key).id);
    } else {
      assert.equal(party.tray.discs.filter(disc => disc.kind === 'lighthouse').length, 1, 'the token is back');
      assert.equal(party.lighthouse, undefined);
    }
    t.stop();
  }
});

test('privacy and authority in the pot question: one answerer, private play-along guesses, stale and repeated answers', () => {
  const t = table(3, {seed: 'pot-privacy'});
  const {room, party} = t;
  t.column();
  const {key} = t.turn([3, 3, 3]);
  assert.equal(room.phase, 'edge-pot');
  const others = ['k0', 'k1', 'k2'].filter(other => other !== key);
  for (const viewer of ['host', ...others, key]) {
    const json = JSON.stringify(publicEdge(room, viewer));
    assert.doesNotMatch(json, /"correct":\d/, 'no key for ' + viewer);
    assert.doesNotMatch(json, new RegExp(party.seed));
  }
  assert.equal(publicEdge(room, key).canAnswer, true);
  assert.equal(publicEdge(room, others[0]).canAnswer, false);
  assert.equal(publicEdge(room, others[0]).canGuess, true);
  // A play-along guess is private: it does not close the question, the TV sees only a count.
  const guess = (party.question.correct + 1) % party.question.options.length;
  assert.equal(t.submit(others[0], {action: 'answer', option: guess})[0], 204);
  assert.equal(room.phase, 'edge-pot');
  assert.equal(publicEdge(room, 'host').playingAlong, 1);
  assert.equal(publicEdge(room, others[0]).selected, guess);
  assert.equal(publicEdge(room, others[1]).selected, undefined);
  assert.equal(publicEdge(room, key).selected, undefined);
  assert.doesNotMatch(JSON.stringify(publicEdge(room, 'host')), /"selected":\d/);
  // A stale index is refused; the answerer's answer closes it; a second answer changes nothing.
  assert.equal(t.submit(key, {action: 'answer', option: party.question.correct, index: room.index - 1})[0], 409);
  assert.equal(t.answer(key, true)[0], 204);
  assert.equal(room.phase, 'edge-verdict');
  const banked = room.players.get(key).score;
  assert.equal(t.answer(key, false)[0], 409, 'the question has closed');
  assert.equal(room.players.get(key).score, banked);
  const verdict = publicEdge(room, others[0]).verdict;
  assert.deepEqual(verdict.yourGuess, {option: guess, right: false});
  assert.equal(verdict.guessers, 1);
  assert.equal(room.players.get(others[0]).score, 0, 'play-along guesses score nothing');
  assert.deepEqual(publicEdge(room, others[0]).playAlong, {guessed: 1, right: 0});
  t.stop();
});

test('the pot timer: the room clock, refusing an early Next while the answerer is here; running out puts the pot back', () => {
  const t = table(2, {seed: 'pot-timer'});
  const {room, party} = t;
  t.column();
  const {key, pot} = t.turn([3, 3, 3]);
  assert.equal(room.phase, 'edge-pot');
  assert.ok(room.ends > Date.now() + 25_000 && room.ends <= Date.now() + 30_000);
  assert.match(edgeAdvanceRefusal(room), /pot timer/);
  const discs = party.tray.discs.length;
  t.expire();
  assert.equal(room.phase, 'edge-verdict');
  assert.equal(party.verdict.timedOut, true);
  assert.equal(party.verdict.right, false);
  assert.equal(party.tray.discs.length, discs + pot.items.length);
  assert.equal(room.players.get(key).score, 0);
  // With the timer off, the host's Next closes it the same way.
  const off = table(2, {seed: 'pot-timer', phaseTimers: {pot: 0}});
  off.column();
  off.turn([3, 3, 3]);
  assert.equal(off.room.ends, 0);
  assert.equal(edgeAdvanceRefusal(off.room), undefined);
  off.go();
  assert.equal(off.room.phase, 'edge-verdict');
  assert.equal(off.party.verdict.answered, false);
  t.stop(); off.stop();
});

test('an empty pot asks no question and the next turn begins; the game ends after every turn', () => {
  const t = table(2, {seed: 'pot-empty', count: 6});
  const {room, party} = t;
  // An empty tray: nothing can fall.
  party.tray = {...copyTray(party.tray), discs: []};
  const asked = party.asked;
  const first = t.turn();
  assert.equal(first.pot.points, 0);
  assert.equal(room.phase, 'edge-verdict');
  assert.equal(party.verdict.empty, true);
  assert.equal(party.asked, asked, 'no question used');
  assert.equal(publicEdge(room, 'host').verdict.empty, true);
  t.go();
  assert.equal(party.dropper, 'k1');
  // Play the rest: 3 rounds × 2 players, answering right every time.
  let turns = 1;
  while (room.phase !== 'finished') {
    if (room.phase === 'edge-drop') { t.drop(party.dropper, 2); continue; }
    if (room.phase === 'edge-watch') { t.go(); continue; }
    if (room.phase === 'edge-pot') { t.answer(party.pot.key, true); continue; }
    if (room.phase === 'edge-verdict') { turns++; t.go(); continue; }
    assert.fail('unexpected phase ' + room.phase);
  }
  assert.equal(turns, 6);
  assert.equal(room.index, 6);
  assert.deepEqual([...edgeEntrants(room)].sort(), ['p0', 'p1']);
  const view = publicEdge(room, 'host');
  assert.ok(view.winners.length >= 1);
  t.stop();
});

test('away dropper: moved to the end of the round, then their turn kept for the next round; away part-way goes to the question', () => {
  const t = table(3, {seed: 'pot-away'});
  const {room, party} = t;
  t.away('k0');
  t.expire();
  assert.equal(party.dropIndex, 0, 'nobody drops for a phone that has gone');
  assert.equal(party.dropper, 'k1');
  assert.deepEqual(party.order, ['k1', 'k2', 'k0']);
  t.turn(); if (room.phase === 'edge-pot') t.answer('k1', true); t.go();
  t.turn(); if (room.phase === 'edge-pot') t.answer('k2', true); t.go();
  assert.equal(party.dropper, 'k0');
  // Still away: their turn is kept for next round.
  assert.equal(publicEdge(room, 'host').canLater, true);
  assert.equal(publicEdge(room, 'host').laterKeeps, true);
  assert.equal(t.submit('host', {action: 'later', drop: party.dropIndex})[0], 204);
  assert.equal(party.round, 1);
  assert.equal(party.earned.get('k0'), 2, 'one turn this round plus the kept one');
  // Back next round, then gone part-way through a turn: no more drops, straight to their question.
  room.lastSeen.set('k0', Date.now());
  while (party.dropper !== 'k0') {
    if (room.phase === 'edge-drop') t.drop(party.dropper, 1);
    else if (room.phase === 'edge-pot') t.answer(party.pot.key, true);
    else t.go();
  }
  t.column();
  assert.equal(t.drop('k0', 3)[0], 204);
  t.go();
  t.away('k0');
  t.expire();
  assert.equal(party.dropIndex > 0, true);
  assert.ok(['edge-pot', 'edge-verdict'].includes(room.phase), 'the turn moves to its question with what is in the pot');
  if (room.phase === 'edge-pot') assert.equal(party.pot.drops, 1);
  t.stop();
});

test('Teams: one member drops the whole turn and answers; the next turn goes to the next member; points are the team’s', () => {
  const t = table(6, {teams: 2, seed: 'pot-teams', count: 6});
  const {room, party} = t;
  const [a, b] = party.squads;
  const first = party.dropper;
  assert.ok(a.keys.includes(first));
  t.column();
  for (let n = 0; n < 3; n++) { assert.equal(party.dropper, first, 'the same member all turn'); t.drop(first, 3); t.go(); }
  assert.equal(room.phase, 'edge-pot');
  assert.equal(publicEdge(room, first).canAnswer, true);
  const mate = a.keys.find(key => key !== first);
  assert.equal(publicEdge(room, mate).canAnswer, false);
  assert.equal(publicEdge(room, mate).canGuess, true);
  const pot = party.pot.points;
  t.answer(first, true);
  for (const member of a.keys) assert.equal(room.players.get(member).score, pot);
  assert.equal(room.teams.find(team => team.id === a.id).score, pot);
  t.go();
  assert.ok(b.keys.includes(party.dropper), 'then the other team');
  t.turn(); if (room.phase === 'edge-pot') t.answer(party.pot.key, false); t.go();
  // Round 2 starts one team later, so team B goes first this time.
  assert.equal(party.round, 1);
  assert.ok(b.keys.includes(party.dropper), 'the next round starts one team later');
  t.turn(); if (room.phase === 'edge-pot') t.answer(party.pot.key, false); t.go();
  assert.ok(a.keys.includes(party.dropper));
  assert.notEqual(party.dropper, first, 'the next member of team A drops next time');
  // A member gone mid-turn: a connected teammate takes over and answers.
  const quiet = party.dropper;
  t.drop(quiet, 2); t.go();
  t.away(quiet);
  t.expire();
  assert.notEqual(party.pot.key, quiet);
  assert.ok(a.keys.includes(party.pot.key));
  t.stop();
});

test('finishReplay ignores stale calls and a verdict hold re-arms from replayUntil', () => {
  const t = table(2, {seed: 'pot-hold'});
  const {room, party} = t;
  t.column();
  t.turn([3, 3, 3]);
  t.answer(party.pot.key, false);
  assert.equal(room.phase, 'edge-verdict');
  assert.ok(party.replayUntil > Date.now());
  assert.ok(room.edgeTimer, 'the verdict hold is armed');
  finishReplay(room, t.publish);
  assert.equal(room.phase, 'edge-drop');
  finishReplay(room, t.publish);
  assert.equal(room.phase, 'edge-drop', 'a stale call changes nothing');
  t.stop();
});

test('the lobby timer summary lists only the question clock the chosen Tumble Tray style uses', async () => {
  const {timerSummary} = await import('../public/play-controls.js');
  const classic = timerSummary({mode: 'edge', edgeStyle: 'counters'});
  assert.match(classic, /Answer timer/);
  assert.match(classic, /Drop timer/);
  assert.doesNotMatch(classic, /Pot question timer/);
  const pot = timerSummary({mode: 'edge', edgeStyle: 'pot'});
  assert.match(pot, /Pot question timer/);
  assert.match(pot, /Drop timer/);
  assert.doesNotMatch(pot, /Answer timer/);
  // A room saved before Pot mode has no style: it is the classic game.
  assert.doesNotMatch(timerSummary({mode: 'edge'}), /Pot question timer/);
  // Other games are untouched.
  assert.match(timerSummary({mode: 'rare'}), /Answer timer/);
});
