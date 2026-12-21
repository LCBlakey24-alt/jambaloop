// Shadow simulation for Classic ten-pin only. It is not imported by the game.
import RAPIER from '@dimforge/rapier3d-compat';
import {BALL_RADIUS, laneFor, rackPins} from '../../public/strike-sim.js';

export const PHYSICS = Object.freeze({
  pinHeight: 0.381,
  pinMass: 1.59,
  ballMass: 6.35,
  hz: 120,
  maxTicks: 1200,
});
let rapierReady;
const upDot = q => 1 - 2 * (q.x * q.x + q.z * q.z);
const speedSquared = v => v.x * v.x + v.y * v.y + v.z * v.z;
const pinProfiles = [
  // [local height, radius, mass]; the cylindrical foot has a flat underside.
  [0.026, 0.031, 0.32],
  [0.111, 0.0605, 0.60],
  [0.174, 0.055, 0.32],
  [0.243, 0.031, 0.13],
  [0.309, 0.026, 0.09],
  [0.344, 0.037, 0.13],
];

/**
 * Run an isolated server-side comparison using the normal launch vector and
 * standing rack. Rigid-body motion and lane contacts determine the result.
 * Recording, if requested, adds poses, never alters the score.
 */
export async function simulateWeightedThrow({
  launch, pins = rackPins(), lane = laneFor(), recordEvery = 0,
} = {}) {
  if (!launch || ![launch.x, launch.vx, launch.vy, launch.y ?? 0, launch.drift ?? 0].every(Number.isFinite)
      || !Array.isArray(pins) || pins.length > 10 || new Set(pins.map(p => p.n)).size !== pins.length
      || pins.some(p => !Number.isInteger(p.n) || ![p.x,p.y].every(Number.isFinite))
      || !Number.isInteger(recordEvery) || recordEvery < 0 || lane.bumpers) {
    throw new TypeError('The physics lab accepts one Classic launch, up to ten standing pins and no bumpers');
  }
  await (rapierReady ??= RAPIER.init());
  const world = new RAPIER.World({x: 0, y: -9.81, z: 0});
  const events = new RAPIER.EventQueue(true);
  try {
    world.timestep = 1 / PHYSICS.hz;
    world.numSolverIterations = 6;
    const floor = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const laneLength = lane.deckEnd + 0.8;
    world.createCollider(RAPIER.ColliderDesc.cuboid(lane.halfWidth, 0.07, laneLength / 2)
      .setTranslation(0, -0.07, (lane.deckEnd - 0.8) / 2).setFriction(0.22), floor);
    const colliderOwners = new Map();
    const eventFlags = RAPIER.ActiveEvents.COLLISION_EVENTS;
    const bodies = pins.map(pin => {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(pin.x, 0.001, pin.y).setLinearDamping(0.19).setAngularDamping(0.8).setCcdEnabled(true));
      for (const [i, [h, radius, mass]] of pinProfiles.entries()) {
        const profile = i === 0 ? RAPIER.ColliderDesc.cylinder(h, radius) : RAPIER.ColliderDesc.ball(radius);
        const part = world.createCollider(profile.setTranslation(0, h, 0).setMass(mass)
          .setFriction(0.34).setRestitution(0.27).setActiveEvents(eventFlags), body);
        colliderOwners.set(part.handle, pin.n);
      }
      return {n: pin.n, body};
    });
    const r = BALL_RADIUS;
    const ball = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(launch.x, r + 0.001, launch.y ?? 0)
      .setLinvel(launch.vx, 0, launch.vy)
      .setAngvel({x: launch.vy / r, y: 0, z: -launch.vx / r})
      .setLinearDamping(0.014).setAngularDamping(0.018).setCcdEnabled(true));
    const ballShape = world.createCollider(RAPIER.ColliderDesc.ball(r).setMass(PHYSICS.ballMass)
      .setFriction(0.14).setRestitution(0.17).setActiveEvents(eventFlags), ball);
    colliderOwners.set(ballShape.handle, 0);

    const pose = body => {
      const p = body.translation(), q = body.rotation();
      return [p.x, p.y, p.z, q.x, q.y, q.z, q.w];
    };
    const frames = recordEvery ? [] : undefined;
    const snap = t => frames?.push({t, ball: pose(ball), pins: bodies.map(p => pose(p.body))});
    const contacts = [];
    const seen = new Set();
    let gutter = false, ballOut = false, settled = false, quiet = 0, tick = 0;
    snap(0);
    for (; tick < PHYSICS.maxTicks;) {
      tick++;
      const before = ball.translation();
      if (!ballOut && before.z < 13.7 && launch.drift) {
        ball.applyImpulse({x: PHYSICS.ballMass * launch.drift / PHYSICS.hz, y: 0, z: 0}, true);
      }
      world.step(events);
      const at = ball.translation();
      if (!ballOut && (Math.abs(at.x) > lane.halfWidth || at.z > lane.deckEnd || at.y < -0.1)) {
        gutter = at.z < lane.headY - BALL_RADIUS && Math.abs(at.x) > lane.halfWidth;
        ballOut = true;
        // No artificial side-wall bounce. Visual fallback can continue on a gutter rail.
        ballShape.setCollisionGroups(0);
      }
      if (ballOut && at.y < -0.42 && ball.isEnabled()) ball.setEnabled(false);
      for (const {body} of bodies) {
        const height = body.translation().y;
        const up = upDot(body.rotation());
        const slow = speedSquared(body.linvel());
        if (!body.isEnabled()) continue;
        if (height < -0.42) body.setEnabled(false);
        else if (height < 0.11 && slow < 0.12 && up < 0.55) {
          // Deck friction damps the final roll of compound curved colliders.
          // Pins in the middle of an impact keep their existing response.
          body.setLinearDamping(3.5);
          body.setAngularDamping(5.5);
        } else if (height < 0.025 && slow < 0.006 && up > 0.9) {
          body.setLinearDamping(0.19);
          body.setAngularDamping(2.6);
        } else {
          body.setLinearDamping(0.19);
          body.setAngularDamping(0.8);
        }
      }
      events.drainCollisionEvents((left, right, started) => {
        if (!started || !colliderOwners.has(left) || !colliderOwners.has(right)) return;
        const a = colliderOwners.get(left), b = colliderOwners.get(right);
        if (a === b) return;
        const pair = a < b ? [a, b] : [b, a];
        const key = pair.join(':');
        if (!seen.has(key)) { seen.add(key); contacts.push({tick, a: pair[0], b: pair[1]}); }
      });
      if (recordEvery && tick % recordEvery === 0) snap(tick);
      const pinsQuiet = bodies.every(({body}) => body.translation().y < -0.4 || body.isSleeping()
        || (speedSquared(body.linvel()) < 0.003 && speedSquared(body.angvel()) < 0.12));
      const ballQuiet = ballOut || ball.isSleeping() || speedSquared(ball.linvel()) < 0.003;
      quiet = pinsQuiet && ballQuiet ? quiet + 1 : 0;
      if (quiet >= PHYSICS.hz / 4) { settled = true; break; }
    }
    if (frames && frames.at(-1).t !== tick) snap(tick);
    const after = bodies.map(({n, body}) => {
      const [x, h, y, ...rotation] = pose(body);
      const gone = h < -0.15 || Math.abs(x) > lane.halfWidth || y > lane.deckEnd;
      const down = gone || upDot(body.rotation()) < 0.6;
      return {n, x, y, h, rotation, gone, down};
    });
    return {
      ticks: tick, settled, gutter, pins: after, knocked: after.filter(p => p.down).length, contacts,
      ...(frames ? {frames} : {}),
    };
  } finally {
    events.free();
    world.free();
  }
}
