// Incoming content only: never retain a picture or a copy of the previous
// screen. Private briefs and answers leave the DOM as soon as the view changes.
import {prefersReducedMotion} from './motion.js';

/** Stable presentation identity, deliberately independent of room revision,
 * presence, answer counts, scores, clocks and unsubmitted phone drafts. */
export function gameScreenKey(state, {host = false, replaying = false} = {}) {
  const s = state;
  const party = s.party;
  const bank = s.bank;
  const table = s.cardTable;
  const own = !host && s.race?.own;
  return JSON.stringify([
    'game', s.code, s.game, s.mode, s.phase, table ? null : s.index, Boolean(s.pausedAt),
    s.questionVersion ?? 0,
    s.question?.id ?? s.question?.historyId ?? null,
    s.picker ? [Boolean(s.gathering), s.picker.mode] : null,
    bank ? [bank.gameId, bank.turnId, bank.phase, bank.currentCard?.id] : null,
    // Retained hands and table seats have their own small card/turn animations.
    // Never sweep the whole stage away for a draw, selection or next turn.
    table ? [table.gameId, table.phase] : null,
    // The TV track has its own continuous motion. Only a phone's own question
    // or feedback is a new screen; a rival's speed/answer is not.
    own ? [own.question?.id ?? null, own.question ? null : own.feedback?.at ?? null] : null,
    s.league?.round ?? null, replaying ? s.raceReplay?.id : null,
    party ? [party.type, party.id, party.night,
      s.mode === 'potato' ? (!host ? [party.holder?.id, party.holding ? party.step : null] : null) : party.type === 'fork' ? [party.step, party.showing ?? null] : party.step,
      // Only the TV changes entry while a spotlight is browsed. Phones retain
      // the same full ballot. All screens follow actual released results.
      s.mode === 'punchline' ? [host ? Boolean(party.show?.enabled) : null, host ? Boolean(party.show?.gallery) : null,
        host ? party.show?.focus ?? null : null, party.show?.revealed ?? null] : null,
    ] : null,
  ]);
}

export function homeScreenKey({tab = 'games', view = 'tiles', selected, group, page, categoryGroup, carouselIndex} = {}) {
  return JSON.stringify(['home', tab, ...(tab === 'topics' ? [categoryGroup] : [view, selected, group, page, carouselIndex])]);
}

const protectedSurface = 'canvas, #board-stage, .wheel-frame, .dash-lanes, .dash-near, .sketch-frame';

function gameTargets(root, state, {host = false} = {}) {
  const game = root.querySelector('.game');
  if (!game) return [];
  const find = selector => [...game.querySelectorAll(selector)];
  if (state.pausedAt) return find('.round-break, .race-phone-intro');
  if (state.picker && state.phase === 'lobby') return find(state.gathering
    ? '.gather-join, .gather-room > .eyebrow, .gather-phone'
    : '.picker-info, .picker-phone-copy');

  // Keep the established quiz answer deal, drum-roll and correct-answer flare.
  // A Board "new question" power changes questionVersion without phase-enter,
  // so that one gets the same short entrance as the other newly dealt content.
  if (state.question && ['question', 'reveal'].includes(state.phase)) {
    return game.classList.contains('phase-enter') ? [] : find('.question-panel');
  }
  if (state.bank) return find(state.phase === 'finished'
    ? '.bank-finale-heading, .bank-personal-finish'
    : '.bank-card, .bank-headline, .bank-phone-cardline > div');
  if (state.cardTable) return find(state.phase === 'finished' ? '.ct-finale-title' : '.ct-stage-heading');
  // The symbol and the grid, not the wrapper round them: a phone lays that out with display:contents, so it cannot move.
  if (state.mode === 'quizrace' && state.race) return host ? []
    : find('.race-question > .race-symbol-target, .race-question > .race-symbol-grid, .race-phone-intro, .race-phone-finish > h1, .race-personal-finish');
  if (state.mode === 'potato' && state.phase === 'party-potato') return find(host
    ? '.potato-circle-stage > .eyebrow'
    : state.party?.holding ? '.potato-question' : '.potato-panel > h1, .party-holder');
  if (state.mode === 'sketch') return find('.sketch-head, .sketch-reveal, .sketch-end');

  // A game panel is a content surface, not the page/chrome. Pick the first
  // visible main panel; never animate the Game Night footer or a power tray.
  if (state.phase === 'lobby' && game.classList.contains('is-ready-tv')) return find('.ready-tv > header');
  const panels = find('.game-panel:not(.power-bar):not(.round-leaders):not(.lobby-guide)');
  const main = panels.find(panel => panel.getClientRects().length && !panel.closest('[hidden]'));
  if (!main) return find('.game > h1');
  if (main.querySelector(protectedSurface)) {
    return [...main.querySelectorAll(':scope > header, :scope > h1, :scope > h2, .turn-copy, .roll-recap')];
  }
  return [main];
}

