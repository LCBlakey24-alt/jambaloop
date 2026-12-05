/**
 * Relic Riot balance tables from seeded simulated games (rules original-2026-12-05).
 * Engineering evidence about the rules with one simple scripted player (scripts/relic-riot-sim.mjs),
 * not a prediction of how real people will play.
 *
 *   node scripts/relic-riot-balance.mjs [scale] [--json] [--aim=leader|weakest|any]
 *
 * `scale` multiplies the default number of games (1 = 24,000 duels, 8,000 at four players, 4,000 at eight
 * and twelve, in each battle). Characters are dealt at random, as the TV's "deal everyone at random" does.
 * The last table covers every size from 2 to 12 in both battles (2,000 games each at scale 1), so the storm
 * and the length can be checked at every table. `--aim` swaps the scripted player's targeting for every seat
 * (by default it hits the leader in a free-for-all and the weakest rival in a team battle), a rough check that
 * a result is not an artefact of one way of playing.
 */
import {CHARACTERS} from '../relic-riot-game.js';
import {simulate, SECONDS_PER_TURN} from './relic-riot-sim.mjs';

export const TABLES = Object.freeze([[2, 24000], [4, 8000], [8, 4000], [12, 4000]]);
/** Uneven Heroes v Monsters battles (one side has one more character), where the smaller side gets a head start. */
export const UNEVEN_TABLES = Object.freeze([[3, 4000], [5, 4000], [7, 4000], [9, 4000], [11, 4000]]);
/** Every table size, for the storm-and-length summary. */
export const EVERY_SIZE = Object.freeze(Array.from({length:11}, (_, index) => index + 2));
const points = (rate, even) => (rate - even) * 100;
const signed = value => (value >= 0 ? '+' : '−') + Math.abs(value).toFixed(1);

/** Every table at every size in both battles. Returns plain numbers; `print` turns them into tables. */
export function balance({scale = 1, seed = 20261205, tables = TABLES, uneven = UNEVEN_TABLES, aim} = {}) {
  const rows = [];
  const games = count => Math.max(1, Math.round(count * scale));
  for (const mode of ['ffa', 'teams']) for (const [count, number] of tables) {
    if (mode === 'teams' && count === 2) continue; // A one-against-one team battle is the same duel.
    rows.push(simulate({mode, count, games:games(number), seed, aim}));
  }
  for (const [count, number] of uneven) rows.push(simulate({mode:'teams', count, games:games(number), seed, aim}));
  return rows;
}

/** Storm share and length at every table size in both battles (the duel once). */
export function everySize({scale = 1, seed = 20261205, games = 2000, aim} = {}) {
  const rows = [];
  for (const mode of ['ffa', 'teams']) for (const count of EVERY_SIZE) {
    if (mode === 'teams' && count === 2) continue;
    rows.push(simulate({mode, count, games:Math.max(1, Math.round(games * scale)), seed, aim}));
  }
  return rows;
}

/** Points from even for whoever starts: the first seat of a duel or free-for-all, the side that moves first
 * in an even team battle, and the smaller side (which moves first) in an uneven one. */
export function starter(row) {
  if (row.mode !== 'teams') return points(row.seats[0], row.even);
  return points(row.count % 2 ? row.smallSide : row.firstSide, 0.5);
}

/** The largest distance from even, in percentage points, of characters, seats and (team battles) sides. */
export function spread(row) {
  const characters = Object.values(row.characters).filter(entry => entry.games).map(entry => Math.abs(points(entry.rate, row.even)));
  return {characters:Math.max(...characters), seats:Math.max(...row.seats.map(rate => Math.abs(points(rate, row.even)))),
    sides:row.mode === 'teams' ? Math.abs(points(row.sides.heroes, 0.5)) : null};
}

