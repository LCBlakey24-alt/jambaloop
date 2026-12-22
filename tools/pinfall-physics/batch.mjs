// The mixed-shot batch: node tools/pinfall-physics/batch.mjs [--seeds 40] [--engine lab|baseline] [--json out.json]
// Every shot in shots.mjs is thrown at seed 1…N (seeded input scatter and rack placement). First balls that leave
// pins get a second ball from spareShot() at the pins actually left, where they now stand. Prints a Markdown table
// and an outcome hash: two runs with the same arguments must print the same hash.
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {labLaunch} from './inputs.mjs';
import {shots, spareShot, variation} from './shots.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const seeds = Number(arg('seeds', 40));
const engineName = arg('engine', 'lab');
const jsonOut = arg('json', '');

// "baseline" is draft PR #316's simulate.mjs at c58a24e (fetch it with: git show c58a24e:tools/pinfall-physics/
// simulate.mjs > tools/pinfall-physics/baseline-c58a24e.mjs). It has no curve, so its release rows roll straight.
const engine = engineName === 'baseline'
  ? await import(pathToFileURL(new URL('./baseline-c58a24e.mjs', import.meta.url).pathname).href)
  : await import('./simulate.mjs');
const throwOnce = async (inputs, pins, lane) => {
  const launch = labLaunch(inputs);
  const r = await engine.simulateWeightedThrow({launch, pins, ...(engineName === 'baseline' ? {} : {lane})});
  const seconds = r.seconds ?? r.ticks / 120;
  return {...r, seconds, swept: Boolean(r.swept) || (r.settled === false)};
};

const hash = createHash('sha256');
const rows = [];
const diag = {throws: 0, peak: 0, raised: 0, sunk: 0, unfinite: 0, swept: 0, maxSeconds: 0, ms: []};
const note = (r) => {
  diag.throws++;
  diag.maxSeconds = Math.max(diag.maxSeconds, r.seconds);
  if (r.swept) diag.swept++;
  for (const p of r.pins) {
    if (![p.x, p.y, p.h, ...p.rotation].every(Number.isFinite)) diag.unfinite++;
    if (p.peak !== undefined) diag.peak = Math.max(diag.peak, p.peak);
    if (!p.down && Math.abs(p.h) > 0.004) { diag.raised++; if (diag.raised <= 5) console.error('raised', JSON.stringify(p)); }
    if (!p.gone && p.h < -0.02) diag.sunk++;
  }
  hash.update(JSON.stringify(r.pins.map(p => [p.n, p.down, p.x, p.y, p.h])) + r.seconds);
};
const t0 = performance.now();
for (const [index, shot] of shots.entries()) {
  const row = {group: shot.group, label: shot.label, n: 0, clears: 0, pins: 0, spareTries: 0, spares: 0,
    seconds: 0, maxSeconds: 0, swept: 0, leaves: {}, gutters: 0};
  for (let seed = 1; seed <= seeds; seed++) {
    const {pins, lane, ...inputs} = variation(shot, index, seed);
    const start = performance.now();
    const r = await throwOnce(inputs, pins, lane);
    diag.ms.push(performance.now() - start);
    note(r);
    row.n++;
    row.pins += r.knocked;
    row.clears += Number(r.knocked === pins.length);
    row.seconds += r.seconds;
    row.maxSeconds = Math.max(row.maxSeconds, r.seconds);
    row.swept += Number(r.swept);
    row.gutters += Number(Boolean(r.gutter));
    const standing = r.pins.filter(p => !p.down);
    const leave = standing.map(p => p.n).join('-') || (shot.rack ? 'clear' : 'X');
    row.leaves[leave] = (row.leaves[leave] ?? 0) + 1;
    if (!shot.rack && standing.length) {
      // Second ball: the pinsetter keeps the standing pins exactly where they now stand.
      const spare = spareShot(standing);
      const second = await throwOnce({...spare, aim: spare.aim + 0.06 * engineSafeUnit(seed, index)},
        standing.map(({n, x, y}) => ({n, x, y})), lane);
      note(second);
      if (second.pins.length !== standing.length || second.pins.some((p, i) => p.n !== standing[i].n)) {
        throw new Error('second ball saw a different rack');
      }
      row.spareTries++;
      row.spares += Number(second.knocked === standing.length);
    }
  }
  rows.push(row);
}
function engineSafeUnit(seed, index) { // a small, seeded aim error for the second ball (±0.03 m)
  const h = Math.imul((seed * 2654435761) ^ (index * 40503), 0x9e3779b1) >>> 0;
  return h / 0xffffffff - 0.5;
}
const elapsed = performance.now() - t0;
const pct = (a, b) => b ? `${Math.round(100 * a / b)}%` : '–';
const top = leaves => Object.entries(leaves).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ×${v}`).join(', ');
console.log(`Engine: ${engineName}${engine.RAPIER_BUILD ? ` (${engine.RAPIER_BUILD})` : ''}; ${seeds} seeded variations per shot\n`);
console.log('| Shot | Strike / clear | Avg pins | Spare (2nd ball) | Settle avg / max s | Swept | Commonest leaves |');
console.log('| --- | --- | --- | --- | --- | --- | --- |');
for (const r of rows) {
  console.log(`| ${r.label} | ${pct(r.clears, r.n)} | ${(r.pins / r.n).toFixed(1)} | ${r.spareTries ? `${pct(r.spares, r.spareTries)} of ${r.spareTries}` : '–'} | ${(r.seconds / r.n).toFixed(2)} / ${r.maxSeconds.toFixed(2)} | ${r.swept} | ${top(r.leaves)} |`);
}
diag.ms.sort((a, b) => a - b);
const q = f => diag.ms[Math.min(diag.ms.length - 1, Math.floor(f * diag.ms.length))].toFixed(1);
console.log(`\nThrows simulated: ${diag.throws} in ${(elapsed / 1000).toFixed(1)} s. First-ball ms median ${q(0.5)}, p95 ${q(0.95)}, max ${q(1)}.`);
console.log(`Longest throw ${diag.maxSeconds.toFixed(2)} s simulated; ${diag.swept} ended by the sweep/cap rather than at rest.`);
console.log(`Highest pin centre of mass ${diag.peak.toFixed(2)} m; standing pins raised >4 mm: ${diag.raised}; pins sunk >2 cm: ${diag.sunk}; non-finite: ${diag.unfinite}.`);
console.log(`Outcome hash: ${hash.digest('hex').slice(0, 16)}`);
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({engine: engineName, seeds, rows, diag: {...diag, ms: undefined}}, null, 1));
