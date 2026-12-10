import assert from 'node:assert/strict';
import test from 'node:test';
import {makeQuestions, makeRaceQuestions, makeSoCloseQuestions, boardQuestion, specialistLevelQuestion,
  formatRowsForAudit} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {triviaFactId, triviaHistoryRank, rememberTriviaFact, hasSeenTriviaFact} from '../related-trivia-facts.js';

const ids = questions => questions.map(question => triviaFactId(question.prompt));
const historyFor = questions => new Set(questions.map(question => questionHistoryId(question.prompt)));

for (const format of ['choice', 'boolean', 'estimate', 'order', 'choice+boolean', 'mixed']) {
  test(`exhausted ${format} trivia chooses older facts before recent ones`, t => {
    t.mock.method(Math, 'random', () => 0);
    const all = makeQuestions('animals', 10_000, new Set(), format);
    assert.ok(all.length >= 12);
    const oldestFirst = [...all].reverse();
    const seen = historyFor(oldestFirst);
    const before = [...seen];
    const next = makeQuestions('animals', 12, seen, format);
    assert.deepEqual(ids(next), ids(oldestFirst.slice(0, 12)));
    assert.deepEqual([...seen], before, 'preparing a deck never marks it as played');
  });
}

test('mixed topics reuse the oldest eligible facts across categories', t => {
  t.mock.method(Math, 'random', () => 0);
  const all = makeQuestions('mixed', 10_000, new Set(), 'choice', false);
  const oldestFirst = [...all].reverse();
  const seen = historyFor(oldestFirst);
  assert.deepEqual(ids(makeQuestions('mixed', 15, seen, 'choice', false)), ids(oldestFirst.slice(0, 15)));
  assert.ok(!makeQuestions('mixed', 15, seen, 'choice', false).some(q => q.category === 'christmas'));
});

for (const edition of ['family', 'challenge']) {
  test(`the ${edition} edition reuses its oldest eligible questions`, t => {
    t.mock.method(Math, 'random', () => 0);
    const all = makeQuestions('mixed', 10_000, new Set(), 'choice', false, edition);
    const oldestFirst = [...all].reverse();
    assert.deepEqual(ids(makeQuestions('mixed', 12, historyFor(oldestFirst), 'choice', false, edition)), ids(oldestFirst.slice(0, 12)));
  });
}

for (const [band, minimum, maximum] of [['easy', 1, 2], ['medium', 3, 4], ['hard', 5, 6]]) {
  test(`Quiz Race reuses oldest ${band} questions without changing its tier`, t => {
    t.mock.method(Math, 'random', () => 0);
    const all = makeRaceQuestions('animals', band, false);
    const oldestFirst = [...all].reverse();
    const next = makeRaceQuestions('animals', band, false, historyFor(oldestFirst));
    assert.deepEqual(ids(next), ids(oldestFirst));
    assert.ok(next.every(q => q.difficulty >= minimum && q.difficulty <= maximum));
  });
}

test('So Close combines its dedicated and shared pools by oldest eligible replay', t => {
  t.mock.method(Math, 'random', () => 0);
  const all = makeSoCloseQuestions('animals', 10_000);
  const oldestFirst = [...all].reverse();
  assert.ok(oldestFirst.length >= 12);
  const seen = historyFor(oldestFirst);
  assert.deepEqual(ids(makeSoCloseQuestions('animals', 12, seen)), ids(oldestFirst.slice(0, 12)));
});

test('Board Race uses the oldest eligible question while preserving the rolled level', t => {
  t.mock.method(Math, 'random', () => 0);
  // Discover the actual eligible tier through its public draw API. Each unseen
  // draw stays in the tier until its finite pool is exhausted.
  const all = [], seen = new Set();
  for (let attempt = 0; attempt < 1000; attempt++) {
    const question = boardQuestion('animals', 'choice', 3, seen);
    if (seen.has(triviaFactId(question.prompt))) break;
    all.push(question);
    seen.add(triviaFactId(question.prompt));
  }
  assert.ok(all.length > 2);
  const next = boardQuestion('animals', 'choice', 3, historyFor([...all].reverse()));
  assert.equal(next.difficulty, 3);
  assert.equal(triviaFactId(next.prompt), triviaFactId(all.at(-1).prompt));
});

test('specialist Knockout rotates historical questions before repeating this game', t => {
  t.mock.method(Math, 'random', () => 0);
  const all = formatRowsForAudit().filter(q => q.category === 'football' && q.format === 'choice' && q.level === 2)
    .map(q => ({prompt: q.row[0]}));
  assert.ok(all.length > 2);
  const seen = historyFor([...all].reverse());
  const next = specialistLevelQuestion('football', 'choice', 2, seen, [all[0].prompt]);
  assert.equal(next.difficulty, 2);
  assert.equal(triviaFactId(next.prompt), triviaFactId(all.at(-1).prompt));
});

