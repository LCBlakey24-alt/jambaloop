// Show moments: the broadcast beats of a quiz round.
//  - Lock-in stamps: each player's face lands on the TV as they lock in
//    (never what they chose).
//  - Reveal choreography: a drum-roll, wrong answers drop out one by one,
//    then the right answer flares. Phones hold their verdict for the same
//    beat so they don't spoil the TV.
//  - Scoreboard: each gain pops beside its new total and hot streaks get a
//    flame (the score break itself already stages the overtakes).
//  - Timer tension: the clock heats towards red, then a heartbeat and a red
//    edge glow in the last five seconds.
// Everything here is decorative and reads only state the screen already has.
// With reduced motion, the final state shows at once.

import { prefersReducedMotion } from './motion.js';
import { isEstimateShow } from './game-config.js';

// Owner, 23 December 2026: "give enough time for a dramatic reveal". Wrong answers go one at a time until two are
// left; those two are held through the drum-roll, and then the last wrong one falls as the right one rises.
const FIRST_OUT = 1500;
const DROP_GAP = 800;
const FINAL_TWO = 2600;
let stageToken = 0;

const outAt = order => FIRST_OUT + order * DROP_GAP;
/** When the right answer appears; phones use the same clock as the TV. The drum-roll is 2.6 seconds long and ends here. */
export const flareDelay = wrongCount => (wrongCount > 1 ? outAt(wrongCount - 2) + 200 : 0) + FINAL_TWO;

/** A round with A–D style buttons the TV can choreograph. */
export const stageable = s => s.phase === 'reveal' && !s.privateQuestions && !isEstimateShow(s.mode)
  && ['choice', 'boolean'].includes(s.question?.type) && Array.isArray(s.question?.options);

const holdFor = s => stageable(s) && !prefersReducedMotion() ? flareDelay(s.question.options.length - 1) : 0;

/* ---------------------------------------------------------- lock-ins -- */

function stamp(entry, order, revealed, escape, avatarView, fresh) {
  // A Danger pass (Spin the Wheel) is marked "passed" only after the reveal, like every other verdict.
  const verdict = revealed ? entry.won ? 'won' : entry.passed ? 'passed' : 'miss' : '';
  return `<span class="lock-stamp${fresh ? ' is-fresh' : ''}" data-player="${escape(entry.id)}"${verdict ? ` data-verdict="${verdict}"` : ''} style="--order:${order}">`
    + `${avatarView(entry, escape)}<i class="lock-verdict">${verdict === 'won' ? '✓' : verdict === 'miss' ? '✕' : verdict === 'passed' ? '–' : ''}</i></span>`;
}

const more = s => (s.lockCount ?? s.lockIns.length) > s.lockIns.length
  ? `<span class="lock-more">+${(s.lockCount - s.lockIns.length).toLocaleString()}</span>` : '';

/** The TV's row of the most recent locked-in faces. The count beside it is announced; this is visual. */
export function lockRail(s, escape, avatarView) {
  if (!Array.isArray(s.lockIns)) return '';
  const revealed = s.phase === 'reveal';
  return `<div class="lock-rail" data-lock-rail aria-hidden="true"${revealed ? ' data-verdicts="hold"' : ''}>${s.lockIns
    .map((entry, order) => stamp(entry, order, revealed, escape, avatarView, false)).join('')}${more(s)}</div>`;
}

/** Everyone who was right, standing on the winning podium (TV reveal). The names behind the faces are read out below it. */
export function stageCrowd(s, escape, avatarView, limit = 5) {
  const right = (s.lockIns ?? []).filter(entry => entry.won);
  return crowd(right, Math.max(s.lockRight ?? right.length, right.length), escape, avatarView, limit);
}

/** Knockout's answers page: everyone stands on the answer they picked, right or wrong. */
export const pickCrowd = (pick, escape, avatarView, limit = 5) => pick ? crowd(pick.people, pick.count, escape, avatarView, limit) : '';

function crowd(people, count, escape, avatarView, limit) {
  if (!people.length) return '';
  const extra = count - Math.min(people.length, limit);
  return `<span class="stage-crowd" aria-hidden="true">${people.slice(0, limit).map((entry, order) =>
    `<span class="stage-man" style="--order:${order}">${avatarView(entry, escape)}</span>`).join('')}${extra > 0 ? `<b class="stage-more">+${extra.toLocaleString()}</b>` : ''}</span>`;
}

/** Show the newest faces; only the ones that just arrived land with a bounce. */
export function updateLockRail(root, s, escape, avatarView) {
  const rail = root.querySelector('[data-lock-rail]');
  if (!rail || s.phase !== 'question' || !Array.isArray(s.lockIns)) return;
  const shown = new Set([...rail.querySelectorAll('.lock-stamp')].map(child => child.dataset.player));
  if (s.lockIns.length === shown.size && s.lockIns.every(entry => shown.has(entry.id))) {
    const chip = rail.querySelector('.lock-more');
    const next = more(s);
    if ((chip?.outerHTML ?? '') !== next) { chip?.remove(); rail.insertAdjacentHTML('beforeend', next); }
    return;
  }
  const fresh = !prefersReducedMotion();
  rail.innerHTML = s.lockIns.map((entry, order) => stamp(entry, order, false, escape, avatarView, fresh && !shown.has(entry.id))).join('') + more(s);
}

