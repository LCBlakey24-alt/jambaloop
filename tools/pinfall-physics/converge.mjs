// Step-size convergence: node tools/pinfall-physics/converge.mjs '{"s":{"approach":240,"impact":480,"scatter":240}}'
// 240 straight throws (six lines x four powers x ten seeded racks, no lean). Compare a candidate's strike count and
// average pins with the 960 Hz reference run; exact leaves differ between step sizes (pin action is chaotic).
import {simulateWeighted, jitterRack} from './simulate.mjs';
import {labLaunch} from './inputs.mjs';
import {rackPins} from '../../public/strike-sim.js';
const c = JSON.parse(process.argv[2]);
const shots=[]; for (const x of [0,0.04,0.07,0.1,0.15,0.25]) for (const power of [0.3,0.65,0.85,1]) for (let s=1;s<=10;s++) shots.push({x,power,s});
const t0=performance.now(); const out=[];
for (const sh of shots) { const r = await simulateWeighted({balls:[labLaunch({spot:sh.x,aim:0,power:sh.power})], pins:jitterRack(rackPins(),sh.s), stepHz:c.s, materials:c.m}); out.push(r.knocked); }
const by = {}; shots.forEach((sh,i)=>{ const k=sh.x+'/'+sh.power; (by[k]??=[]).push(out[i]); });
const summary = Object.fromEntries(Object.entries(by).map(([k,v])=>[k,(v.reduce((a,b)=>a+b)/v.length).toFixed(1)+':'+v.filter(x=>x===10).length]));
console.log(JSON.stringify({c, ms:((performance.now()-t0)/shots.length).toFixed(1), strikes:out.filter(x=>x===10).length, avg:(out.reduce((a,b)=>a+b)/out.length).toFixed(2), summary}));
