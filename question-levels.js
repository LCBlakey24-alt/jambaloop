// One difficulty scale for the whole trivia bank (23 December 2026).
//
// Levels used to be set pack by pack, so the same number meant different things in
// different topics. Every row has now been read against one guide,
// docs/QUESTION_LEVEL_GUIDE_2026-12-23.md. The packs keep their original grades;
// the new level, or the reason a row left the draw, is applied here when the bank
// is built. Server only: these files name prompts, never answers.
import { graded } from './question-grade.js';
import { levelMovesEveryday1 } from './question-levels-everyday-1-2026-12-23.js';
import { levelMovesEveryday2 } from './question-levels-everyday-2-2026-12-23.js';
import { levelMovesSpecialist } from './question-levels-specialist-2026-12-23.js';
import { levelMovesEditions } from './question-levels-editions-2026-12-23.js';
import { retiredQuestions, retiredEditionQuestions } from './retired-questions-2026-12-23.js';
import { questionCorrections } from './question-corrections-2026-12-23.js';

const keyOf = (scope, topic, format, prompt) => [scope, topic, format, prompt].join('|');
const moved = new Map();
const retired = new Map();
const corrected = new Map();
const reworded = new Map();

function readMoves(scope, topic, format, moves) {
  for (const [move, prompts] of Object.entries(moves)) {
    const level = Number(move.at(-1));
    for (const prompt of prompts) moved.set(keyOf(scope, topic, format, prompt), level);
  }
}
function readRetired(scope, topic, format, reasons) {
  for (const [reason, prompts] of Object.entries(reasons)) {
    for (const prompt of prompts) retired.set(keyOf(scope, topic, format, prompt), reason);
  }
}
for (const topics of [levelMovesEveryday1, levelMovesEveryday2, levelMovesSpecialist]) {
  for (const [topic, formats] of Object.entries(topics)) {
    for (const [format, moves] of Object.entries(formats)) readMoves('bank', topic, format, moves);
  }
}
for (const [topic, formats] of Object.entries(retiredQuestions)) {
  for (const [format, reasons] of Object.entries(formats)) readRetired('bank', topic, format, reasons);
}
for (const [edition, topics] of Object.entries(levelMovesEditions)) {
  for (const [topic, moves] of Object.entries(topics)) readMoves(edition, topic, 'choice', moves);
}
for (const [edition, topics] of Object.entries(retiredEditionQuestions)) {
  for (const [topic, reasons] of Object.entries(topics)) readRetired(edition, topic, 'choice', reasons);
}

// A correction follows the question wherever it is asked, so it is not tied to one bank.
for (const [topic, formats] of Object.entries(questionCorrections)) {
  for (const [format, fixes] of Object.entries(formats)) {
    for (const { was, now } of fixes) {
      corrected.set([topic, format, was].join('|'), now);
      reworded.set(now[0], was);
    }
  }
}

export const currentLevel = (topic, format, prompt, authored, scope = 'bank') =>
  moved.get(keyOf(scope, topic, format, prompt)) ?? authored;
export const retiredReason = (topic, format, prompt, scope = 'bank') =>
  retired.get(keyOf(scope, topic, format, prompt));

// The row to ask instead of one found wrong or unclear, or undefined.
export const correctedRow = (topic, format, prompt) => corrected.get([topic, format, prompt].join('|'));
// How a question was first written, before any correction.
export const firstWording = prompt => reworded.get(prompt) ?? prompt;

// Packs share row objects and a row's grade is fixed once set, so a moved or
// corrected row is served as a graded copy.
export function currentRows(topic, format, rows, scope = 'bank') {
  return rows.filter(row => !retiredReason(topic, format, row[0], scope)).map(row => {
    const level = currentLevel(topic, format, row[0], row.difficulty, scope);
    const now = correctedRow(topic, format, row[0]);
    return now || level !== row.difficulty ? graded(level, [...(now ?? row)]) : row;
  });
}
