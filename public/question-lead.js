// The question comes first, on its own (owner, 23 December 2026): "We also need the question to appear for 5 seconds
// before then revealing answers, the timer starts when answers are revealed on screen and phone."
//
// The room's `opened` is the moment its answers open, so during the lead it lies a few seconds ahead, and `ends` (the
// timer) counts from it. The server refuses an answer before then; the TV and every phone read the same moment by the
// server's clock and show the answers together. Hot Potato and Catch Up are races against one running clock, so
// their questions come straight with their answers.
export const QUESTION_LEAD_MS = 5000;

const leads = new Set(['question', 'moreless-vote', 'brain-question', 'grid-question', 'edge-question', 'edge-pot', 'spotlight-expert', 'rare-write']);
export const hasLead = phase => leads.has(phase);

/** Milliseconds until this question's answers open: 0 once they are open, or where there is no lead. A pause holds it. */
export function leadLeft(state, now) {
  if (!hasLead(state?.phase) || !state.opened) return 0;
  return Math.max(0, state.opened - (state.pausedAt || now));
}

/** What waits for the answers to open: everything to answer with, on a TV or a phone. */
export const answerAreas = '.answers, .order-list, .answer-editor, .live-guesses, .danger-pass, .moreless-options, .brain-answers, '
  + '.spotlight-options, .gg-answers, .gg-along, .edge-options, .edge-answers, .rare-entry-form';

/**
 * Hold this screen's answers back, or bring them in. Called after every drawing and a few times a second.
 * Returns 'opened' at the moment they come in, so the TV can play it.
 */
export function syncLead(root, state, now) {
  const game = root?.querySelector?.('section.game');
  if (!game) return undefined;
  const left = leadLeft(state, now);
  const areas = game.querySelectorAll(answerAreas);
  if (left) {
    const label = `Answers in ${Math.ceil(left / 1000)}`;
    if (game.dataset.lead !== label) game.dataset.lead = label;
    // How long the line under the question has left to run, once for each drawing.
    if (!game.style.getPropertyValue('--lead')) game.style.setProperty('--lead', `${left}ms`);
    for (const area of areas) area.inert = true;
    // Until then the captain's and the TV's next step is the answers themselves (the server opens them at once).
    for (const button of game.querySelectorAll('[data-action="advance"]')) {
      if (button.dataset.leadLabel !== undefined) continue;
      button.dataset.leadLabel = button.innerHTML;
      button.textContent = 'Show answers';
    }
    leading = leadKey(state);
    return undefined;
  }
  if (game.dataset.lead !== undefined) { delete game.dataset.lead; game.style.removeProperty('--lead'); }
  for (const area of areas) if (area.inert) area.inert = false;
  for (const button of game.querySelectorAll('[data-lead-label]')) { button.innerHTML = button.dataset.leadLabel; delete button.dataset.leadLabel; }
  if (leading === undefined) return undefined;
  const opened = leading === leadKey(state);
  leading = undefined;
  if (opened) { game.dataset.answersIn = ''; setTimeout(() => { delete game.dataset.answersIn; }, 900); }
  return opened ? 'opened' : undefined;
}
let leading;
const leadKey = s => [s.code, s.game, s.index, s.phase, s.party?.turn ?? ''].join('/');
