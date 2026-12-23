// Server-only question bank. Active questions are projected by grid-gambit.js.
import { randomInt } from 'node:crypto';
import { categories } from './public/game-config.js';
import { triviaHistoryRank, triviaFactId } from './related-trivia-facts.js';
import { levelled } from './questions.js';
import { correctedRow, currentLevel, retiredReason } from './question-levels.js';
import { verifiedChoiceQuestions } from './verified-questions.js';
import { reviewedDistractors } from './numeric-distractors-2026-11-30.js';

const levels = [1, 2, 3, 4, 5, 6];
const oldFootballStem = 'How many players does a football team have on the pitch at the start of a match?';
const olderRows = Object.entries(levelled).flatMap(([category, formats]) =>
  Object.entries(formats.choice).flatMap(([level, rows]) =>
    rows.map(([prompt, answer, ...distractors]) => ({
      category, prompt, answer, distractors, difficulty: Number(level), reviewStatus: 'editorial',
    }))));

// The corrected question and answers, where a second read found the first ones wrong or unclear.
const corrected = row => {
  const now = correctedRow(row.category, 'choice', row.prompt);
  return now ? {...row, prompt: now[0], answer: now[1], distractors: now.slice(2)} : row;
};
const sourceRows = Object.entries(verifiedChoiceQuestions).flatMap(([category, rows]) =>
  rows.filter(row => row.status === 'verified' && !retiredReason(category, 'choice', row.prompt)).map(row => corrected({
    ...row, category, difficulty: currentLevel(category, 'choice', row.prompt, row.difficulty), reviewStatus: 'source-reviewed',
  })));

// These belong to Grid Gambit alone, with their own levels and retirements.
export const gridOnlyRows = Object.freeze([{
  id: 'grid-met-william-animal', category: 'art', difficulty: 4, reviewStatus: 'source-reviewed',
  prompt: 'William, the blue ancient Egyptian animal at The Met, is a little sculpture of what?',
  answer: 'A hippopotamus', distractors: ['A crocodile', 'A rhinoceros', 'An elephant'],
  source: 'https://www.metmuseum.org/art/collection/search/544227', verifiedOn: '2026-11-29', mayChange: false,
  evidence: 'The object title and description identify William as a hippopotamus made of faience.',
}, {
  id: 'grid-eu-2024-elected-house', category: 'news', difficulty: 1, reviewStatus: 'source-reviewed',
  prompt: 'In June 2024, EU citizens elected members of the European what?',
  answer: 'Parliament', distractors: ['Commission', 'Court of Justice', 'Central Bank'],
  source: 'https://elections.europa.eu/en/how-elections-work/', verifiedOn: '2026-11-29', mayChange: false,
  evidence: 'The European Parliament’s 6–9 June 2024 election guide identifies the positions being elected as Members of the European Parliament.',
}, {
  id: 'grid-ifab-maximum-side', category: 'sports', difficulty: 1, reviewStatus: 'source-reviewed',
  prompt: 'Under IFAB Law 3, what is the maximum number of players one football team may have on the pitch?',
  answer: 'Eleven', distractors: ['Nine', 'Ten', 'Twelve'], replaces: oldFootballStem,
  source: 'https://www.theifab.com/laws/latest/the-players/', verifiedOn: '2026-11-29', mayChange: true,
  evidence: 'Law 3.1 specifies a maximum of eleven per team. A team can start with fewer, provided it has at least seven.',
}, {
  id: 'grid-wca-2026-fewest-moves-maximum', category: 'games', difficulty: 6, reviewStatus: 'source-reviewed',
  prompt: 'Under the April 2026 WCA rules, what is the maximum written solution length for 3×3×3 Fewest Moves, counting rotations?',
  answer: '80 moves', distractors: ['60 moves', '70 moves', '90 moves'],
  source: 'https://github.com/thewca/wca-regulations/blob/415be0875246ba1c946a4d65eaa595f8d14e1a84/wca-regulations.md#L778',
  verifiedOn: '2026-11-29', mayChange: false,
  evidence: 'The published April 2026 regulation E2d1 sets an 80-move limit including rotations using Execution Turn Metric.',
}]);
sourceRows.push(...gridOnlyRows.filter(row => !retiredReason(row.category, 'choice', row.prompt, 'grid')).map(corrected));

const topicNames = new Map(categories.map(([id, name]) => [id, name]));
const key = text => text.normalize('NFKC').trim().toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ');
const smallNumbers = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
function answerKey(answer) {
  const label = key(answer).replace(/^(?:the|an?) /, '');
  const numeric = smallNumbers.indexOf(label);
  return numeric < 0 ? label : String(numeric);
}

