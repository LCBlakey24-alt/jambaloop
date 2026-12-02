// Phase motion: every game's own transition signature, the TV's short wipe
// between phases, the round card and lobby arrivals. It extends the existing
// motion system (screen-transitions.js marks incoming content, show-sting.js
// plays the title intro) and follows the same rules:
//  - decorative only: aria-hidden, pointer-events:none, never a parent of
//    game content, so nothing is hidden, made inert or delayed;
//  - transform and opacity only, short enough for a Fire TV stick;
//  - driven by the room's phase identity, never by presence, counts, clocks,
//    receipts or a stream reconnect, and silent on the first paint of a
//    restored room;
//  - phones get no wipe or round card at all; reduced motion gets none either.
import {identityVariables} from './game-identities.js';

/**
 * One signature per game. `wipe` names that game's own TV wipe shape (drawn in
 * its palette by phase-motion.css); `enter` is how its incoming content
 * settles on the TV: [x px, y px, scale, rotate deg]. `motif` says what the
 * shape is meant to be, for the motion record and the tests.
 */
export const signatures = Object.freeze({
  classic:       {wipe:'bars',     enter:[0, 10, 1, 0],       motif:'Three gold studio bars sweep across'},
  wheel:         {wipe:'spin',     enter:[0, 6, 1, 1.2],      motif:'A carnival wheel wedge turns through'},
  board:         {wipe:'hop',      enter:[0, -10, 1, 0],      motif:'Board squares hop along the bottom edge'},
  dice:          {wipe:'tumble',   enter:[0, 4, .97, 0],      motif:'Two deco dice tumble across'},
  knockout:      {wipe:'slam',     enter:[0, 0, 1.035, 0],    motif:'Ring ropes slam in from top and bottom'},
  punchline:     {wipe:'burst',    enter:[0, 4, .95, -1],     motif:'A comic-strip burst pops'},
  cards:         {wipe:'fan',      enter:[14, 0, 1, 1],       motif:'Three parlour cards fan across'},
  tracks:        {wipe:'rails',    enter:[-12, 0, 1, 0],      motif:'Two rails slide past each other'},
  bluff:         {wipe:'file',     enter:[0, -8, 1, 0],       motif:'A case file drops from the top'},
  bloodmoon:     {wipe:'eclipse',  enter:[0, 0, 1.012, 0],    motif:'The moon crosses the screen'},
  potato:        {wipe:'heat',     enter:[0, 12, 1, 0],       motif:'Heat rises from the bottom'},
  quizrace:      {wipe:'streaks',  enter:[16, 0, 1, 0],       motif:'Neon speed streaks fly right to left'},
  showdown:      {wipe:'clash',    enter:[0, 0, .98, 0],      motif:'Two team colours meet in the middle'},
  samepage:      {wipe:'ripple',   enter:[0, 4, .97, 0],      motif:'Lagoon ripples spread from the centre'},
  spotlight:     {wipe:'iris',     enter:[0, 0, 1.02, 0],     motif:'A theatre spotlight opens'},
  brain:         {wipe:'rungs',    enter:[0, 12, 1, 0],       motif:'Neon ladder rungs climb'},
  topanswers:    {wipe:'columns',  enter:[0, 8, 1, 0],        motif:'Survey bars rise and settle'},
  rare:          {wipe:'gem',      enter:[0, 0, .96, 0],      motif:'A cut gem turns in the middle'},
  soclose:       {wipe:'ruler',    enter:[-10, 0, 1, 0],      motif:'A measuring rule slides across'},
  wayoff:        {wipe:'target',   enter:[0, 0, 1.03, 0],     motif:'Target rings close on the centre'},
  catchup:       {wipe:'lanes',    enter:[14, 0, 1, 0],       motif:'Two running lanes pass in opposite directions'},
  shade:         {wipe:'swatches', enter:[0, 6, 1, 0],        motif:'A row of colour swatches flips up'},
  dontlook:      {wipe:'turn',     enter:[-14, 0, 1, 0],      motif:'A panel turns its back and round again'},
  sketch:        {wipe:'stroke',   enter:[0, 4, 1, -.6],      motif:'A pen stroke is drawn across'},
  moreless:      {wipe:'seesaw',   enter:[10, 0, 1, 0],       motif:'A balance beam tips'},
  gridgambit:    {wipe:'grid',     enter:[0, 0, .97, 0],      motif:'Brass grid squares light in turn'},
  debate:        {wipe:'lecterns', enter:[0, 6, 1, 0],        motif:'Two lecterns rise on either side'},
  bank:          {wipe:'deal',     enter:[0, 5, 1, 0],        motif:'One card is dealt across the table'},
  relicriot:     {wipe:'blades',   enter:[0, 0, 1.02, 0],     motif:'Two blades cross'},
  colourcircuit: {wipe:'circuit',  enter:[0, 4, 1, .8],       motif:'Four colours chase round the table'},
});

