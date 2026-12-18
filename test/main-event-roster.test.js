// Turnbuckle Tussle · Main Event roster (stage 1, Hall of Fame 17 December 2026): 38 wrestlers with the full move set,
// unique names, pending Contenders never offered, the house unlock track, the tuned numbers, and a seeded balance check.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ROSTER as SHOWSTOPPER_CARDS} from '../public/slam-deck-roster.js';
import {BASICS, CLASSES, FINISHER_FLOOR, MOVE_SLOTS, NEW_HOUSE, POWER, UNLOCK_ORDER, UNLOCK_TRACK, WRESTLERS, entitlement,
  matchUnlocks, moveDamage, offeredWrestlers, sanitiseHouse, wrestlerById} from '../main-event-roster.js';
import {RULES, TIMING} from '../main-event-game.js';
import {runRow} from '../scripts/main-event-sim.mjs';

test('38 wrestlers: the 20 Showstoppers keep their Turnbuckle Tussle ids, names and stats; 12 Contenders are pending; 6 Hall of Famers', () => {
  assert.equal(WRESTLERS.length, 38);
  const showstoppers = WRESTLERS.filter(item => item.set === 'showstoppers');
  const contenders = WRESTLERS.filter(item => item.set === 'contenders');
  assert.equal(showstoppers.length, 20);
  assert.equal(contenders.length, 12);
  for (const card of SHOWSTOPPER_CARDS) {
    const item = wrestlerById.get(card.id);
    assert.ok(item, card.id);
    assert.equal(item.name, card.name);
    assert.deepEqual({...item.stats}, {...card.stats});
    assert.equal(item.clearance, 'existing');
  }
  for (const item of contenders) {
    assert.equal(item.clearance, 'pending', item.id);
    assert.ok(item.nickname && item.style, item.id);
  }
  assert.equal(new Set(WRESTLERS.map(item => item.id)).size, 38);
  assert.equal(new Set(WRESTLERS.map(item => item.name)).size, 38);
  // The Hall of Fame: cleared, a small step up (five stats add to 365 where everyone else adds to 350), no extra HP.
  const legends = WRESTLERS.filter(item => item.set === 'hall-of-fame');
  assert.equal(legends.length, 6);
  for (const item of WRESTLERS) {
    const total = Object.values(item.stats).reduce((sum, value) => sum + value, 0);
    assert.equal(total, item.set === 'hall-of-fame' ? 365 : 350, item.id);
  }
  for (const item of legends) assert.equal(item.clearance, 'checked', item.id);
});

test('every wrestler has two basics, two specials, a Signature and a Finisher, with unique names', () => {
  const unique = new Map();
  const basicNames = new Set(Object.values(BASICS).map(item => item.name));
  for (const item of WRESTLERS) {
    assert.deepEqual(item.moves.map(move => move.id), [...MOVE_SLOTS], item.id);
    assert.deepEqual(item.moves.map(move => move.tier), ['basic', 'basic', 'special', 'special', 'signature', 'finisher']);
    assert.notEqual(item.moves[0].name, item.moves[1].name, item.id + ' brings two different basics');
    for (const move of item.moves) {
      assert.ok(Object.hasOwn(CLASSES, move.cls), item.id + ' ' + move.name);
      assert.ok(move.name.trim().length > 2);
      if (move.tier === 'basic') {
        assert.ok(basicNames.has(move.name));
        assert.equal(move.cls, 'strike');
      } else {
        assert.equal(unique.has(move.name), false, `${move.name} is used by ${unique.get(move.name)} and ${item.id}`);
        unique.set(move.name, item.id);
      }
      const power = move.tier === 'special' ? POWER.special[move.cls] : move.tier === 'basic' ? move.power : POWER[move.tier];
      assert.equal(move.power, power);
    }
    assert.equal(new Set(item.moves.filter(move => move.tier === 'special').map(move => move.cls)).size, 2, item.id + ' specials differ in class');
  }
  assert.equal(unique.size, 38 * 4);
});

test('damage follows the formula and the brief’s printed numbers', () => {
  for (const item of WRESTLERS) for (const move of item.moves) {
    const damage = moveDamage(item.id, move.id);
    const range = {basic:[6, 15], special:[13, 24], signature:[21, 28], finisher:[FINISHER_FLOOR, 39]}[move.tier];
    assert.ok(damage >= range[0] && damage <= range[1], `${item.id} ${move.name} ${damage}`);
  }
  // The brief's Contender table, damage for that wrestler (basics, specials, Signature, Finisher).
  const brief = {
    'rosa-valdera':[10, 9, 24, 16, 23, 39], 'dayo-adeyemi':[13, 15, 19, 18, 28, 38], 'hana-mori':[11, 12, 16, 22, 25, 37],
    'callum-reid':[13, 14, 19, 19, 27, 38], 'priya-shah':[11, 10, 16, 23, 24, 38], 'tomasz-nowak':[14, 14, 20, 18, 28, 39],
    'jada-brooks':[14, 13, 18, 19, 27, 37], 'mateo-rios':[10, 9, 24, 16, 23, 39], 'grace-lind':[11, 12, 18, 21, 25, 37],
    'samir-haddad':[11, 12, 19, 20, 26, 38], 'ika-fale':[14, 15, 19, 19, 28, 38], 'bernie-marsh':[11, 13, 19, 19, 26, 38],
  };
  for (const [id, numbers] of Object.entries(brief)) assert.deepEqual(MOVE_SLOTS.map(slot => moveDamage(id, slot)), numbers, id);
});

test('original names only: the two names that echoed real wrestling moves were changed', () => {
  const names = WRESTLERS.flatMap(item => item.moves.map(move => move.name));
  assert.equal(names.includes('Shell Shock'), false);
  assert.equal(names.some(name => /old school/i.test(name)), false);
  assert.ok(names.includes('Tortoise Topple'));
  assert.ok(names.includes('Vintage Suplex'));
});

