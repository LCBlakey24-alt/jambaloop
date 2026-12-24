// Fact-check ledger: every live factual row in every question game, with the
// pack it comes from, its status, the date it was last checked and its source.
//
//   node scripts/fact-check-ledger.mjs            summary and per-pack table
//   node scripts/fact-check-ledger.mjs --rows     one tab-separated line per row
//   node scripts/fact-check-ledger.mjs --json     the full ledger as JSON
//   node scripts/fact-check-ledger.mjs --class weak   only rows of one class
//
// Classes (each row has exactly one):
//   official - a recorded check of that row on or after 27 November 2026 that
//              names an official, primary or reference page other than Wikipedia,
//              or a derivation from such a page, or a definition checked by hand
//   library  - no record of its own: covered only by the 27 November 2026
//              library review, which was editorial (general knowledge, not sources)
//   weak     - Wikipedia is its only source, or it names a source that nobody
//              has recorded checking, or it has no source and was added or
//              changed after the library review
//
// A row re-read on 1-5 December against Wikipedia only, or from knowledge only,
// keeps its class; the summary counts those reads separately. --before shows
// the ledger as it stood before that fact-check.
//
// This is a provenance ledger. It does not judge whether an answer is right.
// It counts what each pack said of itself. Since 23 December 2026 the page a player
// is shown comes from confirmed-sources-2026-12-23.json instead, where every page was
// opened twice: docs/QUESTION_FACT_CHECK_2026-12-23.md.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {questionHistoryId} from '../public/question-history.js';
import {authoredRowsForAudit} from '../questions.js';
import {firstWording} from '../question-levels.js';
import {boardExpert} from '../board-questions.js';
import {difficultyQuestions} from '../difficulty-questions.js';
import {extraChoiceQuestions, extraBooleanQuestions} from '../question-expansion-v2.js';
import {sportChoice, sportBoolean, sportEstimate, sportOrder} from '../trivia-pack-sports.js';
import {screenChoice, screenBoolean, screenEstimate, screenOrder} from '../trivia-pack-screen.js';
import {topupChoice, topupBoolean} from '../trivia-pack-topups.js';
import {levels1} from '../trivia-levels-1.js';
import {levels2} from '../trivia-levels-2.js';
import {levels3} from '../trivia-levels-3.js';
import {levels4} from '../trivia-levels-4.js';
import {levels5} from '../trivia-levels-5.js';
import {levels6} from '../trivia-levels-6.js';
import {levels7} from '../trivia-levels-7.js';
import {levels8} from '../trivia-levels-8.js';
import {verifiedChoiceQuestions} from '../verified-questions.js';
import {verifiedNewsNovember29} from '../verified-news-2026-11-29.js';
import {verifiedNovember28} from '../verified-pack-2026-11-28.js';
import {reviewedDepthDecember10} from '../verified-depth-2026-12-10.js';
import {reviewedArtGames} from '../verified-art-games-2026-11-29.js';
import {reviewedEasyReplay} from '../verified-easy-replay-2026-11-29.js';
import {reviewedSupplyNovember30, reviewedChoicesNovember30} from '../verified-supply-2026-11-30.js';
import {reviewedThinCellsA} from '../verified-thin-a-2026-11-30.js';
import {reviewedThinCellsB} from '../verified-thin-b-2026-11-30.js';
import {reviewedThinCNovember30} from '../verified-thin-c-2026-11-30.js';
import {reviewedNewsBooleanDecember1} from '../verified-news-boolean-2026-12-01.js';
import {reviewedDepthOne} from '../verified-depth-1-2026-12-01.js';
import {reviewedDepth2December1} from '../verified-depth-2-2026-12-01.js';
import {reviewedDepth3December1} from '../verified-depth-3-2026-12-01.js';
import {reviewedDepthFour} from '../verified-depth-4-2026-12-01.js';
import {reviewedChoiceDepthOne} from '../verified-choice-1-2026-12-01.js';
import {reviewedChoiceDepth2} from '../verified-choice-2-2026-12-01.js';
import {reviewedChoiceSports} from '../verified-choice-sports-2026-12-01.js';
import {reviewedSportsDecember1} from '../verified-sports-2026-12-01.js';
import {reviewedThinTopicsDecember8} from '../verified-thin-topics-2026-12-08.js';
import {reviewedThinTopicsDecember8B} from '../verified-thin-topics-2026-12-08b.js';
import {mixDepthDecember9} from '../verified-mix-depth-2026-12-09.js';
import {reviewedRound3December12, familyMixRound3December12} from '../verified-round3-2026-12-12.js';
import {reviewedGeographyDecember14} from '../verified-geography-2026-12-14.js';
import {reviewedGeographyFormatsDecember14} from '../verified-geography-formats-2026-12-14.js';
import {reviewedGeographyExtraFormatsDecember14} from '../verified-geography-extra-formats-2026-12-14.js';
import {reviewedGeographyExtra2FormatsDecember14} from '../verified-geography-extra2-formats-2026-12-14.js';
import {reviewedGeographyIslandsFormatsDecember14} from '../verified-geography-islands-formats-2026-12-14.js';
import {reviewedGeographyFinalFormatsDecember14} from '../verified-geography-final-formats-2026-12-14.js';
import {reviewedBooksDecember14} from '../verified-books-2026-12-14.js';
import {reviewedBooksFormatsDecember14} from '../verified-books-formats-2026-12-14.js';
import {reviewedBooksExtraDecember14} from '../verified-books-extra-2026-12-14.js';
import {reviewedBooksExtraFormatsDecember14} from '../verified-books-extra-formats-2026-12-14.js';
import {reviewedBooksThirdDecember14} from '../verified-books-third-2026-12-14.js';
import {reviewedBooksThirdFormatsDecember14} from '../verified-books-third-formats-2026-12-14.js';
import {reviewedBooksFourthDecember14} from '../verified-books-fourth-2026-12-14.js';
import {reviewedBooksFourthFormatsDecember14} from '../verified-books-fourth-formats-2026-12-14.js';
import {reviewedBooksFifthDecember14} from '../verified-books-fifth-2026-12-14.js';
import {reviewedBooksFifthFormatsDecember14} from '../verified-books-fifth-formats-2026-12-14.js';
import {reviewedBooksSixthDecember14} from '../verified-books-sixth-2026-12-14.js';
import {reviewedBooksSixthFormatsDecember14} from '../verified-books-sixth-formats-2026-12-14.js';
import {reviewedBooksSeventhDecember14} from '../verified-books-seventh-2026-12-14.js';
import {reviewedBooksSeventhFormatsDecember14} from '../verified-books-seventh-formats-2026-12-14.js';
import {reviewedBooksFinalDecember14} from '../verified-books-final-2026-12-14.js';
import {reviewedBooksFinalFormatsDecember14} from '../verified-books-final-formats-2026-12-14.js';
import {reviewedMusicDecember14} from '../verified-music-2026-12-14.js';
import {reviewedMusicFormatsDecember14} from '../verified-music-formats-2026-12-14.js';
import {reviewedMusicSecondDecember14} from '../verified-music-2-2026-12-14.js';
import {reviewedMusicSecondFormatsDecember14} from '../verified-music-2-formats-2026-12-14.js';
import {reviewedMusicThirdDecember14} from '../verified-music-3-2026-12-14.js';
import {reviewedMusicThirdFormatsDecember14} from '../verified-music-3-formats-2026-12-14.js';
import {reviewedMusicFourthDecember14} from '../verified-music-4-2026-12-14.js';
import {reviewedMusicFourthFormatsDecember14} from '../verified-music-4-formats-2026-12-14.js';
import {reviewedMusicFifthDecember14} from '../verified-music-5-2026-12-14.js';
import {reviewedMusicFifthFormatsDecember14} from '../verified-music-5-formats-2026-12-14.js';
import {reviewedMusicSixthDecember14} from '../verified-music-6-2026-12-14.js';
import {reviewedMusicSixthFormatsDecember14} from '../verified-music-6-formats-2026-12-14.js';
import {reviewedMusicSeventhDecember14} from '../verified-music-7-2026-12-14.js';
import {reviewedScienceDecember14} from '../verified-science-2026-12-14.js';
import {reviewedScienceFormatsDecember14} from '../verified-science-formats-2026-12-14.js';
import {reviewedScienceSecondDecember14} from '../verified-science-2-2026-12-14.js';
import {reviewedScienceSecondFormatsDecember14} from '../verified-science-2-formats-2026-12-14.js';
import {reviewedScienceThirdDecember14} from '../verified-science-3-2026-12-14.js';
import {reviewedScienceThirdFormatsDecember14} from '../verified-science-3-formats-2026-12-14.js';
import {reviewedScienceFourthDecember14} from '../verified-science-4-2026-12-14.js';
import {reviewedScienceFourthFormatsDecember14} from '../verified-science-4-formats-2026-12-14.js';
import {reviewedAnimalsDecember16} from '../verified-animals-2026-12-16.js';
import {reviewedFieldNotes} from '../verified-field-notes-2026-12-20.js';
import {reviewedNbaDecember16} from '../verified-nba-2026-12-16.js';
import {reviewedLadderDecember23} from '../verified-ladder-2026-12-23.js';
import {openTriviaDecember23} from '../open-trivia-2026-12-23.js';
import {freshQuestionsDecember23} from '../fresh-questions-2026-12-23.js';
import {challengeMixDecember23} from '../verified-ladder-mix-2026-12-23.js';
import {soCloseBank} from '../so-close-bank.js';
import {measurementsNovember30} from '../so-close-reviewed-2026-11-30.js';
import {measurementsDecember09} from '../so-close-depth-2026-12-09.js';
import {comparisons} from '../more-less-bank.js';
import {comparisonsNovember29} from '../more-less-pack-2026-11-29.js';
import {comparisonsEasyNovember29} from '../more-less-pack-easy-2026-11-29.js';
import {comparisonsNovember30} from '../more-less-reviewed-2026-11-30.js';
import {rareFindBank, panelBank} from '../rare-find-bank.js';
import {rareReferencePack} from '../rare-find-reference-pack.js';
import {rareReviewedNovember30} from '../rare-find-reviewed-2026-11-30.js';
import {rareHardNovember30} from '../rare-find-hard-2026-11-30.js';
import {gridQuestionCatalogue} from '../grid-gambit-bank.js';
import {timeSensitiveRecheck} from '../time-sensitive-recheck-2026-12-01.js';
import {factCheckDecember2} from '../fact-check-2026-12-02.js';

