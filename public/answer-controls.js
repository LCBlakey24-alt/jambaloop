const guides = {
  choice: ['Multiple choice', 'Tap one answer on your phone to lock it in.'],
  boolean: ['True or false', 'Tap True if the statement is right, or False if it is wrong.'],
  estimate: ['Closest number', 'There is no range to help you. Choose how big each step is (1, 10, 100…), scroll with + and −, or type a whole number, then lock it in. The smallest difference wins. Tied guesses all score.'],
  order: ['Put in order', 'Use the ↑ and ↓ buttons to move items into the order requested, then tap Lock in order. The whole sequence must be correct.'],
};

export const answerGuide = type => guides[type] ?? guides.choice;
export const helpTypes = Object.keys(guides);
const numbers = new Intl.NumberFormat();
export const formatNumber = (value, unit = '') => `${unit === 'year' ? value : numbers.format(value)}${unit && unit !== 'year' ? ' ' + unit : ''}`;

// Estimates have no visible range: the server keeps min and max back until the
// reveal, guesses start at zero, and the player chooses how coarsely to scroll.
export const ESTIMATE_LIMIT = 999_999_999_999;
export const precisionSteps = [1, 10, 100, 1_000, 10_000, 100_000, 1_000_000];
let precision = 1;
export const estimatePrecision = () => precision;
export function setEstimatePrecision(step) {
  if (precisionSteps.includes(step)) precision = step;
  return precision;
}
const compact = new Intl.NumberFormat('en-GB', { notation: 'compact' });
export function precisionChips() {
  return `<div class="estimate-precision" role="group" aria-label="Step size">${precisionSteps.map(step =>
    `<button type="button" data-precision="${step}" aria-pressed="${step === precision}" aria-label="Steps of ${numbers.format(step)}">${step < 1000 ? step : compact.format(step)}</button>`).join('')}</div>`;
}
// Every custom estimate uses the same signed input range. Even a positive
// question must not expose the author's bounds or give away the answer's sign.
export const estimateFloor = question => question.category === 'custom'
  ? -ESTIMATE_LIMIT : Math.min(0, question.min ?? 0);

// The ruler wheel: one row per step, the current guess in the centre. Extra
// rows above and below are there to slide into view while a thumb drags.
export const RULER_PITCH = 34;
export function guessRows(value, step = 1, floor = 0, reach = 2) {
  return Array.from({ length: reach * 2 + 1 }, (_, i) => {
    const number = value + (reach - i) * step;
    return number < floor || number > ESTIMATE_LIMIT ? null : number;
  });
}
/** So Close and Way Off's scoring line, for the lobby and the question screen (also re-exported by so-close-view.js). */
export const estimateRoundStake = mode => mode === 'wayoff' ? 'Stay in by avoiding the furthest guess'
  : mode === 'soclose' ? 'Closest four: 100, 75, 50, 25 · exact: 200' : '';
export function numberWheelRows(question, value) {
  const reach = 4;
  return guessRows(value, estimatePrecision(), estimateFloor(question), reach).map((number, i) => {
    const current = i === reach;
    const unit = current ? question.unit : '';
    const withUnit = number === null ? '' : formatNumber(number, unit);
    // The labelled input always gives the full unit. Keep every digit on the dial
    // when a phrase such as “dot positions” would crowd out the selected number.
    const label = withUnit.length > 12 && unit && unit !== 'year' ? formatNumber(number) : withUnit;
    const width = label.length > 9 ? ` style="--ruler-chars:${label.length}"` : '';
    const text = label.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    return `<span class="so-close-number ruler-number${width ? ' is-wide' : ''}${current ? ' current' : ''}"${width}>${text || '&nbsp;'}</span>`;
  }).join('');
}
/** A ruler that scrolls under the thumb, with the number beside it. */
export const rulerWheel = (question, value) => `<div class="ruler-wheel" data-ruler>
  <div class="ruler-ticks" aria-hidden="true"></div>
  <div class="ruler-rows so-close-wheel-rows" data-so-close-rows aria-hidden="true">${numberWheelRows(question, value)}</div>
  <span class="ruler-pointer" aria-hidden="true"></span></div>`;