export const signatureOf = mode => Object.hasOwn(signatures, mode) ? signatures[mode] : signatures.classic;

/** What sort of moment a phase is. Each kind has its own entrance. */
export function phaseKind(phase = '') {
  if (phase === 'lobby' || phase === 'waiting') return 'lobby';
  if (phase === 'finished') return 'results';
  if (phase === 'score-break' || phase === 'race-standings') return 'scores';
  if (/(reveal|result|verdict|dawn|placed|break)$/.test(phase)) return 'reveal';
  if (/(ready|rolling|countdown|roles)$/.test(phase)) return 'stage';
  return 'prompt';
}

// The first phase of a round. Mirrors show-sting.js, plus the newer shows.
const roundStarts = ['moreless-vote', 'debate-first', 'question', 'ready', 'spotlight-ready', 'brain-question',
  'top-poll', 'rare-write', 'party-write', 'party-build', 'sketch-draw', 'shade-clue', 'look-ready', 'catch-ready'];
// These count something other than rounds: levels, turns, laps or nights.
const noRoundCard = ['knockout', 'board', 'bank', 'relicriot', 'colourcircuit', 'quizrace', 'potato', 'bloodmoon', 'gridgambit'];

/** The few fields a beat depends on. Deliberately no revision, presence, counts, scores or clocks. */
export const beatMoment = (s, {replaying = false} = {}) => s
  ? {code:s.code, game:s.game, index:s.index, phase:s.phase, paused:Boolean(s.pausedAt), replaying:Boolean(replaying)} : undefined;

/**
 * Pure: the TV beat (wipe and optional round card) owed for moving from the
 * last rendered moment to state `s`. Null means "no beat": phones, the first
 * paint after a refresh or reconnect, presence and count updates, pauses,
 * the lobby, and any change the title or final-round sting already covers.
 */
export function phaseBeat(previous, s, {host = false, sting = null, replaying = false} = {}) {
  if (!host || !previous || !s || previous.code !== s.code) return null;
  if (previous.game === s.game && previous.phase === s.phase && previous.index === s.index) return null;
  if (previous.paused || s.pausedAt || previous.replaying || replaying) return null;
  if (sting) return null;
  const kind = phaseKind(s.phase);
  if (kind === 'lobby') return null;
  const newRound = previous.game === s.game && s.index > previous.index && s.total > 1
    && roundStarts.includes(s.phase) && !noRoundCard.includes(s.mode);
  const round = newRound ? {number:s.index + 1, total:s.total,
    label:['question', 'ready'].includes(s.phase) ? 'Question' : 'Round'} : null;
  return {kind, round, wipe:signatureOf(s.mode).wipe, mode:s.mode};
}

const escape = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
export const WIPE_MS = 680;
export const ROUND_CARD_MS = 1500;

