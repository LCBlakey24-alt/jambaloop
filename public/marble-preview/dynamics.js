// The authoritative simulation and its browser prediction use the same metres,
// seconds and fixed steps. s is centreline station, x is lateral offset, vs/vx
// are actual horizontal tangent/right velocity and vy is world vertical velocity.
// y is the clearance underneath the sphere, relative to the local course floor.
//
// Gravity edition (6 December 2026): nobody steers, boosts or jumps. Gravity,
// the track, pegs, fans, splits and other marbles decide every position.
//
// Several courses (7 December 2026): buildDynamics(course) gives each course
// definition its own world. The module's own exports are Switchback Circuit's.
import { buildProfile, railHeight, shoulder } from './course-profile.js';
import { buildLayout, dividerHalfWidth, pegRadius } from './layout.js';
import { switchback } from './courses.js';

const gravity = 9.81;
const rollingGravity = gravity * 5 / 7; // solid sphere, I = 2 m r² / 5
const radius = .17;
const sphereRestitution = .85;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const flapRadius = .045;
// Stuck marshal: a ball that has not gained 20 cm on its best distance for
// stuckMs while barely moving, or for stuckCapMs whatever it is doing (rocking
// in a pocket), is returned to an open lane. A ball still rolling back after a
// hard bounce is left alone until the cap.
export const stuckMs = 2500;
export const stuckCapMs = 6000;
const progressInterval = .20;
const stuck = (body, timeMs, legacy) => {
  const idle = timeMs - body.lastProgressAt;
  if (idle > stuckCapMs) return true;
  // A marble knocked back more than one progress interval slows to a
  // stop as it changes direction. Let gravity take it downhill again.
  // A genuine pocket still has the same six-second hard limit.
  if (!legacy && body.s < body.furthest - progressInterval) return false;
  return idle > stuckMs && Math.hypot(body.vs, body.vx) < .35;
};

const built = new WeakMap();