test('new content precedes every replay, including exhausted formats and topics', t => {
  t.mock.method(Math, 'random', () => 0);
  for (const [category, format] of [['animals', 'mixed'], ['mixed', 'choice']]) {
    const all = makeQuestions(category, 10_000, new Set(), format, false);
    const unseen = all.at(-1), older = all.slice(0, -1);
    const seen = historyFor(older);
    assert.deepEqual(ids(makeQuestions(category, 3, seen, format, false)),
      ids([unseen, ...older.slice(0, 2)]));
  }
});

test('a finite exhausted bank cycles only after every eligible fact has been reused', t => {
  t.mock.method(Math, 'random', () => 0);
  const bank = makeQuestions('animals', 10_000, new Set(), 'order');
  const seen = new Set(['unrelated-game-id', ...bank.map(q => questionHistoryId(q.prompt))]);
  for (let turn = 0; turn < bank.length + 2; turn++) {
    const before = [...seen];
    const [next] = makeQuestions('animals', 1, seen, 'order');
    assert.equal(triviaFactId(next.prompt), triviaFactId(bank[turn % bank.length].prompt));
    assert.deepEqual([...seen], before, 'selection remains read-only between games');
    rememberTriviaFact(seen, next.prompt);
  }
  assert.equal(seen.size, bank.length + 1);
  assert.ok(seen.has('unrelated-game-id'));
});

test('recency uses the newest raw, saved or retired alias of a reviewed fact', () => {
  const older = 'In chess, which piece moves only diagonally?';
  const retired = 'In chess, which piece can move diagonally any number of unobstructed squares?';
  const current = 'Which chess piece slides diagonally and can never move along a rank or file?';
  const other = 'An unrelated question';
  for (const alias of [retired, questionHistoryId(retired)]) {
    const history = [questionHistoryId(older), questionHistoryId(other), alias];
    for (const seen of [history, new Set(history)]) {
      const rank = triviaHistoryRank(seen);
      assert.equal(rank(current), 2);
      assert.equal(rank(older), 2);
      assert.equal(rank(other), 1);
      assert.equal(rank('An unseen question'), -1);
      assert.deepEqual([...seen], history);
    }
  }
  // Older stored arrays may contain the same hash twice; the latest wins.
  assert.equal(triviaHistoryRank([questionHistoryId(other), 'unrelated', questionHistoryId(other)])(other), 2);
});

test('recording an issued fact consolidates aliases and preserves unrelated history', () => {
  const variants = ['Which chess piece moves in an L shape?', 'Which chess piece moves in an L-shape?',
    'In chess, which piece moves in an L shape?', 'A knight in chess moves in an L shape.'];
  const seen = new Set(['other-game', ...variants, ...variants.map(questionHistoryId), 'most-recent-other-game']);
  const id = rememberTriviaFact(seen, variants.at(-1));
  assert.equal(id, triviaFactId(variants[0]));
  assert.deepEqual([...seen], ['other-game', 'most-recent-other-game', id]);
  for (const prompt of variants) assert.ok(hasSeenTriviaFact(seen, prompt));
  rememberTriviaFact(seen, variants[1]);
  assert.equal(seen.size, 3, 'repeated updates never grow aliases');
  assert.deepEqual([...seen], ['other-game', 'most-recent-other-game', id]);
});

test('a rank snapshot remains stable when its original history changes', () => {
  const first = 'Which chess piece moves in an L shape?';
  const alias = 'A knight in chess moves in an L shape.';
  const other = 'An unrelated question';
  const seen = new Set();
  const emptySnapshot = triviaHistoryRank(seen);
  rememberTriviaFact(seen, first);
  const firstSnapshot = triviaHistoryRank(seen);
  assert.equal(firstSnapshot(first), 0);
  rememberTriviaFact(seen, other);
  rememberTriviaFact(seen, alias);
  const latestSnapshot = triviaHistoryRank(seen);
  assert.equal(emptySnapshot(first), -1, 'an empty snapshot does not acquire later entries');
  assert.equal(firstSnapshot(first), 0, 'an already-read rank keeps its original position');
  assert.equal(firstSnapshot(alias), 0, 'an alias first read later still uses the original snapshot');
  assert.equal(firstSnapshot(other), -1);
  assert.equal(latestSnapshot(first), 1);
  assert.equal(latestSnapshot(alias), 1);
  assert.equal(latestSnapshot(other), 0);
});

