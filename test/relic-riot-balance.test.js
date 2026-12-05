// A fast, pinned look at Relic Riot balance (rules original-2026-12-05). The full tables come from
// `node scripts/relic-riot-balance.mjs` (thousands of games); this runs a small fixed seed set so a deck typo or a
// rule change that tips the game shows up in the ordinary test run. Seeded simulations with one scripted player
// are engineering evidence about the rules, not predictions of real players.
import assert from 'node:assert/strict';
import test from 'node:test';
import {balance, spread, starter, TABLES, UNEVEN_TABLES} from '../scripts/relic-riot-balance.mjs';
import {CHARACTERS, createDeck} from '../relic-riot-game.js';

const SCALE = 0.06, SEED = 20261205;
const name = row => `${row.mode} ${row.count}`;

test('every character has a 24-card deck: 18 shared icon cards and 6 of their own named cards', () => {
  for (const item of CHARACTERS) {
    assert.equal(createDeck(item.id).length, 24, item.name);
    assert.equal(Object.values(item.mix).reduce((sum, copies) => sum + copies, 0), 18, item.name);
    assert.equal(item.own.length, 3, item.name);
    assert.equal(item.own.reduce((sum, card) => sum + card.copies, 0), 6, item.name);
  }
});

test('a small fixed seed set stays close to even for characters, sides and whoever starts', () => {
  const rows = balance({scale:SCALE, seed:SEED});
  assert.equal(rows.length, TABLES.length * 2 - 1 + UNEVEN_TABLES.length);
  assert.deepEqual(balance({scale:0.01, seed:SEED}), balance({scale:0.01, seed:SEED}), 'the same seeds give the same games');
  for (const row of rows) {
    const worst = spread(row);
    // Small samples are noisy, so these bounds are wider than the full-run targets (about ±4 for characters,
    // ±3 for sides and seats). A broken deck or rule is far outside them.
    if (row.mode === 'ffa') assert.ok(worst.characters <= (row.count === 2 ? 12 : 9), `${name(row)} characters ${worst.characters.toFixed(1)}`);
    assert.ok(Math.abs(starter(row)) <= 9, `${name(row)} whoever starts ${starter(row).toFixed(1)}`);
    if (row.mode === 'teams') assert.ok(worst.sides <= 8, `${name(row)} Heroes v Monsters ${worst.sides.toFixed(1)}`);
    assert.ok(row.turns.p90 <= 70, `${name(row)} every game ends in reasonable time`);
  }
});
