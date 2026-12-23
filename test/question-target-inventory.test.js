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

// On 23 December 2026 every question was put on one level scale and the unfit
// ones left the draw, so a topic no longer holds exactly 50 facts at each level.
// What still has to hold is the topic total and a real choice at every level.
function assertTopicComplete(id) {
  const report = buildQuestionTargetInventory();
  const topic = report.topics.find(item => item.id === id);
  assert.ok(topic, id);
  assert.ok(topic.total >= QUESTION_TARGET, `${id}: ${topic.total} facts`);
  assert.equal(topic.meetsTopicTarget, true, id);
  for (const level of LEVELS) assert.ok(topic.byLevel[level] >= 15, `${id} level ${level}: ${topic.byLevel[level]} facts`);
  for (const format of FORMATS) assert.ok(topic.byFormat[format] >= 30, `${id} ${format}: ${topic.byFormat[format]} facts`);
}

test('four formats share one distinct-fact topic total and expose all six levels', () => {
  const report = buildQuestionTargetInventory();
  for (const topic of report.topics) {
    assert.deepEqual(Object.keys(topic.byLevel).map(Number), LEVELS);
    assert.deepEqual(Object.keys(topic.byFormat), FORMATS);
    assert.equal(topic.total, Object.values(topic.byLevel).reduce((sum, count) => sum + count, 0) + topic.ungraded);
  }
});

test('Geography keeps its 300-fact target with facts at all six levels', () => assertTopicComplete('geography'));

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

test('Books & Stories keeps its 300-fact target with facts at all six levels', () => assertTopicComplete('books'));

test('Music keeps its 300-fact target with facts at all six levels', () => assertTopicComplete('music'));

test('Science & Nature keeps its 300-fact target with facts at all six levels', () => assertTopicComplete('science'));

test('conflicting level assignments are listed and excluded from level counts', () => {
  const report = buildQuestionTargetInventory();
  for (const topic of report.topics) {
    assert.equal(topic.levelConflictDetails.length, topic.levelConflicts);
    assert.ok(topic.ungraded >= topic.levelConflicts);
  }
});
