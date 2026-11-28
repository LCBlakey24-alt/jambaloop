// Shared physical circuit, palette and staggered grid for the broadcast and the driver's seat.
import * as THREE from '/vendor/three.module.js';
import { circuits } from './race-course.js';

export function courseCurve(course = 'medium') {
  const { points } = circuits[course] ?? circuits.medium;
  return new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), true, 'centripetal', .5);
}

export { kartPlacement, ROAD_HALF } from './race-course.js';
export const themes = {
  // The default circuit: a floodlit night track. Grey tarmac on a dark infield with red and white kerbs,
  // so the road always reads against the ground (it used to be dark purple on near-black with glowing edges).
  neon:   { ground: '#16233a', verge: '#24406b', road: '#454b5c', edge: '#f4f1ea', kerb: '#e0364f', line: '#f4d35e', sky: '#1b2444' },
  desert: { ground: '#b88a52', verge: '#d2a468', road: '#3b3330', edge: '#f4f1ea', kerb: '#d6452f', line: '#f2d16b', sky: '#e9b979' },
  snow:   { ground: '#e6eef6', verge: '#cfdcea', road: '#39414f', edge: '#ffffff', kerb: '#2f7de0', line: '#ffffff', sky: '#b9d4ee' },
  jungle: { ground: '#1f4d2e', verge: '#2f6b3f', road: '#2e3331', edge: '#f4f1ea', kerb: '#e0a12f', line: '#f4f1ea', sky: '#2c5e45' },
  space:  { ground: '#0a1024', verge: '#1a2350', grid: ['#3d4a9a', '#1c2552'], road: '#3a3f58', edge: '#c9b8ff', line: '#ffd34d', sky: '#070a18' },
};
