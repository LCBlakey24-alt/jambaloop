// Pinfall Party views: the TV alley and scorecard, and the phone's aim and power meters.
//
// Nothing here decides an outcome. The phone reads its two meters from its own clock at the moment Stop is
// pressed and sends {throwId, aim, power, style}; the server applies the start spot and perfect zone, rolls the
// ball once and publishes the pins. The TV re-runs the same deterministic simulation (public/strike-sim.js) only
// to animate it, and always comes to rest on the pins the server stored.
//
// Stage 2 adds the wide-lane modes (Pin Storm, Last Pin Standing, Final Pin) and Teams. They share the phone's
// meters and Stop button; the TV draws a top-down wide lane (and the 3D alley when motion and WebGL allow) and a
// board for the mode: live pin counts, round wins, or the pins left and the strike-out marks.
import { bowlingBeat, playBowlingSound } from './bowling-sound.js';
import {computerTag, face} from './player-face.js';
import {replayButtons} from './game-night.js';
import {BALL_RADIUS, frameAt, laneFor, LANE, PIN_RADIUS, simulate, TICKS_PER_SECOND} from './strike-sim.js';
import {aimAt, aimTarget, pickAims, pickPower, powerAt, round3, spotName, strikeStyleIds, strikeStyles, zoneFor} from './strike-meters.js';
import {aimSpreadFor, BALL_COLOURS as SEAT_COLOURS, FINAL_PIN_MARKS, STORM_THROWS, stormRack, strikeModeOf} from './strike-modes.js';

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

/**
 * This phone's throw right now, if it has one: the Classic or Final Pin bowler whose turn it is, or a bowler who
 * has not yet locked in during a Pin Storm or Last Pin Standing window.
 */
function turnFor(strike, state) {
  if (strike?.phase !== 'aim') return undefined;
  if (strike.volley?.throwId) return {throwId: strike.volley.throwId, zoneCentre: strike.volley.zoneCentre, spot: strike.volley.spot};
  const active = strike.active;
  if (active?.throwId && active.id === state.player?.id) return active;
  return undefined;
}