export const libraryReviewDate = '2026-11-27';
const baselinePath = new URL('../docs/fact-check/library-review-2026-11-27.json', import.meta.url);

// Short, stable signature of an answer, to tell whether a row still says what
// the library review read.
export function answerSignature(answer) {
  const text = Array.isArray(answer) ? answer.join(' > ') : String(answer);
  return questionHistoryId(text).slice(3);
}
export const ledgerKey = (game, format, prompt) => `${game}:${format}:${questionHistoryId(prompt)}`;

const answerOf = (format, row) => format === 'boolean' ? String(row[1])
  : format === 'estimate' ? `${row[1]} ${row[2]}`
  : format === 'order' ? row.slice(1).join(' > ')
  : String(row[1]);

// Which file an unsourced array row was written in.
function arrayPacks() {
  const packs = new Map();
  const note = (format, prompt, file) => packs.set(`${format}:${prompt}`, packs.get(`${format}:${prompt}`) ?? file);
  const byTopic = (format, pack, file) => Object.values(pack).flat().forEach(row => note(format, row[0], file));
  byTopic('choice', sportChoice, 'trivia-pack-sports.js');
  byTopic('boolean', sportBoolean, 'trivia-pack-sports.js');
  byTopic('estimate', sportEstimate, 'trivia-pack-sports.js');
  byTopic('order', sportOrder, 'trivia-pack-sports.js');
  byTopic('choice', screenChoice, 'trivia-pack-screen.js');
  byTopic('boolean', screenBoolean, 'trivia-pack-screen.js');
  byTopic('estimate', screenEstimate, 'trivia-pack-screen.js');
  byTopic('order', screenOrder, 'trivia-pack-screen.js');
  byTopic('choice', topupChoice, 'trivia-pack-topups.js');
  byTopic('boolean', topupBoolean, 'trivia-pack-topups.js');
  byTopic('choice', extraChoiceQuestions, 'question-expansion-v2.js');
  byTopic('boolean', extraBooleanQuestions, 'question-expansion-v2.js');
  [levels1, levels2, levels3, levels4, levels5, levels6, levels7, levels8].forEach((levels, index) => {
    for (const formats of Object.values(levels)) {
      for (const [format, tiers] of Object.entries(formats)) {
        Object.values(tiers).flat().forEach(row => note(format, row[0], `trivia-levels-${index + 1}.js`));
      }
    }
  });
  return packs;
}

