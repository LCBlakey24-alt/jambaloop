// These shows keep the same option order for the whole phase.
const ballotModes = new Set(['brain', 'topanswers', 'debate', 'spotlight', 'moreless']);
const hostActions = new Set(['advance', 'clock', 'tv-focus']);

function decisionFor(select) {
  return select.closest('.rare-review-row')?.querySelector('button[aria-pressed="true"]')?.dataset.action;
}

function savedMatch(select) {
  return Array.from(select.options).find(option => option.defaultSelected)?.value ?? '';
}

// Capture only the local choices that an incoming render might interrupt.
// The caller discards them on a change of room, game, round or phase.
export function captureLiveControls(app, state, host) {
  const focused = document.activeElement;
  if (!host && ballotModes.has(state.mode) && app.contains(focused) &&
      focused.matches('button[data-action][data-option]:enabled')) {
    const action = CSS.escape(focused.dataset.action);
    const option = CSS.escape(focused.dataset.option);
    return { selector: 'button[data-action="' + action + '"][data-option="' + option + '"]:enabled' };
  }
  // Answer counts can redraw the TV without changing its phase. A remote's
  // highlighted control must remain selected so the next Enter still works.
  const hostSelector = host && app.contains(focused) && focused.matches('button[data-action]:enabled') &&
    hostActions.has(focused.dataset.action)
    ? 'button[data-action="' + CSS.escape(focused.dataset.action) + '"]:enabled:not([hidden])' : undefined;
  if (!host || state.phase !== 'rare-review') return hostSelector && { selector: hostSelector };

  const drafts = new Map();
  for (const select of app.querySelectorAll('select[data-review-select]')) {
    const saved = savedMatch(select);
    if (select.value !== saved) {
      drafts.set(select.dataset.reviewSelect, { value: select.value, saved, decision: decisionFor(select) });
    }
  }
  let selector = hostSelector;
  if (app.contains(focused) && focused.matches('select[data-review-select]')) {
    selector = 'select[data-review-select="' + CSS.escape(focused.dataset.reviewSelect) + '"]';
  } else if (app.contains(focused) && focused.matches('button[data-review-token][data-action]')) {
    selector = 'button[data-review-token="' + CSS.escape(focused.dataset.reviewToken) +
      '"][data-action="' + CSS.escape(focused.dataset.action) + '"]:enabled';
  }
  return { drafts, selector };
}

export function restoreLiveControls(app, snapshot) {
  if (!snapshot) return;
  for (const [token, draft] of snapshot.drafts ?? []) {
    const select = app.querySelector('select[data-review-select="' + CSS.escape(token) + '"]');
    if (select && savedMatch(select) === draft.saved && decisionFor(select) === draft.decision &&
        Array.from(select.options).some(option => option.value === draft.value)) {
      select.value = draft.value;
    }
  }
  if (snapshot.selector) app.querySelector(snapshot.selector)?.focus({ preventScroll: true });
}
