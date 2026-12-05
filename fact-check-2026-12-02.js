// Sample fact-check, 1-5 December 2026: every row re-checked, the seeded random
// sample, and every correction and removal. Entries without `checkedOn` were read
// on 1-2 December; entries with `checkedOn: '2026-12-05'` were read or re-read on
// 5 December. See docs/QUESTION_FACT_CHECK_SAMPLE_2026-12-05.md for the method,
// the limits and the verdict. This was a sample, not a full library review, so
// public/content-date.js is unchanged.
//
// method: 'fetched'    - an official, primary or publisher page was opened and
//                        states the fact
//         'searched'   - an official, primary or publisher page (not Wikipedia)
//                        states the fact in its indexed text, read through web
//                        search because the page itself could not be opened
//         'reference'  - only a Wikipedia article was opened; a fair secondary
//                        check, not independent verification
//         'definition' - true by definition, arithmetic, spelling or the
//                        wording of the question itself; no page is needed
//         'knowledge'  - read and judged correct from general knowledge only;
//                        NO page was opened, so this is not a source check
//
// The 5 December source pass (docs/QUESTION_SOURCES_2026-12-05.md) upgraded
// rows in place: an upgraded entry carries `checkedOn: '2026-12-05'` and keeps
// its earlier method and sources under `earlier`. Rows that had no entry before
// carry the group 'unsourced' (the twelve rows with no recorded source) or
// 'sources' (weak rows whose named source was opened).
import checks from './docs/fact-check/checks-2026-12-02.json' with {type: 'json'};

export const factCheckSampleSeed = 20261201;
export const factCheckSampleRate = 0.15;

export const factCheckDecember2 = Object.freeze({
  checkedOn: '2026-12-02',
  entries: Object.freeze(checks.map(entry => Object.freeze(entry))),
  // Answers changed by this fact-check: {id, prompt, before, after, source, reason}.
  corrections: Object.freeze([]),
  // Rows removed because they could not be made correct: {prompt, answer, reason}.
  removals: Object.freeze([]),
});
