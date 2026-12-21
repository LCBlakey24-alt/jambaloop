import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { towerTrim } from '../public/board-tower.js';
import { towerPose, towerRamps, towerDieScale } from '../public/tower-motion.js';

function fittings(baseColor = '#0a4029', accent = '#f0c060') {
  const group = towerTrim(THREE, {
    frame: new THREE.MeshBasicMaterial(), brass: new THREE.MeshBasicMaterial(),
    edge: new THREE.MeshBasicMaterial(), baseColor, accent,
  });
  group.updateMatrixWorld(true);
  return group;
}

test('the visible crown surrounds the first drop without covering the gate or intersecting the turning die', () => {
  const trim = fittings();
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0,-1,0));
  const hits = (x,z) => {
    ray.ray.origin.set(x, 5, z);
    return ray.intersectObject(trim);
  };
  assert.ok(hits(.64,0).length >= 2, 'the two stepped rims are present');
  // Bound every rotation before the first bounce with the full cube, including
  // its corners. The rendered die has rounded edges so this errs on the safe side.
  const half = .66 * towerDieScale;
  let reach = 0;
  for (let i = 0; i <= 200; i++) {
    const { angle, x } = towerPose(i / 200 * towerRamps[0].hit);
    reach = Math.max(reach, Math.abs(x) + half * (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle))));
  }
  for (const x of [-reach, 0, reach]) for (const z of [-half, 0, half]) {
    assert.equal(hits(x,z).length, 0, 'a vertical line through the die path must not hit the crown');
  }
});

test('the decorative hardware stays batched and its inlay follows the selected table colours', () => {
  const trim = fittings('#191735', '#b8afff');
  const meshes = trim.children.filter(item => item.isMesh);
  assert.ok(meshes.length <= 5, 'two rims and at most three sets of fittings');
  const enamel = meshes.find(item => item.instanceColor);
  assert.ok(enamel?.isInstancedMesh);
  const colors = new Set();
  const color = new THREE.Color();
  for (let i = 0; i < enamel.count; i++) {
    enamel.getColorAt(i, color);
    colors.add(color.getHexString());
  }
  assert.deepEqual(colors, new Set(['191735', 'b8afff']));
});
