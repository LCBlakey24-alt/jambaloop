// Pinfall Party views: the TV alley and scorecard, and the phone's aim and power meters.
//
// Nothing here decides an outcome. The phone reads its two meters from its own clock at the moment Stop is
// pressed and sends {throwId, aim, power, style}; the server applies the start spot and perfect zone, rolls the
// ball once and publishes the pins. The TV re-runs the same deterministic simulation (public/strike-sim.js) only
// to animate it, and always comes to rest on the pins the server stored.
import {face} from './player-face.js';
import {replayButtons} from './game-night.js';
import {frameAt, laneFor, LANE, simulate, TICKS_PER_SECOND} from './strike-sim.js';
import {aimAt, aimTarget, pickAims, pickPower, powerAt, round3, spotName, strikeStyleIds, strikeStyles, zoneFor} from './strike-meters.js';

const STYLE_NAMES = {standard: 'Standard', pro: 'Pro', steady: 'Steady', pick: 'Pick'};
const STYLE_HELP = {
  standard: 'Swinging arrow, sliding power bar.',
  pro: 'Faster bar, narrower zone.',
  steady: 'Half speed, wider zone.',
  pick: 'Choose an arrow and a power.',
};
export const BALL_COLOURS = Object.freeze(['#ff8a4c', '#5fe0ff', '#ffd23f', '#c77dff', '#7bf1a8', '#ff5d8f', '#f4f1de', '#4d96ff']);
const REPLAY_MS = 3000;
const REPLAY_RATE = 0.35;
const STORE_KEY = 'strike-throw';
const STYLE_KEY = 'strike-style';

const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const nowMs = () => globalThis.performance?.now?.() ?? Date.now();

// ---------------------------------------------------------------------------------------------------------------
// Per-viewer conveniences. Storage can be missing or throw (private windows, previews); play never depends on it.
function readStore(key, storage = 'sessionStorage') {
  try { return JSON.parse(globalThis[storage]?.getItem(key) ?? 'null'); } catch { return null; }
}
function writeStore(key, value, storage = 'sessionStorage') {
  try { if (value === null) globalThis[storage]?.removeItem(key); else globalThis[storage]?.setItem(key, JSON.stringify(value)); } catch { /* not available */ }
}
const preferredStyle = () => {
  const stored = readStore(STYLE_KEY, 'localStorage');
  return strikeStyleIds.includes(stored) ? stored : 'standard';
};

// ---------------------------------------------------------------------------------------------------------------
// The phone's throw in progress. Module state, so a re-render (presence, another phone joining) never resets the
// swinging arrow: the meters are pure functions of time since they started.
let run;
let context = {};
let lastPointer = -Infinity;
let meterFrame = 0;
let wakeTimer;

function runFor(strike, state) {
  const active = strike?.active;
  if (!active?.throwId || strike.phase !== 'aim' || active.id !== state.player?.id) return undefined;
  if (run?.throwId === active.throwId) return run;
  const saved = readStore(STORE_KEY);
  const locked = active.lockedStyle;
  const style = locked ?? (saved?.throwId === active.throwId && strikeStyleIds.includes(saved.style) ? saved.style : preferredStyle());
  run = {throwId: active.throwId, game: state.game, style, step: 'aim', aimStart: nowMs(), aim: undefined,
    powerStart: 0, pickAim: undefined, error: '', zoneCentre: active.zoneCentre, spot: active.spot, tries: 0};
  // A refresh after the arrow was stopped keeps that aim; the power bar starts again.
  if (saved?.throwId === active.throwId && typeof saved.aim === 'number' && style !== 'pick') {
    run.aim = saved.aim; run.step = 'power'; run.powerStart = nowMs();
  }
  if (style === 'pick') run.step = 'pick';
  return run;
}

function saveRun() {
  if (!run) return;
  writeStore(STORE_KEY, {throwId: run.throwId, style: run.style, aim: run.step === 'power' || run.step === 'sending' ? run.aim : undefined});
}

function restartRun(style = run?.style) {
  if (!run) return;
  run.style = style;
  run.step = style === 'pick' ? 'pick' : 'aim';
  run.aim = undefined;
  run.pickAim = undefined;
  run.aimStart = nowMs();
  saveRun();
}

