import assert from 'node:assert/strict';
import test from 'node:test';
import { reviewedFieldNotes as pack } from '../verified-field-notes-2026-12-20.js';
import { questionAudit, verifiedChoiceQuestions } from '../verified-questions.js';
import { formatRowsForAudit, makeQuestions, makeSoCloseQuestions, verifiedSourceFor } from '../questions.js';
import { triviaFactId } from '../related-trivia-facts.js';
import { questionHistoryId } from '../public/question-history.js';
import { servedRows } from './served-question-helpers.js';

test('field notes add 64 individually cited facts, unique in the live history index', () => {
  assert.deepEqual(questionAudit(verifiedChoiceQuestions), []);
  const occurrences = new Map();
  for (const {row} of formatRowsForAudit()) {
    const key = triviaFactId(row[0]);
    occurrences.set(key, (occurrences.get(key) ?? 0) + 1);
  }
  for (const [topic, count] of Object.entries({science: 40, nfl: 12, f1: 12})) {
    assert.equal(pack[topic].length, count);
    for (const entry of pack[topic]) {
      // A row taken out of the draw on 23 December 2026 is served no more; every other fact is asked once.
      assert.equal(occurrences.get(triviaFactId(entry.prompt)) ?? 0, servedRows(topic, [entry]).length, entry.id);
      assert.equal(verifiedSourceFor(entry.prompt), entry.source, entry.id);
      assert.ok(entry.evidence.length >= 30 && entry.factualScope, entry.id);
      assert.equal(entry.verifiedOn, '2026-12-20');
      if (topic === 'nfl') assert.match(entry.prompt, /2026/);
      if (topic === 'f1') assert.ok(entry.prompt.includes(entry.source.split('/').at(-2)), entry.id);
    }
  }
});

test('field notes retain the checked answers and levels after shuffling, then yield to unseen facts', () => {
  for (const [topic, authored] of Object.entries(pack)) {
    const rows = servedRows(topic, authored);
    assert.ok(rows.length >= authored.length / 2, `${topic}: ${rows.length} of ${authored.length} still drawn`);
    const seen = new Set(rows.map(({prompt}) => questionHistoryId(prompt)));
    const deck = makeQuestions(topic, Infinity, seen, 'choice');
    const replay = deck.slice(-rows.length);
    assert.ok(deck.length > rows.length);
    for (const row of rows) {
      const card = replay.find(item => item.prompt === row.prompt);
      assert.ok(card, row.id);
      assert.equal(card.category, topic);
      assert.equal(card.difficulty, row.difficulty, row.id);
      assert.equal(card.options[card.correct], row.answer, row.id);
      assert.deepEqual(new Set(card.options), new Set([row.answer, ...row.distractors]), row.id);
    }
  }
});

test('old science wordings and their saved IDs defer the whole fact family on the next draw', () => {
  const families = [
    ['choice', 'Which organ pumps blood around the human body?', 'Which organ pumps blood through the human body?',
      'Which organ pumps blood around the body?', 'Which part of your body pumps blood all the way round it?'],
    ['choice', 'What is the most abundant gas in the Earth’s atmosphere?', 'Which gas makes up most of Earth’s atmosphere?',
      'Which gas makes up most of the air around us?'],
    ['estimate', 'How many chambers does a healthy human heart have?', 'How many chambers does a human heart have?'],
  ];
  for (const [type, ...prompts] of families) {
    assert.equal(new Set(prompts.map(triviaFactId)).size, 1);
    // The heart clue left the draw as too easy on 23 December 2026: its saved IDs still work, unserved.
    const live = servedRows('science', prompts.map(prompt => ({prompt, type, difficulty: 1})));
    for (const prompt of prompts) {
      const deck = makeQuestions('science', Infinity, new Set([questionHistoryId(prompt)]), type);
      assert.equal(deck.filter(card => prompts.includes(card.prompt)).length, live.length ? 1 : 0, prompt);
      if (live.length) assert.ok(prompts.includes(deck.at(-1).prompt), prompt);
    }
  }
});

test('shared estimates keep the same slider bounds across So Close rematches', () => {
  const prompt = 'How many chambers does a healthy human heart have?';
  const alias = 'How many chambers does a human heart have?';
  for (const seen of [new Set(), new Set([questionHistoryId(alias)])]) {
    const deck = makeSoCloseQuestions('science', Infinity, seen, false, 'easy');
    const family = deck.filter(card => triviaFactId(card.prompt) === triviaFactId(prompt));
    assert.deepEqual(family.map(card => [card.prompt, card.correct, card.min, card.max]), [[prompt, 4, 0, 10]]);
  }
});
