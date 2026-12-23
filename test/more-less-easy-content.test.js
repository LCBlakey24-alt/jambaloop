import {comparisonSource} from '../confirmed-sources.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {comparisons} from '../more-less-bank.js';
import {comparisonsEasyNovember29} from '../more-less-pack-easy-2026-11-29.js';
import {startMoreLess, advanceMoreLess, publicMoreLess} from '../more-less.js';
import {questionHistoryId} from '../public/question-history.js';

// Independent editorial answer key: a reversed direction or incorrect numeric
// transcription must fail even though the game can still calculate a winner.
const approved = [
  ['team-size-football-basketball', [11,5], 'Football'],
  ['tennis-singles-doubles-players', [2,4], 'Singles'],
  ['basketball-free-throw-long-shot-points', [3,1], 'Shot from beyond the arc'],
  ['race-distance-marathon-sprint', [100,42195], '100-metre sprint'],
  ['animal-legs-bee-spider', [8,6], 'Spider'],
  ['animal-appendages-octopus-squid', [8,10], 'Octopus'],
  ['insect-flight-wings-butterfly-housefly', [4,2], 'Butterfly'],
  ['board-squares-chess-noughts-and-crosses', [9,64], 'Noughts and crosses'],
  ['game-pieces-cards-dominoes', [52,28], 'Playing cards, without Jokers'],
  ['calendar-february-april', [28,30], 'February'],
  ['music-guitar-violin-strings', [6,4], 'Standard acoustic guitar'],
  ['road-sign-stop-give-way-sides', [3,8], 'Give Way sign'],
  ['landmark-eiffel-elizabeth-height', [330,96], 'Eiffel Tower'],
  ['country-area-australia-uk', [244000,7690000], 'United Kingdom'],
  ['ocean-area-pacific-atlantic', [166000000,82000000], 'Pacific Ocean'],
  ['flag-stars-usa-china', [5,50], 'China'],
  ['space-width-earth-moon', [12756,3475], 'Earth'],
  ['water-boiling-freezing-temperature', [0,100], 'Freezing'],
  ['history-titanic-moon-landing', [1912,1969], 'The Titanic sank'],
  ['film-release-snow-white-frozen', [1937,2013], 'Snow White and the Seven Dwarfs'],
  ['coin-sides-pound-twenty-pence', [12,7], 'The £1 coin introduced in 2017'],
  ['teeth-milk-adult', [32,20], 'Adult teeth, including wisdom teeth'],
  ['piano-white-black-keys', [52,36], 'White keys'],
  ['space-distance-moon-sun', [384400,149600000], 'The Moon'],
];

test('the reviewed Easy pack has broad topics, both levels and per-answer provenance', () => {
  assert.equal(comparisonsEasyNovember29.length, 24);
  assert.equal(new Set(comparisonsEasyNovember29.map(row => row.id)).size, 24);
  assert.deepEqual([1,2].map(level => comparisonsEasyNovember29.filter(row => row.difficulty === level).length), [12,12]);
  assert.deepEqual(['less','more'].map(direction => comparisonsEasyNovember29.filter(row => row.direction === direction).length), [12,12]);
  assert.ok(new Set(comparisonsEasyNovember29.map(row => row.topic)).size >= 9);
  for (const question of comparisonsEasyNovember29) {
    assert.equal(comparisons.filter(row => row.id === question.id).length, 1, question.id);
    assert.equal(question.reviewedOn, '2026-11-29', question.id);
    assert.ok(question.evidence.length >= 50 && question.topic, question.id);
    assert.ok([question.source].flat().every(url => new URL(url).protocol === 'https:'), question.id);
  }
});

test('all 24 Easy answers reach their reviewed reveal through the real selector', () => {
  for (const [id, values, winner] of approved) {
    const question = comparisonsEasyNovember29.find(row => row.id === id);
    assert.ok(question, id);
    assert.deepEqual(question.options.map(option => option.value), values, id);
    const room = {mode:'moreless', moreLessStyle:'points', moreLessDifficulty:'easy', phase:'lobby', index:0, count:3, game:1,
      seen:new Set(comparisons.filter(row => row.id !== id).map(row => questionHistoryId('moreless:'+row.id))),
      players:new Map([['a',{score:0,wins:0}]]), lastSeen:new Map([['a',Date.now()]]), liveConnections:new Map()};
    startMoreLess(room, () => {});
    const voting = publicMoreLess(room, 'a');
    assert.equal(voting.id, id);
    for (const field of ['values','correct','source','evidence','topic']) assert.equal(voting[field], undefined, `${id}: ${field}`);
    advanceMoreLess(room, () => {});
    const reveal = publicMoreLess(room, 'a');
    assert.equal(reveal.options[reveal.correct], winner, id);
    assert.deepEqual(reveal.source, comparisonSource(id), id);
    assert.equal(reveal.unit, question.unit, id);
    assert.equal(reveal.values[reveal.correct], question.options.find(option => option.label === winner).value, id);
  }
});

test('the two specialist comparisons retain their IDs in Medium, outside the Easy pool', () => {
  assert.equal(comparisons.find(row => row.id === 'planet-orbit-earth-venus').difficulty, 3);
  assert.equal(comparisons.find(row => row.id === 'osaka-expo-venus-orbit-days').difficulty, 4);
});
