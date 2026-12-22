import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { circuits, kartPlacement, ROAD_HALF } from '../public/race-course.js';
import { raceCameraShot, raceHiddenSamples, RACE_CAMERA_UP, RACE_CAMERA_BACK } from '../public/race-camera.js';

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

test('the stretch of road under the bridge is known, so kart numbers can show through it',()=>{
  const sample=course=>{const curve=toCurve(course);return Array.from({length:480},(_,i)=>curve.getPointAt(i/480));};
  for(const course of ['short','long']) assert.ok(!raceHiddenSamples(sample(course),ROAD_HALF+.3).includes(true),course+' has no bridge over the road');
  const road=sample('medium');
  const hidden=raceHiddenSamples(road,ROAD_HALF+.3);
  const first=hidden.indexOf(true),last=hidden.lastIndexOf(true);
  assert.ok(hidden.slice(first,last+1).every(Boolean),'one unbroken stretch');
  assert.ok(first/480>.13&&first/480<.15&&last/480>.18&&last/480<.2,`${first/480} to ${last/480}`);
  assert.ok(road.every((point,i)=>!hidden[i]||point.y<.5),'karts on the bridge itself are never treated as hidden');
  // Check against real geometry: from a broadcast shot of that stretch, a ray to the kart meets the deck first.
  const curve=toCurve('medium'),deck=[];
  for(let i=0;i<=200;i++){
    const u=.5+i/200*.25,p=curve.getPointAt(u),t=curve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
    for(const side of [-1,1]) deck.push(p.x+n.x*side*ROAD_HALF,p.y,p.z+n.z*side*ROAD_HALF);
  }
  const index=[];for(let i=0;i<200;i++) index.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2);
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(deck,3));geometry.setIndex(index);
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));mesh.updateMatrixWorld(true);
  const blocked=i=>{
    const kart=road[i].clone();kart.y+=.35;
    const eye=new THREE.Vector3(kart.x,RACE_CAMERA_UP*14,kart.z+RACE_CAMERA_BACK*14);
    const ray=new THREE.Raycaster(eye,kart.clone().sub(eye).normalize(),0,eye.distanceTo(kart)-.05);
    return ray.intersectObject(mesh).length>0;
  };
  for(let i=0;i<240;i++) if(blocked(i)) assert.ok(hidden[i],'covered at '+i/480);
  assert.ok(blocked(Math.round((first+last)/2)));
});
