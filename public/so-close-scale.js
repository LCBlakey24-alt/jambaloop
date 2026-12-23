// Exact numeric geometry for the result instrument. Author-authored question
// bounds are deliberately absent: every locked guess belongs on this scale.
import {formatNumber} from './answer-controls.js';
import {face} from './player-face.js';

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

/** How the name tags are laid out above the ruler: big tags on one or two rows while there is room for them. */
export const labelRows = count => count <= 3 ? {lanes:1, gap:31, edge:15} : count <= 6 ? {lanes:2, gap:31, edge:15} : {lanes:3, gap:22, edge:11};

/** Name tags may fan out over up to three rows; their connecting lines always
 * end at the exact numeric marker. Equal guesses never receive invented x positions. */
export function markerLabels(rows, scale) {
  const labelled = rows.length <= 12 ? rows : [];
  const {lanes, gap, edge} = labelRows(labelled.length);
  const result = labelled.map((row, index) => ({id:row.id, lane:index % lanes,
    position:rulerPosition(row.guess, scale), labelPosition:Math.max(edge, Math.min(100 - edge, rulerPosition(row.guess, scale)))}));
  for (let lane = 0; lane < lanes; lane++) {
    const items = result.filter(marker => marker.lane === lane);
    for (let index = 1; index < items.length; index++) {
      items[index].labelPosition = Math.max(items[index].labelPosition, items[index - 1].labelPosition + gap);
    }
    if (items.length && items.at(-1).labelPosition > 100 - edge) {
      items.at(-1).labelPosition = 100 - edge;
      for (let index = items.length - 2; index >= 0; index--) {
        items[index].labelPosition = Math.min(items[index].labelPosition, items[index + 1].labelPosition - gap);
      }
    }
  }
  return result;
}

/** Who gets a name tag: everybody up to twelve. In a bigger room everybody else is a dot, and once the results are
 * out the people in the points (in Way Off, the closest and whoever is out) step up, six of them at most. */
function taggedRows(rows, state, final) {
  if (rows.length <= 12) return rows;
  if (!final) return [];
  const out = new Set((state.wayOut ?? []).map(row => row.id));
  const near = [...rows].sort((a, b) => a.distance - b.distance);
  const scored = near.filter(row => row.won || row.points > 0 && state.mode !== 'wayoff');
  const named = new Set([...scored.slice(0, 6), ...near.filter(row => out.has(row.id)).reverse()].slice(0, 6).map(row => row.id));
  return rows.filter(row => named.has(row.id));
}

export function rulerModel(state, frame) {
  const rows = orderedGuesses(state);
  const stage = state.estimateReveal?.stage;
  const final = frame.kind === 'winner' && (!stage || stage === 'results');
  const actual = (final || frame.kind === 'actual') && stage !== 'guesses' && Number.isFinite(state.question?.correct);
  const unit = state.question?.unit ?? '';
  const scale = estimateScale([...rows.map(row => row.guess), ...(actual ? [state.question.correct] : [])], unit);
  const visible = frame.kind === 'opening' ? [] : rows.slice(0, frame.shown);
  const tagged = taggedRows(rows, state, final);
  const labels = markerLabels(tagged, scale).filter(label => visible.some(row => row.id === label.id));
  return {rows, visible, labels, lanes:tagged.length ? labelRows(tagged.length).lanes : 0, scale, unit, actual, final, correct:actual ? state.question.correct : undefined};
}

/** The TV's ruler. Every player is a mascot on a tag with their number, joined to the exact place on the scale.
 * While a guess is being shown its tag slides along with the needle (so-close-ruler.js). */
export function estimateRulerView(state, frame, escape) {
  const model = rulerModel(state, frame);
  const {scale, rows, visible, labels, lanes, unit, actual, final, correct} = model;
  const active = frame.kind === 'guesses' ? rows[frame.shown - 1]?.id : undefined;
  const rowById = new Map(rows.map(row => [row.id, row]));
  const out = new Set(final ? (state.wayOut ?? []).map(row => row.id) : []);
  const measure = value => escape(formatNumber(value, unit));
  const number = value => escape(formatNumber(value, unit === 'year' ? 'year' : ''));
  const axis = `${scale.min}/${scale.max}/${scale.step}`;
  const place = value => rulerPosition(value, scale);
  const mark = row => `${final && row.won ? ' nearest' : ''}${out.has(row.id) ? ' is-out' : ''}`;
  const live = id => id === active ? ' data-ruler-active' : '';
  const badge = row => out.has(row.id) ? '<em>OUT</em>' : row.points && state.mode !== 'wayoff' ? `<em>+${row.points}</em>` : '';
  return `<div class="estimate-ruler" data-estimate-ruler data-ruler-axis="${axis}" data-ruler-min="${scale.min}" data-ruler-max="${scale.max}" data-ruler-minor="${scale.minor}" data-ruler-label-count="${labels.length}" data-ruler-lanes="${lanes}" style="--ruler-lanes:${lanes}" aria-hidden="true">
    <div class="ruler-label-space" data-ruler-label-space${!labels.length ? ' data-empty' : ''}>
      <svg class="ruler-leaders" viewBox="0 0 1000 ${Math.max(1, lanes) * 100}" preserveAspectRatio="none" data-ruler-leaders>${labels.map(label => `<path data-ruler-id="${escape(label.id)}"${live(label.id)} d="M${label.labelPosition * 10},${label.lane * 100 + 50} L${label.position * 10},${lanes * 100}"/>`).join('')}</svg>
      <div data-ruler-labels>${labels.map(label => {
        const row = rowById.get(label.id);
        return `<span class="ruler-label${mark(row)}" data-ruler-id="${escape(row.id)}"${live(row.id)} style="--label-position:${label.labelPosition}%;--lane:${label.lane}">${face(row)}<span class="ruler-who"><b>${escape(row.name)}</b><strong>${number(row.guess)}</strong></span>${final ? badge(row) : ''}</span>`;
      }).join('')}</div>
    </div>
    <div class="so-close-scale calibrated" data-ruler-track>
      <div class="ruler-divisions" data-ruler-divisions>${scale.ticks.map(tick => `<span class="ruler-division${tick.major ? ' is-major' : ''}" style="--position:${tick.position}%" data-tick="${tick.value}"></span>`).join('')}</div>
      <div class="ruler-markers" data-ruler-markers>${visible.map(row => `<span class="ruler-marker${mark(row)}" data-ruler-id="${escape(row.id)}" data-ruler-value="${row.guess}"${live(row.id)} style="--position:${place(row.guess)}%" title="${escape(row.name)} · ${measure(row.guess)}"></span>`).join('')}</div>
      <div data-ruler-actual>${actual ? `<span class="ruler-actual-pin" style="--position:${place(correct)}%" data-actual-value="${correct}" data-edge="${place(correct) < 6 ? 'left' : place(correct) > 94 ? 'right' : 'middle'}"><b>ANSWER</b></span>` : ''}</div>
      <span class="so-close-target ruler-needle" data-ruler-needle hidden><b></b></span>
    </div>
    <div class="ruler-numbers" data-ruler-numbers>${scale.ticks.filter(tick => tick.major).map(tick => `<span style="--position:${tick.position}%" data-tick-label="${tick.value}">${escape(tick.label)}</span>`).join('')}</div>
  </div>`;
}
