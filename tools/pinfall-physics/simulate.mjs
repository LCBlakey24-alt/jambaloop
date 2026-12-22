// Weighted rigid-body bowling lab (issue #306). Shadow simulation only: nothing in the game imports this file.
//
// One throw = one fresh Rapier world stepped with fixed, phase-dependent steps (PHYSICS.stepHz, all on an integer
// 960 Hz clock) until everything is quiet, or until the pinsetter "sweep" a bounded time after the ball first
// reaches the pins, or until the hard cap. The same launch, rack and lane always give the same pins on the same
// build (fresh world, fixed body order, no clocks, no randomness inside the loop). Seeded variation (rack
// placement, lane lean, input scatter) is applied by the caller before the run and is part of the stored input,
// so it never makes a replay disagree.
import {BALL_RADIUS, LANE, laneFor, rackPins} from '../../public/strike-sim.js';

const engine = process.env.PINFALL_RAPIER === 'deterministic'
  ? '@dimforge/rapier3d-deterministic-compat' : '@dimforge/rapier3d-compat';
const {default: RAPIER} = await import(engine);
export const RAPIER_BUILD = engine;

export const PHYSICS = Object.freeze({
  pinHeight: 0.381, // USBC: 15 in
  pinMass: 1.59, // USBC default 3 lb 8 oz
  ballMass: 6.35, // 14 lb house ball
  // Fixed steps per phase (all divide the 960 Hz clock): rolling alone, ball reaching the pins, pins scattering.
  // Rolling uses 240 Hz, not 120: a ball spinning 0.6 rad a step sank ~4 mm into the boards (Rapier's contact
  // point lags the rotation), caught the lane's edge and rode along it like a rail instead of dropping into the
  // gutter. The impact step is 480 Hz: at 120 or 240 Hz a fast ball grazing the 2 and 3 barely moved them
  // (convergence checked against 960 Hz with converge.mjs).
  stepHz: Object.freeze({approach: 240, impact: 480, scatter: 240}),
  impactReach: 0.6, // the fine step starts this far in front of the nearest pin
  impactSeconds: 0.6, // and lasts at most this long after the first contact
  // Hard cap: the slowest accepted roll (about 2.8 m/s) needs ~6.5 s to reach the pins, plus the sweep window.
  maxSeconds: 12,
  // The pinsetter sweeps this long after the ball first touches a pin. Anything still wobbling is judged as it
  // stands at that instant (a pin that has not fallen by the sweep is standing, as in a real house).
  sweepSeconds: 4,
  quietSeconds: 0.25, // everything at rest this long ends the throw early
  // Real pit edge: the back-row pin spots are 3 in in front of the tail plank (pin deck 34 3/16 in from the head
  // pin). The live 2D lane keeps a longer deck; the lab uses the real one so back-row pins can fall into the pit.
  deckBeyondHead: 0.868,
  // Hook: a lateral push while the ball is on the dry back end (after the oil, before it reaches the pins).
  hookStart: 13.7, // the live game's oil line (45 ft)
  hookMaxAccel: 2.4, // m/s² at |hook| = 1; about 0.30 m of curve at the head pin at 8 m/s (calibrated in balance)
  // A pin counts as down once it tilts beyond this from upright (cos 30°) or leaves the deck.
  standingUpDot: 0.866,
});

/** Contact and damping coefficients (the values the balance batch was tuned with). */
export const MATERIALS = Object.freeze({
  pinRestitution: 0.42, ballRestitution: 0.3, pinFriction: 0.34, ballFriction: 0.14, deckFriction: 0.3,
  kickbackRestitution: 0.35, pinLinearDamping: 0.19, pinAngularDamping: 0.8, solverIterations: 6,
});

let rapierReady;
const CLOCK = 960;
const round6 = value => Math.round(value * 1e6) / 1e6;
const upDot = q => 1 - 2 * (q.x * q.x + q.z * q.z);
const len2 = v => v.x * v.x + v.y * v.y + v.z * v.z;

// [local height, radius, mass]: a flat cylindrical foot, then rounded parts up to the head. Centre of mass works
// out at 0.148 m (USBC: about 5 15/16 in = 0.151 m); widest at 0.111 m, radius 0.0605 (4.766 in diameter).
const pinProfile = [
  [0.026, 0.031, 0.32],
  [0.111, 0.0605, 0.60],
  [0.174, 0.055, 0.32],
  [0.243, 0.031, 0.13],
  [0.309, 0.026, 0.09],
  [0.344, 0.037, 0.13],
];