async function sendRun(power) {
  if (!run || run.step === 'sending') return;
  const thrown = run;
  thrown.power = round3(power);
  thrown.step = 'sending';
  thrown.error = '';
  saveRun();
  context.rerender?.();
  const body = {game: thrown.game, throwId: thrown.throwId, aim: thrown.aim, power: thrown.power, style: thrown.style};
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await context.send('/strike', body);
      if (run === thrown) { thrown.step = 'sent'; writeStore(STORE_KEY, null); }
      context.refresh?.();
      return;
    } catch (error) {
      // A rejected throw is final (wrong turn, stale ball): show it and start the meters again if still ours.
      // A lost connection retries the very same throwId, which the server answers from its stored result.
      if (error?.status) {
        if (run === thrown) {
          thrown.error = error.message;
          thrown.step = thrown.style === 'pick' ? 'pick' : 'aim';
          thrown.aim = undefined;
          thrown.aimStart = nowMs();
          saveRun();
        }
        context.refresh?.();
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
  if (run === thrown) { thrown.step = 'power'; thrown.error = 'Could not reach the room. Tap Stop to send again.'; }
  context.rerender?.();
}

/** A Stop press, timed by the event's own timestamp (the phone's monotonic clock). */
function stopPressed(timeStamp) {
  if (!run) return;
  const at = Number.isFinite(timeStamp) && timeStamp > 0 ? timeStamp : nowMs();
  if (run.step === 'aim') {
    run.aim = aimAt(Math.max(0, at - run.aimStart), run.style);
    run.step = 'power';
    run.powerStart = at;
    run.error = '';
    saveRun();
    context.rerender?.();
  } else if (run.step === 'power') {
    if (run.power !== undefined && run.error) return sendRun(run.power); // resend after a lost connection
    sendRun(powerAt(Math.max(0, at - run.powerStart), run.style));
  }
}

if (typeof document !== 'undefined') {
  // Pointer presses are timed on pointerdown: the moment the thumb lands, not when it lifts.
  document.addEventListener('pointerdown', event => {
    const button = event.target.closest?.('[data-strike-stop]');
    if (!button || button.disabled || event.button > 0) return;
    lastPointer = nowMs();
    event.preventDefault();
    stopPressed(event.timeStamp);
  }, {capture: true});
}

/** Click handling from app.js (keyboard, D-pad, and the non-timed choices). */
export function strikeAction(button, event) {
  const action = button.dataset.action;
  if (action === 'strike-stop') {
    if (nowMs() - lastPointer < 700) return true; // already handled on pointerdown
    stopPressed(event?.timeStamp);
    return true;
  }
  if (action === 'strike-style' && run && run.step !== 'sending') {
    const style = button.dataset.strikeStyle;
    if (!strikeStyleIds.includes(style)) return true;
    writeStore(STYLE_KEY, style, 'localStorage');
    restartRun(style);
    context.rerender?.();
    return true;
  }
  if (action === 'strike-pick-aim' && run?.step === 'pick') {
    run.pickAim = Number(button.dataset.aim);
    context.rerender?.();
    return true;
  }
  if (action === 'strike-pick-power' && run?.step === 'pick' && pickAims.includes(run.pickAim)) {
    run.aim = run.pickAim;
    sendRun(pickPower(zoneFor(run.zoneCentre, 'pick'), button.dataset.power));
    return true;
  }
  return false;
}

function animateMeters() {
  meterFrame = 0;
  const root = document.querySelector('[data-strike-meter]');
  if (!root || !run || !['aim', 'power'].includes(run.step)) return;
  const now = nowMs();
  if (run.step === 'aim') {
    const aim = aimAt(now - run.aimStart, run.style);
    const line = root.querySelector('[data-strike-aim-line]');
    if (line) line.setAttribute('x2', String(laneX(aimTarget(run.spot, aim))));
    const tip = root.querySelector('[data-strike-aim-tip]');
    if (tip) tip.setAttribute('cx', String(laneX(aimTarget(run.spot, aim))));
  } else {
    const power = powerAt(now - run.powerStart, run.style);
    const marker = root.querySelector('[data-strike-power-marker]');
    if (marker) marker.style.setProperty('--power', String(power));
  }
  meterFrame = requestAnimationFrame(animateMeters);
}

// ---------------------------------------------------------------------------------------------------------------
// Drawing helpers shared by the phone's lane picture and the TV's flat lane.
const PHONE_W = 120;
const laneX = x => PHONE_W / 2 + x / (LANE.halfWidth + LANE.gutterWidth) * (PHONE_W / 2 - 4);
const pinRowY = y => 26 + (y - LANE.headY) * 46;

function phoneLane(active, aimed) {
  const standing = new Set((active.pins ?? []).map(pin => pin.n));
  const pins = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => {
    const row = n === 1 ? 0 : n <= 3 ? 1 : n <= 6 ? 2 : 3;
    const first = [1, 2, 4, 7][row];
    const x = (n - first - row / 2) * LANE.spacing;
    const y = LANE.headY + row * LANE.rowGap;
    return `<circle class="${standing.has(n) ? 'pin-up' : 'pin-down'}" cx="${laneX(x).toFixed(1)}" cy="${(60 - pinRowY(y)).toFixed(1)}" r="4.2"/>`;
  }).join('');
  const half = laneX(LANE.halfWidth) - laneX(0);
  const spotX = laneX(active.spot);
  const target = aimed === undefined ? spotX : laneX(aimTarget(active.spot, aimed));
  const arrows = [-0.3, -0.15, 0, 0.15, 0.3].map(x => `<path class="lane-arrow" d="M${laneX(x).toFixed(1)} 150 l-3 6 h6z"/>`).join('');
  return `<svg class="strike-phone-lane" viewBox="0 0 ${PHONE_W} 230" role="img" aria-label="Your lane. Start spot ${safe(spotName(active.spot).toLowerCase())}. ${standing.size} ${standing.size === 1 ? 'pin' : 'pins'} standing.">
    <rect class="lane-gutter" x="2" y="0" width="${PHONE_W - 4}" height="230" rx="6"/>
    <rect class="lane-wood" x="${(PHONE_W / 2 - half).toFixed(1)}" y="0" width="${(half * 2).toFixed(1)}" height="230"/>
    ${arrows}<line class="lane-foul" x1="${(PHONE_W / 2 - half).toFixed(1)}" x2="${(PHONE_W / 2 + half).toFixed(1)}" y1="206" y2="206"/>
    <g class="lane-pins">${pins}</g>
    <line class="aim-line" data-strike-aim-line x1="${spotX.toFixed(1)}" y1="212" x2="${target.toFixed(1)}" y2="${(60 - pinRowY(LANE.headY)).toFixed(1)}"/>
    <circle class="aim-tip" data-strike-aim-tip cx="${target.toFixed(1)}" cy="${(60 - pinRowY(LANE.headY)).toFixed(1)}" r="3"/>
    <circle class="start-spot" cx="${spotX.toFixed(1)}" cy="214" r="7"/><text class="start-label" x="${spotX.toFixed(1)}" y="228">START</text>
  </svg>`;
}