function print(rows, sizes) {
  const name = row => `${row.count === 2 ? 'Duel' : row.mode === 'teams' ? `Heroes v Monsters ${Math.ceil(row.count / 2)} v ${Math.floor(row.count / 2)}` : `Free-for-all ${row.count}`}`;
  const lines = ['# Relic Riot simulated balance', '',
    `Seeded games with one scripted player; characters dealt at random. Minutes assume ${SECONDS_PER_TURN} seconds a turn.`, '',
    '## Length and waiting', '',
    '| Table | Games | Turns (median / 90th) | Minutes (median / 90th) | Laps (median) | First player out waits, turns (median / 90th) | Storm decides |',
    '| --- | ---: | --- | --- | ---: | --- | ---: |'];
  for (const row of rows) lines.push(`| ${name(row)} | ${row.games} | ${row.turns.median} / ${row.turns.p90} | ${row.minutes.median.toFixed(1)} / ${row.minutes.p90.toFixed(1)} | ${row.laps.median} | ${row.firstOutWait.median} / ${row.firstOutWait.p90} | ${Math.round(row.stormFinishes * 100)}% |`);
  lines.push('', '## Win rate by character (points from even)', '',
    `| Character | Side | ${rows.map(name).join(' | ')} |`, `| --- | --- | ${rows.map(() => '---:').join(' | ')} |`);
  for (const item of CHARACTERS) lines.push(`| ${item.name} | ${item.side === 'heroes' ? 'Hero' : 'Monster'} | ${rows.map(row => signed(points(row.characters[item.id].rate, row.even))).join(' | ')} |`);
  lines.push(`| **Even is** | | ${rows.map(row => (row.even * 100).toFixed(1) + '%').join(' | ')} |`);
  lines.push('', '## Heroes v Monsters and seats', '',
    '| Table | Heroes win (team battle) / hero average (free-for-all) | Who starts, points from even | Seats, points from even (seat 1 plays first) |', '| --- | ---: | ---: | --- |');
  for (const row of rows) {
    const heroes = row.mode === 'teams' ? `${(row.sides.heroes * 100).toFixed(1)}%`
      : signed(CHARACTERS.filter(item => item.side === 'heroes').reduce((sum, item) => sum + points(row.characters[item.id].rate, row.even), 0) / 6) + ' pts';
    lines.push(`| ${name(row)} | ${heroes} | ${signed(starter(row))} (${row.mode !== 'teams' ? 'first seat' : row.count % 2 ? 'smaller side' : 'first side'}) | ${row.seats.map(rate => signed(points(rate, row.even))).join(' ')} |`);
  }
  lines.push('', '## Largest distance from even (points)', '', '| Table | Characters | Seats | Heroes v Monsters | Who starts |', '| --- | ---: | ---: | ---: | ---: |');
  for (const row of rows) {
    const worst = spread(row);
    lines.push(`| ${name(row)} | ${worst.characters.toFixed(1)} | ${worst.seats.toFixed(1)} | ${worst.sides === null ? '—' : worst.sides.toFixed(1)} | ${Math.abs(starter(row)).toFixed(1)} |`);
  }
  lines.push('', '## Storm and length at every table size', '',
    '| Players | Battle | Games | Storm decides | Minutes (median / 90th) | First player out waits, turns (median / 90th) |', '| ---: | --- | ---: | ---: | --- | --- |');
  for (const row of sizes) lines.push(`| ${row.count} | ${row.count === 2 ? 'Duel' : row.mode === 'teams' ? `Heroes v Monsters ${Math.ceil(row.count / 2)} v ${Math.floor(row.count / 2)}` : 'Free-for-all'} | ${row.games} | ${Math.round(row.stormFinishes * 100)}% | ${row.minutes.median.toFixed(1)} / ${row.minutes.p90.toFixed(1)} | ${row.firstOutWait.median} / ${row.firstOutWait.p90} |`);
  return lines.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const scale = Number(process.argv.find(arg => /^\d+(\.\d+)?$/.test(arg)) ?? 1);
  if (!(scale > 0 && scale <= 10)) throw new Error('Choose a scale between 0 and 10.');
  const aim = process.argv.find(arg => arg.startsWith('--aim='))?.slice(6);
  if (aim !== undefined && !['leader', 'weakest', 'any'].includes(aim)) throw new Error('--aim must be leader, weakest or any.');
  const rows = balance({scale, aim}), sizes = everySize({scale, aim});
  console.log(process.argv.includes('--json') ? JSON.stringify({rows, sizes}, null, 2) : print(rows, sizes));
}