// Interaction groups: membership in the high 16 bits, filter in the low 16.
const ENV = 1, PIN = 2, BALL = 4;
const groups = (member, filter) => ((member << 16) | filter) >>> 0;
const ENV_GROUPS = groups(ENV, PIN | BALL);
const PIN_GROUPS = groups(PIN, ENV | PIN | BALL);
const BALL_GROUPS = groups(BALL, ENV | PIN | BALL);
const GUTTER_BALL_GROUPS = groups(BALL, ENV); // rides the gutter trough, cannot touch pins

/** The real-dimension lane the lab uses: the live lane's width, gutters and head pin, with the real pit edge. */
export function labLane(rows = 4, options = {}) {
  const base = laneFor(rows, options);
  const deckEnd = base.headY + (rows - 1) * LANE.rowGap + (PHYSICS.deckBeyondHead - 3 * LANE.rowGap);
  return {...base, deckEnd, pitY: deckEnd + 0.45};
}

// Integer hash (Math.imul is exact everywhere), the same mix the live meters use.
function mix(value) {
  let h = value >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
/** A seeded value in [-1, 1] for (seed, a, b). */
export const seededUnit = (seed, a, b = 0) => (mix((seed >>> 0) ^ Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x7feb352d)) / 0xffffffff) * 2 - 1;

/**
 * A real pinsetter does not spot every pin on the exact same millimetre. Move each pin up to `amount` metres
 * (default 4 mm) from its spot, seeded. Do this once per rack, store the jittered rack with the throw, and use the
 * same rack seed for every bowler on that frame and ball so nobody gets a luckier rack.
 */
export function jitterRack(pins, seed, amount = HOUSE.rackJitter) {
  if (!seed) return pins.map(({n, x, y}) => ({n, x, y}));
  return pins.map(({n, x, y}) => ({
    n,
    x: Math.round((x + amount * seededUnit(seed, n, 1)) * 1e5) / 1e5,
    y: Math.round((y + amount * seededUnit(seed, n, 2)) * 1e5) / 1e5,
  }));
}

/**
 * The house's seeded variation for one frame and ball, the same for every bowler on it: the rack's placement
 * (up to 4 mm a pin) and the lane's lean, a tiny sideways pull from imperfect boards (up to ±0.012 m/s², about
 * ±2 cm at the head pin for an 8 m/s ball and more for a slow one). Both are inputs: stored, not rolled again.
 */
export const HOUSE = Object.freeze({rackJitter: 0.004, maxLean: 0.012});
export function houseFor(seed) {
  return {rackSeed: seed >>> 0, lean: seed ? Math.round(HOUSE.maxLean * seededUnit(seed, 99, 3) * 1e6) / 1e6 : 0};
}

const validLaunch = launch => launch && [launch.x, launch.vx, launch.vy, launch.y ?? 0, launch.drift ?? 0, launch.hook ?? 0]
  .every(Number.isFinite) && Math.abs(launch.hook ?? 0) <= 1;

/**
 * Run one throw (or a volley of balls) with weighted rigid bodies.
 * @param {object} input
 * @param {Array} input.balls launches {x, y?, vx, vy, hook?, drift?} (m, m/s; hook −1…1; drift m/s² on the oil)
 * @param {Array<{n,x,y}>} input.pins standing pins (base centre on the deck)
 * @param {object} [input.lane] labLane(); bumpers are not modelled
 * @param {number} [input.recordHz] keep pose keyframes at this rate (0: none; must divide 960); never changes the result
 * @param {object} [input.stepHz] override the per-phase step rates (convergence checks)
 * @param {object} [input.materials] override MATERIALS (tuning checks)
 * @param {number} [input.quietSeconds] how long everything must be at rest to end early (checks use a huge value)
 */