export function beatView(plan) {
  const round = plan.round ? `<b class="phase-round"><span>${escape(plan.round.label)} ${plan.round.number}</span><small>of ${plan.round.total}</small></b>` : '';
  return `<div class="phase-wipe" data-wipe="${escape(plan.wipe)}" data-mode="${escape(plan.mode)}" data-kind="${plan.kind}"${plan.round ? ' data-round' : ''} style="${identityVariables(plan.mode)}" aria-hidden="true">`
    + `<span class="phase-wipe-shape">${'<i></i>'.repeat(6)}</span>${round}</div>`;
}

/**
 * Remembers the last rendered moment and plays at most one beat per real
 * phase change. `update` is called on every render; almost all calls return
 * null and touch nothing.
 */
export function createPhaseBeats({doc = typeof document === 'undefined' ? null : document,
  now = () => performance.now(), minGap = 450} = {}) {
  let previous;
  let lastPlayed = -Infinity;
  let timer;
  function clear() {
    clearTimeout(timer);
    doc?.querySelector('.phase-wipe')?.remove();
  }
  return {
    update(s, {host = false, sting = null, replaying = false, reducedMotion = false} = {}) {
      const plan = phaseBeat(previous, s, {host, sting, replaying});
      const moved = !previous || previous.code !== s.code || previous.game !== s.game
        || previous.phase !== s.phase || previous.index !== s.index;
      previous = beatMoment(s, {replaying});
      // A new phase always retires the old beat, even when it earns none of its own.
      if (moved) clear();
      if (!plan || reducedMotion || !doc?.body) return null;
      // Two phase changes in quick succession: the second is seen, not decorated.
      if (now() - lastPlayed < minGap) return null;
      lastPlayed = now();
      const holder = doc.createElement('div');
      holder.innerHTML = beatView(plan);
      const beat = holder.firstElementChild;
      doc.body.append(beat);
      const remove = () => beat.remove();
      beat.addEventListener('animationend', event => { if (event.target === beat) remove(); });
      timer = setTimeout(remove, (plan.round ? ROUND_CARD_MS : WIPE_MS) + 150);
      return plan;
    },
    /** Leaving the room: forget it, so coming back never plays a beat. */
    reset() { previous = undefined; clear(); },
  };
}

/* ------------------------------------------------------ lobby arrivals -- */

export const ARRIVAL_MS = 450;

/**
 * Lobby faces pop in once, when that player actually joins. The lobby is
 * redrawn on every presence update, so the pop is keyed on the player and
 * continues (never restarts) on a redraw inside its 450ms.
 */
export function createArrivals({now = () => performance.now()} = {}) {
  let room;
  const seen = new Map();
  return {
    /** Returns the indexes (into state.players) that are mid-arrival, with elapsed ms. */
    arriving(state) {
      const players = state?.players ?? [];
      const key = state ? state.code + '/' + state.game : undefined;
      const first = key !== room;
      if (first) { room = key; seen.clear(); }
      const at = now();
      const fresh = [];
      players.forEach((player, index) => {
        if (!seen.has(player.id)) seen.set(player.id, first ? -Infinity : at);
        const elapsed = at - seen.get(player.id);
        if (elapsed < ARRIVAL_MS) fresh.push({index, elapsed});
      });
      return fresh;
    },
    mark(root, state, {reducedMotion = false} = {}) {
      const fresh = this.arriving(state);
      if (reducedMotion || state?.phase !== 'lobby' || !fresh.length || !root) return 0;
      let marked = 0;
      for (const list of root.querySelectorAll('.game[data-phase="lobby"] ul.players')) {
        const faces = [...list.children].filter(item => !item.classList.contains('players-more'));
        for (const {index, elapsed} of fresh) {
          const face = faces[index];
          if (!face) continue;
          face.style.setProperty('--arrived-elapsed', `${-Math.round(elapsed)}ms`);
          face.setAttribute('data-arrived', '');
          marked++;
        }
      }
      return marked;
    },
    reset() { room = undefined; seen.clear(); },
  };
}