// Structured records: prompt -> {record, file}.
function structuredRecords() {
  const records = new Map();
  const flat = pack => Array.isArray(pack) ? pack : Object.values(pack).flat();
  const add = (rows, file) => flat(rows).forEach(record => { if (!records.has(record.prompt)) records.set(record.prompt, {record, file}); });
  add(verifiedNewsNovember29, 'verified-news-2026-11-29.js');
  add(verifiedNovember28, 'verified-pack-2026-11-28.js');
  add(flat(reviewedDepthDecember10), 'verified-depth-2026-12-10.js');
  add(flat(reviewedArtGames), 'verified-art-games-2026-11-29.js');
  add(flat(reviewedEasyReplay), 'verified-easy-replay-2026-11-29.js');
  add([...flat(reviewedSupplyNovember30), ...flat(reviewedChoicesNovember30)], 'verified-supply-2026-11-30.js');
  add(flat(reviewedThinCellsA), 'verified-thin-a-2026-11-30.js');
  add(flat(reviewedThinCellsB), 'verified-thin-b-2026-11-30.js');
  add(flat(reviewedThinCNovember30), 'verified-thin-c-2026-11-30.js');
  add(flat(reviewedNewsBooleanDecember1), 'verified-news-boolean-2026-12-01.js');
  add(flat(reviewedDepthOne), 'verified-depth-1-2026-12-01.js');
  add(flat(reviewedDepth2December1), 'verified-depth-2-2026-12-01.js');
  add(flat(reviewedDepth3December1), 'verified-depth-3-2026-12-01.js');
  add(flat(reviewedDepthFour), 'verified-depth-4-2026-12-01.js');
  add(flat(reviewedChoiceDepthOne), 'verified-choice-1-2026-12-01.js');
  add(flat(reviewedChoiceDepth2), 'verified-choice-2-2026-12-01.js');
  add(flat(reviewedChoiceSports), 'verified-choice-sports-2026-12-01.js');
  add(flat(reviewedThinTopicsDecember8), 'verified-thin-topics-2026-12-08.js');
  add(flat(reviewedThinTopicsDecember8B), 'verified-thin-topics-2026-12-08b.js');
  // Rows of the Family and Challenge mixes (difficulty-questions.js) that carry their own records.
  add(flat(mixDepthDecember9), 'verified-mix-depth-2026-12-09.js');
  add([...flat(reviewedRound3December12), ...familyMixRound3December12], 'verified-round3-2026-12-12.js');
  add(flat(reviewedGeographyDecember14), 'verified-geography-2026-12-14.js');
  add(flat(reviewedGeographyFormatsDecember14), 'verified-geography-formats-2026-12-14.js');
  add(flat(reviewedGeographyExtraFormatsDecember14), 'verified-geography-extra-formats-2026-12-14.js');
  add(flat(reviewedGeographyExtra2FormatsDecember14), 'verified-geography-extra2-formats-2026-12-14.js');
  add(flat(reviewedGeographyIslandsFormatsDecember14), 'verified-geography-islands-formats-2026-12-14.js');
  add(flat(reviewedGeographyFinalFormatsDecember14), 'verified-geography-final-formats-2026-12-14.js');
  add(flat(reviewedBooksDecember14), 'verified-books-2026-12-14.js');
  add(flat(reviewedBooksFormatsDecember14), 'verified-books-formats-2026-12-14.js');
  add(flat(reviewedBooksExtraDecember14), 'verified-books-extra-2026-12-14.js');
  add(flat(reviewedBooksExtraFormatsDecember14), 'verified-books-extra-formats-2026-12-14.js');
  add(flat(reviewedBooksThirdDecember14), 'verified-books-third-2026-12-14.js');
  add(flat(reviewedBooksThirdFormatsDecember14), 'verified-books-third-formats-2026-12-14.js');
  add(flat(reviewedBooksFourthDecember14), 'verified-books-fourth-2026-12-14.js');
  add(flat(reviewedBooksFourthFormatsDecember14), 'verified-books-fourth-formats-2026-12-14.js');
  add(flat(reviewedBooksFifthDecember14), 'verified-books-fifth-2026-12-14.js');
  add(flat(reviewedBooksFifthFormatsDecember14), 'verified-books-fifth-formats-2026-12-14.js');
  add(flat(reviewedBooksSixthDecember14), 'verified-books-sixth-2026-12-14.js');
  add(flat(reviewedBooksSixthFormatsDecember14), 'verified-books-sixth-formats-2026-12-14.js');
  add(flat(reviewedBooksSeventhDecember14), 'verified-books-seventh-2026-12-14.js');
  add(flat(reviewedBooksSeventhFormatsDecember14), 'verified-books-seventh-formats-2026-12-14.js');
  add(flat(reviewedBooksFinalDecember14), 'verified-books-final-2026-12-14.js');
  add(flat(reviewedBooksFinalFormatsDecember14), 'verified-books-final-formats-2026-12-14.js');
  add(flat(reviewedMusicDecember14), 'verified-music-2026-12-14.js');
  add(flat(reviewedMusicFormatsDecember14), 'verified-music-formats-2026-12-14.js');
  add(flat(reviewedMusicSecondDecember14), 'verified-music-2-2026-12-14.js');
  add(flat(reviewedMusicSecondFormatsDecember14), 'verified-music-2-formats-2026-12-14.js');
  add(flat(reviewedMusicThirdDecember14), 'verified-music-3-2026-12-14.js');
  add(flat(reviewedMusicThirdFormatsDecember14), 'verified-music-3-formats-2026-12-14.js');
  add(flat(reviewedMusicFourthDecember14), 'verified-music-4-2026-12-14.js');
  add(flat(reviewedMusicFourthFormatsDecember14), 'verified-music-4-formats-2026-12-14.js');
  add(flat(reviewedMusicFifthDecember14), 'verified-music-5-2026-12-14.js');
  add(flat(reviewedMusicFifthFormatsDecember14), 'verified-music-5-formats-2026-12-14.js');
  add(flat(reviewedMusicSixthDecember14), 'verified-music-6-2026-12-14.js');
  add(flat(reviewedMusicSixthFormatsDecember14), 'verified-music-6-formats-2026-12-14.js');
  add(flat(reviewedMusicSeventhDecember14), 'verified-music-7-2026-12-14.js');
  add(flat(reviewedScienceDecember14), 'verified-science-2026-12-14.js');
  add(flat(reviewedScienceFormatsDecember14), 'verified-science-formats-2026-12-14.js');
  add(flat(reviewedScienceSecondDecember14), 'verified-science-2-2026-12-14.js');
  add(flat(reviewedScienceSecondFormatsDecember14), 'verified-science-2-formats-2026-12-14.js');
  add(flat(reviewedScienceThirdDecember14), 'verified-science-3-2026-12-14.js');
  add(flat(reviewedScienceThirdFormatsDecember14), 'verified-science-3-formats-2026-12-14.js');
  add(flat(reviewedScienceFourthDecember14), 'verified-science-4-2026-12-14.js');
  add(flat(reviewedScienceFourthFormatsDecember14), 'verified-science-4-formats-2026-12-14.js');
  add(flat(reviewedAnimalsDecember16), 'verified-animals-2026-12-16.js');
  add(flat(reviewedNbaDecember16), 'verified-nba-2026-12-16.js');
  add(flat(reviewedLadderDecember23), 'verified-ladder-2026-12-23.js');
  add(flat(openTriviaDecember23), 'open-trivia-2026-12-23.js');
  add(flat(freshQuestionsDecember23), 'fresh-questions-2026-12-23.js');
  add(challengeMixDecember23, 'verified-ladder-mix-2026-12-23.js');
  add(flat(reviewedFieldNotes), 'verified-field-notes-2026-12-20.js');
  add(flat(verifiedChoiceQuestions), 'verified-questions.js');
  // Its twelve true/false rows reach the bank through questions.js, not verified-questions.js.
  add(flat(reviewedSportsDecember1), 'verified-sports-2026-12-01.js');
  return records;
}

