import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {buildLedger} from '../scripts/fact-check-ledger.mjs';
import {factCheckDecember2} from '../fact-check-2026-12-02.js';
import {factsCheckedOn} from '../public/content-date.js';

// The 1-5 December 2026 sample fact-check (docs/QUESTION_FACT_CHECK_SAMPLE_2026-12-05.md).
const ledger = buildLedger({withFactCheck: true});
const isWikipedia = url => /(^|\.)wikipedia\.org\//.test(new URL(url).hostname + '/');
const rowFor = entry => ledger.find(row => row.game === entry.game && row.prompt === entry.prompt && String(row.answer) === String(entry.answer));

test('every fact-check entry still matches a live question with the answer that was checked', () => {
  const stale = factCheckDecember2.entries.filter(entry => !rowFor(entry)).map(entry => `${entry.game}: ${entry.prompt}`);
  assert.deepEqual(stale, [], 'a checked question was reworded or its answer changed: re-check it and update docs/fact-check/checks-2026-12-02.json');
});

test('only an official page or a worked definition upgrades a row; Wikipedia or knowledge alone does not', () => {
  for (const entry of factCheckDecember2.entries) {
    const row = rowFor(entry);
    assert.equal(row.readToday, entry.method, entry.prompt);
    const official = entry.method === 'fetched' || entry.method === 'definition'
      || (entry.method === 'searched' && entry.sources.some(url => !isWikipedia(url)));
    if (official) assert.equal(row.why, `fact-check-${entry.method}`, entry.prompt);
    else assert.ok(!row.why.startsWith('fact-check-'), `${entry.prompt} was upgraded by a ${entry.method} read`);
    if (entry.method === 'searched' || entry.method === 'fetched') assert.ok(entry.sources.length > 0, `${entry.prompt} names no source`);
  }
});

test('the sample is recorded as a sample and the facts-checked date does not move for it', () => {
  const sampled = factCheckDecember2.entries.filter(entry => entry.groups.includes('sample'));
  assert.equal(sampled.length, 518);
  assert.ok(existsSync(new URL('../docs/QUESTION_FACT_CHECK_SAMPLE_2026-12-05.md', import.meta.url)));
  // A sample write-up is not a full review: its name must not match the pattern that
  // test/content-date.test.js uses to allow the lobby date to move.
  assert.doesNotMatch('QUESTION_FACT_CHECK_SAMPLE_2026-12-05.md', /^QUESTION_FACT_CHECK_(\d{4}-\d{2}-\d{2})\.md$/);
  assert.ok(!existsSync(new URL(`../docs/QUESTION_FACT_CHECK_${'2026-12-05'}.md`, import.meta.url)) || factsCheckedOn === '2026-12-05');
});

test('corrections stay applied and removed questions stay removed', () => {
  for (const fix of factCheckDecember2.corrections) {
    const row = ledger.find(candidate => candidate.prompt === fix.prompt);
    assert.ok(row, fix.prompt);
    assert.deepEqual(row.answer, fix.after, fix.prompt);
  }
  for (const gone of factCheckDecember2.removals) {
    assert.ok(!ledger.some(row => row.prompt === gone.prompt), `${gone.prompt} is back`);
  }
});

// The 5 December 2026 source pass (docs/QUESTION_SOURCES_2026-12-05.md).
test('every live factual row has a recorded source', () => {
  const unsourced = ledger.filter(row => row.why === 'no-source-added-or-changed-after-library-review').map(row => row.prompt);
  assert.deepEqual(unsourced, [], 'a factual row was added or changed without a source');
});

test('an upgraded check keeps its earlier read and was upgraded to an official read', () => {
  for (const entry of factCheckDecember2.entries.filter(candidate => candidate.earlier)) {
    assert.equal(entry.checkedOn, '2026-12-05', entry.prompt);
    assert.ok(['fetched', 'definition'].includes(entry.method), `${entry.prompt} was upgraded to ${entry.method}`);
    assert.ok(entry.sources.every(url => !isWikipedia(url)), `${entry.prompt} still cites Wikipedia after its upgrade`);
    assert.ok(entry.note, `${entry.prompt} has no note saying what the page states`);
  }
});
