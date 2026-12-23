// Pinfall Party views: the TV alley and scorecard, and the phone's aim and power meters.
//
// Nothing here decides an outcome. The phone reads its two meters from its own clock at the moment Stop is
// pressed and sends {throwId, aim, power, style}; the server applies the start spot and perfect zone, rolls the
// ball once and publishes the pins. The TV re-runs the same deterministic simulation (public/strike-sim.js) only
// to animate it, and always comes to rest on the pins the server stored.
//
// Stage 2 adds the wide-lane modes (Pin Storm, Last Pin Standing, Final Pin) and Teams. They share the phone's
// meters and Stop button, and the TV has a board for the mode: live pin counts, round wins, or the pins left and
// the strike-out marks. The TV's lane is the 3D alley (strike-alley.js; the owner kept it, 23 December 2026); where 3D
// cannot run, or somebody asked for less motion, it is the same lane drawn flat (bowl-lane.js).
import { bowlingBeat, bowlingClip, callClip, hushRoll, playBowling } from './bowling-sound.js';
import {avatarOf, computerTag, face} from './player-face.js';
import {mountBowlLane, phoneAimX, phoneLane} from './bowl-lane.js';
import {looksLikeTvBrowser} from './device.js';
import {replayButtons} from './game-night.js';
import {frameAt, laneFor, LANE, rackPins, simulate, TICKS_PER_SECOND} from './strike-sim.js';
import {pinKicks} from './strike-render.js';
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
// The phone's aiming picture (bowl-lane.js): the lane as the bowler sees it, with the pins that are still up.
const CLASSIC = laneFor(4);
const FULL_RACK = rackPins();
// Where the swinging arrow's tip is drawn for an aim: set by whichever lane picture the phone drew last.
let aimPx = aim => phoneAimX(CLASSIC, aimTarget(run?.spot ?? 0, aim));
function aimPicture(lane, {pins, spot, aimed, targetY = LANE.headY, others, colour, label, full, alley}) {
  const spread = aimSpreadFor(lane);
  aimPx = aim => phoneAimX(lane, aimTarget(spot, aim, spread), targetY);
  const up = new Set(pins.map(pin => pin.n));
  return phoneLane(lane, {pins, spot, others, colour, targetY, alley, label: safe(label), ghosts: full?.filter(pin => !up.has(pin.n)),
    targetX: aimed === undefined ? spot : aimTarget(spot, aimed, spread)});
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
  const sim = {...result, down, replayFrom, kicks: pinKicks(result.frames, down)};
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

/** The scene the TV shows while bowlers aim: standing pins and each waiting ball at its start spot. */
function setupScene(strike) {
  if (strike.mode === 'classic' || !strike.mode) {
    return strike.active ? {pins: strike.active.pins, balls: [{id: strike.active.id, x: strike.active.spot}]} : {pins: [], balls: []};
  }
  if (strike.volley) {
    return {pins: strike.volley.pins ?? stormRack(strike.lane), balls: strike.volley.bowlers.map(row => ({id: row.id, x: row.spot}))};
  }
  return {pins: strike.pins ?? [], balls: strike.active ? [{id: strike.active.id, x: strike.active.spot}] : []};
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
let flatLane;
let tvState;
let previousBowlingBeat;

// Live rolls sample the server timeline. Park the loop as soon as the
// camera settles. A new snapshot, resize or context loss wakes it once.
function wakeAlley() {
  if (tvState && !tvLoop) tvLoop = requestAnimationFrame(tvTick);
}

let calledThrow;
/** The rumble, the crash, the gutter and the room's cheer, in time with the picture. */
function soundTheRoll(play, serverNow, reduced) {
  const audio = tvState.audio?.(), last = play.last;
  if (play.stage === 'live' && play.sim) {
    const {pins, balls} = frameAt(play.sim.frames, play.tick), half = (last.lane ?? CLASSIC).halfWidth;
    const pulse = bowlingBeat(previousBowlingBeat, {id: last.throwId, tick: play.tick, balls: balls.length,
      down: pins.filter(pin => pin[2]).length, gutters: play.sim.balls.filter((ball, index) => ball.gutter && Math.abs(balls[index][0]) > half).length});
    previousBowlingBeat = pulse.next;
    if (!pulse.cue) return;
    // One ball falls silent as it lands; in a volley the others are still rolling.
    if (pulse.cue === 'pins' || balls.length === 1 && pulse.cue === 'gutter') hushRoll();
    playBowling(audio, bowlingClip(pulse, last.after.filter(pin => pin.down).length), {rolls: pulse.cue === 'roll'});
  } else if (last && calledThrow !== last.throwId && ['replay', 'rest'].includes(play.stage)) {
    calledThrow = last.throwId;
    hushRoll();
    // Only for a throw the room has just watched, never on joining or coming back to the page.
    if (previousBowlingBeat?.id === last.throwId || reduced && serverNow - last.rolledAt < 1500) playBowling(audio, callClip(last));
  }
}

function tvTick() {
  tvLoop = 0;
  const root = document.querySelector('.strike-stage.strike-tv');
  if (!root || !tvState?.strike) return;
  const strike = tvState.strike;
  const reduced = reducedMotion();
  const serverNow = Date.now() + (tvState.offset ?? 0);
  const play = withSim(playbackAt(strike, serverNow, {reduced}));
  soundTheRoll(play, serverNow, reduced);
  play.setup = setupScene(strike);
  play.setupKey = play.setup.balls.map(ball => ball.id + ':' + ball.x).join(',') + '/' + play.setup.pins.length;
  const moving = alley?.draw(play, tvState.view);
  const dropping = root.querySelector('[data-strike3d="ready"]') ? false
    : flatLane?.draw(play, {lane: (strike.phase === 'roll' ? strike.last?.lane : undefined) ?? strike.lane ?? CLASSIC, lookOf, reduced});
  if (play.stage === 'live' && moving !== undefined) alleyPace();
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
  if (!reduced && (play.stage === 'live' || play.stage === 'replay' || moving || dropping)) wakeAlley();
}

/** A ball's colour and its bowler's mascot, for the flat lane. */
const lookOf = id => ({colour: tvState.view.colourOf(id), avatar: avatarOf({id})});

// The 3D alley is only worth having while it runs: a TV stick that cannot draw about nine pictures a second through a
// whole throw goes over to the flat lane, and stays there until the page is loaded again.
const pace = {throwId: '', last: 0, slow: 0, frames: 0};
let tooSlow = false;
function alleyPace() {
  const now = nowMs(), id = tvState.strike.last?.throwId;
  if (pace.throwId !== id) Object.assign(pace, {throwId: id, last: now, slow: 0, frames: 0});
  const gap = now - pace.last;
  pace.last = now;
  if (!gap) return;
  pace.frames++;
  if (gap > 110) pace.slow++;
  if (pace.frames < 12 || pace.slow < pace.frames * 0.7 || !looksLikeTvBrowser(globalThis.navigator?.userAgent)) return;
  tooSlow = true;
  alley?.dispose();
  alley = undefined;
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
  if (flatLane && (flatLane.key !== key || !stage)) { flatLane.dispose(); flatLane = undefined; }
  if (stage) { try { flatLane ??= mountBowlLane({key, alley:strike.alley, wake:wakeAlley}); flatLane.attach(stage); } catch { flatLane = undefined; } } // no canvas: the board still tells the match
  if (stage && !alley && !tooSlow && !reducedMotion() && alleyLoading !== key && alleyFailed !== key) {
    alleyLoading = key;
    const lane = strike.lane ?? laneFor(4);
    import('./strike-alley.js').then(module => {
      if (alleyLoading !== key) return;
      const current = document.querySelector('[data-strike-alley]');
      if (current && !alley && !reducedMotion()) {
        alley = module.mountStrikeAlley({key, lane, alley:strike.alley, wake:wakeAlley});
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
  flatLane?.dispose();
  flatLane = undefined;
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

const CARD_ROWS = 8;
/** Classic's full card. `places` puts the best first, with their place in front. */
function scorecard(strike, {places = new Map()} = {}) {
  const count = strike.frames, last = places.size + 1;
  const cards = [...strike.cards].sort((a, b) => (places.get(a.id) ?? last) - (places.get(b.id) ?? last));
  const rows = cards.map(card => {
    const frames = Array.from({length: count}, (_, index) => `<td class="frame${index === count - 1 ? ' last' : ''}"><span class="boxes">${frameBoxes(card.frames[index], index === count - 1)}</span>${frameScore(card.frames[index])}</td>`).join('');
    const members = card.members ? ` <small class="team-members">${safe(card.members.map(member => member.name).join(', '))}</small>` : '';
    return `<tr class="${places.get(card.id) === 1 ? 'won' : ''}${card.dnf ? ' dnf' : ''}"><th scope="row"><div><b>${places.get(card.id) ?? '–'}</b>${boardWho(strike, card.id)}<span class="name">${safe(card.name)}${members}${card.dnf ? ' <small>did not finish</small>' : ''}</span></div></th>${frames}<td class="total">${card.total}</td></tr>`;
  }).join('');
  // The names keep most of the room; a match of three or five frames has more to give them.
  return `<table class="strike-card${count === 10 ? ' ten' : ''}${cards.length <= 4 ? ' few' : cards.length > 6 ? ' many' : ''}"><caption class="sr-only">Scorecard</caption>
    <colgroup><col class="who"><col span="${count}"><col class="sum"></colgroup>
    <thead class="sr-only"><tr><th scope="col">${strike.teams?.length ? 'Team' : 'Bowler'}</th>${Array.from({length: count}, (_, index) => `<th scope="col">${index + 1}</th>`).join('')}<th scope="col">Total</th></tr></thead><tbody>${rows}</tbody></table>`;
}

/** The TV's last page, after the shared podium (ceremony.js): who won and what everybody finished on. */
function results(strike, state, {canControl, icons}) {
  const all = strike.results ?? [], teams = Boolean(strike.teams?.length);
  // With Teams, one row per team (its members share the place).
  const rows = teams ? [...new Map(all.map(row => [row.side, {...row, id: row.side, name: row.sideName,
    members: all.filter(other => other.side === row.side).map(other => other.name)}])).values()] : all;
  const winners = rows.filter(row => row.rank === 1);
  const headline = !winners.length ? 'Match over' : winners.length > 2 ? 'A tie at the top!' : winners.length > 1 ? `${winners[0].name} and ${winners[1].name} tie!`
    : `${winners[0].name} ${teams ? 'win' : 'wins'}!`;
  const replay = `<div class="actions">${canControl ? replayButtons(state, icons) : '<button class="button outline" data-action="leave">Back to home</button>'}</div>`;
  // Bowling keeps its scorecard: up to eight cards are the results, best first. More than that is the plain list.
  if (strike.mode === 'classic' && strike.cards.length <= CARD_ROWS) return `<div class="game-panel results strike-results"><h1>${safe(headline)}</h1>${scorecard(strike, {places: new Map(rows.map(row => [row.id, row.rank]))})}${replay}</div>`;
  const columns = rows.length > 36 ? 4 : rows.length > 24 ? 3 : rows.length > 12 ? 2 : 1, limit = 47;
  return `<div class="game-panel results dash-results strike-results"${columns > 1 ? ` data-columns style="--columns:${columns};--deep:${Math.ceil(Math.min(rows.length, limit + 1) / columns)}"` : ''}><h1>${safe(headline)}</h1>
    <ol class="ranking">${rows.slice(0, limit).map(row => `<li><span>${teams ? boardWho(strike, row.id) : face(row)}${row.rank}. ${safe(row.name)}${teams ? '' : computerTag(row)}${row.members ? ` <small>${safe(row.members.join(', '))}</small>` : ''}</span><strong>${safe(row.finish ?? String(row.total))}</strong></li>`).join('')}${rows.length > limit ? `<li class="dash-more">and ${rows.length - limit} more. Your place is on your phone.</li>` : ''}</ol>${replay}</div>`;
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
    : `<div class="strike-styles" role="radiogroup" aria-label="Control style">${strikeStyleIds.map(id => `<button type="button" role="radio" aria-checked="${id === mine.style}" class="strike-style${id === mine.style ? ' chosen' : ''}" aria-label="${safe(STYLE_NAMES[id])}: ${safe(STYLE_HELP[id])}" data-action="strike-style" data-strike-style="${id}" ${mine.step === 'sending' ? 'disabled' : ''}>${safe(STYLE_NAMES[id])}${strikeStyles[id].icon ? ` <span aria-hidden="true">${safe(strikeStyles[id].icon)}</span>` : ''}</button>`).join('')}</div>`;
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
  return `<div class="strike-controls${pick ? ' picking' : ''}">${control}${styles}</div>`;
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

/** Who a board row is for: a mascot ringed in their ball's colour, or a team's colour. */
const boardWho = (strike, side) => strike.teams?.length ? `<span class="ball-dot" style="background:${colourFor(strike)(side)}"></span>`
  : `<span class="strike-ball-ring" style="--ball:${colourFor(strike)(side)}">${face({id: side, name: sideLabel(strike, side)})}</span>`;
const boardName = (strike, side, members) => `<span class="name">${safe(sideLabel(strike, side))}${members ? `<small>${members}</small>` : ''}</span>`;
const memberNames = row => safe(row.members.map(member => member.name).join(', '));

/** Classic: everyone's total, with the marks of their latest frames. The full scorecard is on the results page. */
function classicBoard(strike, now) {
  const from = Math.max(0, Math.min(strike.frames, Math.max(strike.round ?? 1, 5)) - 5);
  return `<ol class="strike-board-list classic">${strike.cards.map(card => `<li class="${card.id === now ? 'now' : ''}${card.dnf ? ' out' : ''}">${boardWho(strike, card.id)}
    ${boardName({...strike, bowlers: strike.cards}, card.id)}<strong>${card.soFar}</strong>
    <span class="strike-marks-line">${Array.from({length: Math.min(5, strike.frames)}, (_, index) => {
      const marks = (card.frames[from + index]?.marks ?? []).filter(mark => mark !== '');
      return `<span class="frame${from + index + 1 === strike.round ? ' now' : ''}">${marks.map(mark => `<i class="${mark === 'X' ? 'strike' : mark === '/' ? 'spare' : ''}">${safe(mark)}</i>`).join('')}</span>`;
    }).join('')}</span></li>`).join('')}</ol>`;
}

/** The TV's board beside the lane. */
function wideBoard(strike) {
  if (strike.mode === 'storm' || strike.mode === 'lastpin') {
    const storm = strike.mode === 'storm';
    const rows = [...strike.standings].sort((a, b) => b.score - a.score);
    return `<p class="strike-board-head">${storm ? 'Pins down' : `First to ${strike.target}`}</p>
      <ol class="strike-board-list">${boardRows(rows).map(row => `<li>${boardWho(strike, row.side)}${boardName(strike, row.side, strike.teams.length ? memberNames(row) : '')}${storm
        ? `<strong data-live-for="${safe(row.members.map(member => member.id).join(' '))}" data-base="${row.score}">${row.score}</strong>` : pips(row.score, strike.target)}</li>`).join('')}${boardMore(rows)}</ol>`;
  }
  const rack = strike.rack;
  if (!rack) return '';
  const rolling = strike.phase === 'roll' && strike.last;
  const left = rolling ? strike.last.before.length : strike.pins.length;
  const stage = `First to ${strike.target}`; // heats have the bracket instead
  const activeSide = strike.active?.side ?? strike.last?.side;
  // Heats and a final (6+ bowlers): a simple bracket under the rack.
  const bracket = strike.format !== 'heats' ? '' : `<ol class="strike-bracket">${strike.heats.map((sides, index) => {
    const done = strike.racks.find(entry => entry.stage === 'heat' && entry.heat === index);
    const now = rack.stage === 'heat' && rack.heat === index;
    return `<li class="${now ? 'now' : ''}"><span>Heat ${index + 1}</span> ${done ? `<b>${safe(sideLabel(strike, done.winner))}</b>` : now ? 'playing now' : `${sides.length} bowlers`}</li>`;
  }).join('')}<li class="${rack.stage === 'final' ? 'now' : ''}"><span>Final</span> ${strike.finalists.length ? safe(listNames(strike.finalists.map(side => sideLabel(strike, side)))) : 'the heat winners'}</li></ol>`;
  return `<p class="strike-pins-left"><strong data-pins-left>${left}</strong> <span>${left === 1 ? 'pin' : 'pins'} left</span></p>
    ${bracket ? '' : `<p class="strike-board-head">${stage}</p>`}
    <ol class="strike-board-list order">${rack.order.map(row => `<li class="${row.side === activeSide ? 'now' : ''}${row.in ? '' : ' out'}">${boardWho(strike, row.side)}${boardName(strike, row.side,
      strike.teams.length ? row.members.map(member => `${safe(member.name)} ${marksPips(member.marks, member.out)}`).join(' ') : '')}${strike.teams.length ? '' : marksPips(row.members[0].marks, row.members[0].out)}${rack.stage === 'race' && strike.wins[row.side] ? `<b class="wins" aria-label="${strike.wins[row.side]} won">★${strike.wins[row.side]}</b>` : ''}</li>`).join('')}</ol>${bracket}`;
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
  if (strike.mode === 'storm') return {eyebrow: `Throw ${v?.throwNo ?? strike.last?.throwNo ?? 1} of ${STORM_THROWS}`, title: strike.phase === 'roll' ? 'Here they go!' : 'Everyone, throw!'};
  if (strike.mode === 'lastpin') return {eyebrow: `Round ${v?.round ?? strike.last?.round ?? 1}${v?.replayOf ? ' again' : ''}`, title: strike.phase === 'roll' ? 'Who’s first?' : 'Everyone, throw!'};
  const rack = strike.rack;
  const bowler = strike.active ?? (strike.last ? {id: strike.last.id, name: strike.last.name, side: strike.last.side} : null);
  const team = strike.teams.length && bowler ? ` (${sideLabel(strike, bowler.side)})` : '';
  return {eyebrow: rack?.stage === 'heat' ? `Heat ${rack.heat + 1}` : rack?.stage === 'final' ? 'The final' : `Rack ${rack?.no ?? 1}`, title: bowler ? `${bowler.name}${team}` : 'Final Pin', face: bowler};
}

/** The forfeit or rack result the TV announces once, while the next rack starts. */
function rackNews(strike) {
  const done = strike.racks?.at(-1);
  if (!done || strike.phase !== 'aim' || strike.rack?.balls !== 0) return '';
  const who = sideLabel(strike, done.winner);
  const stage = done.stage === 'heat' ? `heat ${done.heat + 1}` : `rack ${done.no}`;
  return `<p class="strike-news" role="status">${safe(who)} ${strike.teams.length ? 'win' : 'wins'} ${stage}${done.forfeit ? ' as the last one left in' : ''}.</p>`;
}

/**
 * The TV's page: the lane fills the screen between the curtain and the floor, with who is bowling on the left, the
 * board on the right and the call over the lane. The lane's box never changes size, so nothing makes it jump.
 */
function tvPage(strike, {who, eyebrow, title, call, shown, board, extra = ''}) {
  return `<section class="strike-stage strike-tv" data-strike-game="${safe(strike.gameId)}" data-strike-mode="${safe(strike.mode ?? 'classic')}" data-strike-phase="${safe(strike.phase)}" data-strike-revision="${strike.revision}">
    <div class="strike-alley" data-strike-alley></div>
    <header class="strike-hud">${who ? `<span class="strike-ball-ring" style="--ball:${colourFor(strike)(who.id)}">${face(who)}</span>` : ''}<div><h1>${safe(title)}</h1><p class="strike-eyebrow">${safe(eyebrow)}</p>${who ? computerTag(who) : ''}</div></header>
    <div class="strike-callout" data-strike-call ${shown ? '' : 'hidden'} role="status">${call ? `<strong class="${call.cls}" style="--letters:${call.big.length}">${safe(call.big)}</strong>${call.small ? `<span>${safe(call.small)}</span>` : ''}` : ''}</div>
    <aside class="strike-board">${board}</aside>
    ${extra}
    ${strike.canSkip ? '<button type="button" class="button outline small strike-skip" data-action="advance">Skip replay</button>' : ''}
  </section>`;
}
const nudge = strike => strike.idle && strike.activeConnected !== false && strike.active
  ? `<p class="strike-nudge" role="status">${safe(strike.active.name)}, it’s your ball. Tap Stop on your phone.</p>` : '';

function wideTv(strike, state, {serverNow}) {
  const {eyebrow, title, face: who} = wideTitle(strike);
  const rolling = strike.phase === 'roll' && strike.last;
  const v = strike.volley;
  // Everyone's mascot, beside the lane so the balls and the pins stay clear: bright with a tick once they have locked in.
  const lockins = v ? `<div class="strike-lockins" role="status"><ul>${v.bowlers.map(row => `<li class="${row.locked ? 'locked' : ''}${row.here ? '' : ' away'}">${`<span class="strike-ball-ring" style="--ball:${colourFor(strike)(row.id)}">${face(row)}</span>`}<span class="sr-only">${safe(row.name)}: ${row.locked ? 'locked in' : row.here ? 'aiming' : 'away'}</span></li>`).join('')}</ul>${windowBar(v, serverNow)}</div>` : '';
  // The rule in one line, before the first ball only.
  const rule = {storm: 'Everyone throws at once. Most of the hundred pins wins!', lastpin: 'First ball to touch the pin wins the round!', finalpin: 'Knock down the last pin to win!'}[strike.mode];
  const first = strike.phase === 'aim' && (v ? (v.throwNo ?? v.round) === 1 && !v.replayOf : strike.rack?.no === 1 && strike.rack.balls === 0);
  return tvPage(strike, {who, eyebrow, title, call: rolling ? wideCall(strike) : null, shown: rolling && callShown(strike, serverNow, reducedMotion()), board: wideBoard(strike),
    extra: `${first ? `<p class="strike-mode-line">${rule}</p>` : ''}${rackNews(strike)}${lockins}${strike.mode === 'finalpin' ? nudge(strike) : ''}${absentControls(strike, {host: true})}
      ${v && strike.canRollNow ? '<button type="button" class="button outline small strike-rollnow" data-action="strike-rollnow">Roll now</button>' : ''}`});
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
    const pins = strike.mode === 'storm' ? stormRack(strike.lane) : strike.mode === 'lastpin' ? v.pins : strike.pins;
    const eyebrow = strike.mode === 'storm' ? `Your throw · ${v.throwNo} of ${STORM_THROWS}` : strike.mode === 'lastpin' ? `Round ${v.round} · First to ${strike.target}` : `Your ball · Rack ${strike.rack.no}`;
    const title = strike.mode === 'storm' ? 'Knock down all you can' : strike.mode === 'lastpin' ? 'Be first to the pin' : `${pinWord(strike.pins.length)} left`;
    const marks = strike.mode === 'finalpin' ? `Misses ${marksPips(strike.active.marks ?? 0, false)}` : '';
    const timer = v ? ` ${windowBar(v, serverNow)}` : '';
    const lanePicture = aimPicture(lane, {alley: strike.alley, pins, spot: active.spot, aimed: aimedFor(mine), colour: colourFor(strike)(strike.teams.length ? strike.viewer?.side : me),
      others: v ? v.bowlers.filter(row => row.id !== me).map(row => row.spot) : [],
      targetY: strike.mode === 'lastpin' ? v.pins[0].y : LANE.headY,
      label: `The lane. Your start spot is ${spotName(active.spot / lane.halfWidth * 0.5).toLowerCase()}. ${pinWord(pins.length)} standing.`});
    return `<section class="strike-stage strike-phone" data-strike-game="${safe(strike.gameId)}" data-strike-mode="${safe(strike.mode)}" data-strike-phase="aim" data-strike-own data-strike-meter data-strike-step="${safe(mine.step)}">
      ${head(eyebrow, title, mine.error ? `<span class="strike-error" role="alert">${safe(mine.error)}</span>` : marks)}${timer}
      <div class="strike-aim-area">${lanePicture}${meterControls(mine, active)}</div>
    </section>`;
  }
  if (run && turnFor(strike, state)?.throwId !== run.throwId) run = undefined;
  const playing = Boolean(strike.viewer);
  // Whose ball it is; when everyone throws at once, your own.
  const watchedId = strike.mode === 'finalpin' ? (strike.active ?? strike.last)?.id : playing ? me : undefined;
  const watched = strike.bowlers.find(row => row.id === watchedId);
  let eyebrow = mode.name;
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
      : myRow?.out ? 'Three misses. You’re back in for the next rack.'
      : `${place === 0 ? 'You’re up next.' : place > 0 ? `You’re ${place + 1}${['st', 'nd', 'rd'][place] ?? 'th'} in line.` : 'Watch the TV.'} Misses ${marksPips(myRow?.marks ?? 0, false)}`;
  } else if (strike.phase === 'roll' && strike.last) {
    const shown = callShown(strike, serverNow);
    const last = strike.last;
    title = shown ? (wideCall(strike)?.big ?? 'Done') : 'Rolling…';
    if (!shown) detail = 'Watch the TV.';
    else if (last.mode === 'storm') detail = last.credits?.[me] !== undefined ? `You knocked down ${pinWord(last.credits[me])}.` : 'You sat this throw out.';
    else if (last.mode === 'lastpin') detail = safe(wideCall(strike).small);
    else detail = last.id === me ? safe(wideCall(strike).small) : safe(`${last.name}: ${wideCall(strike).small}`);
  }
  // Once the call is up, this throw counts on the phone too (the server adds it when the next one opens).
  const landed = strike.phase === 'roll' && callShown(strike, serverNow) ? strike.last : undefined;
  const own = playing ? (strike.mode === 'storm' ? (strike.standings.find(row => row.side === strike.viewer.side)?.score ?? 0) + (landed?.sideCredits?.[strike.viewer.side] ?? 0)
    : strike.mode === 'lastpin' ? strike.standings.find(row => row.side === strike.viewer.side)?.score : strike.wins?.[strike.viewer.side] ?? 0) : undefined;
  const ownLabel = strike.mode === 'storm' ? (strike.teams.length ? 'Team pins' : 'Your pins') : strike.mode === 'lastpin' ? (strike.teams.length ? 'Team rounds' : 'Rounds won') : (strike.teams.length ? 'Team racks' : 'Racks won');
  return `<section class="strike-stage strike-phone" data-strike-game="${safe(strike.gameId)}" data-strike-mode="${safe(strike.mode)}" data-strike-phase="${safe(strike.phase)}" data-strike-watching>
    ${watched ? `<span class="strike-ball-ring strike-big" style="--ball:${colourFor(strike)(watched.id)}" aria-hidden="true">${face(watched)}</span>` : ''}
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
  // The podium, the results page and what each phone is told are the same as every other game's (app.js).
  if (finished) return host ? results(strike, state, {canControl, icons}) : `<section class="strike-stage strike-phone" data-strike-game="${safe(strike.gameId)}" data-strike-phase="finished" data-strike-watching>
      <div class="strike-phone-head"><h1>${strike.results?.some(row => row.id === state.player?.id) ? 'Match over' : 'That’s the match!'}</h1><p>The results are on the TV.</p></div>
      ${canControl ? `<div class="actions">${replayButtons(state, icons)}</div>` : ''}</section>`;
  if (isWide(strike)) return host ? wideTv(strike, state, {serverNow}) : widePhone(strike, state, {serverNow, canControl});
  const last = strike.last;
  const rolling = strike.phase === 'roll' && last;
  const shownCall = rolling && callShown(strike, serverNow, host && reducedMotion());
  const bowler = strike.active ?? (rolling ? {id: last.id, card: last.card, name: last.name, sideName: last.sideName, frame: last.frame, ball: last.ball} : null);
  const teamName = strike.teams?.length && bowler ? ` (${bowler.sideName})` : '';
  if (host) {
    // How hard it was thrown, unless it went to plan: "Strike!" needs no more said.
    const call = rolling ? {big: CALLS[last.call] || pinWord(last.knocked).toUpperCase(), cls: 'call-' + last.call, small: last.launch.perfect ? '' : last.call !== 'strike' ? last.word : last.word.startsWith('Far') ? 'Lucky!' : ''} : null;
    return tvPage(strike, {who: bowler, title: bowler ? bowler.name + teamName : 'Bowling', eyebrow: `Frame ${bowler?.frame ?? strike.round} of ${strike.frames}`, call, shown: shownCall,
      board: classicBoard(strike, bowler?.card ?? bowler?.id), extra: nudge(strike) + absentControls(strike, {host})});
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
      ${bowler ? `<span class="strike-ball-ring strike-big" style="--ball:${colourFor(strike)(bowler.card ?? bowler.id)}" aria-hidden="true">${face(bowler)}</span>` : ''}
      <div class="strike-phone-head"><p class="strike-eyebrow">${justMine ? 'Your ball' : `Frame ${strike.round} of ${strike.frames}`}</p>
        <h1 class="${justMine && shownCall ? 'call-' + safe(last.call) : ''}">${safe(title)}</h1><p>${safe(detail)}</p></div>
      ${own ? `<div class="strike-own"><span>${own.team ? safe(own.name) : 'Your score'}</span><strong>${own.soFar}</strong>${place >= 0 ? `<span class="strike-queue">${place === 0 ? 'You’re up next' : `${place + 1} balls away`}</span>` : ''}</div>${phoneFrames(strike, own)}` : '<p class="strike-wait-note">You’re watching this match. You’ll join the next game.</p>'}
      ${absentControls(strike, {host})}
      ${strike.canSkip && canControl ? '<button type="button" class="button outline small strike-skip" data-action="advance">Skip replay</button>' : ''}
    </section>`;
  }
  const active = strike.active;
  return `<section class="strike-stage strike-phone" data-strike-game="${safe(strike.gameId)}" data-strike-mode="classic" data-strike-phase="aim" data-strike-own data-strike-meter data-strike-step="${safe(mine.step)}">
    <div class="strike-phone-head"><p class="strike-eyebrow">Your ball · Frame ${active.frame}${strike.teams?.length ? ` · ${safe(active.sideName)}` : ''}</p>
      <h1>${active.fullRack ? 'Go for a strike' : `${pinWord(active.pins.length)} to clear`}</h1>${mine.error ? `<p class="strike-error" role="alert">${safe(mine.error)}</p>` : ''}</div>
    <div class="strike-aim-area">${aimPicture(CLASSIC, {alley: strike.alley, pins: active.pins, spot: active.spot, aimed: aimedFor(mine), colour: colourFor(strike)(active.card ?? active.id), full: FULL_RACK,
      label: `Your lane. Start spot ${spotName(active.spot).toLowerCase()}. ${pinWord(active.pins.length)} standing.`})}${meterControls(mine, active)}</div>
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
