import {launchFor, zoneFor} from '../../public/strike-meters.js';
import {rackPins, simulate} from '../../public/strike-sim.js';
import {simulateWeightedThrow} from './simulate.mjs';

const zone = zoneFor(0.7);
const elapsed = [], results = [];
await simulateWeightedThrow({launch:{x:0,vx:0,vy:8}}); // WASM warm-up
for (const spot of [-0.25,0,0.25]) for (const aim of [-0.15,0,0.15]) for (const power of [0.25,0.7,0.95]) {
  const launch = launchFor({spot,aim,power,zone});
  const pins = rackPins();
  const legacy = simulate({balls:[{id:'test',...launch}],pins});
  const start = performance.now();
  const weighted = await simulateWeightedThrow({launch,pins});
  elapsed.push(performance.now() - start);
  results.push({spot,aim,power,old:legacy.pins.filter(p=>p.down).length,weighted:weighted.knocked,settled:weighted.settled||weighted.swept});
}
elapsed.sort((a,b)=>a-b);
console.table(results);
console.log('Median:', elapsed[13].toFixed(1),'ms; p95:',elapsed[25].toFixed(1),'ms (this machine only)');
if (results.some(r=>!r.settled)) process.exitCode = 1;
