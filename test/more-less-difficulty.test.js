import test from 'node:test';
import assert from 'node:assert/strict';
import {comparisons} from '../more-less-bank.js';
import {startMoreLess, publicMoreLess} from '../more-less.js';
import {questionHistoryId} from '../public/question-history.js';
import {partySettings, queuedSettings} from '../public/game-night.js';

const bands = {easy:[1,2], medium:[3,4], hard:[5,6]};
const historyId = question => questionHistoryId('moreless:' + question.id);
const roomFor = moreLessDifficulty => ({
  mode:'moreless', moreLessStyle:'points', moreLessDifficulty, game:1, index:0, count:10,
  seen:new Set(), players:new Map([['a',{score:0,wins:0}]]),
  lastSeen:new Map([['a',Date.now()]]), liveConnections:new Map(),
});
const noop = () => {};

test('quick start and Game Night explicitly choose Easy for More or Less', () => {
  assert.equal(partySettings('moreless','classic').moreLessDifficulty,'easy');
  assert.equal(queuedSettings('moreless','classic').moreLessDifficulty,'easy');
  assert.equal(partySettings('bank','classic').moreLessDifficulty,undefined);
});

test('missing difficulty defaults to Easy even when all Easy questions have been seen', () => {
  const room = roomFor(undefined);
  for (const question of comparisons.filter(row => bands.easy.includes(row.difficulty))) room.seen.add(historyId(question));
  startMoreLess(room,noop);
  assert.ok(bands.easy.includes(room.party.question.difficulty), room.party.question.id);
});

for (const [tier,levels] of Object.entries(bands)) {
  test(`${tier} keeps a full ten-round match within its two levels without repeats`, () => {
    const eligible = comparisons.filter(question => levels.includes(question.difficulty));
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
    const eligible = comparisons.filter(question => levels.includes(question.difficulty));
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