export async function simulateWeighted({balls, pins = rackPins(), lane = labLane(), recordHz = 0, materials, stepHz: steps, quietSeconds = PHYSICS.quietSeconds} = {}) {
  const M = {...MATERIALS, ...materials};
  const stepHz = {...PHYSICS.stepHz, ...steps};
  if (!Object.values(stepHz).every(v => Number.isInteger(v) && CLOCK % v === 0)
      || !(recordHz === 0 || (Number.isInteger(recordHz) && CLOCK % recordHz === 0))) {
    throw new TypeError('step and record rates must divide 960 Hz');
  }
  const maxUnits = PHYSICS.maxSeconds * CLOCK, sweepUnits = PHYSICS.sweepSeconds * CLOCK;
  const quietUnits = Math.round(quietSeconds * CLOCK);
  if (!Array.isArray(balls) || !balls.length || !balls.every(validLaunch)
      || !Array.isArray(pins) || new Set(pins.map(p => p.n)).size !== pins.length
      || pins.some(p => !Number.isInteger(p.n) || ![p.x, p.y].every(Number.isFinite))
      || lane.bumpers || !Number.isFinite(lane.lean ?? 0) || Math.abs(lane.lean ?? 0) > 0.05) {
    throw new TypeError('The physics lab accepts finite launches (|hook| ≤ 1), numbered standing pins and no bumpers');
  }
  await (rapierReady ??= RAPIER.init());
  const world = new RAPIER.World({x: 0, y: -9.81, z: 0});
  const events = new RAPIER.EventQueue(true);
  try {
    world.numSolverIterations = M.solverIterations;
    const half = lane.halfWidth;
    const lean = lane.lean ?? 0;
    const kick = half + lane.gutterWidth;
    const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const box = (hx, hy, hz, x, y, z, friction, restitution = 0) => world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(friction)
        .setRestitution(restitution).setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(ENV_GROUPS), fixed);
    // The lane and pin deck are ONE collider. Two boxes meeting under the rolling ball make an internal edge that
    // kicks a fast ball into the air (it flew over the 2 and 3 pins at full power). Restitution 0 (Min rule): pins
    // and the ball do not bounce on the boards. The oil is modelled by the hook push, not by friction.
    box(half, 0.07, (lane.deckEnd + 0.8) / 2, 0, -0.07, (lane.deckEnd - 0.8) / 2, M.deckFriction);
    // Gutters: a V-shaped channel 48 mm deep (two sloping boards each side, standing in for the real concave
    // gutter, so a gutter ball rides down the middle of it), an outer lip along the lane, and the kickback walls
    // beside the pin deck.
    const gutterDepth = 0.048;
    const gutterLength = lane.deckEnd + 0.95;
    const gutterZ = (lane.deckEnd + 0.15 - 0.8) / 2;
    const face = (x1, y1, x2, y2) => {
      const dx = x2 - x1, dy = y2 - y1, length = Math.hypot(dx, dy), th = 0.02;
      const angle = Math.atan2(dy, dx);
      const nx = -dy / length, ny = dx / length; // upward normal for a face drawn left to right
      world.createCollider(RAPIER.ColliderDesc.cuboid(length / 2, th, gutterLength / 2)
        .setTranslation((x1 + x2) / 2 - nx * th, (y1 + y2) / 2 - ny * th, gutterZ)
        .setRotation({x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2)})
        .setFriction(0.2).setRestitution(0).setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(ENV_GROUPS), fixed);
    };
    for (const side of [-1, 1]) {
      const inner = side * half, mid = side * (half + lane.gutterWidth / 2), outer = side * kick;
      if (side < 0) { face(outer, 0, mid, -gutterDepth); face(mid, -gutterDepth, inner, 0); }
      else { face(inner, 0, mid, -gutterDepth); face(mid, -gutterDepth, outer, 0); }
      box(0.05, 0.06, (lane.headY - 0.6 + 0.8) / 2, side * (kick + 0.05), 0.0, (lane.headY - 0.6 - 0.8) / 2, 0.2);
      box(0.05, 0.4, (lane.deckEnd + 0.6 - (lane.headY - 0.6)) / 2, side * (kick + 0.05), 0.35,
        (lane.deckEnd + 0.6 + lane.headY - 0.6) / 2, 0.25, M.kickbackRestitution);
    }

    const owners = new Map();
    const eventFlags = RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS; // real pushes only, not near misses
    const deck = pins.map(pin => {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(pin.x, 0.001, pin.y).setLinearDamping(M.pinLinearDamping).setAngularDamping(M.pinAngularDamping)
        .setCcdEnabled(true));
      for (const [i, [h, radius, mass]] of pinProfile.entries()) {
        const shape = i === 0 ? RAPIER.ColliderDesc.cylinder(h, radius) : RAPIER.ColliderDesc.ball(radius);
        const part = world.createCollider(shape.setTranslation(0, h, 0).setMass(mass).setFriction(M.pinFriction)
          .setRestitution(M.pinRestitution).setCollisionGroups(PIN_GROUPS).setActiveEvents(eventFlags)
          .setContactForceEventThreshold(0), body);
        owners.set(part.handle, pin.n);
      }
      return {n: pin.n, body, gone: false, peak: 0};
    });
    const r = BALL_RADIUS;
    const rollers = balls.map((launch, index) => {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(launch.x, r + 0.001, launch.y ?? 0)
        .setLinvel(launch.vx, 0, launch.vy)
        .setAngvel({x: launch.vy / r, y: 0, z: -launch.vx / r})
        .setLinearDamping(0.014).setAngularDamping(0.018).setCcdEnabled(true));
      const shape = world.createCollider(RAPIER.ColliderDesc.ball(r).setMass(PHYSICS.ballMass).setFriction(M.ballFriction)
        .setRestitution(M.ballRestitution).setCollisionGroups(BALL_GROUPS).setActiveEvents(eventFlags)
        .setContactForceEventThreshold(0), body);
      const id = -(index + 1); // balls are negative, pins positive
      owners.set(shape.handle, id);
      return {id, launch, body, shape, gutter: false, out: false, touched: false, hookUnits: 0};
    });

    const pose = body => {
      const p = body.translation(), q = body.rotation();
      return [p.x, p.y, p.z, q.x, q.y, q.z, q.w];
    };
    const frames = recordHz ? [] : undefined;
    const snap = () => frames?.push({t: round6(time / CLOCK), balls: rollers.map(b => pose(b.body)), pins: deck.map(p => pose(p.body))});
    const contacts = [];
    const seen = new Set();
    // Time is counted in exact integer units of 1/960 s, so phase changes and keyframes land on the same step on
    // every run.
    let time = 0, steps = 0, firstContact = -1, impactEnds = -1, settled = false, swept = false, quiet = 0;
    let nextFrame = 0, phase = 'approach';
    const frameUnits = recordHz ? CLOCK / recordHz : 0;
    if (frames) { snap(); nextFrame = frameUnits; }
    let nearest = Infinity;
    for (const pin of pins) nearest = Math.min(nearest, pin.y);
    const reach = nearest - PHYSICS.impactReach;
    const units = {approach: CLOCK / stepHz.approach, impact: CLOCK / stepHz.impact, scatter: CLOCK / stepHz.scatter};
    while (time < maxUnits) {
      // Which phase is this step in? The ball rolling alone needs only a coarse step; the instant of ball-to-pin
      // impact needs a fine one (a fast ball grazing a pin is otherwise under-resolved and the pin barely moves);
      // pins scattering and settling sit in between.
      if (phase === 'approach' && rollers.some(b => !b.out && !b.gutter && b.body.translation().z >= reach)) phase = 'impact';
      if (phase === 'impact' && impactEnds >= 0 && time >= impactEnds) phase = 'scatter';
      if (phase === 'impact' && rollers.every(b => b.out || b.gutter || len2(b.body.linvel()) < 0.25)) phase = 'scatter';
      const du = units[phase];
      const dt = du / CLOCK;
      world.timestep = dt;
      for (const ball of rollers) {
        if (ball.out || ball.gutter) continue;
        const at = ball.body.translation();
        const {drift = 0, hook = 0} = ball.launch;
        if (drift && at.z < PHYSICS.hookStart) {
          ball.body.applyImpulse({x: PHYSICS.ballMass * drift * dt, y: 0, z: 0}, true);
        }
        if (lean && !ball.touched && at.z < lane.headY) {
          ball.body.applyImpulse({x: PHYSICS.ballMass * lean * dt, y: 0, z: 0}, true);
        }
        if (hook && !ball.touched && at.z >= PHYSICS.hookStart && at.z < lane.headY) {
          ball.body.applyImpulse({x: PHYSICS.ballMass * PHYSICS.hookMaxAccel * hook * dt, y: 0, z: 0}, true);
          ball.hookUnits += du;
        }
      }
      world.step(events);
      time += du;
      steps++;
      events.drainContactForceEvents(event => {
        const left = event.collider1(), right = event.collider2();
        if (!owners.has(left) || !owners.has(right) || !(event.totalForceMagnitude() > 0)) return;
        const a = owners.get(left), b = owners.get(right);
        if (a === b) return;
        if (a < 0 || b < 0) {
          const ball = rollers[-(Math.min(a, b)) - 1];
          if (Math.max(a, b) > 0) ball.touched = true;
        }
        if (firstContact < 0 && (a < 0) !== (b < 0)) {
          firstContact = time;
          impactEnds = time + Math.round(PHYSICS.impactSeconds * CLOCK);
        }
        const pair = a < b ? [a, b] : [b, a];
        const key = pair.join(':');
        if (!seen.has(key)) { seen.add(key); contacts.push({t: round6(time / CLOCK), a: pair[0], b: pair[1]}); }
      });
      for (const ball of rollers) {
        if (ball.out) continue;
        const at = ball.body.translation();
        if (!ball.gutter && !ball.touched && Math.abs(at.x) > half && at.z < lane.headY - r) {
          // Off the lane before the pins: it drops into the trough and can no longer reach a pin.
          ball.gutter = true;
          ball.shape.setCollisionGroups(GUTTER_BALL_GROUPS);
        }
        if (at.z > lane.deckEnd + 0.15 || at.y < -0.3) { ball.out = true; ball.body.setEnabled(false); }
      }
      for (const pin of deck) {
        if (pin.gone) continue;
        const {body} = pin;
        const p = body.translation();
        const q = body.rotation();
        const up = upDot(q);
        const com = p.y + 0.148 * up; // height of the centre of mass
        if (com > pin.peak) pin.peak = com;
        // Into the pit, or lying in a gutter: out of play for good.
        if (p.z > lane.deckEnd + 0.05 || com < -0.1 || (Math.abs(p.x) > half + 0.07 && com < 0.07)) {
          pin.gone = true;
          body.setEnabled(false);
          continue;
        }
        const slow = len2(body.linvel());
        if (p.y < 0.11 && slow < 0.12 && up < 0.55) {
          // Rolling resistance on the deck for a pin that has fallen and is nearly still: the compound of round
          // colliders would otherwise rock for many seconds. A pin mid-impact keeps the normal response.
          body.setLinearDamping(3.5);
          body.setAngularDamping(5.5);
        } else if (p.y < 0.025 && slow < 0.006 && up > 0.9) {
          body.setLinearDamping(M.pinLinearDamping);
          body.setAngularDamping(2.6);
        } else {
          body.setLinearDamping(M.pinLinearDamping);
          body.setAngularDamping(M.pinAngularDamping);
        }
      }
      if (frames && time >= nextFrame) { snap(); nextFrame += frameUnits; }
      // Ending early never changed a result in the checks (same pins as running on to the sweep: verify.mjs).
      const pinsQuiet = deck.every(({body, gone}) => gone || body.isSleeping()
        || (len2(body.linvel()) < 0.003 && len2(body.angvel()) < 0.12));
      const ballsQuiet = rollers.every(b => b.out || b.body.isSleeping() || len2(b.body.linvel()) < 0.003);
      quiet = pinsQuiet && ballsQuiet ? quiet + du : 0;
      if (quiet >= quietUnits) { settled = true; break; }
      if (firstContact >= 0 && time - firstContact >= sweepUnits) { swept = true; break; }
      // Every ball has left play and the pins are still (gutter, pit): nothing more can happen.
      if (rollers.every(b => b.out) && pinsQuiet) { settled = true; break; }
    }
    if (frames && frames.at(-1).t !== round6(time / CLOCK)) snap();
    const after = deck.map(({n, body, gone, peak}) => {
      const [x, h, y, ...rotation] = pose(body);
      const off = gone || Math.abs(x) > half || y > lane.deckEnd;
      const tilt = upDot(body.rotation());
      return {n, x, y, h, rotation, gone: off, down: off || tilt < PHYSICS.standingUpDot, peak};
    });
    const ballsAfter = rollers.map(({body, gutter, out, touched, hookUnits}) => {
      const p = body.translation();
      return {x: p.x, y: p.z, h: p.y, gutter, out, touched, hookSeconds: round6(hookUnits / CLOCK)};
    });
    return {
      seconds: round6(time / CLOCK), steps, settled, swept, firstContact: firstContact < 0 ? -1 : round6(firstContact / CLOCK), pins: after, knocked: after.filter(p => p.down).length,
      gutter: rollers.length === 1 ? rollers[0].gutter : undefined, balls: ballsAfter, contacts,
      ...(frames ? {frames} : {}),
    };
  } finally {
    events.free();
    world.free();
  }
}

/** One Classic ball (the original lab entry point). */
export async function simulateWeightedThrow({launch, pins = rackPins(), lane = labLane(), ...options} = {}) {
  if (!validLaunch(launch) || !Array.isArray(pins) || pins.length > 10) {
    throw new TypeError('The physics lab accepts one Classic launch and up to ten standing pins');
  }
  return simulateWeighted({balls: [launch], pins, lane, ...options});
}

/** The pins a pinsetter leaves for the next ball: the standing ones, where they now stand. */
export const standingAfter = result => result.pins.filter(p => !p.down).map(({n, x, y}) => ({n, x, y}));
