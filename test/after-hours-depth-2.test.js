// After Hours depth pack 2 (1 December 2026): Punchline Party, Fill the Blank and Same Page
// reach 300 prompts and Spot the Bluff stays above 300 through the real round selectors;
// the reply-card pool grows with them; Floor Time's adult edition passes 150 scenes. Nothing
// leaks into Family rooms, and each prompt keeps the shape its game's mechanic relies on.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import test from 'node:test';
import * as pack from '../after-hours-depth-2026-12-01.js';
import * as earlier from '../after-hours-depth-2026-11-30.js';
import * as adult from '../after-hours.js';
import * as forkAdult from '../fork-after-dark.js';
import {bluffHint} from '../bluff-hints.js';
import {textSafetyIssue} from '../content-safety.js';
import {startParty, publicParty} from '../party-games.js';
import {familyPunchlinePrompts, familyBlankPrompts, familyReplyCards} from '../social-games.js';
import {familyBluffPrompts} from '../party-games.js';
import {samePagePrompts} from '../same-page.js';
import {debateScenarios} from '../debate-scenarios.js';
import {adultDebateDepth} from '../debate-depth-2026-11-30.js';
import {drawDebateScenario} from '../debate.js';
import {questionHistoryId} from '../public/question-history.js';

const normal = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// [mode, pack entries, assembled After Hours bank, exact pack size]
const banks = [
  ['punchline', pack.depth2PunchlineEntries, adult.afterHoursPunchlines, 32],
  ['cards', pack.depth2BlankEntries, adult.afterHoursBlanks, 34],
  ['samepage', pack.depth2SamePageEntries, adult.afterHoursSamePage, 39],
  ['bluff', pack.depth2BluffEntries, adult.afterHoursBluffs, 16],
];
const keys = ['one', 'two', 'three', 'four'];
const roomFor = (mode, afterDark) => ({
  mode, afterDark, game: 1, index: 0, count: 4, host: 'tv', seen: new Set(),
  players: new Map(keys.map(id => [id, {id, name: id, score: 0, wins: 0}])),
  lastSeen: new Map(), liveConnections: new Map(keys.map(id => [id, {}])),
  teams: [{id: 0}, {id: 1}],
});
const pairs = scenes => scenes.reduce((n, s) => n + s.choices.length * (s.choices.length - 1) / 2, 0);
const pairId = ({id, choices}) => id + '|' + [...choices].sort().join('|');

function seeded(t) {
  let seed = 0x01122026 ^ 0xa4d2;
  const rng = t.mock.method(crypto, 'randomInt', bound => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 0x100000000 * bound);
  });
  syncBuiltinESMExports();
  t.after(() => { rng.mock.restore(); syncBuiltinESMExports(); });
}

