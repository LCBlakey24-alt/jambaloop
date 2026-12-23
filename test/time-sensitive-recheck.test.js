import test from 'node:test';
import assert from 'node:assert/strict';
import {timeSensitiveRecheck} from '../time-sensitive-recheck-2026-12-01.js';
import {reviewedNewsBooleanDecember1} from '../verified-news-boolean-2026-12-01.js';
import {makeQuestions, questionCategories, questionLevelAudit, packSourceFor} from '../questions.js';
import {verifiedChoiceQuestions} from '../verified-questions.js';
import {reviewedArtGames} from '../verified-art-games-2026-11-29.js';
import {reviewedEasyReplay} from '../verified-easy-replay-2026-11-29.js';
import {reviewedSupplyNovember30} from '../verified-supply-2026-11-30.js';
import {reviewedThinCellsA} from '../verified-thin-a-2026-11-30.js';
import {reviewedThinCellsB} from '../verified-thin-b-2026-11-30.js';
import {reviewedThinCNovember30} from '../verified-thin-c-2026-11-30.js';
import {soCloseBank} from '../so-close-bank.js';
import {comparisons} from '../more-less-bank.js';
import {rareFindBank} from '../rare-find-bank.js';
import {questionHistoryId} from '../public/question-history.js';
import {inQuestionBand} from '../public/play-controls.js';
import {correctedRow, retiredReason} from '../question-levels.js';
import {servedRows} from './served-question-helpers.js';

const {checkedOn, entries, editionDated, stable, corrections} = timeSensitiveRecheck;
const isoDate = /^\d{4}-\d{2}-\d{2}$/;
// A prompt is self-dating when it names a year, a season such as 2025–26, or an as-of date.
const datedPrompt = /\b(1[0-9]{3}|20[0-9]{2})\b|\bas of\b/i;
// Strong signals that an answer depends on who currently holds a record, title or place.
const currentHolder = /\b(current|currently|reigning|incumbent|(?<!to )latest(?! first)|newest|nowadays|(?:so far|to date)(?=[?.,!])|all-time|world record|(?:has |have )?won (?:the )?most|more \w+ cups|holds? the [^?.]*record|share the record|last (?:win|won)|the most (?:men’s |women’s )?(?:world cups|stanley cups|super bowls|olympic|titles|medals|championships|constructors|times|gold))/i;

const answerText = question => question.type === 'boolean' ? String(question.correct === 0)
  : question.type === 'estimate' ? `${question.correct} ${question.unit}`
  : question.type === 'order' ? question.correct.map(index => question.options[index]).join(' > ')
  : question.options[question.correct];

// Every live row the shared, So Close, More or Less and Rare Find selectors can serve.
const live = [];
for (const category of questionCategories) {
  for (const format of ['choice', 'boolean', 'estimate', 'order']) {
    for (const question of makeQuestions(category, Infinity, new Set(), format, true, 'standard', 'mixed')) {
      live.push({bank: 'trivia', category, format, prompt: question.prompt, answer: answerText(question)});
    }
  }
}
for (const row of soCloseBank) live.push({bank: 'soclose', category: row.category, format: 'estimate', prompt: row.prompt, answer: `${row.answer} ${row.unit}`, record: row});
for (const row of rareFindBank) live.push({bank: 'rare', category: row.category, prompt: row.prompt, answer: row.answers.join(', '), record: row});
for (const row of comparisons) live.push({bank: 'moreless', category: row.category, prompt: row.prompt, record: row});

// Structured records keep their mayChange/asOf metadata; the shared selector strips it.
const structured = [
  ...Object.values(verifiedChoiceQuestions).flat(),
  ...[reviewedArtGames, reviewedEasyReplay, reviewedSupplyNovember30, reviewedThinCellsA, reviewedThinCellsB, reviewedThinCNovember30, reviewedNewsBooleanDecember1]
    .flatMap(pack => Object.values(pack).flat()),
  ...soCloseBank, ...comparisons, ...rareFindBank,
];
const structuredByPrompt = new Map(structured.map(row => [row.prompt, row]));
const registered = new Map(entries.map(entry => [entry.prompt, entry]));
const editionById = new Map(editionDated.map(entry => [entry.id, entry]));

test('every registered time-sensitive question is still live with the answer that was re-checked', () => {
  assert.equal(checkedOn, '2026-12-01');
  assert.ok(entries.length >= 50, `${entries.length} registered rows`);
  assert.equal(registered.size, entries.length, 'no duplicate prompts in the register');
  for (const entry of entries) {
    // Retired on 23 December 2026: out of the draw, so nothing to re-check until it returns.
    if (entry.bank === 'trivia' && retiredReason(entry.category, entry.format, entry.prompt)) {
      assert.ok(!live.some(row => row.bank === 'trivia' && row.category === entry.category && row.prompt === entry.prompt), entry.prompt);
      continue;
    }
    // Two of them now say "As of 2026" in the question itself (question-corrections-2026-12-23.js).
    const asked = correctedRow(entry.category, entry.format, entry.prompt)?.[0] ?? entry.prompt;
    const matches = live.filter(row => row.bank === entry.bank && row.prompt === asked);
    assert.equal(matches.length, 1, `${entry.prompt} is served exactly once by ${entry.bank}`);
    const [row] = matches;
    assert.equal(row.answer, entry.answer, `${entry.prompt}: answer changed since the re-check; re-verify it`);
    assert.equal(row.category, entry.category, entry.prompt);
    if (entry.format) assert.equal(row.format, entry.format, entry.prompt);
  }
});

