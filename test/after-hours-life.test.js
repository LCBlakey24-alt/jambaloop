import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import test from 'node:test';
import * as pack from '../after-hours-life-2026-11-30.js';
import * as forkPack from '../fork-after-hours-life-2026-11-30.js';
import * as adult from '../after-hours.js';
import * as forkAdult from '../fork-after-dark.js';
import {bluffHint} from '../bluff-hints.js';
import {startParty, publicParty} from '../party-games.js';
import {familyReplyCards} from '../social-games.js';
import {startForkRound, advanceFork, publicFork} from '../fork-game.js';
import {forkSentenceDecks, forkSentenceStages} from '../fork-sentence-cards.js';
import {drawDebateScenario} from '../debate.js';
import {debateScenarios} from '../debate-scenarios.js';

const normal = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const rounds = [
  ['punchline', pack.adultLifePunchlines, adult.afterHoursPunchlines, 64, 180],
  ['cards', pack.adultLifeBlanks, adult.afterHoursBlanks, 68, 170],
  ['samepage', pack.adultLifeSamePage, adult.afterHoursSamePage, 68, 160],
  ['bluff', pack.adultLifeBluffs, adult.afterHoursBluffs, 64, 172],
];
const keys = ['one', 'two', 'three', 'four'];
const roomFor = (mode, afterDark = false) => ({
  mode, afterDark, game: 1, index: 0, count: 4, host: 'tv', seen: new Set(),
  players: new Map(keys.map(id => [id, {id, name: id, score: 0, wins: 0}])),
  lastSeen: new Map(), liveConnections: new Map(keys.map(id => [id, {}])),
  teams: [{id: 0}, {id: 1}],
});

function seeded(t) {
  let seed = 0x30112026;
  const rng = t.mock.method(crypto, 'randomInt', bound => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 0x100000000 * bound);
  });
  syncBuiltinESMExports();
  t.after(() => { rng.mock.restore(); syncBuiltinESMExports(); });
}

test('the adult-life additions are unique, bounded and integrated into the intended banks', () => {
  const liveTexts = [...Object.values(adult), ...Object.values(forkAdult)]
    .flat().filter(item => typeof item === 'string');
  const counts = new Map();
  for (const text of liveTexts) counts.set(normal(text), (counts.get(normal(text)) ?? 0) + 1);
  for (const [, additions, live, addedCount, minimum] of rounds) {
    assert.equal(additions.length, addedCount);
    assert.ok(live.length >= minimum);
    assert.equal(new Set(live.map(normal)).size, live.length);
    for (const text of additions) {
      assert.ok(text === text.trim() && text.length >= 20 && text.length <= 110, text);
      assert.equal(counts.get(normal(text)), 1, 'addition appears once across active adult banks: ' + text);
      assert.ok(live.includes(text));
    }
  }
  assert.equal(pack.adultLifeCards.length, 64);
  assert.ok(adult.afterHoursCards.length >= 226);
  for (const card of pack.adultLifeCards) {
    assert.ok(card.length <= 80, card);
    assert.match(card, /^(?:a|an|the) [^.!?]+$/);
    assert.equal(counts.get(normal(card)), 1, card);
    assert.ok(!familyReplyCards.some(other => normal(other) === normal(card)), card);
  }
  for (const prompt of pack.adultLifeBlanks) {
    assert.equal(prompt.split('____').length, 2, prompt);
    assert.ok(!/\b(?:a|an|the|these|those|much|many) ____/i.test(prompt), 'gap accepts a full noun phrase: ' + prompt);
  }
  for (const [additions, live] of [[forkPack.adultLifeForkGood, forkAdult.afterDarkGood],
    [forkPack.adultLifeForkBad, forkAdult.afterDarkBad]]) {
    assert.equal(additions.length, 30);
    assert.ok(live.length >= 124);
    for (const card of additions) {
      assert.ok(card.length <= 70 && card === card.trim(), card);
      assert.match(card, /^(?:a|an|the|your) [^.!?]+$/);
      assert.equal(counts.get(normal(card)), 1, card);
      assert.ok(live.includes(card));
    }
  }
});

test('all sixty-four Bluff additions give the intended broad private answer shape', () => {
  const expected = ['Something somebody might say', 'A reason or an excuse', 'A place',
    'An object you could pick up or point at', 'A name or a title', 'Something that someone does',
    'A sound, or something that makes one', 'Something to eat or drink'];
  pack.adultLifeBluffs.forEach((prompt, index) => assert.equal(bluffHint(prompt), expected[Math.floor(index / 8)], prompt));
});

