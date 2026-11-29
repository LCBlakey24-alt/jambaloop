import { questionHistoryId } from './public/question-history.js';

// Reviewed against FIDE Laws of Chess, articles 3.2, 3.6 and 3.8.2.
// Keep exact variants server-side. Each family designates an existing opaque
// ID so older phones, live rooms and restored sessions need no migration.
const families = [
  [
    'Which chess piece moves in an L shape?',
    'Which chess piece moves in an L-shape?',
    'In chess, which piece moves in an L shape?',
    'A knight in chess moves in an L shape.',
  ],
  [
    'In chess, which piece moves only diagonally?',
    'Which chess piece can only ever move diagonally?',
    'Which chess piece slides diagonally and can never move along a rank or file?',
    // Retired wording also described the queen. Accept its previously issued hash.
    'In chess, which piece can move diagonally any number of unobstructed squares?',
  ],
  [
    'In chess, what is the special move involving the king and a rook called?',
    'What is the chess move called in which the king and a rook move in the same turn?',
  ],
];

const byPrompt = new Map();
for (const prompts of families) {
  const ids = prompts.map(questionHistoryId);
  const family = { id: ids[0], keys: [...prompts, ...ids] };
  for (const prompt of prompts) byPrompt.set(prompt, family);
}

export function triviaFactId(prompt) {
  return byPrompt.get(prompt)?.id ?? questionHistoryId(prompt);
}

export function hasSeenTriviaFact(seen, prompt) {
  const family = byPrompt.get(prompt);
  return family ? family.keys.some(key => seen.has(key)) : seen.has(prompt) || seen.has(questionHistoryId(prompt));
}

export function reviewedChessSourceFor(prompt) {
  return byPrompt.has(prompt) ? 'https://handbook.fide.com/chapter/E012023' : undefined;
}