function runFor(strike, state) {
  const active = turnFor(strike, state);
  if (!active) return undefined;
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
  // Stage 2 host choices: Roll now (a volley still waiting only for bowlers who are away) and, with Teams, a
  // team-mate bowling for an absent bowler. Same checks on the server as Bowl later.
  if (action === 'strike-rollnow' || action === 'strike-swap') {
    const strike = context.strike;
    if (!strike) return true;
    const body = action === 'strike-rollnow'
      ? {game: context.game, volley: strike.volley?.n, type: 'roll'}
      : {game: context.game, throwId: strike.activeThrowId, type: 'swap'};
    if (action === 'strike-swap' && !globalThis.confirm?.(`Let a team-mate bowl this frame for ${strike.active?.name ?? 'the absent bowler'}?`)) return true;
    context.send('/strike-absent', {...body, confirm: true, actionId: globalThis.crypto?.randomUUID?.() ?? 'strike-' + Date.now().toString(36) + Math.random().toString(36).slice(2)})
      .catch(error => { const notice = document.querySelector('#game-error'); if (notice) notice.textContent = error.message; })
      .finally(() => context.refresh?.());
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
    const x = String(aimPx(aim));
    root.querySelector('[data-strike-aim-line]')?.setAttribute('x2', x);
    root.querySelector('[data-strike-aim-tip]')?.setAttribute('cx', x);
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
// Where the swinging arrow's tip is drawn for an aim: set by whichever lane picture the phone drew last.
let aimPx = aim => laneX(aimTarget(run?.spot ?? 0, aim));

function phoneLane(active, aimed) {
  aimPx = aim => laneX(aimTarget(active.spot, aim));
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

// The phone's picture of a wide lane (stage 2): the whole lane from the foul line to the pit, every standing pin
// as a dot, this bowler's start spot (and, in a volley, everyone else's faintly) and the aim line.
const WIDE_FOUL = 214;
function widePicture(lane) {
  const xs = (PHONE_W / 2 - 4) / (lane.halfWidth + LANE.gutterWidth);
  const y0 = LANE.headY - 1.6;
  const px = x => PHONE_W / 2 + x * xs;
  const py = y => y <= y0 ? WIDE_FOUL - y / y0 * 118 : WIDE_FOUL - 118 - (y - y0) * (88 / (lane.pitY - y0));
  return {xs, px, py};
}
function widePhoneLane(lane, {pins = [], spot, others = [], aimed, targetY = LANE.headY, label = ''} = {}) {
  const {xs, px, py} = widePicture(lane);
  const spread = aimSpreadFor(lane);
  aimPx = aim => px(aimTarget(spot ?? 0, aim, spread));
  const half = lane.halfWidth * xs;
  const tipX = aimed === undefined ? px(spot ?? 0) : aimPx(aimed);
  const pinR = Math.max(1.3, PIN_RADIUS * xs * 1.2).toFixed(1);
  const dots = pins.map(pin => `<circle class="pin-up" cx="${px(pin.x).toFixed(1)}" cy="${py(pin.y).toFixed(1)}" r="${pinR}"/>`).join('');
  const rails = lane.bumpers ? `<line class="lane-bumper" x1="${(PHONE_W / 2 - half).toFixed(1)}" x2="${(PHONE_W / 2 - half).toFixed(1)}" y1="4" y2="${WIDE_FOUL}"/><line class="lane-bumper" x1="${(PHONE_W / 2 + half).toFixed(1)}" x2="${(PHONE_W / 2 + half).toFixed(1)}" y1="4" y2="${WIDE_FOUL}"/>` : '';
  return `<svg class="strike-phone-lane wide" viewBox="0 0 ${PHONE_W} 230" role="img" aria-label="${safe(label)}">
    <rect class="lane-gutter" x="2" y="0" width="${PHONE_W - 4}" height="230" rx="6"/>
    <rect class="lane-wood" x="${(PHONE_W / 2 - half).toFixed(1)}" y="0" width="${(half * 2).toFixed(1)}" height="230"/>
    ${rails}<line class="lane-foul" x1="${(PHONE_W / 2 - half).toFixed(1)}" x2="${(PHONE_W / 2 + half).toFixed(1)}" y1="${WIDE_FOUL - 6}" y2="${WIDE_FOUL - 6}"/>
    <g class="lane-pins">${dots}</g>
    ${others.map(x => `<circle class="other-spot" cx="${px(x).toFixed(1)}" cy="214" r="4"/>`).join('')}
    ${spot === undefined ? '' : `<line class="aim-line" data-strike-aim-line x1="${px(spot).toFixed(1)}" y1="212" x2="${tipX.toFixed(1)}" y2="${py(targetY).toFixed(1)}"/>
    <circle class="aim-tip" data-strike-aim-tip cx="${tipX.toFixed(1)}" cy="${py(targetY).toFixed(1)}" r="3"/>
    <circle class="start-spot" cx="${px(spot).toFixed(1)}" cy="214" r="6"/><text class="start-label" x="${px(spot).toFixed(1)}" y="228">YOU</text>`}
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
const isWide = strike => Boolean(strike?.mode) && strike.mode !== 'classic';
const listNames = names => names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} & ${names.at(-1)}`;

// ---------------------------------------------------------------------------------------------------------------
// Playback: where the TV's animation is at a given server time. Shared by the flat lanes and the 3D alley.
const PHOTO_MS = 3000; // Last Pin Standing's slow photo finish
const sims = new Map();
const ballIdsOf = last => last.balls ? last.balls.map(ball => ball.id) : [last.id];

/** The recorded run of the last throw (re-run locally, bit-identical to the server's). Only the TV needs it. */
export function simFor(last) {
  if (!last) return undefined;
  if (sims.has(last.throwId)) return sims.get(last.throwId);
  const balls = last.balls ? last.balls.map(ball => ({id: ball.id, ...ball.launch})) : [{id: last.id, ...last.launch}];
  const result = simulate({balls, pins: last.before, lane: last.lane ?? laneFor(4), record: last.before.length > 16 ? 3 : 2,
    touches: last.mode === 'lastpin'});
  const down = result.frames[0].pins.map(() => Infinity);
  for (const frame of result.frames) frame.pins.forEach((pin, index) => { if (pin[2] && down[index] === Infinity) down[index] = frame.t; });
  let replayFrom = 0;
  if (last.mode === 'lastpin') replayFrom = Math.max(0, (last.touch?.tick ?? result.ticks) - 190);
  else if (!isWide(last)) replayFrom = result.frames.find(frame => frame.balls[0][1] >= LANE.headY - 1.4)?.t ?? Math.max(0, result.ticks - 200);
  const sim = {...result, down, replayFrom};
  if (sims.size > 6) sims.delete(sims.keys().next().value);
  sims.set(last.throwId, sim);
  return sim;
}

const extraMs = last => !isWide(last) ? (last.call === 'strike' ? REPLAY_MS : 0) : last.mode === 'lastpin' && last.touch ? PHOTO_MS : 0;

/**
 * {stage:'aim'|'live'|'replay'|'rest'|'idle', tick?, since?, last}. The run plays at real speed from the server's
 * roll time; a strike (Classic) or a winning touch (Last Pin Standing) adds a slow replay; then the stored pins rest.
 * No simulation is needed to know the stage, so phones never re-run a hundred-pin throw.
 */
export function playbackAt(strike, serverNow, {reduced = false} = {}) {
  if (!strike) return {stage: 'idle'};
  const last = strike.last;
  if (strike.phase === 'roll' && last) {
    const simMs = last.ticks / TICKS_PER_SECOND * 1000;
    const elapsed = serverNow - last.rolledAt;
    if (reduced || elapsed >= simMs + extraMs(last)) return {stage: 'rest', last};
    if (elapsed < simMs) return {stage: 'live', tick: Math.max(0, elapsed) * TICKS_PER_SECOND / 1000, last};
    return {stage: 'replay', since: elapsed - simMs, last};
  }
  if (strike.phase === 'aim') return {stage: 'aim', active: strike.active, last};
  return last ? {stage: 'rest', last} : {stage: 'idle'};
}

/** The TV's playback with its simulation and tick filled in. */
function withSim(play) {
  if (!play.last || !['live', 'replay', 'rest'].includes(play.stage)) return play;
  const sim = simFor(play.last);
  const tick = play.stage === 'rest' ? sim.ticks : play.stage === 'live' ? play.tick
    : Math.min(play.last.mode === 'lastpin' && play.last.touch ? play.last.touch.tick + 60 : sim.ticks, sim.replayFrom + play.since * TICKS_PER_SECOND / 1000 * REPLAY_RATE);
  return {...play, sim, tick, ballIds: ballIdsOf(play.last), sweep: play.last.kind === 'final'};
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
    ball?.setAttribute('cy', String(flatLaneY(play.active?.spot ?? 0)));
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

// The TV's flat wide lane (stage 2, and the reduced-motion / no-WebGL picture): the whole lane seen from above,
// lying left to right, the run-up squeezed and the pin deck drawn to scale so a hundred pins stay readable.
function wideGeometry(lane) {
  const reach = lane.halfWidth + LANE.gutterWidth;
  const y0 = LANE.headY - 1.6;
  const scale = Math.min(380 / (2 * reach), (1560 - 620) / (lane.pitY - y0));
  const x1 = 1560 - (lane.pitY - y0) * scale;
  return {scale, reach,
    fx: y => y <= y0 ? 24 + Math.max(0, y) / y0 * (x1 - 24) : x1 + (y - y0) * scale,
    fy: x => 200 + Math.max(-reach, Math.min(reach, x)) * scale};
}
/** The scene the TV shows while bowlers aim: standing pins and each waiting ball at its start spot. */
function setupScene(strike) {
  if (strike.mode === 'classic' || !strike.mode) {
    return strike.active ? {pins: strike.active.pins, balls: [{id: strike.active.id, x: strike.active.spot}]} : {pins: [], balls: []};
  }
  if (strike.volley) {
    return {pins: strike.volley.pins ?? stormRack(), balls: strike.volley.bowlers.map(row => ({id: row.id, x: row.spot}))};
  }
  return {pins: strike.pins ?? [], balls: strike.active ? [{id: strike.active.id, x: strike.active.spot}] : []};
}
function flatWide(strike, colourOf) {
  const lane = strike.lane;
  const g = wideGeometry(lane);
  const rolling = strike.phase === 'roll' && strike.last;
  const scene = rolling ? {pins: strike.last.before, balls: ballIdsOf(strike.last).map((id, index) => ({id, x: strike.last.balls?.[index]?.spot ?? strike.last.spot ?? 0}))}
    : setupScene(strike);
  const top = g.fy(-lane.halfWidth), bottom = g.fy(lane.halfWidth);
  const pinR = Math.max(4, PIN_RADIUS * g.scale * 1.15).toFixed(1);
  const ballR = Math.max(7, BALL_RADIUS * g.scale).toFixed(1);
  return `<svg class="strike-flat wide" viewBox="0 0 1580 400" data-strike-flat-wide aria-hidden="true">
    <rect class="lane-gutter" x="14" y="${g.fy(-g.reach)}" width="${g.fx(lane.pitY) - 14}" height="${g.fy(g.reach) - g.fy(-g.reach)}" rx="10"/>
    <rect class="lane-wood" x="24" y="${top}" width="${g.fx(lane.deckEnd) - 24}" height="${bottom - top}"/>
    <rect class="deck-pit" x="${g.fx(lane.deckEnd)}" y="${top}" width="${g.fx(lane.pitY) - g.fx(lane.deckEnd)}" height="${bottom - top}"/>
    ${lane.bumpers ? `<line class="lane-bumper" x1="24" x2="${g.fx(lane.deckEnd)}" y1="${top}" y2="${top}"/><line class="lane-bumper" x1="24" x2="${g.fx(lane.deckEnd)}" y1="${bottom}" y2="${bottom}"/>` : ''}
    <line class="lane-foul" x1="28" x2="28" y1="${top}" y2="${bottom}"/>
    <g data-wide-pins>${scene.pins.map(pin => `<circle class="wide-pin" r="${pinR}" cx="${g.fx(pin.y).toFixed(1)}" cy="${g.fy(pin.x).toFixed(1)}"/>`).join('')}</g>
    <g data-wide-balls>${scene.balls.map(ball => `<circle class="flat-ball" r="${ballR}" cx="${g.fx(0) + 8}" cy="${g.fy(ball.x).toFixed(1)}" style="fill:${colourOf(ball.id)}"/>`).join('')}</g>
  </svg>`;
}
function drawWide(root, play, lane) {
  const svg = root.querySelector('[data-strike-flat-wide]');
  if (!svg || !play.sim || !lane) return;
  const g = wideGeometry(lane);
  const final = play.stage === 'rest';
  const frame = final ? null : frameAt(play.sim.frames, play.tick);
  svg.querySelectorAll('.wide-pin').forEach((element, index) => {
    const stored = final ? play.last.after[index] : null;
    const [x, y, down] = stored ? [stored.x, stored.y, stored.down] : frame.pins[index] ?? [0, 0, 0];
    element.setAttribute('cx', g.fx(y).toFixed(1));
    element.setAttribute('cy', g.fy(x).toFixed(1));
    element.classList.toggle('down', Boolean(down));
    element.classList.toggle('swept', Boolean(down) && final && play.sweep);
  });
  svg.querySelectorAll('[data-wide-balls] .flat-ball').forEach((element, index) => {
    const [x, y] = final ? [play.sim.balls[index].x, play.sim.balls[index].y] : frame.balls[index] ?? [0, 0];
    element.setAttribute('cx', g.fx(Math.min(y, lane.pitY)).toFixed(1));
    element.setAttribute('cy', g.fy(x).toFixed(1));
  });
}

/** Pins down so far in this roll, and who they count for (Pin Storm's live counter, Final Pin's pins left). */
function liveTally(play) {
  const counts = {};
  let down = 0;
  if (!play.sim) return {counts, down};
  play.last.after.forEach((pin, index) => {
    if (!pin.down || !(play.stage === 'rest' || play.sim.down[index] <= play.tick)) return;
    down++;
    for (const id of pin.by ?? []) counts[id] = (counts[id] ?? 0) + 1;
  });
  return {counts, down};
}

// ---------------------------------------------------------------------------------------------------------------
// The TV's animation loop, and the persistent 3D alley (loaded only on the TV, only with motion allowed).
let tvLoop = 0;
let alley;
let alleyLoading;
let alleyFailed;
let tvState;
let previousBowlingBeat;

// Live rolls sample the server timeline. Park the loop as soon as the
// camera settles. A new snapshot, resize or context loss wakes it once.
function wakeAlley() {
  if (tvState && !tvLoop) tvLoop = requestAnimationFrame(tvTick);
}

function tvTick() {
  tvLoop = 0;
  const root = document.querySelector('.strike-stage.strike-tv');
  if (!root || !tvState?.strike) return;
  const strike = tvState.strike;
  const reduced = reducedMotion();
  const serverNow = Date.now() + (tvState.offset ?? 0);
  const play = withSim(playbackAt(strike, serverNow, {reduced}));
  if (play.stage === 'live' && play.sim) {
    const down = frameAt(play.sim.frames, play.tick).pins.reduce((n, pin) => n + Number(Boolean(pin[2])), 0);
    const pulse = bowlingBeat(previousBowlingBeat, {id: play.last.throwId, tick: play.tick, down});
    previousBowlingBeat = pulse.next;
    if (pulse.cue) playBowlingSound(tvState.audio?.(), pulse.cue, pulse.count);
  }
  play.setup = setupScene(strike);
  play.setupKey = play.setup.balls.map(ball => ball.id + ':' + ball.x).join(',') + '/' + play.setup.pins.length;
  const moving = alley?.draw(play, {...tvState.view, board: boardLines(strike, play)});
  if (!root.querySelector('[data-strike3d="ready"]')) {
    if (isWide(strike)) drawWide(root, play, strike.phase === 'roll' ? strike.last?.lane ?? strike.lane : strike.lane);
    else drawFlat(root, play);
  }
  // Show the call once the ball reaches the pins.
  const call = root.querySelector('[data-strike-call]');
  if (call) call.hidden = !(play.stage === 'rest' || play.stage === 'replay');
  if (isWide(strike) && strike.phase === 'roll' && play.sim) {
    const {counts, down} = liveTally(play);
    for (const element of root.querySelectorAll('[data-live-for]')) {
      const ids = element.dataset.liveFor.split(' ');
      // A team scores each pin once, however many team-mates share it.
      const added = ids.length > 1 ? play.last.after.filter((pin, index) => pin.down && (play.stage === 'rest' || play.sim.down[index] <= play.tick)
        && (pin.by ?? []).some(id => ids.includes(id))).length : counts[ids[0]] ?? 0;
      const total = String(Number(element.dataset.base) + added);
      if (element.textContent !== total) element.textContent = total;
    }
    const left = root.querySelector('[data-pins-left]');
    const remaining = String(play.last.before.length - down);
    if (left && left.textContent !== remaining) left.textContent = remaining;
  }
  if (!reduced && (play.stage === 'live' || play.stage === 'replay' || moving)) wakeAlley();
}

/** The overhead scoreboard's two lines in the 3D alley. */
function boardLines(strike, play) {
  const last = play.last;
  if (!isWide(strike)) {
    const view = tvState.view;
    const card = view.cards?.find(row => row.id === (strike.active?.card ?? strike.active?.id));
    if (play.stage === 'aim' || !last) return [`FRAME ${view.frame} OF ${view.frames}`, `${(view.title || 'BOWLING').toUpperCase().slice(0, 16)}${card ? '  ' + card.total : ''}`];
    return [`${(last.name ?? '').toUpperCase().slice(0, 14)} · FRAME ${last.frame}`, play.stage === 'live' ? 'ROLLING…' : last.call === 'strike' ? 'STRIKE!' : last.call === 'spare' ? 'SPARE!' : `${last.knocked} ${last.knocked === 1 ? 'PIN' : 'PINS'}`];
  }
  const name = strike.modeName.toUpperCase();
  if (play.stage === 'live') return [name, 'ROLLING…'];
  if (strike.mode === 'storm') return [name, strike.phase === 'roll' && last ? `${last.knocked} PINS DOWN` : `THROW ${strike.volley?.throwNo ?? ''} OF ${STORM_THROWS}`];
  if (strike.mode === 'lastpin') return [name, strike.phase === 'roll' && last ? (last.touch ? 'FIRST TOUCH!' : 'NO TOUCH') : `ROUND ${strike.volley?.round ?? ''}`];
  return [name, `${strike.phase === 'roll' && last ? last.left : strike.pins?.length ?? 0} PINS LEFT`];
}

/** Called by app.js after every render: mounts or re-attaches the 3D alley and keeps the animation going. */
export function strikeAfterRender(root, state, {host, offset = 0, audio} = {}) {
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
  const strike = state.strike;
  const colourOf = colourFor(strike);
  tvState = {strike, offset, audio, view: {colourOf, title: strike.active?.name ?? strike.last?.name ?? '',
    frame: strike.active?.frame ?? strike.last?.frame ?? 1, frames: strike.frames,
    cards: strike.cards, finished: strike.phase === 'finished'}};
  const stage = root.querySelector('[data-strike-alley]');
  const key = [state.code, state.game, strike.gameId].join('/');
  if (alley && (alley.key !== key || !stage || reducedMotion())) { alley.dispose(); alley = undefined; }
  if (stage && !alley && !reducedMotion() && alleyLoading !== key && alleyFailed !== key) {
    alleyLoading = key;
    const lane = strike.lane ?? laneFor(4);
    import('./strike-alley.js').then(module => {
      if (alleyLoading !== key) return;
      const current = document.querySelector('[data-strike-alley]');
      if (current && !alley && !reducedMotion()) {
        alley = module.mountStrikeAlley({key, lane, wake:wakeAlley});
        alley.attach(current);
        wakeAlley();
      }
      alleyLoading = undefined;
    }).catch(() => {
      if (alleyLoading === key) { alleyLoading = undefined; alleyFailed = key; } // no WebGL: the flat lane stays
    });
  }
  alley?.attach(stage);
  wakeAlley();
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
  previousBowlingBeat = undefined;
}

/** A bowler's (or a team's) colour: the team colour with Teams, otherwise a colour per seat. */
const colourFor = strike => id => {
  const team = strike.teams?.find(entry => entry.id === id || entry.id === strike.teamOf?.[id]);
  if (team) return team.colour;
  const index = (strike.bowlers ?? strike.cards ?? []).findIndex(row => row.id === id);
  return SEAT_COLOURS[Math.max(0, index) % SEAT_COLOURS.length];
};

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

// Keep the active frame and recent history together, including on a ten-frame card.
// Use the same masked marks and unresolved bonuses as the broadcast scorecard.
function phoneFrames(strike, card) {
  const count = Math.min(strike.frames, 5);
  const start = Math.max(0, strike.round - count);
  return `<ol class="strike-recent" aria-label="${card.team ? 'Team' : 'Your'} frames">${Array.from({length:count}, (_, offset) => {
    const number = start + offset + 1;
    const frame = card.frames[number - 1];
    return `<li${number === strike.round ? ' aria-current="step"' : ''}>
      <span class="frame-number"><span class="sr-only">Frame </span>${number}</span>
      <span class="boxes">${frameBoxes(frame, number === strike.frames)}</span>${frameScore(frame)}
    </li>`;
  }).join('')}</ol>`;
}

function scorecard(strike, {compact = false, highlight} = {}) {
  const count = strike.frames;
  const head = Array.from({length: count}, (_, index) => `<th scope="col">${index + 1}</th>`).join('');
  const rows = strike.cards.map(card => {
    const frames = Array.from({length: count}, (_, index) => {
      const frame = card.frames[index];
      return `<td class="frame${index === count - 1 ? ' last' : ''}"${frame?.bowler ? ` title="${safe(frame.bowler)}"` : ''}><span class="boxes">${frameBoxes(frame, index === count - 1)}</span>${frameScore(frame)}${frame?.icon ? `<span class="style-icon" title="${safe(STYLE_NAMES[Object.keys(strikeStyles).find(id => strikeStyles[id].icon === frame.icon)] ?? '')}">${safe(frame.icon)}</span>` : ''}</td>`;
    }).join('');
    const now = card.id === highlight;
    const members = card.members ? ` <small class="team-members">${safe(card.members.map(member => member.name).join(', '))}</small>` : '';
    return `<tr class="${now ? 'bowling' : ''}${card.dnf ? ' dnf' : ''}"><th scope="row"><span class="ball-dot" style="background:${colourFor(strike)(card.id)}"></span>${safe(card.name)}${members}${card.dnf ? ' <small>did not finish</small>' : ''}</th>${frames}<td class="total">${card.total}</td></tr>`;
  }).join('');
  return `<table class="strike-card${compact ? ' compact' : ''}${count === 10 ? ' ten' : ''}${strike.teams?.length ? ' teams' : ''}"><caption class="sr-only">Scorecard</caption>
    <thead><tr><th scope="col">${strike.teams?.length ? 'Team' : 'Bowler'}</th>${head}<th scope="col">Total</th></tr></thead><tbody>${rows}</tbody></table>`;
}

/** What a result's number means in each mode. */
function unitFor(strike, total) {
  if (strike.mode === 'storm') return pinWord(total);
  if (strike.mode === 'lastpin') return `${total} ${total === 1 ? 'round' : 'rounds'}`;
  if (strike.mode === 'finalpin') return strike.format === 'heats' ? (total === 3 ? 'Champion' : total === 2 ? 'Finalist' : 'Heat') : `${total} ${total === 1 ? 'rack' : 'racks'}`;
  return String(total);
}

function results(strike, state, {host, canControl, icons}) {
  const all = strike.results ?? [];
  const teams = Boolean(strike.teams?.length);
  // With Teams, one row per team (its members share the place).
  const rows = teams ? [...new Map(all.map(row => [row.side, {...row, id: row.side, name: row.sideName,
    members: all.filter(other => other.side === row.side).map(other => other.name)}])).values()] : all;
  const winners = rows.filter(row => row.rank === 1);
  const mine = all.find(row => row.id === state.player?.id);
  const ownWin = mine?.rank === 1;
  const headline = !winners.length ? 'Match over' : winners.length > 1 ? 'A tie at the top!' : !host && ownWin ? (teams ? 'Your team wins!' : 'You win!') : `${winners[0].name} ${teams ? 'win' : 'wins'}!`;
  const eyebrow = strike.mode === 'classic' ? `FINAL SCORES · ${strike.frames} FRAMES` : `${strike.modeName.toUpperCase()} · RESULT`;
  return `<div class="strike-finale">
    <p class="strike-eyebrow">${safe(eyebrow)}</p>
    <h1>${safe(headline)}</h1>
    ${winners.length ? `<p class="strike-final-score">${winners.map(row => safe(row.name)).join(' & ')} · ${safe(unitFor(strike, winners[0].total))}</p>` : ''}
    ${host && strike.mode === 'classic' ? '<div class="strike-final-body">' : ''}<ol class="strike-standings"${rows.length > 12 ? ' data-crowd' : ''}>${rows.map(row => `<li${row.id === state.player?.id || (teams && row.id === mine?.side) ? ' class="you"' : ''}><span class="place">${row.rank}</span>${teams ? `<span class="ball-dot" style="background:${colourFor(strike)(row.id)}"></span>` : face(row)}<span class="name">${safe(row.name)}${teams ? '' : computerTag(row)}${row.members ? `<small>${safe(row.members.join(', '))}</small>` : ''}</span><strong>${safe(unitFor(strike, row.total))}</strong></li>`).join('')}</ol>
    ${host && strike.mode === 'classic' ? scorecard(strike, {compact: true}) + '</div>' : !host && mine ? `<p class="strike-own-total">${teams ? `${safe(mine.sideName)}: ` : 'You: '}${safe(unitFor(strike, mine.total))}.</p>` : ''}
    ${canControl ? `<div class="actions strike-replay">${replayButtons(state, icons)}</div>` : '<p class="strike-wait-note">Stay here for the next game.</p>'}
  </div>`;
}

function absentControls(strike, {host}) {
  const away = strike.active && strike.activeConnected === false;
  if (!away) return '';
  const name = safe(strike.active.name);
  const buttons = [
    strike.canSwap ? `<button type="button" class="button outline" data-action="strike-swap">A team-mate bowls</button>` : '',
    strike.canBowlLater ? `<button type="button" class="button outline" data-action="strike-later">Bowl later</button>` : '',
    strike.canFinishWithout ? `<button type="button" class="button outline" data-action="strike-finish">${strike.mode === 'finalpin' ? 'Out of this rack' : 'Finish without them'}</button>` : '',
  ].join('');
  const help = strike.mode === 'finalpin' ? (strike.canBowlLater ? 'Bowl later skips their turn with no mark.' : 'Out of this rack lets the others play on.')
    : strike.canSwap ? 'A team-mate who is here can bowl this frame.'
    : strike.canBowlLater ? 'Bowl later moves their ball to the end of this frame, with no penalty.' : 'Finish without them leaves them out of the placings.';
  return `<div class="strike-away" role="status"><p><strong>${name}</strong> is reconnecting.${buttons ? ` ${help}` : host ? ' Waiting for their phone.' : ''}</p>${buttons ? `<div class="actions">${buttons}</div>` : ''}</div>`;
}

// ---------------------------------------------------------------------------------------------------------------
// The phone's meters and Stop button (or Pick's arrows), shared by every mode.
function meterControls(mine, active) {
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
  return `<div class="strike-controls${pick ? ' picking' : ''}">${styles}<p class="strike-style-help">${safe(STYLE_HELP[mine.style])}</p>${control}</div>`;
}
const aimedFor = mine => mine.step === 'power' ? mine.aim : mine.style === 'pick' ? mine.pickAim : undefined;

/** A countdown bar for the lock-in window: a CSS animation timed from the server's deadline (no ticking script). */
function windowBar(volley, serverNow) {
  const total = Math.max(1, volley.deadline - volley.opensAt);
  const left = Math.max(0, volley.deadline - serverNow);
  return `<span class="strike-window" role="img" aria-label="${Math.ceil(left / 1000)} seconds to lock in"><span style="animation-duration:${total}ms;animation-delay:-${total - left}ms"></span></span>`;
}

// ---------------------------------------------------------------------------------------------------------------
// Stage 2: the wide-lane modes on the TV and the phone.
function sideLabel(strike, side) {
  return strike.teams?.find(team => team.id === side)?.name ?? strike.bowlers.find(row => row.id === side)?.name ?? 'Bowler';
}
const pips = (count, target) => `<span class="strike-pips" aria-label="${count} of ${target}">${Array.from({length: target}, (_, index) => `<i class="${index < count ? 'on' : ''}"></i>`).join('')}</span>`;
const marksPips = (marks, out) => `<span class="strike-marks${out ? ' out' : ''}" aria-label="${out ? 'out of this rack' : `${marks} of ${FINAL_PIN_MARKS} strike-out marks`}">${Array.from({length: FINAL_PIN_MARKS}, (_, index) => `<i class="${index < marks ? 'on' : ''}"></i>`).join('')}</span>`;

// Big groups (19 December 2026): more than ten bowlers on their own list the leading nine beside the lane, and a count.
const BOARD_ROWS = 10;
const boardRows = rows => rows.length > BOARD_ROWS ? rows.slice(0, BOARD_ROWS - 1) : rows;
const boardMore = rows => rows.length > BOARD_ROWS ? `<li class="strike-board-more">+${rows.length - BOARD_ROWS + 1} more · scores on every phone</li>` : '';

/** The TV's board beside the lane. */
function wideBoard(strike) {
  const colourOf = colourFor(strike);
  if (strike.mode === 'storm') {
    const rows = [...strike.standings].sort((a, b) => b.score - a.score);
    return `<p class="strike-board-head">PINS · THROW ${strike.volley?.throwNo ?? strike.last?.throwNo ?? STORM_THROWS} OF ${STORM_THROWS}</p>
      <ol class="strike-board-list">${boardRows(rows).map(row => `<li><span class="ball-dot" style="background:${colourOf(row.side)}"></span><span class="name">${safe(sideLabel(strike, row.side))}${strike.teams.length ? `<small>${safe(row.members.map(member => member.name).join(', '))}</small>` : ''}</span><strong data-live-for="${safe(row.members.map(member => member.id).join(' '))}" data-base="${row.score}">${row.score}</strong></li>`).join('')}${boardMore(rows)}</ol>`;
  }
  if (strike.mode === 'lastpin') {
    const rows = [...strike.standings].sort((a, b) => b.score - a.score);
    return `<p class="strike-board-head">FIRST TO ${strike.target}</p>
      <ol class="strike-board-list">${boardRows(rows).map(row => `<li><span class="ball-dot" style="background:${colourOf(row.side)}"></span><span class="name">${safe(sideLabel(strike, row.side))}${strike.teams.length ? `<small>${safe(row.members.map(member => member.name).join(', '))}</small>` : ''}</span>${pips(row.score, strike.target)}</li>`).join('')}${boardMore(rows)}</ol>`;
  }
  const rack = strike.rack;
  if (!rack) return '';
  const rolling = strike.phase === 'roll' && strike.last;
  const left = rolling ? strike.last.before.length : strike.pins.length;
  const stage = rack.stage === 'heat' ? `HEAT ${rack.heat + 1} OF ${strike.heats.length}` : rack.stage === 'final' ? 'THE FINAL' : `FIRST TO ${strike.target}`;
  const activeSide = strike.active?.side ?? strike.last?.side;
  // Heats and a final (6+ bowlers): a simple bracket under the rack.
  const bracket = strike.format !== 'heats' ? '' : `<ol class="strike-bracket">${strike.heats.map((sides, index) => {
    const done = strike.racks.find(entry => entry.stage === 'heat' && entry.heat === index);
    const now = rack.stage === 'heat' && rack.heat === index;
    return `<li class="${now ? 'now' : ''}"><span>Heat ${index + 1}</span> ${done ? `<b>${safe(sideLabel(strike, done.winner))}</b>` : now ? 'playing now' : `${sides.length} bowlers`}</li>`;
  }).join('')}<li class="${rack.stage === 'final' ? 'now' : ''}"><span>Final</span> ${strike.finalists.length ? safe(listNames(strike.finalists.map(side => sideLabel(strike, side)))) : 'the heat winners'}</li></ol>`;
  return `<p class="strike-pins-left"><strong data-pins-left>${left}</strong> <span>${left === 1 ? 'pin' : 'pins'} left</span></p>
    <p class="strike-board-head">RACK ${rack.no} · ${stage}</p>
    ${miniMap(strike, rolling ? strike.last.before : strike.pins)}
    <ol class="strike-board-list order">${rack.order.map(row => `<li class="${row.side === activeSide ? 'now' : ''}${row.in ? '' : ' out'}"><span class="ball-dot" style="background:${colourOf(row.side)}"></span><span class="name">${safe(sideLabel(strike, row.side))}${strike.teams.length ? `<small>${row.members.map(member => `${safe(member.name)} ${marksPips(member.marks, member.out)}`).join(' ')}</small>` : ''}</span>${strike.teams.length ? '' : marksPips(row.members[0].marks, row.members[0].out)}${rack.stage === 'race' ? `<b class="wins">${strike.wins[row.side] ?? 0}</b>` : ''}</li>`).join('')}</ol>${bracket}`;
}
/** Final Pin's top-down mini map of the standing pins, for planning the next ball. */
function miniMap(strike, pins) {
  const lane = strike.lane;
  const scale = 46 / lane.halfWidth;
  const y0 = LANE.headY - 0.3;
  return `<svg class="strike-minimap" viewBox="0 0 100 ${Math.round((lane.deckEnd - y0) * scale) + 8}" aria-hidden="true">
    <rect x="2" y="2" width="96" height="${Math.round((lane.deckEnd - y0) * scale) + 4}" rx="4"/>
    ${pins.map(pin => `<circle cx="${(50 + pin.x * scale).toFixed(1)}" cy="${(4 + (lane.deckEnd - pin.y) * scale).toFixed(1)}" r="1.9"/>`).join('')}</svg>`;
}

/** The headline call once the balls have settled (shown on the TV and the phones). */
function wideCall(strike) {
  const last = strike.last;
  if (!last) return null;
  if (last.mode === 'storm') {
    const best = Object.entries(last.credits ?? {}).sort((a, b) => b[1] - a[1])[0];
    return {big: `${last.knocked} PINS DOWN`, small: best && best[1] ? `Most this throw: ${sideLabel(strike, best[0])} (${best[1]})` : 'Nobody scored this throw.', cls: 'call-strike'};
  }
  if (last.mode === 'lastpin') {
    if (!last.touch) return {big: 'NO TOUCH', small: `Nobody reached the pin. Round ${last.round} again.`, cls: 'call-miss'};
    const names = listNames(last.touch.sides.map(side => sideLabel(strike, side)));
    return last.touch.sides.length > 1 ? {big: 'A TIE!', small: `${names} touched in the same instant. Both win round ${last.round}.`, cls: 'call-spare'}
      : {big: 'FIRST TO THE PIN!', small: `${names} ${strike.teams.length ? 'win' : 'wins'} round ${last.round}.`, cls: 'call-strike'};
  }
  if (last.call === 'rack') return {big: 'FINAL PIN!', small: `${last.name} clears the rack${strike.teams.length ? ` for ${last.sideName}` : ''}.`, cls: 'call-strike'};
  if (last.call === 'out') return {big: 'OUT', small: `${last.name} hit nothing for the third time and is out of this rack.`, cls: 'call-miss'};
  if (last.call === 'mark') return {big: 'MISSED', small: `${last.name} hit nothing: strike-out mark ${last.marks} of ${FINAL_PIN_MARKS}.`, cls: 'call-miss'};
  return {big: pinWord(last.knocked).toUpperCase(), small: `${last.left} left.`, cls: ''};
}

function wideTitle(strike) {
  const v = strike.volley;
  if (strike.mode === 'storm') return {eyebrow: `PIN STORM · THROW ${v?.throwNo ?? strike.last?.throwNo ?? 1} OF ${STORM_THROWS}`, title: strike.phase === 'roll' ? 'Here they go!' : 'Everyone, throw!'};
  if (strike.mode === 'lastpin') {
    const round = v?.round ?? strike.last?.round ?? 1;
    return {eyebrow: `LAST PIN STANDING · ROUND ${round}${v?.replayOf ? ' AGAIN' : ''} · FIRST TO ${strike.target}`, title: strike.phase === 'roll' ? 'Who touches first?' : 'Everyone, throw!'};
  }
  const rack = strike.rack;
  const bowler = strike.active ?? (strike.last ? {name: strike.last.name, side: strike.last.side} : null);
  const team = strike.teams.length && bowler ? ` (${sideLabel(strike, bowler.side)})` : '';
  return {eyebrow: `FINAL PIN · RACK ${rack?.no ?? 1}${rack?.stage === 'heat' ? ` · HEAT ${rack.heat + 1}` : rack?.stage === 'final' ? ' · THE FINAL' : ''}`, title: bowler ? `${bowler.name}${team}` : 'Final Pin', face: bowler};
}

/** The forfeit or rack result the TV announces once, while the next rack starts. */
function rackNews(strike) {
  const done = strike.racks?.at(-1);
  if (!done || strike.phase !== 'aim' || strike.rack?.balls !== 0) return '';
  const who = sideLabel(strike, done.winner);
  const stage = done.stage === 'heat' ? `heat ${done.heat + 1}` : `rack ${done.no}`;
  return `<p class="strike-news" role="status">${safe(who)} ${strike.teams.length ? 'win' : 'wins'} ${stage}${done.forfeit ? ' as the last one left in' : ''}.</p>`;
}

function wideTv(strike, state, {serverNow}) {
  const {eyebrow, title, face: who} = wideTitle(strike);
  const rolling = strike.phase === 'roll' && strike.last;
  const call = rolling ? wideCall(strike) : null;
  const shown = rolling && callShown(strike, serverNow, reducedMotion());
  const v = strike.volley;
  const lockins = v ? `<div class="strike-lockins" role="status">${windowBar(v, serverNow)}<ul>${v.bowlers.map(row => `<li class="${row.locked ? 'locked' : ''}${row.here ? '' : ' away'}"><span class="ball-dot" style="background:${colourFor(strike)(row.id)}"></span>${safe(row.name)}${computerTag(row)} <b>${row.locked ? '✓ locked in' : row.here ? 'aiming…' : 'away'}</b></li>`).join('')}</ul>
    ${strike.canRollNow ? '<button type="button" class="button outline small" data-action="strike-rollnow">Roll now</button>' : ''}</div>` : '';
  const idle = strike.mode === 'finalpin' && strike.idle && strike.activeConnected !== false && strike.active ? `<p class="strike-nudge" role="status">${safe(strike.active.name)}, it’s your ball. Tap Stop on your phone.</p>` : '';
  return `<section class="strike-stage strike-tv strike-wide" data-strike-game="${safe(strike.gameId)}" data-strike-mode="${safe(strike.mode)}" data-strike-phase="${safe(strike.phase)}" data-strike-revision="${strike.revision}">
    <header class="strike-hud">
      <div class="strike-now">${who ? face(who) : ''}<div><p class="strike-eyebrow">${safe(eyebrow)}</p><h1>${safe(title)}</h1>${who ? computerTag(who) : ''}</div></div>
      <div class="strike-callout" data-strike-call ${shown ? '' : 'hidden'} role="status">${call ? `<strong class="${call.cls}">${safe(call.big)}</strong><span>${safe(call.small)}</span>` : ''}</div>
    </header>
    <div class="strike-wide-body">
      <div class="strike-alley" data-strike-alley>${flatWide(strike, colourFor(strike))}</div>
      <aside class="strike-board">${wideBoard(strike)}</aside>
    </div>
    <p class="strike-mode-line">${safe(strikeModeOf(strike.mode).tv)}</p>
    ${rackNews(strike)}${lockins}${idle}${absentControls(strike, {host: true})}
    ${strike.canSkip ? '<div class="strike-tv-foot"><button type="button" class="button outline small strike-skip" data-action="advance">Skip replay</button></div>' : ''}
  </section>`;
}

function widePhone(strike, state, {serverNow, canControl}) {
  const me = state.player?.id;
  const mine = runFor(strike, state);
  const v = strike.volley;
  const mode = strikeModeOf(strike.mode);
  const lane = strike.lane;
  const head = (eyebrow, title, detail) => `<div class="strike-phone-head"><p class="strike-eyebrow">${safe(eyebrow)}</p><h1>${safe(title)}</h1><p>${detail}</p></div>`;
  if (mine) {
    // This phone's throw: the same meters as Classic, on a picture of the wide lane.
    const active = strike.active?.id === me ? strike.active : {zoneCentre: v.zoneCentre, spot: v.spot};
    const pins = strike.mode === 'storm' ? stormRack() : strike.mode === 'lastpin' ? v.pins : strike.pins;
    const eyebrow = strike.mode === 'storm' ? `YOUR THROW · ${v.throwNo} OF ${STORM_THROWS}` : strike.mode === 'lastpin' ? `ROUND ${v.round} · FIRST TO ${strike.target}` : `YOUR BALL · RACK ${strike.rack.no}`;
    const title = strike.mode === 'storm' ? 'Knock down all you can' : strike.mode === 'lastpin' ? 'Be first to the pin' : `${pinWord(strike.pins.length)} left`;
    const marks = strike.mode === 'finalpin' ? ` · Marks ${marksPips(strike.active.marks ?? 0, false)}` : '';
    const timer = v ? ` ${windowBar(v, serverNow)}` : '';
    const lanePicture = widePhoneLane(lane, {pins, spot: active.spot, aimed: aimedFor(mine),
      others: v ? v.bowlers.filter(row => row.id !== me).map(row => row.spot) : [],
      targetY: strike.mode === 'lastpin' ? v.pins[0].y : LANE.headY,
      label: `The lane. Your start spot is ${spotName(active.spot / lane.halfWidth * 0.5).toLowerCase()}. ${pinWord(pins.length)} standing.`});
    return `<section class="strike-stage strike-phone" data-strike-game="${safe(strike.gameId)}" data-strike-mode="${safe(strike.mode)}" data-strike-phase="aim" data-strike-own data-strike-meter data-strike-step="${safe(mine.step)}">
      ${head(eyebrow, title, `Start spot: ${safe(spotName(active.spot / lane.halfWidth * 0.5))}${marks}${mine.error ? ` · <span class="strike-error" role="alert">${safe(mine.error)}</span>` : ''}`)}${timer}
      <div class="strike-aim-area">${lanePicture}${meterControls(mine, active)}</div>
    </section>`;
  }
  if (run && turnFor(strike, state)?.throwId !== run.throwId) run = undefined;
  const playing = Boolean(strike.viewer);
  let eyebrow = mode.name.toUpperCase();
  let title = 'Watch the TV';
  let detail = safe(mode.phone);
  if (!playing) { title = 'Watching'; detail = 'You’re watching this match. You’ll join the next game.'; }
  else if (strike.phase === 'aim' && v) {
    const waiting = v.bowlers.filter(row => !row.locked).length;
    title = v.locked ? 'Locked in' : 'Throw window';
    detail = v.locked ? `${waiting ? `Waiting for ${waiting} more…` : 'Rolling…'} Watch the TV.` : 'Get ready.';
  } else if (strike.phase === 'aim' && strike.mode === 'finalpin') {
    const order = strike.rack?.upNext ?? [];
    const place = order.indexOf(strike.viewer.side);
    const myRow = strike.rack?.order.flatMap(row => row.members).find(member => member.id === me);
    title = strike.playing === false ? 'Not in this rack' : myRow?.out ? 'Out of this rack' : `${strike.active?.name ?? 'Someone'} is bowling`;
    detail = strike.playing === false ? 'You’re in a later heat or the final. Watch the TV.'
      : myRow?.out ? 'Three strike-out marks. You’re back in for the next rack.'
      : `${place === 0 ? 'You’re up next.' : place > 0 ? `You’re ${place + 1}${['st', 'nd', 'rd'][place] ?? 'th'} in line.` : 'Watch the TV.'} Marks ${marksPips(myRow?.marks ?? 0, false)}`;
  } else if (strike.phase === 'roll' && strike.last) {
    const shown = callShown(strike, serverNow);
    const last = strike.last;
    title = shown ? (wideCall(strike)?.big ?? 'Done') : 'Rolling…';
    if (!shown) detail = 'Watch the TV.';
    else if (last.mode === 'storm') detail = last.credits?.[me] !== undefined ? `You knocked down ${pinWord(last.credits[me])}.` : 'You sat this throw out.';
    else if (last.mode === 'lastpin') detail = safe(wideCall(strike).small);
    else detail = last.id === me ? safe(wideCall(strike).small) : safe(`${last.name}: ${wideCall(strike).small}`);
  }
  const own = playing ? (strike.mode === 'storm' ? strike.standings.find(row => row.side === strike.viewer.side)?.score
    : strike.mode === 'lastpin' ? strike.standings.find(row => row.side === strike.viewer.side)?.score : strike.wins?.[strike.viewer.side] ?? 0) : undefined;
  const ownLabel = strike.mode === 'storm' ? (strike.teams.length ? 'Team pins' : 'Your pins') : strike.mode === 'lastpin' ? (strike.teams.length ? 'Team rounds' : 'Rounds won') : (strike.teams.length ? 'Team racks' : 'Racks won');
  return `<section class="strike-stage strike-phone" data-strike-game="${safe(strike.gameId)}" data-strike-mode="${safe(strike.mode)}" data-strike-phase="${safe(strike.phase)}" data-strike-watching>
    ${head(eyebrow, title, detail)}
    ${own !== undefined ? `<div class="strike-own"><span>${ownLabel}</span><strong>${own}</strong>${strike.teams.length ? `<span class="strike-queue">${safe(sideLabel(strike, strike.viewer.side))}</span>` : ''}</div>` : ''}
    ${strike.canRollNow ? '<button type="button" class="button outline" data-action="strike-rollnow">Roll now</button>' : ''}
    ${absentControls(strike, {host: false})}
    ${strike.canSkip && canControl ? '<button type="button" class="button outline small strike-skip" data-action="advance">Skip replay</button>' : ''}
  </section>`;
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
  context = {...ctx, strike, game: state.game};
  const serverNow = ctx.now ?? Date.now();
  const finished = strike.phase === 'finished';
  if (finished) {
    return `<section class="strike-stage ${host ? 'strike-tv' : 'strike-phone'}" data-strike-game="${safe(strike.gameId)}" data-strike-mode="${safe(strike.mode ?? 'classic')}" data-strike-phase="finished">${results(strike, state, {host, canControl, icons})}</section>`;
  }
  if (isWide(strike)) return host ? wideTv(strike, state, {serverNow}) : widePhone(strike, state, {serverNow, canControl});
  const last = strike.last;
  const rolling = strike.phase === 'roll' && last;
  const shownCall = rolling && callShown(strike, serverNow, host && reducedMotion());
  const bowler = strike.active ?? (rolling ? {id: last.id, card: last.card, name: last.name, sideName: last.sideName, frame: last.frame, ball: last.ball} : null);
  const teamName = strike.teams?.length && bowler ? ` (${bowler.sideName})` : '';
  if (host) {
    const call = rolling ? CALLS[last.call] || pinWord(last.knocked).toUpperCase() : '';
    const idle = strike.idle && strike.activeConnected !== false && strike.active ? `<p class="strike-nudge" role="status">${safe(strike.active.name)}, it’s your ball. Tap Stop on your phone.</p>` : '';
    return `<section class="strike-stage strike-tv" data-strike-game="${safe(strike.gameId)}" data-strike-mode="classic" data-strike-phase="${safe(strike.phase)}" data-strike-revision="${strike.revision}">
      <header class="strike-hud">
        <div class="strike-now">${bowler ? face(bowler) : ''}<div><p class="strike-eyebrow">FRAME ${bowler?.frame ?? strike.round} OF ${strike.frames} · BALL ${bowler?.ball ?? 1}</p>
          <h1>${bowler ? safe(bowler.name + teamName) : 'Bowling'}</h1>${bowler ? computerTag(bowler) : ''}</div></div>
        <div class="strike-callout" data-strike-call ${shownCall ? '' : 'hidden'} role="status">${rolling ? `<strong class="call-${safe(last.call)}">${safe(call)}</strong><span>${safe(pinSummary(last))}${last.launch.perfect ? ' · Perfect power' : ` · ${safe(last.word)}`}</span>` : ''}</div>
        <div class="strike-hud-side">${!rolling && last ? `<p class="strike-lastball" data-strike-last><span>LAST BALL</span> ${safe(last.name)}: ${safe(pinSummary(last))}</p>` : ''}
        ${strike.upNext?.length ? `<p class="strike-upnext"><span>UP NEXT</span> ${strike.upNext.map(row => safe(row.name)).join(' · ')}</p>` : ''}</div>
      </header>
      <div class="strike-alley" data-strike-alley>${flatLane(strike, colourFor(strike))}</div>
      ${idle}${absentControls(strike, {host})}
      <div class="strike-tv-foot">${scorecard(strike, {highlight: bowler?.card ?? bowler?.id})}
        ${strike.canSkip ? '<button type="button" class="button outline small strike-skip" data-action="advance">Skip replay</button>' : ''}</div>
    </section>`;
  }
  // The phone.
  const mine = runFor(strike, state);
  const own = strike.cards.find(card => card.id === (strike.viewer?.side ?? state.player?.id));
  if (!mine) {
    if (run && strike.active?.throwId !== run.throwId) run = undefined;
    const justMine = rolling && last.id === state.player?.id;
    const title = justMine ? (shownCall ? (CALLS[last.call] || pinWord(last.knocked)) : 'Rolling…') : bowler ? `${bowler.name} is bowling` : 'Next ball';
    const detail = justMine ? (shownCall ? pinSummary(last) + (last.launch.perfect ? ' Perfect power!' : ' ' + last.word + '.') : 'Watch the TV.') : 'Watch the TV.';
    const place = strike.upNext?.findIndex(row => row.id === state.player?.id) ?? -1;
    return `<section class="strike-stage strike-phone" data-strike-game="${safe(strike.gameId)}" data-strike-mode="classic" data-strike-phase="${safe(strike.phase)}" data-strike-watching>
      <div class="strike-watch-art" aria-hidden="true"></div>
      <div class="strike-phone-head"><p class="strike-eyebrow">${justMine ? 'YOUR BALL' : `FRAME ${strike.round} OF ${strike.frames}`}</p>
        <h1 class="${justMine && shownCall ? 'call-' + safe(last.call) : ''}">${safe(title)}</h1><p>${safe(detail)}</p></div>
      ${own ? `<div class="strike-own"><span>${own.team ? safe(own.name) : 'Your score'}</span><strong>${own.total}</strong>${place >= 0 ? `<span class="strike-queue">${place === 0 ? 'You’re up next' : `${place + 1} balls away`}</span>` : ''}</div>${phoneFrames(strike, own)}` : '<p class="strike-wait-note">You’re watching this match. You’ll join the next game.</p>'}
      ${absentControls(strike, {host})}
      ${strike.canSkip && canControl ? '<button type="button" class="button outline small strike-skip" data-action="advance">Skip replay</button>' : ''}
    </section>`;
  }
  const active = strike.active;
  return `<section class="strike-stage strike-phone" data-strike-game="${safe(strike.gameId)}" data-strike-mode="classic" data-strike-phase="aim" data-strike-own data-strike-meter data-strike-step="${safe(mine.step)}">
    <div class="strike-phone-head"><p class="strike-eyebrow">YOUR BALL · FRAME ${active.frame} · BALL ${active.ball}${strike.teams?.length ? ` · ${safe(active.sideName.toUpperCase())}` : ''}</p>
      <h1>${active.fullRack ? 'Go for a strike' : `${pinWord(active.pins.length)} to clear`}</h1>
      <p>Start spot: ${safe(spotName(active.spot))}${mine.error ? ` · <span class="strike-error" role="alert">${safe(mine.error)}</span>` : ''}</p></div>
    <div class="strike-aim-area">${phoneLane(active, aimedFor(mine))}${meterControls(mine, active)}</div>
  </section>`;
}

/** The ball and frame the TV caption names. */
export function strikeCaption(strike) {
  if (!strike) return 'Bowling';
  if (strike.phase === 'roll') return strike.last?.balls?.length > 1 ? 'Balls rolling' : 'Ball rolling';
  if (strike.phase === 'finished') return strike.mode === 'classic' || !strike.mode ? 'Final scores' : 'Result';
  if (strike.volley) return 'Everyone throws';
  return strike.active ? `${strike.active.name} to bowl` : 'Next ball';
}
