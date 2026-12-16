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

// Quality pass (16 December 2026): the broadcast follows the race.
import {broadcastOrder, followShot, packSize, plateName, shotLimits} from '../public/marble-preview/camera-fit.js';

test('broadcast order: the leader, the latest finisher on the line, then the pack; a racing focus marble leads',()=>{
  const field=[makeRow(4,0,1,51000),makeRow(2,1,1,51400),makeRow(7,2,.97),makeRow(1,3,.95),makeRow(9,4,.90)];
  assert.deepEqual(ids(broadcastOrder(field)),[7,2,1,9]);
  assert.deepEqual(ids(broadcastOrder(field,9)),[9,2,7,1]);
  assert.deepEqual(ids(broadcastOrder(field,4)),[7,2,1,9],'a finished focus marble no longer leads the shot');
  const done=field.map((row,i)=>({...row,progress:1,finish:[51000,51400,52000,50900,53000][i]}));
  assert.deepEqual(ids(broadcastOrder(done)),[1,4,2,7,9],'everyone home: the line, winner first');
  assert.deepEqual(broadcastOrder([]),[]);
});

test('pack size stops before the shot gets wider than the limit, and always keeps the first',()=>{
  // Twelve marbles 2 m apart in a row: at 16:9 a half height of 5.5 m is 19.6 m across, so ten fit.
  const line=Array.from({length:12},(_,i)=>({x:i*2,y:0,pad:.5}));
  assert.equal(packSize(line,16/9,5.5),10);
  assert.equal(packSize(line.slice(0,1),16/9,5.5),1);
  assert.equal(packSize([{x:0,y:0,pad:.5},{x:0,y:40,pad:.5}],16/9,5.5),1);
  assert.equal(packSize([],16/9,5.5),0);
});

test('followed shot keeps the required marble in the clear part of the picture while easing and cutting',()=>{
  const aspect=16/9,{least,most}=shotLimits(aspect),reserve=.22;
  assert.ok(least>=3 && most>least);
  let previous=null;
  // A leader racing along, sometimes leaping (a restored marble) or turning back on a hairpin.
  const path=[...Array.from({length:60},(_,i)=>({x:i*.3,y:0})),...Array.from({length:30},(_,i)=>({x:18-i*.5,y:-6})),{x:-30,y:20},{x:-29,y:20.5}];
  for(const [i,leader] of path.entries()){
    const required=[{...leader,pad:.75},{x:leader.x,y:leader.y+1.05,pad:.5}];
    const points=[...required,{x:leader.x-4,y:leader.y+(i%3),pad:.75}];
    const shot=followShot(points,required,aspect,previous,i%7?1/30:.7,least,reserve);
    for(const p of required){
      assert.ok(p.x-p.pad>=shot.x-shot.halfX-1e-9 && p.x+p.pad<=shot.x+shot.halfX+1e-9,'inside left and right at '+i);
      assert.ok(p.y+p.pad<=shot.y+shot.halfY+1e-9,'inside the top at '+i);
      assert.ok(p.y-p.pad>=shot.y-shot.halfY+2*reserve*shot.halfY-1e-9,'above the caption band at '+i);
    }
    assert.ok(Math.abs(shot.halfX-shot.halfY*aspect)<1e-9);
    previous=shot;
  }
});

test('nameplates use a first name of at most ten letters',()=>{
  assert.equal(plateName('Rio'),'Rio');
  assert.equal(plateName('  Nora   Blake '),'Nora');
  assert.equal(plateName('Christopher Montgomery'),'Christoph…');
  assert.equal(plateName('W'.repeat(24)),'W'.repeat(9)+'…');
  assert.equal(plateName(''),'');
});
