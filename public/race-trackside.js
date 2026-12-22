// Presentation only: corners, not collisions. The two CC0 Racing Kit props
// are each one untextured 28-triangle mesh. Normalize their authored offset
// before reusing a single geometry/material for every red or white instance.
import * as THREE from '/vendor/three.module.js';

export const BARRIER_SCALE = 2.4;

export function cornerBarrierSpots(curve, roadHalf, clearOfRoad) {
  const spots = [];
  for (let i = 0; i < 240; i++) {
    const u = i / 240;
    const before = curve.getTangentAt(u);
    const after = curve.getTangentAt((u + .012) % 1);
    const bend = before.x * after.z - before.z * after.x;
    const p = curve.getPointAt(u);
    if (Math.abs(bend) < .085 || p.y > .1) continue;
    const n = new THREE.Vector3(-before.z, 0, before.x).normalize();
    const side = bend > 0 ? -1 : 1;
    const x = p.x + n.x * side * (roadHalf + 1.05);
    const z = p.z + n.z * side * (roadHalf + 1.05);
    if (!clearOfRoad(x, z, roadHalf + .8)) continue;
    spots.push({x, z, index:i, turn:Math.atan2(-before.z, before.x)});
  }
  return spots;
}

// The former three-tyre stack stays in exactly the same spot while the
// GLBs load or if either one fails, with three draws rather than 3 x spots.
export function buildCornerTyres(spots, ground, kerb) {
  const group = new THREE.Group();
  const geometry = new THREE.CylinderGeometry(.2, .2, .16, 12);
  const colours = ['#1d2028', kerb ?? '#e0364f', '#f4f1ea'];
  if (!spots.length) { geometry.dispose(); return group; }
  for (let colour = 0; colour < colours.length; colour++) {
    const material = new THREE.MeshStandardMaterial({color:colours[colour],roughness:.9});
    const batch = new THREE.InstancedMesh(geometry,material,spots.length);
    const transform = new THREE.Matrix4();
    spots.forEach((spot, i) => {
      const level = (colour - (spot.index % 3) + 3) % 3;
      transform.makeTranslation(spot.x,ground + .25 + .08 + level * .16,spot.z);
      batch.setMatrixAt(i,transform);
    });
    batch.instanceMatrix.needsUpdate = true;
    batch.computeBoundingBox();
    batch.computeBoundingSphere();
    group.add(batch);
  }
  return group;
}

export function buildCornerBarrierBatch(source, spots, ground) {
  const meshes = [];
  source.updateMatrixWorld(true);
  source.traverse(node => { if (node.isMesh) meshes.push(node); });
  const base = meshes[0];
  // Keep the agreed budget; a replacement file with costly or textured
  // materials must not silently bypass it.
  const triangles = base?.geometry.index
    ? base.geometry.index.count / 3 : (base?.geometry.attributes.position?.count ?? 0) / 3;
  if (meshes.length !== 1 || Array.isArray(base.material) || base.material.map ||
      triangles < 1 || triangles > 28 || base.geometry.groups.length > 1)
    throw Error('Unexpected trackside barrier geometry');
  const geometry = base.geometry.clone();
  geometry.applyMatrix4(base.matrixWorld);
  geometry.computeBoundingBox();
  const center = geometry.boundingBox.getCenter(new THREE.Vector3());
  const extent = geometry.boundingBox.getSize(new THREE.Vector3());
  if (Math.abs(extent.x-.25)>.002 || Math.abs(extent.y-.1312)>.002 || Math.abs(extent.z-.123)>.002) {
    geometry.dispose();
    throw Error('Unexpected trackside barrier size');
  }
  geometry.translate(-center.x,-geometry.boundingBox.min.y,-center.z);
  geometry.scale(BARRIER_SCALE,BARRIER_SCALE,BARRIER_SCALE);
  // Own these two resources per mounted circuit. The cached GLB will
  // still work when the TV recreates its renderer for the next game.
  const batch = new THREE.InstancedMesh(geometry,base.material.clone(),spots.length);
  const transform = new THREE.Matrix4();
  spots.forEach(({x,z,turn}, i) => {
    transform.makeRotationY(turn);
    transform.setPosition(x,ground+.25,z);
    batch.setMatrixAt(i,transform);
  });
  batch.instanceMatrix.needsUpdate = true;
  batch.computeBoundingBox();
  batch.computeBoundingSphere();
  return batch;
}

export function buildCornerBarriers(red, white, spots, ground) {
  const group = new THREE.Group();
  try {
    [red,white].forEach((source, colour) => {
      const selection = spots.filter((_,i) => i % 2 === colour);
      if (selection.length) group.add(buildCornerBarrierBatch(source, selection, ground));
    });
    return group;
  } catch (err) {
    for (const batch of group.children) { batch.geometry.dispose(); batch.material.dispose(); batch.dispose(); }
    throw err;
  }
}
