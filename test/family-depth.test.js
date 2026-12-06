import assert from 'node:assert/strict';
import test from 'node:test';
import * as depth from '../family-depth-2026-12-01.js';
import * as replay from '../family-replay-expansion.js';
import {familyPunchlinePrompts, familyBlankPrompts, familyReplyCards} from '../social-games.js';
import {familyBluffPrompts, startParty, publicParty} from '../party-games.js';
import {samePagePrompts} from '../same-page.js';
import {topAnswersPrompts, chooseTopAnswersPrompt} from '../top-answers.js';
import {afterHoursPunchlines, afterHoursBlanks, afterHoursCards, afterHoursBluffs, afterHoursSamePage} from '../after-hours.js';
import {bluffHint, bluffShapes} from '../bluff-hints.js';
import {textSafetyIssue} from '../content-safety.js';
import {questionHistoryId} from '../public/question-history.js';

// The depth reached by this pack. Lower these only by retiring entries deliberately.
// Bluff 570: 425 plus the 145 prompts of bluff-prompts-v8.js (6 December 2026).
const targets = {punchline: 410, cards: 404, replies: 445, samepage: 404, bluff: 570, topanswers: 402};

const normalise = text => text.normalize('NFKC').toLocaleLowerCase('en-GB')
  .replace(/[\p{P}\p{S}]/gu, ' ').replace(/\s+/g, ' ').trim();
const quiet = () => {};
const topPrompts = topAnswersPrompts.map(row => row.prompt);
const newTop = depth.familyDepthTopAnswers.map(([prompt]) => prompt);

const banks = [
  // [mode, assembled family bank, this pack, the other edition, target]
  ['punchline', familyPunchlinePrompts, depth.familyDepthPunchlines, afterHoursPunchlines, targets.punchline],
  ['cards', familyBlankPrompts, depth.familyDepthBlanks, afterHoursBlanks, targets.cards],
  ['samepage', samePagePrompts, depth.familyDepthSamePage, afterHoursSamePage, targets.samepage],
  ['bluff', familyBluffPrompts, depth.familyDepthBluffs, afterHoursBluffs, targets.bluff],
  ['topanswers', topPrompts, newTop, [], targets.topanswers],
];

function distinct(values, label) {
  const seen = new Set();
  for (const value of values) {
    assert.equal(typeof value, 'string', label);
    assert.equal(value, value.trim(), label);
    assert.ok(value.length > 0, label);
    const key = normalise(value);
    assert.ok(!seen.has(key), `${label} repeats: ${value}`);
    seen.add(key);
  }
}

function roomFor(mode, size = 3) {
  const players = new Map(Array.from({length:size}, (_, i) => [`key-${i}`, {id:`player-${i}`, name:`Player ${i}`, score:0, wins:0}]));
  return {mode, game:1, host:'host', index:0, count:3, seen:new Set(), players,
    lastSeen:new Map([...players.keys()].map(key => [key, Date.now()])), liveConnections:new Map(),
    phase:'lobby', afterDark:false, teams:[{id:0}, {id:1}]};
}

// One real round through the same entry point the server uses; returns the prompt text drawn.
function playRound(room) {
  startParty(room, quiet);
  const prompt = room.party.prompt;
  return typeof prompt === 'string' ? prompt : prompt.prompt;
}

test('every entry has a stable, unique id and a distinct replay-history id', () => {
  const groups = {
    pun: depth.familyDepthPunchlineEntries, fill: depth.familyDepthBlankEntries, card: depth.familyDepthReplyEntries,
    same: depth.familyDepthSamePageEntries, bluff: depth.familyDepthBluffEntries, top: depth.familyDepthTopAnswerEntries,
  };
  const ids = new Set();
  for (const [prefix, entries] of Object.entries(groups)) {
    assert.ok(Object.isFrozen(entries), prefix);
    for (const [id] of entries) {
      assert.match(id, new RegExp(`^fd1-${prefix}-\\d{3}$`));
      assert.ok(!ids.has(id), 'Repeated id '+id);
      ids.add(id);
    }
  }
  assert.ok(Object.isFrozen(depth.familyDepthBluffGroups));
  // A history-id collision would make a new prompt look already played on a returning device.
  const everyPrompt = [...familyPunchlinePrompts, ...familyBlankPrompts, ...samePagePrompts, ...familyBluffPrompts, ...topPrompts,
    ...afterHoursPunchlines, ...afterHoursBlanks, ...afterHoursSamePage, ...afterHoursBluffs];
  const fresh = [...depth.familyDepthPunchlines, ...depth.familyDepthBlanks, ...depth.familyDepthSamePage, ...depth.familyDepthBluffs, ...newTop];
  const freshIds = new Map(fresh.map(prompt => [questionHistoryId(prompt), prompt]));
  assert.equal(freshIds.size, fresh.length, 'Two new prompts share a history id');
  for (const prompt of everyPrompt) {
    const owner = freshIds.get(questionHistoryId(prompt));
    if (owner !== undefined) assert.equal(prompt, owner, `History collision: ${prompt} / ${owner}`);
  }
});