export function buildDynamics(course) {
if (built.has(course)) return built.get(course);
const {fans, hazards, pegs, splits} = buildLayout(course);
const {courseLength, overGap, roadPlan, roadProfile, bermed} = buildProfile(course);
const flaps = hazards.filter(hazard => hazard.kind === 'hurdle' || hazard.kind === 'barrier');
const hinges = new Map(flaps.map((hazard, index) => [hazard.id, index]));
// A fixed metric lookup keeps expensive spline and cross-section sampling out
// of the server loop. 2 cm stations resolve even the shortest rumble strips.
const stations = Math.ceil(courseLength / .02);
const spacing = courseLength / stations;
let samples;
function buildSamples() {
  const width = new Float64Array(stations + 1), bank = new Float64Array(stations + 1);
  const open = new Float64Array(stations + 1), elevation = new Float64Array(stations + 1);
  const curvature = new Float64Array(stations + 1);
  return {width, bank, open, elevation, curvature, ...(bermed ? {berm:new Float64Array(stations + 1)} : {})};
}
function populate(g, i) {
  if (g.width[i]) return; // every real station is wider than zero
  const f = roadProfile(i / stations);
  g.width[i] = f.width; g.bank[i] = f.bank; g.open[i] = f.open;
  g.elevation[i] = f.elevation; g.curvature[i] = f.curvature;
  if (g.berm) g.berm[i] = f.berm ?? 0;
}
function plainTrack(s, x) {
  const f = clamp(s / spacing, 0, stations);
  const i = Math.min(Math.floor(f), stations - 1), t = f - i;
  const g = samples ??= buildSamples();
  const j = i + 1;
  populate(g, i); populate(g, j);
  const w = g.width[i] + (g.width[j] - g.width[i]) * t;
  const bank = g.bank[i] + (g.bank[j] - g.bank[i]) * t;
  const open = g.open[i] + (g.open[j] - g.open[i]) * t;
  const hA = g.elevation[i] + g.bank[i] * x + shoulder(1.4 * x / g.width[i], g.open[i]);
  const hB = g.elevation[j] + g.bank[j] * x + shoulder(1.4 * x / g.width[j], g.open[j]);
  const u = x * 1.4 / w, du = .002;
  return { height: hA + (hB - hA) * t, slope: (hB - hA) / spacing,
    cross: bank + (shoulder(u + du, open) - shoulder(u - du, open)) * .5 / du * 1.4 / w,
    width: w, curvature: g.curvature[i] + (g.curvature[j] - g.curvature[i]) * t };
}
// The same lookup with the outside-only berm of a bermed bend added.
function bermTrack(s, x) {
  const plain = plainTrack(s, x);
  const f = clamp(s / spacing, 0, stations);
  const i = Math.min(Math.floor(f), stations - 1), t = f - i, g = samples;
  const bA = Math.max(0, g.berm[i] * x), bB = Math.max(0, g.berm[i + 1] * x);
  const berm = g.berm[i] + (g.berm[i + 1] - g.berm[i]) * t;
  plain.height += bA + (bB - bA) * t;
  plain.slope += (bB - bA) / spacing;
  if (berm * x > 0) plain.cross += berm;
  return plain;
}
const track = bermed ? bermTrack : plainTrack;

function makeBody(slot, count, random = Math.random) {
  const available = track(0, 0).width - 2 * radius - .25;
  // At most twelve spheres fit across this hopper. A second row on the
  // same floor runs straight into the first and pushes it away. Split a
  // larger field across two lips instead. The upper exit clears the lower
  // one in flight, so either row can take the lead before the first turn.
  const twin = count > 12;
  const columns = twin ? Math.ceil(count / 2) : count;
  const upper = slot >= columns;
  const column = slot % columns;
  const n = upper ? count - columns : columns;
  const x = (column - (n - 1) / 2) * Math.min(.43, available / Math.max(1, n - 1));
  // Two seeded draws per entrant as before. The upper lip is 40 cm back
  // and throws slightly faster. Both decks have the same launch spread.
  // From here on the ordinary gravity and contact solver handles every ball.
  const boost = course.grid?.upperBoostBySize?.[count] ?? .84;
  const vs = twin ? .95 + 3 * random() + (upper ? boost : 0) : 2.2 + .5 * random();
  const vx = (random() - .5) * (twin ? .42 : .32);
  // Outside cells start slightly forward to allow for the funnel. Keep
  // the course-specific stagger and original launch for 2–12 racers.
  const half = (columns - 1) / 2 * Math.min(.43, available / Math.max(1, columns - 1));
  const s = twin ? (upper ? 0 : .4) + .1 * Math.abs(x) / (available / 2)
    : (course.grid?.stagger ?? 0) * (half ? Math.abs(x / half) : 0);
  const surface = track(s, x);
  const vy = surface.slope * vs + surface.cross * vx + (upper ? 1.6 : 0);
  return {slot, s, x, y:upper ? .8 : 0, vs, vx, vy,
    radius, grounded:!upper, finish:null, lastHazard:null, lastCollision:null, stunUntil:0, nextFeature:0,
    nextRecoveryAt:null, furthest:s, lastProgressAt:0, recoveries:0, marbleContacts:0, railContacts:0, pegContacts:0, maxContactImpulse:0};
}

function receipt(body, type, timeMs, impulse, otherId) {
  if (impulse < .10) return;
  const previous = body.lastCollision;
  // A tiny floor or rail correction on the same tick must not hide a knock.
  if (previous && timeMs - previous.timeMs <= 50 && previous.impulse >= impulse) return;
  body.lastCollision = {type, timeMs, impulse, ...(otherId == null ? {} : {otherId})};
}

function recordHazard(body, hazard, outcome, timeMs) {
  body.lastHazard = {...hazard, outcome, timeMs};
  body.nextFeature++;
}

function roll(body, timeMs, dt) {
  const priorStation = body.s;
  const f = track(priorStation, body.x);
  const worldY = f.height + body.radius + body.y;
  // For an offset racing line the physical length is (1 - curvature*x) ds.
  // Converting both velocities to that Frenet basis preserves momentum when
  // a freely moving ball enters a bend, including outward travel to its rail.
  const metric = Math.max(.35, 1 - f.curvature * body.x);
  const stationSpeed = body.vs / metric;
  const rotation = f.curvature * stationSpeed;
  const planarSpeed = Math.hypot(body.vs, body.vx);
  const resistance = .012 * planarSpeed + (body.grounded ? .045 / Math.max(.5, planarSpeed) : 0);
  const along = rotation * body.vx - resistance * body.vs;
  const across = -rotation * body.vs - resistance * body.vx + crosswind(priorStation, timeMs);
  body.vs += along * dt;
  body.vx += across * dt;
  body.s += body.vs / metric * dt;
  body.x += body.vx * dt;

  let next = track(body.s, body.x);
  const gap = overGap(body.s / courseLength);
  const accelY = body.grounded && !gap ? rollingGravity : gravity;
  const airborneY = worldY + body.vy * dt - .5 * accelY * dt * dt;
  body.vy -= accelY * dt;
  body.y = airborneY - next.height - body.radius;
  const edge = next.width * .5 - body.radius;
  // Low curbs are genuine contacts. An airborne marble can overshoot one.
  if (!gap && body.y < railHeight && Math.abs(body.x) > edge &&
      Math.abs(body.x) < edge + body.radius * 1.45) {
    const side = Math.sign(body.x), speedInto = side * body.vx;
    body.x = side * edge;
    next = track(body.s, body.x);
    body.y = airborneY - next.height - body.radius;
    if (speedInto > 0) {
      body.vx -= side * 1.38 * speedInto;
      if (speedInto > .15) body.railContacts++;
      body.vs *= 1 - Math.min(.08, speedInto * .014);
      receipt(body, 'rail', timeMs, speedInto * 1.38);
    }
  }
  const onRoad = Math.abs(body.x) <= edge + body.radius;
  // A ball arriving beneath the far edge hits the deck face. Do not snap
  // it upward onto the bridge and award a successful jump.
  if (!gap && body.y < -.06 && overGap(priorStation / courseLength) && body.nextRecoveryAt === null) {
    body.nextRecoveryAt = timeMs + 550;
    body.stunUntil = body.nextRecoveryAt;
    receipt(body, 'hazard', timeMs, Math.hypot(body.vs, body.vy));
    body.vs *= .42;
  }
  if (!gap && onRoad && body.y <= .0002 && body.y > -.45 && body.nextRecoveryAt === null) {
    const metricNext = Math.max(.35, 1 - next.curvature * body.x);
    const normalS = next.slope / metricNext, normalX = next.cross;
    const floorVelocity = body.vs * normalS + body.vx * normalX;
    const impact = Math.max(0, floorVelocity - body.vy);
    // Project velocity onto the new tangent plane on every supporting contact.
    // This trades forward speed for height on ramps and for lateral speed on
    // banked corners; the track cannot create energy at a sudden grade change.
    const bounce = !body.grounded && impact > 1.55 ? .16 : 0;
    if (impact > 0) {
      const impulse = impact / (1 + normalS * normalS + normalX * normalX);
      body.vs -= normalS * impulse * (1 + bounce);
      body.vx -= normalX * impulse * (1 + bounce);
      if (impact > .8) receipt(body, 'track', timeMs, impulse);
    }
    body.y = 0;
    body.vy = body.vs * normalS + body.vx * normalX + impact * bounce;
    body.grounded = !bounce;
  } else {
    body.grounded = false;
  }
  // Only fallen balls use this recovery. No hidden pace target or assigned
  // finishing time is applied to a racer rolling normally on the course.
  if ((!onRoad && body.y < -.55) || body.y < -.63) {
    if (body.nextRecoveryAt === null) {
      body.nextRecoveryAt = timeMs + 550;
      receipt(body, 'track', timeMs, Math.abs(body.vy));
      body.stunUntil = body.nextRecoveryAt;
    }
  }
}

// Fixed features, in station metres, for the pegs, dividers and fan zones.
const pegStations = pegs.map(peg => ({...peg, s:peg.at * courseLength}));
const splitStations = splits.map(split => ({...split, a:split.from * courseLength, b:split.to * courseLength}));
const fanStations = fans.map(fan => ({...fan, a:fan.from * courseLength, b:fan.to * courseLength}));
const flapStations = flaps.map(flap => flap.at * courseLength);
// Clock gates (7 December 2026): a lock closes the whole road on a fixed
// cycle and holds the front-runners while the pack catches up; shutters close
// one half, then the other. Both run on the race clock alone.
const clockGates = hazards.filter(h => h.kind === 'lock' || h.kind === 'shutter')
  .map(h => ({...h, s:h.at * courseLength, index:hazards.indexOf(h)}));
const gateThickness = .04;
/** Which part of the road a clock gate blocks at this instant: null, 'all', -1 (left) or 1 (right). */
function gateBlock(gate, timeMs, clearedThrough) {
  // Big grids use a one-way latch. Once a marble has cleared the
  // far face, both panels stay down for the rest of this heat. A
  // front-runner still encounters the normal clock, including shortcuts.
  if (clearedThrough > gate.s + radius + gateThickness) return null;
  const phase = ((timeMs + (gate.offset ?? 0)) % gate.period + gate.period) % gate.period;
  if (gate.kind === 'lock') return phase < gate.closed ? 'all' : null;
  // A one-sided shutter (8 December 2026) guards a single lane: a timed
  // shortcut that is open only for part of its cycle.
  if (gate.side) return phase < gate.closed ? gate.side : null;
  const half = gate.period / 2;
  if (phase < gate.closed) return -1;
  if (phase >= half && phase < half + gate.closed) return 1;
  return null;
}

// Spinners (8 December 2026): a bar turning about a post in the middle of a
// straight, like a turnstile. Its angle is a function of the race clock alone,
// so every screen and the sealed handover see the same sweep. The angle is in
// the local station/lateral plane: 0 lies along the road.
const spinners = hazards.filter(h => h.kind === 'spinner')
  .map(h => ({...h, s:h.at * courseLength, x:h.x ?? 0, arm:h.arm ?? .6, thick:h.thick ?? .045,
    omega:(h.turn ?? 1) * 2 * Math.PI / ((h.period ?? 3000) / 1000)}));
const spinnerAngle = (spinner, timeMs) => (spinner.phase ?? 0) + spinner.omega * timeMs / 1000;
function spinnerContact(body, timeMs) {
  if (!spinners.length || body.y > .36 || body.nextRecoveryAt !== null) return false;
  let touched = false;
  for (const spinner of spinners) {
    const ds = body.s - spinner.s, dx = body.x - spinner.x, reach = body.radius + spinner.thick;
    if (Math.abs(ds) > spinner.arm + reach || Math.abs(dx) > spinner.arm + reach) continue;
    const angle = spinnerAngle(spinner, timeMs), us = Math.cos(angle), ux = Math.sin(angle);
    const along = clamp(ds * us + dx * ux, -spinner.arm, spinner.arm);
    const cs = along * us, cx = along * ux;
    const ns0 = ds - cs, nx0 = dx - cx, distance = Math.hypot(ns0, nx0);
    if (distance >= reach) continue;
    // Dead on the bar: push the ball to the side the bar is sweeping towards.
    const ns = distance > 1e-6 ? ns0 / distance : -ux * Math.sign(spinner.omega * (along || 1));
    const nx = distance > 1e-6 ? nx0 / distance : us * Math.sign(spinner.omega * (along || 1));
    body.s += ns * (reach - distance);
    body.x += nx * (reach - distance);
    // The bar's surface moves at omega × r where it touches the ball.
    const ws = -spinner.omega * cx, wx = spinner.omega * cs;
    const closing = (body.vs - ws) * ns + (body.vx - wx) * nx;
    if (closing < 0) {
      body.vs -= 1.5 * closing * ns;
      body.vx -= 1.5 * closing * nx;
      if (-closing > .25) body.pegContacts++;
      receipt(body, 'hazard', timeMs, -closing * 1.5);
      // The bar is padded on its uphill sweep: it can stop a marble and knock it sideways, but never throws it
      // back up the course, where it would rock between the bar and the gate behind it (8 December 2026).
      if (body.vs < 0) { body.vx += Math.sign(body.vx || nx || 1) * Math.min(.6, -body.vs * .5); body.vs = 0; }
    }
    touched = true;
  }
  return touched;
}

// A crosswind fan pair blows the pack from side to side on a fixed cycle. The
// phase depends on the race clock only, so every viewer sees the same gust.
function crosswind(s, timeMs) {
  for (const fan of fanStations) {
    if (s < fan.a || s > fan.b) continue;
    const ease = Math.min(1, (s - fan.a) / .8, (fan.b - s) / .8);
    return fan.power * ease * Math.sin(2 * Math.PI * timeMs / fan.period);
  }
  return 0;
}

function inSplit(s) { return splitStations.find(split => s >= split.a && s <= split.b); }
const dividersOf = split => split.dividers ?? [0];

// Pegs are short posts. Treat each as a vertical cylinder in the local
// station/lateral plane and reflect the closing velocity with some loss.
function pegContacts(body, timeMs) {
  if (body.y > .36 || body.nextRecoveryAt !== null) return false;
  let touched = false;
  for (const peg of pegStations) {
    const delta = body.s - peg.s;
    if (delta > .4 || delta < -.4) continue;
    const metric = Math.max(.35, 1 - track(peg.s, peg.x).curvature * peg.x);
    const ds = delta * metric, dx = body.x - peg.x, distance = Math.hypot(ds, dx), reach = body.radius + (peg.r ?? pegRadius);
    if (distance >= reach) continue;
    // A dead-centre hit is resolved to one side by the peg's own position,
    // never by a random draw, so replays agree.
    const ns = distance > 1e-6 ? ds / distance : 0, nx = distance > 1e-6 ? dx / distance : (peg.x > 0 ? -1 : 1);
    body.s += ns * (reach - distance) / metric;
    body.x += nx * (reach - distance);
    const closing = body.vs * ns + body.vx * nx;
    if (closing < 0) {
      const kick = peg.kick ?? 1.15;
      body.vs -= kick * closing * ns;
      body.vx -= kick * closing * nx;
      if (-closing > .25) body.pegContacts++;
      receipt(body, 'peg', timeMs, -closing * kick);
    }
    // The peg's domed cap never lets a ball balance on it: a slow ball
    // resting nearly head-on is rolled off to the side it already leans to.
    if (ns < (peg.slide ?? -.93) && Math.abs(body.vs) < .8) {
      const side = Math.abs(nx) > 1e-3 ? Math.sign(nx) : (peg.x > 0 ? -1 : 1);
      body.vx = side * Math.max(side * body.vx, .4);
    }
    touched = true;
  }
  return touched;
}

// A split is a low divider with a rounded nose (a three-lane split has two).
// The nose works like a peg; along the wall a ball keeps to the lane it entered.
function dividerContact(body, timeMs) {
  const split = inSplit(body.s);
  if (!split || body.y > railHeight || body.nextRecoveryAt !== null) return false;
  const reach = body.radius + dividerHalfWidth;
  const nose = body.s - split.a;
  let touched = false;
  for (const offset of dividersOf(split)) {
    const x = body.x - offset;
    if (nose < reach) {
      const distance = Math.hypot(nose, x);
      if (distance >= reach) continue;
      const ns = distance > 1e-6 ? nose / distance : 0, nx = distance > 1e-6 ? x / distance : (body.slot % 2 ? 1 : -1);
      body.s += ns * (reach - distance); body.x += nx * (reach - distance);
      const closing = body.vs * ns + body.vx * nx;
      if (closing < 0) { body.vs -= 1.4 * closing * ns; body.vx -= 1.4 * closing * nx; receipt(body, 'hazard', timeMs, -closing * 1.4); }
      touched = true;
      continue;
    }
    if (Math.abs(x) >= reach) continue;
    const side = x > 0 ? 1 : x < 0 ? -1 : (body.slot % 2 ? 1 : -1);
    body.x = offset + side * reach;
    if (side * body.vx < 0) {
      receipt(body, 'hazard', timeMs, -side * body.vx * 1.38);
      body.vx -= 1.38 * body.vx;
    }
    touched = true;
  }
  return touched;
}

function holdAtGate(body, gate, timeMs) {
  body.heldAt = timeMs;
  // A sphere stops one radius before the panel, outside the centre-based
  // hazard interval. Remember the hit until the marble leaves the gate.
  if (body.nextFeature === gate.index) body.featureContact = true;
}

// A closed clock gate is a low wall across its part of the road. A ball that
// reaches it is held against its padding. One already through rolls on.
function gateContact(body, from, timeMs, clearedThrough) {
  if (!clockGates.length || body.y > railHeight || body.nextRecoveryAt !== null) return false;
  let touched = false;
  for (const gate of clockGates) {
    const reach = body.radius + gateThickness;
    if (body.s <= gate.s - reach - .05 || from > gate.s - reach + 1e-6) continue;
    const block = gateBlock(gate, timeMs, clearedThrough);
    if (block === null) continue;
    if (block !== 'all') {
      // The closed half runs from the curb to the centre line, ending in a
      // rounded post: a ball across the centre line is turned to the open side.
      const inside = block * body.x;
      if (inside < -reach) continue;
      if (inside < 0) {
        const ds = body.s - gate.s, distance = Math.hypot(ds, body.x);
        if (distance >= reach) continue;
        const ns = distance > 1e-6 ? ds / distance : -1, nx = distance > 1e-6 ? body.x / distance : -block;
        body.s += ns * (reach - distance); body.x += nx * (reach - distance);
        const closing = body.vs * ns + body.vx * nx;
        if (closing < 0) { body.vs -= closing * ns; body.vx -= closing * nx; receipt(body, 'hazard', timeMs, -closing); }
        holdAtGate(body, gate, timeMs);
        touched = true;
        continue;
      }
    }
    if (body.s > gate.s - reach) {
      body.s = gate.s - reach;
      holdAtGate(body, gate, timeMs);
      // The gate face is padded: a ball stops against it, it does not bounce away.
      if (body.vs > 0) { receipt(body, 'hazard', timeMs, body.vs); body.vs = 0; }
      touched = true;
    }
  }
  return touched;
}

// The queue behind a closed gate: a slow ball close behind one that is held
// (or already queued) is waiting too, whether or not the two are touching.
function queue(bodies, timeMs) {
  for (const gate of clockGates) {
    if (gateBlock(gate, timeMs, bodies[0].clearedThrough) === null) continue;
    const near = bodies.filter(b => b.finish === null && b.nextRecoveryAt === null && b.s > gate.s - 4 && b.s <= gate.s);
    for (let pass = 0, grew = true; grew && pass < 8; pass++) {
      grew = false;
      for (const b of near) {
        if (b.heldAt === timeMs || Math.hypot(b.vs, b.vx) > .6) continue;
        if (near.some(a => a.heldAt === timeMs && a.s > b.s && a.s - b.s < .55 && Math.abs(a.x - b.x) < .5)) { b.heldAt = timeMs; grew = true; }
      }
    }
  }
}

// The marshal returns a fallen or stuck ball to an open lane a little further
// on, clear of pegs, the divider and the spring bars. It is never eliminated.
function restore(body, timeMs, reason) {
  const before = body.s;
  const current = hazards[body.nextFeature];
  if (current && current.kind === 'gap' && Math.abs(current.at - body.s / courseLength) < .045) {
    body.s = Math.max(body.s, current.to * courseLength + body.radius);
    recordHazard(body, current, 'hit', timeMs);
  }
  body.s = Math.min(courseLength - .05, Math.max(body.s, body.furthest) + .25);
  for (const line of flapStations) if (body.s > line - .6 && body.s < line + .8) body.s = line + .8;
  for (const gate of clockGates) if (body.s > gate.s - .6 && body.s < gate.s + .5) body.s = gate.s + .5;
  for (const spinner of spinners) if (body.s > spinner.s - spinner.arm - .5 && body.s < spinner.s + spinner.arm + .4) body.s = spinner.s + spinner.arm + .4;
  const half = track(body.s, 0).width / 2 - body.radius - .05;
  const lanes = [0, .3, -.3, .6, -.6, .9, -.9].filter(x => Math.abs(x) <= half);
  const split = inSplit(body.s), divider = body.radius + dividerHalfWidth + .04;
  const free = x => (!split || dividersOf(split).every(offset => Math.abs(x - offset) >= divider)) &&
    pegStations.every(peg => peg.s < body.s - .3 || peg.s > body.s + 1 || Math.abs(peg.x - x) > body.radius + (peg.r ?? pegRadius) + .04);
  body.x = lanes.find(free) ?? (split ? Math.sign(body.x || 1) * Math.max(divider, Math.min(half, Math.abs(body.x))) : 0);
  body.y = 0; body.vx = 0; body.vs = 2.6;
  const f = track(body.s, body.x);
  body.vy = f.slope * body.vs;
  body.grounded = true;
  body.nextRecoveryAt = null;
  body.stunUntil = 0;
  body.lastProgressAt = timeMs;
  body.furthest = body.s;
  body.recoveries++;
  body.lastRecovery = {timeMs, reason, from:before, to:body.s};
}

// Each lightweight, spring-return bar pivots about a transverse axle at
// floor level. Use its segment normal and effective rotational mass to
// transfer momentum to the bar. Closely following racers can share the opening.
function flapContact(body, hazard, i, angles, speeds, timeMs) {
  const s0 = hazard.at * courseLength, angle = angles[i];
  const arm = (hazard.kind === 'barrier' ? .47 : .39) - flapRadius;
  const y0 = track(s0, body.x).height;
  const ds = body.s - s0, dy = track(body.s, body.x).height + body.radius + body.y - y0;
  const sn = Math.sin(angle), cs = Math.cos(angle);
  const length = clamp(ds * sn + dy * cs, 0, arm);
  const dx = ds - length * sn, dz = dy - length * cs;
  const distance = Math.hypot(dx, dz), limit = body.radius + flapRadius;
  if (distance >= limit || length < .035 || body.nextRecoveryAt !== null) return false;
  const ns = distance > 1e-8 ? dx / distance : -1;
  const ny = distance > 1e-8 ? dz / distance : 0;
  const lever = length * (ns * cs - ny * sn);
  const closing = body.vs * ns + body.vy * ny - speeds[i] * lever;
  if (closing >= 0) return false;
  const inertia = .026;
  const impulse = -1.16 * closing / (1 + lever * lever / inertia);
  body.vs += impulse * ns;
  body.vy += impulse * ny;
  speeds[i] -= lever * impulse / inertia;
  // Share geometric correction with the compliant hinge too.
  const penetration = (limit - distance) / (1 + lever * lever / inertia);
  body.s += ns * penetration;
  body.y += ny * penetration;
  angles[i] = clamp(angles[i] - lever * penetration / inertia, 0, 1.545);
  receipt(body, 'hazard', timeMs, impulse);
  body.stunUntil = Math.max(body.stunUntil, timeMs + Math.min(500, impulse * 125));
  return true;
}

function contacts(a, b, timeMs) {
  if (a.finish !== null || b.finish !== null || a.nextRecoveryAt !== null || b.nextRecoveryAt !== null) return;
  const reach = a.radius + b.radius, centreDelta = b.s - a.s;
  // The inside of a bend covers less real distance than the centreline.
  // Broad-phase in station units, then test the actual XYZ centres of both
  // spheres in the same world basis as the renderer.
  if (Math.abs(centreDelta) > reach * 4) return false;
  const pa = roadPlan(a.s / courseLength), pb = roadPlan(b.s / courseLength);
  const ha = track(a.s, a.x).height, hb = track(b.s, b.x).height;
  const dx = (pb.x + pb.dz * b.x) - (pa.x + pa.dz * a.x);
  const dz = (pb.z - pb.dx * b.x) - (pa.z - pa.dx * a.x);
  const dy = hb + b.radius + b.y - ha - a.radius - a.y;
  const distance = Math.hypot(dx, dy, dz);
  if (distance >= reach - .00001) return false;
  const nx = distance ? dx / distance : pa.dz;
  const nz = distance ? dz / distance : -pa.dx;
  const ny = distance ? dy / distance : 0;
  const ta = nx * pa.dx + nz * pa.dz, ra = nx * pa.dz - nz * pa.dx;
  const tb = nx * pb.dx + nz * pb.dz, rb = nx * pb.dz - nz * pb.dx;
  const overlap = (reach - distance + .00005) * .5;
  a.s -= ta * overlap / Math.max(.25, 1 - pa.curvature * a.x);
  b.s += tb * overlap / Math.max(.25, 1 - pb.curvature * b.x);
  a.x -= ra * overlap; b.x += rb * overlap;
  a.y += ha - track(a.s, a.x).height - ny * overlap;
  b.y += hb - track(b.s, b.x).height + ny * overlap;
  if (a.grounded) a.y = Math.max(0, a.y);
  if (b.grounded) b.y = Math.max(0, b.y);
  // A ball resting against one held by a closed gate is waiting in its queue.
  if (a.heldAt >= timeMs - 40 && b.s < a.s) b.heldAt = timeMs;
  else if (b.heldAt >= timeMs - 40 && a.s < b.s) a.heldAt = timeMs;
  const vn = b.vs * tb + b.vx * rb - a.vs * ta - a.vx * ra + (b.vy - a.vy) * ny;
  if (vn >= 0) return true;
  const impulse = -vn * (1 + sphereRestitution) * .5; // equal masses, impulse per unit mass
  if (impulse > .10) {
    for (const body of [a, b]) {
      body.marbleContacts++;
      body.maxContactImpulse = Math.max(body.maxContactImpulse, impulse);
    }
  }
  a.vs -= ta * impulse; b.vs += tb * impulse;
  a.vx -= ra * impulse; b.vx += rb * impulse;
  a.vy -= ny * impulse; b.vy += ny * impulse;
  if (a.vy > 1 && ny < -.25) a.grounded = false;
  if (b.vy > 1 && ny > .25) b.grounded = false;
  receipt(a, 'marble', timeMs, impulse, b.id ?? b.slot);
  receipt(b, 'marble', timeMs, impulse, a.id ?? a.slot);
  return true;
}

function stepWorld(bodies, elapsedMs, dtMs, legacy = false) {
  if (!bodies.length || !(dtMs > 0)) return;
  // The heat controller supplies 60 Hz steps. Subdivide other callers' long
  // intervals too, so a reconnect cannot tunnel through a narrow post.
  const count = Math.max(1, Math.ceil(dtMs / (1000 / 60 + 1e-7)));
  const stepMs = dtMs / count, dt = stepMs / 1000;
  const shared = bodies[0];
  shared.gateAngles ??= flaps.map(() => 0);
  shared.gateSpeeds ??= flaps.map(() => 0);
  for (let k = 0; k < count; k++) {
    const timeMs = elapsedMs + (k + 1) * stepMs;
    for (let i = 0; i < flaps.length; i++) {
      const v = shared.gateSpeeds[i] + (-5.8 * shared.gateAngles[i] - 2.1 * shared.gateSpeeds[i]) * dt;
      const angle = shared.gateAngles[i] + v * dt;
      shared.gateAngles[i] = clamp(angle, 0, 1.545);
      shared.gateSpeeds[i] = Math.abs(shared.gateAngles[i] - angle) > 1e-8 ? v * -.12 : v;
    }
    for (const body of bodies) {
      if (body.finish !== null) continue;
      const from = body.s;
      roll(body, timeMs, dt);
      // A slowly reversed ball can rock at the base of a steep ramp after a
      // knock. The marshal puts it back in play just as it would a fallen ball.
      if (body.s > body.furthest + progressInterval) {body.furthest = body.s; body.lastProgressAt = timeMs;}
      // Waiting at a closed gate, or in its queue, is not being stuck; nor is
      // pulling away again from rest in the moments after it opens.
      if (timeMs - body.heldAt <= 1500) body.lastProgressAt = timeMs;
      if ((body.nextRecoveryAt !== null && timeMs >= body.nextRecoveryAt) || stuck(body, timeMs, legacy)) {
        restore(body, timeMs, body.nextRecoveryAt !== null ? "fall" : "stuck");
      }
      const knocked = pegContacts(body, timeMs) | dividerContact(body, timeMs) | gateContact(body, from, timeMs, shared.clearedThrough) | spinnerContact(body, timeMs);
      const hazard = hazards[body.nextFeature];
      if (hazard && hazard.kind !== 'gap' && !hinges.has(hazard.id)) {
        const a = hazard.from * courseLength, b = hazard.to * courseLength;
        if (body.s >= a && body.s < b && (knocked || (hazard.kind === 'bumps' && body.y < .025))) body.featureContact = true;
        if (body.s >= b) {
          const hit = Boolean(body.featureContact);
          recordHazard(body, hazard, hit ? 'hit' : 'cleared', timeMs);
          if (hit && hazard.kind === 'bumps') receipt(body, 'hazard', timeMs, .3);
          body.featureContact = false;
        }
      } else if (hazard) {
        const line = courseLength * hazard.at;
        const crossing = timeMs - stepMs + stepMs * clamp((line - from) / (body.s - from || 1), 0, 1);
        const hinge = hinges.get(hazard.id);
        if (hinge !== undefined) {
          if (Math.abs(body.s - line) < .85 && flapContact(body, hazard, hinge, shared.gateAngles, shared.gateSpeeds, timeMs)) {
            body.featureContact = true;
            if (!body.lastHazard || body.lastHazard.id !== hazard.id) body.lastHazard = {...hazard, outcome:'hit', timeMs};
          }
          if (body.s > line + .7) {
            if (body.featureContact) body.nextFeature++;
            else recordHazard(body, hazard, 'cleared', crossing);
            body.featureContact = false;
          }
        } else if (body.s >= hazard.to * courseLength && body.nextRecoveryAt === null) {
          if (body.y < -.08) { body.nextRecoveryAt = timeMs + 550; body.stunUntil = body.nextRecoveryAt; }
          else recordHazard(body, hazard, 'cleared', timeMs);
        }
      }
      if (body.s >= courseLength && body.nextRecoveryAt === null && body.y >= -.06) {
        const frac = clamp((courseLength - from) / (body.s - from || 1), 0, 1);
        body.finish = timeMs - stepMs + frac * stepMs;
        body.s = courseLength;
      }
    }
    // Update only after every racer has faced the same gate state this
    // tick. Keep the high-water mark even if the leader bounces backwards.
    const clearanceAtStart = shared.clearedThrough;
    if (clearanceAtStart !== undefined) {
      for (const body of bodies) if (body.s > shared.clearedThrough) shared.clearedThrough = body.s;
    }
    if (clockGates.length) queue(bodies, timeMs);
    // A third marble can push an already resolved pair together. Revisit
    // the pack only on steps where the first pass actually found a contact.
    for (let pass = 0; pass < 3; pass++) {
      let touched = false;
      for (let i = 0; i < bodies.length - 1; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i], b = bodies[j], fromA = a.s, fromB = b.s;
          if (!contacts(a, b, timeMs)) continue;
          touched = true;
          // A shove can push the leading marble through a closed gate.
          // Resolve the wall before the next pair, while we still know
          // which side each ball came from. Use the same latch as roll().
          if (!legacy) {
            gateContact(a, fromA, timeMs, clearanceAtStart);
            gateContact(b, fromB, timeMs, clearanceAtStart);
          }
        }
      }
      if (!touched) break;
    }
  }
}
const dynamics = {course, makeBody, stepWorld, crosswind, gateBlock, gateThickness, clockGates, spinners, spinnerAngle};
built.set(course, dynamics);
return dynamics;
}

// Switchback Circuit stays the default for every caller that names no course.
export const {makeBody, stepWorld, crosswind} = buildDynamics(switchback);