export function createDraft(question) {
  return question.type === 'estimate' ? Math.max(estimateFloor(question), 0)
    : question.type === 'order' ? question.options.map((_, index) => index) : undefined;
}

export function orderedItems(question, order, controls, escape) {
  return order.map((option, index) => `<li><span class="item-rank">${index + 1}</span><span>${escape(question.options[option])}</span>
    ${controls ? `<span class="order-actions">
      <button type="button" data-move="-1" data-item="${index}" aria-label="Move ${escape(question.options[option])} up" ${index === 0 ? 'disabled' : ''}>↑</button>
      <button type="button" data-move="1" data-item="${index}" aria-label="Move ${escape(question.options[option])} down" ${index === order.length - 1 ? 'disabled' : ''}>↓</button></span>` : ''}</li>`).join('');
}

export function specialAnswer(question, { draft, selection, revealed, host, disabled, closest }, escape) {
  const { type, correct, unit } = question;
  if (revealed && type === 'estimate') {
    return `<div class="special-result"><span>Correct number</span><strong>${formatNumber(correct, unit)}</strong>
      ${selection !== undefined ? `<p>Your guess was <b>${formatNumber(selection, unit)}</b> · ${formatNumber(Math.abs(selection - correct))} away</p>` : ''}
      ${closest ? `<p>${closest.count} ${closest.count === 1 ? 'guess' : 'guesses'} closest · ${formatNumber(closest.distance)} away</p>` : '<p>No guesses submitted.</p>'}</div>`;
  }
  if (revealed) return `<div class="order-result"><h3>Correct order</h3><ol class="order-list">${orderedItems(question, correct, false, escape)}</ol>
    ${Array.isArray(selection) ? `<details><summary>Your order</summary><ol class="order-list">${orderedItems(question, selection, false, escape)}</ol></details>` : ''}</div>`;

  if (host) return type === 'estimate'
    ? `<div class="special-result"><span>Your best guess, on your phone</span><strong>${unit ? (unit === 'year' ? 'Name the year' : 'Answer in ' + escape(unit)) : 'Pick a number'}</strong></div>`
    : `<ol class="order-list unordered">${question.options.map(item => `<li>${escape(item)}</li>`).join('')}</ol>`;

  const active = selection === undefined && !disabled;
  if (type === 'estimate') {
    const value = selection ?? draft;
    if (!active) return `<div class="special-result"><span>${selection === undefined ? 'Number guessing' : 'Your number'}</span><strong>${formatNumber(value, unit)}</strong></div>`;
    return `<div class="answer-editor" data-editor="estimate">
      <div class="number-editor">
        <div class="number-field"><label>Your guess${unit && unit !== 'year' ? ' (' + escape(unit) + ')' : ''}<input type="number" inputmode="numeric" min="${estimateFloor(question)}" max="${ESTIMATE_LIMIT}" step="1" data-number value="${value}"></label>
          ${estimateFloor(question) < 0 ? '<button type="button" class="button outline" data-number-sign aria-label="Change the sign of your guess" title="Change between positive and negative">±</button>' : ''}</div>
        ${rulerWheel(question, value)}
        <div class="number-scroller"><button type="button" data-step="-1" aria-label="Decrease guess by one step">−</button>
          ${precisionChips()}
          <button type="button" data-step="1" aria-label="Increase guess by one step">+</button></div>
      </div><button type="button" class="button primary" data-action="submit-special">Lock in number</button></div>`;
  }
  return `<div class="answer-editor" data-editor="order"><ol class="order-list" data-order>${orderedItems(question, selection ?? draft, active, escape)}</ol>
    ${active ? '<button type="button" class="button primary" data-action="submit-special">Lock in order</button>' : ''}</div>`;
}

/** Move by `steps` of the chosen precision, staying a whole number in bounds. */
export function closestStep(question, value, steps) {
  const next = Number.isSafeInteger(value) ? value + steps * precision : createDraft(question);
  return Math.min(ESTIMATE_LIMIT, Math.max(estimateFloor(question), next));
}
