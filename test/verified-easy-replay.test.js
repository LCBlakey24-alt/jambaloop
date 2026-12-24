import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewedEasyReplay } from '../verified-easy-replay-2026-11-29.js';
import { boardExpert } from '../board-questions.js';
import { boardQuestion, makeQuestions, makeSoCloseQuestions, questionCategories, packSourceFor } from '../questions.js';
import { questionHistoryId } from '../public/question-history.js';
import { triviaFactId } from '../related-trivia-facts.js';
import { inQuestionBand } from '../public/play-controls.js';
import { servedRows } from './served-question-helpers.js';

const entries = Object.values(reviewedEasyReplay).flat();
const newPrompts = new Set(entries.map(row => row.prompt));
const live = (topic, type, seen = new Set(), count = 10000, band = 'easy') =>
  makeQuestions(topic, count, seen, type, false, 'standard', band);
const selectedPools = [
  ['general', 'estimate'], ['animals', 'estimate'], ['space', 'estimate'], ['music', 'estimate'], ['games', 'estimate'],
  ['general', 'order'], ['food', 'order'], ['science', 'order'], ['sports', 'order'], ['games', 'order'],
];
// Rows still in the draw, at their level on the scale of 23 December 2026. Some
// moved up to Medium or Hard and the most childish left the draw.
const servedReplay = Object.entries(reviewedEasyReplay).flatMap(([topic, rows]) => servedRows(topic, rows).map(row => ({topic, row})));
const bandOf = level => ['easy', 'medium', 'hard'].find(band => inQuestionBand(level, band));
const answerOf = q => q.type === 'order' ? q.correct.map(index => q.options[index]) : q.correct;

test('Easy replay edition has 80 distinct reviewed rows with short copy, bounded estimates and unambiguous four-card keys', () => {
  assert.equal(entries.length, 80);
  assert.equal(entries.filter(row => row.type === 'estimate').length, 37);
  assert.equal(entries.filter(row => row.type === 'order').length, 43);
  assert.equal(new Set(entries.map(row => row.id)).size, 80);
  assert.equal(newPrompts.size, 80);
  assert.equal(new Set(entries.map(row => triviaFactId(row.prompt))).size, 80);
  for (const row of entries) {
    assert.match(row.id, /^[a-z0-9-]+$/);
    assert.ok([1, 2].includes(row.difficulty), row.id);
    assert.equal(row.status, 'verified');
    assert.equal(row.verifiedOn, '2026-11-29');
    assert.equal(typeof row.mayChange, 'boolean');
    assert.equal(new URL(row.source).protocol, 'https:');
    assert.ok(row.evidence.length >= 35, row.id);
    assert.ok(row.prompt.length <= 140, row.id);
    assert.equal(packSourceFor(row.prompt), row.source);
    if (row.type === 'estimate') {
      assert.ok([row.answer, row.min, row.max].every(Number.isSafeInteger), row.id);
      assert.ok(row.min >= 0 && row.min < row.answer && row.answer < row.max, row.id);
      assert.ok(row.unit.length > 0 && row.unit.length <= 25, row.id);
    } else {
      assert.equal(row.type, 'order');
      assert.equal(row.answer.length, 4, row.id);
      assert.equal(new Set(row.answer).size, 4, row.id);
      assert.ok(row.answer.every(label => label.length > 0 && label.length <= 40), row.id);
    }
  }
});

test('every selected Easy topic and format now supports two fresh five-question games without difficulty escalation', () => {
  assert.ok(servedReplay.length >= 60, `${servedReplay.length} of 80 still drawn`);
  for (const [topic, type] of selectedPools) {
    const pool = live(topic, type);
    assert.ok(pool.length >= 10, topic + '/' + type);
    for (const historyKey of [prompt => prompt, questionHistoryId]) {
      const first = live(topic, type, new Set(), 5);
      const seen = new Set(first.map(q => historyKey(q.prompt)));
      const second = live(topic, type, seen, 5);
      assert.equal(second.length, 5);
      assert.equal(new Set([...first, ...second].map(q => triviaFactId(q.prompt))).size, 10);
      assert.ok([...first, ...second].every(q => q.difficulty <= 2));
      const exhausted = new Set(pool.map(q => historyKey(q.prompt)));
      const replay = live(topic, type, exhausted, pool.length + 5);
      assert.equal(replay.length, pool.length, 'exhaustion must not add harder questions');
      assert.ok(replay.every(q => q.difficulty <= 2 && pool.some(item => item.prompt === q.prompt)));
    }
  }
});

test('each row still drawn can be the sole unseen quiz and exact-grade Board Race fact, preserving the source key', () => {
  for (const { topic, row } of servedReplay) {
    const band = bandOf(row.difficulty);
    const seen = new Set([...live(topic, row.type, new Set(), 10000, 'mixed').map(q => q.prompt), boardExpert[topic][row.type][0]]
      .filter(prompt => prompt !== row.prompt).map(questionHistoryId));
    for (const q of [live(topic, row.type, seen, 1, band)[0], boardQuestion(topic, row.type, row.difficulty, seen)]) {
      assert.equal(q.prompt, row.prompt, row.id);
      assert.equal(q.difficulty, row.difficulty);
      assert.deepEqual(answerOf(q), row.answer);
      if (row.type === 'estimate') assert.deepEqual([q.min, q.max, q.unit], [row.min, row.max, row.unit]);
    }
    for (const other of ['easy', 'medium', 'hard'].filter(name => name !== band)) {
      assert.ok(!live(topic, row.type, new Set(), 10000, other).some(q => q.prompt === row.prompt), row.id);
    }
  }
});

