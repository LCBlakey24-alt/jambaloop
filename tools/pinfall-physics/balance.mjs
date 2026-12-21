// Run from anywhere: node tools/pinfall-physics/balance.mjs
// A deterministic grid of 385 synthetic control settings; not a measured
// human strike rate. First pass: 25 settled strikes, 8 time-cap hits.
// Before integration, fix the time-cap cases rather than scoring unstable pins.
// Peak power matched perfect power on this coarse grid (6 of 55 each); the
// prototype does not yet model a controlled roll's traction/spin advantage.
import {launchFor, zoneFor} from '../../public/strike-meters.js';
import {simulateWeightedThrow as run} from './simulate.mjs';
const zone = zoneFor(0.7);
const groups = {};
const counts = Array(11).fill(0);
const fails = [];
const pocket = [];
for (const spot of [-0.4,-0.2,0,0.2,0.4]) for (const aim of [-1,-0.7,-0.4,-0.25,-0.125,0,0.125,0.25,0.4,0.7,1]) for (const power of [0.1,0.25,0.4,0.55,0.7,0.85,1]) {
  const input = launchFor({spot,aim,power,zone});
  const r = await run({launch:input});
  const group = groups[power] ??= {rolls:0,strikes:0,gutters:0};
  group.rolls++;group.strikes+=Number(r.knocked===10&&r.settled);group.gutters+=Number(r.gutter);
  counts[r.knocked]++;
  if (!r.settled) fails.push({spot,aim,power,pins:r.knocked});
  else if (r.knocked===10) pocket.push({spot,aim,power});
}
console.log(JSON.stringify({groups,counts,fails,firstStrikes:pocket.slice(0,16)},null,2));
