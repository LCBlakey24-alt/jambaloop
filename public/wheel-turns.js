// Spin the Wheel: everyone gets a turn, and a thumb's flick sets the spin (owner, 22 December 2026).
// The arithmetic the server, the TV and the phones share. A flick is measured in whole turns a second, clockwise
// positive. It decides how long and how far the wheel spins, and which way. It never decides where it stops: the
// topic is the server's own draw (server.js), whatever the flick.

/** With more players than this, a question has a small crew who flick together instead of one spinner. */
export const WHEEL_MAX_QUESTIONS = 12;
/** Enough questions for everyone to spin once: the chosen number, or one each up to twelve. */
export const wheelQuestionCount = (chosen, players) => Math.max(chosen, Math.min(players, WHEEL_MAX_QUESTIONS));

/** Slower than `least` is a nudge, not a spin; faster than `most` counts as `most`. Turns a second. */
export const flickLimits = Object.freeze({ least: 0.3, most: 3 });
/** The Spin button: an ordinary, middling spin. */
export const BUTTON_FORCE = 0.45;
/** The thumb must have travelled this far round the wheel, so a tap or a tremble is never a spin. */
export const LEAST_TRAVEL = 12;

export const isFlick = speed => Number.isFinite(speed) && Math.abs(speed) >= flickLimits.least;
/** 0 for the gentlest flick that counts, 1 for a hard one. */
export const flickForce = speed => Math.min(1, Math.max(0, (Math.abs(speed) - flickLimits.least) / (flickLimits.most - flickLimits.least)));
/** How long (milliseconds) and how many whole turns the wheel spins for a force from 0 to 1. */
export const spinTime = force => Math.round(3500 + 4500 * force);
export const spinTurns = force => Math.round(2 + 8 * force);

/** The wheel slows like a real one: fast away, then a long crawl. The same curve as the CSS `spinCurve`. */
export const spinEase = part => 1 - (1 - Math.min(1, Math.max(0, part))) ** 3;
export const spinCurve = 'cubic-bezier(.33333, 1, .66667, 1)';

const norm = angle => { const turned = angle % 360; return turned > 0 ? turned - 360 : turned + 0; };
/** Where the wheel comes to rest: this slice under the pointer, a little off its middle by `lean` (-0.5 to 0.5). */
export const restingAngle = (selected, slice, lean = 0) => -(selected + lean) * slice;
/** The angles one screen turns through: from wherever its wheel stands now to the slice every screen lands on. */
export function spinPath({ from = 0, selected, slice, lean = 0, turns, direction = 1 }) {
  const end = norm(restingAngle(selected, slice, lean)) + direction * turns * 360;
  return { start: norm(from), end };
}

/**
 * When the pointer clicks over a slice's edge, in milliseconds from the start of the spin. Clicks closer together
 * than an ear can tell apart are left out, so they start as a whirr and slow down one by one with the wheel.
 */
export function tickTimes({ start, end, slice, duration }, gap = 45) {
  const times = [];
  const distance = end - start;
  if (!distance) return times;
  const [low, high] = [start, end].sort((a, b) => a - b).map(angle => angle / slice - 0.5);
  for (let edge = Math.ceil(low); edge <= high; edge++) {
    const part = ((edge + 0.5) * slice - start) / distance;
    times.push(duration * (1 - Math.cbrt(1 - part)));
  }
  times.sort((a, b) => a - b);
  let last = -Infinity;
  return times.filter(at => at - last >= gap && (last = at, true));
}

// ---- The thumb ----

/** The angle of a point round the wheel's middle, in degrees. */
export const angleAt = (x, y, middle) => Math.atan2(y - middle.y, x - middle.x) * 180 / Math.PI;
/** The short way round from one angle to another: -180 to 180. */
export const turnBetween = (from, to) => ((to - from) % 360 + 540) % 360 - 180;

/**
 * The speed of the wheel under the thumb as it let go, in turns a second. `samples` are [time in ms, total degrees
 * dragged]; only the last tenth of a second counts, and a thumb that stopped before lifting did not flick.
 */
export function flickSpeed(samples, releasedAt, window = 100) {
  const last = samples.at(-1);
  if (!last || Math.abs(last[1]) < LEAST_TRAVEL || releasedAt - last[0] > window) return 0;
  const first = samples.find(([at]) => at >= last[0] - window);
  const time = Math.max(last[0] - first[0], 8);
  return (last[1] - first[1]) / 360 / (time / 1000);
}
