import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedDepthFour} from '../verified-depth-4-2026-12-01.js';
import {questionHistoryId} from '../public/question-history.js';
import {makeQuestions} from '../questions.js';

const rows = Object.values(reviewedDepthFour).flat();
const byId = new Map(rows.map(row => [row.id, row]));
const corrected = [
  {
    id: 'depth4-tech-websites-easy', category: 'technology',
    before: 'Order these internet services by public launch, earliest first.',
    after: 'Order these internet services by when their earliest versions began operating, earliest first.',
    answer: ['Google', 'Facebook', 'YouTube', 'Twitter'],
    history: 'q1-23d137cb',
  },
  {
    id: 'depth4-news-elections-2024', category: 'news',
    before: 'Order these 2024 national elections by when voting began, earliest first.',
    after: 'Order these 2024 national elections by their main polling date (first phase for India), earliest first.',
    answer: ['Taiwan presidential election', 'Indian general election', 'UK general election', 'US presidential election'],
    history: 'q1-b80d90e0',
  },
];

for (const item of corrected) {
  test(`${item.id} uses one supported chronological milestone`, () => {
    const row = byId.get(item.id);
    assert.equal(row.prompt, item.after);
    assert.deepEqual(row.answer, item.answer);
    assert.equal(row.status, 'verified');
  });

  test(`${item.id} retains replay history after its wording correction`, () => {
    assert.equal(questionHistoryId(item.before), item.history);
    assert.equal(questionHistoryId(item.after), item.history);
    // A returning player should not receive the renamed question as unseen.
    const all = makeQuestions(item.category, Infinity, new Set(), 'order', false, 'standard', 'mixed');
    const seen = new Set([item.history]);
    const unseen = makeQuestions(item.category, all.length - 1, seen, 'order', false, 'standard', 'mixed');
    assert.equal(unseen.length, all.length - 1);
    assert.ok(all.some(question => question.prompt === item.after));
    assert.ok(!unseen.some(question => question.prompt === item.after));
  });
}

test('Depth 4 publication and statue metadata use the opened sources precisely', () => {
  const wifi = byId.get('depth4-tech-wifi-standards');
  assert.match(wifi.evidence, /20 January 2000/);
  assert.deepEqual(wifi.answer, ['802.11b', '802.11g', '802.11n', '802.11ac']);
  const statues = byId.get('depth4-art-statue-heights');
  assert.match(statues.factualScope, /external architectural pedestals/);
  assert.match(statues.factualScope, /integral carved base/);
  const carols = byId.get('depth4-xmas-carols-by-date');
  assert.match(carols.evidence, /1816/);
  assert.match(carols.evidence, /1940/);
});

test('all 206 Depth 4 records now have primary corroboration, with no Wikipedia-only upgrade', () => {
  assert.equal(rows.length, 206);
  for (const row of rows) {
    assert.equal(row.status, 'verified', row.id);
    assert.equal(row.verifiedOn, '2026-12-01', row.id);
    assert.ok([row.source].flat().some(url => !url.startsWith('https://en.wikipedia.org/')), row.id);
  }
});