/** Every authored factual row the question games can serve, once per game, format and prompt. */
export function liveFactRows() {
  const packs = arrayPacks();
  const records = structuredRecords();
  const rows = new Map();
  const put = (game, format, category, prompt, answer, file, record) => {
    // The same wording can be asked with different answers in two topics; those are two rows.
    const key = `${ledgerKey(game, format, prompt)}=${answerSignature(answer)}`;
    const existing = rows.get(key);
    if (existing) {
      if (!existing.categories.includes(category)) existing.categories.push(category);
      return;
    }
    rows.set(key, {key, game, format, categories: [category], prompt, answer, file, record: record ?? null});
  };
  const trivia = (format, category, row, fallback) => {
    const known = records.get(row[0]);
    put('trivia', format, category, row[0], answerOf(format, row), known?.file ?? packs.get(`${format}:${row[0]}`) ?? fallback, known?.record);
  };
  // Questions retired from the draw keep their provenance record, so one can be
  // brought back without checking it again.
  for (const {scope, format, category, row} of authoredRowsForAudit()) {
    trivia(format, category, row, scope !== 'bank' ? 'difficulty-questions.js'
      : format === 'choice' || format === 'boolean' ? 'questions.js' : 'extra-questions.js');
  }
  for (const [category, formats] of Object.entries(boardExpert)) {
    for (const [format, row] of Object.entries(formats)) trivia(format, category, row, 'board-questions.js');
  }
  // Grid Gambit serves the levelled and source-reviewed choices plus a few of its own.
  // A corrected question (question-corrections-2026-12-23.js) is recorded under its first wording.
  for (const record of gridQuestionCatalogue) {
    const written = firstWording(record.prompt);
    if ([...rows.keys()].some(key => key.startsWith(ledgerKey('trivia', 'choice', written) + '='))) continue;
    put('trivia', 'choice', record.category, record.prompt, record.answer, 'grid-gambit-bank.js', record.source ? record : null);
  }
  const soCloseReviewed = new Set(measurementsNovember30.map(row => row.prompt));
  const soCloseDepth9 = new Set(measurementsDecember09.map(row => row.prompt));
  for (const record of soCloseBank) {
    put('soclose', 'estimate', record.category, record.prompt, `${record.answer} ${record.unit}`,
      soCloseReviewed.has(record.prompt) ? 'so-close-reviewed-2026-11-30.js'
        : soCloseDepth9.has(record.prompt) ? 'so-close-depth-2026-12-09.js' : 'so-close-bank.js', record);
  }
  const comparisonFile = new Map([
    ...comparisonsNovember29.map(row => [row.id, 'more-less-pack-2026-11-29.js']),
    ...comparisonsEasyNovember29.map(row => [row.id, 'more-less-pack-easy-2026-11-29.js']),
    ...comparisonsNovember30.map(row => [row.id, 'more-less-reviewed-2026-11-30.js']),
  ]);
  for (const record of comparisons) {
    const values = record.options.map(option => option.value);
    const winner = record.options[(record.direction === 'more') === (values[0] > values[1]) ? 0 : 1];
    put('moreless', 'compare', record.topic ?? record.category ?? 'general', `${record.prompt} [${record.options.map(option => option.label).join(' / ')}]`,
      winner.label, comparisonFile.get(record.id) ?? 'more-less-bank.js', record);
  }
  const rareFile = new Map([
    ...rareReferencePack.map(row => [row.id, 'rare-find-reference-pack.js']),
    ...rareReviewedNovember30.map(row => [row.id, 'rare-find-reviewed-2026-11-30.js']),
    ...rareHardNovember30.map(row => [row.id, 'rare-find-hard-2026-11-30.js']),
  ]);
  for (const record of rareFindBank) {
    put('rare', 'set', record.category, record.prompt, record.answers.join(', '), rareFile.get(record.id) ?? 'rare-find-bank.js', record);
  }
  for (const record of panelBank) {
    put('rare-panel', 'set', record.category, record.prompt, record.answers.join(', '), 'rare-panel-data.json', record);
  }
  return [...rows.values()];
}

