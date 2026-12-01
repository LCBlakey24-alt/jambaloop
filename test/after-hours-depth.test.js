// After Hours depth pack (30 November 2026): the four main adult banks reach at least 220
// prompts through the real round selectors, stay out of Family rooms, and keep the shapes
// each game's mechanic relies on.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import test from 'node:test';
import * as pack from '../after-hours-depth-2026-11-30.js';
import * as adult from '../after-hours.js';
import * as forkAdult from '../fork-after-dark.js';
import {bluffHint} from '../bluff-hints.js';
import {textSafetyIssue} from '../content-safety.js';
import {startParty, publicParty} from '../party-games.js';
import {familyPunchlinePrompts, familyBlankPrompts, familyReplyCards} from '../social-games.js';
import {familyBluffPrompts} from '../party-games.js';
import {samePagePrompts} from '../same-page.js';

const normal = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// [mode, pack entries, assembled After Hours bank, Family bank, exact pack size]
const banks = [
  ['punchline', pack.depthPunchlineEntries, adult.afterHoursPunchlines, familyPunchlinePrompts, 112],
  ['cards', pack.depthBlankEntries, adult.afterHoursBlanks, familyBlankPrompts, 109],
  ['samepage', pack.depthSamePageEntries, adult.afterHoursSamePage, samePagePrompts, 106],
  ['bluff', pack.depthBluffEntries, adult.afterHoursBluffs, familyBluffPrompts, 128],
];
const keys = ['one', 'two', 'three', 'four'];
const roomFor = (mode, afterDark) => ({
  mode, afterDark, game: 1, index: 0, count: 4, host: 'tv', seen: new Set(),
  players: new Map(keys.map(id => [id, {id, name: id, score: 0, wins: 0}])),
  lastSeen: new Map(), liveConnections: new Map(keys.map(id => [id, {}])),
  teams: [{id: 0}, {id: 1}],
});

function seeded(t) {
  let seed = 0x30112026 ^ 0xdee9;
  const rng = t.mock.method(crypto, 'randomInt', bound => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 0x100000000 * bound);
  });
  syncBuiltinESMExports();
  t.after(() => { rng.mock.restore(); syncBuiltinESMExports(); });
}

test('the depth pack has stable unique IDs and is wired into the After Hours banks exactly once', () => {
  const all = [...banks.flatMap(([, entries]) => entries), ...pack.depthCardEntries];
  const ids = all.map(row => row.id);
  assert.equal(new Set(ids).size, ids.length, 'IDs are unique across the whole pack');
  for (const row of all) {
    assert.match(row.id, /^ahd-(?:punchline|blank|card|samepage|bluff)-\d{3}$/);
    assert.ok(Object.isFrozen(row), row.id);
  }
  for (const [prefix, entries] of [['punchline', pack.depthPunchlineEntries], ['blank', pack.depthBlankEntries],
    ['card', pack.depthCardEntries], ['samepage', pack.depthSamePageEntries], ['bluff', pack.depthBluffEntries]]) {
    for (const row of entries) assert.ok(row.id.startsWith(`ahd-${prefix}-`), row.id);
  }
  for (const [mode, entries, live, , size] of banks) {
    assert.equal(entries.length, size, mode + ' pack size');
    assert.ok(live.length >= 220, `${mode} After Hours bank has ${live.length} prompts`);
    for (const {text} of entries) assert.equal(live.filter(item => item === text).length, 1, text);
  }
  assert.equal(pack.depthCardEntries.length, 63);
  assert.ok(adult.afterHoursCards.length >= 280);
  for (const {text} of pack.depthCardEntries) assert.equal(adult.afterHoursCards.filter(item => item === text).length, 1, text);
  assert.deepEqual(pack.depthPunchlines, pack.depthPunchlineEntries.map(row => row.text));
  assert.deepEqual(pack.depthBluffs, pack.depthBluffEntries.map(row => row.text));
});

test('no depth entry repeats or rewords-by-punctuation any entry in either edition', () => {
  const adultTexts = [...Object.values(adult), ...Object.values(forkAdult)].flat().filter(item => typeof item === 'string');
  const adultCounts = new Map();
  for (const text of adultTexts) adultCounts.set(normal(text), (adultCounts.get(normal(text)) ?? 0) + 1);
  const family = new Set([...familyPunchlinePrompts, ...familyBlankPrompts, ...familyReplyCards,
    ...familyBluffPrompts, ...samePagePrompts].map(normal));
  for (const {text} of [...banks.flatMap(([, entries]) => entries), ...pack.depthCardEntries]) {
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
    }
  }
  for (const {text} of pack.depthCardEntries) {
    assert.equal(textSafetyIssue(text, {family: false}), undefined, text);
    assert.equal(textSafetyIssue(text), undefined, text);
  }
});

test('Fill the Blank prompts have exactly one gap that takes a whole answer card', () => {
  for (const {text} of pack.depthBlankEntries) {
    assert.equal(text.split('____').length, 2, text);
    assert.doesNotMatch(text, /_____|(?<!_)_{1,3}(?!_)/, 'only the four-underscore gap: ' + text);
    assert.ok(!text.startsWith('____'), 'the card is never capitalised at the start: ' + text);
    assert.ok(!/\b(?:a|an|the|these|those|much|many|my|our|your|some) ____/i.test(text), 'gap accepts a full noun phrase: ' + text);
    assert.ok(!/____ (?:is|are|was|were|has|have)\b/i.test(text), 'nothing after the gap depends on singular or plural: ' + text);
  }
  for (const {text} of pack.depthCardEntries) {
    assert.ok(text.length <= 60, text);
    assert.match(text, /^(?:a|an|the) [^.!?]+$/);
  }
});

test('each Bluff entry gives the bluffer its recorded answer shape', () => {
  for (const {text, hint} of pack.depthBluffEntries) assert.equal(bluffHint(text), hint, text);
  assert.ok(new Set(pack.depthBluffEntries.map(row => row.hint)).size >= 12, 'a spread of answer shapes');
});

test('real round draws reach every depth prompt and card in After Hours and never in Family', t => {
  seeded(t);
  const allDepth = new Set([...banks.flatMap(([, entries]) => entries), ...pack.depthCardEntries].map(row => normal(row.text)));
  const bluffHints = new Map(pack.depthBluffEntries.map(row => [row.text, row.hint]));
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
        if (!afterDark) assert.ok(!allDepth.has(normal(prompt)), 'depth prompt leaked to Family: ' + prompt);
        if (mode === 'cards') {
          assert.equal(publicParty(room, room.host).hand, undefined);
          for (const key of keys) {
            const hand = publicParty(room, key).hand;
            assert.deepEqual(hand, room.party.hands.get(key), 'a phone receives exactly its own hand');
            for (const card of hand) {
              assert.equal(adult.afterHoursCards.includes(card), afterDark, card);
              if (!afterDark) assert.ok(!allDepth.has(normal(card)), 'depth card leaked to Family: ' + card);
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
        assert.ok(prompts.size >= 220, `${mode}: ${prompts.size} distinct After Hours prompts before a repeat`);
      }
      if (mode === 'cards') for (const {text} of pack.depthCardEntries) assert.equal(cards.has(text), afterDark, text);
    }
  }
});