test('pending wrestlers are never offered; the house is checked and the unlock track adds choices only', () => {
  const everything = {matches:20, unlocked:WRESTLERS.map(item => item.id)};
  const offered = offeredWrestlers(everything);
  assert.equal(offered.length, 26, '20 Showstoppers and 6 Hall of Famers');
  assert.ok(offered.every(id => wrestlerById.get(id).clearance !== 'pending'));
  assert.equal(offeredWrestlers(everything, {includePending:true}).length, 38);
  assert.deepEqual(offeredWrestlers(null), [...NEW_HOUSE.showstoppers]);
  // A new house: 12 wrestlers (8 offered while the Contenders are pending), enough for 8 players.
  assert.equal(sanitiseHouse(null).unlocked.length, 12);
  // A claim beyond the track for its match count, or unknown ids, is cut back; the new-house set is always there.
  const claimed = sanitiseHouse({matches:1, unlocked:['sir-scone', 'made-up', ...WRESTLERS.map(item => item.id)], rares:[{id:'sir-scone', rarity:'prism'}, {id:'dot-dynamo', rarity:'gold'}]});
  assert.equal(claimed.unlocked.length, 15);
  assert.equal(claimed.unlocked.includes('sir-scone'), false);
  assert.deepEqual(claimed.rares, []);
  assert.deepEqual(sanitiseHouse({matches:'lots', unlocked:'all'}).matches, 0);
  for (const step of UNLOCK_TRACK) {
    const allowed = entitlement(step.matches);
    assert.equal(allowed.wrestlers.length, step.showstoppers + step.contenders + step.hallOfFame);
  }
  assert.equal(entitlement(20).wrestlers.length, 38);
  // The Hall of Fame opens from 5 matches: two at 5, four at 10, all six at 20.
  assert.deepEqual(UNLOCK_TRACK.map(step => step.hallOfFame), [0, 0, 0, 2, 4, 6]);
  assert.equal(entitlement(4).wrestlers.some(id => wrestlerById.get(id).set === 'hall-of-fame'), false);
  assert.deepEqual(UNLOCK_ORDER.showstoppers.slice(0, 8), [...NEW_HOUSE.showstoppers]);
  const after = matchUnlocks(null, [{id:'dot-dynamo', rarity:'prism'}, {id:'granite-gran', rarity:'standard'}]);
  assert.equal(after.house.matches, 1);
  assert.deepEqual(after.newlyUnlocked, ['neon-nightjar', 'hailstorm-hattie', 'hana-mori']);
  assert.deepEqual(after.newRares, [{id:'dot-dynamo', rarity:'prism'}]);
  const third = matchUnlocks({matches:2, unlocked:entitlement(2).wrestlers});
  assert.deepEqual(third.newExtras, ['entrance-flourishes']);
});

test('tuned numbers stay inside their ranges', () => {
  assert.deepEqual({...RULES.hp}, {2:100, 3:150, 4:200, 5:170, 6:130, 7:120, 8:110});
  assert.deepEqual({...RULES.tagHp}, {2:100, 3:70, 4:50});
  assert.deepEqual({...RULES.pairsHp}, {3:100, 4:80});
  assert.deepEqual({...RULES.rarityBonus}, {standard:0, foil:5, prism:10});
  assert.deepEqual({...RULES.rarityOdds}, {standard:80, foil:17, prism:3});
  assert.equal(RULES.momentumMax, 5);
  assert.equal(RULES.signatureCost, 3);
  assert.equal(RULES.finisherThreshold, 35);
  assert.equal(RULES.grappleShare, 0.85);
  assert.equal(RULES.finalBellLaps, 16);
  assert.deepEqual({special:{...POWER.special}, signature:POWER.signature, finisher:POWER.finisher},
    {special:{strike:13, grapple:16, aerial:20}, signature:24, finisher:35});
  assert.equal(TIMING.standard.turn, 15);
  assert.equal(TIMING.relaxed.turn, 25);
  // The rare edge is never more than one basic hit.
  assert.ok(RULES.rarityBonus.prism <= Math.min(...WRESTLERS.map(item => Math.max(moveDamage(item.id, 'basic-1'), moveDamage(item.id, 'basic-2')))) + 4);
});

test('seeded balance check: match length, wrestler spread, turn order and rarity stay near their targets', () => {
  // A few seconds of play. Fixed seeds, so the numbers are repeatable; the bounds are wide enough for the small
  // sample and narrow enough to catch a real drift (the full run is scripts/main-event-sim.mjs).
  const four = runRow({label:'four', players:4, matches:500, seed:2026});
  assert.ok(four.turns.mean >= 32 && four.turns.mean <= 56, 'a 4-player match lasts 8 to 14 minutes at 15 s a turn: ' + four.turns.mean);
  assert.ok(four.finalBell < 0.1, 'the Final Bell is a backstop, not the usual ending');
  for (const item of four.byWrestler) assert.ok(item.relative <= 1.8 && item.relative >= 0.4, `${item.name} ${item.relative.toFixed(2)}`);
  const mixed = runRow({label:'mixed', players:4, mixed:true, matches:400, seed:2027});
  for (const item of mixed.byPosition) assert.ok(item.relative <= 1.45 && item.relative >= 0.65, `${item.name} ${item.relative.toFixed(2)}`);
  const pack = runRow({label:'pack', players:4, selection:'pack', mixed:true, matches:400, seed:2028});
  const standard = pack.byRarity.find(item => item.name === 'standard');
  assert.ok(standard.relative >= 0.9 && standard.relative <= 1.05, 'rare cards help a little but do not decide matches');
});
