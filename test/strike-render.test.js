import test from 'node:test';
import assert from 'node:assert/strict';
import {compactAlley, alleyBuffer} from '../public/strike-render.js';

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