const urlsOf = record => [record?.source, ...(record?.sources ?? [])].flat().filter(url => typeof url === 'string' && url.startsWith('https://'));
const isWikipedia = url => /(^|\.)wikipedia\.org$/.test(new URL(url).hostname);
const dateOf = record => record?.verifiedOn ?? record?.reviewedOn ?? null;

function readBaseline() {
  return new Set(JSON.parse(readFileSync(baselinePath, 'utf8')).rows);
}

/** The ledger: one entry per live factual row, with provenance and class. */
export function buildLedger({baseline = readBaseline(), withFactCheck = true} = {}) {
  const timeSensitive = new Map(timeSensitiveRecheck.entries.map(entry => [`${entry.bank}:${entry.prompt}`, entry]));
  const today = new Map((withFactCheck ? factCheckDecember2.entries : []).map(entry => [`${entry.game}\t${entry.prompt}\t${entry.answer}`, entry]));
  const game = row => row.game === 'rare-panel' ? 'rare' : row.game;
  return liveFactRows().map(row => {
    const {record} = row;
    const urls = urlsOf(record);
    const official = urls.filter(url => !isWikipedia(url));
    const recheck = timeSensitive.get(`${game(row)}:${row.prompt}`) ?? timeSensitive.get(`${game(row)}:${row.prompt.replace(/ \[[^\]]+\]$/, '')}`);
    const checked = today.get(`${row.game}\t${row.prompt}\t${row.answer}`);
    const reviewedThen = baseline.has(row.key);
    let status = record?.status ?? (record && dateOf(record) ? 'reviewed' : record ? 'sourced' : 'unsourced');
    let checkDate = dateOf(record);
    let source = urls;
    let klass;
    let why;
    if (record && checkDate && checkDate >= libraryReviewDate && (official.length || record.derivation) && status !== 'sourced') {
      klass = 'official'; why = record.derivation && !official.length ? 'derived' : 'record';
    } else if (record && urls.length && !official.length) {
      klass = 'weak'; why = 'wikipedia-only';
    } else if (record && urls.length) {
      klass = 'weak'; why = 'source-named-not-checked';
    } else if (reviewedThen) {
      klass = 'library'; why = 'library-review';
      checkDate = libraryReviewDate; status = 'editorial';
    } else {
      klass = 'weak'; why = 'no-source-added-or-changed-after-library-review';
    }
    // A registered time-sensitive re-check that read a page is a dated check of that row.
    if (recheck && recheck.method !== 'standing' && recheck.source) {
      klass = 'official'; why = `time-sensitive-${recheck.method}`;
      checkDate = recheck.asOf; source = [recheck.source]; status = 'rechecked';
    }
    // The 1-5 December fact-check: an official page read (opened, or read through its
    // indexed text by search), or a definition worked through by hand. A
    // Wikipedia-only or knowledge-only read is recorded but does not change the class.
    const officialRead = checked && (checked.method === 'fetched' || checked.method === 'definition'
      || (checked.method === 'searched' && checked.sources.some(url => !isWikipedia(url))));
    if (officialRead) {
      klass = 'official'; why = `fact-check-${checked.method}`;
      checkDate = checked.checkedOn ?? factCheckDecember2.checkedOn; status = 'rechecked';
      if (checked.sources.length) source = checked.sources;
    }
    return {
      id: record?.id ?? questionHistoryId(row.prompt), game: row.game, format: row.format, categories: row.categories,
      bank: row.file, prompt: row.prompt, answer: row.answer, status, checkDate, source, class: klass, why,
      mayChange: record?.mayChange === true || Boolean(recheck), asOf: record?.asOf ?? recheck?.asOf ?? null,
      standing: recheck?.method === 'standing', readToday: checked?.method ?? null, sampled: checked?.groups.includes('sample') === true,
    };
  });
}

