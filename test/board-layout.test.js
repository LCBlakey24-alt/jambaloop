import assert from 'node:assert/strict';
import test from 'node:test';
import { boardLengths, boardFork, boardCorners, boardIsCorner, boardSide } from '../public/board-route.js';

test('corner bonuses: every corner of the lap, on either lane, and nowhere else', () => {
  for (const spaces of boardLengths) {
    const fork = boardFork(spaces), side = boardSide(spaces);
    assert.deepEqual([fork.start, fork.rejoin], [side, side * 2], 'the lanes split at the first corner and rejoin at the second');
    const corners = [];
    for (let i = 1; i <= spaces; i++) if (boardIsCorner(spaces, i, 'power')) corners.push(i);
    assert.deepEqual(corners, boardCorners(spaces));
    // On Question Trail the later corners are four spaces further along.
    assert.equal(boardIsCorner(spaces, side * 3 + fork.extra, 'questions'), true);
  }
});