test('assembled family banks reach the new depth and include each new entry exactly once', () => {
  for (const [mode, live, fresh, , target] of banks) {
    assert.ok(live.length >= target, `${mode}: ${live.length} < ${target}`);
    distinct(live, mode);
    for (const prompt of fresh) assert.equal(live.filter(value => value === prompt).length, 1, prompt);
  }
  assert.ok(Object.isFrozen(familyPunchlinePrompts) && Object.isFrozen(familyBlankPrompts) && Object.isFrozen(samePagePrompts));
  assert.ok(familyReplyCards.length >= targets.replies, `reply cards: ${familyReplyCards.length}`);
  distinct(familyReplyCards, 'Family reply cards');
  for (const card of depth.familyDepthReplies) assert.equal(familyReplyCards.filter(value => value === card).length, 1, card);
  // The previous pack is still present in full.
  for (const prompt of replay.familyReplayPunchlines) assert.ok(familyPunchlinePrompts.includes(prompt), prompt);
  for (const prompt of replay.familyReplayBluffs) assert.ok(familyBluffPrompts.includes(prompt), prompt);
});

test('new entries repeat nothing in either edition, including older Family packs', () => {
  const adultAll = new Set([...afterHoursPunchlines, ...afterHoursBlanks, ...afterHoursCards, ...afterHoursBluffs, ...afterHoursSamePage].map(normalise));
  for (const [mode, live, fresh, adult] of banks) {
    const older = new Set(live.filter(value => !fresh.includes(value)).map(normalise));
    const adultKeys = new Set(adult.map(normalise));
    for (const prompt of fresh) {
      assert.ok(!older.has(normalise(prompt)), `${mode} repeats an older Family prompt: ${prompt}`);
      assert.ok(!adultKeys.has(normalise(prompt)) && !adultAll.has(normalise(prompt)), `${mode} repeats After Hours: ${prompt}`);
    }
  }
  const olderCards = new Set(familyReplyCards.filter(card => !depth.familyDepthReplies.includes(card)).map(normalise));
  for (const card of depth.familyDepthReplies) {
    assert.ok(!olderCards.has(normalise(card)), card);
    assert.ok(!adultAll.has(normalise(card)), card);
  }
  // Never wired into the adult banks.
  for (const adult of [afterHoursPunchlines, afterHoursBlanks, afterHoursCards, afterHoursBluffs, afterHoursSamePage]) {
    assert.ok(!adult.some(value => [...depth.familyDepthPunchlines, ...depth.familyDepthBlanks, ...depth.familyDepthReplies,
      ...depth.familyDepthBluffs, ...depth.familyDepthSamePage].includes(value)));
  }
});

test('every new text passes the Family content-safety check and fits a TV and a 320px phone', () => {
  const texts = [...depth.familyDepthPunchlines, ...depth.familyDepthBlanks, ...depth.familyDepthSamePage, ...depth.familyDepthBluffs, ...newTop];
  for (const text of texts) {
    assert.equal(textSafetyIssue(text, {family:true}), undefined, text);
    assert.ok(text.length <= 120, text);
    assert.match(text, /[.?!”]$/, text);
    assert.doesNotMatch(text, /<|>|\b(?:survey found|survey said|national average|per cent of)\b/i, text);
  }
  for (const card of depth.familyDepthReplies) {
    assert.equal(textSafetyIssue(card, {family:true}), undefined, card);
    assert.match(card, /^(?:a|an|the) [^.?!]+$/, card);
    assert.ok(card.length <= 50, card);
  }
  for (const [, ...options] of depth.familyDepthTopAnswers) for (const option of options) {
    assert.equal(textSafetyIssue(option, {family:true}), undefined, option);
  }
});

