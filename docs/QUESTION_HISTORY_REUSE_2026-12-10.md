# Oldest-first trivia reuse — 10 December 2026

The starting point is merged main `f3e4d2c`, after the games-night simulations in PR #225. This change addresses the documented exhausted-trivia limitation; it does not add factual content, change difficulty grades or advance the fact-check date.

## Reproduction and selection changes

The original selectors separated unseen questions from played questions, but shuffled the played group. A returning group could therefore receive its most recently encountered fact while many older eligible facts remained. Fourteen deterministic checks failed against the original selectors across multiple choice, true/false, estimation, ordering, combined formats, mixed topics, Family/Challenge editions, Quiz Race bands, Board Race and So Close. A strengthened specialist Knockout fixture also reproduces historical-order reuse. The tests use real authored pools and fixed randomness; they do not assert a favourable random draw.

`related-trivia-facts.js` now provides two small shared operations:

- `triviaHistoryRank(history)` builds one read-only recency index for a draw. Unseen facts rank first; otherwise the newest matching raw prompt, saved hash or reviewed family alias determines its age. Arrays and Sets preserve their existing oldest-to-newest ordering.
- `rememberTriviaFact(seen, prompt)` is for actual issuance. It removes known aliases and appends the existing canonical ID once. Preparing a deck must not call it: an unused question is not a played question.

`questions.js` keeps random ordering and topic/format balance among unseen questions. Once reuse is necessary, older eligible facts lead across topics and formats. Family/Challenge editions, Quiz Race, Board Race, specialist Knockout and So Close use the same recency rule. Knockout still avoids facts already asked in the current game when other tier-eligible questions exist. So Close still prefers its dedicated measurements among unseen candidates; reused candidates from either source are ordered by age. All difficulty filters run before selection. Imported histories and authored source arrays remain unchanged by a draw.

Grid Gambit retains its six-genre selection, actual level 1–6 tiers and unique-answer assignment. Three additional deterministic tests failed against its original exhausted-tier ordering. Candidates now prefer older facts within the selected category and level, with source-review and previously used answer preferences retained as equal-recency tie-breakers. An older candidate may be displaced to preserve distinct answers elsewhere on the board. Corrected questions consider both their current stem and `replaces` stem. This is not a new global optimisation or permission to draw from another tier.

## Room, mode and phone integration

The server records a question only when it opens. Replaying it refreshes its canonical fact at the end of the room's history; preparing the next deck does not mark unused questions as played. Team Showdown now selects one family-distinct choice/true-false batch through the shared selector before randomly assigning questions to players. Its previous raw-prompt-only sort did not recognise imported phone hashes or related facts.

Quiz Race retains the latest actual issue order when its finite pool loops, and carries that order into the next race or game. Hot Potato and Spotlight Wheel also refresh shared fact history when issuing their questions. Spotlight exposes the existing canonical fact ID so future visits share the same reviewed-family identity.

Catch Up previously shuffled an already prioritised deck, which discarded unseen/oldest ordering. It now retains the selected order, while unseen candidates remain randomised by the shared selector. Catch Up also omitted the opaque history ID from its public question and the browser's history recorder. Its TV and both sides' phones now remember visible questions across visits and refreshes; answer keys and queued questions remain private.

The existing browser history schema, storage limit and encounter-order update function are retained. No accounts, timestamps or new personal data are introduced.

## Verification completed

- **23 new shared-selector/history checks passed**: exhausted formats, mixed topics, editions, race tiers, Board/Knockout/So Close, unseen preference, full finite-bank rotation, mixed/retired aliases, explicit recording, fact-family deduplication, strict difficulty bands, stable rank snapshots and read-only source/history behaviour.
- **88 targeted tests passed** across the new checks and existing question history, related facts, levels, supply, formats, So Close, Quiz Race, Knockout, creative exhaustion and Brain exhaustion suites.
- **18 Grid tests passed**, including the three new regressions, existing catalogue/board constraints, rules, privacy, scoring and sealed-room recovery.
- The full candidate run exposed two failures in the numeric-distractor audit's forced-draw fixture, reproduced independently as **4 passed / 2 failed**. That fixture marked a target's reviewed alias as already asked while expecting the target wording to remain unasked. With the intentional family-aware Knockout selection, both wordings are the same played fact. The fixture now leaves the target family eligible and deterministically selects the exact authored wording within it. **All six numeric-distractor tests pass**, retaining every row/choice assertion, all **204 audited revision occurrences**, the original identity hash and the exact permitted violin-history migration. No production selector was relaxed and no count or golden assertion was reduced.
- The extended Catch Up browser scenario passed a complete game on a TV and two phones, saved only encountered opaque IDs in order, preserved that order on reload, and checked the existing 30-player compact captain layout.
- **18 consumer/recovery tests passed** across Catch Up, Spotlight, party games and real sealed-room handover.
- No new content, question count, factual verification, physical-device performance result or production deployment is claimed by these tests. Full candidate tests, CI and release status belong in the pull request.

## Limits

Recency is relative to the history retained by the room or browser, not a calendar timestamp or an account shared across devices. The browser keeps its existing `jambaloop-question-history-v1` schema and 2,000-ID limit. Known reviewed fact families remain linked; unrelated or unreviewed rewordings are not automatically inferred to be the same fact. A finite eligible tier must eventually repeat, and a one-question tier has no alternative. The fallback is older-first reuse within the game's constraints, not unlimited unique questions.

## Bounded selector performance check

A local before/after check found avoidable CPU overhead in the first recency implementation: sorting repeatedly recalculated the same prompt hashes. With 2,000 retained IDs, its Mixed 40 draw took a median 65.5ms and private 300 draw 62.8ms, compared with 27.0ms and 27.7ms on the original selector. The shared rank closure now caches ranks for its immutable snapshot and returns immediately when history is empty. No ordering, alias or eligibility rule changed. A regression verifies that both empty and populated rank snapshots remain stable after the source Set changes, while a new snapshot sees the updated history.

The follow-up used Node 22 in one process, eight warm-ups and 24 alternating samples for each version, using the same 2,000 distinct opaque IDs distributed across the catalogue. Setup/import time was excluded. The original selector files were confirmed byte-for-byte identical to `f3e4d2c`. Values below are local milliseconds, shown as **median / p95**:

| Draw | History | Original | Cached recency |
| --- | --- | ---: | ---: |
| Mixed 40 | Empty | 29.88 / 49.16 | 1.47 / 4.34 |
| Mixed 40 | 2,000 IDs | 29.56 / 38.69 | 21.90 / 29.75 |
| Private 300 | Empty | 28.32 / 47.01 | 4.88 / 13.03 |
| Private 300 | 2,000 IDs | 30.65 / 43.45 | 20.24 / 28.44 |
| Board level 3 | Empty | 0.020 / 0.075 | 0.019 / 0.051 |
| Board level 3 | 2,000 IDs | 0.017 / 0.095 | 0.259 / 0.605 |
| Grid board | Empty | 3.42 / 6.21 | 4.05 / 7.09 |
| Grid board | 2,000 IDs | 14.50 / 17.37 | 13.99 / 22.25 |

The extra Board history-index work remains below one millisecond in this sample. Grid's tail varied despite similar medians. This is a bounded selector CPU comparison, not a production-load, concurrency, latency or physical-device benchmark. After the optimisation, **113 targeted selector/history, Grid, race, Knockout and numeric-distractor tests passed**, with no skips or failures.
