// Explicit benchmark, synthetic inputs rather than a human-skill estimate.
import {performance} from 'node:perf_hooks';
import {practiceLaunch} from './practice.mjs';
import {simulateWeightedThrow as run} from './simulate.mjs';
import {zoneFor} from '../../public/strike-meters.js';
const times=[],groups={},counts=Array(11).fill(0),failures=[];
const zone=zoneFor(.7);
await run({launch:{x:0,vx:0,vy:8}});
for(const spot of [-.4,-.2,0,.2,.4])for(const aim of [-1,-.7,-.4,-.25,-.125,0,.125,.25,.4,.7,1])for(const power of [.1,.25,.4,.55,.7,.85,1]){
  const start=performance.now();
  const r=await run({launch:practiceLaunch({spot,aim,power,zone})});
  times.push(performance.now()-start);
  const g=groups[power]??={shots:0,strikes:0,gutters:0,settled:0};
  g.shots++;g.strikes+=Number(r.settled&&r.knocked===10);g.gutters+=Number(r.gutter);g.settled+=Number(r.settled);counts[r.knocked]++;
  if(!r.settled)failures.push({spot,aim,power,knocked:r.knocked});
}
times.sort((a,b)=>a-b);
console.log(JSON.stringify({groups,counts,failures,medianMs:times[Math.floor(times.length*.5)],p95Ms:times[Math.floor(times.length*.95)]},null,2));
if(failures.length)process.exitCode=1;
