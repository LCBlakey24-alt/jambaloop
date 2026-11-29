import assert from 'node:assert/strict';
import test from 'node:test';
import { makeQuestions } from '../questions.js';
import { verifiedNewsNovember29 } from '../verified-news-2026-11-29.js';
import { questionAudit } from '../verified-questions.js';

test('the dated World News batch has complete review records and is reachable in live selection', () => {
  assert.equal(verifiedNewsNovember29.length, 26);
  assert.deepEqual(questionAudit({news: verifiedNewsNovember29}), []);
  const live = new Map(makeQuestions('news', Infinity).map(q => [q.prompt, q]));
  for (const row of verifiedNewsNovember29) {
    assert.match(row.prompt, /202[3-6]/);
    const dealt = live.get(row.prompt);
    assert.equal(dealt.options[dealt.correct], row.answer);
    assert.ok(Number.isInteger(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 6);
  }
});
