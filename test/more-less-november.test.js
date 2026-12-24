import {comparisonSource} from '../confirmed-sources.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { comparisons, restedComparisons } from '../more-less-bank.js';
import { comparisonsNovember29 } from '../more-less-pack-2026-11-29.js';
import { startMoreLess, publicMoreLess, advanceMoreLess } from '../more-less.js';
import { questionHistoryId } from '../public/question-history.js';

test('the new paired measurements reach the game without revealing values before the vote closes', () => {
  const expected = [
    'Wheat Field with Cypresses', 'The Horse Fair', 'Paris 2024', 'EURO 2016', 'Oscar Piastri',
    'Ireland', 'One full spin on its axis', 'Length of her hand', 'Average crown spread', 'Expo 2025 Osaka'
  ];
  assert.equal(comparisonsNovember29.length, expected.length);
  for (const [index, question] of comparisonsNovember29.entries()) {
    assert.equal(question.reviewedOn, '2026-11-29');
    assert.ok(question.evidence && question.unit && question.source);
    // Rested on 24 December 2026: their figures could not be opened again.
    if (restedComparisons.includes(question.id)) { assert.ok(!comparisons.includes(question), question.id); continue; }
    const moreLessDifficulty = question.difficulty <= 2 ? 'easy' : question.difficulty <= 4 ? 'medium' : 'hard';
    const room = {mode:'moreless', moreLessStyle:'points', moreLessDifficulty, phase:'lobby', index:0, count:3, game:1,
      seen:new Set(comparisons.filter(row => row.id !== question.id).map(row => questionHistoryId('moreless:'+row.id))),
      players:new Map([['a', {score:0,wins:0}]]), lastSeen:new Map([['a',Date.now()]]), liveConnections:new Map()};
    startMoreLess(room, () => {});
    const voting = publicMoreLess(room, 'a');
    assert.equal(voting.id, question.id);
    assert.equal(voting.values, undefined);
    assert.equal(voting.correct, undefined);
    assert.equal(voting.source, undefined);
    advanceMoreLess(room, () => {});
    const reveal = publicMoreLess(room, 'a');
    assert.equal(reveal.options[reveal.correct], expected[index], question.id);
    assert.deepEqual(reveal.source, comparisonSource(question.id));
  }
});
