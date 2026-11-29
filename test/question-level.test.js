import assert from 'node:assert/strict';
import test from 'node:test';
import { boardQuestion, levelled, makeQuestions, makeRaceQuestions, makeSoCloseQuestions, questionCategories, questionLevelAudit, specialistLevelQuestion } from '../questions.js';
import { soCloseBank } from '../so-close-bank.js';
import { triviaFactId } from '../related-trivia-facts.js';
import { questionHistoryId } from '../public/question-history.js';
import { comparisons } from '../more-less-bank.js';
import { panelBank, rareFindBank } from '../rare-find-bank.js';

const grades = [1, 2, 3, 4, 5, 6];
const checkLevel = row => assert.ok(grades.includes(row.difficulty), row.prompt);
test('every stock trivia question carries its authored grade and every topic spans all six levels', () => {
  assert.deepEqual(questionLevelAudit(), []);
  for (const topic of questionCategories) {
    const questions = ['choice', 'boolean', 'estimate', 'order'].flatMap(format => makeQuestions(topic, Infinity, new Set(), format));
    questions.forEach(checkLevel);
    assert.deepEqual([...new Set(questions.map(row => row.difficulty))].sort(), grades, topic);
    const byFact = new Map(questions.map(row => [triviaFactId(row.prompt), row.difficulty]));
    for (const byGrade of Object.values(levelled[topic] ?? {})) {
      for (const [grade, rows] of Object.entries(byGrade)) {
        for (const [prompt] of rows) assert.equal(byFact.get(triviaFactId(prompt)), Number(grade), prompt);
      }
    }
  }
  for (const bank of [soCloseBank, comparisons, rareFindBank, panelBank]) bank.forEach(checkLevel);
  for (const [pack, min, max] of [['family', 1, 3], ['challenge', 4, 6]]) {
    for (const question of makeQuestions('mixed', Infinity, new Set(), 'choice', true, pack))
      assert.ok(question.difficulty >= min && question.difficulty <= max, question.prompt);
  }
});

test('Board Race respects die tiers and specialist Knockout draws unused questions from the exact tier', () => {
  for (const grade of grades) {
    for (const format of ['choice', 'boolean', 'estimate', 'order'])
      assert.equal(boardQuestion('general', format, grade, new Set()).difficulty, grade);
    const rows = makeQuestions('football', Infinity, new Set(), 'choice').filter(q => q.difficulty === grade);
    const known = new Set(rows.map(q => questionHistoryId(q.prompt)));
    const recent = new Set(rows.slice(1).map(q => q.prompt));
    assert.equal(specialistLevelQuestion('football', 'choice', grade, known, recent).prompt, rows[0].prompt);
  }
});

test('a specialist tier exhausted during a ten-question Knockout rung recycles the least recent prompt', () => {
  const tier = makeQuestions('football', Infinity, new Set(), 'boolean').filter(q => q.difficulty === 6);
  assert.ok(tier.length > 1 && tier.length < 10);
  const prompts = tier.map(row => row.prompt);
  const previous = [...prompts, prompts[0]];
  assert.equal(specialistLevelQuestion('football', 'boolean', 6, new Set(prompts), previous).prompt, prompts[1]);
});

test('Quiz Race difficulty selects within both the chosen topic and skill band, prioritising unseen questions', () => {
  for (const category of questionCategories) {
    for (const [tier, min, max] of [['easy', 1, 2], ['medium', 3, 4], ['hard', 5, 6]]) {
      const pool = makeRaceQuestions(category, tier, true);
      assert.ok(pool.length > 0 && pool.length <= 160, category);
      assert.ok(pool.every(q => q.category === category && q.difficulty >= min && q.difficulty <= max));
      const seen = new Set(pool.slice(1).map(q => questionHistoryId(q.prompt)));
      const next = makeRaceQuestions(category, tier, true, seen)[0];
      assert.equal(triviaFactId(next.prompt), triviaFactId(pool[0].prompt));
      assert.ok(next.category === category && next.difficulty >= min && next.difficulty <= max);
    }
  }
  const mixed = makeRaceQuestions('mixed', 'mixed', false);
  assert.equal(mixed.length, 160);
  assert.ok(mixed.every(q => q.category !== 'christmas'));
});

test('So Close uses every unseen measurement before recycling a familiar topic or a fallback', () => {
  const fresh = soCloseBank.filter(row => row.category === 'space').slice(0, 5).map(row => row.prompt);
  const seen = new Set(soCloseBank.filter(row => !fresh.includes(row.prompt)).map(row => questionHistoryId(row.prompt)));
  const draws = makeSoCloseQuestions('mixed', 5, seen);
  assert.deepEqual(new Set(draws.map(q => q.prompt)), new Set(fresh));
  for (const row of soCloseBank) seen.add(questionHistoryId(row.prompt));
  const topUp = makeSoCloseQuestions('space', 1, seen);
  assert.equal(topUp.length, 1);
  assert.ok(!seen.has(questionHistoryId(topUp[0].prompt)));
  checkLevel(topUp[0]);
});