test('the second depth pack has stable unique IDs, reaches 300 per bank and is wired in exactly once', () => {
  const all = [...banks.flatMap(([, entries]) => entries), ...pack.depth2CardEntries];
  const ids = all.map(row => row.id);
  assert.equal(new Set(ids).size, ids.length, 'IDs are unique across the whole pack');
  const earlierIds = new Set([earlier.depthPunchlineEntries, earlier.depthBlankEntries, earlier.depthCardEntries,
    earlier.depthSamePageEntries, earlier.depthBluffEntries].flat().map(row => row.id));
  for (const row of all) {
    assert.match(row.id, /^ahd2-(?:punchline|blank|card|samepage|bluff)-\d{3}$/);
    assert.ok(!earlierIds.has(row.id), row.id);
    assert.ok(Object.isFrozen(row), row.id);
  }
  for (const [prefix, entries] of [['punchline', pack.depth2PunchlineEntries], ['blank', pack.depth2BlankEntries],
    ['card', pack.depth2CardEntries], ['samepage', pack.depth2SamePageEntries], ['bluff', pack.depth2BluffEntries]]) {
    entries.forEach((row, index) => assert.equal(row.id, `ahd2-${prefix}-${String(index + 1).padStart(3, '0')}`));
  }
  for (const [mode, entries, live, size] of banks) {
    assert.equal(entries.length, size, mode + ' pack size');
    assert.ok(live.length >= 300, `${mode} After Hours bank has ${live.length} prompts`);
    for (const {text} of entries) assert.equal(live.filter(item => item === text).length, 1, text);
    // Appended after every earlier batch, so existing prompts keep their positions. Later rounds
    // (12 December 2026) append after this pack, so its fixed position is pinned instead of "the end".
    const start = {punchline: 292, cards: 279, samepage: 266, bluff: 300}[mode];
    assert.deepEqual(live.slice(start, start + entries.length), entries.map(row => row.text), mode + ' keeps its appended position');
  }
  assert.equal(pack.depth2CardEntries.length, 38);
  assert.ok(adult.afterHoursCards.length >= 320, 'the reply-card pool grows with the prompt bank');
  assert.ok(adult.afterHoursCards.length >= adult.afterHoursBlanks.length, 'at least one reply card per Fill the Blank prompt');
  for (const {text} of pack.depth2CardEntries) assert.equal(adult.afterHoursCards.filter(item => item === text).length, 1, text);
  assert.deepEqual(pack.depth2Punchlines, pack.depth2PunchlineEntries.map(row => row.text));
  assert.deepEqual(pack.depth2Blanks, pack.depth2BlankEntries.map(row => row.text));
  assert.deepEqual(pack.depth2Cards, pack.depth2CardEntries.map(row => row.text));
  assert.deepEqual(pack.depth2SamePage, pack.depth2SamePageEntries.map(row => row.text));
  assert.deepEqual(pack.depth2Bluffs, pack.depth2BluffEntries.map(row => row.text));
});

test('no entry repeats or rewords-by-punctuation any entry in either edition', () => {
  const adultTexts = [...Object.values(adult), ...Object.values(forkAdult)].flat().filter(item => typeof item === 'string');
  const adultCounts = new Map();
  for (const text of adultTexts) adultCounts.set(normal(text), (adultCounts.get(normal(text)) ?? 0) + 1);
  const family = new Set([...familyPunchlinePrompts, ...familyBlankPrompts, ...familyReplyCards,
    ...familyBluffPrompts, ...samePagePrompts].map(normal));
  for (const {text} of [...banks.flatMap(([, entries]) => entries), ...pack.depth2CardEntries]) {
    assert.equal(adultCounts.get(normal(text)), 1, 'appears once across the adult banks: ' + text);
    assert.ok(!family.has(normal(text)), 'already in the Family edition: ' + text);
  }
  for (const [mode, , live] of banks) assert.equal(new Set(live.map(normal)).size, live.length, mode + ' has no duplicates');
  assert.equal(new Set(adult.afterHoursCards.map(normal)).size, adult.afterHoursCards.length, 'reply cards have no duplicates');
});

test('every entry passes the content-safety text checks and fits a TV and a 320px phone', () => {
  for (const [, entries] of banks) {
    for (const {text} of entries) {
      assert.equal(textSafetyIssue(text, {family: false}), undefined, text);
      assert.equal(textSafetyIssue(text), undefined, 'no strong language either: ' + text);
      assert.ok(text === text.trim() && text.length >= 20 && text.length <= 110, text);
      assert.doesNotMatch(text, /[<>]|\s{2}/, text);
      assert.doesNotMatch(text, /trending|viral|most popular|everyone agrees/i, 'no invented popularity claims: ' + text);
    }
  }
  for (const {text} of pack.depth2CardEntries) {
    assert.equal(textSafetyIssue(text, {family: false}), undefined, text);
    assert.equal(textSafetyIssue(text), undefined, text);
    assert.doesNotMatch(text, /[<>]|\s{2}/, text);
  }
});

