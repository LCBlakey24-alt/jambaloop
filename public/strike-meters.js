// Pinfall Party: the two timed meters, the seeded start spot and perfect zone, the control styles, and how a
// stopped aim and power become a launch. Shared by the phone (to draw and stop the meters), the server (which
// applies the spot and zone itself and works out the launch) and the TV.
import {BALL_MASS, LANE} from './strike-sim.js';

/**
 * Control styles. Each player chooses one on their phone and may change it between frames. Scores rank together;
 * the scorecard shows a small icon for every style except Standard.
 *  - aimMs / powerMs: the time for a meter to sweep from one end to the other and back;
 *  - zoneHalf: half the width of the perfect zone on the 0–1 power bar.
 */
export const strikeStyles = Object.freeze({
  standard: Object.freeze({id: 'standard', name: 'Standard', icon: '', aimMs: 1700, powerMs: 1500, zoneHalf: 0.07,
    note: 'Both meters at normal speed.'}),
  pro: Object.freeze({id: 'pro', name: 'Pro', icon: '★', aimMs: 1400, powerMs: 1000, zoneHalf: 0.04,
    note: 'Faster power bar, narrower perfect zone.'}),
  steady: Object.freeze({id: 'steady', name: 'Steady', icon: '◷', aimMs: 3400, powerMs: 3000, zoneHalf: 0.12,
    note: 'Half speed and a wide perfect zone.'}),
  pick: Object.freeze({id: 'pick', name: 'Pick', icon: '☰', aimMs: 0, powerMs: 0, zoneHalf: 0.07,
    note: 'No timing: pick an arrow, then Gentle, Firm or Perfect.'}),
});
export const strikeStyleIds = Object.freeze(Object.keys(strikeStyles));
export const isStrikeStyle = id => typeof id === 'string' && Object.hasOwn(strikeStyles, id);

/** Pick's seven aim arrows, drawn from wherever the ball sits. */
export const pickAims = Object.freeze([-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]);
export const pickPowers = Object.freeze(['gentle', 'firm', 'perfect']);

/** Start spots along the foul line, metres from the centre: far left to far right with in-between places. */
export const startSpots = Object.freeze([-0.38, -0.29, -0.19, -0.1, 0, 0.1, 0.19, 0.29, 0.38]);
export const spotName = x => x <= -0.33 ? 'Far left' : x < -0.05 ? 'Left' : x < 0.05 ? 'Centre' : x < 0.33 ? 'Right' : 'Far right';

// A small integer hash (Math.imul is exact everywhere), so the same match seed gives the same spot and zone on
// every device.
function mix(value) {
  let h = value >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * The start spot and perfect-zone centre for frame `frame` (1-based), ball `ball` (1–3) of a match. Every player
 * gets the same spot and zone for the same frame and ball, so nobody is luckier than anyone else.
 */
export function shotFor(seed, frame, ball) {
  const base = mix((seed >>> 0) ^ Math.imul(frame, 0x9e3779b1) ^ Math.imul(ball, 0x7feb352d));
  const spot = startSpots[base % startSpots.length];
  const zoneCentre = 0.55 + (mix(base ^ 0x5bd1e995) % 31) / 100;
  return {spot, zoneCentre: Math.round(zoneCentre * 100) / 100};
}

/** The perfect zone for a style around a seeded centre. */
export function zoneFor(zoneCentre, styleId = 'standard') {
  const half = (strikeStyles[styleId] ?? strikeStyles.standard).zoneHalf;
  const round = value => Math.round(value * 1000) / 1000;
  return {centre: zoneCentre, lo: round(Math.max(0, zoneCentre - half)), hi: round(Math.min(1, zoneCentre + half))};
}

/** Pick's three power buttons as exact bar values for this ball's zone. */
export function pickPower(zone, choice) {
  if (choice === 'perfect') return zone.centre;
  if (choice === 'gentle') return Math.round(Math.max(0, zone.lo - 0.2) * 1000) / 1000;
  if (choice === 'firm') return Math.round(Math.min(1, zone.hi + 0.13) * 1000) / 1000;
  return undefined;
}

// A triangle wave: 0 → 1 → 0 over one period. A pure function of time, so the value at the press comes from the
// press time itself, not from whatever frame was last drawn.
const triangle = (ms, period) => {
  const phase = ((ms % period) + period) % period / period;
  return phase < 0.5 ? phase * 2 : 2 - phase * 2;
};
export const round3 = value => Math.round(value * 1000) / 1000;

/** Direction arrow, −1 (far left) to 1 (far right), `ms` after the arrow started swinging. Starts at the centre. */
export function aimAt(ms, styleId = 'standard') {
  const period = (strikeStyles[styleId] ?? strikeStyles.standard).aimMs || strikeStyles.standard.aimMs;
  return round3(2 * triangle(ms + period / 4, period) - 1);
}

/** Power bar, 0 to 1, `ms` after the bar started sliding. Starts empty. */
export function powerAt(ms, styleId = 'standard') {
  const period = (strikeStyles[styleId] ?? strikeStyles.standard).powerMs || strikeStyles.standard.powerMs;
  return round3(triangle(ms, period));
}

// How far an aim of ±1 moves the line at the head pin, in metres.
export const AIM_SPREAD = 0.5;
export const IDEAL_SPEED = 8.2;
export const VOLLEY_RUSH = -1.2;

/**
 * Where the line from `spot` with this aim crosses the head pin's row (metres from the centre). Wide lanes in
 * stage 2 pass their own `spread` (strike-modes.js aimSpreadFor).
 */
export const aimTarget = (spot, aim, spread = AIM_SPREAD) => spot + aim * spread;

/**
 * Turn an aim and power into a launch. Inside the perfect zone the ball goes at the ideal speed. Outside it, the
 * further from the zone the stronger the effect, smoothly and with no dice: too soft and the ball is slow and
 * fades towards the nearer gutter while it is on the oil; too hard and it skids, carrying the pins less well.
 * `rush` is what a much too hard ball gains in speed. Where everyone throws at once it is VOLLEY_RUSH: whoever gets
 * there first takes the pins, so nothing may be faster than a well-timed ball.
 * Uses Math.sqrt only; the server runs it once and stores the numbers.
 */
export function launchFor({spot, aim, power, zone, spread = AIM_SPREAD, distance = LANE.headY, rush = 1.6}) {
  const dx = aim * spread;
  const dy = distance;
  const length = Math.sqrt(dx * dx + dy * dy);
  let soft = 0, hard = 0;
  if (power < zone.lo) soft = Math.min(1, (zone.lo - power) / 0.45);
  else if (power > zone.hi) hard = Math.min(1, (power - zone.hi) / 0.35);
  const speed = IDEAL_SPEED - 4.2 * soft + rush * hard;
  const fade = spot < 0 ? -1 : 1;
  return {
    x: spot, y: 0, vx: dx / length * speed, vy: dy / length * speed, speed,
    // A skidding ball deflects off the pins (lighter in effect) and carries them less well. The drift is never −0,
    // so a stored launch survives JSON unchanged.
    drift: soft > 0 ? fade * 0.22 * soft : 0, carry: 1 - 0.75 * hard, mass: BALL_MASS * (1 - 0.5 * hard),
    soft: round3(soft), hard: round3(hard), perfect: soft === 0 && hard === 0,
  };
}

/** A short word for how the power landed. */
export function powerWord(launch) {
  if (launch.perfect) return 'Perfect!';
  if (launch.soft > 0) return launch.soft > 0.5 ? 'Far too soft' : 'A bit soft';
  return launch.hard > 0.5 ? 'Far too hard' : 'A bit hard';
}