const pinWord = count => `${count} ${count === 1 ? 'pin' : 'pins'}`;
export function pinSummary(last) {
  if (!last) return '';
  const left = last.left ?? [];
  if (last.call === 'strike') return 'Strike! All 10 pins down.';
  if (last.call === 'spare') return 'Spare! Every pin cleared.';
  if (last.call === 'gutter') return 'Gutter ball. No pins.';
  return `${pinWord(last.knocked)}${left.length ? `, ${left.length} left: ${left.join(', ')}` : ''}.`;
}
const CALLS = {strike: 'STRIKE!', spare: 'SPARE!', gutter: 'GUTTER', miss: 'MISSED', pins: ''};

// ---------------------------------------------------------------------------------------------------------------
// Playback: where the TV's animation is at a given server time. Shared by the flat lane and the 3D alley.
const sims = new Map();
/** The recorded run of the last throw (re-run locally, bit-identical to the server's). */
export function simFor(last) {
  if (!last) return undefined;
  if (sims.has(last.throwId)) return sims.get(last.throwId);
  const result = simulate({balls: [{id: last.id, ...last.launch}], pins: last.before, lane: laneFor(4), record: 2});
  const down = result.frames[0].pins.map(() => Infinity);
  for (const frame of result.frames) frame.pins.forEach((pin, index) => { if (pin[2] && down[index] === Infinity) down[index] = frame.t; });
  const near = result.frames.find(frame => frame.balls[0][1] >= LANE.headY - 1.4)?.t ?? Math.max(0, result.ticks - 200);
  const sim = {...result, down, replayFrom: near};
  if (sims.size > 6) sims.delete(sims.keys().next().value);
  sims.set(last.throwId, sim);
  return sim;
}

/**
 * {stage:'aim'|'live'|'replay'|'rest'|'idle', tick, sim, last}. The ball's run plays at real speed from the
 * server's roll time; a strike adds a slow replay of the impact; then the stored pins rest on the deck.
 */
export function playbackAt(strike, serverNow, {reduced = false} = {}) {
  if (!strike) return {stage: 'idle'};
  const last = strike.last;
  if (strike.phase === 'roll' && last) {
    const sim = simFor(last);
    const simMs = sim.ticks / TICKS_PER_SECOND * 1000;
    const elapsed = serverNow - last.rolledAt;
    if (reduced || elapsed >= simMs + (last.call === 'strike' ? REPLAY_MS : 0)) return {stage: 'rest', tick: sim.ticks, sim, last};
    if (elapsed < simMs) return {stage: 'live', tick: Math.max(0, elapsed) * TICKS_PER_SECOND / 1000, sim, last};
    const tick = Math.min(sim.ticks, sim.replayFrom + (elapsed - simMs) * TICKS_PER_SECOND / 1000 * REPLAY_RATE);
    return {stage: 'replay', tick, sim, last};
  }
  if (strike.phase === 'aim' && strike.active) return {stage: 'aim', active: strike.active};
  return last ? {stage: 'rest', tick: simFor(last).ticks, sim: simFor(last), last} : {stage: 'idle'};
}

