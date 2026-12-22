// Is any repeatable input a guaranteed strike? node tools/pinfall-physics/guarantee.mjs [--seeds 10] [--engine lab|baseline]
// Pick style has exact, repeatable inputs (seven arrows; Gentle, Firm or Perfect), so if one combination from a
// start spot always strikes, a player can find it and strike every time. For each of the nine start spots and a
// few perfect-zone centres, every Pick combination is thrown at `seeds` house variations (rack placement and lane
// lean, seeded per frame and ball like the live spot and zone). Reports the best combination's strike rate, and
// the same for the Standard meters at the zone centre (perfect) and at the top of the bar (maximum power), aiming
// in 1 cm steps.
import {launchFor, pickAims, pickPower, startSpots, zoneFor} from '../../public/strike-meters.js';
import {pathToFileURL} from 'node:url';
import {launchFromMeters} from './inputs.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const seeds = Number(arg('seeds', 10));
const engineName = arg('engine', 'lab');
const lab = await import('./simulate.mjs');
const engine = engineName === 'baseline'
  ? await import(pathToFileURL(new URL('./baseline-c58a24e.mjs', import.meta.url).pathname).href) : lab;
const {rackPins} = await import('../../public/strike-sim.js');

// The baseline gets the live launch (no curve) and the same rack placement only; the lab gets the proposed
// mapping plus the full house variation.
const rate = async (make, label) => {
  let strikes = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const house = lab.houseFor(seed * 7477 + 3);
    const pins = lab.jitterRack(rackPins(), house.rackSeed);
    const launch = make(engineName === 'baseline');
    const r = engineName === 'baseline'
      ? await engine.simulateWeightedThrow({launch, pins})
      : await engine.simulateWeightedThrow({launch, pins, lane: {...lab.labLane(), lean: house.lean}});
    strikes += Number(r.knocked === 10);
    if (seed === 3 && strikes === 0) return {label, rate: 0}; // cannot be the best: skip the rest
  }
  return {label, rate: strikes / seeds};
};
const best = list => list.reduce((a, b) => (b.rate > a.rate ? b : a), {rate: -1});

const report = [];
for (const centre of [0.6, 0.72, 0.84]) {
  const pickZone = zoneFor(centre, 'pick');
  const stdZone = zoneFor(centre, 'standard');
  for (const spot of startSpots) {
    const picks = [];
    for (const aim of pickAims) for (const choice of ['gentle', 'firm', 'perfect']) {
      const power = pickPower(pickZone, choice);
      picks.push(await rate(base => base ? launchFor({spot, aim, power, zone: pickZone}) : launchFromMeters({spot, aim, power, zone: pickZone}),
        `${aim}/${choice}`));
    }
    const sweep = async power => {
      const tries = [];
      for (let target = -0.12; target <= 0.1201; target += 0.01) {
        const aim = (target - spot) / 0.5;
        if (Math.abs(aim) > 1) continue;
        tries.push(await rate(base => base ? launchFor({spot, aim, power, zone: stdZone}) : launchFromMeters({spot, aim, power, zone: stdZone}),
          `line ${target.toFixed(2)} m`));
      }
      return best(tries);
    };
    report.push({centre, spot, pick: best(picks), perfect: await sweep(centre), max: await sweep(1)});
  }
}
const pct = v => `${Math.round(v * 100)}%`;
console.log(`Engine ${engineName}, ${seeds} house variations per input\n`);
console.log('| Zone centre | Start spot | Best Pick combination | Best perfect-power line | Best maximum-power line |');
console.log('| --- | --- | --- | --- | --- |');
for (const r of report) {
  console.log(`| ${r.centre} | ${r.spot} | ${pct(r.pick.rate)} (${r.pick.label}) | ${pct(r.perfect.rate)} (${r.perfect.label}) | ${pct(r.max.rate)} (${r.max.label}) |`);
}
const worst = (key) => Math.max(...report.map(r => r[key].rate));
console.log(`\nHighest best-input strike rate: Pick ${pct(worst('pick'))}, perfect ${pct(worst('perfect'))}, maximum ${pct(worst('max'))}.`);
