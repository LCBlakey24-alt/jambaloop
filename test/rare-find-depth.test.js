import assert from 'node:assert/strict';
import test from 'node:test';
import {rareDepthDecember06} from '../rare-find-depth-2026-12-06.js';
import {answerMapFor, normaliseRare, rareFindBank, selectRarePrompt} from '../rare-find-bank.js';
import {inQuestionBand} from '../public/play-controls.js';

const answerKey = answers => [...answers].map(normaliseRare).sort().join('|');
const newIds = new Set(rareDepthDecember06.map(row => row.id));

// 78 room sets before 6 December 2026, 114 after the first pass and 200 after the second
// (rare-find-data-2026-12-06.js). These floors stop the bank shrinking.
test('the room bank keeps its size and a spread across every band', () => {
  assert.ok(rareFindBank.length >= 200, `${rareFindBank.length} room sets`);
  const floors = {easy: 70, medium: 64, hard: 66};
  for (const [band, floor] of Object.entries(floors)) {
    const rows = rareFindBank.filter(row => inQuestionBand(row.difficulty, band));
    assert.ok(rows.length >= floor, `${band}: ${rows.length}`);
    const added = rareDepthDecember06.filter(row => inQuestionBand(row.difficulty, band));
    assert.ok(added.length >= 7, `${band} gained ${added.length}`);
  }
});

test('every 6 December set is sourced or derived, reviewed, alias-safe and new', () => {
  const older = rareFindBank.filter(row => !newIds.has(row.id));
  const olderKeys = new Set(older.map(row => answerKey(row.answers)));
  const olderPrompts = new Set(older.map(row => normaliseRare(row.prompt)));
  assert.equal(new Set(rareFindBank.map(row => row.id)).size, rareFindBank.length);
  assert.equal(new Set(rareFindBank.map(row => row.historyId)).size, rareFindBank.length);
  for (const added of rareDepthDecember06) {
    const row = rareFindBank.find(item => item.id === added.id);
    assert.ok(row, `${added.id} is in the assembled bank`);
    if (row.status === 'derived') {
      assert.ok(row.derivation, `${row.id} explains its derivation`);
      assert.equal(row.category, 'Maths', `${row.id}: only arithmetic is derived without a source`);
    } else {
      assert.equal(row.status, 'verified');
      assert.ok(row.source?.startsWith('https://'), `${row.id} has a source`);
    }
    for (const url of row.sources ?? []) assert.ok(url.startsWith('https://'), row.id);
    assert.equal(row.verifiedOn, '2026-12-06');
    assert.equal(row.reviewedOn, '2026-12-06');
    assert.equal(row.mayChange, false, `${row.id}: time-bound lists name their year instead`);
    if (/20\d\d/.test(row.id)) assert.ok(row.yearNamed && row.prompt.includes(String(row.yearNamed)), `${row.id} names its year`);
    assert.ok(row.evidence && row.factualScope, row.id);
    assert.ok(row.prompt.endsWith('.'), row.id);
    assert.ok(row.answers.length >= 3 && row.answers.length <= 32, row.id);
    assert.equal(row.counts, undefined, 'room scoring only, no invented frequencies');
    assert.ok(!olderKeys.has(answerKey(row.answers)), `${row.id} duplicates an older answer set`);
    assert.ok(!olderPrompts.has(normaliseRare(row.prompt)), row.id);
    const map = answerMapFor(row);
    for (const answer of row.answers) assert.equal(map.get(normaliseRare(answer)), answer, row.id);
    for (const [canonical, aliases] of Object.entries(row.aliases)) {
      assert.ok(row.answers.includes(canonical), `${row.id} alias target ${canonical}`);
      for (const alias of aliases) assert.equal(map.get(normaliseRare(alias)), canonical, `${row.id}: ${alias}`);
    }
    assert.ok(row.nearMisses.length >= 3, `${row.id} lists plausible wrong answers`);
    for (const miss of row.nearMisses) assert.ok(!map.has(normaliseRare(miss)), `${row.id}: ${miss} must not score`);
  }
});

test('spot checks: typed answers match the right canonical entry', () => {
  const map = id => answerMapFor(rareFindBank.find(row => row.id === id));
  assert.equal(map('england-wales-bank-holidays-2026').get(normaliseRare('August bank holiday')), 'Summer bank holiday');
  assert.equal(map('wales-scotland-national-parks').get(normaliseRare('Snowdonia')), 'Eryri');
  assert.equal(map('uk-everyday-coins').get(normaliseRare('£2')), '£2');
  assert.equal(map('uk-everyday-coins').get(normaliseRare('2p')), '2p');
  assert.equal(map('cube-numbers-to-one-thousand').get(normaliseRare('1,000')), '1000');
  assert.equal(map('square-numbers-to-one-hundred').get(normaliseRare('sixty four')), '64');
  assert.equal(map('nasa-eight-moon-phases').get(normaliseRare('last quarter')), 'Third Quarter');
  assert.equal(map('cricket-dismissal-laws').get(normaliseRare('LBW')), 'Leg before wicket');
});

test('Easy room selection never deals a harder set, even when every Easy set has been seen', () => {
  const easy = rareFindBank.filter(row => inQuestionBand(row.difficulty, 'easy'));
  const seen = new Set(easy.map(row => row.historyId));
  for (let i = 0; i < 40; i++) assert.ok(inQuestionBand(selectRarePrompt(seen, 'room', new Set(), 'easy').difficulty, 'easy'));
});
