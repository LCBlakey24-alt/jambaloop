import assert from 'node:assert/strict';
import test from 'node:test';
import {rareDataDecember06} from '../rare-find-data-2026-12-06.js';
import {answerMapFor, normaliseRare, rareFindBank, selectRarePrompt} from '../rare-find-bank.js';
import {inQuestionBand} from '../public/play-controls.js';

const answerKey = answers => [...answers].map(normaliseRare).sort().join('|');
const newIds = new Set(rareDataDecember06.map(row => row.id));

// The second 6 December pass. Floors stop this file shrinking; the whole-bank floor lives
// in rare-find-depth.test.js.
test('the second 6 December pass adds sets to every band', () => {
  assert.ok(rareDataDecember06.length >= 86, `${rareDataDecember06.length} second-pass sets`);
  const floors = {easy: 25, medium: 29, hard: 32};
  for (const [band, floor] of Object.entries(floors)) {
    const added = rareDataDecember06.filter(row => inQuestionBand(row.difficulty, band));
    assert.ok(added.length >= floor, `${band} gained ${added.length}`);
  }
});

test('every second-pass set is sourced or derived, reviewed, alias-safe and new', () => {
  const older = rareFindBank.filter(row => !newIds.has(row.id));
  const olderKeys = new Set(older.map(row => answerKey(row.answers)));
  const olderPrompts = new Set(older.map(row => normaliseRare(row.prompt)));
  const keys = new Set();
  for (const added of rareDataDecember06) {
    const row = rareFindBank.find(item => item.id === added.id);
    assert.ok(row, `${added.id} is in the assembled bank`);
    if (row.status === 'derived') {
      assert.ok(row.derivation, `${row.id} explains its derivation`);
      assert.equal(row.category, 'Maths', `${row.id}: only arithmetic is derived without a source`);
      assert.equal(row.source, undefined, row.id);
    } else {
      assert.equal(row.status, 'verified');
      assert.ok(row.source?.startsWith('https://'), `${row.id} has a source`);
    }
    for (const url of row.sources ?? []) assert.ok(url.startsWith('https://'), row.id);
    assert.equal(row.verifiedOn, '2026-12-06');
    assert.equal(row.reviewedOn, '2026-12-06');
    assert.equal(row.mayChange, false, `${row.id}: time-bound lists name their year instead`);
    if (/20\d\d/.test(row.id) || row.yearNamed) {
      assert.ok(row.yearNamed && row.prompt.includes(String(row.yearNamed)), `${row.id} names its year`);
    }
    assert.ok(row.evidence && row.factualScope, row.id);
    assert.ok(row.prompt.endsWith('.'), row.id);
    assert.ok(row.answers.length >= 3 && row.answers.length <= 32, row.id);
    assert.equal(row.counts, undefined, 'room scoring only, no invented frequencies');
    assert.ok(!olderKeys.has(answerKey(row.answers)), `${row.id} duplicates an older answer set`);
    assert.ok(!keys.has(answerKey(row.answers)), `${row.id} duplicates another second-pass set`);
    keys.add(answerKey(row.answers));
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

test('derived arithmetic sets hold exactly the numbers their prompts describe', () => {
  const values = id => rareDataDecember06.find(row => row.id === id).answers.map(Number);
  assert.deepEqual(values('factors-of-twenty-four'), [1, 2, 3, 4, 6, 8, 12, 24]);
  assert.deepEqual(values('primes-thirty-to-sixty'), [31, 37, 41, 43, 47, 53, 59]);
  assert.deepEqual(values('fibonacci-numbers-to-one-hundred'), [1, 2, 3, 5, 8, 13, 21, 34, 55, 89]);
  assert.deepEqual(values('triangular-numbers-to-fifty-five'), [1, 3, 6, 10, 15, 21, 28, 36, 45, 55]);
  assert.equal(values('powers-of-two-to-1024').at(-1), 1024);
});

test('spot checks: typed answers match the right canonical entry', () => {
  const map = id => answerMapFor(rareFindBank.find(row => row.id === id));
  assert.equal(map('va-chinese-zodiac-animals').get(normaliseRare('Rooster')), 'Cockerel');
  assert.equal(map('tfl-eleven-tube-lines').get(normaliseRare('Hammersmith and City')), 'Hammersmith & City');
  assert.equal(map('royal-parks-eight-london').get(normaliseRare('St James Park')), 'St James’s Park');
  assert.equal(map('powers-of-two-to-1024').get(normaliseRare('1,024')), '1024');
  assert.equal(map('powers-of-two-to-1024').get(normaliseRare('one thousand and twenty four')), '1024');
  assert.equal(map('usgs-plate-boundary-types').get(normaliseRare('destructive')), 'Convergent');
});

test('Hard room selection never deals an easier set, even when every Hard set has been seen', () => {
  const hard = rareFindBank.filter(row => inQuestionBand(row.difficulty, 'hard'));
  const seen = new Set(hard.map(row => row.historyId));
  for (let i = 0; i < 40; i++) assert.ok(inQuestionBand(selectRarePrompt(seen, 'room', new Set(), 'hard').difficulty, 'hard'));
});
