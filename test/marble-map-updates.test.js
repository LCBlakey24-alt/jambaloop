import assert from 'node:assert/strict';
import test from 'node:test';
import {mountFlatCourse} from '../public/marble-preview/flat-course.js';
import {marbles} from '../public/marble-preview/layout.js';
import {courseIds,createHeatWorld,standings} from '../public/marble-preview/heat.js';

// The TV inset and the full fallback share this renderer. Count actual writes,
// including data attributes, independent of the browser's animation frame rate.
function mapSurface(t) {
  const writes = [];
  function element() {
    const attrs = {};
    const children = [];
    return {
      attrs, children,
      dataset:new Proxy({}, {set(target,key,value) {
        writes.push(key);
        return Reflect.set(target,key,value);
      }}),
      setAttribute(key,value) { writes.push(key); attrs[key] = String(value); },
      append(child) { child.remove(); children.push(child); child.remove = () => children.splice(children.indexOf(child),1); },
      remove() {}, replaceChildren() {children.length = 0;},
      get lastElementChild() {return children.at(-1);},
    };
  }
  const lanes = element();
  const root = Object.assign(element(), {querySelector:selector=>selector === '.map-lanes' ? lanes : element()});
  const container = {firstElementChild:root, clientWidth:200, clientHeight:100};
  for (const [key,value] of Object.entries({document:{createElementNS:element},window:{addEventListener(){},removeEventListener(){}}})) {
    const saved = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=> saved ? Object.defineProperty(globalThis,key,saved) : delete globalThis[key]);
  }
  return {container, lanes, writes};
}

test('a full moving field updates only the positions on the TV inset and the flat course', t => {
  const {container,lanes,writes} = mapSurface(t);
  for (const markerScale of [1,2.6]) {
    const map = mountFlatCourse(container,undefined,{markerScale});
    const rows = marbles.map(({id})=>({id,progress:0,height:0,grounded:true}));
    map.draw(rows);
    assert.equal(lanes.children.length, rows.length);
    writes.length = 0;
    for (let i=1;i<=60;i++) {
      for (const row of rows) row.progress = i/100;
      map.draw(rows);
    }
    assert.equal(writes.length,60*rows.length);
    assert.ok(writes.every(key=>key==='transform'));
    writes.length = 0;
    map.draw(rows);
    assert.equal(writes.length,0);
    map.dispose();
    lanes.replaceChildren();
  }
});

test('selection, airborne state, recovery, collisions and scale still update on the map',t => {
  const {container,lanes} = mapSurface(t);
  const map = mountFlatCourse(container);
  const rows = marbles.slice(0,2).map(({id})=>({id,progress:.4}));
  map.draw(rows);
  const lane = lanes.children[0];
  const [impact,shadow,sprite] = lane.children;
  const halo = sprite.children[0];
  assert.equal(halo.attrs.visibility,'hidden');
  const {id} = rows[0];
  Object.assign(rows[0],{grounded:false,height:.5,lastCollision:{type:'marble',impulse:.2,timeMs:100}});
  map.draw(rows,id,110);
  assert.equal(lanes.lastElementChild,lane);
  assert.equal(halo.attrs.visibility,'visible');
  assert.equal(impact.attrs.visibility,'visible');
  assert.equal(lane.dataset.airborne,'true');
  assert.ok(Number(shadow.attrs.rx)<8);
  assert.match(sprite.attrs.transform,/translate\(0 -6\)/);
  Object.assign(rows[0],{grounded:true,height:-.5,recovering:true});
  map.draw(rows,null,550);
  assert.equal(lane.dataset.airborne,'false');
  assert.equal(lane.dataset.recovering,'true');
  assert.equal(halo.attrs.visibility,'hidden');
  assert.equal(impact.attrs.visibility,'hidden');
  assert.equal(shadow.attrs.rx,'8');
  assert.match(sprite.attrs.transform,/scale\(0.75\)/);
  map.setMarkerScale(2.6);
  assert.match(lane.attrs.transform,/scale\(2.6\)/);
  map.draw(rows.slice(1));
  assert.equal(lanes.children.includes(lane),false);
  map.dispose();
});

test('seeded TV inset updates across the moving field on each course',t => {
  const {container,lanes,writes} = mapSurface(t);
  const map = mountFlatCourse(container,undefined,{markerScale:2.6});
  const ids = marbles.map(({id})=>id);
  for (const course of courseIds) {
    let seed = 7;
    const world = createHeatWorld(()=> (seed=seed*16807%2147483647)/2147483647,ids,course);
    map.setCourse(course);
    map.draw(standings(world.racers,8000),null,8000);
    assert.equal(lanes.children.length,ids.length);
    writes.length = 0;
    for (let i=1;i<=60;i++) {
      const elapsed = 8000 + i*1000/60;
      map.draw(standings(world.racers,elapsed),null,elapsed);
    }
    t.diagnostic(course+' · '+writes.length+' SVG attribute writes in 60 frames');
    // Position, lift, shadow and collision cues can change at once. Keep
    // headroom for those bursts while catching unconditional writes.
    assert.ok(writes.length >= 60 && writes.length < 4*60*ids.length);
  }
  map.dispose();
});