test('Fill the Blank prompts have exactly one gap that takes a whole answer card', () => {
  for (const {text} of pack.depth2BlankEntries) {
    assert.equal(text.split('____').length, 2, text);
    assert.doesNotMatch(text, /_____|(?<!_)_{1,3}(?!_)/, 'only the four-underscore gap: ' + text);
    assert.ok(!text.startsWith('____'), 'the card is never capitalised at the start: ' + text);
    assert.ok(!/\b(?:a|an|the|these|those|much|many|my|our|your|some) ____/i.test(text), 'gap accepts a full noun phrase: ' + text);
    assert.ok(!/____ (?:is|are|was|were|has|have)\b/i.test(text), 'nothing after the gap depends on singular or plural: ' + text);
  }
  for (const {text} of pack.depth2CardEntries) {
    assert.ok(text.length <= 60, text);
    assert.match(text, /^(?:a|an|the) [^.!?]+$/);
  }
});

test('each Bluff entry gives the bluffer its recorded answer shape', () => {
  for (const {text, hint} of pack.depth2BluffEntries) assert.equal(bluffHint(text), hint, text);
  assert.ok(new Set(pack.depth2BluffEntries.map(row => row.hint)).size >= 12, 'a spread of answer shapes');
});

test('real round draws reach every new prompt and card in After Hours and never in Family', t => {
  seeded(t);
  const allNew = new Set([...banks.flatMap(([, entries]) => entries), ...pack.depth2CardEntries].map(row => normal(row.text)));
  const bluffHints = new Map(pack.depth2BluffEntries.map(row => [row.text, row.hint]));
  for (const [mode, entries, adultBank] of banks) {
    for (const afterDark of [false, true]) {
      const room = roomFor(mode, afterDark);
      const prompts = new Set(), cards = new Set();
      let exhausted = false;
      for (let turn = 0; turn < 2000; turn++) {
        startParty(room, () => {});
        assert.equal(room.phase, 'party-write');
        const prompt = room.party.prompt;
        if (prompts.has(prompt)) { exhausted = true; break; }
        prompts.add(prompt);
        if (!afterDark) assert.ok(!allNew.has(normal(prompt)), 'new prompt leaked to Family: ' + prompt);
        if (mode === 'cards') {
          assert.equal(publicParty(room, room.host).hand, undefined);
          for (const key of keys) {
            const hand = publicParty(room, key).hand;
            assert.deepEqual(hand, room.party.hands.get(key), 'a phone receives exactly its own hand');
            for (const card of hand) {
              assert.equal(adult.afterHoursCards.includes(card), afterDark, card);
              if (!afterDark) assert.ok(!allNew.has(normal(card)), 'new card leaked to Family: ' + card);
              cards.add(card);
            }
          }
        }
        if (mode === 'bluff') {
          const view = publicParty(room, room.party.liar);
          assert.equal(view.prompt, undefined, 'the bluffer never sees the prompt');
          if (bluffHints.has(prompt)) assert.equal(view.hint, bluffHints.get(prompt), prompt);
        }
        room.index++;
      }
      assert.ok(exhausted, mode + ' bank traversal stayed bounded');
      for (const {text} of entries) assert.equal(prompts.has(text), afterDark, text);
      if (afterDark) {
        assert.deepEqual(prompts, new Set(adultBank));
        assert.ok(prompts.size >= 300, `${mode}: ${prompts.size} distinct After Hours prompts before a repeat`);
      }
      if (mode === 'cards') for (const {text} of pack.depth2CardEntries) assert.equal(cards.has(text), afterDark, text);
    }
  }
});

