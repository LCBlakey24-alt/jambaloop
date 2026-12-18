// Independent shared-course screen for the 13–24 entrant launcher.
//   node scripts/marble-large-field-audit.mjs --heats=20 --bank=4030 > audit.ndjson
//   node scripts/marble-large-field-audit.mjs --heats=120 --bank=4031 --sizes=13,18,24 --no-cutoff
// Each bank uses disjoint seeds, even when running one course/field at a time.
// Report both the original registration slots and the physical cells after the
// shuffle. Small samples expose large biases but cannot establish equal odds.
import assert from 'node:assert/strict';
import {parseArgs} from 'node:util';
import {courseIds, courseModel, createHeatWorld, heatClock, marbles, seededRandom, standings} from '../public/marble-preview/heat.js';

const {values} = parseArgs({options:{
  heats:{type:'string', default:'20'}, bank:{type:'string', default:'4030'},
  sizes:{type:'string'}, courses:{type:'string'}, 'no-cutoff':{type:'boolean'}
}});
const heats = Number(values.heats), bank = Number(values.bank);
const sizes = values.sizes?.split(',').map(Number) ?? Array.from({length:12}, (_, i) => 13 + i);
const courses = values.courses?.split(',') ?? courseIds;
assert.ok(Number.isInteger(heats) && heats > 0 && heats <= 4096, 'heats must be 1–4096');
assert.ok(Number.isInteger(bank) && bank >= 0 && bank < 16384, 'bank must be 0–16383');
assert.ok(sizes.every(n => Number.isInteger(n) && n >= 13 && n <= 24) && new Set(sizes).size === sizes.length);
assert.ok(courses.every(id => courseIds.includes(id)) && new Set(courses).size === courses.length);
const round = x => +x.toFixed(4);
// Flag large departures. With hundreds of cells in this audit we use a
// conservative 4.5 standard errors for ranks and groups. A cell often
// expects <1 win, so test that count with a binomial tail instead of z.
function check(data) {
  const flags = [];
  for (const [band, stats] of Object.entries(data.bands)) {
    for (const metric of ['winZ', 'pairZ']) {
      if (Math.abs(stats[metric]) > 4.5) flags.push([band, metric, stats[metric]]);
    }
  }
  if (!data.racers) return flags;
  const {racers:n, heats:h} = data;
  const se = Math.sqrt((n*n - 1)/(12*h));
  for (const key of ['Cell','Slot']) {
    data['meanPlaceBy'+key].forEach((mean,i) => {
      const z = (mean - (n+1)/2)/se;
      if (Math.abs(z) > 4.5) flags.push([key, i, 'meanPlaceZ', round(z)]);
      const wins = data['winsBy'+key][i];
      let p = (1-1/n)**h, lower = 0, upper = 0;
      for (let j = 0; j <= h; j++) {
        if (j <= wins) lower += p;
        if (j >= wins) upper += p;
        p *= (h-j)/((j+1)*(n-1));
      }
      if (Math.min(lower,upper) < 3.4e-6) flags.push([key, i, 'wins', wins]);
    });
  }
  return flags;
}

function write(data) {
  const flags = check(data);
  console.log(JSON.stringify({...data, flags}));
  if (flags.length) process.exitCode = 1;
}
const zeros = n => Array(n).fill(0);

// Partition by physical geometry rather than assuming that slots 1–12 are
// first. A staggered row may start with some offset between its two ends.
function launch(bodies, profile) {
  const points = bodies.map(b => {
    const p = b.s / profile.courseLength, frame = profile.roadPlan(p);
    const width = profile.roadProfile(p).width;
    assert.ok(Math.abs(b.x) + b.radius <= width / 2, 'starting sphere intersects a rail');
    return [frame.x + frame.dz*b.x, frame.z - frame.dx*b.x,
      profile.floorAt(p,b.x) + b.y + b.radius];
  });
  let clearance = Infinity;
  for (let i = 0; i < bodies.length; i++) for (let j = 0; j < i; j++) {
    const distance = Math.hypot(...points[i].map((v, k) => v - points[j][k]));
    clearance = Math.min(clearance, distance - bodies[i].radius - bodies[j].radius);
  }
  assert.ok(clearance >= -1e-8, 'overlapping starting marbles');
  const stations = bodies.map(b => b.s).sort((a,b) => a - b);
  let gap = 0, division;
  for (let i = 1; i < stations.length; i++) {
    const span = stations[i] - stations[i-1];
    if (span > gap) { gap = span; division = (stations[i] + stations[i-1])/2; }
  }
  const groups = {};
  if (gap > .18) groups.front = bodies.filter(b => b.s > division).map(b => b.cell);
  const edge = Math.max(...bodies.map(b => Math.abs(b.x))) / 2;
  groups.outer = bodies.filter(b => Math.abs(b.x) > edge).map(b => b.cell);
  groups.left = bodies.filter(b => b.x < 0).map(b => b.cell);
  return {clearance, groups};
}

