// Exact numeric geometry for the result instrument. Author-authored question
// bounds are deliberately absent: every locked guess belongs on this scale.
import {formatNumber} from './answer-controls.js';

const compact = new Intl.NumberFormat('en-GB', {notation:'compact', maximumFractionDigits:1});
const clean = value => Number(value.toPrecision(14));
const rounded = value => Object.is(value, -0) ? 0 : value;

function niceStep(span) {
  const raw = Math.max(1, span / 5);
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].find(multiplier => multiplier * power >= raw) * power;
}

export function rulerPosition(value, scale) {
  return 100 * (value - scale.min) / (scale.max - scale.min);
}

export function estimateScale(values, unit = '') {
  const finite = values.filter(Number.isFinite);
  let low = finite.length ? Math.min(...finite) : 0;
  let high = finite.length ? Math.max(...finite) : 10;
  const nonnegative = low >= 0;
  if (low === high) {
    const span = Math.max(10, Math.abs(low) * .1);
    low -= span / 2;
    high += span / 2;
  }
  const pad = (high - low) * .08;
  low -= pad;
  high += pad;
  if (nonnegative) low = Math.max(0, low);
  const step = niceStep(high - low);
  const min = rounded(clean(Math.floor(low / step) * step));
  const max = clean(Math.ceil(high / step) * step);
  const subdivisions = step >= 5 ? 5 : step >= 2 ? 2 : 1;
  const minor = step / subdivisions;
  const scale = {min, max, step, minor, ticks:[]};
  const total = Math.round((max - min) / minor);
  for (let index = 0; index <= total; index++) {
    const value = rounded(clean(min + index * minor));
    scale.ticks.push({value, position:rulerPosition(value, scale), major:index % subdivisions === 0});
  }
  const majors = scale.ticks.filter(tick => tick.major);
  const short = majors.map(tick => unit === 'year' ? String(tick.value) : compact.format(tick.value));
  // Close high-valued numbers can all shorten to "1T". Keep distinct exact
  // labels in that case instead of putting identical numbers on the ruler.
  const unique = new Set(short).size === short.length;
  majors.forEach((tick, index) => {tick.label = unique ? short[index] : formatNumber(tick.value, unit === 'year' ? 'year' : '');});
  return scale;
}

export const orderedGuesses = state => [...(state.estimateGuesses ?? [])]
  .filter(row => Number.isFinite(row.guess))
  .sort((a, b) => a.guess - b.guess || String(a.id).localeCompare(String(b.id)));

/** Labels may fan out into three lanes; their connecting lines always end at
 * the exact numeric marker. Equal guesses never receive invented x positions. */
export function markerLabels(rows, scale) {
  const labelled = rows.length <= 12 ? rows : [];
  const result = labelled.map((row, index) => ({id:row.id, lane:index % 3,
    position:rulerPosition(row.guess, scale), labelPosition:Math.max(8, Math.min(92, rulerPosition(row.guess, scale)))}));
  for (let lane = 0; lane < 3; lane++) {
    const items = result.filter(marker => marker.lane === lane);
    for (let index = 1; index < items.length; index++) {
      items[index].labelPosition = Math.max(items[index].labelPosition, items[index - 1].labelPosition + 22);
    }
    if (items.length && items.at(-1).labelPosition > 92) {
      items.at(-1).labelPosition = 92;
      for (let index = items.length - 2; index >= 0; index--) {
        items[index].labelPosition = Math.min(items[index].labelPosition, items[index + 1].labelPosition - 22);
      }
    }
  }
  return result;
}

export function rulerModel(state, frame) {
  const rows = orderedGuesses(state);
  const stage = state.estimateReveal?.stage;
  const final = frame.kind === 'winner' && (!stage || stage === 'results');
  const actual = (final || frame.kind === 'actual') && stage !== 'guesses' && Number.isFinite(state.question?.correct);
  const unit = state.question?.unit ?? '';
  const scale = estimateScale([...rows.map(row => row.guess), ...(actual ? [state.question.correct] : [])], unit);
  const visible = frame.kind === 'opening' ? [] : rows.slice(0, frame.shown);
  const labels = markerLabels(rows, scale).filter(label => visible.some(row => row.id === label.id));
  return {rows, visible, labels, scale, unit, actual, final, correct:actual ? state.question.correct : undefined};
}