test('So Close carries every estimate still drawn in its own band and prioritises each unseen one before any repeat', () => {
  const estimates = servedReplay.filter(({ row }) => row.type === 'estimate');
  assert.ok(estimates.length >= 30, `${estimates.length} of 37 estimates still drawn`);
  assert.ok(makeSoCloseQuestions('mixed', 10000, new Set(), false, 'easy').length >= 180, 'Easy keeps a deep pool');
  for (const band of ['easy', 'medium', 'hard']) {
    const pool = makeSoCloseQuestions('mixed', 10000, new Set(), false, band);
    for (const { row } of estimates.filter(item => bandOf(item.row.difficulty) === band)) {
      for (const historyKey of [prompt => prompt, questionHistoryId]) {
        const seen = new Set(pool.filter(q => q.prompt !== row.prompt).map(q => historyKey(q.prompt)));
        const [q] = makeSoCloseQuestions('mixed', 1, seen, false, band);
        assert.equal(q.prompt, row.prompt, row.id);
        assert.equal(q.correct, row.answer);
        assert.equal(q.difficulty, row.difficulty);
      }
    }
    const seen = new Set(pool.map(q => questionHistoryId(q.prompt)));
    const replay = makeSoCloseQuestions('mixed', 10000, seen, false, band);
    assert.equal(replay.length, pool.length);
    // Two wordings of one fact are dealt as one question, whichever comes first.
    assert.deepEqual(new Set(replay.map(q => triviaFactId(q.prompt))), new Set(pool.map(q => triviaFactId(q.prompt))));
    assert.ok(replay.every(q => inQuestionBand(q.difficulty, band)));
  }
});

// Subject AND property: sharing an instrument or game is legitimate; asking the
// same underlying count/sequence a second way would inflate the playable pool.
const signatures = {
  'union-flag-combined-crosses': [/union (flag|jack)/, /cross/],
  'uk-fifty-pence-sides': [/50p|fifty.pence/, /side/],
  'london-eye-original-pods': [/london eye/, /pod|capsule/],
  'elizabeth-tower-clock-dials': [/elizabeth tower|big ben/, /clock face|dial/],
  'statue-liberty-crown-rays': [/statue of liberty/, /crown/],
  'adult-dragonfly-wings': [/dragonfly|dragonflies/, /wing/],
  'garden-snail-tentacles': [/snail/, /tentacle/],
  'ostrich-toes-one-foot': [/ostrich/, /toe/],
  'cow-stomach-compartments': [/cow/, /stomach/],
  'emperor-penguin-single-egg': [/emperor penguin/, /egg/],
  'african-elephant-trunk-tips': [/african elephant/, /trunk/],
  'common-starfish-normal-arms': [/common starfish/, /arm/],
  'spider-main-body-sections': [/spider/, /body/, /section|part/],
  'solar-system-star-count': [/solar system/, /how many stars|number of stars/],
  'moon-main-phases-count': [/moon/, /how many.*phases|number of.*phases/],
  'apollo-11-launch-crew-count': [/apollo 11/, /how many astronauts|number of astronauts/, /launch|crew/],
  'perseverance-rover-wheels': [/perseverance/, /wheel/],
  'orion-belt-visible-points': [/orion/, /belt/, /many|number/],
  'big-dipper-main-pattern-count': [/big dipper|plough/, /star|bright/],
  'voyager-1977-probe-count': [/voyager/, /how many|number/],
  'apollo-lunar-module-landing-crew': [/apollo/, /lunar module/, /how many/],
  'standard-trumpet-valves': [/trumpet/, /valve/],
  'modern-grand-piano-pedals': [/piano/, /pedal/],
  'recorder-finger-thumb-hole-positions': [/recorder/, /hole/],
  'standard-diatonic-harmonica-holes': [/harmonica/, /hole/],
  'standard-soprano-ukulele-strings': [/ukulele/, /string/],
  'traditional-bongo-drum-count': [/bongo/, /drum/],
  'english-musical-note-letters-count': [/musical notes|note names/, /how many|number/, /letter/],
  'musical-trio-performer-count': [/musical trio/, /how many|number/],
  'classic-jenga-block-count': [/jenga/, /how many.*blocks|number of.*blocks/],
  'classic-connect-four-grid-spaces': [/connect 4|connect four/, /how many.*spaces|number of.*spaces/],
  'english-draughts-starting-men-per-player': [/draughts|checkers/, /pieces/, /start/],
  'othello-initial-board-disc-count': [/othello/, /how many.*discs|number of.*discs/, /start/],
  'scrabble-seven-tile-bonus': [/scrabble/, /bonus/],
  'classic-monopoly-ordinary-dice-count': [/monopoly/, /how many dice|number of dice/],
  'basic-uno-opening-hand-size': [/uno/, /how many.*cards|number of.*cards/, /start|dealt/],
  'classic-risk-continent-count': [/risk/, /continent/],
};

test('new numeric facts are not rewordings of another selectable trivia count', () => {
  const prompts = new Set(questionCategories.flatMap(topic => ['choice', 'boolean', 'estimate', 'order']
    .flatMap(type => live(topic, type, new Set(), 10000, 'mixed').map(q => q.prompt))));
  for (const q of makeSoCloseQuestions('mixed', 10000, new Set(), true, 'mixed')) prompts.add(q.prompt);
  assert.equal(Object.keys(signatures).length, 37);
  const normalise = prompt => prompt.toLowerCase().replace(/[’']/g, '').replace(/[–-]/g, ' ');
  for (const row of entries.filter(row => row.type === 'estimate')) {
    const matches = [...prompts].filter(prompt => signatures[row.id].every(pattern => pattern.test(normalise(prompt))));
    // A fact that has left the draw must not come back in other words either.
    assert.deepEqual(matches, servedReplay.some(item => item.row.id === row.id) ? [row.prompt] : [], row.id);
  }
});
