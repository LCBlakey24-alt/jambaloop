import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {drawDebateScenario} from '../debate.js';
import {debateScenarios} from '../debate-scenarios.js';
import {afterHoursDebates} from '../after-hours.js';
import {familyDebateDepth, adultDebateDepth} from '../debate-depth-2026-11-30.js';
import {textSafetyIssue} from '../content-safety.js';
import {questionHistoryId} from '../public/question-history.js';

const normal = value => String(value).normalize('NFKC').toLocaleLowerCase('en-GB')
  .replace(/[\p{P}\p{S}]/gu, ' ').replace(/\s+/g, ' ').trim();
const pairs = scenes => scenes.reduce((n, s) => n + s.choices.length * (s.choices.length - 1) / 2, 0);
const pairId = ({id, choices}) => id + '|' + [...choices].sort().join('|');
const identity = scenes => crypto.createHash('sha256')
  .update(JSON.stringify(scenes.map(({id, choices}) => ({id, choices})))).digest('hex');

test('Floor Time reaches the depth milestone through the real banks', () => {
  assert.ok(debateScenarios.length >= 150, 'Family has ' + debateScenarios.length);
  assert.ok(afterHoursDebates.length >= 100, 'After Hours has ' + afterHoursDebates.length);
  assert.equal(debateScenarios.length, 158);
  // 104 scenes and 436 matchups after this batch; the 1 December After Hours pack
  // (after-hours-depth-2026-12-01.js, test/after-hours-depth-2.test.js) adds 52 and 60.
  assert.equal(afterHoursDebates.length, 156);
  assert.equal(pairs(debateScenarios), 385);
  assert.equal(pairs(afterHoursDebates), 496);
  // The batch is appended once to each edition, never to both. Later After Hours
  // batches follow it, so it keeps scenes 62 to 103.
  assert.deepEqual(debateScenarios.slice(-familyDebateDepth.length), [...familyDebateDepth]);
  assert.deepEqual(afterHoursDebates.slice(62, 104), [...adultDebateDepth]);
});

test('existing scenario IDs and side positions are unchanged, so play history stays meaningful', () => {
  assert.equal(identity(debateScenarios.slice(0, 100)),
    'a0dd53e9047293c1078a0b444e057589fbc615ce5252136b972620b284d05f33');
  assert.equal(identity(afterHoursDebates.slice(0, 62)),
    'c363454f2638ce3f224fd6f017d3fd5c72e602f25da68fc0ff9ee7243bec6f0b');
});

test('IDs are unique, text never repeats across editions and every scene has distinct, displayable sides', () => {
  const all = [...debateScenarios, ...afterHoursDebates];
  assert.equal(new Set(all.map(s => s.id)).size, all.length, 'unique IDs across both editions');
  assert.equal(new Set(all.map(s => normal(s.premise))).size, all.length, 'no repeated premise across editions');
  const sideSets = all.map(s => s.choices.map(normal).sort().join('|'));
  assert.equal(new Set(sideSets).size, all.length, 'no scene repeats another scene’s exact sides');
  for (const [edition, scenes, family] of [['family', familyDebateDepth, true], ['after hours', adultDebateDepth, false]]) {
    for (const scene of scenes) {
      assert.ok(Object.isFrozen(scene) && Object.isFrozen(scene.choices), scene.id);
      assert.match(scene.id, family ? /^(?!ah-)[a-z0-9-]+$/ : /^ah-depth-[a-z0-9-]+$/, edition + ' ' + scene.id);
      assert.match(scene.premise, /\?$/);
      assert.ok(scene.premise.length >= 30 && scene.premise.length <= 120, scene.premise);
      assert.ok(scene.choices.length >= 2 && scene.choices.length <= 5, scene.id);
      assert.equal(new Set(scene.choices.map(normal)).size, scene.choices.length, scene.id + ' has distinct sides');
      for (const text of [scene.premise, ...scene.choices]) {
        assert.equal(text, text.trim());
        assert.equal(textSafetyIssue(text, {family}), undefined, text);
        assert.doesNotMatch(text, /trending|viral|most popular|everyone agrees/i, 'no invented popularity claims: ' + text);
      }
      for (const choice of scene.choices) assert.ok(choice.length > 0 && choice.length <= 44, choice);
    }
  }
});

test('every matchup has its own opaque history ID across both editions', () => {
  const ids = [...debateScenarios, ...afterHoursDebates].flatMap(s => s.choices.flatMap((_, left) =>
    s.choices.slice(left + 1).map((__, offset) => questionHistoryId('debate:pair:' + s.id + ':' + left + '-' + (left + 1 + offset)))));
  assert.equal(ids.length, 385 + 496);
  assert.equal(new Set(ids).size, ids.length);
});

for (const [edition, scenes, afterDark] of [['Family', debateScenarios, false], ['After Hours', afterHoursDebates, true]]) {
  test(edition + ' rooms visit every matchup once before recycling, and stay in their own edition', () => {
    const ids = new Set(scenes.map(s => s.id));
    const seen = new Set(), used = new Set();
    const capacity = pairs(scenes);
    let played;
    for (let turn = 0; turn < capacity; turn++) {
      if (turn % 12 === 0) played = new Set();
      const drawn = drawDebateScenario(seen, played, afterDark);
      assert.ok(ids.has(drawn.id), 'drawn from the ' + edition + ' edition');
      assert.equal(played.size, turn % 12 + 1, 'a situation appeared twice in one game');
      assert.equal(drawn.choices.length, 2);
      assert.ok(!used.has(pairId(drawn)), 'repeated a matchup before every matchup was played');
      used.add(pairId(drawn));
    }
    assert.equal(used.size, capacity);
    const next = drawDebateScenario(seen, new Set(), afterDark);
    assert.ok(ids.has(next.id));
    assert.equal(seen.size, capacity, 'history stays bounded once recycling begins');
  });
}
