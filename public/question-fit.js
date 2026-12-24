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

// The question games' stage (live-art/stage.css) sizes its two texts on their own: the question on its plate
// (--fit-q) and the answers on their podiums or buttons (--fit-a). A long question never shrinks short answers.
/** The text (and disc) inside a box is taller or wider than the room its padding leaves. Long words count: they shrink, not split. */
export function spills(box) {
  const style = getComputedStyle(box), edge = box.getBoundingClientRect(), px = name => parseFloat(style[name]) || 0;
  const top = edge.top + px('borderTopWidth') + px('paddingTop'), bottom = edge.bottom - px('borderBottomWidth') - px('paddingBottom');
  const width = edge.width - px('borderLeftWidth') - px('borderRightWidth') - px('paddingLeft') - px('paddingRight');
  const parts = [...box.children].filter(child => getComputedStyle(child).position !== 'absolute');
  const rects = (parts.length ? parts : [box]).map(part => {
    const range = document.createRange(); range.selectNodeContents(part);
    return part === box || part.matches('span') ? range.getBoundingClientRect() : part.getBoundingClientRect();
  }).filter(rect => rect.height);
  if (!rects.length) return false;
  const high = Math.max(...rects.map(rect => rect.bottom)) - Math.min(...rects.map(rect => rect.top));
  return high > bottom - top + 1 || rects.some(rect => rect.width > width + 1);
}
function shrink(panel, name, boxes, floor) {
  let size = 1;
  panel.style.removeProperty(name);
  while (size > floor && boxes.some(spills)) panel.style.setProperty(name, (size = Math.max(floor, size - .06)).toFixed(2));
  return size;
}
// Every question game's plate and answers: the shared question page first, then the games with a page of their own.
const plates = ':scope > h2, :scope.moreless-stage > h1, .catch-question, .brain-readout > h1, .rare-prompt > h1, .spotlight-question > h2, .so-close-reveal-prompt, .gg-questionset > h1, .edge-question';
const podiums = '.answers > .answer, .order-list > li, .catch-options > li, .moreless-option, .spotlight-choice, .brain-answer, .edge-options > li, .gg-answer';
export function fitStage(panel) {
  if (!panel) return;
  panel.classList.add('fit-measuring');
  const fits = [['--fit-q', [...panel.querySelectorAll(plates)], .4], ['--fit-a', [...panel.querySelectorAll(podiums)], .36]];
  const sizes = fits.map(([name, boxes, floor]) => shrink(panel, name, boxes, floor));
  panel.classList.remove('fit-measuring');
  // Lines can balance differently once words may break again: one more step if that made a text a line taller.
  fits.forEach(([name, boxes, floor], i) => { if (sizes[i] > floor && boxes.some(spills)) panel.style.setProperty(name, Math.max(floor, sizes[i] - .06).toFixed(2)); });
}

// The column beside the board (whose turn it is, the rules line, every piece's place) has the board's height and no
// more. Long names and a third team make it taller, so it gives things up in turn until it fits: the rules line, then
// the heading's size in two steps, then the line about predicting the roll. live-art/stage.css has a rule for each step.
export const turnSteps = 4;
/** The column's parts, top to bottom, are taller than the board or wheel standing beside it. */
function turnTooTall(column) {
  const beside = column.previousElementSibling?.getBoundingClientRect();
  const parts = [...column.children].filter(part => getComputedStyle(part).position !== 'absolute').map(part => part.getBoundingClientRect()).filter(rect => rect.height);
  if (!beside?.height || !parts.length) return false;
  return Math.max(...parts.map(rect => rect.bottom)) - Math.min(...parts.map(rect => rect.top)) > beside.height + 1;
}
export function fitTurnColumn(column, tooTall = turnTooTall) {
  if (!column) return 0;
  let step = 0;
  delete column.dataset.tight;
  while (step < turnSteps && tooTall(column)) column.dataset.tight = String(++step);
  return step;
}

export function fitHostQuestion(root) {
  fitTurnColumn(root?.querySelector?.('.stage-set.host-screen > .board-turn > .board-stage.race-stage + .turn-copy'));
  const stage = root?.querySelector?.('.stage-set.host-screen .tv-round > .question-panel');
  if (stage) { fitStage(stage); return 0; }
  const own = root?.querySelector?.('.stage-set.host-screen > :is(.moreless-stage,.catch-game,.spotlight-game,.brain-game,.rare-game,.so-close-broadcast,.gg-stage,.edge-game)');
  if (own) { fitStage(own); return 0; }
  return fitQuestionPanel(root?.querySelector?.('.host-screen.immersive .tv-round > .question-panel'));
}
