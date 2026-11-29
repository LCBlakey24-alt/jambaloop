import assert from 'node:assert/strict';
import test from 'node:test';
import { questionLevelBadge } from '../public/question-level.js';

test('ungraded custom questions and invalid levels never acquire a default or unsafe badge', () => {
  for (const value of [undefined, null, 0, 7, '2', '<script>', 2.5]) assert.equal(questionLevelBadge(value), '');
  for (const grade of [1, 2, 3, 4, 5, 6]) assert.match(questionLevelBadge(grade), new RegExp('>Level '+grade+'<'));
});
