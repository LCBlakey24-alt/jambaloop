import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQuestionTargetInventory, QUESTION_TARGET, LEVEL_TARGET, LEVELS, FORMATS } from '../scripts/question-target-inventory.mjs';

test('question target inventory covers the 26 standard topics, excluding Mixed Bag', () => {
  const report = buildQuestionTargetInventory();
  assert.equal(report.rules.targetTopics, 26);
  assert.equal(report.rules.everydayTopics, 18);
  assert.equal(report.rules.specialistTopics, 8);
  assert.equal(report.topics.some(topic => topic.id === 'mixed'), false);
  assert.equal(report.rules.targetPerTopic, QUESTION_TARGET);
  assert.equal(report.rules.targetPerLevel, LEVEL_TARGET);
});

test('four formats share one distinct-fact topic total and expose all six levels', () => {
  const report = buildQuestionTargetInventory();
  for (const topic of report.topics) {
    assert.deepEqual(Object.keys(topic.byLevel).map(Number), LEVELS);
    assert.deepEqual(Object.keys(topic.byFormat), FORMATS);
    assert.equal(topic.total, Object.values(topic.byLevel).reduce((sum, count) => sum + count, 0) + topic.ungraded);
  }
});

test('14 December Geography batches complete the 300-fact target across all six levels', () => {
  const report = buildQuestionTargetInventory();
  const geography = report.topics.find(topic => topic.id === 'geography');
  assert.equal(geography.total, 300);
  assert.deepEqual(geography.byLevel, {1: 50, 2: 50, 3: 50, 4: 50, 5: 50, 6: 50});
  assert.deepEqual(geography.byFormat, {choice: 147, boolean: 71, estimate: 48, order: 34});
  assert.equal(geography.meetsTopicTarget, true);
  assert.equal(geography.meetsAllLevelTargets, true);
});

test('family and challenge editions are reported separately from standard target totals', () => {
  const report = buildQuestionTargetInventory();
  assert.ok(report.separateEditions);
  assert.equal(report.rules.familyAndChallengeAreSeparateEditions, true);
});

test('grade audit is surfaced rather than silently treating invalid levels as ready', () => {
  const report = buildQuestionTargetInventory();
  assert.ok(Array.isArray(report.gradeAuditErrors));
  assert.equal(report.summary.topicsFullyReady <= report.rules.targetTopics, true);
});

test('repeated facts across formats and Board Expert do not create artificial level conflicts', () => {
  const report = buildQuestionTargetInventory();
  assert.equal(report.totals.levelConflicts, 0);
  assert.equal(report.totals.ungraded, 0);
});

test('14 December Books & Stories batches add eighty-six source-checked distinct facts and complete the topic target', () => {
  const report = buildQuestionTargetInventory();
  const books = report.topics.find(topic => topic.id === 'books');
  assert.ok(books);
  assert.equal(books.total, 300);
  assert.deepEqual(books.byLevel, {1: 50, 2: 50, 3: 50, 4: 50, 5: 50, 6: 50});
  assert.deepEqual(books.byFormat, {choice: 158, boolean: 61, estimate: 44, order: 37});
  assert.equal(books.meetsTopicTarget, true);
  assert.equal(books.meetsAllLevelTargets, true);
});

test('14 December Music batches add eighty-two source-checked distinct facts and complete the topic target', () => {
  const report = buildQuestionTargetInventory();
  const music = report.topics.find(topic => topic.id === 'music');
  assert.ok(music);
  assert.equal(music.total, 300);
  assert.deepEqual(music.byLevel, {1: 50, 2: 50, 3: 50, 4: 50, 5: 50, 6: 50});
  assert.deepEqual(music.byFormat, {choice: 174, boolean: 53, estimate: 40, order: 33});
  assert.equal(music.meetsTopicTarget, true);
  assert.equal(music.meetsAllLevelTargets, true);
});

test('20 December field notes complete the Science & Nature target with 34 more facts', () => {
  const report = buildQuestionTargetInventory();
  const science = report.topics.find(topic => topic.id === 'science');
  assert.ok(science);
  assert.equal(science.total, 300);
  assert.equal(science.meetsAllLevelTargets, true);
  assert.deepEqual(science.byLevel, {1: 50, 2: 50, 3: 50, 4: 50, 5: 50, 6: 50});
  assert.deepEqual(science.byFormat, {choice: 177, boolean: 53, estimate: 36, order: 34});
});

test('conflicting level assignments are listed and excluded from level counts', () => {
  const report = buildQuestionTargetInventory();
  for (const topic of report.topics) {
    assert.equal(topic.levelConflictDetails.length, topic.levelConflicts);
    assert.ok(topic.ungraded >= topic.levelConflicts);
  }
});
