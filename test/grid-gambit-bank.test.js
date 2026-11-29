import assert from 'node:assert/strict';
import test from 'node:test';
import {gridQuestionCatalogue, makeGridBoard} from '../grid-gambit-bank.js';
import {levelled} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';
import {triviaFactId} from '../related-trivia-facts.js';

const categories = [...new Set(gridQuestionCatalogue.map(q => q.category))];
const bank = new Map(gridQuestionCatalogue.map(q => [q.category + ':' + q.prompt, q]));
const levels = [1, 2, 3, 4, 5, 6];
const sports = ['sports','football','nba','nfl','nhl','f1','olympics'];
const screen = ['entertainment','disney','superheroes'];
const othersSeen = (wanted, useRaw = false) => new Set(gridQuestionCatalogue
  .filter(q => !wanted.includes(q.category)).map(q => useRaw ? q.prompt : q.historyId));

function checkBoard(board) {
  assert.equal(board.length, 6);
  assert.equal(new Set(board.map(c => c.category)).size, 6);
  assert.ok(board.filter(c => sports.includes(c.category)).length <= 1);
  assert.ok(board.filter(c => screen.includes(c.category)).length <= 1);
  const issued = new Set();
  const answers = new Set();
  for (const col of board) {
    assert.ok(col.name && categories.includes(col.category));
    assert.deepEqual(col.questions.map(q => q.difficulty), levels);
    for (const q of col.questions) {
      assert.equal(q.type, 'choice');
      const row = bank.get(col.category + ':' + q.prompt);
      assert.equal(q.category, col.category);
      assert.equal(q.difficulty, row.difficulty);
      assert.equal(q.source, row.source);
      assert.equal(q.options[q.correct], row.answer);
      assert.deepEqual(new Set(q.options), new Set([row.answer, ...row.distractors]));
      assert.equal(q.historyId, row.historyId);
      assert.ok(!issued.has(q.historyId));
      issued.add(q.historyId);
      const answer = row.answer.toLowerCase().trim();
      assert.ok(!answers.has(answer));
      answers.add(answer);
    }
  }
}

test('every eligible genre has four-option reviewed questions at all six actual authored levels', () => {
  assert.equal(categories.length, 26);
  for (const category of categories) {
    const topic = gridQuestionCatalogue.filter(q => q.category === category);
    assert.deepEqual([...new Set(topic.map(q => q.difficulty))].sort(), levels);
    for (const row of topic) {
      assert.equal(new Set([row.answer, ...row.distractors]).size, 4);
      if (row.reviewStatus === 'source-reviewed') {
        assert.ok(row.evidence.trim() && row.source.startsWith('https://') && row.verifiedOn);
      } else {
        assert.equal(row.reviewStatus, 'editorial');
        assert.equal(row.source, undefined);
        assert.ok(levelled[category].choice[row.difficulty].some(([prompt, correct]) => prompt === row.prompt && correct === row.answer));
      }
    }
  }
});

test('each of the 26 topics can occupy a correct, distinct column when it has unseen questions', () => {
  for (const category of categories) {
    const wanted = [...new Set([category, 'art', 'space', 'geography', 'books', 'language', 'maths'])].slice(0, 6);
    const board = makeGridBoard(othersSeen(wanted), {includeChristmas:true});
    assert.deepEqual(new Set(board.map(c => c.category)), new Set(wanted));
    checkBoard(board);
  }
  assert.ok(!makeGridBoard(othersSeen(['christmas'])).some(c => c.category === 'christmas'));
});

test('rematches avoid previous raw and opaque prompts in every tier, even when replaying the same six genres', () => {
  const wanted = ['news', 'books', 'art', 'games', 'maths', 'language'];
  const seen = othersSeen(wanted, true);
  const first = makeGridBoard(seen);
  assert.deepEqual(new Set(first.map(c => c.category)), new Set(wanted));
  checkBoard(first);
  const previous = new Set();
  for (const [index, q] of first.flatMap(c => c.questions).entries()) {
    seen.add(index % 2 ? q.prompt : q.historyId);
    previous.add(q.historyId);
  }
  const rematch = makeGridBoard(seen);
  checkBoard(rematch);
  assert.deepEqual(new Set(rematch.map(c => c.category)), new Set(wanted));
  for (const q of rematch.flatMap(c => c.questions)) assert.ok(!previous.has(q.historyId));
  const exhausted = new Set(gridQuestionCatalogue.map(q => q.historyId));
  checkBoard(makeGridBoard(exhausted));
});

test('sourced top-ups record exact evidence and the corrected football rule keeps the older history', () => {
  const byId = new Map(gridQuestionCatalogue.map(row => [row.id, row]));
  assert.equal(byId.get('grid-met-william-animal').answer, 'A hippopotamus');
  assert.equal(byId.get('grid-eu-2024-elected-house').answer, 'Parliament');
  assert.equal(byId.get('grid-wca-2026-fewest-moves-maximum').answer, '80 moves');
  assert.match(byId.get('grid-wca-2026-fewest-moves-maximum').source, /#L778$/);
  const football = byId.get('grid-ifab-maximum-side');
  assert.equal(football.answer, 'Eleven');
  assert.equal(football.difficulty, 1);
  assert.equal(football.historyId, questionHistoryId(football.replaces));
  assert.ok(!gridQuestionCatalogue.some(q => q.prompt === football.replaces));
  assert.match(football.source, /theifab\.com/);
});

test('when a documented question is fresh it leads its tier ahead of a fresh editorial alternative', () => {
  const wanted = ['news','geography','maths','language','animals','books'];
  const board = makeGridBoard(othersSeen(wanted));
  const news = board.find(col => col.category === 'news');
  assert.equal(news.questions.length, 6);
  for (const q of news.questions) assert.ok(q.source, q.prompt);
});


test('a differently worded chess clue from a phone or older room is already played on the grid', () => {
  const retired = 'In chess, which piece can move diagonally any number of unobstructed squares?';
  const bishop = gridQuestionCatalogue.find(row => row.prompt === 'Which chess piece can only ever move diagonally?');
  const castle = gridQuestionCatalogue.find(row => row.prompt === 'What is the chess move called in which the king and a rook move in the same turn?');
  assert.equal(bishop.historyId, triviaFactId(retired));
  assert.equal(castle.historyId, triviaFactId('In chess, what is the special move involving the king and a rook called?'));
  const other = gridQuestionCatalogue.find(row => row.category === 'games' && row.difficulty === bishop.difficulty && row.historyId !== bishop.historyId);
  assert.ok(other);
  for (const prior of [retired, questionHistoryId(retired), bishop.historyId]) {
    const seen = othersSeen(['games', 'art', 'books', 'maths', 'language', 'animals']);
    seen.add(prior);
    for (const row of gridQuestionCatalogue) {
      if (row.category === 'games' && row.difficulty === bishop.difficulty &&
          row.historyId !== bishop.historyId && row.historyId !== other.historyId) seen.add(row.historyId);
    }
    const games = makeGridBoard(seen).find(col => col.category === 'games');
    assert.equal(games.questions[bishop.difficulty - 1].historyId, other.historyId);
  }
});
