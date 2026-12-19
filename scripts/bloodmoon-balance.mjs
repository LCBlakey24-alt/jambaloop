/**
 * Bloodmoon balance probe (big groups, 19 December 2026). Plays many whole games through the real engine
 * (bloodmoon.js) with simple scripted players, for every table size from 5 to 30, and reports how often the
 * village wins, how many night/day cycles a game lasts and how long that takes at the default timers.
 *
 * Engineering probe, not a prediction of human win rates: the point is to compare table sizes under the same
 * behaviour, so a bigger village plays about as evenly as the playtested 8 to 16 seat tables.
 *
 * Usage: node scripts/bloodmoon-balance.mjs [games per size, default 3000] [--table=current]
 * The scripted players:
 *  - Vampires agree on one bite: a revealed Oracle first, otherwise a random villager. By day they vote as a bloc
 *    for the revealed Oracle, or else for one random non-vampire.
 *  - The Oracle checks someone it has not checked. Once it has found a living vampire it reveals that (and itself)
 *    by day, and the village votes that vampire out.
 *  - The Warden guards a revealed Oracle when it may, otherwise a random player.
 *  - Otherwise each day one accusation leads: a random living player, with a slight edge, since a vampire is twice
 *    as likely to draw suspicion as anyone else. Six in ten villagers follow it and the rest vote their own hunch
 *    (drawn the same way); vampires join an accusation against a villager, or else vote as a bloc.
 */
import { ABSTAIN, advanceBloodmoon, bloodmoonRoles, bloodmoonTimes, startBloodmoon, submitBloodmoon } from '../bloodmoon.js';

const games = Number(process.argv.find(arg => /^\d+$/.test(arg)) ?? 3000);
const currentTable = process.argv.includes('--table=current');
// --try=17:4,22:5 deals a candidate table: from 17 seats 4 vampires, from 22 seats 5 (16 and under as now).
const trial = process.argv.find(arg => arg.startsWith('--try='))?.slice(6).split(',').map(step => step.split(':').map(Number));
const trialRoles = players => {
  const base = oldRoles(players);
  const vampire = trial.filter(([from]) => players >= from).reduce((most, [, count]) => Math.max(most, count), base.vampire);
  return { ...base, vampire, villager: players - vampire - 2 };
};
const pick = list => list[Math.floor(Math.random() * list.length)];
// The 16-seat table before 19 December 2026, for comparison.
const oldRoles = players => {
  const vampires = players >= 13 ? 3 : players >= 8 ? 2 : 1;
  return { vampire: vampires, oracle: 1, warden: 1, villager: Math.max(0, players - vampires - 2) };
};

