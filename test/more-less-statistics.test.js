import {comparisonSource} from '../confirmed-sources.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {comparisons} from '../more-less-bank.js';
import {comparisonsDecember18 as facts} from '../more-less-statistics-2026-12-18.js';
import {startMoreLess, publicMoreLess, voteMoreLess} from '../more-less.js';
import {questionHistoryId} from '../public/question-history.js';

// Independently checked against the publisher tables. A switched direction,
// shuffled option or round-off error must not silently change the answer.
const answers = new Map([
  ['wdi-population-2024-aus-npl', 'Nepal'],
  ['wdi-population-2024-mex-jpn', 'Japan'],
  ['wdi-population-2024-can-arg', 'Argentina'],
  ['wdi-population-2024-bra-nga', 'Brazil'],
  ['wdi-population-2024-nzl-irl', 'New Zealand'],
  ['wdi-population-2024-dnk-sgp', 'Singapore'],
  ['wdi-population-2024-swe-grc', 'Greece'],
  ['wdi-population-2024-gbr-tha', 'Thailand'],
  ['wdi-land-2024-nzl-gbr', 'New Zealand'],
  ['wdi-land-2024-bra-aus', 'Australia'],
  ['wdi-land-2024-ita-pol', 'Poland'],
  ['wdi-land-2024-chl-tur', 'Chile'],
  ['wdi-forest-2024-gbr-irl', 'Ireland'],
  ['wdi-forest-2024-can-nzl', 'Canada'],
  ['wdi-forest-2024-swe-fin', 'Finland'],
  ['wdi-forest-2024-kor-jpn', 'South Korea'],
  ['wdi-urban-2024-can-bra', 'Brazil'],
  ['wdi-urban-2024-fra-usa', 'France'],
  ['wdi-life-2024-usa-gbr', 'United States'],
  ['wdi-life-2024-jpn-nor', 'Japan'],
  ['wdi-seniors-2024-deu-swe', 'Sweden'],
  ['wdi-children-2024-fra-can', 'France'],
  ['wdi-mobile-2024-gbr-ita', 'United Kingdom'],
  ['wdi-mobile-2024-nor-irl', 'Ireland'],
  ['wdi-grain-2024-esp-gbr', 'Spain'],
  ['wdi-grain-2024-fra-aus', 'Australia'],
  ['alva-2025-tower-science', 'Tower of London'],
  ['alva-2025-kew-edinburgh', 'Edinburgh Castle'],
  ['alva-2025-zoo-tate', 'London Zoo'],
  ['alva-2025-windsor-stonehenge', 'Stonehenge'],
  ['alva-2025-titanic-bridge', 'Titanic Belfast'],
  ['alva-2025-pauls-library', 'British Library'],
  ['f1-2025-hamilton-antonelli', 'Lewis Hamilton'],
  ['f1-2025-alonso-sainz', 'Fernando Alonso'],
  ['f1-2025-bearman-lawson', 'Oliver Bearman'],
  ['f1-2025-verstappen-piastri', 'Oscar Piastri']
]);

test('the statistics pack is close, dated, attributed and balanced between both levels and both directions', () => {
  assert.equal(facts.length, answers.size);
  assert.equal(new Set(facts.map(row => row.regularTopic)).size, 10);
  for (const level of [3, 4]) for (const direction of ['more', 'less']) {
    assert.equal(facts.filter(q => q.difficulty === level && q.direction === direction).length, 9);
  }
  for (const q of facts) {
    assert.ok(answers.has(q.id), q.id);
    const year = q.asOf.slice(0,4);
    assert.equal(q.asOf, year + '-12-31', q.id);
    assert.equal(year, q.indicator ? '2024' : '2025', q.id);
    assert.ok(q.prompt.includes(year), q.id);
    assert.equal(q.status, 'verified');
    assert.equal(q.verifiedOn, '2026-12-18');
    assert.ok(q.evidence.includes(year) && q.options.every(o => q.evidence.includes(o.label)), q.id);
    const url = new URL(q.source);
    if (q.indicator) {
      assert.equal(url.hostname, 'api.worldbank.org');
      assert.ok(url.pathname.endsWith('/' + q.indicator));
      assert.equal(url.searchParams.get('date'), year);
    } else assert.equal(url.hostname, q.regularTopic === 'racing' ? 'www.formula1.com' : 'www.alva.org.uk');
    const [low, high] = q.options.map(o => o.value).sort((a, b) => a - b);
    assert.ok(low > 0 && low < high && high <= low * 1.15, q.id);
  }
});

test('each new fact reaches Regular, keeps values private during voting and awards only the correct choice', () => {
  for (const [id, answer] of answers) {
    const players = new Map(['a', 'b'].map(key => [key, {score: 0, wins: 0}]));
    const room = {
      mode: 'moreless', moreLessStyle: 'points', moreLessDifficulty: 'regular', index: 0, count: 3, game: 1,
      players, lastSeen: new Map(), liveConnections: new Map([...players.keys()].map(key => [key, {destroyed: false, writableEnded: false}])),
      seen: new Set(comparisons.filter(q => q.id !== id).map(q => questionHistoryId('moreless:' + q.id)))
    };
    const publish = () => {};
    startMoreLess(room, publish);
    const vote = publicMoreLess(room, 'a');
    assert.equal(vote.id, id);
    for (const key of ['values', 'correct', 'source', 'evidence', 'indicator']) assert.equal(vote[key], undefined);
    const option = vote.options.indexOf(answer);
    assert.ok(option >= 0, id);
    const submit = (key, option) => voteMoreLess(room, key, {action: 'vote', game: 1, index: 0, option}, publish);
    assert.deepEqual(submit('a', option), [204]);
    assert.equal(publicMoreLess(room, 'b').ownVote, undefined);
    assert.equal(publicMoreLess(room, 'b').values, undefined);
    assert.deepEqual(submit('b', 1 - option), [204]);
    const reveal = publicMoreLess(room, 'a');
    assert.equal(reveal.options[reveal.correct], answer, id);
    assert.deepEqual(reveal.source, comparisonSource(id));
    assert.deepEqual([...players.values()].map(p => p.score), [100, 0]);
  }
});
