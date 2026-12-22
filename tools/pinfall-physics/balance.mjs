// The 385-setting meter grid from draft PR #316, now run two ways through the weighted lab:
//   node tools/pinfall-physics/balance.mjs [--mapping live|meters]
//  - live:   the live game's launchFor (straight ball; power only changes speed and, on the oil, a soft fade);
//  - meters: launchFromMeters (inputs.mjs), the proposed mapping in which the power bar's perfect zone is the
//            release window: stopping early curves left, late curves right, and maximum power is a late release.
// A deterministic grid of synthetic control settings with the house variation off; not a human strike rate.
import {launchFor, zoneFor} from '../../public/strike-meters.js';
import {launchFromMeters} from './inputs.mjs';
import {simulateWeightedThrow as run} from './simulate.mjs';

const mapping = process.argv.includes('--mapping') ? process.argv[process.argv.indexOf('--mapping') + 1] : 'meters';
const zone = zoneFor(0.7);
const groups = {};
const counts = Array(11).fill(0);
const capped = [];
for (const spot of [-0.4, -0.2, 0, 0.2, 0.4]) for (const aim of [-1, -0.7, -0.4, -0.25, -0.125, 0, 0.125, 0.25, 0.4, 0.7, 1]) for (const power of [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1]) {
  const launch = mapping === 'live' ? launchFor({spot, aim, power, zone}) : launchFromMeters({spot, aim, power, zone});
  const r = await run({launch});
  const group = groups[power] ??= {rolls: 0, strikes: 0, gutters: 0, pins: 0};
  group.rolls++; group.strikes += Number(r.knocked === 10); group.gutters += Number(r.gutter); group.pins += r.knocked;
  counts[r.knocked]++;
  if (!r.settled && !r.swept) capped.push({spot, aim, power, pins: r.knocked});
}
for (const group of Object.values(groups)) group.avgPins = +(group.pins / group.rolls).toFixed(2);
console.log(JSON.stringify({mapping, zone, groups, pinCounts: counts, hitTheCap: capped}, null, 1));
if (capped.length > 0) process.exitCode = 1;
