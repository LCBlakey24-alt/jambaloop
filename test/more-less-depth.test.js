import test from 'node:test';
import assert from 'node:assert/strict';
import {comparisons} from '../more-less-bank.js';
import {comparisonsDecember06} from '../more-less-depth-2026-12-06.js';
import {moreLessLevels} from '../public/more-less-settings.js';
import {startMoreLess, advanceMoreLess, publicMoreLess} from '../more-less.js';
import {questionHistoryId} from '../public/question-history.js';

const tier = level => level <= 2 ? 'easy' : level <= 4 ? 'medium' : 'hard';

test('More or Less keeps at least 100 comparisons in each of Easy, Medium and Hard', () => {
  assert.ok(comparisons.length >= 300, `only ${comparisons.length} comparisons`);
  for (const difficulty of ['easy', 'medium', 'hard']) {
    const levels = moreLessLevels(difficulty);
    const count = comparisons.filter(row => levels.includes(row.difficulty)).length;
    assert.ok(count >= 100, `${difficulty} has only ${count}`);
  }
});

test('the bank has unique ids, no repeated pair of answers for the same question, and sourced https rows', () => {
  assert.equal(new Set(comparisons.map(row => row.id)).size, comparisons.length);
  const pairs = new Set();
  for (const row of comparisons) {
    const key = [row.prompt.trim().toLowerCase(), ...row.options.map(option => option.label.trim().toLowerCase()).sort()].join('|');
    assert.ok(!pairs.has(key), `near-duplicate: ${row.id}`);
    pairs.add(key);
    assert.ok([row.source].flat().every(url => new URL(url).protocol === 'https:'), row.id);
  }
});

test('the 6 December pack records evidence, scope for dated figures and exact derivations', () => {
  assert.ok(comparisonsDecember06.length >= 230);
  for (const row of comparisonsDecember06) {
    assert.equal(row.reviewedOn, '2026-12-06', row.id);
    assert.ok(row.evidence.length >= 20 && row.topic, row.id);
    assert.ok([1, 2, 3, 4, 5, 6].includes(row.difficulty), row.id);
    assert.ok(['less', 'more'].includes(row.direction), row.id);
    assert.notEqual(row.options[0].value, row.options[1].value, row.id);
    if (row.mayChange) assert.ok(row.asOf, `${row.id} may change but names no date`);
    if (row.status === 'derived') assert.ok(row.derivation, row.id);
  }
  const counts = Object.groupBy(comparisonsDecember06, row => tier(row.difficulty));
  for (const name of ['easy', 'medium', 'hard']) assert.ok(counts[name].length >= 70, name);
  assert.ok(new Set(comparisonsDecember06.map(row => row.topic)).size >= 10);
  const both = Object.groupBy(comparisonsDecember06, row => row.direction);
  assert.ok(both.less.length >= 80 && both.more.length >= 80, 'both directions are well represented');
});

// Independent answer key for a spread of the new rows: a transcription or
// direction slip must fail here even though the engine can still pick a winner.
const approved = [
  ['planet-width-jupiter-mercury', 'Jupiter'],
  ['gravity-moon-earth', 'The Moon'],
  ['team-size-netball-cricket', 'Netball team'],
  ['time-100-minutes-two-hours', '100 minutes'],
  ['pregnancy-elephant-human', 'Asian elephant'],
  ['history-gunpowder-nhs', 'The Gunpowder Plot'],
  ['planet-temperature-venus-mercury', 'Venus'],
  ['coin-weight-two-pence-ten-pence', '2p coin'],
  ['volume-litre-pint', 'One UK pint'],
  ['history-nhs-decimal', 'Decimal Day, when the UK switched to decimal money'],
  ['mass-uranus-neptune', 'Neptune'],
  ['volume-uk-us-fluid-ounce', 'UK fluid ounce'],
  ['paris-2024-total-france-gb', 'France'],
  ['peak-ben-lomond-scafell-pike', 'Ben Lomond'],
  ['element-neon-fluorine', 'Fluorine'],
  ['time-million-seconds-two-weeks', 'One million seconds'],
  ['height-liberty-elizabeth-tower', 'Elizabeth Tower (Big Ben)'],
];

test('a reviewed sample of new answers reaches the reveal through the real selector', () => {
  for (const [id, winner] of approved) {
    const question = comparisonsDecember06.find(row => row.id === id);
    assert.ok(question, id);
    const room = {mode: 'moreless', moreLessStyle: 'points', moreLessDifficulty: tier(question.difficulty), phase: 'lobby', index: 0, count: 3, game: 1,
      seen: new Set(comparisons.filter(row => row.id !== id).map(row => questionHistoryId('moreless:' + row.id))),
      players: new Map([['a', {score: 0, wins: 0}]]), lastSeen: new Map([['a', Date.now()]]), liveConnections: new Map()};
    startMoreLess(room, () => {});
    assert.equal(publicMoreLess(room, 'a').id, id);
    assert.equal(publicMoreLess(room, 'a').values, undefined);
    advanceMoreLess(room, () => {});
    const reveal = publicMoreLess(room, 'a');
    assert.equal(reveal.options[reveal.correct], winner, id);
  }
});

test('Easy never serves a harder comparison even once every Easy row has been seen', () => {
  const room = {mode: 'moreless', moreLessStyle: 'points', moreLessDifficulty: 'easy', phase: 'lobby', index: 0, count: 50, game: 1,
    seen: new Set(comparisons.map(row => questionHistoryId('moreless:' + row.id))),
    players: new Map([['a', {score: 0, wins: 0}]]), lastSeen: new Map([['a', Date.now()]]), liveConnections: new Map()};
  for (let index = 0; index < 50; index++) {
    room.index = index;
    startMoreLess(room, () => {});
    assert.ok(room.party.question.difficulty <= 2, room.party.question.id);
  }
});