/** The ball has reached the pins (or the pit): the call can be shown without spoiling the roll. */
export const callShown = (strike, serverNow, reduced = false) => {
  const play = playbackAt(strike, serverNow, {reduced});
  return play.stage === 'rest' || play.stage === 'replay';
};

// The TV's flat lane: a lane strip and a close view of the pin deck. Positions are filled in by the animation.
const FLAT = {laneX0: 30, laneX1: 1150, laneMid: 170, deckX: 1240, deckW: 300, deckH: 300};
const flatLaneX = y => FLAT.laneX0 + Math.min(1, y / LANE.headY) * (FLAT.laneX1 - FLAT.laneX0);
const flatLaneY = x => FLAT.laneMid + x / (LANE.halfWidth + LANE.gutterWidth) * 50;
// Pins and the ball that fly off the deck settle inside the drawn pit, never off the picture.
const deckX = x => Math.min(FLAT.deckX + FLAT.deckW - 16, Math.max(FLAT.deckX + 16, FLAT.deckX + FLAT.deckW / 2 + x * 190));
const deckY = y => Math.min(384, 40 + (y - (LANE.headY - 0.25)) * 190);

function flatLane(strike, colourOf) {
  const pins = (strike.phase === 'roll' && strike.last ? strike.last.before : strike.active?.pins ?? strike.last?.after?.filter(pin => !pin.down) ?? []);
  const colour = colourOf(strike.phase === 'roll' ? strike.last?.id : strike.active?.id);
  const arrows = [-0.3, -0.15, 0, 0.15, 0.3].map(x => `<path class="lane-arrow" d="M${flatLaneX(4.6) - 8} ${flatLaneY(x)} l16 -5 v10z"/>`).join('');
  return `<svg class="strike-flat" viewBox="0 0 1580 400" data-strike-flat aria-hidden="true">
    <rect class="lane-gutter" x="${FLAT.laneX0 - 10}" y="${FLAT.laneMid - 54}" width="${FLAT.laneX1 - FLAT.laneX0 + 20}" height="108" rx="10"/>
    <rect class="lane-wood" x="${FLAT.laneX0}" y="${flatLaneY(-LANE.halfWidth)}" width="${FLAT.laneX1 - FLAT.laneX0}" height="${flatLaneY(LANE.halfWidth) - flatLaneY(-LANE.halfWidth)}"/>
    ${arrows}<line class="lane-foul" x1="${FLAT.laneX0 + 4}" x2="${FLAT.laneX0 + 4}" y1="${flatLaneY(-LANE.halfWidth)}" y2="${flatLaneY(LANE.halfWidth)}"/>
    <circle class="flat-ball" data-flat-ball r="12" cx="${FLAT.laneX0 + 14}" cy="${flatLaneY(strike.active?.spot ?? 0)}" style="fill:${colour}"/>
    <rect class="deck-pit" x="${FLAT.deckX}" y="${FLAT.deckH + 20}" width="${FLAT.deckW}" height="${400 - FLAT.deckH - 22}" rx="12"/>
    <rect class="deck-bg" x="${FLAT.deckX}" y="0" width="${FLAT.deckW}" height="${FLAT.deckH + 40}" rx="18"/>
    <g data-flat-pins>${pins.map(pin => `<g class="flat-pin" data-n="${pin.n}" transform="translate(${deckX(pin.x).toFixed(1)} ${deckY(pin.y).toFixed(1)})"><circle r="15"/><text y="6">${pin.n}</text></g>`).join('')}</g>
    <circle class="flat-ball deck-ball" data-flat-deck-ball r="20" cx="-100" cy="-100" style="fill:${colour}"/>
  </svg>`;
}