test('every registered row names a year in its prompt or carries mayChange with an as-of date', () => {
  for (const entry of entries) {
    assert.ok(['record', 'holder', 'count', 'venue', 'rule', 'population'].includes(entry.kind), entry.prompt);
    assert.ok(['fetched', 'searched', 'standing'].includes(entry.method), entry.prompt);
    assert.equal(entry.verdict, 'confirmed', entry.prompt);
    assert.ok(entry.note?.length > 5, entry.prompt);
    if (entry.method !== 'standing') assert.equal(new URL(entry.source).protocol, 'https:', entry.prompt);
    else assert.ok(entry.source === null || new URL(entry.source).protocol === 'https:', entry.prompt);
    const dated = datedPrompt.test(entry.prompt) || (entry.mayChange === true && isoDate.test(entry.asOf) && entry.asOf <= checkedOn);
    assert.ok(dated, `${entry.prompt} needs a year or mayChange/asOf`);
  }
});

test('every current-holder or record prompt in the live banks is dated, carries asOf, or is registered', () => {
  const stablePrompts = new Set(stable.map(entry => entry.prompt));
  const hits = live.filter(row => currentHolder.test(row.prompt));
  assert.ok(hits.length >= 15, 'the guard still finds the known record questions');
  for (const row of hits) {
    const record = structuredByPrompt.get(row.prompt);
    const covered = datedPrompt.test(row.prompt) || stablePrompts.has(row.prompt)
      || (registered.get(row.prompt)?.mayChange && isoDate.test(registered.get(row.prompt).asOf))
      || (record?.mayChange && isoDate.test(record.asOf ?? ''));
    assert.ok(covered, `undated time-sensitive prompt: ${row.prompt}`);
  }
  for (const prompt of stablePrompts) assert.ok(live.some(row => row.prompt === prompt), prompt);
});

test('every structured record flagged mayChange has an as-of date', () => {
  const flagged = structured.filter(row => row.mayChange === true);
  assert.ok(flagged.length > 100);
  for (const row of flagged) {
    const asOf = row.asOf ?? editionById.get(row.id)?.asOf;
    assert.ok(isoDate.test(asOf ?? ''), `${row.id ?? row.prompt} is flagged mayChange without asOf`);
    assert.ok(asOf <= checkedOn, row.id);
    // An edition date recorded here must be the date the record says its source was checked.
    if (!row.asOf && row.verifiedOn) assert.equal(asOf, row.verifiedOn, row.id);
  }
  for (const {id} of editionDated) assert.ok(structured.some(row => row.id === id && row.mayChange && !row.asOf), `${id} still needs its edition date`);
});

test('the Formula 1 constructors order no longer ties Williams and Mercedes', () => {
  const [correction] = corrections;
  const question = makeQuestions('f1', Infinity, new Set(), 'order', false, 'standard', 'mixed').find(row => row.prompt === correction.prompt);
  assert.ok(question, 'the corrected question is still served');
  assert.deepEqual(question.correct.map(index => question.options[index]), correction.after);
  assert.ok(!question.options.includes('Mercedes'));
  assert.equal(packSourceFor(correction.prompt), correction.source);
  assert.deepEqual(questionLevelAudit(), []);
});

test('World News true/false hard now holds at least ten sourced, dated questions', () => {
  const hard = makeQuestions('news', Infinity, new Set(), 'boolean', false, 'standard', 'hard');
  assert.ok(hard.length >= 10, `news/boolean/hard has ${hard.length}`);
  assert.ok(hard.every(row => inQuestionBand(row.difficulty, 'hard')));
  const whole = makeQuestions('news', Infinity, new Set(), 'boolean', false, 'standard', 'mixed');
  const added = reviewedNewsBooleanDecember1.news;
  assert.deepEqual(Object.keys(reviewedNewsBooleanDecember1), ['news']);
  assert.equal(new Set(added.map(row => row.id)).size, added.length);
  assert.ok(added.some(row => row.answer === true) && added.some(row => row.answer === false), 'both answers occur');
  const existing = live.filter(row => !added.some(item => item.prompt === row.prompt)).map(row => questionHistoryId(row.prompt));
  for (const row of added) {
    assert.equal(row.type, 'boolean', row.id);
    assert.ok([5, 6].includes(row.difficulty), row.id);
    assert.equal(typeof row.answer, 'boolean', row.id);
    assert.match(row.prompt, /\b20(2[3-6])\b|Super Bowl LX/, `${row.id} names its year`);
    assert.ok(row.prompt.length <= 140, row.id);
    assert.ok(row.evidence.length > 20 && row.factualScope.length > 10, row.id);
    assert.equal(row.verifiedOn, '2026-12-01', row.id);
    assert.equal(row.status, 'verified', row.id);
    assert.equal(row.mayChange, false, row.id);
    assert.equal(new URL(row.source).protocol, 'https:', row.id);
    assert.ok(!existing.includes(questionHistoryId(row.prompt)), `${row.id} duplicates an existing prompt`);
    const [served] = servedRows('news', [row]);
    if (!served) continue;
    const dealt = whole.find(question => question.prompt === row.prompt);
    assert.ok(dealt, `${row.id} reaches the draw`);
    assert.equal(dealt.correct, row.answer ? 0 : 1, row.id);
    assert.equal(dealt.difficulty, served.difficulty, row.id);
    assert.equal(packSourceFor(row.prompt), row.source, row.id);
  }
  // An unseen new question is preferred to ones already played.
  const target = servedRows('news', added).find(row => inQuestionBand(row.difficulty, 'hard'));
  const seen = new Set(hard.filter(row => row.prompt !== target.prompt).map(row => questionHistoryId(row.prompt)));
  assert.equal(makeQuestions('news', 1, seen, 'boolean', false, 'standard', 'hard')[0].prompt, target.prompt);
});
