// Offline paired heats. No room connections, network, timers or player inputs.
// node scripts/marble-gate-audit.mjs [seeds per course and grid size]
import {advanceHeat, courseIds, courseModel, createHeatWorld, marbles, seededRandom, stepMs} from '../public/marble-preview/heat.js';

const runs = Number(process.argv[2] ?? 12);
if (!Number.isSafeInteger(runs) || runs < 1 || runs > 100) throw new Error('Choose 1 to 100 seeds');

function probe(course, count, seed, legacy) {
  const {dynamics, profile} = courseModel(course);
  const locks = dynamics.clockGates.filter(gate => gate.kind === 'lock');
  const world = createHeatWorld(seededRandom(seed), marbles.slice(0,count).map(m => m.id), course);
  if (legacy) delete world.physicsVersion; // the saved-room contract from before the collision fix
  const {bodies, racers} = world;
  const previous = [], rescues = [];
  let contacts = 0;
  while (world.tick < 120000 / stepMs) {
    const tick = world.tick;
    const through = bodies[0].clearedThrough;
    for (const [i,b] of bodies.entries()) {
      previous[i] = b.s;
      rescues[i] = b.recoveries;
    }
    const time = (tick + 1) * stepMs;
    advanceHeat(racers,time);
    if (tick === world.tick) break; // all finished, or the normal grace period expired
    for (const gate of locks) {
      if (dynamics.gateBlock(gate,time,through) !== 'all') continue;
      for (const [i,b] of bodies.entries()) {
        // Count forward penetrations of the panel face. Neither a jump nor a marshal crossing is a breach.
        const face = gate.s - b.radius - dynamics.gateThickness + 1e-6;
        if (previous[i] <= face && b.s > face && b.y <= profile.railHeight &&
            b.nextRecoveryAt === null && b.recoveries === rescues[i]) contacts++;
      }
    }
  }
  const first = Math.min(...bodies.map(b => b.finish ?? Infinity));
  if (!Number.isFinite(first)) throw new Error('No winner in 120 seconds on ' + course);
  return {
    heats:1, marbles:count, breaches:contacts, affected:Number(contacts > 0),
    recoveries:bodies.reduce((n,b) => n + b.recoveries,0),
    atCutoff:bodies.filter(b => b.finish == null).length,
    winnerMs:first,
  };
}

for (const legacy of [true,false]) {
  const rows = [];
  for (const course of courseIds) {
    const total = {};
    for (const n of [2,4,12,13,24]) {
      for (let k = 1; k <= runs; k++) {
        for (const [key,value] of Object.entries(probe(course,n,k * 7919,legacy))) total[key] = (total[key] ?? 0) + value;
      }
    }
    if (!legacy && total.breaches) process.exitCode = 1;
    rows.push({course, ...total, winnerMs:Math.round(total.winnerMs / total.heats)});
  }
  console.log(legacy ? 'Saved heats' : 'New heats');
  console.table(rows);
}
