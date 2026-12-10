import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {panelBank, answerMapFor, selectRarePrompt} from '../rare-find-bank.js';
import {inQuestionBand} from '../public/play-controls.js';

const raw = JSON.parse(readFileSync(new URL('../rare-panel-data.json', import.meta.url), 'utf8'));

// The panel grew from 15 to 77 measured categories on 6 December 2026, and to 90 on
// 10 December 2026 when 13 Hard categories were added. These floors stop it shrinking.
test('the research panel keeps its depth in every difficulty band', () => {
  assert.ok(panelBank.length >= 90, `${panelBank.length} panel categories`);
  assert.ok(panelBank.filter(row => inQuestionBand(row.difficulty, 'hard')).length >= 25, 'Hard panel tier');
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
