// Cost of one authoritative throw in Node, as the server would run it: node tools/pinfall-physics/bench.mjs
// PINFALL_RAPIER=deterministic selects @dimforge/rapier3d-deterministic-compat (cross-platform identical floats).
// Run it alone on an idle machine; numbers are for this machine only, not Render or a Fire Stick.
import {stormLane, stormRack, spreadSpots, aimSpreadFor} from '../../public/strike-modes.js';
import {rackPins} from '../../public/strike-sim.js';
import {labLaunch} from './inputs.mjs';
import {labLane, simulateWeighted, jitterRack, seededUnit, RAPIER_BUILD} from './simulate.mjs';

const stats = list => {
  const s = [...list].sort((a, b) => a - b);
  const q = f => s[Math.min(s.length - 1, Math.floor(f * s.length))];
  return {n: s.length, median: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), max: +q(1).toFixed(1)};
};
const time = async fn => { const t = performance.now(); const r = await fn(); return [performance.now() - t, r]; };

await simulateWeighted({balls: [labLaunch({power: 0.5})], pins: []}); // WASM start-up, not part of a throw
const out = {build: RAPIER_BUILD, node: process.version};

// Classic: a spread of first balls (pocket, head-on, edge, weak, hook) and second balls.
const classic = [], simulated = [];
for (let seed = 1; seed <= 60; seed++) {
  const target = [0, 0.07, -0.07, 0.3, 0.12][seed % 5] + 0.02 * seededUnit(seed, 1);
  const power = [0.78, 1, 0.3, 0.6][seed % 4];
  const release = [0, 0, 0.3, -0.5][seed % 4];
  const [ms, r] = await time(() => simulateWeighted({balls: [labLaunch({spot: 0, aim: target / 0.5, power, release})],
    pins: jitterRack(rackPins(), seed)}));
  classic.push(ms); simulated.push(r.seconds);
}
out.classic = {...stats(classic), simulatedSeconds: stats(simulated)};

// Recording keyframes for the TV (30 per second) on top of the same throw.
const recorded = [];
let payload;
for (let seed = 1; seed <= 20; seed++) {
  const [ms, r] = await time(() => simulateWeighted({balls: [labLaunch({spot: 0, aim: 0.14, power: 0.78})],
    pins: jitterRack(rackPins(), seed), recordHz: 30}));
  recorded.push(ms);
  if (seed === 1) {
    // Quantised as a server might send it: positions in mm, quaternions ×10 000, as Int16 per value.
    const values = r.frames.length * (r.frames[0].balls.length + r.frames[0].pins.length) * 7;
    payload = {frames: r.frames.length, seconds: r.seconds, rawJsonBytes: JSON.stringify(r.frames).length,
      int16Bytes: values * 2, int16Base64Bytes: Math.ceil(values * 2 / 3) * 4};
  }
}
out.classicRecorded30Hz = {...stats(recorded), payload};

// Pin Storm: everyone's ball at once into the 105-pin rack on the extra-wide lane.
for (const balls of [8, 16, 30]) {
  const live = stormLane(balls);
  const lane = labLane(14, {minHalfWidth: live.halfWidth});
  const spread = aimSpreadFor(lane);
  const spots = spreadSpots(lane, balls);
  const runs = [], secs = [];
  for (let seed = 1; seed <= (balls === 30 ? 6 : 8); seed++) {
    const launches = spots.map((spot, i) => labLaunch({spot, aim: 0.3 * seededUnit(seed, i, 4), spread,
      power: 0.6 + 0.35 * Math.abs(seededUnit(seed, i, 5)), release: 0.3 * seededUnit(seed, i, 6)}));
    const [ms, r] = await time(() => simulateWeighted({balls: launches, pins: jitterRack(stormRack(), seed), lane}));
    runs.push(ms); secs.push(r.seconds);
    if (seed === 1) out[`storm${balls}Knocked`] = r.knocked;
  }
  out[`storm${balls}`] = {...stats(runs), simulatedSeconds: stats(secs), threeThrowsMs: +(stats(runs).median * 3).toFixed(0)};
}
console.log(JSON.stringify(out, null, 2));
