import {needleBeat, presentationFrame, revealPlan} from './so-close-reveal.js';
import {formatNumber} from './answer-controls.js';
import {labelRows, rulerModel, rulerPosition} from './so-close-scale.js';

const frameKey = frame => `${frame.kind}/${frame.shown}/${Boolean(frame.static)}`;
const roundKey = state => `${state.code}/${state.game}/${state.index}/${state.estimateReveal.starts}`;
const ease = progress => 1 - (1 - progress) ** 3;

/** Numeric motion, never a source of new game information. */
export function needleSample(state, model, now) {
  const beat = needleBeat(state.estimateReveal, now);
  const rows = model.rows;
  // The slower reveal runs every guess in from the start of the ruler, and the answer in from whichever end is
  // further away, so it passes the players on its way. An older kept room hops from one guess to the next.
  const {fromEdge} = revealPlan(state.estimateReveal);
  const {min, max} = model.scale;
  let from, to;
  if (beat.kind === 'opening') return {...beat, visible:false};
  if (beat.kind === 'guesses') {
    from = fromEdge ? min : rows[beat.from - 1]?.guess ?? min;
    to = rows[beat.shown - 1]?.guess;
  } else if (beat.kind === 'actual' && model.actual) {
    to = model.correct;
    from = fromEdge ? to - min > max - to ? min : max : rows.at(-1)?.guess ?? min;
  } else {
    from = to = model.actual ? model.correct : rows.at(-1)?.guess;
  }
  if (!Number.isFinite(to)) return {...beat, visible:false};
  const value = from + (to - from) * ease(beat.progress);
  return {...beat, visible:true, value, position:rulerPosition(value, model.scale),
    division:Math.floor((value - model.scale.min) / model.scale.minor),
    moving:['guesses', 'actual'].includes(beat.kind) && beat.progress < 1};
}

/** One quiet click per crossed division, at most every 85ms. A first mount or
 * time jump seeks silently; it never replays the divisions missed off screen. */
export function createRulerTickTracker() {
  let previous;
  let silentSegment;
  let landedSegment;
  let lastTick = -Infinity;
  return {
    sample(sample, now, enabled = true) {
      const gap = previous ? now - previous.now : Infinity;
      if (!previous || gap > 250 || gap < 0) silentSegment = sample.segment;
      else if (previous.segment !== sample.segment) silentSegment = undefined;
      const crossed = previous && previous.segment === sample.segment && sample.division !== previous.division;
      const landing = sample.visible && sample.progress === 1 && ['guesses', 'actual'].includes(sample.kind)
        && landedSegment !== sample.segment;
      if (landing) landedSegment = sample.segment;
      const play = enabled && sample.visible && silentSegment !== sample.segment
        && (crossed || landing) && now - lastTick >= 85;
      previous = {...sample, now};
      if (play) lastTick = now;
      return play ? {landing} : null;
    },
  };
}

function syncChildren(target, fresh) {
  if (!target || !fresh) return;
  const existing = new Map([...target.children].map(child => [child.dataset.rulerId, child]));
  for (const child of [...fresh.children]) {
    const retained = existing.get(child.dataset.rulerId);
    if (retained) {
      existing.delete(child.dataset.rulerId);
      for (const attribute of [...retained.attributes]) if (!child.hasAttribute(attribute.name)) retained.removeAttribute(attribute.name);
      for (const attribute of child.attributes) retained.setAttribute(attribute.name, attribute.value);
      if (retained.innerHTML !== child.innerHTML) retained.innerHTML = child.innerHTML;
    } else target.append(child);
  }
  for (const child of existing.values()) child.remove();
}

function retainRuler(previous, fresh) {
  const changedScale = previous.dataset.rulerAxis !== fresh.dataset.rulerAxis;
  for (const attribute of fresh.attributes) previous.setAttribute(attribute.name, attribute.value);
  previous.querySelector('[data-ruler-actual]').innerHTML = fresh.querySelector('[data-ruler-actual]').innerHTML;
  previous.querySelector('[data-ruler-leaders]').setAttribute('viewBox', fresh.querySelector('[data-ruler-leaders]').getAttribute('viewBox'));
  for (const slot of ['markers', 'labels', 'leaders']) {
    syncChildren(previous.querySelector(`[data-ruler-${slot}]`), fresh.querySelector(`[data-ruler-${slot}]`));
  }
  previous.querySelector('[data-ruler-label-space]').toggleAttribute('data-empty', fresh.querySelector('[data-ruler-label-space]').hasAttribute('data-empty'));
  if (changedScale) {
    for (const slot of ['divisions', 'numbers']) {
      previous.querySelector(`[data-ruler-${slot}]`).innerHTML = fresh.querySelector(`[data-ruler-${slot}]`).innerHTML;
    }
  }
  fresh.replaceWith(previous);
  return previous;
}

