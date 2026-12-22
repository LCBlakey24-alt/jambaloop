import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import * as THREE from 'three';

// Use the same Three.js package that the server serves at /vendor.
const vendor = registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === '/vendor/three.module.js' ? 'three' : specifier, context);
  },
});
const { bakeStill } = await import('../public/race-3d.js').finally(() => vendor.deregister());

const box = object => new THREE.Box3().setFromObject(object);
const meshes = root => { const list = []; root.traverse(o => { if (o.isMesh) list.push(o); }); return list; };

test('still track furniture is merged into one draw per material without moving anything', () => {
  const root = new THREE.Group();
  root.position.set(3, 0, -2);
  const red = new THREE.MeshStandardMaterial({ color: 'red' });
  const grey = new THREE.MeshBasicMaterial({ color: 'grey' });
  const wall = new THREE.BoxGeometry(.2, .34, .1);
  for (let i = 0; i < 200; i++) {
    const piece = new THREE.Mesh(wall, i % 2 ? red : grey);
    piece.position.set(i * .3, .17, Math.sin(i) * 4);
    piece.rotation.y = i * .1;
    root.add(piece);
  }
  // A tree: a group holding a trunk and an unindexed crown.
  const tree = new THREE.Group();
  tree.position.set(-5, 0, 5);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(.6), red);
  crown.position.y = 1;
  tree.add(new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, 1), red), crown);
  root.add(tree);
  // Left alone: an instanced crowd, a multi-material board and a hidden flame.
  const crowd = new THREE.InstancedMesh(new THREE.SphereGeometry(.1), red, 10);
  const board = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [red, red, red, red, grey, red]);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(), red);
  flame.visible = false;
  root.add(crowd, board, flame);
  const scene = new THREE.Scene();
  scene.add(root);
  scene.updateMatrixWorld(true);
  const before = box(root);
  const triangles = meshes(root).filter(m => !m.isInstancedMesh && !Array.isArray(m.material) && m.visible)
    .reduce((sum, m) => sum + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);
  assert.equal(bakeStill(root), 202);
  const after = meshes(root);
  const baked = after.filter(m => m.name.startsWith('baked'));
  assert.equal(baked.length, 2, 'one mesh per material');
  assert.ok(after.includes(crowd) && after.includes(board) && after.includes(flame), 'instanced, multi-material and hidden meshes stay');
  assert.equal(after.length, 5);
  assert.equal(baked.reduce((sum, m) => sum + m.geometry.index.count / 3, 0), triangles, 'every triangle survives');
  scene.updateMatrixWorld(true);
  const moved = box(root);
  for (const axis of ['x', 'y', 'z']) {
    assert.ok(Math.abs(moved.min[axis] - before.min[axis]) < 1e-5 && Math.abs(moved.max[axis] - before.max[axis]) < 1e-5, 'same footprint on ' + axis);
  }
  assert.ok(!root.children.includes(tree), 'the emptied tree group is removed');
  for (const mesh of baked) {
    const normal = mesh.geometry.attributes.normal;
    for (let i = 0; i < normal.count; i += 97) assert.ok(Math.abs(new THREE.Vector3().fromBufferAttribute(normal, i).length() - 1) < 1e-4);
  }
});

test('a single mesh for a material is left as it is', () => {
  const root = new THREE.Group();
  const only = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  root.add(only);
  assert.equal(bakeStill(root), 0);
  assert.equal(root.children[0], only);
});
