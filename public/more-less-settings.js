// More or Less has its own numbered comparison bank. These tiers do not change
// the Standard / Family / Challenge packs used by other quiz modes.
export const defaultMoreLessDifficulty = 'regular';
export const moreLessDifficulties = [
  ['regular', 'Regular · close calls 3–4'],
  ['easy', 'Easy · levels 1–2'],
  ['medium', 'Medium · mixed 3–4'],
  ['hard', 'Hard · levels 5–6'],
];

export function moreLessLevels(difficulty = defaultMoreLessDifficulty) {
  return difficulty === 'hard' ? [5,6] : difficulty === 'easy' ? [1,2] : [3,4];
}

export function moreLessDifficultyLabel(difficulty = defaultMoreLessDifficulty) {
  return (moreLessDifficulties.find(([id]) => id === difficulty) ?? moreLessDifficulties[0])[1];
}
