import test from 'node:test';
import assert from 'node:assert/strict';
import { lane, screenLean, shakeDetector, motionInput } from '../public/handset-input.js';
import { flickDirection } from '../public/handset-controls.js';

function phone() {
  const win = Object.assign(new EventTarget(), {
    document:new EventTarget(), screen:{orientation:new EventTarget()},
    isSecureContext:true, performance:{now:()=>win.time}, time:0, timers:new Map(),
    setTimeout(fn,ms) { this.timers.set(ms,fn); return ms; },
    clearTimeout(id) { this.timers.delete(id); },
    DeviceOrientationEvent: {}, DeviceMotionEvent: {},
  });
  const actions = [], notices = [];
  const input = motionInput(win);
  return {
    win, actions, notices, input,
    async start(type) {
      await input.start(type, {action:x=>actions.push(x), ready:()=>notices.push('ready'),done:m=>notices.push(m)});
    },
    event(type, sample) { win.dispatchEvent(Object.assign(new Event(type), sample)); },
  };
}

test('tilt uses the screen axis, a calibrated neutral zone and hysteresis', async () => {
  const sample = {gamma:19,beta:47};
  assert.deepEqual([0,90,180,-90].map(a=>screenLean(sample,a)),[19,47,-19,-47]);
  assert.equal(screenLean({gamma:null}),null);
  assert.deepEqual([lane(12),lane(13), lane(9,1),lane(6,1),lane(-9,1)],[0,1,1,0,0]);
  const p=phone();
  await p.start('tilt');
  for(const gamma of [20,22,34,38,29,26,-5]) p.event('deviceorientation',{gamma});
  assert.deepEqual(p.actions,[1,0,-1]);
  p.win.screen.orientation.dispatchEvent(new Event('change'));
  p.event('deviceorientation',{gamma:80});
  assert.deepEqual(p.actions,[1,0,-1]);
  assert.equal(p.win.timers.size,0);
});
test('shake needs opposed peaks, rejects bumps, gravity and slow movements',()=>{
  const detect=shakeDetector(), a=x=>({acceleration:{x,y:0,z:0}});
  assert.deepEqual([detect(a(10),1),detect(a(-11),21),detect(a(-12),501),detect(a(-13),580),detect(a(10),640)],[false,false,false,false,true]);
  const withGravity=shakeDetector(), g=x=>({accelerationIncludingGravity:{x,y:0,z:9.8}});
  assert.deepEqual([withGravity(g(0),0),withGravity(g(0),100),withGravity(g(13),180),withGravity(g(-12),290)],[false,false,false,true]);
});
test('one gesture produces one action, ignoring tap jostle and trailing events',async()=>{
  const p=phone();
  await p.start('shake');
  for (const [t,x] of [[30,14],[90,-14],[220,14],[350,-14],[520,14],[610,-14]]) {
    p.win.time=t;
    p.event('devicemotion',{acceleration:{x,y:0,z:0}});
    assert.equal(p.actions.length,t<350?0:1);
  }
  assert.equal(p.win.timers.size,0);
});
test('no input after leaving while the permission prompt is open',async()=>{
  const p=phone(); let allow;
  p.win.DeviceOrientationEvent.requestPermission=()=>new Promise(r=>{allow=r;});
  const request=p.start('tilt');
  p.win.dispatchEvent(new Event('pagehide'));
  allow('granted');
  await request;
  p.event('deviceorientation',{gamma:0}); p.event('deviceorientation',{gamma:22});
  assert.deepEqual(p.actions,[]); assert.equal(p.win.timers.size,0);
});
test('permission refusal, insecure origin and silent sensors fall back to buttons',async()=>{
  const p=phone();
  p.win.DeviceMotionEvent.requestPermission=()=>Promise.resolve('denied');
  await p.start('shake');
  assert.match(p.notices.at(-1),/denied/);
  p.win.isSecureContext=false;
  await p.start('tilt'); assert.match(p.notices.at(-1),/buttons/);
  p.win.isSecureContext=true;
  await p.start('tilt'); p.win.timers.get(3500)();
  assert.match(p.notices.at(-1),/buttons/);
  assert.equal(p.win.timers.size,0);
});
test('swipes have a direction, minimum distance and deadline',()=>{
  assert.deepEqual([[0,-52,200],[3,60,500],[55,45,250],[0,6,5],[1,-100,1100]].map(x=>flickDirection(...x)),[1,-1,0,0,0]);
});
