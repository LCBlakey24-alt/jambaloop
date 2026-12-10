# PR #224 content integration review — 10 December 2026

Reviewed draft head `0395b75766c82b03c56efbfe0d21334ffa07de81` against main
`f3e4d2c`. No merge was performed by this review.

## Integration decision

Integrate only the independently tested 240-puzzle Brain Ladder expansion.
Hold the new Rare Find panel categories and factual trivia runtime registrations
until the issues below are resolved. Preserve main's approved December 10
Animals/Music pack, related-fact history mappings and extensible supply tests.

## Rare Find: authentic source, unresolved equivalent-answer scoring

The 13 added categories leave the existing 77 categories unchanged. Downloaded
the original [category norms CSV](https://osf.io/download/nz38s/) and compared
every retained canonical answer/count in all 13 additions to its category's
`prod.freq` column: **742 entries checked, zero count mismatches**. The downloaded
SHA-256 matches the PR's recorded value:

`9c22790b601a9531a331a550a71be4e5fe584946c4a5722fd49db42bd51a2ada`

The [OSF project API](https://api.osf.io/v2/nodes/jgcu6/) identifies the dataset
as *Category Production Norms for 117 Concrete and Abstract Categories*; its
linked [license record](https://api.osf.io/v2/licenses/563c1cf88c5e4a3877f9e96a/)
confirms CC BY Attribution 4.0 International. Existing attribution must remain.
This confirms data provenance and count transcription, not that every response
is a suitable separate game answer or that the panel represents everyone.

Confirmed problem: mathematically equivalent or synonymous entries are accepted
as different answers with different rarity points. For example, using the
existing answer matcher and scoring formula with the new Fraction category:

| Submitted answer | Canonical count out of 20 | Base points |
| --- | ---: | ---: |
| quarter / 1/4 | 13 | 83 |
| fourth | 1 | 191 |
| two eighths | 4 | 164 |
| half | 13 | 83 |
| four eighths | 2 | 182 |

The same issue occurs outside Fraction: `floor` and `floors` have counts 7 and 1;
`midday`, `noon` and `12pm` have counts 9, 4 and 1. `prom`/`proms` and
`electronic book`/`electronic books` remain separate canonical answers even
where counts coincide, so equivalent submissions evade the shared-answer penalty.

Do not sum synonym counts: this source does not show which participants overlap
between those responses. Review canonical equivalence and decide how to present
the measured lexical counts honestly before enabling the categories. Excluding
problematic categories is safer than inventing merged population frequencies.
The prompt "Name a kind of building" also needs review against answers such as
specific landmarks; the original source category is simply "Building".

## Factual additions: explicitly awaiting source review

The PR's 171 shared factual rows (119 estimates, 33 ordering, 19 true/false) and
35 Family mix choices are marked `sourced`, not `verified`. Its own source note
says they were written from reference knowledge and require page rechecking.
The labels and unchanged facts-checked date are honest, but the PR makes all
206 rows playable. A successful HTTP fetch or occurrence of an answer number on
a page does not validate the precise question, alternatives and ordering.

Source coverage is also incomplete for some compound questions. For example,
the `news-2022-to-2026` ordering question cites only the 2022 Commonwealth Games
page for four events, including Artemis II; the `news-dart-to-euro` ordering row
cites NASA DART for events including Bulgaria adopting the euro. Each event
requires its own supporting source or one source explicitly covering them all.

One suspected claim was independently checked, **not found incorrect**: the
[NASA Artemis II mission page](https://www.nasa.gov/mission/artemis-ii/) explicitly
records its crewed lunar flyby launch on 1 April 2026 and splashdown on 10 April
2026. That check does not verify the other events in its four-item ordering row.
No entire new factual row was promoted to verified during this review.

Confirmed replay issue: the new leap-year-days estimate and the existing
"A leap year has 366 days" boolean have different `triviaFactId` values. The
new WW1-start and WW2-end estimates also differ from existing choice/boolean
versions of those same year facts. They can bypass cross-format seen history.
The full pack needs underlying-fact deduplication, not only unique prompt text.

Other copy needing review includes "Since 1994 ... after each Summer Olympics"
for the Winter Olympics gap: its hidden scope says normal schedule but the
player-facing question omits that qualification. The family triangle question
uses "isosceles" as a distractor for three equal sides; clarify the definition
or replace it so an inclusive definition cannot make two answers defensible.

## Three-way conflict findings

A read-only three-way merge-tree check found 23 conflicted paths. The content
conflicts are limited to:

- `questions.js`: combine registrations carefully; never replace main's
  `reviewedDepthDecember10` list entry with the unreviewed PR pack.
- `test/verified-easy-replay.test.js`: keep main's minimum-supply assertions
  supporting later approved packs. The PR restores exact older counts after
  filtering only its own addition, which ignores main's newer content.

Other conflicts are the launcher workflow, branding credits, sixteen card-table
WebP files, Relic Riot view, card-table art builder and presentation test. Those
visual changes need their own review; copying the PR's whole files would risk
overwriting newer main work. Non-conflicted files are not automatically approved.

## Tests independently run

The isolated PR checkout passed 18 focused tests across new Brain generators,
Brain distractor balance/history and Rare Find panel structure in approximately
one second. These panel tests enforce bounds, category floors and literal alias
collisions; they **do not** catch the semantic-equivalence defects above.
The selectively integrated Brain subset subsequently passed the separate
23-test run recorded in [its review](BRAIN_DEPTH_REVIEW_2026-12-10.md).
