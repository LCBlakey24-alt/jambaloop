// More or Less has its own numbered comparison bank. These tiers do not change
// the Standard / Family / Challenge packs used by other quiz modes.
export const moreLessDifficulties = [
  ['easy', 'Easy · levels 1–2'],
  ['medium', 'Medium · levels 3–4'],
  ['hard', 'Hard · levels 5–6'],
];

export function moreLessLevels(difficulty = 'easy') {
  return difficulty === 'hard' ? [5,6] : difficulty === 'medium' ? [3,4] : [1,2];
}

export function moreLessDifficultyLabel(difficulty = 'easy') {
  return (moreLessDifficulties.find(([id]) => id === difficulty) ?? moreLessDifficulties[0])[1];
}
