// Pinfall Party lane simulation, shared by the server (which runs every throw once and stores the result) and
// the TV (which re-runs the same throw to animate it, then always ends on the server's stored pins).
//
// Determinism rules (brief, 13 December 2026):
//  - a fixed step of 1/240 s counted in integer ticks, with a hard cap of 8 simulated seconds;
//  - inside the step loop only + − × ÷ and Math.sqrt, which IEEE 754 makes exact in every browser and in Node,
//    so the TV's re-run is bit-identical to the server's. No Math.sin/cos/exp/pow and no random numbers;
//  - every launch vector is worked out once, before the loop (strike-meters.js launchFor), and stored;
//  - bodies are visited in a fixed order (array order), so the same throw always resolves the same way.
//
// The model is top-down: balls and pins are circles on the lane plane. y runs from the foul line (0) to the pit,
// x across the lane (0 is the centre, + is the bowler's right). A standing pin that is hit hard enough, or pushed
// further than a small displacement, is down; a down pin keeps sliding with a longer reach (it is lying on the
// deck) and can take others with it. A ball whose centre leaves the lane before the pin deck is in the gutter and
// touches no pins. Built for one ball and ten pins, but written for many balls, about a hundred pins and an
// optional bumpers flag, which later modes need.

export const TICKS_PER_SECOND = 240;
export const DT = 1 / TICKS_PER_SECOND;
export const MAX_TICKS = 8 * TICKS_PER_SECOND;

// Metres. A regulation lane is 41.5 in wide, 60 ft from the foul line to the head pin; pins are 12 in apart.
export const LANE = Object.freeze({
  halfWidth: 0.527, headY: 18.288, spacing: 0.3048, rowGap: 0.264, gutterWidth: 0.235,
  deckEnd: 19.3, pitY: 19.75,
});
export const BALL_RADIUS = 0.1085;
export const PIN_RADIUS = 0.0605;
// A pin lying on the deck reaches further than its base: it sweeps neighbours as it falls.
export const DOWN_RADIUS = 0.1;
export const BALL_MASS = 6.8;
export const PIN_MASS = 1.55;

const ROLL_DECEL = 0.11; // m/s² of rolling resistance on the oiled lane
const OIL_END = 13.7; // a slow ball fades only while it is on the oil
const STAND_DECEL = 7.5; // a nudged, still-standing pin wobbles to a stop quickly
const DOWN_DECEL = 5.5; // a pin lying down slides further
const TOPPLE_SPEED = 0.9; // a standing pin moving faster than this falls
const TOPPLE_SHIFT = 0.055; // or once it is pushed this far from where it stood
const PIN_RESTITUTION = 0.62;
const BALL_RESTITUTION = 0.72;
const BUMPER_RESTITUTION = 0.55;
const SLEEP = 0.012; // below this speed a body is at rest
const BALL_STOPPED = 0.06;

/**
 * The pins of a triangular rack, numbered bowler's-view: 1 at the head, the back row left to right (7–10 for
 * ten pins). `rows` 4 gives ten pins; 13 or 14 rows give about a hundred.
 */
export function rackPins({rows = 4, headY = LANE.headY, spacing = LANE.spacing, rowGap = LANE.rowGap} = {}) {
  const pins = [];
  let number = 1;
  for (let row = 0; row < rows; row++) {
    for (let index = 0; index <= row; index++) {
      pins.push({n: number++, x: (index - row / 2) * spacing, y: headY + row * rowGap});
    }
  }
  return pins;
}

/** The lane a rack of `rows` needs: the regulation width for ten pins, wider for a giant rack. */
export function laneFor(rows = 4, {bumpers = false} = {}) {
  const halfWidth = rows <= 4 ? LANE.halfWidth : Math.max(LANE.halfWidth, (rows - 1) * LANE.spacing / 2 + 0.25);
  const deckEnd = LANE.headY + (rows - 1) * LANE.rowGap + 0.5;
  return {...LANE, halfWidth, deckEnd, pitY: deckEnd + 0.45, bumpers: Boolean(bumpers)};
}

function attribution(list, extra) {
  const out = list ? [...list] : [];
  for (const id of extra ?? []) if (!out.includes(id)) out.push(id);
  return out;
}

/**
 * Run one throw (or a volley of balls) to rest.
 * @param {object} input
 * @param {Array<{id:string,x:number,y?:number,vx:number,vy:number,drift?:number,carry?:number,mass?:number}>} input.balls
 *   launch state from launchFor: start point, velocity (m/s), sideways fade (m/s², slow balls) and pin carry (0–1)
 * @param {Array<{n:number,x:number,y:number}>} input.pins the standing pins and where they stand
 * @param {object} [input.lane] laneFor(); bumpers stop gutter balls
 * @param {number} [input.record] keep a frame every `record` ticks for the TV (0: none)
 * @returns {{ticks:number, settled:boolean, pins:Array, balls:Array, frames?:Array}}
 */