function drawFlat(root, play) {
  const svg = root.querySelector('[data-strike-flat]');
  if (!svg) return;
  const ball = svg.querySelector('[data-flat-ball]');
  const deckBall = svg.querySelector('[data-flat-deck-ball]');
  if (play.stage === 'aim') {
    ball?.setAttribute('cx', String(FLAT.laneX0 + 14));
    ball?.setAttribute('cy', String(flatLaneY(play.active.spot)));
    return;
  }
  if (!play.sim) return;
  const final = play.stage === 'rest';
  const frame = final ? null : frameAt(play.sim.frames, play.tick);
  const [bx, by] = final ? [play.sim.balls[0].x, play.sim.balls[0].y] : frame.balls[0];
  ball?.setAttribute('cx', String(flatLaneX(by)));
  ball?.setAttribute('cy', String(flatLaneY(bx)));
  const onDeck = by >= LANE.headY - 0.6;
  deckBall?.setAttribute('cx', onDeck ? String(deckX(bx)) : '-100');
  deckBall?.setAttribute('cy', onDeck ? String(deckY(by)) : '-100');
  const pins = svg.querySelectorAll('.flat-pin');
  pins.forEach((element, index) => {
    // At rest the TV draws the server's stored pins, never only its own replay.
    const stored = final ? play.last.after.find(pin => String(pin.n) === element.dataset.n) : null;
    const [x, y, down] = stored ? [stored.x, stored.y, stored.down] : frame.pins[index] ?? [0, 0, 0];
    element.setAttribute('transform', `translate(${deckX(x).toFixed(1)} ${deckY(y).toFixed(1)})`);
    element.classList.toggle('down', Boolean(down));
  });
}

// ---------------------------------------------------------------------------------------------------------------
// The TV's animation loop, and the persistent 3D alley (loaded only on the TV, only with motion allowed).
let tvLoop = 0;
let alley;
let alleyLoading;
let alleyFailed;
let tvState;

function tvTick() {
  tvLoop = 0;
  const root = document.querySelector('.strike-stage.strike-tv');
  if (!root || !tvState?.strike) return;
  const reduced = reducedMotion();
  const serverNow = Date.now() + (tvState.offset ?? 0);
  const play = playbackAt(tvState.strike, serverNow, {reduced});
  drawFlat(root, play);
  alley?.draw(play, tvState.view);
  // Show the call once the ball reaches the pins.
  const call = root.querySelector('[data-strike-call]');
  if (call) call.hidden = !(play.stage === 'rest' || play.stage === 'replay');
  if (!reduced && (play.stage === 'live' || play.stage === 'replay' || alley)) tvLoop = requestAnimationFrame(tvTick);
}

/** Called by app.js after every render: mounts or re-attaches the 3D alley and keeps the animation going. */
export function strikeAfterRender(root, state, {host, offset = 0} = {}) {
  clearTimeout(wakeTimer);
  if (!state?.strike || state.mode !== 'strike') { disposeStrike(); return; }
  if (!host) {
    if (run && meterFrame === 0 && root.querySelector('[data-strike-meter]')) meterFrame = requestAnimationFrame(animateMeters);
    // The bowler's phone shows the result once the ball reaches the pins.
    const last = state.strike.last;
    if (state.strike.phase === 'roll' && last) {
      const simMs = last.ticks / TICKS_PER_SECOND * 1000;
      const wait = last.rolledAt + simMs - (Date.now() + offset);
      if (wait > 0) wakeTimer = setTimeout(() => context.rerender?.(), wait + 40);
    }
    return;
  }
  const colourOf = colourFor(state.strike);
  tvState = {strike: state.strike, offset, view: {colourOf, title: state.strike.active?.name ?? state.strike.last?.name ?? '',
    frame: state.strike.active?.frame ?? state.strike.last?.frame ?? 1, frames: state.strike.frames,
    cards: state.strike.cards, finished: state.strike.phase === 'finished'}};
  const stage = root.querySelector('[data-strike-alley]');
  const key = [state.code, state.game, state.strike.gameId].join('/');
  if (alley && (alley.key !== key || !stage)) { alley.dispose(); alley = undefined; }
  if (stage && !alley && !reducedMotion() && alleyLoading !== key && alleyFailed !== key) {
    alleyLoading = key;
    import('./strike-alley.js').then(module => {
      if (alleyLoading !== key) return;
      alleyLoading = undefined;
      const current = document.querySelector('[data-strike-alley]');
      if (!current || alley) return;
      alley = module.mountStrikeAlley({key});
      alley.attach(current);
      if (!tvLoop) tvLoop = requestAnimationFrame(tvTick);
    }).catch(() => {
      if (alleyLoading === key) { alleyLoading = undefined; alleyFailed = key; } // no WebGL: the flat lane stays
    });
  }
  alley?.attach(stage);
  if (!tvLoop) tvLoop = requestAnimationFrame(tvTick);
}

