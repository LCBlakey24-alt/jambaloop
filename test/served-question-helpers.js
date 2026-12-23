// On 23 December 2026 every question was put on one level scale and unfit ones
// were taken out of the draw (question-levels.js). The content packs keep their
// authored grades, so a pack test that follows a row into the real draw asks for
// it at its level on that scale, and skips a row that has been retired.
// test/question-ladder-2026-12-23.test.js proves that retired rows never come out.
import {currentLevel, retiredReason} from '../question-levels.js';

const promptOf = row => Array.isArray(row) ? row[0] : row.prompt;

// Pack records (or authored arrays, with their format named) as the live bank serves them.
export const servedRows = (topic, rows, format, scope = 'bank') => rows
  .filter(row => !retiredReason(topic, format ?? row.type ?? 'choice', promptOf(row), scope))
  .map(row => Array.isArray(row) ? row
    : {...row, difficulty: currentLevel(topic, format ?? row.type ?? 'choice', row.prompt, row.difficulty, scope)});
export const servedPack = pack => Object.fromEntries(Object.entries(pack)
  .map(([topic, rows]) => [topic, servedRows(topic, rows)]));

// The level and retirement lists name prompts from every pack, so checks that a
// pack's wording appears in no other bank file leave them out.
export const isLevelData = file => /^(?:question-levels|retired-questions)/.test(file);