test('candidate-filtered snapshots preserve absolute history positions and every reviewed alias', () => {
  const current = 'Which chess piece slides diagonally and can never move along a rank or file?';
  const retired = 'In chess, which piece can move diagonally any number of unobstructed squares?';
  const ordinary = 'An unrelated eligible question';
  const excluded = 'A question from another pool';
  const history = ['unknown-game-id', questionHistoryId(current), questionHistoryId(excluded),
    'q1-00000000', ordinary, 'q1-00000001', questionHistoryId(retired), 'q1-00000002'];
  for (const seen of [history, new Set(history)]) {
    const before = [...seen];
    const rank = triviaHistoryRank(seen, [current, ordinary]);
    assert.equal(rank(current), 6, 'ignored keys do not compress the original positions');
    assert.equal(rank(retired), 6, 'candidate families include retired aliases and their hashes');
    assert.equal(rank(ordinary), 4, 'raw room prompts retain their original age');
    assert.equal(rank(excluded), -1, 'unrelated prompts are not retained in this candidate index');
    assert.equal(rank('A completely new question'), -1);
    assert.deepEqual([...seen], before, 'filtering the index never truncates saved history');
    assert.equal(triviaHistoryRank(seen)(excluded), 2, 'the default snapshot still covers every key');
    assert.equal(triviaHistoryRank(seen, [])(current), -1);
  }
  const duplicateHistory = [...history, questionHistoryId(ordinary)];
  assert.equal(triviaHistoryRank(duplicateHistory, [ordinary])(ordinary), 8, 'the newest alias still wins');
});

test('combined-format and So Close draws share one scan of a room history', t => {
  t.mock.method(Math, 'random', () => 0);
  for (const draw of [
    (count, seen) => makeQuestions('animals', count, seen, 'mixed'),
    (count, seen) => makeQuestions('animals', count, seen, 'choice+boolean'),
    (count, seen) => makeSoCloseQuestions('animals', count, seen),
  ]) {
    const all = draw(10_000, new Set());
    let scans = 0;
    class CountedHistory extends Set {
      *[Symbol.iterator]() { scans++; yield* super[Symbol.iterator](); }
    }
    const seen = new CountedHistory(all.map(question => questionHistoryId(question.prompt)));
    const chosen = draw(12, seen);
    assert.deepEqual(ids(chosen), ids(all.slice(0, 12)));
    assert.equal(scans, 1, 'eligible source pools reuse one history snapshot');
  }
});

test('a recently replayed family waits behind every older fact across formats', t => {
  t.mock.method(Math, 'random', () => 0);
  const all = makeQuestions('games', 10_000, new Set(), 'choice+boolean');
  const family = 'Which chess piece moves in an L shape?';
  const id = triviaFactId(family);
  assert.ok(ids(all).includes(id));
  const rest = all.filter(q => triviaFactId(q.prompt) !== id);
  const seen = new Set([id, ...rest.map(q => questionHistoryId(q.prompt)), 'A knight in chess moves in an L shape.']);
  const next = makeQuestions('games', all.length, seen, 'choice+boolean');
  assert.deepEqual(ids(next), [...ids(rest), id]);
  assert.equal(new Set(ids(next)).size, next.length);
});

test('unseen questions outside the chosen tier never displace eligible replays', t => {
  t.mock.method(Math, 'random', () => 0);
  for (const [band, minimum, maximum] of [['easy', 1, 2], ['medium', 3, 4], ['hard', 5, 6]]) {
    const all = makeQuestions('animals', 10_000, new Set(), 'mixed', false, 'standard', band);
    const seen = historyFor([...all].reverse());
    const next = makeQuestions('animals', 8, seen, 'mixed', false, 'standard', band);
    assert.deepEqual(ids(next), ids([...all].reverse().slice(0, 8)));
    assert.ok(next.every(q => q.difficulty >= minimum && q.difficulty <= maximum));
  }
});

test('selection and ordering do not mutate authored source rows or imported history', t => {
  t.mock.method(Math, 'random', () => 0);
  const source = formatRowsForAudit();
  const history = makeQuestions('music', 10_000, new Set(), 'mixed').map(q => questionHistoryId(q.prompt));
  const before = [...history];
  makeQuestions('music', 30, history, 'mixed');
  makeRaceQuestions('music', 'easy', true, history);
  makeSoCloseQuestions('music', 10, history);
  assert.deepEqual(history, before);
  assert.deepEqual(formatRowsForAudit(), source);
});
