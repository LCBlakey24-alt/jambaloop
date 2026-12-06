// Spot the Bluff, eighth prompt batch (issue #40, 6 December 2026): at least 100 fresh, original, family-safe
// prompts with short answers, each mapped to the hint its bluffer will see, and none repeating an older prompt.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bluffV8, bluffV8Entries, bluffV8Groups } from '../bluff-prompts-v8.js';
import { bluffPromptCount, familyBluffPrompts, publicParty, startParty } from '../party-games.js';
import { afterHoursBluffs } from '../after-hours.js';
import { bluffHint, bluffShapes } from '../bluff-hints.js';
import { textSafetyIssue } from '../content-safety.js';
import { questionHistoryId } from '../public/question-history.js';

const normalise = text => text.normalize('NFKC').toLocaleLowerCase('en-GB').replace(/[\p{P}\p{S}]/gu, ' ').replace(/\s+/g, ' ').trim();
const older = familyBluffPrompts.filter(prompt => !bluffV8.includes(prompt));

test('the eighth batch adds at least 100 prompts to the family bank, with stable unique ids', () => {
  assert.ok(bluffV8.length >= 100, `${bluffV8.length} new prompts`);
  assert.equal(bluffPromptCount, older.length + bluffV8.length, 'every new prompt is in the live family bank');
  assert.equal(new Set(bluffV8Entries.map(([id]) => id)).size, bluffV8Entries.length);
  for (const [id] of bluffV8Entries) assert.match(id, /^b8-\d{3}$/);
});

test('no new prompt repeats an older family or After Hours prompt, or another new one, even with punctuation changed', () => {
  const seen = new Set([...older, ...afterHoursBluffs].map(normalise));
  const history = new Set([...older, ...afterHoursBluffs].map(questionHistoryId));
  for (const prompt of bluffV8) {
    assert.ok(!seen.has(normalise(prompt)), 'repeat: ' + prompt);
    assert.ok(!history.has(questionHistoryId(prompt)), 'same history id: ' + prompt);
    seen.add(normalise(prompt));
  }
});

test('each prompt is family-safe, a single short question or instruction, and asks for a short answer', () => {
  for (const prompt of bluffV8) {
    assert.equal(textSafetyIssue(prompt, { family: true }), undefined, prompt);
    assert.equal(prompt, prompt.trim());
    assert.ok(prompt.length <= 80, 'short enough to read on a 320px phone: ' + prompt);
    assert.match(prompt, /^(What|Name|Give|Where|Which|Suggest)\b/, 'a prompt that asks for one thing: ' + prompt);
    assert.match(prompt, /[?.]$/);
    assert.doesNotMatch(prompt, /\b(why|explain|describe|how would)\b/i, 'no prompt that needs a long answer: ' + prompt);
    assert.doesNotMatch(prompt, /\b(drunk|beer|wine|pint|hangover|sexy|dating|kiss)\b/i, 'family edition: ' + prompt);
  }
});

test('every new prompt maps to its intended hint, and the thinner hints are deepened', () => {
  for (const [hint, entries] of Object.entries(bluffV8Groups)) {
    assert.ok(bluffShapes.includes(hint), hint);
    for (const [, prompt] of entries) assert.equal(bluffHint(prompt), hint, prompt);
  }
  // Every hint the bluffer can be shown gets new prompts.
  assert.deepEqual(new Set(Object.keys(bluffV8Groups)), new Set(bluffShapes));
  const count = hint => familyBluffPrompts.filter(prompt => bluffHint(prompt) === hint).length;
  for (const hint of ['An occasion or a moment', 'Something that happens', 'A name or a title', 'Something from everyday life']) {
    assert.ok(count(hint) >= 15, `${hint}: ${count(hint)} prompts in the bank`);
  }
});

test('a new prompt stays private through a real round: only the writers see it, the bluffer gets only the hint', () => {
  const players = new Map(['a', 'b', 'c', 'd'].map((key, i) => [key, { id: 'p' + i, name: 'Player ' + i, score: 0 }]));
  for (const prompt of [bluffV8[0], bluffV8[70], bluffV8.at(-1)]) {
    const room = { mode: 'bluff', index: 0, count: 3, host: 'tv', players, seen: new Set(familyBluffPrompts.filter(other => other !== prompt).map(questionHistoryId)),
      lastSeen: new Map([...players.keys()].map(key => [key, Date.now()])), liveConnections: new Map() };
    startParty(room, () => {});
    assert.equal(room.party.prompt, prompt);
    const liar = room.party.liar;
    assert.equal(publicParty(room, liar).prompt, undefined);
    assert.equal(publicParty(room, liar).hint, bluffHint(prompt));
    assert.equal(publicParty(room, 'tv').prompt, undefined);
    for (const key of [...players.keys()].filter(key => key !== liar)) {
      assert.equal(publicParty(room, key).prompt, prompt);
      assert.equal(publicParty(room, key).hint, undefined);
    }
  }
});
