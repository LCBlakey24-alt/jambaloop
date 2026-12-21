import test from 'node:test';
import assert from 'node:assert/strict';
import {Euler, Vector3} from 'three';
import {compactAlley, alleyBuffer, CLASSIC_REPLAY_EYE, pinPose, PIN_PROFILE} from '../public/strike-render.js';
import {laneFor, rackPins, PIN_RADIUS} from '../public/strike-sim.js';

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
