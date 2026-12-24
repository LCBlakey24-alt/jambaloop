import test from 'node:test';
import assert from 'node:assert/strict';
import {Euler, Vector3} from 'three';
import {compactAlley, alleyBuffer, CLASSIC_REPLAY_EYE, pinKicks, pinPose, pinTumble, PIN_PROFILE} from '../public/strike-render.js';
import {laneFor, rackPins, PIN_RADIUS, TICKS_PER_SECOND} from '../public/strike-sim.js';

test('the strike replay has a clear line to all ten pins past the leading edge of each kickback wall', () => {
  const lane = laneFor(4);
  const [eyeX, , eyeZ] = CLASSIC_REPLAY_EYE;
  const wallStart = lane.deckEnd - 0.9 - 2.2 / 2;
  for (const pin of rackPins()) {
    const t = (wallStart + eyeZ) / (pin.y + eyeZ);
    const atWall = (1 - t) * eyeX + t * pin.x;
    assert.ok(Math.abs(atWall) + t * PIN_RADIUS < lane.halfWidth + lane.gutterWidth, 'visible pin ' + pin.n);
  }
});

test('3D pins tip in the simulated direction on both sides of the lane', () => {
  for (const [fx, fy] of [[1, 0], [-1, 0], [1, 2], [-1, -2], [0, 1], [0, -1]]) {
    const expected = new Vector3(fx, 0, -fy).normalize();
    for (const tilt of [0.1, 0.5, 0.75, 1]) {
      const {pitch, yaw} = pinPose(tilt, fx, fy);
      const axis = new Vector3(0, 1, 0).applyEuler(new Euler(pitch, yaw, 0, 'YXZ'));
      axis.y = 0;
      assert.ok(axis.normalize().distanceTo(expected) < 1e-10, 'fall along ' + [fx, fy]);
    }
  }
});

test('falling pins stay on the deck through impact and rebound, resting on the head and belly', () => {
  for (let frame = 0; frame <= 100; frame++) {
    const {pitch, lift} = pinPose(frame / 100, 0, 1);
    const heights = PIN_PROFILE.map(([radius, y]) => lift + radius * Math.sin(pitch) + y * Math.cos(pitch));
    assert.ok(Math.abs(Math.min(...heights)) < 1e-10, 'deck contact at ' + frame);
    if (frame === 100) assert.equal(heights.filter(y => y < 1e-10).length, 2);
  }
  assert.ok(pinPose(0.875, 0, 1).pitch > pinPose(0.75, 0, 1).pitch, 'small rebound');
  assert.deepEqual(pinPose(1.5, 0, 1), pinPose(1, 0, 1), 'no continuing motion');
});

test('Fire TV app, Silk on a Fire TV and constrained devices share the compact bowling renderer', () => {
  for (const nav of [{userAgent:'Android 11 JambaloopTV/1.2'}, {userAgent:'Android 9 AFTKA Silk/106.2'},
      {hardwareConcurrency:4}, {deviceMemory:2}]) assert.ok(compactAlley(nav));
  assert.equal(compactAlley({userAgent:'Desktop',hardwareConcurrency:8,deviceMemory:8}), false);
  assert.equal(compactAlley({}), false);
});

test('alley buffers retain the CSS aspect, with a pixel ceiling even on a 4K screen', () => {
  for (const compact of [true,false]) {
    for (const [w,h] of [[1184,480],[1792,729],[3500,1100],[530,300]]) {
      for (const dpr of [1,1.5,2,3]) {
        const {width,height} = alleyBuffer(w,h,dpr,compact);
        assert.ok(width*height <= (compact ? 960*540 : 1920*1080));
        assert.ok(Math.abs(width/height-w/h) < .02);
        assert.ok(width <= w*(compact ? 1 : 1.5));
      }
    }
  }
  assert.deepEqual(alleyBuffer(800,440,2,false), {width:1200,height:660});
  assert.deepEqual(alleyBuffer(800,440,2,true), {width:800,height:440});
});

test('a hard hit makes a pin jump, spin and roll, then lie still; a nudge only tips it over', () => {
  assert.deepEqual(pinTumble(30, 0.3, 1, 0, 1), {hop: 0, slew: 0, roll: 0, dx: 0, dy: 0});
  let highest = 0;
  for (let tick = 0; tick <= 3 * TICKS_PER_SECOND; tick++) {
    const {hop} = pinTumble(tick, 6, 2, 0, 1);
    assert.ok(hop >= 0, 'never through the deck');
    highest = Math.max(highest, hop);
  }
  assert.ok(highest > 0.1 && highest < 0.25, 'a believable jump: ' + highest);
  const still = pinTumble(TICKS_PER_SECOND, 6, 2, 0, 1);
  assert.equal(still.hop, 0);
  assert.deepEqual(pinTumble(Infinity, 6, 2, 0, 1), still, 'the resting pin is the one that landed');
  assert.ok(Math.hypot(still.dx, still.dy) < 0.3, 'it turns about its middle, not across the lane');
  assert.notEqual(Math.sign(pinTumble(60, 6, 2, 0, 1).roll), Math.sign(pinTumble(60, 6, 3, 0, 1).roll), 'neighbours differ');
});

test('how hard a pin was struck is read from the pictures of the roll', () => {
  const frames = [0, 2, 4, 6, 8, 10, 12].map(t => ({t, balls: [], pins: [[0, 18, 0], [t > 2 ? (t - 2) / TICKS_PER_SECOND * 3 : 0, 18.3, t > 2 ? 1 : 0]]}));
  const [stood, struck] = pinKicks(frames, [Infinity, 2]);
  assert.equal(stood, 0);
  assert.ok(Math.abs(struck - 3) < 1e-9);
  assert.deepEqual(pinKicks(frames, [12, 12]), [0, 0], 'no guess past the end of the recording');
});
