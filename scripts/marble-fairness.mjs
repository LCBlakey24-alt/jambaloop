// Fairness, timing and chaos for every Marble Race course (7 December 2026).
// Runs 600 twelve-marble heats per course from fixed seeds and fails when wins
// by registration slot or by grid cell are not uniform (chi-squared, 11
// degrees of freedom, p = .05 critical value 19.68), when a heat does not
// finish, or when the winner's mean time leaves the 40-70 s window. Since the
// chaos rebuild (8 December 2026) it also fails below 4.5 lead changes per heat,
// and above 2.5 stuck or off-track recoveries per heat: each recovery is a
// visible teleport back onto the track, so a course must not depend on them.
//
// Since the heat cut-off (17 December 2026) a heat ends a set time after the
// winner and marbles still rolling are placed by distance. The winner is
// untouched, so wins by slot are as before; the script also reports placing by
// registration slot over the whole finishing order (mean place per slot and a
// chi-squared test of place against slot, 121 degrees of freedom), and fails
// when a heat never ends or when placing depends on the slot at p = .001
// (critical value 174.9). The p = .05 value, 147.7, is printed for reference:
// with every marble running to the line Switchback already scored 142.4 by
// chance, so a .05 gate on 144 cells would fail one run in twenty on noise. --no-cutoff runs every marble to the line, as before.
//
//   node scripts/marble-fairness.mjs [heats] [course ...] [--no-cutoff] [--no-house]
//
// The figures are recorded in docs/MARBLE_RACE_COURSES_2026-12-07.md.
import {advanceHeat, courseIds, courseModel, createHeatWorld, heatClock, houseMarbles, marbles, seededRandom, standings} from '../public/marble-preview/heat.js';

const heats = Number(process.argv[2]) || 600;
const chosen = process.argv.slice(3).filter(id => courseIds.includes(id));
const options = process.argv.includes('--no-cutoff') ? {cutoffAfterMs:null} : {};
const placeCritical = 174.9;
const critical = 19.68;
const minimumLeadChanges = 4.5;
const maximumRecoveries = 2.5;
const ids = marbles.slice(0, 12).map(marble => marble.id);
let failed = false;

