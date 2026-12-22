// How a throw's controls become a launch for the weighted lab. Pure arithmetic, run once before the simulation;
// the resulting numbers are what a server would store and replay.
import {LANE} from '../../public/strike-sim.js';
import {AIM_SPREAD} from '../../public/strike-meters.js';

export const SPEED = Object.freeze({min: 2.8, max: 9.6}); // m/s at the lowest and highest power (6–21 mph)
export const RELEASE_LIMIT = 1; // |release| beyond this is clamped: the biggest possible hook
const round4 = value => Math.round(value * 1e4) / 1e4;

/**
 * Lab controls → launch.
 *  - spot: start point across the foul line (m, + is the bowler's right);
 *  - aim: −1…1, where the straight line crosses the head-pin row (spot + aim × 0.5 m, as the live arrow);
 *  - power: 0…1 → speed. 0 is no throw at all (the ball is set down and does not roll);
 *  - release: signed timing error, 0 = perfect. Negative (early) curves left, positive (late) curves right, in
 *    proportion to the miss, clamped at ±1. A perfect release rolls dead straight.
 */
export function labLaunch({spot = 0, aim = 0, power = 0.75, release = 0, spread = AIM_SPREAD, distance = LANE.headY}) {
  for (const value of [spot, aim, power, release]) if (!Number.isFinite(value)) throw new TypeError('finite inputs only');
  const p = Math.min(1, Math.max(0, power));
  const speed = p === 0 ? 0 : SPEED.min + (SPEED.max - SPEED.min) * p;
  const dx = aim * spread;
  const length = Math.sqrt(dx * dx + distance * distance);
  const hook = Math.min(RELEASE_LIMIT, Math.max(-RELEASE_LIMIT, release));
  return {x: round4(spot), y: 0, vx: round4(dx / length * speed), vy: round4(distance / length * speed), hook: round4(hook), speed: round4(speed)};
}

/**
 * One possible mapping from the live game's two meters (integration plan, not wired in): the power bar's perfect
 * zone becomes the release window. Stopping inside it is a perfect, straight release at the zone's speed; stopping
 * before it is early (softer and curving left), after it late (harder and curving right). The further outside,
 * the bigger the curve, up to the limit at 0.35 of the bar beyond the zone edge.
 */
export function launchFromMeters({spot, aim, power, zone, spread = AIM_SPREAD}) {
  const early = power < zone.lo ? (zone.lo - power) / 0.35 : 0;
  const late = power > zone.hi ? (power - zone.hi) / 0.35 : 0;
  const release = Math.min(1, late) - Math.min(1, early);
  // Speed still follows the bar, but softly: the ideal zone gives 0.78 of the power range (about 8.1 m/s).
  const speedPower = Math.min(1, Math.max(0.05, 0.78 + (power - zone.centre) * 0.6));
  return {...labLaunch({spot, aim, power: speedPower, release, spread}), release: round4(release)};
}
