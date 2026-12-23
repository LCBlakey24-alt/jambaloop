import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewedArtGames } from '../verified-art-games-2026-11-29.js';
import { verifiedChoiceQuestions, questionAudit } from '../verified-questions.js';
import { boardQuestion, makeQuestions, questionCategories, verifiedSourceFor } from '../questions.js';
import { boardExpert } from '../board-questions.js';
import { difficultyQuestions } from '../difficulty-questions.js';
import { questionHistoryId } from '../public/question-history.js';
import {servedRows} from './served-question-helpers.js';

const formats = ['choice', 'boolean', 'estimate', 'order'];
const entries = Object.values(reviewedArtGames).flat();
const live = (topic, type) => makeQuestions(topic, 10000, new Set(), type);
const norm = text => text.toLowerCase().replace(/[’']/g, '').replace(/[-–]/g, ' ');

test('the art and tabletop edition has distinct fact IDs, primary evidence, six levels and all four formats', () => {
  assert.equal(entries.length, 24);
  assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length);
  assert.deepEqual(questionAudit(), []);
  assert.deepEqual(new Set(entries.map(entry => entry.difficulty)), new Set([1, 2, 3, 4, 5, 6]));
  for (const [topic, rows] of Object.entries(reviewedArtGames)) {
    assert.equal(rows.length, 12);
    assert.deepEqual(new Set(rows.map(row => row.type)), new Set(formats));
    for (const row of rows) {
      assert.match(row.id, /^[a-z0-9-]+$/);
      assert.equal(row.verifiedOn, '2026-11-29');
      assert.equal(row.status, 'verified');
      assert.equal(typeof row.mayChange, 'boolean');
      assert.ok(row.evidence.length > 35 && new URL(row.source).protocol === 'https:');
      assert.equal(verifiedSourceFor(row.prompt), row.source);
      if (row.type === 'choice') assert.ok(verifiedChoiceQuestions[topic].includes(row));
    }
  }
});

test('every new fact is selectable as the only unseen quiz or matching board question, with the reviewed answer', () => {
  for (const [topic, rows] of Object.entries(reviewedArtGames)) {
    for (const type of formats) {
      const existing = live(topic, type);
      const boardOnly = [boardExpert[topic][type][0]];
      if (type === 'choice') boardOnly.push(...difficultyQuestions.challenge.filter(([cat]) => cat === topic).map(([, prompt]) => prompt));
      for (const entry of servedRows(topic, rows).filter(row => row.type === type)) {
        const prompts = [...existing.map(q => q.prompt), ...boardOnly].filter(prompt => prompt !== entry.prompt);
        const seen = new Set(prompts.map(questionHistoryId));
        for (const question of [makeQuestions(topic, 1, seen, type)[0], boardQuestion(topic, type, entry.difficulty, seen)]) {
          assert.equal(question.prompt, entry.prompt);
          assert.equal(question.difficulty, entry.difficulty);
          const key = type === 'order' ? question.correct.map(index => question.options[index])
            : type === 'estimate' ? question.correct : type === 'boolean' ? question.correct === 0 : question.options[question.correct];
          assert.deepEqual(key, entry.answer);
          if (type === 'choice') assert.deepEqual(new Set(question.options), new Set([entry.answer, ...entry.distractors]));
          if (type === 'order') assert.equal(new Set(key).size, 4);
          if (type === 'estimate') {
            assert.deepEqual([question.unit, question.min, question.max], [entry.unit, entry.min, entry.max]);
            assert.ok(question.min < key && key < question.max);
          }
        }
        for (const level of [1, 2, 3, 4, 5, 6].filter(level => level !== entry.difficulty)) {
          assert.notEqual(boardQuestion(topic, type, level, seen).prompt, entry.prompt);
        }
      }
    }
  }
});

// Match a subject AND the property being asked about. A second Hokusai or chess
// question on a different property is legitimate, including the old Hokusai nationality fact.
const factSignatures = {
  'met-william-lotus': [/william|egyptian hippo/, /plant|flower|lotus|motif/],
  'hokusai-fuji-title-number': [/great wave|views of mount fuji/, /how many|number|count/],
  'cole-oxbow-self-portrait': [/oxbow/, /figure|portrait|sketch/],
  'dendur-pharaoh-augustus': [/dendur/, /emperor|pharaoh|ruler/],
  'medieval-window-cames-lead': [/stained glass|window cames/, /metal|strips|h shaped/],
  'greek-solid-lost-wax-order': [/lost wax/, /steps|order|sequence/],
  'ukiyoe-block-cherry': [/ukiyo|japanese print/, /which wood|wood type|type of wood/],
  'van-gogh-met-irises-colour': [/van gogh.*irises|irises.*van gogh/, /pigment|colou?r/],
  'vermeer-pitcher-gilt-silver': [/vermeer.*pitcher|pitcher.*vermeer/, /made of|material|metal/],
  'benin-idia-mask-ivory': [/idia/, /ivory|what material/],
  'kimkim-jug-origin': [/udu drum|kimkim/, /container|vessel|jug/],
  'david-death-socrates-cup': [/death of socrates/, /cup|drink|poison/],
  'fide-queenside-castling-symbol': [/chess|fide/, /0 0 0|o o o/],
  'fide-promotion-second-queen': [/chess|pawn/, /second queen|another queen|original queen/],
  'fide-files-white-order': [/chessboard|chess board/, /left to right/],
  'othello-black-opens': [/othello/, /opening move|opens|plays first|moves first/],
  'othello-no-flip-must-pass': [/othello/, /cannot flip|no legal move|cant flip/],
  'backgammon-single-checker-blot': [/backgammon/, /single checker|one checker|lone checker/],
  'catan-base-pasture-wool': [/catan/, /pasture/],
  'catan-base-winning-target': [/catan/, /victory points|points to win/],
  'uno-basic-wild-value': [/uno/, /wild/, /points|worth/],
  'uno-basic-reverse-direction': [/uno/, /direction|clockwise/],
  'ticket-legacy-west-campaign-length': [/legends of the west/, /how many games|campaign length/],
  'wca-2026-fewest-moves-limit': [/fewest moves/, /minutes|time limit/],
};

test('subject-and-property checks detect rewording across the playable trivia banks', () => {
  const matches = (id, prompt) => factSignatures[id].every(expression => expression.test(norm(prompt)));
  assert.ok(matches('hokusai-fuji-title-number', 'What number appears in the title of Hokusai’s Views of Mount Fuji?'));
  assert.ok(matches('othello-no-flip-must-pass', 'In Othello, what if you have no legal move?'));
  assert.ok(!matches('hokusai-fuji-title-number', 'Was the artist who made The Great Wave Chinese?'));
  const allPrompts = new Set(questionCategories.flatMap(topic => formats.flatMap(type => live(topic, type).map(q => q.prompt))));
  assert.equal(Object.keys(factSignatures).length, entries.length);
  // A fact that has left the draw must not come back in other words either.
  for (const [topic, rows] of Object.entries(reviewedArtGames)) for (const row of rows) {
    const { id } = row;
    const live = servedRows(topic, [row]).map(({prompt}) => prompt);
    assert.deepEqual([...allPrompts].filter(other => matches(id, other)), live, id);
  }
});