for (const id of chosen.length ? chosen : courseIds) {
  const bySlot = new Array(12).fill(0), byCell = new Array(12).fill(0);
  let winnerMs = 0, lastMs = 0, leadChanges = 0, contacts = 0, pegHits = 0, recoveries = 0, unfinished = 0, stragglers = 0;
  const places = Array.from({length:12}, () => new Array(12).fill(0));
  for (let k = 1; k <= heats; k++) {
    const world = createHeatWorld(seededRandom(k*104729), ids, id, options);
    // A lead change counts when a new marble is strictly ahead (by more than a
    // millimetre) of the previous leader; a tie side by side at a gate does not.
    const millimetre = 1e-3/courseModel(id).profile.courseLength;
    let leader = null;
    for (let t = 3000; t <= 150000; t += 200) {
      const rows = standings(world.racers, t);
      const top = rows[0];
      if (top.finished) break;
      if (leader !== null && top.id !== leader && top.progress > rows.find(r => r.id === leader).progress + millimetre) { leadChanges++; leader = top.id; }
      if (leader === null) leader = top.id;
      if (rows.every(r => r.finished)) break;
    }
    advanceHeat(world.racers, 150000);
    const {endMs} = heatClock(world.racers);
    if (endMs === null) { unfinished++; continue; }
    const finishes = world.racers.map(r => r.body.finish).filter(f => f != null);
    const first = Math.min(...finishes);
    winnerMs += first; lastMs += endMs;
    const order = standings(world.racers, 150000);
    stragglers += order.filter(r => !r.finished).length;
    order.forEach((r, place) => places[r.slot][place]++);
    for (const racer of world.racers) {
      contacts += racer.body.marbleContacts ?? 0;
      pegHits += racer.body.pegContacts ?? 0;
      recoveries += racer.body.recoveries ?? 0;
      if (racer.body.finish === first) { bySlot[racer.slot]++; byCell[racer.body.cell]++; }
    }
  }
  const chi = counts => { const e = counts.reduce((a, b) => a + b, 0)/counts.length; return counts.reduce((s, o) => s + (o - e)**2/e, 0); };
  const done = heats - unfinished;
  // Place against slot: a 12 × 12 table of counts, chi-squared test of independence (every cell expects done/12).
  const chiPlace = places.flat().reduce((sum, o) => sum + (o - done/12)**2/(done/12), 0);
  const meanPlace = places.map(row => +(row.reduce((sum, n, place) => sum + n*(place + 1), 0)/done).toFixed(2));
  const row = {course:id, heats, winnerS:+(winnerMs/done/1000).toFixed(1), endS:+(lastMs/done/1000).toFixed(1), notFinishedPerHeat:+(stragglers/done).toFixed(2),
    leadChangesPerHeat:+(leadChanges/heats).toFixed(2), leadChangesPerMinute:+(leadChanges/(winnerMs/60000)).toFixed(2),
    contactsPerHeat:+(contacts/2/done).toFixed(0), pegHitsPerHeat:+(pegHits/done).toFixed(0), recoveriesPerHeat:+(recoveries/done).toFixed(2),
    chiSlot:+chi(bySlot).toFixed(1), chiCell:+chi(byCell).toFixed(1), chiPlaceBySlot:+chiPlace.toFixed(1), meanPlaceBySlot:meanPlace.join(' '),
    winsBySlot:bySlot.join(' '), unfinished};
  console.log(JSON.stringify(row));
  const problems = [];
  if (unfinished) problems.push(`${unfinished} heats that never ended`);
  if (row.chiPlaceBySlot > placeCritical) problems.push(`places by slot not uniform (chi-squared ${row.chiPlaceBySlot})`);
  if (row.chiSlot > critical) problems.push(`wins by slot not uniform (chi-squared ${row.chiSlot})`);
  if (row.chiCell > critical) problems.push(`wins by grid cell not uniform (chi-squared ${row.chiCell})`);
  if (row.winnerS < 40 || row.winnerS > 70) problems.push(`winner time ${row.winnerS} s is outside 40-70 s`);
  if (row.leadChangesPerHeat < minimumLeadChanges) problems.push(`only ${row.leadChangesPerHeat} lead changes per heat (at least ${minimumLeadChanges})`);
  if (row.recoveriesPerHeat > maximumRecoveries) problems.push(`${row.recoveriesPerHeat} recoveries per heat (at most ${maximumRecoveries})`);
  for (const problem of problems) { console.error(`${id}: ${problem}`); failed = true; }
}
// Small fields with house marbles (Fill the grid, 17 December 2026; separable). For two and three players, with
// the fill on and off: the best-placed player's slot (players hold slots 1..n; house marbles the rest), the
// winner's time and lead changes among all marbles. Fails when the best-placed player depends on the slot
// at p = .001 (chi-squared 10.83 for two players, 13.82 for three): twelve such tests in one run would fail
// about half the runs on noise at p = .05 (3.84 and 5.99, given in the record). `--no-house` skips it.
const houseHeats = Math.max(1, Math.round(heats / 2));
if (!process.argv.includes('--no-house')) for (const id of chosen.length ? chosen : courseIds) {
  for (const players of [2, 3]) for (const fill of [false, true]) {
    const best = new Array(players).fill(0);
    let winnerMs = 0, leadChanges = 0, houseFirst = 0, done = 0, unfinished = 0;
    for (let k = 1; k <= houseHeats; k++) {
      const random = seededRandom(k*15485863 + players);
      // Which players' marbles: a seeded choice, so colours vary between heats.
      const pool = [...ids], picked = [];
      for (let i = 0; i < players; i++) picked.push(pool.splice(Math.floor(random()*pool.length), 1)[0]);
      const house = fill ? houseMarbles(picked, random) : [];
      const world = createHeatWorld(random, [...picked, ...house], id, {house, ...options});
      const millimetre = 1e-3/courseModel(id).profile.courseLength;
      let leader = null;
      for (let t = 3000; t <= 150000; t += 200) {
        const rows = standings(world.racers, t), top = rows[0];
        if (top.finished) break;
        if (leader !== null && top.id !== leader && top.progress > rows.find(r => r.id === leader).progress + millimetre) { leadChanges++; leader = top.id; }
        if (leader === null) leader = top.id;
      }
      advanceHeat(world.racers, 150000);
      if (heatClock(world.racers).endMs === null) { unfinished++; continue; }
      done++;
      const rows = standings(world.racers, 150000);
      winnerMs += rows[0].finish;
      if (rows[0].house) houseFirst++;
      best[rows.find(r => !r.house).slot]++;
    }
    const e = done/players, chiBest = best.reduce((sum, o) => sum + (o - e)**2/e, 0);
    const row = {course:id, players, fill, heats:houseHeats, bestPlayerBySlot:best.join(' '), chiBest:+chiBest.toFixed(2),
      winnerS:+(winnerMs/done/1000).toFixed(1), leadChangesPerHeat:+(leadChanges/houseHeats).toFixed(2), houseFirst:+(houseFirst/done).toFixed(2), unfinished};
    console.log(JSON.stringify(row));
    if (unfinished) { console.error(`${id} ${players} players: ${unfinished} heats that never ended`); failed = true; }
    if (chiBest > [0, 0, 10.83, 13.82][players]) { console.error(`${id} ${players} players, fill ${fill}: best-placed player depends on the slot (chi-squared ${row.chiBest})`); failed = true; }
  }
}
if (failed) process.exitCode = 1;
