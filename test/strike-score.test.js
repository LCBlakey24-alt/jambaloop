import assert from 'node:assert/strict';
import {test} from 'node:test';
import {defaultStrikeFrames, perfectScore, scoreCard, strikeFrameOptions} from '../public/strike-score.js';

// Running totals of the frames bowled so far (a frame not yet started is listed empty).
const totals = card => card.frames.filter(frame => frame.rolls.length).map(frame => frame.score);

test('Pinfall Party offers 3, 5 or 10 frames, 5 by default', () => {
  assert.deepEqual(strikeFrameOptions, [3, 5, 10]);
  assert.equal(defaultStrikeFrames, 5);
  assert.deepEqual(strikeFrameOptions.map(perfectScore), [90, 150, 300]);
});

test('the USBC worked example scores 180 with the published running totals', () => {
  // USBC Playing Rules, Chapter 2 scoring example: X X X 7 2 8/ F 9 X 7/ 9 - X X 8.
  const rolls = [10, 10, 10, 7, 2, 8, 2, 0, 9, 10, 7, 3, 9, 0, 10, 10, 8];
  const card = scoreCard(rolls, 10);
  assert.deepEqual(totals(card), [30, 57, 76, 85, 95, 104, 124, 143, 152, 180]);
  assert.equal(card.total, 180);
  assert.equal(card.complete, true);
  assert.equal(card.next, null);
  assert.deepEqual(card.frames[9].marks, ['X', 'X', '8']);
  assert.deepEqual(card.frames[3].marks, ['7', '2']);
  assert.deepEqual(card.frames[4].marks, ['8', '/']);
});

test('a gutter game scores zero and every frame has two balls', () => {
  for (const frames of strikeFrameOptions) {
    const card = scoreCard(Array(frames * 2).fill(0), frames);
    assert.equal(card.total, 0);
    assert.equal(card.complete, true);
    assert.ok(card.frames.every(frame => frame.marks.join('') === '--'));
  }
});

test('all spares of five: 15 a frame and one bonus ball in the last frame', () => {
  for (const frames of strikeFrameOptions) {
    const card = scoreCard(Array(frames * 2 + 1).fill(5), frames);
    assert.equal(card.total, frames * 15);
    assert.equal(card.complete, true);
    assert.deepEqual(card.frames.at(-1).marks, ['5', '/', '5']);
  }
  assert.equal(scoreCard(Array(21).fill(5), 10).total, 150);
});

test('perfect games: 90, 150 and 300', () => {
  assert.equal(scoreCard(Array(5).fill(10), 3).total, 90);
  assert.equal(scoreCard(Array(7).fill(10), 5).total, 150);
  const perfect = scoreCard(Array(12).fill(10), 10);
  assert.equal(perfect.total, 300);
  assert.deepEqual(totals(perfect), [30, 60, 90, 120, 150, 180, 210, 240, 270, 300]);
  assert.deepEqual(perfect.frames[9].marks, ['X', 'X', 'X']);
  assert.equal(scoreCard(Array(13).fill(10), 10).frames.length, 10, 'a thirteenth ball is never counted');
});

test('a strike then a spare: the strike takes both balls of the spare frame', () => {
  const card = scoreCard([10, 6, 4, 3, 0], 5);
  assert.deepEqual(totals(card).slice(0, 3), [20, 33, 36]);
});

test('consecutive strikes wait honestly for their bonus balls', () => {
  let card = scoreCard([10], 5);
  assert.equal(card.frames[0].score, null);
  assert.equal(card.frames[0].pending, true);
  assert.equal(card.total, 0);
  card = scoreCard([10, 10], 5);
  assert.deepEqual(totals(card), [null, null]);
  assert.deepEqual(card.frames.map(frame => frame.pending), [true, true, false], 'the third frame is listed, not started');
  card = scoreCard([10, 10, 4], 5);
  assert.deepEqual(totals(card), [24, null, null]);
  assert.equal(card.frames[1].pending, true);
  assert.equal(card.frames[2].complete, false);
  assert.deepEqual(card.next, {frame: 3, ball: 2, fullRack: false, standing: 6});
  card = scoreCard([10, 10, 4, 2], 5);
  assert.deepEqual(totals(card), [24, 40, 46]);
});

test('the final frame: three balls after a strike or spare, two after an open frame', () => {
  assert.deepEqual(scoreCard([0, 0, 0, 0, 10], 3).next, {frame: 3, ball: 2, fullRack: true, standing: 10});
  assert.deepEqual(scoreCard([0, 0, 0, 0, 10, 3], 3).next, {frame: 3, ball: 3, fullRack: false, standing: 7});
  const strikeSpare = scoreCard([0, 0, 0, 0, 10, 3, 7], 3);
  assert.equal(strikeSpare.complete, true);
  assert.deepEqual(strikeSpare.frames[2].marks, ['X', '3', '/']);
  assert.equal(strikeSpare.total, 20);
  const spare = scoreCard([0, 0, 0, 0, 6, 4], 3);
  assert.deepEqual(spare.next, {frame: 3, ball: 3, fullRack: true, standing: 10});
  assert.equal(scoreCard([0, 0, 0, 0, 6, 4, 10], 3).frames[2].marks.join(' '), '6 / X');
  const open = scoreCard([0, 0, 0, 0, 6, 3], 3);
  assert.equal(open.complete, true);
  assert.equal(open.total, 9);
});

test('3, 5 and 10 frame matches each treat their own last frame as the tenth', () => {
  for (const frames of strikeFrameOptions) {
    const rolls = [...Array((frames - 1) * 2).fill(4), 10, 10, 10];
    const card = scoreCard(rolls, frames);
    assert.equal(card.complete, true, frames + ' frames');
    assert.equal(card.total, (frames - 1) * 8 + 30);
  }
});
