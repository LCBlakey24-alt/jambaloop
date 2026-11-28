// The authoritative simulation and its browser prediction use the same metres,
// seconds and fixed steps. s is centreline station, x is lateral offset, vs/vx
// are actual horizontal tangent/right velocity and vy is world vertical velocity.
// y is the clearance underneath the sphere, relative to the local course floor.
import { courseLength, overGap, roadPlan, roadProfile, shoulder } from './course-profile.js';
import { hazards } from './layout.js';

export const boostDurationMs = 2400;
export const jumpDurationMs = 1200;

const gravity = 9.81;
const rollingGravity = gravity * 5 / 7; // solid sphere, I = 2 m r² / 5
const radius = .17;
const railsHeight = .31;
const sphereRestitution = .85;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const flaps = hazards.filter(hazard => hazard.kind === 'hurdle' || hazard.kind === 'barrier');
const hinges = new Map(flaps.map((hazard, index) => [hazard.id, index]));
const flapRadius = .045;

// A fixed metric lookup keeps expensive spline and cross-section sampling out
// of the server loop. 2 cm stations resolve even the shortest rumble strips.
const stations = Math.ceil(courseLength / .02);
const spacing = courseLength / stations;
let samples;
function buildSamples() {
  const width = new Float64Array(stations + 1), bank = new Float64Array(stations + 1);
  const open = new Float64Array(stations + 1), elevation = new Float64Array(stations + 1);
  const curvature = new Float64Array(stations + 1);
  return {width, bank, open, elevation, curvature};
}
function populate(g, i) {
  if (g.width[i]) return; // every real station is wider than zero
  const f = roadProfile(i / stations);
  g.width[i] = f.width; g.bank[i] = f.bank; g.open[i] = f.open;
  g.elevation[i] = f.elevation; g.curvature[i] = f.curvature;
}
function track(s, x) {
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

export function makeBody(slot, count, random = Math.random) {
  const available = track(0, 0).width - 2 * radius - .25;
  // Large grids use staggered rows when needed, with a common
  // start line and the same launch distribution for every marble design.
  const columns = Math.min(count, 6);
  const column = slot % columns, row = Math.floor(slot / columns);
  const n = Math.min(columns, count - row * columns);
  const x = (column - (n - 1) / 2) * Math.min(.43, available / Math.max(1, n - 1));
  const vs = 3.6 + .85 * random();
  const vx = (random() - .5) * .32;
  const s = -row * .41;
  const surface = track(s, x);
  return {slot, s, x, y:0, vs, vx, vy:surface.slope * vs + surface.cross * vx,
    radius, grounded:true, finish:null, lastHazard:null, lastCollision:null, stunUntil:0,
    boostUntil:0, lastBoostAt:null, boostPower:0, lastJumpAt:null, nextFeature:0,
    nextRecoveryAt:null, furthest:s, lastProgressAt:0, marbleContacts:0, railContacts:0, maxContactImpulse:0};
}

export function canBoostBody(body, timeMs) {
  return Number.isFinite(timeMs) && timeMs >= 0 && body.finish === null &&
    body.nextRecoveryAt === null && timeMs >= body.stunUntil && timeMs >= body.boostUntil;
}

export function boostBody(body, timeMs, strength) {
  if (!Number.isFinite(strength) || !canBoostBody(body, timeMs)) return false;
  body.boostPower = 1 + 1.8 * clamp(strength, 0, 1);
  body.boostUntil = timeMs + boostDurationMs;
  body.lastBoostAt = timeMs;
  return true;
}

export function canJumpBody(body, timeMs) {
  return Number.isFinite(timeMs) && timeMs >= 0 && body.grounded && body.finish === null &&
    body.nextRecoveryAt === null && timeMs >= body.stunUntil &&
    (body.lastJumpAt === null || timeMs - body.lastJumpAt >= jumpDurationMs);
}

export function jumpBody(body, timeMs) {
  if (!canJumpBody(body, timeMs)) return false;
  body.vy += 5.4;
  body.grounded = false;
  body.lastJumpAt = timeMs;
  return true;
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
  let along = rotation * body.vx - resistance * body.vs;
  const across = -rotation * body.vs - resistance * body.vx;
  if (body.boostUntil > timeMs) along += body.boostPower;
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
  if (!gap && body.y < railsHeight && Math.abs(body.x) > edge &&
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

function restore(body, timeMs) {
  const current = hazards[body.nextFeature];
  if (current && current.kind === 'gap' && Math.abs(current.at - body.s / courseLength) < .045) {
    body.s = Math.max(body.s, current.to * courseLength + body.radius);
    recordHazard(body, current, 'hit', timeMs);
  }
  body.x = clamp(body.x, -.45, .45);
  body.y = 0; body.vx = 0; body.vs = 3.65;
  const f = track(body.s, body.x);
  body.vy = f.slope * body.vs;
  body.grounded = true;
  body.nextRecoveryAt = null;
  body.lastProgressAt = timeMs;
  body.furthest = body.s;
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

export function stepWorld(bodies, elapsedMs, dtMs) {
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
      if (body.s > body.furthest + .20) {body.furthest = body.s; body.lastProgressAt = timeMs;}
      if ((body.nextRecoveryAt !== null && timeMs >= body.nextRecoveryAt) || timeMs - body.lastProgressAt > 2700) {
        restore(body, timeMs);
      }
      const hazard = hazards[body.nextFeature];
      if (hazard) {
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
            else recordHazard(body, hazard, body.lastJumpAt !== null && timeMs - body.lastJumpAt < 1600 ? 'cleared' : 'avoided', crossing);
            body.featureContact = false;
          }
        } else if (hazard.kind === 'bumps') {
          if (body.s >= hazard.from * courseLength && body.s < hazard.to * courseLength && body.y < .025) {
            body.featureContact = true;
          }
          if (body.s >= hazard.to * courseLength) {
            const hit = Boolean(body.featureContact);
            recordHazard(body, hazard, hit ? 'hit' : 'cleared', timeMs);
            if (hit) {receipt(body, 'hazard', timeMs, .3); body.stunUntil = Math.max(body.stunUntil, timeMs + 180);}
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
    // A third marble can push an already resolved pair together. Revisit
    // the pack only on steps where the first pass actually found a contact.
    for (let pass = 0; pass < 3; pass++) {
      let touched = false;
      for (let i = 0; i < bodies.length - 1; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          if (contacts(bodies[i], bodies[j], timeMs)) touched = true;
        }
      }
      if (!touched) break;
    }
  }
}
