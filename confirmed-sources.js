// The page behind every answer link (23 December 2026).
//
// Packs name the page each question was written from, but some of those pages never
// stated the answer, had gone, or were open to anyone to edit. So a link reaches a
// player only from this list: each page here was opened and the answer was found in
// its own words. A question that is not listed shows no link at all. `several` in the
// same file lists the ones that need more than one page, for the record: no link is shown.
// docs/QUESTION_FACT_CHECK_2026-12-23.md says how it was done. Server only.
import { readFileSync } from 'node:fs';

const listed = JSON.parse(readFileSync(new URL('./confirmed-sources-2026-12-23.json', import.meta.url), 'utf8'));
const pageOf = new Map();
for (const [page, prompts] of Object.entries(listed.questions)) {
  for (const prompt of prompts) pageOf.set(prompt, page);
}

export const confirmedSource = prompt => pageOf.get(prompt);
// More or Less compares two figures, which can sit on two pages: one page, or a list of two.
export const comparisonSource = id => listed.comparisons[id];
export const confirmedPages = () => [...new Set([...pageOf.values(), ...Object.values(listed.comparisons).flat()])];
