// On 23 December 2026 every question was put on one level scale, unfit ones were
// taken out of the draw and unclear ones were reworded (question-levels.js). The
// content packs keep what they first said, so a pack test that follows a row into
// the real draw asks for it as it is asked now, and skips a row that has been retired.
// test/question-ladder-2026-12-23.test.js proves that retired rows never come out;
// test/question-corrections-2026-12-23.test.js proves that the old wordings do not.
import {correctedRow, currentLevel, retiredReason} from '../question-levels.js';

const promptOf = row => Array.isArray(row) ? row[0] : row.prompt;
const answerIn = {
  choice: ([, answer, ...distractors]) => ({answer, distractors}),
  boolean: ([, answer]) => ({answer}),
  estimate: ([, answer, unit, min, max]) => ({answer, unit, min, max}),
  order: ([, ...answer]) => ({answer}),
};

// Pack records (or authored arrays, with their format named) as the live bank serves them.
export const servedRows = (topic, rows, format, scope = 'bank') => rows
  .filter(row => !retiredReason(topic, format ?? row.type ?? 'choice', promptOf(row), scope))
  .map(row => {
    const type = format ?? row.type ?? 'choice';
    const now = correctedRow(topic, type, promptOf(row));
    if (Array.isArray(row)) return now ?? row;
    return {...row, ...(now && {prompt: now[0], ...answerIn[type](now)}),
      difficulty: currentLevel(topic, type, row.prompt, row.difficulty, scope)};
  });
export const servedPack = pack => Object.fromEntries(Object.entries(pack)
  .map(([topic, rows]) => [topic, servedRows(topic, rows)]));

// The level, retirement, correction and same-fact lists name prompts from every pack,
// so checks that a pack's wording appears in no other bank file leave them out.
export const isLevelData = file => /^(?:question-levels|retired-questions|question-corrections|same-fact-prompts|confirmed-sources)/.test(file);
