// The host's question card never grows past the screen. A long question (a host's own quiz allows 300 characters,
// and 120 for each answer) used to push Pause timer, Reveal answer and Next question below the bottom of the TV,
// where nobody could reach them. The card is measured after each draw and, when it holds more than it shows, steps
// down through the sizes in tv-immersive.css ([data-fit="1"] to [data-fit="6"]) until everything is on the screen.
// The same steps are taken while the timer pill at the foot of the screen lies over an answer.
// An ordinary question is never touched: step 0 leaves the attribute off.
export const fitSteps = 6;

// Whether the timer pill (which sits over the foot of the card) lies over one of the answers.
function pillOverAnswer(panel) {
  const pill = panel.closest?.('.host-screen')?.querySelector('.tv-round-hud .tv-status');
  if (!pill) return false;
  const a = pill.getBoundingClientRect();
  if (a.width < 2 || a.height < 2) return false;
  for (const answer of panel.querySelectorAll('.answers .answer, .order-list li')) {
    const b = answer.getBoundingClientRect();
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 4 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4) return true;
  }
  return false;
}

export function fitQuestionPanel(panel) {
  if (!panel) return 0;
  // Entrance animations and transitions would be measured part-way through; hold them still while measuring.
  panel.classList.add('fit-measuring');
  delete panel.dataset.fit;
  const set = step => { if (step) panel.dataset.fit = String(step); else delete panel.dataset.fit; };
  let step = 0;
  while (step < fitSteps && panel.scrollHeight > panel.clientHeight + 1) set(++step);
  // Smaller answers also move clear of the timer pill. If no step clears it, keep the size that fitted.
  const fitted = step;
  while (step < fitSteps && pillOverAnswer(panel)) set(++step);
  if (step > fitted && pillOverAnswer(panel)) set(step = fitted);
  panel.classList.remove('fit-measuring');
  return step;
}

export function fitHostQuestion(root) {
  return fitQuestionPanel(root?.querySelector?.('.host-screen.immersive .tv-round > .question-panel'));
}

// The host's final results fit the screen too (10 December 2026). A long winner's name (three lines of headline) or
// Board Race's team cards used to push the "Review N questions" box partly or wholly below the bottom of the results
// panel. The panel steps down through host-viewport.css's [data-fit="1"] to [data-fit="6"]: the headline first, then
// the tie-break note, then the winner banner that repeats the headline. Ordinary results are never touched.
export const resultsFitSteps = 6;
export function fitResultsPanel(panel) {
  if (!panel || !panel.querySelector(':scope > h1') || !panel.getClientRects().length) return 0;
  delete panel.dataset.fit;
  // An opened review scrolls inside itself: it is the last thing in its column, so it reaches down to the panel's
  // inner edge, and the panel only steps down when that would leave it less than a few questions' worth.
  const list = panel.querySelector(':scope > .review-details[open] > .review-list');
  const sizeList = least => {
    if (!list) return;
    list.style.maxHeight = '';
    const style = getComputedStyle(panel), details = getComputedStyle(list.parentElement);
    const floor = panel.getBoundingClientRect().bottom - parseFloat(style.paddingBottom) - parseFloat(style.borderBottomWidth)
      - parseFloat(details.paddingBottom) - parseFloat(details.borderBottomWidth) - parseFloat(details.marginBottom) - 2;
    list.style.maxHeight = Math.max(least, Math.floor(floor - list.getBoundingClientRect().top)) + 'px';
  };
  sizeList(120);
  let step = 0;
  while (step < resultsFitSteps && panel.scrollHeight > panel.clientHeight + 1) { panel.dataset.fit = String(++step); sizeList(120); }
  // Past the last step (Board Race's team cards on a 720p screen), the open review keeps at least one question.
  if (list && panel.scrollHeight > panel.clientHeight + 1) sizeList(64);
  return step;
}
// Punchline Party and Fill the Blank's writing screen (10 December 2026): a long prompt (four lines at 1440x900) made
// the panel 7px taller than its box. The prompt steps down through tv-immersive.css's [data-fit="1"] to
// [data-fit="4"] until the panel holds everything; an ordinary prompt is never touched.
export const writingFitSteps = 4;
export function fitHostWriting(root) {
  const panel = root?.querySelector?.('.host-screen.immersive[data-phase="party-write"] .game-panel.party-panel');
  if (!panel || !panel.querySelector(':scope > .bluff-prompt') || !panel.getClientRects().length) return 0;
  delete panel.dataset.fit;
  let step = 0;
  while (step < writingFitSteps && panel.scrollHeight > panel.clientHeight + 1) panel.dataset.fit = String(++step);
  return step;
}
export function fitHostResults(root) {
  return fitResultsPanel(root?.querySelector?.('.host-screen.immersive[data-phase="finished"] .game-panel.results'));
}