function play(size) {
  const room = { mode: 'bloodmoon', game: 1, phase: 'lobby', players: new Map(), lastSeen: new Map(), liveConnections: new Map(),
    host: 'host', pausedAt: 0, ends: 0,
    // No timers: every phase closes when everyone has acted, as in a group that acts promptly.
    phaseTimers: { roles: 0, night: 0, discussion: 0, vote: 0 } };
  const forever = Date.now() + 1e12;
  for (let i = 0; i < size; i++) {
    room.players.set('k' + i, { id: 'p' + i, name: 'Player ' + i, score: 0 });
    room.lastSeen.set('k' + i, forever);
  }
  const publish = () => {};
  startBloodmoon(room, publish);
  const party = room.party;
  if (currentTable || trial) {
    // Re-deal with the old or a candidate table so tables can be compared with identical behaviour.
    const counts = trial ? trialRoles(size) : oldRoles(size);
    const deck = Object.entries(counts).flatMap(([role, count]) => Array(count).fill(role)).sort(() => Math.random() - .5);
    [...party.roles.keys()].forEach((key, i) => party.roles.set(key, deck[i]));
    party.counts = counts;
  }
  const role = key => party.roles.get(key);
  const id = key => room.players.get(key).id;
  const alive = () => [...party.alive];
  const act = (key, data) => submitBloodmoon(room, key, { game: 1, night: party.night, ...data }, publish);
  const checked = new Set();
  let revealed; // the Oracle once it has spoken up
  let named; // the vampire the Oracle named
  for (const key of party.roles.keys()) act(key, { action: 'ready' });
  let cycles = 0;
  while (room.phase !== 'finished' && cycles < 60) {
    if (room.phase === 'blood-night') {
      cycles++;
      const living = alive();
      const prey = living.filter(key => role(key) !== 'vampire');
      const bite = revealed && party.alive.has(revealed) ? revealed : pick(prey);
      for (const key of living) {
        const mine = role(key);
        let target;
        if (mine === 'vampire') target = bite;
        else if (mine === 'oracle') target = pick(living.filter(other => other !== key && !checked.has(other)) ) ?? pick(living.filter(other => other !== key));
        else if (mine === 'warden') {
          const barred = party.night > 1 ? party.guarded.get(key) : undefined;
          const options = living.filter(other => other !== barred);
          target = revealed && party.alive.has(revealed) && revealed !== barred ? revealed : pick(options);
        } else target = pick(living.filter(other => other !== key));
        if (target === undefined) continue;
        if (mine === 'oracle') checked.add(target);
        act(key, { action: 'night', id: id(target) });
      }
      if (room.phase === 'blood-night') advanceBloodmoon(room, publish);
    } else if (room.phase === 'blood-dawn' || room.phase === 'blood-verdict') {
      advanceBloodmoon(room, publish);
    } else if (room.phase === 'blood-day') {
      const oracle = alive().find(key => role(key) === 'oracle');
      const found = oracle && (party.findings.get(oracle) ?? []).find(row => row.vampire && party.alive.has([...party.roles.keys()].find(key => id(key) === row.id)));
      if (found) { revealed = oracle; named = [...party.roles.keys()].find(key => id(key) === found.id); } else named = undefined;
      advanceBloodmoon(room, publish);
    } else if (room.phase === 'blood-vote') {
      const living = alive();
      const villagers = living.filter(key => role(key) !== 'vampire');
      // The day's loudest accusation lands on someone; a vampire draws suspicion twice as often as anyone else.
      const suspicion = list => pick(list.flatMap(other => role(other) === 'vampire' ? [other, other] : [other]));
      const accused = named && party.alive.has(named) ? named : suspicion(living);
      // Vampires pile on a villager under suspicion; otherwise they push the revealed Oracle or one villager.
      const blocTarget = role(accused) !== 'vampire' ? accused : revealed && party.alive.has(revealed) ? revealed : pick(villagers);
      for (const key of living) {
        let target;
        if (role(key) === 'vampire') target = blocTarget === key ? ABSTAIN : blocTarget;
        else if (named && party.alive.has(named)) target = named;
        // Most of the village follows the accusation; the rest vote their own hunch.
        else if (accused !== key && Math.random() < .6) target = accused;
        else target = suspicion(living.filter(other => other !== key));
        act(key, { action: 'vote', id: target === ABSTAIN ? ABSTAIN : id(target) });
      }
      if (room.phase === 'blood-vote') advanceBloodmoon(room, publish);
    } else break;
  }
  clearTimeout(room.deadline);
  return { village: party.winner === 'village', cycles };
}

const rows = [];
const from = Number(process.env.FROM ?? 5);
for (let size = from; size <= 30; size++) {
  let village = 0, cycles = 0, longest = 0;
  for (let n = 0; n < games; n++) {
    const result = play(size);
    village += result.village;
    cycles += result.cycles;
    longest = Math.max(longest, result.cycles);
  }
  const counts = trial ? trialRoles(size) : currentTable ? oldRoles(size) : bloodmoonRoles(size);
  // Default timers, every phase run to the end, plus about 10 s for each host-advanced dawn and verdict.
  const perCycle = bloodmoonTimes.night + bloodmoonTimes.day + bloodmoonTimes.vote + 20;
  const minutes = cycles / games * perCycle / 60 + bloodmoonTimes.roles / 60;
  rows.push({ size, vampires: counts.vampire, oracles: counts.oracle, wardens: counts.warden,
    village: (100 * village / games).toFixed(1) + '%', cycles: (cycles / games).toFixed(1), longest, minutes: minutes.toFixed(0) });
}
console.table(rows);