/** Keep the instrument/needle alive across step renders and SSE replacements.
 * RAF only drives presentation; server-relative time determines every position. */
export function createRulerMotion({
  now = () => Date.now(), reducedMotion = () => false, soundEnabled = () => false,
  onTick = () => {}, onStep = () => {},
  requestFrame = callback => requestAnimationFrame(callback), cancelFrame = id => cancelAnimationFrame(id),
} = {}) {
  let element, state, model, key, shownKey;
  let animation = 0;
  let drawing = false;
  let ticks = createRulerTickTracker();
  let wasReduced = false;

  function paint(sample) {
    if (!element) return;
    const needle = element.querySelector('[data-ruler-needle]');
    const reduced = reducedMotion();
    needle.hidden = !sample.visible || reduced;
    if (sample.visible) {
      needle.style.setProperty('--position', `${sample.position}%`);
      needle.dataset.needleValue = String(sample.value);
      needle.dataset.needleSegment = sample.segment;
      needle.dataset.needleProgress = String(sample.progress);
    }
    element.dataset.rulerMode = sample.kind;
    const landed = reduced || sample.progress === 1;
    for (const part of element.querySelectorAll('[data-ruler-active]')) part.toggleAttribute('data-landed', landed);
    // The answer's own flag waits for the needle: until then only the needle knows where it is going.
    element.toggleAttribute('data-answered', Boolean(model.actual) && (sample.kind !== 'actual' || landed));
    // The tag rides on the needle, then settles in its own place on its row.
    const tag = element.querySelector('.ruler-label[data-ruler-active]');
    if (tag) {
      const place = model.labels.find(label => label.id === tag.dataset.rulerId)?.labelPosition ?? 50;
      const {edge} = labelRows(model.rows.length);
      tag.style.setProperty('--label-position', `${landed ? place : Math.max(edge, Math.min(100 - edge, sample.position))}%`);
    }
    // The number over the ruler counts with the needle and stops on the exact figure.
    const count = element.closest('#so-close-frame')?.querySelector('[data-rolling]');
    if (count && sample.visible) {
      const exact = landed ? sample.kind === 'actual' ? model.correct : model.rows[sample.shown - 1]?.guess : Math.round(sample.value);
      const text = formatNumber(exact, model.unit);
      if (count.textContent !== text) count.textContent = text;
      count.parentElement.toggleAttribute('data-landed', landed);
    }
  }

  function draw() {
    animation = 0;
    drawing = true;
    try {
      if (!element?.isConnected || !state) return;
      const at = now();
      const reduced = reducedMotion();
      const frame = presentationFrame(state.estimateReveal, at, reduced);
      if (frameKey(frame) !== shownKey) onStep();
      if (!element?.isConnected || !state) return;
      const sample = needleSample(state, model, at);
      paint(sample);
      const click = ticks.sample(sample, at, !reduced && soundEnabled());
      if (click) onTick(click);
      wasReduced = reduced;
    } finally {
      drawing = false;
      if (element?.isConnected && state && !reducedMotion()
        && presentationFrame(state.estimateReveal, now()).kind !== 'winner') animation = requestFrame(draw);
    }
  }

  return {
    attach(fresh, nextState, frame) {
      if (!fresh) return;
      const nextKey = roundKey(nextState);
      const changedRound = key !== nextKey;
      if (changedRound) {
        element = undefined;
        ticks = createRulerTickTracker();
      }
      element = element && element !== fresh ? retainRuler(element, fresh) : fresh;
      key = nextKey;
      state = nextState;
      model = rulerModel(state, frame);
      shownKey = frameKey(frame);
      const at = now();
      const sample = needleSample(state, model, at);
      paint(sample);
      // The first attach primes silently; repeated attaches retain tick history.
      // Audio is emitted only by RAF, never by an SSE or HTTP response handler.
      if (changedRound || wasReduced) ticks.sample(sample, at, false);
      if (animation) cancelFrame(animation);
      animation = !drawing && !frame.static && frame.kind !== 'winner' ? requestFrame(draw) : 0;
      wasReduced = Boolean(frame.static);
      return element;
    },
    stop() {
      if (animation) cancelFrame(animation);
      animation = 0;
      element = state = model = key = shownKey = undefined;
      ticks = createRulerTickTracker();
      wasReduced = false;
    },
  };
}
