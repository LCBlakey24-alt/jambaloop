import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraSubjects, fitBroadcast} from '../public/marble-preview/camera-fit.js';
import {courseLength, roadPlan, roadProfile, floorAt, approach, overGap} from '../public/marble-preview/course-profile.js';
import {hazards} from '../public/marble-preview/layout.js';

const makeRow = (id,slot,progress,finish=null) => ({id,slot,progress,finish});
const rows = [makeRow(10,3,.91),makeRow(5,0,.83),makeRow(11,1,.91),makeRow(3,2,.90)];
const ids = list => list.map(r=>r.id);

test('broadcast follows the front three at ties, overtakes and interpolated finishes',()=>{
  assert.deepEqual(ids(cameraSubjects(rows,'tv')),[11,10,3]);
  assert.deepEqual(ids(cameraSubjects([...rows.slice(0,1),{...rows[1],progress:.95},...rows.slice(2)],'tv')),[5,11,10]);
  const finishers=rows.map((row,i)=>({...row,progress:1,finish:[222.5,222.4,222.5,222.1][i]}));
  assert.deepEqual(ids(cameraSubjects(finishers,'tv')),[3,5,11]);
  assert.deepEqual(ids(rows),[10,5,11,3]);
});

test('phone camera follows its selected marble even when it drops to last or changes',()=>{
  assert.deepEqual(ids(cameraSubjects(rows,'pov',5)),[5]);
  assert.deepEqual(ids(cameraSubjects(rows,'pov',10)),[10]);
  assert.deepEqual(ids(cameraSubjects(rows,'pov',31)),[]);
  assert.deepEqual(ids(cameraSubjects(rows.slice(1,3),'tv')),[11,5]);
});

test('TV frustum contains each entire padded marker through tight packs, splits and cuts on narrow and wide screens',()=>{
  // Fixed camera-space projection of stations throughout the downhill world.
  function projectedStation(p,lateral){
    const frame=roadPlan(p), x=frame.x+frame.dz*lateral,z=frame.z-frame.dx*lateral,y=floorAt(p,lateral);
    return {x:x*.969-z*.247,y:-.174*x+.707*y-.685*z,pad:.67};
  }
  for(const aspect of [390/844,16/9,1920/720]){
    let previous;
    for(const stations of [[0,.003,.005],[.91,.87,.05],[.11,.10,.099],[.999,1,1]]){
      const points=stations.map((p,i)=>projectedStation(p,i-.9));
      const fit=fitBroadcast(points,aspect,previous,.06);
      for(const p of points){
        assert.ok(Math.abs(p.x-fit.x)+p.pad<=fit.halfX+1e-8);
        assert.ok(Math.abs(p.y-fit.y)+p.pad<=fit.halfY+1e-8);
      }
      previous=fit;
    }
  }
});

test('the compact course shares metric distance, downhill relief, bank and a single wide start line',()=>{
  // Gravity edition (6 December 2026): a short, dense switchback run that
  // fits one TV view, instead of the old 400 m road with jump gaps.
  assert.ok(courseLength>140 && courseLength<190);
  assert.ok(roadProfile(0).elevation-roadProfile(1).elevation>10);
  const front=roadPlan(0),rear=roadPlan(-.41/courseLength);
  assert.ok(Math.abs(Math.hypot(front.x-rear.x,front.z-rear.z)-.41)<1e-8);
  assert.ok(roadProfile(0).width>4.5,'the hopper holds all twelve on one line');
  const split=hazards.find(h=>h.kind==='split'), pinch=hazards.find(h=>h.kind==='pinch');
  assert.ok(roadProfile((split.from+split.to)/2).width>roadProfile(.5).width,'a split widens around its divider');
  assert.ok(roadProfile((pinch.from+pinch.to)/2).width<1.3,'a pinch squeezes the pack');
  assert.equal(hazards.filter(h=>h.kind==='gap').length,0,'no jump gaps without a jump button');
  assert.equal(overGap(.5),undefined);
  assert.equal(approach(.5),undefined);
  let box=[Infinity,-Infinity,Infinity,-Infinity];
  for(let i=0;i<=2000;i++){const r=roadPlan(i/2000);box=[Math.min(box[0],r.x),Math.max(box[1],r.x),Math.min(box[2],r.z),Math.max(box[3],r.z)];}
  assert.ok(box[1]-box[0]<45 && box[3]-box[2]<25,'the whole run fits a TV-shaped footprint: '+box.map(v=>v.toFixed(1)));
  for(let i=0;i<=6000;i++){
    const p=i/6000,r=roadPlan(p),f=roadProfile(p);
    assert.ok(Math.abs(Math.hypot(r.dx,r.dz)-1)<1e-8);
    assert.ok(Number.isFinite(f.grade) && Math.abs(f.bank)<=.22);
    // A negative inside offset radius folds the road over itself, allowing
    // balls at distinct station distances to occupy one world point.
    assert.ok(Math.abs(r.curvature)*f.width/2<.72);
    assert.ok(Number.isFinite(floorAt(p,-f.width/2)));
  }
});
