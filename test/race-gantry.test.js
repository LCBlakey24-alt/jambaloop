import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { Color, Vector3 } from 'three';
import { ROAD_HALF } from '../public/race-course.js';

// Use the same Three.js package that the server serves at /vendor.
const vendor = registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === '/vendor/three.module.js' ? 'three' : specifier, context);
  },
});
const { raceGantrySupports } = await import('../public/race-3d.js').finally(() => vendor.deregister());

test('one Quiz Race support is a closed, texture-free mesh within the 400 triangle budget', () => {
  const support = raceGantrySupports();
  const { geometry, material } = support;
  const { position, color } = geometry.attributes;
  assert.equal(material.vertexColors, true);
  assert.equal(material.map, null);
  assert.equal(position.count, color.count);
  assert.ok(geometry.index.count / 3 <= 400);
  geometry.computeBoundingBox();
  assert.equal(geometry.boundingBox.min.y, 0);
  assert.equal(geometry.boundingBox.max.y, 2.5);
  // Every geometric edge must have exactly one matching reverse edge,
  // including across the colour changes on a single flat face.
  const edges = new Set();
  const vertex = i => new Vector3().fromBufferAttribute(position, geometry.index.getX(i));
  for (let i = 0; i < geometry.index.count; i += 3) {
    const a = vertex(i), b = vertex(i+1), c = vertex(i+2);
    assert.ok(new Vector3().subVectors(b,a).cross(new Vector3().subVectors(c,a)).length() > 1e-6);
    for (const [p,q] of [[a,b],[b,c],[c,a]]) {
      const edge = p.toArray() + '/' + q.toArray();
      assert.ok(!edges.has(edge));
      if (!edges.delete(q.toArray() + '/' + p.toArray())) edges.add(edge);
    }
  }
  assert.equal(edges.size, 0);
  const mango = new Set();
  for (let i = 0; i < position.count; i++) {
    if (new Color().fromBufferAttribute(color, i).getHex() === 0xffbd43) {
      const y = position.getY(i), z = position.getZ(i);
      if (position.getX(i) > 0 && z < 0) mango.add(y);
    }
  }
  assert.equal(mango.size, 4, 'two separate gold stripes on the upright');
});

test('the gantry mirrors two posts into one draw outside the kerbs and inside the verge', () => {
  const single = raceGantrySupports();
  const pair = raceGantrySupports(ROAD_HALF + .45);
  assert.ok(pair.isMesh && !pair.children.length && !Array.isArray(pair.material));
  assert.equal(pair.geometry.groups.length, 0);
  const vertices = pair.geometry.attributes.position;
  const count = single.geometry.attributes.position.count;
  assert.equal(vertices.count, 2 * count);
  for (let i = 0; i < count; i++) {
    const z = vertices.getZ(i);
    assert.ok(z > ROAD_HALF + .26 && z < ROAD_HALF + .9);
    assert.equal(vertices.getY(i), vertices.getY(i + count));
    assert.equal(vertices.getX(i), -vertices.getX(i + count));
    assert.equal(z, -vertices.getZ(i + count));
  }
});
