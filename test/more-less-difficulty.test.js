import test from 'node:test';
import assert from 'node:assert/strict';
import {comparisons} from '../more-less-bank.js';
import {startMoreLess, publicMoreLess} from '../more-less.js';
import {regularTopic} from '../more-less-regular.js';
import {questionHistoryId} from '../public/question-history.js';
import {partySettings, queuedSettings} from '../public/game-night.js';

const bands = {regular:[3,4], easy:[1,2], medium:[3,4], hard:[5,6]};
const historyId = question => questionHistoryId('moreless:' + question.id);
const roomFor = moreLessDifficulty => ({
  mode:'moreless', moreLessStyle:'points', moreLessDifficulty, game:1, index:0, count:10,
  seen:new Set(), players:new Map([['a',{score:0,wins:0}]]),
  lastSeen:new Map([['a',Date.now()]]), liveConnections:new Map(),
});
const noop = () => {};

test('quick start and Game Night explicitly choose Regular for More or Less', () => {
  assert.equal(partySettings('moreless','classic').moreLessDifficulty,'regular');
  assert.equal(queuedSettings('moreless','classic').moreLessDifficulty,'regular');
  assert.equal(partySettings('bank','classic').moreLessDifficulty,undefined);
});

test('missing difficulty defaults to Regular even after every close call has been seen', () => {
  const room = roomFor(undefined);
  for (const question of comparisons.filter(regularTopic)) room.seen.add(historyId(question));
  startMoreLess(room,noop);
  assert.ok(regularTopic(room.party.question), room.party.question.id);
});

for (const [tier,levels] of Object.entries(bands)) {
  test(`${tier} keeps a full ten-round match within its two levels without repeats`, () => {
    const eligible = comparisons.filter(question => levels.includes(question.difficulty) && (tier !== 'regular' || regularTopic(question)));
    assert.ok(eligible.length >= 10, `${tier} needs at least ten distinct questions`);
    const room = roomFor(tier);
    // A long-used device must recycle within its chosen tier, never upgrade itself.
    for (const question of eligible) room.seen.add(historyId(question));
    const used = new Set();
    for (let index=0; index<10; index++) {
      room.index = index;
      startMoreLess(room,noop);
      const question = room.party.question;
      assert.ok(levels.includes(question.difficulty), `${tier}: ${question.id}`);
      assert.ok(!used.has(question.id), `${tier}: repeated ${question.id}`);
      used.add(question.id);
      const view = publicMoreLess(room,'a');
      assert.equal(view.values,undefined);
      assert.equal(view.correct,undefined);
      assert.equal(view.source,undefined);
    }
  });

  test(`${tier} uses its last fresh comparison before recycling its own history`, () => {
    const eligible = comparisons.filter(question => levels.includes(question.difficulty) && (tier !== 'regular' || regularTopic(question)));
    const fresh = eligible.at(-1);
    assert.ok(fresh);
    const room = roomFor(tier);
    for (const question of eligible.slice(0,-1)) room.seen.add(historyId(question));
    startMoreLess(room,noop);
    assert.equal(room.party.question.id,fresh.id);
    room.index++;
    startMoreLess(room,noop);
    assert.ok(levels.includes(room.party.question.difficulty));
    assert.notEqual(room.party.question.id,fresh.id);
  });
}

test('Easy supplies two complete ten-round games without a comparison repeating', () => {
  const room = roomFor('easy');
  const used = new Set();
  for (let game=1; game<=2; game++) {
    room.game = game;
    for (let index=0; index<10; index++) {
      room.index = index;
      startMoreLess(room,noop);
      assert.ok(!used.has(room.party.question.id));
      used.add(room.party.question.id);
    }
  }
});

test('Regular contains close, sourced comparisons and excludes sums, conversions and the solved film example', () => {
  const regular = comparisons.filter(regularTopic);
  assert.ok(regular.length >= 22);
  assert.ok(new Set(regular.map(regularTopic)).size >= 7);
  for (const q of regular) {
    assert.ok([3,4].includes(q.difficulty), q.id);
    const values = q.options.map(o => o.value);
    assert.ok(Math.min(...values) > 0 && Math.max(...values) <= 1.25 * Math.min(...values), q.id);
    assert.doesNotMatch(q.id, /^(?:maths?-|time-|volume-|area-|length-|planet-day-earth-mars$)/);
    assert.ok(!['maths','time','measurement'].includes(q.topic), q.id);
    assert.ok(q.source && q.reviewedOn, q.id);
  }
});

test('a fresh Regular game alternates levels and rotates topics in both scoring styles', () => {
  for (const style of ['points','elimination']) {
    const room = roomFor('regular');
    room.moreLessStyle = style;
    const topics = new Set();
    for (let i = 0; i < 10; i++) {
      room.index = i;
      startMoreLess(room,noop);
      const q = room.party.question;
      assert.equal(q.difficulty, 3 + i % 2);
      if (!i) assert.ok(q.asOf && q.prompt.includes(q.asOf.slice(0,4)), q.id);
      assert.ok(regularTopic(q));
      if (i < 5) assert.ok(!topics.has(regularTopic(q)), q.id);
      topics.add(regularTopic(q));
      const phone = publicMoreLess(room,'a');
      for (const secret of ['regularTopic','evidence','asOf','values','source','correct']) assert.equal(phone[secret], undefined);
    }
  }
});

test('Regular prioritises the last unseen level 4 over a familiar level 3, then recycles oldest first', () => {
  const room = roomFor('regular');
  const regular = comparisons.filter(regularTopic);
  const last = regular.find(q => q.difficulty === 4);
  const oldest = regular.filter(q => q !== last);
  room.seen = new Set(oldest.map(historyId));
  startMoreLess(room,noop);
  assert.equal(room.party.question.id,last.id);
  for (let i = 0; i < 3; i++) {
    room.index++;
    startMoreLess(room,noop);
    assert.equal(room.party.question.id, oldest[i].id);
    assert.equal([...room.seen].at(-1), historyId(oldest[i]));
  }
  room.index = 0;
  startMoreLess(room,noop);
  assert.equal(room.party.question.id,oldest[3].id);
});

test('a new game prefers fresh statistics without repeating them once the dated openers run out', () => {
  const room = roomFor('regular');
  const openers = comparisons.filter(q=>q.difficulty===3 && q.regularTopic && q.asOf);
  assert.ok(openers.length>=18);
  const remaining = new Set(openers.map(q=>q.id));
  while (remaining.size) {
    startMoreLess(room,noop);
    assert.ok(remaining.delete(room.party.question.id),room.party.question.id);
  }
  startMoreLess(room,noop);
  const q = room.party.question;
  assert.equal(q.difficulty,3);
  assert.ok(regularTopic(q));
  assert.ok(!openers.some(opener=>opener.id===q.id));
});
