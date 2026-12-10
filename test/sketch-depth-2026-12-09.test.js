import assert from 'node:assert/strict';
import test from 'node:test';
import {sketchPrompts, normaliseSketchGuess, chooseSketchPrompt} from '../sketch-prompts.js';
import {sketchDepthObjects, sketchDepthScenes} from '../sketch-depth-2026-12-09.js';
import {textSafetyIssue} from '../content-safety.js';
import {factsCheckedOn} from '../public/content-date.js';

const count = (difficulty, authored = false) => sketchPrompts
  .filter(row => row.difficulty === difficulty && (!authored || row.category !== 'Silly scenes')).length;

// Before 9 December 2026: Medium 104 (24 written by hand), Hard 181 (21 written by hand).
test('Sketch Sprint keeps its Medium and Hard depth, and a floor on hand-written prompts', () => {
  assert.ok(sketchPrompts.length >= 576, `${sketchPrompts.length} prompts`);
  assert.ok(count('easy') >= 167, `easy ${count('easy')}`);
  assert.ok(count('standard') >= 168, `standard ${count('standard')}`);
  assert.ok(count('challenge') >= 241, `challenge ${count('challenge')}`);
  assert.ok(count('standard', true) >= 88, `hand-written standard ${count('standard', true)}`);
  assert.ok(count('challenge', true) >= 81, `hand-written challenge ${count('challenge', true)}`);
  assert.ok(sketchDepthObjects.length >= 64 && sketchDepthScenes.length >= 60);
});

test('every 9 December prompt is served as written, after all earlier prompts', () => {
  const size = sketchDepthObjects.length + sketchDepthScenes.length;
  const live = sketchPrompts.filter(row => row.id.startsWith('depth9-'));
  assert.equal(live.length, size);
  assert.deepEqual(sketchPrompts.slice(452, 452 + size), live, 'the pack keeps its original position after all 452 earlier prompts');
  assert.deepEqual(live.map(row => [row.difficulty, row.category, row.answer, ...row.aliases]), [
    ...sketchDepthObjects.map(row => ['standard', 'Objects & places', ...row]),
    ...sketchDepthScenes.map(([category, ...row]) => ['challenge', category, ...row]),
  ]);
  for (const row of live) assert.match(row.id, /^depth9-[a-z0-9]+(?:-[a-z0-9]+)*$/, row.id);
  // Earlier ids are part of saved no-repeat history.
  assert.equal(sketchPrompts.find(row => row.answer === 'bicycle').id, 'object-0');
  assert.equal(sketchPrompts.find(row => row.answer === 'giraffe riding a bicycle').id, 'scene-0-0');
  assert.equal(sketchPrompts.find(row => row.answer === 'llama wearing a superhero cape').id, 'scene-19-11');
});

test('the new prompts are short, family-safe and labelled with an honest hint', () => {
  const categories = new Set(['Sayings', 'Games & stunts', 'Stories & wonders']);
  for (const [category] of sketchDepthScenes) assert.ok(categories.has(category), category);
  for (const category of categories) assert.ok(sketchDepthScenes.filter(row => row[0] === category).length >= 12, category);
  for (const row of [...sketchDepthObjects, ...sketchDepthScenes.map(([, ...rest]) => rest)]) {
    const [answer, ...aliases] = row;
    assert.ok(answer.length >= 4 && answer.length <= 32, answer);
    assert.ok(answer.split(/\s+/).length <= 7, answer);
    assert.equal(answer, answer.trim());
    for (const guess of row) {
      assert.ok(!textSafetyIssue(guess), guess);
      assert.ok(guess.length <= 90, 'a phone guess is at most 90 characters: ' + guess);
      assert.ok(normaliseSketchGuess(guess), guess);
    }
    const own = row.map(normaliseSketchGuess);
    assert.equal(new Set(own).size, own.length, 'Redundant drawing alias: ' + answer);
    assert.ok(aliases.length <= 6, answer);
  }
});

test('no accepted guess belongs to two drawings, and a new drawing is never a reworded old one', () => {
  const accepted = new Map();
  for (const row of sketchPrompts) for (const guess of [row.answer, ...row.aliases]) {
    const key = normaliseSketchGuess(guess);
    assert.ok(!accepted.has(key) || accepted.get(key) === row.id, 'Ambiguous drawing guess: ' + guess);
    accepted.set(key, row.id);
  }
  assert.equal(new Set(sketchPrompts.map(row => row.historyId)).size, sketchPrompts.length);
  // A typed guess with different spacing, case, punctuation or a leading article still counts.
  const find = answer => sketchPrompts.find(row => row.answer === answer);
  const accepts = (row, guess) => [row.answer, ...row.aliases].map(normaliseSketchGuess).includes(normaliseSketchGuess(guess));
  assert.ok(accepts(find('the elephant in the room'), 'Elephant in the room!'));
  assert.ok(accepts(find('bird’s nest'), "A bird's nest"));
  assert.ok(accepts(find('hang-glider'), 'Hang glider'));
  assert.ok(accepts(find('pumpkin lantern'), 'jack-o’-lantern'));
  assert.ok(!accepts(find('human pyramid'), 'pyramid'), 'the plain pyramid is its own Medium drawing');
});

test('a group that has drawn every earlier Medium or Hard prompt is given the new ones', () => {
  for (const difficulty of ['standard', 'challenge']) {
    const fresh = sketchPrompts.filter(row => row.id.startsWith('depth9-') && row.difficulty === difficulty);
    const seen = new Set(sketchPrompts.filter(row => !row.id.startsWith('depth9-')).map(row => row.historyId));
    for (const expected of fresh) {
      const chosen = chooseSketchPrompt(seen, difficulty);
      assert.ok(chosen.id.startsWith('depth9-') && chosen.difficulty === difficulty, chosen.id);
      seen.add(chosen.historyId);
      assert.ok(expected);
    }
    assert.equal(fresh.filter(row => !seen.has(row.historyId)).length, 0, difficulty);
  }
  // Seven-round games: Medium lasts 24 games and Hard 34 before any drawing must repeat.
  assert.ok(Math.floor(count('standard') / 7) >= 24);
  assert.ok(Math.floor(count('challenge') / 7) >= 34);
});

test('drawing prompts are not quiz facts, so the facts-checked date does not move', () => {
  assert.equal(factsCheckedOn, '2026-11-27');
});
