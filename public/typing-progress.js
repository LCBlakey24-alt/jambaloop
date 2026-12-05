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

/** The update as far as redrawing is concerned: the same, minus the counts that move as other players reply. */
export function withoutReplyCounts(state, host) {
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
