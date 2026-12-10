// Fill the Blank reply cards, 9 December 2026: the Family deck grows from 445 to 595 and the
// After Hours deck from 327 to 416. Nothing crosses between the two editions.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as pack from '../reply-cards-depth-2026-12-09.js';
import {familyReplyCards, familyBlankPrompts} from '../social-games.js';
import {afterHoursCards, afterHoursBlanks} from '../after-hours.js';
import {startParty, publicParty} from '../party-games.js';
import {textSafetyIssue} from '../content-safety.js';
import {factsCheckedOn} from '../public/content-date.js';

const normal = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const keys = ['one', 'two', 'three', 'four', 'five', 'six'];
const roomFor = afterDark => ({
  mode: 'cards', afterDark, game: 1, index: 0, count: 5, host: 'tv', seen: new Set(),
  players: new Map(keys.map(id => [id, {id, name: id, score: 0, wins: 0}])),
  lastSeen: new Map(), liveConnections: new Map(keys.map(id => [id, {}])),
  teams: [{id: 0}, {id: 1}],
});

test('the reply decks keep their depth', () => {
  assert.ok(familyReplyCards.length >= 595, `Family reply cards: ${familyReplyCards.length}`);
  assert.ok(afterHoursCards.length >= 416, `After Hours reply cards: ${afterHoursCards.length}`);
  assert.ok(pack.replyDepth9Family.length >= 150 && pack.replyDepth9AfterHours.length >= 89);
  // Six players are dealt 36 cards a round: a five-round game uses 180 deals.
  assert.ok(Math.floor(familyReplyCards.length / 36) >= 16, 'sixteen rounds of fresh Family hands for six players');
  assert.ok(Math.floor(afterHoursCards.length / 36) >= 11, 'eleven rounds of fresh After Hours hands for six players');
});

test('each new card is served once, after every earlier card, in its own edition only', () => {
  for (const [entries, texts, live, other, prefix] of [
    [pack.replyDepth9FamilyEntries, pack.replyDepth9Family, familyReplyCards, afterHoursCards, 'fw-card'],
    [pack.replyDepth9AfterHoursEntries, pack.replyDepth9AfterHours, afterHoursCards, familyReplyCards, 'fw-ahcard'],
  ]) {
    assert.deepEqual([...texts], entries.map(row => row.text));
    entries.forEach((row, index) => assert.equal(row.id, `${prefix}-${String(index + 1).padStart(3, '0')}`));
    const originalStart = prefix === 'fw-card' ? 445 : 327;
    assert.deepEqual(live.slice(originalStart, originalStart + texts.length), [...texts], 'earlier cards keep their places');
    for (const text of texts) assert.ok(!other.includes(text), 'crossed editions: ' + text);
  }
});

test('no card repeats in either deck, and no new card rewords another card', () => {
  const every = [...familyReplyCards, ...afterHoursCards];
  assert.equal(new Set(every.map(normal)).size, every.length);
  const stop = new Set('a an the of in on with for who that is at to and its it from by has only very own my'.split(' '));
  const words = text => normal(text).split(' ').filter(word => !stop.has(word)).map(word => word.replace(/s$/, ''));
  const fresh = [...pack.replyDepth9Family, ...pack.replyDepth9AfterHours];
  for (const text of fresh) {
    const mine = words(text);
    for (const other of every) {
      if (other === text) continue;
      const theirs = words(other);
      const shared = mine.filter(word => theirs.includes(word)).length;
      assert.ok(shared < 3 || shared / Math.min(mine.length, theirs.length) < 0.75, `${text} is too close to ${other}`);
    }
  }
});

test('every card is a whole noun phrase that fits a phone and passes its edition’s safety check', () => {
  for (const text of pack.replyDepth9Family) {
    assert.equal(textSafetyIssue(text, {family: true}), undefined, text);
    assert.match(text, /^(?:a|an|the) [^.?!]+$/, text);
    assert.ok(text.length <= 50, text);
    assert.doesNotMatch(text, /\b(?:wine|beer|pub|drunk|hangover|divorce|funeral|sexy|kill|dead|death)\b/i, 'grown-up theme in Family: ' + text);
  }
  for (const text of pack.replyDepth9AfterHours) {
    assert.equal(textSafetyIssue(text, {family: false}), undefined, text);
    assert.match(text, /^(?:a|an|the) [^.?!]+$/, text);
    assert.ok(text.length <= 60, text);
  }
  for (const text of [...pack.replyDepth9Family, ...pack.replyDepth9AfterHours]) {
    assert.doesNotMatch(text, /[<>"]|\s{2}|^\s|\s$/, text);
    // No brand names and no real people: nothing after the first word is capitalised except these plain words.
    const capitals = text.slice(1).match(/\b[A-Z][a-z]+/g) ?? [];
    for (const word of capitals) assert.ok(['Gran', 'March', 'July', 'Sun', 'Moon', 'Saturdays', 'Monday', 'Christmas', 'I'].includes(word), `${word} in ${text}`);
  }
});

test('every card reads after the gap of a real prompt', () => {
  for (const [prompts, cards] of [[familyBlankPrompts, pack.replyDepth9Family], [afterHoursBlanks, pack.replyDepth9AfterHours]]) {
    const prompt = prompts.find(text => text.split('____').length === 2);
    assert.ok(prompt);
    for (const card of cards) {
      const line = prompt.replace('____', card);
      assert.ok(!line.includes('____') && line.includes(card));
    }
  }
});

test('real deals reach every new card in its own edition and never in the other', () => {
  for (const afterDark of [false, true]) {
    const room = roomFor(afterDark);
    const fresh = new Set(afterDark ? pack.replyDepth9AfterHours : pack.replyDepth9Family);
    const foreign = new Set(afterDark ? pack.replyDepth9Family : pack.replyDepth9AfterHours);
    const dealt = new Set();
    for (let round = 0; round < 400 && [...fresh].some(card => !dealt.has(card)); round++) {
      startParty(room, () => {});
      assert.equal(publicParty(room, room.host).hand, undefined, 'the TV never receives a hand');
      const hands = keys.map(key => publicParty(room, key).hand);
      assert.equal(new Set(hands.flat()).size, 36, 'no card is in two hands in one round');
      for (const card of hands.flat()) {
        assert.ok(!foreign.has(card), 'crossed editions: ' + card);
        dealt.add(card);
      }
      room.index++;
    }
    for (const card of fresh) assert.ok(dealt.has(card), card);
  }
});

test('party cards are not quiz facts, so the facts-checked date does not move', () => {
  assert.equal(factsCheckedOn, '2026-11-27');
});