export function summarise(ledger) {
  const count = (rows, field) => rows.reduce((totals, row) => ({...totals, [row[field]]: (totals[row[field]] ?? 0) + 1}), {});
  const byBank = {};
  for (const row of ledger) {
    const bank = byBank[row.bank] ??= {rows: 0, official: 0, library: 0, weak: 0};
    bank.rows++; bank[row.class]++;
  }
  return {
    rows: ledger.length,
    byClass: {official: 0, library: 0, weak: 0, ...count(ledger, 'class')},
    byReason: count(ledger, 'why'),
    byGame: count(ledger, 'game'),
    readToday: count(ledger.filter(row => row.readToday), 'readToday'),
    byBank: Object.fromEntries(Object.entries(byBank).sort(([a], [b]) => a.localeCompare(b))),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const only = args.includes('--class') ? args[args.indexOf('--class') + 1] : null;
  const ledger = buildLedger({withFactCheck: !args.includes('--before')}).filter(row => !only || row.class === only);
  if (args.includes('--json')) {
    console.log(JSON.stringify(ledger, null, 1));
  } else if (args.includes('--rows')) {
    console.log(['id', 'game', 'format', 'bank', 'class', 'why', 'status', 'checkDate', 'source', 'prompt', 'answer'].join('\t'));
    for (const row of ledger) {
      console.log([row.id, row.game, row.format, row.bank, row.class, row.why, row.status, row.checkDate ?? '', row.source.join(' '), row.prompt, row.answer].join('\t'));
    }
  } else {
    const summary = summarise(ledger);
    console.log(`Live factual rows: ${summary.rows}`);
    console.log(`  (a) recorded check on or after ${libraryReviewDate} with an official source: ${summary.byClass.official}`);
    console.log(`  (b) only the ${libraryReviewDate} library review: ${summary.byClass.library}`);
    console.log(`  (c) Wikipedia-only, unchecked source, or no recorded source: ${summary.byClass.weak}`);
    console.log('\nBy reason:');
    for (const [reason, total] of Object.entries(summary.byReason).sort()) console.log(`  ${reason}: ${total}`);
    console.log('\nBy game:');
    for (const [name, total] of Object.entries(summary.byGame)) console.log(`  ${name}: ${total}`);
    if (Object.keys(summary.readToday).length) console.log('\nRe-checked on 1-5 December 2026, by method:', JSON.stringify(summary.readToday));
    console.log('\nBy bank (rows / official / library / weak):');
    for (const [bank, totals] of Object.entries(summary.byBank)) {
      console.log(`  ${bank.padEnd(40)} ${String(totals.rows).padStart(5)} ${String(totals.official).padStart(5)} ${String(totals.library).padStart(5)} ${String(totals.weak).padStart(5)}`);
    }
  }
}
