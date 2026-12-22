import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { circuits, kartPlacement } from '../public/race-course.js';
import { raceCameraShot, RACE_CAMERA_UP, RACE_CAMERA_BACK } from '../public/race-camera.js';

const tanV = Math.tan(THREE.MathUtils.degToRad(18));
const overview = { x: 0, z: 2.6, points: [-27, 27].flatMap(x =>
  [-17, 17].map(z => ({ x, y: 2, z, radius: 2 }))) };
const toCurve = course => new THREE.CatmullRomCurve3(
  circuits[course].points.map(p=>new THREE.Vector3(...p)), true, 'centripetal', .5,
);

function centres(curve, progress) {
  const length = curve.getLength();
  const players = progress.map((distance, i)=>({ marker:i+1, distance:100*distance, speed:0, wheel:i%2 ? 1 : -1 }));
  return players.map(racer=>{
    const {u,lane,scale}=kartPlacement(racer,players.length,100,length,0,players);
    const p=curve.getPointAt(u), t=curve.getTangentAt(u);
    const n=new THREE.Vector3(-t.z,0,t.x).normalize();
    p.addScaledVector(n,lane);
    return {x:p.x,y:p.y+.35*scale,z:p.z,radius:1.9*scale};
  });
}
function verifyShot(shot, points, aspect) {
  const camera=new THREE.PerspectiveCamera(36,aspect,.6,500);
  camera.position.set(shot.x,RACE_CAMERA_UP*shot.distance,shot.z+RACE_CAMERA_BACK*shot.distance);
  camera.lookAt(shot.x,0,shot.z);
  camera.updateMatrixWorld(true);
  const matrix=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const frustum=new THREE.Frustum().setFromProjectionMatrix(matrix);
  for (const p of points) {
    const centre=new THREE.Vector3(p.x,p.y,p.z);
    for (const plane of frustum.planes) {
      assert.ok(plane.distanceToPoint(centre)>=p.radius-1e-8,'the full kart fits, not just its centre');
    }
  }
}

test('the three reported two-kart clips fit the actual perspective camera',()=>{
  const curve=toCurve('long');
  for(const progress of [[.46,.18],[.50,.14],[.94,.30]]) {
    const points=centres(curve,progress);
    for(const aspect of [16/9,4/3,1]) {
      const shot=raceCameraShot(points,overview,null,0,tanV*aspect,tanV,false);
      verifyShot(shot,points,aspect);
    }
  }
});

test('every kart fits on all circuits through live and replay cuts, including last place',()=>{
  for (const course of Object.keys(circuits)) {
    const curve=toCurve(course);
    for (const count of [2,12,30]) for (const hz of [15,30,60]) {
      let shot;
      for(let step=0;step<60;step++) {
        const progress=Array.from({length:count},(_,i)=>Math.min(1,Math.max(0,step/55-i/count*.55)));
        if(step>20&&step<45) progress[count-1]=.02;
        const points=centres(curve,progress);
        const aspect=step<30?16/9:4/3;
        if(step===40) shot=undefined;
        shot=raceCameraShot(points,overview,shot,1000*step/hz,tanV*aspect,tanV,false);
        verifyShot(shot,points,aspect);
      }
    }
  }
});

test('expands immediately, then zooms in at the same rate regardless of frame rate',()=>{
  const point=(x)=>({x,y:1,z:0,radius:2});
  const near=[point(-1),point(1)], wide=[point(-20),point(20)], aspect=16/9;
  const shot=(points,prior,now)=>raceCameraShot(points,overview,prior,now,tanV*aspect,tanV,false);
  const close=shot(near,null,0), pulledBack=shot(wide,close,1);
  assert.ok(pulledBack.distance>close.distance);
  verifyShot(pulledBack,wide,aspect);
  const distances=[15,30,60].map(hz=>{
    let prior=pulledBack;
    for(let frame=1;frame<=hz;frame++) prior=shot(near,prior,1+1000*frame/hz);
    return prior.distance;
  });
  assert.ok(distances[0]<pulledBack.distance&&distances[0]>close.distance);
  assert.ok(Math.max(...distances)-Math.min(...distances)<1e-8);
});

test('the reduced-motion overview stays still with cars and on the empty grid',()=>{
  const curve=toCurve('long'),aspect=16/9;
  const initial=raceCameraShot([],overview,null,0,tanV*aspect,tanV,true);
  const points=centres(curve,[.12,.45,.89]);
  const changed=raceCameraShot(points,overview,initial,17,tanV*aspect,tanV,true);
  assert.deepEqual([changed.x,changed.z,changed.distance],[initial.x,initial.z,initial.distance]);
  verifyShot(changed,points,aspect);
});

test('the shot centres on the whole field, not the leader, glides there, and keeps a margin at the edges',()=>{
  const aspect=16/9, tanH=tanV*aspect;
  const point=(x,z)=>({x,y:0,z,radius:0});
  // One runaway leader and three karts together at the back.
  const field=[point(20,6),point(-10,-2),point(-9,-2),point(-10,0)];
  const cut=raceCameraShot(field,overview,null,0,tanH,tanV,false);
  assert.deepEqual([cut.x,cut.z],[5,2],'the middle of the field');
  const start=raceCameraShot([point(-1,0),point(1,0)],overview,null,0,tanH,tanV,false);
  const next=raceCameraShot(field,overview,start,100,tanH,tanV,false);
  assert.ok(next.x>0&&next.x<5,'pans part of the way in a tenth of a second');
  let settled=next;
  for(let now=200;now<=6000;now+=100) settled=raceCameraShot(field,overview,settled,now,tanH,tanV,false);
  assert.ok(Math.abs(settled.x-5)<.01&&Math.abs(settled.z-2)<.01,'and arrives');
  // No kart is drawn hard against the edge of the picture: the outer tenth stays clear.
  const camera=new THREE.PerspectiveCamera(36,aspect,.6,500);
  camera.position.set(cut.x,RACE_CAMERA_UP*cut.distance,cut.z+RACE_CAMERA_BACK*cut.distance);
  camera.lookAt(cut.x,0,cut.z);
  camera.updateMatrixWorld(true);
  const edge=Math.max(...field.map(p=>{const v=new THREE.Vector3(p.x,p.y,p.z).project(camera);return Math.max(Math.abs(v.x),Math.abs(v.y));}));
  assert.ok(edge<=.9+1e-6&&edge>.85,'fits closely, inside the margin: '+edge);
});
