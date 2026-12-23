// Typing while others reply (owner, 5 December 2026). In Spot the Bluff, Punchline Party, Same Page and Rare Find a
// phone with a text box must not be redrawn because somebody else has replied: rebuilding the box mid-word breaks
// predictive and swipe keyboards (the word being composed is lost or doubled). So while answers are open, the
// counts that move as others reply are left out of the phone's "has anything changed?" check, and the one line
// that shows them is updated in place.

export const typingModes = Object.freeze(['bluff', 'punchline', 'samepage', 'rare']);
const typingPhases = ['party-write', 'rare-write'];

/** This phone is on a screen where its player may be typing a reply. */
export function typingScreen(state, host) {
  return !host && Boolean(state?.party) && typingModes.includes(state.mode) && typingPhases.includes(state.phase);
}

/** Fork in the Tracks: this phone's player is choosing with their team, and may be writing a prompt of their own. */
const forkChoosing = (state, host) => !host && state?.party?.type === 'fork' && state.phase === 'party-build' && Array.isArray(state.party.hand);

/**
 * The update as far as redrawing is concerned: the same, minus the counts that move as other players reply.
 * `writing`: a Fork player has their own prompt open, so what teammates vote for can wait until they go back to the cards.
 */
export function withoutReplyCounts(state, host, writing = false) {
  if (forkChoosing(state, host)) {
    const { submissions, responseTarget, ...party } = state.party;
    if (writing) for (const key of ['ideas', 'tally', 'waitingFor', 'pick', 'voted']) delete party[key];
    return { ...state, party, whoIsIn: undefined };
  }
  if (!typingScreen(state, host)) return state;
  const { submissions, responseTarget, ...party } = state.party;
  return { ...state, party, whoIsIn: undefined };
}

function progressText(party) {
  const done = party?.submissions ?? 0;
  const of = Math.max(done, party?.responseTarget ?? 0);
  return `${done} of ${of} ${of === 1 ? 'player has' : 'players have'} answered`;
}

/** The phone's one-line count under the text box. */
export function typingProgress(state, host) {
  if (!typingScreen(state, host)) return '';
  return `<p class="party-live-count" data-party-progress>${progressText(state.party)}</p>`;
}

/** Bring the count up to date without touching anything else on the screen. */
export function updateTypingProgress(root, state, host) {
  const line = root.querySelector('[data-party-progress]');
  if (!line || !typingScreen(state, host)) return;
  const text = progressText(state.party);
  if (line.textContent !== text) line.textContent = text;
}

// A short, stable tag for a prompt, so the saved draft names its prompt without keeping the prompt's text.
function promptTag(text) {
  let hash = 5381;
  for (const char of String(text)) hash = (hash * 33 + char.codePointAt(0)) >>> 0;
  return hash.toString(36);
}

/** Which round and prompt a half-typed reply belongs to: room, game, round and prompt. Undefined when no box. */
export function replyDraftKey(code, state) {
  if (!code) return undefined;
  if (forkChoosing(state, false)) return [code, state.game, state.index, 'fork', state.party.step].join('|');
  if (!typingScreen(state, false)) return undefined;
  // The bluffer has no prompt, only the hint; either names this round's question.
  return [code, state.game, state.index, promptTag(state.party.prompt ?? state.party.hint ?? '')].join('|');
}