test('real round draws reach every new prompt, exclude them from Family, and keep reply hands private', t => {
  seeded(t);
  const allNew = new Set(rounds.flatMap(([, entries]) => entries).map(normal));
  for (const [mode, additions, adultBank] of rounds) {
    for (const afterDark of [false, true]) {
      const room = roomFor(mode, afterDark);
      const prompts = new Set(), cards = new Set();
      let exhausted = false;
      // Bound a complete bank traversal; repeated play uses the real history selectors.
      for (let turn = 0; turn < 2000; turn++) {
        startParty(room, () => {});
        assert.equal(room.phase, 'party-write');
        const prompt = room.party.prompt;
        if (prompts.has(prompt)) { exhausted = true; break; }
        prompts.add(prompt);
        if (!afterDark) assert.ok(!allNew.has(normal(prompt)), 'new adult prompt leaked to Family: ' + prompt);
        if (mode === 'cards') {
          assert.equal(publicParty(room, room.host).hand, undefined);
          for (const key of keys) {
            const hand = publicParty(room, key).hand;
            assert.equal(hand.length, 6);
            assert.equal(new Set(hand).size, 6);
            assert.deepEqual(hand, room.party.hands.get(key), 'a phone receives exactly its own hand');
            for (const card of hand) {
              assert.equal(adult.afterHoursCards.includes(card), afterDark, card);
              cards.add(card);
            }
          }
        }
        if (mode === 'bluff') {
          const liar = room.party.liar;
          const privateView = publicParty(room, liar);
          assert.equal(privateView.prompt, undefined);
          assert.equal(publicParty(room, room.host).prompt, undefined);
          assert.equal(privateView.hint, bluffHint(prompt));
        }
        room.index++;
      }
      assert.ok(exhausted, mode + ' bank traversal stayed bounded');
      for (const prompt of additions) assert.equal(prompts.has(prompt), afterDark, prompt);
      if (afterDark) assert.deepEqual(prompts, new Set(adultBank));
      if (mode === 'cards') {
        for (const card of pack.adultLifeCards) assert.equal(cards.has(card), afterDark, card);
      }
    }
  }
});

test('Fork deals all three sentence stages from the selected edition and keeps hands private', t => {
  seeded(t);
  for (const afterDark of [false, true]) {
    const room = roomFor('tracks', afterDark);
    const own = forkSentenceDecks[afterDark ? 'afterDark' : 'family'];
    const other = forkSentenceDecks[afterDark ? 'family' : 'afterDark'];
    try {
      startForkRound(room, () => {});
      // Teams first: nobody is shown a hand until everyone has gone to sit with their team.
      assert.equal(room.phase, 'party-teams');
      for (const key of keys) assert.equal(publicFork(room, key).hand, undefined);
      advanceFork(room, () => {});
      for (let step = 0; step < forkSentenceStages.length; step++) {
        assert.equal(room.party.step, step);
        assert.equal(room.party.stage, undefined);
        const kind = forkSentenceStages[step].kind;
        const dealt = room.party.hands.flat();
        assert.equal(new Set(dealt).size, 6);
        for (const card of dealt) {
          assert.ok(own[kind].includes(card), 'card comes from the selected edition and stage');
          assert.ok(!Object.values(other).some(bank => bank.includes(card)), 'edition content never crosses');
        }
        assert.equal(publicFork(room, room.host).hand, undefined);
        assert.equal(publicFork(room, room.party.driverKey).hand, undefined);
        for (const key of keys.filter(key => key !== room.party.driverKey)) {
          assert.deepEqual(publicFork(room, key).hand, room.party.hands[room.players.get(key).team]);
        }
        // Lock the picks, then Track A's new prompt, then Track B's.
        if (step < 2) for (let press = 0; press < 3; press++) advanceFork(room, () => {});
      }
    } finally { clearTimeout(room.forkTimer); }
  }
});

test('new debate pairs are displayable and reachable without changing existing scene identities or choice positions', () => {
  assert.equal(pack.adultLifeDebates.length, 36);
  assert.equal(pack.adultLifeDebates.filter(scene => scene.choices.length === 2).length, 16);
  assert.equal(pack.adultLifeDebates.filter(scene => scene.choices.length === 4).length, 20);
  assert.ok(adult.afterHoursDebates.length >= 62);
  // One reviewed premise is now explicitly fictional, rather than claiming a medical cure.
  const originalScenes = adult.afterHoursDebates.slice(0, 26).map(scene => scene.id === 'ah-hangover-cure'
    ? {...scene, premise: 'Your hangover is a ten out of ten. What is the only real cure?'} : scene);
  const original = crypto.createHash('sha256').update(JSON.stringify(originalScenes)).digest('hex');
  assert.equal(original, 'd63c23556786108e2aea71972cfc1660f15a7ac023b4159f9b299ff44b2caa4e',
    'the original twenty-six IDs and choices remain intact, with only the reviewed premise correction');
  const liveIds = adult.afterHoursDebates.map(scene => scene.id);
  const allPremises = [...adult.afterHoursDebates, ...debateScenarios].map(scene => normal(scene.premise));
  assert.equal(new Set(liveIds).size, liveIds.length);
  for (const scene of pack.adultLifeDebates) {
    assert.match(scene.id, /^ah-nightlife-[a-z0-9-]+$/);
    assert.ok(Object.isFrozen(scene) && Object.isFrozen(scene.choices));
    assert.ok(scene.premise.length >= 30 && scene.premise.length <= 120, scene.premise);
    assert.match(scene.premise, /\?$/);
    assert.equal(allPremises.filter(value => value === normal(scene.premise)).length, 1, scene.premise);
    assert.equal(new Set(scene.choices.map(normal)).size, scene.choices.length);
    for (const choice of scene.choices) assert.ok(choice === choice.trim() && choice.length > 0 && choice.length <= 44, choice);
    const seen = new Set(), pairs = new Set();
    const blocked = liveIds.filter(id => id !== scene.id);
    const capacity = scene.choices.length * (scene.choices.length - 1) / 2;
    for (let index = 0; index < capacity; index++) {
      const drawn = drawDebateScenario(seen, new Set(blocked), true);
      assert.equal(drawn.id, scene.id);
      assert.equal(drawn.choices.length, 2);
      assert.ok(drawn.choices.every(choice => scene.choices.includes(choice)));
      pairs.add([...drawn.choices].sort().join('|'));
    }
    assert.equal(pairs.size, capacity, scene.id + ' reaches every distinct pair');
    const family = drawDebateScenario(seen, new Set(), false);
    assert.ok(debateScenarios.some(item => item.id === family.id));
  }
});