/** The controller only marks existing nodes. It never changes focus, input
 * values, scroll, disabled state, canvas ownership or the timing of an action. */
export function createScreenTransitions({
  reducedMotion = prefersReducedMotion,
  mediaQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null,
  styleOf = element => getComputedStyle(element),
  now = () => performance.now(),
} = {}) {
  let previousKey;
  let started = 0;
  let cycle = 0;
  const running = new Map();

  function finish(element) {
    const handler = running.get(element);
    if (!handler) return;
    element.removeEventListener('animationend', handler);
    element.removeEventListener('animationcancel', handler);
    // A CSS animation paused through the Web Animations API can outlive its
    // CSS rule. Explicitly cancel our entrances when reduced motion stops them.
    for (const animation of element.getAnimations?.() ?? []) {
      if (animation.animationName?.startsWith('screen-')) animation.cancel();
    }
    element.removeAttribute('data-screen-enter');
    element.removeAttribute('data-screen-cycle');
    element.style.removeProperty('--screen-elapsed');
    // Keep the owned surface marker on this DOM node. Removing it would restart
    // the older generic panel entrance after our short entrance has finished.
    running.delete(element);
  }
  function stop() {
    for (const element of running.keys()) finish(element);
  }
  function preferenceChanged() {
    if (reducedMotion() || mediaQuery?.matches) stop();
  }
  mediaQuery?.addEventListener?.('change', preferenceChanged);

  function arrive(root, key, candidates, kind = 'content') {
    const changed = key !== previousKey;
    const replaced = [...running.keys()].some(element => !element.isConnected);
    // A fast SSE update and its HTTP acknowledgement can replace a new card
    // before the browser paints it. Continue the SAME entrance at its elapsed
    // position on the replacement node; never restart its clock or keep old DOM.
    for (const element of running.keys()) if (!element.isConnected) finish(element);
    if (changed) {
      previousKey = key;
      stop();
      started = now();
      cycle++;
    } else if (!replaced) return 0;
    if (reducedMotion() || mediaQuery?.matches) return 0;
    const elapsed = changed ? 0 : Math.max(0, now() - started);
    if (elapsed >= 300) return 0;
    const selected = (typeof candidates === 'function' ? candidates() : candidates).filter(element =>
      element.isConnected && element.getClientRects().length && !element.closest('[hidden]') &&
      !element.matches(protectedSurface) && !element.querySelector(protectedSurface));
    const targets = selected.filter(element => !selected.some(parent => parent !== element && parent.contains(element)));
    let entered = 0;
    for (const element of targets) {
      const entrance = element.matches('.bank-card') ? 'card' : kind;
      const duration = entrance === 'card' ? 240 : entrance === 'navigation' ? 300 : 260;
      if (running.has(element) || elapsed >= duration) continue;
      // Replace only the old broad panel-swing on this content's ancestors.
      // Dedicated answer, wheel, dice, drawing and race animations are retained.
      for (let parent = element; parent && parent !== root; parent = parent.parentElement) {
        if (styleOf(parent).animationName?.split(',').some(name => name.trim() === 'panel-swing')) {
          parent.setAttribute('data-screen-motion', 'surface');
        }
      }
      element.setAttribute('data-screen-motion', 'content');
      element.style.setProperty('--screen-elapsed', `${-elapsed}ms`);
      element.setAttribute('data-screen-cycle', String(cycle));
      element.setAttribute('data-screen-enter', entrance);
      const done = event => {
        if (event.target === element && event.animationName?.startsWith('screen-')) finish(element);
      };
      running.set(element, done);
      element.addEventListener('animationend', done);
      element.addEventListener('animationcancel', done);
      entered++;
    }
    return entered;
  }

  return {
    game(root, state, options = {}) {
      return arrive(root, gameScreenKey(state, options), () => gameTargets(root, state, options));
    },
    home(root, options = {}) {
      const selector = options.tab === 'topics' ? '#category-list'
        : options.view === 'preview' ? '#game-preview .preview-copy'
          : options.view === 'carousel' ? '#game-carousel .carousel-info' : '#mode-list';
      const target = root.querySelector(selector);
      // showHomeTab runs before the initial catalogue has been filled.
      if (!target?.childElementCount || target.closest('[hidden]')) return 0;
      return arrive(root, homeScreenKey(options), [target], 'navigation');
    },
    dispose() {
      stop();
      mediaQuery?.removeEventListener?.('change', preferenceChanged);
    },
  };
}