test('Fill the Blank additions have exactly one gap in the engine form and read with any reply card', () => {
  for (const prompt of depth.familyDepthBlanks) {
    assert.equal((prompt.match(/____/g) ?? []).length, 1, prompt);
    assert.doesNotMatch(prompt, /_{5,}|(?<!_)_{1,3}(?!_)/, 'Only the four-underscore gap: '+prompt);
    assert.doesNotMatch(prompt, /\b(?:a|an) ____/i, 'Replies already carry their own article: '+prompt);
    for (const card of [depth.familyDepthReplies[0], depth.familyDepthReplies.at(-1), familyReplyCards[0]]) {
      const filled = prompt.replace('____', card);
      assert.ok(!filled.includes('_'), filled);
      assert.doesNotMatch(filled, /\b(?:a|an|the) (?:a|an|the) /i, filled);
    }
  }
});

test('every new Bluff prompt maps to its intended hint and stays private through a real round', () => {
  assert.deepEqual(Object.values(depth.familyDepthBluffGroups).flat().map(([, text]) => text), [...depth.familyDepthBluffs]);
  for (const [expectedHint, entries] of Object.entries(depth.familyDepthBluffGroups)) {
    assert.ok(bluffShapes.includes(expectedHint), expectedHint);
    for (const [, prompt] of entries) {
      assert.equal(bluffHint(prompt), expectedHint, prompt);
      const room = roomFor('bluff');
      room.seen = new Set(familyBluffPrompts.filter(value => value !== prompt).map(questionHistoryId));
      startParty(room, quiet);
      assert.equal(room.party.prompt, prompt);
      const liar = room.party.liar;
      const informed = [...room.players.keys()].find(key => key !== liar);
      assert.equal(publicParty(room, liar).prompt, undefined);
      assert.equal(publicParty(room, liar).hint, expectedHint);
      assert.equal(publicParty(room, informed).prompt, prompt);
      assert.equal(publicParty(room, informed).hint, undefined);
      assert.equal(publicParty(room, room.host).prompt, undefined);
      assert.equal(publicParty(room, room.host).hint, undefined);
    }
  }
  // The pack spreads across most hint shapes rather than leaning on the default.
  assert.ok(Object.keys(depth.familyDepthBluffGroups).length >= 10);
});

test('Top Answers additions offer four distinct opinions with no answer key and are drawable', () => {
  distinct(topPrompts, 'All Top Answers prompts');
  for (const [prompt, ...options] of depth.familyDepthTopAnswers) {
    assert.equal(options.length, 4, prompt);
    distinct(options, prompt);
    assert.ok(options.every(option => option.length <= 36), prompt);
    const live = topAnswersPrompts.find(row => row.prompt === prompt);
    assert.deepEqual(live?.options, options);
    assert.equal(live.correct, undefined);
    assert.equal(live.percentages, undefined);
    const seen = new Set(topAnswersPrompts.filter(row => row !== live).map(row => row.historyId));
    assert.equal(chooseTopAnswersPrompt(seen).prompt, prompt);
  }
});

test('real play reaches every new prompt unseen-first, then replays the least recently played', () => {
  for (const [mode, live, fresh] of banks) {
    const older = live.filter(prompt => !fresh.includes(prompt));
    // A returning device that has already played every older prompt, oldest first.
    const room = roomFor(mode, mode === 'bluff' ? 3 : 0);
    room.seen = new Set(older.map(questionHistoryId));
    const drawn = [];
    for (let round = 0; round < fresh.length; round++) {
      room.index = round % room.count;
      drawn.push(playRound(room));
    }
    assert.deepEqual([...drawn].sort(), [...fresh].sort(), mode+' should draw only, and all of, the unseen prompts');
    // Everything is now seen: the next draw is the one played longest ago.
    assert.equal(playRound(room), older[0], mode+' least-recently-played replay');
    // ...and that replay moves to the back of the queue.
    assert.equal(playRound(room), older[1], mode+' second-oldest replay');
  }
});

test('After Hours rooms never draw the new Family prompts', () => {
  const fresh = new Set([...depth.familyDepthPunchlines, ...depth.familyDepthBlanks, ...depth.familyDepthSamePage, ...depth.familyDepthBluffs]);
  for (const [mode, adult] of [['punchline', afterHoursPunchlines], ['cards', afterHoursBlanks], ['samepage', afterHoursSamePage], ['bluff', afterHoursBluffs]]) {
    const room = roomFor(mode, 3);
    room.afterDark = true;
    for (let round = 0; round < 25; round++) {
      const prompt = playRound(room);
      assert.ok(adult.includes(prompt), `${mode} drew outside After Hours: ${prompt}`);
      assert.ok(!fresh.has(prompt), prompt);
    }
    if (mode === 'cards') {
      const dealt = [...room.party.hands.values()].flat().map(card => typeof card === 'string' ? card : card.text);
      assert.ok(dealt.every(card => !depth.familyDepthReplies.includes(card)), 'Family cards dealt in After Hours');
    }
  }
});