const initials = name => String(name).trim().split(/\s+/).map(part => [...part][0] ?? '').join('').slice(0, 2).toUpperCase();

export function estimateRulerView(state, frame, escape) {
  const model = rulerModel(state, frame);
  const {scale, rows, visible, labels, unit, actual, final, correct} = model;
  const active = frame.kind === 'guesses' ? rows[frame.shown - 1]?.id : undefined;
  const rowById = new Map(rows.map(row => [row.id, row]));
  const lanes = rows.length <= 12 ? Math.min(3, rows.length) : 0;
  const labelHeight = lanes * 30 + 8;
  const measure = value => escape(formatNumber(value, unit));
  const axis = `${scale.min}/${scale.max}/${scale.step}`;
  return `<div class="estimate-ruler" data-estimate-ruler data-ruler-axis="${axis}" data-ruler-min="${scale.min}" data-ruler-max="${scale.max}" data-ruler-minor="${scale.minor}" data-ruler-label-count="${labels.length}" style="--ruler-lanes:${lanes}" aria-hidden="true">
    <div class="ruler-caption" data-ruler-caption><span>${actual ? 'GUESSES + ACTUAL ANSWER' : 'EVERY LOCKED GUESS FITS'}</span><b>${escape(unit === 'year' ? 'YEAR' : unit || 'NUMBER')}</b></div>
    <div class="ruler-label-space" data-ruler-label-space${!labels.length ? ' data-empty' : ''}>
      <svg class="ruler-leaders" viewBox="0 0 1000 ${labelHeight}" preserveAspectRatio="none" data-ruler-leaders>${labels.map(label => `<path data-ruler-id="${escape(label.id)}" d="M${label.labelPosition * 10},${label.lane * 30 + 22} L${label.position * 10},${labelHeight}"/>`).join('')}</svg>
      <div data-ruler-labels>${labels.map(label => {
        const row = rowById.get(label.id);
        return `<span class="ruler-label${final && row.won ? ' nearest' : ''}" data-ruler-id="${escape(row.id)}" style="--label-position:${label.labelPosition}%;--lane:${label.lane}" title="${escape(row.name)} · ${measure(row.guess)}"><b>${escape(initials(row.name))}</b><strong>${escape(formatNumber(row.guess, unit === 'year' ? 'year' : ''))}</strong></span>`;
      }).join('')}</div>
    </div>
    <div class="so-close-scale calibrated" data-ruler-track>
      <div class="ruler-divisions" data-ruler-divisions>${scale.ticks.map(tick => `<span class="ruler-division${tick.major ? ' is-major' : ''}" style="--position:${tick.position}%" data-tick="${tick.value}"></span>`).join('')}</div>
      <div class="ruler-markers" data-ruler-markers>${visible.map(row => `<span class="ruler-marker${final && row.won ? ' nearest' : ''}" data-ruler-id="${escape(row.id)}" data-ruler-value="${row.guess}"${row.id === active ? ' data-ruler-active' : ''} style="--position:${rulerPosition(row.guess, scale)}%" title="${escape(row.name)} · ${measure(row.guess)}"></span>`).join('')}</div>
      <div data-ruler-actual>${actual ? `<span class="ruler-actual-pin" style="--position:${rulerPosition(correct, scale)}%" data-actual-value="${correct}" data-edge="${rulerPosition(correct, scale) < 6 ? 'left' : rulerPosition(correct, scale) > 94 ? 'right' : 'middle'}"><b>ACTUAL</b></span>` : ''}</div>
      <span class="so-close-target ruler-needle" data-ruler-needle hidden><b></b></span>
    </div>
    <div class="ruler-numbers" data-ruler-numbers>${scale.ticks.filter(tick => tick.major).map(tick => `<span style="--position:${tick.position}%" data-tick-label="${tick.value}">${escape(tick.label)}</span>`).join('')}</div>
    <p class="ruler-note" data-ruler-note>${rows.length > 12 ? 'One mark per guess · Exact values appear with each player and in the results.' : 'Linked labels separate close guesses. Marks keep their exact numeric position.'}</p>
  </div>`;
}
