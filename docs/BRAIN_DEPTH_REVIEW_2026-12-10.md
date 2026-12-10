# Brain Ladder depth review — 10 December 2026

## Scope and provenance

This is the bounded Brain Ladder part of draft PR #224, commit
`0395b75766c82b03c56efbfe0d21334ffa07de81`, reviewed against main `f3e4d2c`.
It adds 240 calculated puzzles to the existing 360. The ten levels now each
contain 60 instances from four structures. The original 360 IDs, prompts,
answers and positions remain unchanged; the additions use `brain-v3-*` IDs.

The separate Rare Find panel and factual trivia additions from that PR are
**not included**. See [the integration audit](PR224_CONTENT_REVIEW_2026-12-10.md)
for their unresolved review issues. The site-wide facts-checked date is unchanged.

## What was checked

Read all twenty new generators and their answer explanations. The new test
module independently solves each of the 240 displayed puzzles and checks that
exactly one of its four distinct choices satisfies that solution. Examples
include enumerating page-number digits, counting squares by position and size,
subtracting groups to find remainders, searching for coinciding bells, and
substituting candidate ages or tap-filling times back into the question.

All 600 prompts are distinct. All new numeric choices are positive integers;
calendar choices are valid month names. Each numeric family places its answer
three times in each of the four sorted numerical positions across its twelve
instances. Answer order remains shuffled when a puzzle is drawn. This preserves
the earlier repair that stopped a fixed sorted position revealing the answer.

The history checks confirm that all 24 additions at a level are used before
older seen puzzles repeat, legacy history aliases still work, exhausted tiers
rotate through older items, and answers/explanations remain private during play.

These are original reasoning exercises with calculated answers, not newly
source-verified factual questions. Automated correctness does not establish
human difficulty calibration: the relative difficulty of packs, percentages,
averages and sequence patterns still needs a group playtest.

## Validation

On Node 22, the following focused run passed **23/23 tests**, with no failures,
skips or cancellations, in approximately 4.3 seconds:

```sh
node --test test/brain-depth-2026-12-10.test.js \
  test/brain-distractor-balance.test.js \
  test/brain-exhaustion-history.test.js \
  test/brain-ladder.test.js test/content-expansion-v2.test.js
```

The existing Brain Ladder HTTP tests cover a complete three-player game,
elimination/spectating, private answers, scoring and the 30-contestant room cap.
This focused run is not a claim that the full repository suite,
all browser layouts or real group playtesting have passed for this branch;
those remain integration/release checks.

Existing count assertions changed from 360/36 to 600/60 because this deliberately
extends the bank. The original 360-puzzle answer-rank regression keeps its exact
expectations; the new pack has separate rank-balance coverage. No test was
disabled or scoring/game rules changed.
