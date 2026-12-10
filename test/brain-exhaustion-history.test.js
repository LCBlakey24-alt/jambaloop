import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import test from 'node:test';
import {brainPuzzleBank, drawBrainPuzzle, startBrainGame, publicBrain} from '../brain-ladder.js';

function firstRandom(t) {
  const rng = t.mock.method(crypto, 'randomInt', () => 0);
  syncBuiltinESMExports();
  t.after(() => { rng.mock.restore(); syncBuiltinESMExports(); });
}
const roomFor = (level, seen) => ({
  mode: 'brain', game: 1, index: level - 1, count: 10, seen,
  players: new Map([['player', {id: 'p', name: 'Player', score: 0, wins: 0, streak: 0, bestStreak: 0, misses: 0}]]),
  liveConnections: new Map([['player', {}]]), lastSeen: new Map(),
});

test('exhausted Brain tiers rotate through their oldest puzzles and retain room history across fresh games', t => {
  firstRandom(t);
  const all = brainPuzzleBank.flat();
  for (let level = 1; level <= 10; level++) {
    const tier = brainPuzzleBank[level - 1];
    const seen = new Set(['unrelated-history', ...all.map(puzzle => puzzle.historyId)]);
    const room = roomFor(level, seen);
    const visited = new Set();
    for (let turn = 0; turn < tier.length + 2; turn++) {
      room.game++;
      startBrainGame(room, () => {});
      const question = room.party.question;
      assert.equal(question.level, level);
      assert.equal(question.id, tier[turn % tier.length].id, 'oldest eligible puzzle at level ' + level + ', draw ' + turn);
      if (turn < tier.length) visited.add(question.id);
      assert.equal(room.seen, seen);
      assert.ok(seen.has('unrelated-history'));
    }
    assert.equal(visited.size, tier.length);
    assert.equal(seen.size, all.length + tier.length + 1,
      'replay keeps only the existing stable puzzle ID and opaque ID, without accumulating aliases');
  }
});

test('Brain replay honours legacy puzzle IDs, raw prompts and the newest mixed history alias', t => {
  firstRandom(t);
  for (let level = 1; level <= 10; level++) {
    const tier = brainPuzzleBank[level - 1];
    for (const keyFor of [puzzle => puzzle.id, puzzle => puzzle.historyId, puzzle => puzzle.prompt]) {
      const room = roomFor(level, new Set(tier.map(keyFor)));
      for (let draw = 0; draw < 3; draw++) {
        startBrainGame(room, () => {});
        assert.equal(room.party.question.id, tier[draw].id);
        assert.ok(room.seen.has(tier[draw].id));
        assert.ok(room.seen.has(tier[draw].historyId));
        assert.ok(!room.seen.has(tier[draw].prompt), 'raw history is consolidated when this puzzle is replayed');
      }
    }
    const seen = new Set(tier.map(puzzle => puzzle.historyId));
    seen.add(tier[0].id); // An old room replayed it more recently than the device history.
    const room = roomFor(level, seen);
    startBrainGame(room, () => {});
    assert.equal(room.party.question.id, tier[1].id);
  }
});

test('the sole unseen new Brain structure wins over replay at every level and answers remain private', t => {
  firstRandom(t);
  for (let level = 1; level <= 10; level++) {
    const tier = brainPuzzleBank[level - 1];
    const wanted = tier.at(-1);
    const room = roomFor(level, new Set(brainPuzzleBank.flat().filter(puzzle => puzzle !== wanted).map(puzzle => puzzle.historyId)));
    startBrainGame(room, () => {});
    assert.equal(room.party.question.id, wanted.id);
    assert.ok(wanted.id.startsWith('brain-v3-'), 'the newest structure is last in each tier');
    assert.equal(room.party.question.options[room.party.question.correct], wanted.answer);
    assert.equal(publicBrain(room, 'tv').question.correct, undefined);
    assert.equal(publicBrain(room, 'tv').question.explanation, undefined);
  }
});

test('drawing a Brain puzzle remains read-only, supports missing history and keeps the old IDs', () => {
  const tier = brainPuzzleBank[0];
  const seen = new Set(tier.map(puzzle => puzzle.historyId));
  const before = [...seen];
  const selected = drawBrainPuzzle(1, seen);
  assert.deepEqual([...seen], before);
  assert.ok(tier.some(puzzle => puzzle.id === selected.id && puzzle.historyId === selected.historyId));
  assert.equal(drawBrainPuzzle(1).level, 1);
});
