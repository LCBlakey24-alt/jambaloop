// Typing while others reply (owner, 5 December 2026): while answers are open in Spot the Bluff, Punchline Party,
// Same Page and Rare Find, a phone's redraw check ignores the counts that move as other players reply, and the
// count line is updated in place. The real-browser check (the text box stays the same DOM node at 320px and
// 390px) is scripts/typing-while-others-reply-browser.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { replyDraftKey, typingModes, typingProgress, typingScreen, withoutReplyCounts } from '../public/typing-progress.js';

const writing = (mode, submissions, extra = {}) => ({ mode, phase: mode === 'rare' ? 'rare-write' : 'party-write', whoIsIn: Array.from({ length: submissions }, (_, i) => 'p' + i),
  party: { prompt: 'Name a fruit', wrote: false, submissions, responseTarget: 4 + (extra.target ?? 0) }, ...extra.state });

test('another player replying, or a phone dropping, does not change what a typing phone draws', () => {
  for (const mode of typingModes) {
    const before = JSON.stringify(withoutReplyCounts(writing(mode, 0), false));
    assert.equal(JSON.stringify(withoutReplyCounts(writing(mode, 2), false)), before, mode + ': a reply elsewhere');
    assert.equal(JSON.stringify(withoutReplyCounts(writing(mode, 2, { target: -1 }), false)), before, mode + ': a phone away');
    // This phone sending its own reply does change it: the box gives way to "locked".
    const sent = writing(mode, 1); sent.party.wrote = true;
    assert.notEqual(JSON.stringify(withoutReplyCounts(sent, false)), before, mode + ': own reply');
  }
});

test('the TV, other games and other steps are unchanged', () => {
  assert.equal(typingScreen(writing('bluff', 1), true), false, 'the TV redraws its answer wall as before');
  assert.equal(typingScreen(writing('cards', 1), false), false, 'Fill the Blank has cards, not a text box');
  assert.equal(typingScreen({ ...writing('bluff', 1), phase: 'party-vote' }, false), false);
  const tv = writing('bluff', 2);
  assert.equal(withoutReplyCounts(tv, true), tv);
});

test('the count line reads plainly and the app draws it on the phone', () => {
  assert.equal(typingProgress(writing('samepage', 1), false), '<p class="party-live-count" data-party-progress>1 of 4 players have answered</p>');
  assert.equal(typingProgress(writing('samepage', 1), true), '');
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /withoutReplyCounts\(raceStable, current\.host, Boolean\(app\.querySelector\('\.fork-pick\[data-writing\]'\)\)\)/, 'the redraw check leaves the counts out, and a Fork team\'s votes while this phone is writing');
  assert.match(app, /updateTypingProgress\(app, next, current\.host\)/, 'and updates the line in place');
});

test('an unsent reply is kept per room, round and prompt, without the prompt text, and only on this phone', () => {
  const key = replyDraftKey('ABCD', { ...writing('bluff', 0), game: 2, index: 1 });
  assert.match(key, /^ABCD\|2\|1\|[0-9a-z]+$/);
  assert.ok(!key.includes('fruit'), 'the prompt is named by a tag, not its text');
  assert.equal(replyDraftKey('ABCD', { ...writing('bluff', 3), game: 2, index: 1 }), key, 'others replying keeps the same key');
  assert.notEqual(replyDraftKey('ABCD', { ...writing('bluff', 0), game: 2, index: 2 }), key, 'a new round');
  assert.notEqual(replyDraftKey('ABCD', { ...writing('bluff', 0, { state: { party: { prompt: 'Name a dog' } } }), game: 2, index: 1 }), key, 'a new prompt');
  assert.notEqual(replyDraftKey('WXYZ', { ...writing('bluff', 0), game: 2, index: 1 }), key, 'another room');
  assert.equal(replyDraftKey('ABCD', { ...writing('bluff', 0), phase: 'party-vote' }), undefined, 'no text box, nothing kept');
  assert.equal(replyDraftKey(undefined, writing('bluff', 0)), undefined);
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /sessionStorage/, 'kept in this tab only, never sent');
  // Every storage access is guarded: storage can be blocked or full.
  const lines = app.split('\n');
  const uses = lines.flatMap((line, at) => /sessionStorage\.\w+\(replyDraftStore/.test(line) ? [at] : []);
  assert.ok(uses.length >= 3);
  for (const at of uses) assert.ok(lines.slice(Math.max(0, at - 2), at + 1).some(line => /try\s*\{/.test(line)), lines[at].trim());
});
