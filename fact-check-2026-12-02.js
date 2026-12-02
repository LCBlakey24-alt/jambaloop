// Fact-check completed on 2 December 2026: every row re-checked on 1 and
// 2 December, the random sample, and every correction and removal. See
// docs/QUESTION_FACT_CHECK_2026-12-02.md for the method, the limits and the
// verdict. This is a record of checks; it changes no question.
//
// method: 'fetched'    - an official, primary or publisher page was opened and
//                        states the fact
//         'reference'  - only a Wikipedia article was opened; a fair secondary
//                        check, not independent verification
//         'definition' - true by definition, arithmetic, spelling or the
//                        wording of the question itself; no page is needed
//         'knowledge'  - read and judged correct from general knowledge only;
//                        NO page was opened, so this is not a source check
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