export function simulate({balls = [], pins = [], lane = laneFor(4), record = 0} = {}) {
  const half = lane.halfWidth;
  const bodies = balls.map(ball => ({
    id: String(ball.id), x: ball.x, y: ball.y ?? 0, vx: ball.vx, vy: ball.vy,
    r: BALL_RADIUS, m: ball.mass ?? BALL_MASS, drift: ball.drift ?? 0, carry: ball.carry ?? 1,
    gutter: false, done: false, hits: 0,
  }));
  const deck = pins.map(pin => ({
    n: pin.n, x: pin.x, y: pin.y, hx: pin.x, hy: pin.y, vx: 0, vy: 0, r: PIN_RADIUS, m: PIN_MASS,
    down: false, gone: false, by: null, tick: -1, fx: 0, fy: 0,
  }));
  const frames = record > 0 ? [] : undefined;
  const snap = tick => frames.push({
    t: tick,
    balls: bodies.map(ball => [ball.x, ball.y]),
    pins: deck.map(pin => [pin.x, pin.y, pin.down ? 1 : 0]),
  });
  if (frames) snap(0);

  const topple = (pin, by, tick, nx, ny) => {
    if (pin.down) {
      // Two balls reaching the same pin in the same step share it.
      if (pin.tick === tick) pin.by = attribution(pin.by, by);
      return;
    }
    pin.down = true;
    pin.tick = tick;
    pin.by = attribution(null, by);
    pin.r = DOWN_RADIUS;
    pin.fx = nx; pin.fy = ny;
  };

  const collide = (a, b, restitution, tick, ballHit) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const reach = a.r + b.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= reach * reach) return false;
    const d = Math.sqrt(d2);
    const nx = d === 0 ? 0 : dx / d;
    const ny = d === 0 ? 1 : dy / d;
    const ia = 1 / a.m;
    const ib = 1 / b.m;
    // Push the pair apart along the contact normal, by inverse mass.
    const overlap = reach - d;
    const share = overlap / (ia + ib);
    a.x -= nx * share * ia; a.y -= ny * share * ia;
    b.x += nx * share * ib; b.y += ny * share * ib;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (vn < 0) {
      const j = -(1 + restitution) * vn / (ia + ib);
      a.vx -= j * nx * ia; a.vy -= j * ny * ia;
      b.vx += j * nx * ib; b.vy += j * ny * ib;
    }
    if (ballHit) a.hits++;
    return true;
  };

  const speed2 = body => body.vx * body.vx + body.vy * body.vy;
  const checkTopple = (pin, by, tick) => {
    if (pin.down || pin.gone) return;
    const s2 = speed2(pin);
    const sx = pin.x - pin.hx;
    const sy = pin.y - pin.hy;
    if (s2 > TOPPLE_SPEED * TOPPLE_SPEED || sx * sx + sy * sy > TOPPLE_SHIFT * TOPPLE_SHIFT) {
      const s = Math.sqrt(s2);
      topple(pin, by, tick, s > 0 ? pin.vx / s : 0, s > 0 ? pin.vy / s : 1);
    }
  };

  const decelerate = (body, rate) => {
    const s2 = speed2(body);
    if (s2 === 0) return;
    const s = Math.sqrt(s2);
    const next = s - rate * DT;
    if (next <= 0) { body.vx = 0; body.vy = 0; return; }
    const scale = next / s;
    body.vx *= scale; body.vy *= scale;
  };

  let tick = 0;
  let settled = false;
  while (tick < MAX_TICKS) {
    tick++;
    // Balls.
    for (const ball of bodies) {
      if (ball.done) continue;
      if (ball.gutter) {
        ball.y += ball.vy * DT;
        if (ball.y > lane.pitY) ball.done = true;
        continue;
      }
      if (ball.drift !== 0 && ball.y < OIL_END) ball.vx += ball.drift * DT;
      decelerate(ball, ROLL_DECEL);
      ball.x += ball.vx * DT;
      ball.y += ball.vy * DT;
      if (lane.bumpers) {
        if (ball.x + ball.r > half) { ball.x = half - ball.r; if (ball.vx > 0) ball.vx = -ball.vx * BUMPER_RESTITUTION; }
        else if (ball.x - ball.r < -half) { ball.x = -half + ball.r; if (ball.vx < 0) ball.vx = -ball.vx * BUMPER_RESTITUTION; }
      } else if ((ball.x > half || ball.x < -half) && (ball.hits > 0 || ball.y >= lane.headY - BALL_RADIUS)) {
        // Off the side of the pin deck after reaching the pins: it drops out of play.
        ball.done = true;
        ball.vx = 0; ball.vy = 0;
        continue;
      } else if (ball.x > half || ball.x < -half) {
        // In the gutter before the pins: it rides the channel to the pit and touches nothing more.
        ball.gutter = true;
        ball.x = ball.x > 0 ? half + lane.gutterWidth / 2 : -half - lane.gutterWidth / 2;
        ball.vx = 0;
        if (ball.vy < 1) ball.vy = 1;
      }
      if (ball.y > lane.pitY) ball.done = true;
      else if (speed2(ball) < BALL_STOPPED * BALL_STOPPED) { ball.vx = 0; ball.vy = 0; ball.done = true; }
    }
    // Pins.
    for (const pin of deck) {
      if (pin.gone) continue;
      if (pin.vx === 0 && pin.vy === 0) continue;
      decelerate(pin, pin.down ? DOWN_DECEL : STAND_DECEL);
      pin.x += pin.vx * DT;
      pin.y += pin.vy * DT;
      if (pin.x > half || pin.x < -half || pin.y > lane.pitY) {
        // Off the deck: into the gutter or the pit. It is down and out of play.
        if (!pin.down) topple(pin, pin.by ?? [], tick, pin.x > half ? 1 : pin.x < -half ? -1 : 0, pin.y > lane.pitY ? 1 : 0);
        pin.gone = true; pin.vx = 0; pin.vy = 0;
      }
    }
    // Ball against pin.
    for (const ball of bodies) {
      if (ball.done || ball.gutter || ball.y < lane.headY - 1) continue;
      const restitution = BALL_RESTITUTION * ball.carry;
      for (const pin of deck) {
        if (pin.gone) continue;
        if (collide(ball, pin, restitution, tick, true)) {
          // A skidding (too hard) ball sends pins off with less energy: they carry fewer of their neighbours.
          if (ball.carry < 1 && !pin.down) { pin.vx *= ball.carry; pin.vy *= ball.carry; }
          if (pin.down) { if (pin.tick === tick) pin.by = attribution(pin.by, [ball.id]); }
          else {
            pin.by = pin.by ?? [ball.id];
            checkTopple(pin, [ball.id], tick);
          }
        }
      }
    }
    // Pin against pin: only pairs where at least one is moving.
    for (let i = 0; i < deck.length; i++) {
      const a = deck[i];
      if (a.gone) continue;
      const aMoving = a.vx !== 0 || a.vy !== 0;
      for (let j = i + 1; j < deck.length; j++) {
        const b = deck[j];
        if (b.gone) continue;
        if (!aMoving && b.vx === 0 && b.vy === 0) continue;
        if (collide(a, b, PIN_RESTITUTION, tick, false)) {
          const fromA = aMoving && a.by ? a.by : null;
          const fromB = (b.vx !== 0 || b.vy !== 0) && b.by ? b.by : null;
          if (!b.down && fromA) { b.by = b.by ?? fromA; checkTopple(b, fromA, tick); }
          if (!a.down && fromB) { a.by = a.by ?? fromB; checkTopple(a, fromB, tick); }
        }
      }
    }
    for (const pin of deck) {
      if (pin.gone) continue;
      checkTopple(pin, pin.by ?? [], tick);
      if (speed2(pin) < SLEEP * SLEEP) { pin.vx = 0; pin.vy = 0; }
    }
    if (frames && tick % record === 0) snap(tick);
    const ballsResting = bodies.every(ball => ball.done);
    const pinsResting = deck.every(pin => pin.gone || (pin.vx === 0 && pin.vy === 0));
    if (ballsResting && pinsResting) { settled = true; break; }
  }
  if (frames && frames[frames.length - 1].t !== tick) snap(tick);
  // A pin that was nudged but never fell keeps no hitter: only falls are credited.
  return {
    ticks: tick, settled,
    pins: deck.map(pin => ({
      n: pin.n, x: pin.x, y: pin.y, down: pin.down, gone: pin.gone,
      by: pin.down ? pin.by ?? [] : [], fx: pin.fx, fy: pin.fy,
    })),
    balls: bodies.map(ball => ({id: ball.id, x: ball.x, y: ball.y, gutter: ball.gutter, hits: ball.hits})),
    ...(frames ? {frames} : {}),
  };
}

/** The recorded frame nearest to `tick` (frames are in tick order), for drawing at any display rate. */
export function frameAt(frames, tick) {
  if (!frames?.length) return undefined;
  if (tick <= frames[0].t) return frames[0];
  const last = frames[frames.length - 1];
  if (tick >= last.t) return last;
  let lo = 0, hi = frames.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= tick) lo = mid; else hi = mid;
  }
  const a = frames[lo], b = frames[hi];
  const k = (tick - a.t) / (b.t - a.t);
  const mix = (p, q) => p + (q - p) * k;
  return {
    t: tick,
    balls: a.balls.map((ball, index) => [mix(ball[0], b.balls[index][0]), mix(ball[1], b.balls[index][1])]),
    pins: a.pins.map((pin, index) => [mix(pin[0], b.pins[index][0]), mix(pin[1], b.pins[index][1]), b.pins[index][2]]),
  };
}
