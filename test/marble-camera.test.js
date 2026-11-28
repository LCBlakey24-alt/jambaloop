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

test('track coordinates share metric distance, downhill relief, bank, open gaps and a usable rear grid',()=>{
  assert.ok(courseLength>380 && courseLength<470);
  assert.ok(roadProfile(0).elevation-roadProfile(1).elevation>40);
  const front=roadPlan(0),rear=roadPlan(-.41/courseLength);
  assert.ok(Math.abs(Math.hypot(front.x-rear.x,front.z-rear.z)-.41)<1e-8);
  const at=roadProfile(.44);
  assert.ok(at.width>3.5);
  for(const h of hazards.filter(h=>h.kind==='gap')){
    assert.equal(approach(h.from-1/courseLength).id,h.id);
    assert.equal(overGap(h.from).id,h.id);
    assert.equal(overGap(h.to),undefined);
    assert.ok(roadProfile(h.from-2.15/courseLength).grade<0);
    assert.ok(roadProfile(h.from-.1/courseLength).grade>.2);
  }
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
