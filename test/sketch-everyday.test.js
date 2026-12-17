import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseSketchPrompt, sketchPrompts, normaliseSketchGuess} from '../sketch-prompts.js';
import {textSafetyIssue} from '../content-safety.js';

test('Everyday drawings have distinct, short, family-safe answers and stable IDs', () => {
  const added = sketchPrompts.filter(row=>row.id.startsWith('everyday-'));
  assert.equal(added.length,65);
  const guesses = new Map();
  for (const {answer,aliases,id} of sketchPrompts) {
    for (const guess of [answer,...aliases]) {
      const key = normaliseSketchGuess(guess);
      if (id.startsWith('everyday-')) {
        assert.ok(key && guess.length<=32 && !textSafetyIssue(guess),guess);
        assert.ok(!guesses.has(key),guess+' overlaps '+guesses.get(key));
      }
      guesses.set(key,id);
    }
  }
  assert.equal(new Set(sketchPrompts.map(p=>p.id)).size,sketchPrompts.length);
  assert.equal(new Set(sketchPrompts.map(p=>p.historyId)).size,sketchPrompts.length);
  assert.equal(guesses.get(normaliseSketchGuess('The DONUT!')), 'everyday-doughnut');
  assert.equal(guesses.get(normaliseSketchGuess('a snow plow')), 'everyday-snowplough');
});

test('When all drawing prompts have been seen, later sightings supersede older IDs and hashes', () => {
  for (const level of ['easy','standard','challenge','mixed']) {
    const pool = sketchPrompts.filter(p=>level==='mixed'||p.difficulty===level);
    assert.ok(pool.length>=200);
    const seen = new Set(pool.map(p=>p.historyId));
    seen.add('sketch:'+pool[0].id);
    assert.equal(chooseSketchPrompt(seen,level),pool[1]);
    seen.delete(pool[2].historyId);
    assert.equal(chooseSketchPrompt(seen,level),pool[2]);
  }
});
