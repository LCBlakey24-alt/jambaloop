// Custom quizzes and non-trivia rounds can have no authored difficulty.
export function questionLevelBadge(level) {
  if (!Number.isInteger(level) || level < 1 || level > 6) return '';
  return `<span class="question-difficulty" aria-label="Difficulty level ${level} of 6">Level ${level}</span>`;
}
