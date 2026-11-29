// Store editorial difficulty on a row without adding a fifth answer or an
// extra position in an ordering question. Existing pack consumers can keep
// destructuring numeric array entries exactly as before.
export function graded(difficulty, row) {
  Object.defineProperty(row, 'difficulty', { value: difficulty });
  return row;
}
