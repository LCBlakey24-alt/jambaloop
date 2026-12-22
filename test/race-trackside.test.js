import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {test} from 'node:test';
import {Box3, Matrix4, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {circuits, ROAD_HALF} from '../public/race-course.js';

const vendor = registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === '/vendor/three.module.js' ? 'three' : specifier, context);
  },
});
const [{cornerBarrierSpots,buildCornerTyres,buildCornerBarrierBatch,buildCornerBarriers}, {courseCurve}] = 
  await Promise.all([import('../public/race-trackside.js'),import('../public/race-world.js')]).finally(() => vendor.deregister());

const sampleSpots = [{x:2,z:3,turn:0,index:6},{x:-4,z:9,turn:Math.PI/2,index:13}];
const vec = new Vector3(), mat = new Matrix4();
const near = (actual,expected) => assert.ok(Math.abs(actual-expected)<.002,`${actual} ≠ ${expected}`);

test('each corner decoration is clear of every road on all three circuits', () => {
  for (const course of Object.keys(circuits)) {
    const curve = courseCurve(course);
    const roadSamples = Array.from({length:480},(_,i) => curve.getPointAt(i/480));
    const clear = (x,z,gap) => roadSamples.every(p => (p.x-x)**2+(p.z-z)**2>gap**2);
    const spots = cornerBarrierSpots(curve, ROAD_HALF, clear);
    assert.ok(spots.length>2 && spots.length<=240,course);
    // Circumscribed radius of a scaled barrier is < .34 units.
    // Even its corners must clear the road plus the .26 kerb.
    for (const {x,z,turn} of spots) {
      assert.ok(Number.isFinite(turn));
      assert.ok(clear(x,z,ROAD_HALF+.8));
      for (const axis of [-.3,.3]) for (const edge of [-.148,.148]) {
        assert.ok(clear(x+axis*Math.cos(turn)+edge*Math.sin(turn),
          z-axis*Math.sin(turn)+edge*Math.cos(turn),ROAD_HALF+.26));
      }
    }
  }
});

test('fallback preserves every old tyre position and colour, within three draw calls', () => {
  const group = buildCornerTyres(sampleSpots,-.3,'#e0364f');
  assert.equal(group.children.length,3);
  for (let colour=0;colour<3;colour++) {
    const batch=group.children[colour];
    assert.equal(batch.count,sampleSpots.length);
    assert.ok(batch.isInstancedMesh && batch.boundingSphere.radius>0);
    sampleSpots.forEach((spot,i)=>{
      batch.getMatrixAt(i,mat);vec.setFromMatrixPosition(mat);
      near(vec.x,spot.x);near(vec.z,spot.z);
      const level=(colour-spot.index%3+3)%3;
      near(vec.y,.03+level*.16);
    });
  }
  assert.equal(buildCornerTyres([],-.3).children.length,0);
});

async function load(name) {
  const bytes = await readFile(new URL(`../public/models/racing/${name}.glb`,import.meta.url));
  assert.ok(bytes.length<2500,'tiny untextured GLB');
  return (await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
}

test('the actual CC0 red and white GLBs load; normalize their authored offsets and batch only two meshes', async () => {
  const [red,white] = await Promise.all([load('barrier-red'),load('barrier-white')]);
  const sourceBefore = new Box3().setFromObject(red);
  const pair = buildCornerBarriers(red,white,sampleSpots,-.3);
  assert.equal(pair.children.length,2);
  pair.children.forEach((batch,i)=>{
    const {geometry,material} = batch;
    assert.equal(batch.count,1);
    assert.ok(batch.isInstancedMesh);
    assert.equal(geometry.index.count/3,28);
    assert.equal(material.map,null);
    const size=geometry.boundingBox.getSize(vec);near(size.x,.6);near(size.y,.31488);near(size.z,.2952);
    near(geometry.boundingBox.min.y,0);
    batch.getMatrixAt(0,mat);vec.setFromMatrixPosition(mat);
    near(vec.x,sampleSpots[i].x);near(vec.z,sampleSpots[i].z);near(vec.y,-.05);
    // The long side follows each corner tangent.
    vec.set(1,0,0).transformDirection(mat);
    near(vec.x,Math.cos(sampleSpots[i].turn));near(vec.z,-Math.sin(sampleSpots[i].turn));
  });
  assert.deepEqual(new Box3().setFromObject(red),sourceBefore,'cache is not moved by an instance');
  const repeated=buildCornerBarrierBatch(red,sampleSpots,-.3);
  assert.notEqual(repeated.geometry,pair.children[0].geometry);
  assert.notEqual(repeated.material,pair.children[0].material);
  assert.equal(repeated.count,2);
  assert.throws(()=>buildCornerBarriers(red,new (white.constructor)(),sampleSpots,-.3),/geometry/);
});
