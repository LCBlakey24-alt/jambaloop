// Marble Race on a phone: the player's own marble at the bottom of the driver's view must roll without
// wobbling. It is a flattened sphere. Turning the flattened shape itself made its outline swell, shrink and
// tip as the ball rolled (owner report, 28 November 2026). The flattening now belongs to a still outer group,
// and only the round sphere inside it turns.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three';

const course = readFileSync(new URL('../public/marble-preview/course.js', import.meta.url), 'utf8');

test('the driver view rolls the sphere inside the hood, never the flattened hood itself', () => {
  assert.match(course, /const hood=new THREE\.Group\(\);/);
  assert.match(course, /hoodBall=new THREE\.Mesh\(new THREE\.SphereGeometry\(1,/);
  assert.match(course, /hood\.add\(hoodBall\)/);
  assert.match(course, /hood\.scale\.set\(\.31,\.20,\.25\)/);
  assert.match(course, /hoodBall\.rotation\.x=entry\.ball\.rotation\.x;hoodBall\.rotation\.z=entry\.ball\.rotation\.z;/);
  assert.doesNotMatch(course, /\bhood\.rotation\./, 'the flattened group is never turned');
});

test('with that structure the hood keeps one outline however far the marble has rolled', () => {
  const outline = (build, roll, side) => {
    const { root, spinner } = build();
    spinner.rotation.x = roll; spinner.rotation.z = side;
    root.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(root, true).getSize(new THREE.Vector3());
  };
  const fixed = () => {
    const root = new THREE.Group(), spinner = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16));
    root.add(spinner); root.scale.set(.31, .20, .25);
    return { root, spinner };
  };
  const old = () => {
    const spinner = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16));
    spinner.scale.set(.31, .20, .25);
    return { root: spinner, spinner };
  };
  const heights = build => [0, .4, .8, 1.2, 1.57, 2.4, 3.1].map(roll => outline(build, roll, -.3).y);
  const spread = values => Math.max(...values) - Math.min(...values);
  assert.ok(spread(heights(fixed)) < .002, 'the outline stays the same height while it rolls');
  assert.ok(spread(heights(old)) > .03, 'the old shape visibly changed height as it rolled');
});