// Do not count every pair as an independent trial. For a group of m starting
// positions versus k others in a heat, U has variance m*k*(m+k+1)/12 under a
// uniformly random finishing permutation. A single heat contributes one U.
function recordBands(bands, groups, places) {
  for (const [name,cells] of Object.entries(groups)) {
    const m = cells.length, n = places.length, k = n - m;
    assert.ok(m && k);
    const row = bands[name] ??= {heats:0, wins:0, expected:0, variance:0, pairs:0, ahead:0, pairVariance:0};
    row.heats++;
    row.wins += +cells.some(cell => places[cell] === 1);
    row.expected += m/n;
    row.variance += m*k/(n*n);
    row.pairs += m*k;
    row.ahead += m*k + m*(m+1)/2 - cells.reduce((sum, cell) => sum + places[cell], 0);
    row.pairVariance += m*k*(n+1)/12;
  }
}
function describe(bands) {
  return Object.fromEntries(Object.entries(bands).map(([name, row]) => [name, {
    heats:row.heats, wins:row.wins, expectedWins:round(row.expected),
    winZ:round((row.wins-row.expected)/Math.sqrt(row.variance)),
    shareOfPairsAhead:round(row.ahead/row.pairs),
    pairZ:round((row.ahead-row.pairs/2)/Math.sqrt(row.pairVariance))
  }]));
}

const total = {}, byCourse = Object.fromEntries(courses.map(id => [id, {}]));
let totalHeats = 0, totalPlaced = 0, cutoffPlaces = 0, totalRecoveries = 0, minClearance = Infinity;
for (const n of sizes) for (const id of courses) {
  const ids = marbles.slice(0,n).map(m => m.id);
  const bands = {}, registration = zeros(n), cells = zeros(n), cellPlaces = zeros(n), slotPlaces = zeros(n);
  let clearance = Infinity, recoveries = 0, contacts = 0, collidingHeats = 0, cutoff = 0, winsMs = 0;
  for (let i = 0; i < heats; i++) {
    // 14 bits for bank, 6 for field/course, 12 for heat. Multiplication by
    // an odd constant permutes all 32-bit inputs without replacing a seed.
    const block = bank*64 + (n-13)*4 + courseIds.indexOf(id);
    const seed = Math.imul(block*4096 + i, 0x9e3779b1) >>> 0;
    const world = createHeatWorld(seededRandom(seed), ids, id, values['no-cutoff'] ? {cutoffAfterMs:null} : {});
    const start = launch(world.bodies, courseModel(id).profile);
    clearance = Math.min(clearance, start.clearance);
    const order = standings(world.racers, 150000);
    const clock = heatClock(world.racers);
    assert.ok(Number.isFinite(clock.endMs) && order[0].finished, id+' '+n+' seed '+seed+' did not end');
    assert.equal(order.length,n);
    winsMs += order[0].finish;
    if (world.bodies.some(b => b.marbleContacts > 0)) collidingHeats++;
    const places = zeros(n);
    for (const [i, row] of order.entries()) {
      const body = world.racers[row.slot].body, cell = body.cell;
      assert.equal(places[cell], 0);
      places[cell] = i+1;
      cellPlaces[cell] += i+1;
      slotPlaces[row.slot] += i+1;
      if (!row.finished) {
        assert.equal(clock.endMs,clock.cutoffMs);
        assert.ok(Number.isFinite(clock.cutoffMs));
        cutoff++;
      }
      if (!i) { registration[row.slot]++; cells[cell]++; }
      recoveries += body.recoveries;
      contacts += body.marbleContacts;
    }
    for (const target of [bands, byCourse[id], total]) recordBands(target, start.groups, places);
  }
  const mean = sums => sums.map(sum => round(sum/heats));
  write({course:id, racers:n, bank, heats, noCutoff:!!values['no-cutoff'], minClearanceM:round(clearance),
    averageWinnerSeconds:round(winsMs/(1000*heats)), cutoffPlaces:cutoff, recoveries, contacts:contacts/2, collidingHeats,
    nominalWins:round(heats/n), nominalPlace:(n+1)/2, winsByCell:cells, meanPlaceByCell:mean(cellPlaces),
    winsBySlot:registration, meanPlaceBySlot:mean(slotPlaces), bands:describe(bands)});
  totalHeats += heats;
  totalPlaced += heats*n;
  cutoffPlaces += cutoff;
  totalRecoveries += recoveries;
  minClearance = Math.min(minClearance,clearance);
}
for (const [course, bands] of Object.entries(byCourse)) write({course, bands:describe(bands)});
write({bank,totalHeats,totalPlaced,cutoffPlaces,totalRecoveries,minClearanceM:round(minClearance),bands:describe(total)});