test('the new Floor Time scenes are arguable, displayable, adult-only and appended after the 30 November batch', () => {
  const scenes = pack.adultDebateDepth2;
  assert.equal(scenes.length, 52);
  assert.ok(adult.afterHoursDebates.length >= 150, 'After Hours has ' + adult.afterHoursDebates.length);
  assert.deepEqual(adult.afterHoursDebates.slice(104, 156), [...scenes]);
  const depthEnd = adult.afterHoursDebates.indexOf(adultDebateDepth.at(-1));
  assert.equal(depthEnd + 1, 104, 'still follows the previous adult batch directly');
  const all = [...debateScenarios, ...adult.afterHoursDebates];
  const premises = all.map(s => normal(s.premise));
  const sideSets = all.map(s => s.choices.map(normal).sort().join('|'));
  const familyIds = new Set(debateScenarios.map(s => s.id));
  for (const scene of scenes) {
    assert.ok(Object.isFrozen(scene) && Object.isFrozen(scene.choices), scene.id);
    assert.match(scene.id, /^ah-depth2-[a-z0-9-]+$/);
    assert.ok(!familyIds.has(scene.id));
    assert.equal(all.filter(s => s.id === scene.id).length, 1, 'unique ID across both editions: ' + scene.id);
    assert.equal(premises.filter(p => p === normal(scene.premise)).length, 1, 'premise used once: ' + scene.premise);
    assert.equal(sideSets.filter(s => s === scene.choices.map(normal).sort().join('|')).length, 1, 'sides used once: ' + scene.id);
    assert.match(scene.premise, /\?$/);
    assert.ok(scene.premise.length >= 30 && scene.premise.length <= 120, scene.premise);
    assert.ok(scene.choices.length >= 2 && scene.choices.length <= 5, scene.id);
    assert.equal(new Set(scene.choices.map(normal)).size, scene.choices.length, scene.id + ' has distinct sides');
    for (const text of [scene.premise, ...scene.choices]) {
      assert.equal(text, text.trim());
      assert.equal(textSafetyIssue(text, {family: false}), undefined, text);
      assert.equal(textSafetyIssue(text), undefined, 'no strong language either: ' + text);
      assert.doesNotMatch(text, /trending|viral|most popular|everyone agrees/i, 'no invented popularity claims: ' + text);
    }
    for (const choice of scene.choices) assert.ok(choice.length > 0 && choice.length <= 44, choice);
  }
});

test('After Hours Floor Time visits every matchup, new ones included, before recycling; Family never draws them', () => {
  const scenes = adult.afterHoursDebates;
  const newIds = new Set(pack.adultDebateDepth2.map(s => s.id));
  const capacity = pairs(scenes);
  assert.equal(capacity, 578, 'includes the 12 December round’s 38 matchups');
  const historyIds = scenes.flatMap(s => s.choices.flatMap((_, left) => s.choices.slice(left + 1)
    .map((__, offset) => questionHistoryId('debate:pair:' + s.id + ':' + left + '-' + (left + 1 + offset)))));
  assert.equal(new Set(historyIds).size, capacity, 'every matchup has its own opaque history ID');
  const seen = new Set(), used = new Set(), reachedNew = new Set();
  let played;
  for (let turn = 0; turn < capacity; turn++) {
    if (turn % 12 === 0) played = new Set();
    const drawn = drawDebateScenario(seen, played, true);
    assert.ok(drawn.id.startsWith('ah-'), 'drawn from the After Hours edition');
    assert.equal(drawn.choices.length, 2);
    assert.ok(!used.has(pairId(drawn)), 'repeated a matchup before every matchup was played');
    used.add(pairId(drawn));
    if (newIds.has(drawn.id)) reachedNew.add(drawn.id);
  }
  assert.equal(used.size, capacity);
  assert.equal(reachedNew.size, newIds.size, 'every new scene is reached');
  const familySeen = new Set();
  for (let turn = 0; turn < pairs(debateScenarios); turn++) {
    const drawn = drawDebateScenario(familySeen, new Set(), false);
    assert.ok(!newIds.has(drawn.id) && !drawn.id.startsWith('ah-'), 'a family room never draws an After Hours debate');
  }
});