/** A small kick on the "3 of 6 answered" line whenever it changes. */
export function bumpCount(counter) {
  if (!counter || prefersReducedMotion()) return;
  counter.classList.remove('is-bumped');
  void counter.offsetWidth;
  counter.classList.add('is-bumped');
}

/* ----------------------------------------------------------- reveal -- */

const shuffle = items => items.map(item => [Math.random(), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item);

/**
 * Run the reveal on a freshly rendered screen. `enter` is true only on the
 * render that opened the reveal; later re-renders show the final state.
 */
export function stageReveal(root, s, { host, enter, onFlare, onDrop, onFinalTwo }) {
  const token = ++stageToken;
  const view = root.querySelector('.game');
  const rail = root.querySelector('[data-lock-rail]');
  const hold = enter ? holdFor(s) : 0;
  const live = () => token === stageToken && view?.isConnected;
  const after = (delay, step) => (delay ? setTimeout(() => { if (live()) step(); }, delay) : step());
  if (!hold) {
    // Nothing staged: the usual phase cue and confetti have already played.
    if (rail) rail.dataset.verdicts = 'on';
    return 0;
  }
  if (host) {
    const answers = view.querySelector('.question-panel .answers');
    const correct = answers?.querySelector('.answer.correct');
    if (!answers || !correct) { if (rail) rail.dataset.verdicts = 'on'; onFlare?.(); return 0; }
    // Hold back the highlight: without `.correct` nothing is dimmed or ringed yet.
    correct.classList.remove('correct');
    answers.dataset.stage = 'drumroll';
    const wrong = shuffle([...answers.querySelectorAll('.answer')].filter(button => button !== correct));
    wrong.slice(0, -1).forEach((button, order) => after(outAt(order), () => { button.classList.add('is-out'); onDrop?.(); }));
    after(hold - FINAL_TWO, () => onFinalTwo?.());
    after(hold, () => {
      answers.dataset.stage = 'flare';
      answers.querySelectorAll('.is-out').forEach(button => button.classList.remove('is-out'));
      correct.classList.add('correct', 'is-flare');
      onFlare?.();
    });
  } else {
    // Phones: same beat, then the verdict lands with its points.
    view.dataset.verdictHold = '';
    const correct = view.querySelector('.answers .answer.correct');
    correct?.classList.remove('correct');
    const result = view.dataset.result;
    view.dataset.result = '';
    after(hold, () => {
      delete view.dataset.verdictHold;
      correct?.classList.add('correct', 'is-flare');
      view.dataset.result = result;
      onFlare?.(result);
    });
  }
  if (rail) after(hold + 250, () => { rail.dataset.verdicts = 'on'; });
  return hold;
}

/* ----------------------------------------------------------- clock -- */

/** Heat the clock as time runs down; heartbeat and red edges in the last five seconds. */
export function clockTension(view, { fraction, remaining, paused, live }) {
  if (!view) return false;
  const final = live && !paused && remaining > 0 && remaining < 5000;
  view.style.setProperty('--tension', live ? (1 - fraction).toFixed(3) : '0');
  view.toggleAttribute('data-final-seconds', final);
  if (final && view.classList.contains('host-screen') && !view.querySelector('.tension-vignette'))
    view.insertAdjacentHTML('beforeend', '<div class="tension-vignette" aria-hidden="true"></div>');
  return final;
}

/* -------------------------------------------------------- reactions -- */

/**
 * Which host reaction (if any) fits this moment on the TV. Uses only what the
 * TV already shows: who was right, lives and streaks. Never names a player.
 */
export function reactionFor(s) {
  if (s.phase === 'question') {
    if (s.mode === 'knockout') return s.decider ? 'decider' : s.levelUp ? 'levelup' : undefined;
    // Knockout has no fixed last question: it runs until one player is left.
    if (s.mode !== 'knockout' && s.total >= 3 && s.index === s.total - 1) return 'final';
    if (s.total >= 6 && s.index === Math.ceil(s.total / 2)) return 'halfway';
    return undefined;
  }
  // Knockout calls a knockout while the hearts are up; the answers page after it has its own calls.
  if (s.phase === 'hearts') return s.hearts?.outNowCount ? s.quickWin ? 'firstround' : 'knockedout' : undefined;
  if (s.phase !== 'reveal' || !Array.isArray(s.lockIns)) return undefined;
  // Totals come from the server; the list itself only holds recent faces.
  const answered = s.lockCount ?? s.lockIns.length;
  const right = s.lockRight ?? s.lockIns.filter(entry => entry.won).length;
  // Spin the Wheel's Danger (6 December 2026): a guess there can cost points, so "a guess costs nothing" is not
  // said; and when anyone passed, "a clean sweep of wrong answers" or "it fooled the lot of you" would not be
  // true either. Those rounds have no call (the TV's Danger summary says what happened).
  const danger = s.mode === 'wheel' && s.twist?.twist === 'danger';
  if (!answered) return danger ? undefined : 'noanswers';
  if (!right) return danger && s.twist?.result?.passed ? undefined : 'nobody';
  if (answered >= 2 && right === answered) return 'everybody';
  if (answered >= 3 && right === 1) return 'onlyone';
  if (s.players?.some(player => player.streak === 3)) return 'streak';
  return undefined;
}
