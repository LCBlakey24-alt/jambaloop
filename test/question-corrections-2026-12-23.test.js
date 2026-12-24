// The second read of every question, 23 December 2026 (docs/QUESTION_FACT_CHECK_2026-12-23.md):
// corrected wordings replace the old ones everywhere, and a link is shown only to a page
// on which the answer was found.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boardExpert} from '../board-questions.js';
import {confirmedPages, confirmedSource} from '../confirmed-sources.js';
import {questionCorrections} from '../question-corrections-2026-12-23.js';
import {currentRows, retiredReason} from '../question-levels.js';
import {authoredRowsForAudit, choiceRowsForAudit, formatRowsForAudit, makeQuestions, questionCategories} from '../questions.js';
import {sameFactPrompts} from '../same-fact-prompts-2026-12-23.js';
import {triviaFactId} from '../related-trivia-facts.js';
import {gridQuestionCatalogue} from '../grid-gambit-bank.js';
import {rareFindBank} from '../rare-find-bank.js';
import {soCloseBank} from '../so-close-bank.js';

const fixes = Object.entries(questionCorrections).flatMap(([topic, byFormat]) => Object.entries(byFormat)
  .flatMap(([format, rows]) => rows.map(row => ({topic, format, ...row}))));
const authored = authoredRowsForAudit();
const authoredKeys = new Set(authored.map(({category, format, row}) => [category, format, row[0]].join('|')));
// Every row the shared draw can hold, and one long evening in each topic.
const served = new Map([
  ...formatRowsForAudit(),
  ...choiceRowsForAudit().map(row => ({format: 'choice', ...row})),
  ...Object.entries(boardExpert).flatMap(([category, formats]) => Object.entries(formats).flatMap(([format, row]) =>
    currentRows(category, format, [Object.assign([...row], {difficulty: 6})]).map(now => ({category, format, row: [...now]})))),
].map(({category, format, row}) => [[category, format, row[0]].join('|'), row]));
const drawn = questionCategories.flatMap(topic => makeQuestions(topic, 5000, new Set(), 'mixed', true)
  .map(question => ({topic, ...question})));
const oldWordings = new Set(fixes.filter(({was, now}) => was !== now[0]).map(({topic, format, was}) => [topic, format, was].join('|')));
const listed = JSON.parse(readFileSync(new URL('../confirmed-sources-2026-12-23.json', import.meta.url), 'utf8'));
// Questions that belong to one game rather than to the shared library.
const elsewhere = new Set([...gridQuestionCatalogue, ...rareFindBank, ...soCloseBank.map(row => ({prompt: row[0] ?? row.prompt}))].map(row => row.prompt));
const links = [...Object.keys(listed.questions), ...Object.values(listed.several).flat(), ...Object.values(listed.comparisons).flat()];

test('every correction belongs to a real question and is complete', () => {
  assert.ok(fixes.length >= 200);
  const reasons = new Set(['wrong', 'twoAnswers', 'unclear', 'givesAway', 'dated', 'wording']);
  for (const {topic, format, was, now, why} of fixes) {
    assert.ok(reasons.has(why), was);
    assert.ok(authoredKeys.has([topic, format, was].join('|')), `No such question in ${topic} ${format}: ${was}`);
    if (format === 'choice' || format === 'order') {
      const options = now.slice(1);
      assert.equal(options.length, 4, was);
      assert.equal(new Set(options.map(option => option.toLowerCase())).size, 4, was);
    } else if (format === 'estimate') {
      const [, answer, , min, max] = now;
      assert.ok(min < answer && answer < max, was);
    } else assert.equal(typeof now[1], 'boolean', was);
  }
});

test('corrected wordings read as questions, not as notes to an editor', () => {
  for (const {now, was} of fixes) {
    const words = now.filter(value => typeof value === 'string');
    for (const text of words) {
      assert.doesNotMatch(text, /\bdrop the\b|duplicate|#\d{3,}|\bFIX\b|\boption\b.*→|\||\s{2}|^\s|\s$/i, was);
      assert.doesNotMatch(text, /["']/, `Straight quote marks in: ${text}`);
      assert.equal((text.match(/“/g) ?? []).length, (text.match(/”/g) ?? []).length, `Unpaired quote marks in: ${text}`);
    }
    assert.match(now[0], /^[“‘\p{Lu}\d]/u, was);
    assert.match(now[0], /[.?!:]”?$/, was);
  }
});

test('players are asked the corrected question and never the old one', () => {
  let asked = 0;
  for (const {topic, format, was, now} of fixes) {
    if (was !== now[0]) assert.ok(!served.has([topic, format, was].join('|')), `Still asked in ${topic}: ${was}`);
    if (retiredReason(topic, format, was)) continue;
    assert.deepEqual(served.get([topic, format, now[0]].join('|')), now, `${topic}: ${now[0]}`);
    asked++;
  }
  for (const {topic, type, prompt} of drawn) assert.ok(!oldWordings.has([topic, type, prompt].join('|')), `Drawn in ${topic}: ${prompt}`);
  assert.ok(asked >= 200, `${asked} corrected questions are in the draw`);
});

test('a fact asked in several ways counts as one question for an evening', () => {
  const current = new Set([...served.values()].map(([prompt]) => prompt));
  for (const family of sameFactPrompts) {
    assert.ok(family.length > 1 && new Set(family).size === family.length, family[0]);
    assert.equal(new Set(family.map(triviaFactId)).size, 1, family.join(' / '));
  }
  assert.ok(sameFactPrompts.filter(family => family.some(prompt => current.has(prompt))).length > 100);
});

test('links go to named pages, never to sites anybody can edit or to other quizzes', () => {
  assert.ok(links.length > 1000 && confirmedPages().length > 1000);
  for (const link of links) {
    const {protocol, hostname, pathname} = new URL(link);
    assert.ok(protocol === 'https:' || protocol === 'http:', link);
    assert.doesNotMatch(hostname, /wikipedia|wikimedia|fandom|wikia|quora|reddit|answers\.com|quizlet|sporcle|funtrivia|triviaplaying|blogspot|kiddle|pinterest|facebook/, link);
    assert.ok(pathname.length > 1 || hostname.split('.').length > 2 || /\.(org|com|uk|gov|net)$/.test(hostname), link);
  }
});

test('every link belongs to a question that is still asked, word for word', () => {
  const known = new Set(authored.filter(row => !row.retired).map(({row}) => row[0]));
  for (const {now} of fixes) known.add(now[0]);
  const stray = Object.values(listed.questions).flat().filter(prompt => !known.has(prompt) && !elsewhere.has(prompt));
  assert.deepEqual(stray, []);
  for (const [prompt] of served.values()) {
    const link = confirmedSource(prompt);
    if (link) assert.ok(listed.questions[link].includes(prompt), prompt);
  }
});

test('most questions carry a confirmed page', () => {
  const questions = [...new Set([...served.values()].map(([prompt]) => prompt))];
  const linked = questions.filter(confirmedSource).length;
  assert.ok(linked / questions.length > 0.85, `${linked} of ${questions.length}`);
});
