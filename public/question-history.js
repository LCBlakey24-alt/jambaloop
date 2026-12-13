// Shared, stable, non-secret question identifier for replay avoidance.
// IDs are not authentication tokens and are not used to reveal answers.
// Two source-review wording corrections (1 December 2026) retain the IDs
// already stored on players' phones. No answer or private room data is here.
const correctedHistoryIds = Object.freeze({
  'q1-9cb81967': 'q1-23d137cb', // Internet-service operation, not public registration.
  'q1-e49cdcc0': 'q1-b80d90e0', // Main election dates, not early/postal voting.
});
export function questionHistoryId(prompt) {
  const normalized = String(prompt ?? '').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
  let hash = 2166136261;
  for (const character of normalized) {
    hash ^= character.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  const id = 'q1-' + (hash >>> 0).toString(16).padStart(8,'0');
  return correctedHistoryIds[id] ?? id;
}

export const questionHistoryLimit = 2000;
export const validQuestionHistoryId = id => typeof id === 'string' && /^q1-[0-9a-f]{8}$/.test(id);

const storageKey = 'jambaloop-question-history-v1';
export function readQuestionHistory() {
  try {
    const history = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(history) ? history.filter(validQuestionHistoryId).slice(-questionHistoryLimit) : [];
  } catch { return []; }
}
export function rememberQuestion(id) {
  if (!validQuestionHistoryId(id)) return;
  try {
    const history = readQuestionHistory();
    if (history.at(-1) === id) return;
    const old = history.filter(entry => entry !== id);
    old.push(id);
    localStorage.setItem(storageKey, JSON.stringify(old.slice(-questionHistoryLimit)));
  } catch { /* Privacy modes can disable local storage; the live game still works. */ }
}

/** Clear this browser's replay history without affecting other devices or rooms. */
export function clearQuestionHistory() {
  try {
    localStorage.removeItem(storageKey);
    return true;
  } catch {
    return false;
  }
}
