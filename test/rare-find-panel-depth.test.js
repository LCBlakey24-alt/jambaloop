import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {panelBank, answerMapFor, normaliseRare, selectRarePrompt} from '../rare-find-bank.js';
import {inQuestionBand} from '../public/play-controls.js';

const raw = JSON.parse(readFileSync(new URL('../rare-panel-data.json', import.meta.url), 'utf8'));

// The panel grew from 15 to 77 measured categories on 6 December 2026, and to 89 on
// 12 December 2026 when 12 Hard categories were added. These floors stop it shrinking.
test('the research panel keeps its depth in every difficulty band', () => {
  assert.ok(panelBank.length >= 89, `${panelBank.length} panel categories`);
  assert.ok(panelBank.filter(row => inQuestionBand(row.difficulty, 'hard')).length >= 24, 'Hard panel tier');
  for (const band of ['easy', 'medium', 'hard']) {
    const rows = panelBank.filter(row => inQuestionBand(row.difficulty, band));
    assert.ok(rows.length >= 10, `${band} has ${rows.length} categories`);
  }
});

test('panel rows are unique, measured on 20 people and safe to match', () => {
  assert.equal(new Set(panelBank.map(row => row.id)).size, panelBank.length);
  assert.equal(new Set(panelBank.map(row => row.historyId)).size, panelBank.length);
  assert.equal(new Set(raw.map(row => row.category.toLowerCase())).size, raw.length);
  for (const row of raw) {
    assert.match(row.prompt, /\.$/, row.id);
    assert.ok(row.aliases && typeof row.aliases === 'object', row.id);
    assert.ok(Object.keys(row.counts).length >= 5, row.id);
    for (const [answer, count] of Object.entries(row.counts)) {
      assert.ok(Number.isInteger(count) && count >= 1 && count <= 20, `${row.id}: ${answer}=${count}`);
    }
  }
  for (const row of panelBank) {
    assert.equal(row.source, 'https://osf.io/jgcu6/');
    assert.equal(row.panelSize, 20);
    assert.doesNotThrow(() => answerMapFor(row), row.id);
  }
});

test('categories unsuitable for a family party stay out of the panel', () => {
  const excluded = ['alcoholic drink', 'drug', 'crime', 'violent crime', 'non-violent crime', 'disease', 'infectious disease',
    'psychological illness', 'symptom of illness', 'weapon', 'religion', 'religious building', 'political system',
    'negative emotion', 'negative personal quality'];
  const categories = raw.map(row => row.category.toLowerCase());
  for (const name of excluded) assert.ok(!categories.includes(name), name);
});

test('Hard panel selection serves only Hard categories, even after all have been seen', () => {
  const hard = panelBank.filter(row => inQuestionBand(row.difficulty, 'hard'));
  const seen = new Set(hard.map(row => row.historyId));
  for (let i = 0; i < 30; i++) {
    assert.ok(inQuestionBand(selectRarePrompt(seen, 'panel', new Set(), 'hard').difficulty, 'hard'));
  }
});

// PR #224's review found equivalent wordings scored as separate answers with
// different rarity (floor/floors, midday/noon/12pm, prom/proms, electronic
// book/books). Equivalent wordings share one canonical answer carrying the
// verbatim count of its most-named wording; counts are never summed.
const singular = text => normaliseRare(text).replace(/ies$/, 'y').replace(/(ches|shes|xes|ses)$/, m => m.slice(0, -2)).replace(/s$/, '');
test('no panel category splits a singular and plural into two measured answers', () => {
  for (const row of panelBank) {
    const seen = new Map();
    for (const answer of row.answers) {
      const key = singular(answer);
      assert.ok(!seen.has(key), `${row.id}: ${seen.get(key)} / ${answer}`);
      seen.set(key, answer);
    }
  }
});

test('equivalent wordings resolve to one canonical answer with its own measured count', () => {
  const byId = Object.fromEntries(panelBank.map(row => [row.id, row]));
  const cases = [
    ['panel-time-of-day', 'midday', 9, ['noon', '12pm', 'high noon']],
    ['panel-time-of-day', 'midnight', 6, ['12am']],
    ['panel-part-of-a-building', 'floor', 7, ['floors', 'storeys']],
    ['panel-social-gathering', 'prom', 1, ['proms']],
    ['panel-social-gathering', 'wedding', 6, ['marriage']],
    ['panel-reading-material', 'electronic book', 1, ['electronic books', 'ebook']],
    ['panel-building', 'flats', 12, ['apartment', 'apartment block']],
    ['panel-profession', 'actor', 2, ['actress']],
    ['panel-part-of-the-face', 'cheeks', 13, ['cheek']],
    ['panel-part-of-a-boat', 'cabin', 2, ['cabins']],
  ];
  for (const [id, canonical, count, variants] of cases) {
    const row = byId[id];
    assert.ok(row, id);
    assert.equal(row.counts[canonical], count, `${id}: ${canonical} keeps its verbatim count`);
    const map = answerMapFor(row);
    for (const variant of [canonical, ...variants]) {
      assert.equal(map.get(normaliseRare(variant)), canonical, `${id}: ${variant}`);
      if (variant !== canonical) assert.equal(row.counts[variant], undefined, `${id}: ${variant} is not a second measured answer`);
    }
  }
  // Clock readings ("3pm", "one o'clock") are unbounded and ambiguous; they are not measured answers.
  assert.ok(!byId['panel-time-of-day'].answers.some(answer => /\d|o'clock|^[ap]\.m\.$/.test(answer)));
  // "Name a kind of building" asks for kinds, not named landmarks.
  for (const landmark of ['big ben', 'buckingham palace', 'chrysler building', 'empire state building']) {
    assert.ok(!byId['panel-building'].answers.includes(landmark), landmark);
  }
  // Fractions with equal values (quarter, fourth, two eighths) cannot be measured as separate answers.
  assert.equal(byId['panel-fraction'], undefined);
});