// Source-reviewed records override an identical editorial stem in the same topic.
// Exclude incomplete shapes at ingestion, never substitute a question from another level.
const catalogue = new Map();
for (const authored of [...olderRows, ...sourceRows]) {
  if (authored.prompt === oldFootballStem) continue;
  // Balanced numeric wrong answers, as served by the shared trivia selectors.
  const row = Array.isArray(authored.distractors)
    ? {...authored, distractors: reviewedDistractors(authored.prompt, authored.answer, authored.distractors)} : authored;
  if (!topicNames.has(row.category) || !levels.includes(row.difficulty) || !row.prompt?.trim() ||
      !Array.isArray(row.distractors) || row.distractors.length !== 3) continue;
  const options = [row.answer, ...row.distractors];
  if (options.some(option => typeof option !== 'string' || !option.trim()) ||
      new Set(options.map(key)).size !== 4) continue;
  if (row.reviewStatus === 'source-reviewed' && (!row.source || !row.evidence || !row.verifiedOn)) continue;
  const historyId = triviaFactId(row.replaces ?? row.prompt);
  catalogue.set(row.category + ':' + historyId, Object.freeze({
    ...row, distractors: Object.freeze([...row.distractors]), historyId,
  }));
}

export const gridQuestionCatalogue = Object.freeze([...catalogue.values()]);
const topics = [...topicNames].map(([category, name]) => ({
  category, name,
  tiers: levels.map(level => gridQuestionCatalogue.filter(row => row.category === category && row.difficulty === level)),
})).filter(topic => topic.tiers.every(rows => rows.length));

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Match each tile to its own answer across the whole board. Reassign an earlier
// tile if it is using the only available answer for a later one.
function assign(cells, freshOnly) {
  const owners = new Map();
  const picks = new Map();
  function place(cell, visited) {
    const rows = freshOnly ? cell.fresh : cell.rows;
    for (const row of rows) {
      const answer = answerKey(row.answer);
      if (visited.has(answer) || owners.has(answer)) continue;
      owners.set(answer, cell);
      picks.set(cell, row);
      return true;
    }
    for (const row of rows) {
      const answer = answerKey(row.answer);
      if (visited.has(answer)) continue;
      visited.add(answer);
      if (place(owners.get(answer), visited)) {
        owners.set(answer, cell);
        picks.set(cell, row);
        return true;
      }
    }
    return false;
  }
  for (const cell of cells) if (!place(cell, new Set())) return;
  return picks;
}

export function makeGridBoard(seen = new Set(), {includeChristmas = false} = {}) {
  // Resolve legacy phone hashes and raw room history once per board, before
  // comparing candidates or ranking genres. Corrected stems keep both keys.
  const historyRank = triviaHistoryRank(seen, gridQuestionCatalogue.flatMap(row => row.replaces ? [row.prompt, row.replaces] : [row.prompt]));
  const recency = new Map(gridQuestionCatalogue.map(row => [row,
    Math.max(historyRank(row.prompt), row.replaces ? historyRank(row.replaces) : -1)]));
  const played = new Set(gridQuestionCatalogue.filter(row => recency.get(row) >= 0));
  const usedAnswers = new Set(Array.from(played, row => answerKey(row.answer)));
  const genre = id => ['sports', 'football', 'nba', 'nfl', 'nhl', 'f1', 'olympics'].includes(id) ? 'sports'
    : ['entertainment', 'disney', 'superheroes'].includes(id) ? 'screen' : id;
  const groups = new Map();
  for (const topic of shuffle(topics)) {
    if (!includeChristmas && topic.category === 'christmas') continue;
    const group = genre(topic.category);
    const freshLevels = topic.tiers.filter(rows => rows.some(row => !played.has(row))).length;
    // Within a genre band, shuffle breaks freshness ties between specialist topics.
    if (!groups.has(group) || groups.get(group).freshLevels < freshLevels) groups.set(group, {topic, freshLevels});
  }
  const selected = shuffle([...groups.values()]).sort((a, b) => b.freshLevels - a.freshLevels).slice(0, 6).map(item => item.topic);
  if (selected.length !== 6) throw new Error('Grid Gambit needs six complete topics.');
  const cells = selected.flatMap(topic => topic.tiers.map(tier => {
    // Unseen facts lead; exhausted tiers prefer their oldest eligible fact.
    // Answer reuse and source review remain tie-breakers, while the assignment
    // below still enforces a different answer for every square on the board.
    const rank = row => Number(usedAnswers.has(answerKey(row.answer))) * 2 +
      Number(row.reviewStatus !== 'source-reviewed');
    const rows = shuffle(tier).sort((a, b) => recency.get(a) - recency.get(b) || rank(a) - rank(b));
    return {rows, fresh: rows.filter(row => !played.has(row))};
  }));
  const picks = assign(cells, true) ?? assign(cells, false);
  if (!picks) throw new Error('Grid Gambit could not fill a distinct board.');
  return selected.map(({category, name}, i) => ({
    category, name,
    questions: levels.map((level, j) => {
      const row = picks.get(cells[i * 6 + j]);
      const options = shuffle([row.answer, ...row.distractors]);
      return {category, type: 'choice', prompt: row.prompt, options, correct: options.indexOf(row.answer),
        difficulty: level, historyId: row.historyId, ...(row.source && {source: row.source})};
    }),
  }));
}