export function disposeStrike() {
  if (tvLoop) cancelAnimationFrame(tvLoop);
  tvLoop = 0;
  if (meterFrame) cancelAnimationFrame(meterFrame);
  meterFrame = 0;
  clearTimeout(wakeTimer);
  alley?.dispose();
  alley = undefined;
  alleyLoading = undefined;
  tvState = undefined;
}

const colourFor = strike => id => BALL_COLOURS[Math.max(0, strike.cards.findIndex(card => card.id === id)) % BALL_COLOURS.length];

// ---------------------------------------------------------------------------------------------------------------
// Scorecards.
function frameBoxes(frame, last) {
  const boxes = last ? 3 : 2;
  const marks = frame?.marks ?? [];
  const shown = !last && marks[0] === 'X' ? ['', 'X'] : marks;
  return Array.from({length: boxes}, (_, index) => `<span class="mark${shown[index] === 'X' ? ' strike' : shown[index] === '/' ? ' spare' : ''}">${safe(shown[index] ?? '')}</span>`).join('');
}

function frameScore(frame) {
  if (!frame) return '<span class="frame-total"></span>';
  // An unresolved strike or spare stays blank: its bonus balls have not been bowled yet.
  if (frame.pending) return '<span class="frame-total pending" aria-label="waiting for bonus balls">…</span>';
  return `<span class="frame-total">${frame.score ?? ''}</span>`;
}

function scorecard(strike, {compact = false, highlight} = {}) {
  const count = strike.frames;
  const head = Array.from({length: count}, (_, index) => `<th scope="col">${index + 1}</th>`).join('');
  const rows = strike.cards.map(card => {
    const frames = Array.from({length: count}, (_, index) => {
      const frame = card.frames[index];
      return `<td class="frame${index === count - 1 ? ' last' : ''}"><span class="boxes">${frameBoxes(frame, index === count - 1)}</span>${frameScore(frame)}${frame?.icon ? `<span class="style-icon" title="${safe(STYLE_NAMES[Object.keys(strikeStyles).find(id => strikeStyles[id].icon === frame.icon)] ?? '')}">${safe(frame.icon)}</span>` : ''}</td>`;
    }).join('');
    const now = card.id === highlight;
    return `<tr class="${now ? 'bowling' : ''}${card.dnf ? ' dnf' : ''}"><th scope="row"><span class="ball-dot" style="background:${colourFor(strike)(card.id)}"></span>${safe(card.name)}${card.dnf ? ' <small>did not finish</small>' : ''}</th>${frames}<td class="total">${card.total}</td></tr>`;
  }).join('');
  return `<table class="strike-card${compact ? ' compact' : ''}${count === 10 ? ' ten' : ''}"><caption class="sr-only">Scorecard</caption>
    <thead><tr><th scope="col">Bowler</th>${head}<th scope="col">Total</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function results(strike, state, {host, canControl, icons}) {
  const rows = strike.results ?? [];
  const winners = rows.filter(row => row.rank === 1);
  const own = rows.find(row => row.id === state.player?.id);
  const headline = !winners.length ? 'Match over' : winners.length > 1 ? 'A tie at the top!' : !host && own?.rank === 1 ? 'You win!' : `${winners[0].name} wins!`;
  return `<div class="strike-finale">
    <p class="strike-eyebrow">FINAL SCORES · ${strike.frames} FRAMES</p>
    <h1>${safe(headline)}</h1>
    ${winners.length ? `<p class="strike-final-score">${winners.map(row => safe(row.name)).join(' & ')} · ${winners[0].total}</p>` : ''}
    <ol class="strike-standings">${rows.map(row => `<li${row.id === state.player?.id ? ' class="you"' : ''}><span class="place">${row.rank}</span>${face(row)}<span class="name">${safe(row.name)}</span><strong>${row.total}</strong></li>`).join('')}</ol>
    ${host ? scorecard(strike, {compact: true}) : own ? `<p class="strike-own-total">You scored ${own.total}.</p>` : ''}
    ${canControl ? `<div class="actions strike-replay">${replayButtons(state, icons)}</div>` : '<p class="strike-wait-note">Stay here for the next game.</p>'}
  </div>`;
}

function absentControls(strike, {host}) {
  const away = strike.active && strike.activeConnected === false;
  if (!away) return '';
  const name = safe(strike.active.name);
  const buttons = [
    strike.canBowlLater ? `<button type="button" class="button outline" data-action="strike-later">Bowl later</button>` : '',
    strike.canFinishWithout ? `<button type="button" class="button outline" data-action="strike-finish">Finish without them</button>` : '',
  ].join('');
  return `<div class="strike-away" role="status"><p><strong>${name}</strong> is reconnecting.${buttons ? ` ${strike.canBowlLater ? 'Bowl later moves their ball to the end of this frame, with no penalty.' : 'Finish without them leaves them out of the placings.'}` : host ? ' Waiting for their phone.' : ''}</p>${buttons ? `<div class="actions">${buttons}</div>` : ''}</div>`;
}

// ---------------------------------------------------------------------------------------------------------------
/**
 * The game surface. `ctx.send(path, body)` posts to this room; `ctx.rerender()` draws again; `ctx.refresh()`
 * fetches the room. Returns HTML; app.js calls strikeAfterRender once it is on the page.
 */
export function strikeView(state, ctx) {
  const strike = state.strike;
  if (!strike) return '';
  const {host, canControl, icons} = ctx;
  context = ctx;
  const serverNow = ctx.now ?? Date.now();
  const finished = strike.phase === 'finished';
  const last = strike.last;
  const rolling = strike.phase === 'roll' && last;
  const shownCall = rolling && callShown(strike, serverNow, host && reducedMotion());
  const bowler = strike.active ?? (rolling ? {id: last.id, name: last.name, frame: last.frame, ball: last.ball} : null);
  if (finished) {
    return `<section class="strike-stage ${host ? 'strike-tv' : 'strike-phone'}" data-strike-game="${safe(strike.gameId)}" data-strike-phase="finished">${results(strike, state, {host, canControl, icons})}</section>`;
  }
  if (host) {
    const call = rolling ? CALLS[last.call] || pinWord(last.knocked).toUpperCase() : '';
    const idle = strike.idle && strike.activeConnected !== false && strike.active ? `<p class="strike-nudge" role="status">${safe(strike.active.name)}, it’s your ball. Tap Stop on your phone.</p>` : '';
    return `<section class="strike-stage strike-tv" data-strike-game="${safe(strike.gameId)}" data-strike-phase="${safe(strike.phase)}" data-strike-revision="${strike.revision}">
      <header class="strike-hud">
        <div class="strike-now">${bowler ? face(bowler) : ''}<div><p class="strike-eyebrow">FRAME ${bowler?.frame ?? strike.round} OF ${strike.frames} · BALL ${bowler?.ball ?? 1}</p>
          <h1>${bowler ? safe(bowler.name) : 'Pinfall Party'}</h1></div></div>
        <div class="strike-callout" data-strike-call ${shownCall ? '' : 'hidden'} role="status">${rolling ? `<strong class="call-${safe(last.call)}">${safe(call)}</strong><span>${safe(pinSummary(last))}${last.launch.perfect ? ' · Perfect power' : ` · ${safe(last.word)}`}</span>` : ''}</div>
        <div class="strike-hud-side">${!rolling && last ? `<p class="strike-lastball" data-strike-last><span>LAST BALL</span> ${safe(last.name)}: ${safe(pinSummary(last))}</p>` : ''}
        ${strike.upNext?.length ? `<p class="strike-upnext"><span>UP NEXT</span> ${strike.upNext.map(row => safe(row.name)).join(' · ')}</p>` : ''}</div>
      </header>
      <div class="strike-alley" data-strike-alley>${flatLane(strike, colourFor(strike))}</div>
      ${idle}${absentControls(strike, {host})}
      <div class="strike-tv-foot">${scorecard(strike, {highlight: bowler?.id})}
        ${strike.canSkip ? '<button type="button" class="button outline small strike-skip" data-action="advance">Skip replay</button>' : ''}</div>
    </section>`;
  }
  // The phone.
  const mine = runFor(strike, state);
  const own = strike.cards.find(card => card.id === state.player?.id);
  const ownTurn = Boolean(mine);
  if (!ownTurn) {
    if (run && strike.active?.throwId !== run.throwId) run = undefined;
    const justMine = rolling && last.id === state.player?.id;
    const title = justMine ? (shownCall ? (CALLS[last.call] || pinWord(last.knocked)) : 'Rolling…') : bowler ? `${bowler.name} is bowling` : 'Next ball';
    const detail = justMine ? (shownCall ? pinSummary(last) + (last.launch.perfect ? ' Perfect power!' : ' ' + last.word + '.') : 'Watch the TV.') : 'Watch the TV.';
    const place = strike.upNext?.findIndex(row => row.id === state.player?.id) ?? -1;
    return `<section class="strike-stage strike-phone" data-strike-game="${safe(strike.gameId)}" data-strike-phase="${safe(strike.phase)}" data-strike-watching>
      <div class="strike-phone-head"><p class="strike-eyebrow">${justMine ? 'YOUR BALL' : `FRAME ${strike.round} OF ${strike.frames}`}</p>
        <h1 class="${justMine && shownCall ? 'call-' + safe(last.call) : ''}">${safe(title)}</h1><p>${safe(detail)}</p></div>
      ${own ? `<div class="strike-own"><span>Your score</span><strong>${own.total}</strong>${place >= 0 ? `<span class="strike-queue">${place === 0 ? 'You’re up next' : `${place + 1} balls away`}</span>` : ''}</div>` : '<p class="strike-wait-note">You’re watching this match. You’ll join the next game.</p>'}
      ${absentControls(strike, {host})}
      ${strike.canSkip && canControl ? '<button type="button" class="button outline small strike-skip" data-action="advance">Skip replay</button>' : ''}
    </section>`;
  }
  const active = strike.active;
  const zone = zoneFor(active.zoneCentre, mine.style);
  const pick = mine.style === 'pick';
  const styles = active.lockedStyle ? `<p class="strike-style-locked">${safe(STYLE_NAMES[mine.style])} ${safe(strikeStyles[mine.style].icon)} for this frame</p>`
    : `<div class="strike-styles" role="radiogroup" aria-label="Control style">${strikeStyleIds.map(id => `<button type="button" role="radio" aria-checked="${id === mine.style}" class="strike-style${id === mine.style ? ' chosen' : ''}" data-action="strike-style" data-strike-style="${id}" ${mine.step === 'sending' ? 'disabled' : ''}>${safe(STYLE_NAMES[id])}${strikeStyles[id].icon ? ` <span aria-hidden="true">${safe(strikeStyles[id].icon)}</span>` : ''}</button>`).join('')}</div>`;
  let control;
  if (mine.step === 'sending' || mine.step === 'sent') control = '<p class="strike-sending" role="status">Rolling… watch the TV.</p>';
  else if (pick) {
    control = `<div class="strike-pick"><p class="strike-step">${mine.pickAim === undefined ? '1. Pick an arrow' : '2. Pick a power'}</p>
      <div class="strike-pick-aims">${pickAims.map((aim, index) => `<button type="button" class="pick-aim${mine.pickAim === aim ? ' chosen' : ''}" data-action="strike-pick-aim" data-aim="${aim}" aria-pressed="${mine.pickAim === aim}" aria-label="Arrow ${index + 1} of 7"><span style="--tilt:${aim * 28}deg" aria-hidden="true">↑</span></button>`).join('')}</div>
      <div class="strike-pick-powers">${[['gentle', 'Gentle'], ['firm', 'Firm'], ['perfect', 'Perfect']].map(([id, label]) => `<button type="button" class="button ${id === 'perfect' ? 'primary' : 'outline'}" data-action="strike-pick-power" data-power="${id}" ${mine.pickAim === undefined ? 'disabled' : ''}>${label}</button>`).join('')}</div></div>`;
  } else {
    const powering = mine.step === 'power';
    control = `<div class="strike-meter-box"><p class="strike-step">${powering ? '2. Stop the power bar in the glowing zone' : '1. Stop the swinging arrow'}</p>
      <div class="strike-power${powering ? ' live' : ''}" aria-hidden="true"><span class="zone" style="--lo:${zone.lo};--hi:${zone.hi}"></span><span class="marker" data-strike-power-marker style="--power:0"></span></div>
      <button type="button" class="strike-stop" data-action="strike-stop" data-strike-stop>${powering ? 'Stop power' : 'Stop arrow'}</button></div>`;
  }
  return `<section class="strike-stage strike-phone" data-strike-game="${safe(strike.gameId)}" data-strike-phase="aim" data-strike-own data-strike-meter data-strike-step="${safe(mine.step)}">
    <div class="strike-phone-head"><p class="strike-eyebrow">YOUR BALL · FRAME ${active.frame} · BALL ${active.ball}</p>
      <h1>${active.fullRack ? 'Go for a strike' : `${pinWord(active.pins.length)} to clear`}</h1>
      <p>Start spot: ${safe(spotName(active.spot))}${mine.error ? ` · <span class="strike-error" role="alert">${safe(mine.error)}</span>` : ''}</p></div>
    <div class="strike-aim-area">${phoneLane(active, mine.step === 'power' ? mine.aim : pick ? mine.pickAim : undefined)}
      <div class="strike-controls${pick ? ' picking' : ''}">${styles}<p class="strike-style-help">${safe(STYLE_HELP[mine.style])}</p>${control}</div></div>
  </section>`;
}

/** The ball and frame the TV caption names. */
export function strikeCaption(strike) {
  if (!strike) return 'Pinfall Party';
  if (strike.phase === 'roll') return 'Ball rolling';
  if (strike.phase === 'finished') return 'Final scores';
  return strike.active ? `${strike.active.name} to bowl` : 'Next ball';
}
