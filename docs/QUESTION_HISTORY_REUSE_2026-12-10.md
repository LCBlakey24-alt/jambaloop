# Oldest-first trivia reuse — 10 December 2026

The starting point is merged main `f3e4d2c`, after the games-night simulations in PR #225. This change addresses the documented exhausted-trivia limitation; it does not add factual content, change difficulty grades or advance the fact-check date.

## Reproduction and selection changes

The original selectors separated unseen questions from played questions, but shuffled the played group. A returning group could therefore receive its most recently encountered fact while many older eligible facts remained. Fourteen deterministic checks failed against the original selectors across multiple choice, true/false, estimation, ordering, combined formats, mixed topics, Family/Challenge editions, Quiz Race bands, Board Race and So Close. A strengthened specialist Knockout fixture also reproduces historical-order reuse. The tests use real authored pools and fixed randomness; they do not assert a favourable random draw.

`related-trivia-facts.js` now provides two small shared operations:

- `triviaHistoryRank(history, candidatePrompts)` builds one read-only recency index for a draw. Production callers provide their eligible pool so only relevant raw/hash/family keys are retained. Unseen facts rank first; otherwise the newest matching alias determines its age. Arrays and Sets preserve their existing oldest-to-newest ordering. Omitting the optional pool retains the original full-snapshot API.
- `rememberTriviaFact(seen, prompt)` is for actual issuance. It removes known aliases and appends the existing canonical ID once. Preparing a deck must not call it: an unused question is not a played question.

`questions.js` keeps random ordering and topic/format balance among unseen questions. Once reuse is necessary, older eligible facts lead across topics and formats. Family/Challenge editions, Quiz Race, Board Race, specialist Knockout and So Close use the same recency rule. Knockout still avoids facts already asked in the current game when other tier-eligible questions exist. So Close still prefers its dedicated measurements among unseen candidates; reused candidates from either source are ordered by age. All difficulty filters run before selection. Imported histories and authored source arrays remain unchanged by a draw.

Grid Gambit retains its six-genre selection, actual level 1–6 tiers and unique-answer assignment. Three additional deterministic tests failed against its original exhausted-tier ordering. Candidates now prefer older facts within the selected category and level, with source-review and previously used answer preferences retained as equal-recency tie-breakers. An older candidate may be displaced to preserve distinct answers elsewhere on the board. Corrected questions consider both their current stem and `replaces` stem. This is not a new global optimisation or permission to draw from another tier.

## Room, mode and phone integration

The server records a question only when it opens. Replaying it refreshes its canonical fact at the end of the room's history; preparing the next deck does not mark unused questions as played. Team Showdown now selects one family-distinct choice/true-false batch through the shared selector before randomly assigning questions to players. Its previous raw-prompt-only sort did not recognise imported phone hashes or related facts.

Quiz Race retains the latest actual issue order when its finite pool loops, and carries that order into the next race or game. Hot Potato and Spotlight Wheel also refresh shared fact history when issuing their questions. Spotlight exposes the existing canonical fact ID so future visits share the same reviewed-family identity.

Catch Up previously shuffled an already prioritised deck, which discarded unseen/oldest ordering. It now retains the selected order, while unseen candidates remain randomised by the shared selector. Catch Up also omitted the opaque history ID from its public question and the browser's history recorder. Its TV and both sides' phones now remember visible questions across visits and refreshes; answer keys and queued questions remain private.

The existing browser history schema, storage limit and encounter-order update function are retained. No accounts, timestamps or new personal data are introduced.

## Verification completed

- **25 new shared-selector/history checks passed**: exhausted formats, mixed topics, editions, race tiers, Board/Knockout/So Close, unseen preference, full finite-bank rotation, mixed/retired aliases, explicit recording, fact-family deduplication, strict difficulty bands, stable candidate-filtered snapshots, shared history scans and read-only source/history behaviour.
- **88 targeted tests passed** across the new checks and existing question history, related facts, levels, supply, formats, So Close, Quiz Race, Knockout, creative exhaustion and Brain exhaustion suites.
- **18 Grid tests passed**, including the three new regressions, existing catalogue/board constraints, rules, privacy, scoring and sealed-room recovery.
- The full candidate run exposed two failures in the numeric-distractor audit's forced-draw fixture, reproduced independently as **4 passed / 2 failed**. That fixture marked a target's reviewed alias as already asked while expecting the target wording to remain unasked. With the intentional family-aware Knockout selection, both wordings are the same played fact. The fixture now leaves the target family eligible and deterministically selects the exact authored wording within it. **All six numeric-distractor tests pass**, retaining every row/choice assertion, all **204 audited revision occurrences**, the original identity hash and the exact permitted violin-history migration. No production selector was relaxed and no count or golden assertion was reduced.
- The extended Catch Up browser scenario passed a complete game on a TV and two phones, saved only encountered opaque IDs in order, preserved that order on reload, and checked the existing 30-player compact captain layout.
- **18 consumer/recovery tests passed** across Catch Up, Spotlight, party games and real sealed-room handover.
- No new content, question count, factual verification, physical-device performance result or production deployment is claimed by these tests. Full candidate tests, CI and release status belong in the pull request.

## Limits

Recency is relative to the history retained by the room or browser, not a calendar timestamp or an account shared across devices. The browser keeps its existing `jambaloop-question-history-v1` schema and 2,000-ID limit. Known reviewed fact families remain linked; unrelated or unreviewed rewordings are not automatically inferred to be the same fact. A finite eligible tier must eventually repeat, and a one-question tier has no alternative. The fallback is older-first reuse within the game's constraints, not unlimited unique questions.

## Bounded selector performance check

A local before/after check found avoidable CPU overhead in the first recency implementation: sorting repeatedly recalculated the same prompt hashes. Caching those ranks improved the 2,000-ID case, but a subsequent aggregate-history check exposed another regression. At 600,000 valid IDs, repeated full-history Map copies took median wall times of 2,247ms for Mixed 40 and 1,217ms for private 300, with peak RSS of 382–388MiB. Release was held for this fix.

The final implementation streams history once into a candidate-bounded index, without creating a temporary entry array. It preserves the original absolute positions and all relevant reviewed aliases, precomputes each candidate's rank once, and shares one snapshot across combined formats and both So Close sources. Every production caller supplies its complete eligible pool; Grid includes its corrected and replaced stems. No stored ID is removed or capped. Structural regressions verify stable snapshots, ignored IDs remaining in the original history, absolute positions, alias handling and a single history traversal for combined draws. No fragile timing threshold is used in CI.

The follow-up used Node 22 in one process, eight warm-ups and 24 alternating samples for each version, using the same 2,000 distinct opaque IDs distributed across the catalogue. Setup/import time was excluded. The original selector files were confirmed byte-for-byte identical to `f3e4d2c`. Values below are local milliseconds, shown as **median / p95**:

| Draw | History | Original | Bounded recency |
| --- | --- | ---: | ---: |
| Mixed 40 | Empty | 26.04 / 37.11 | 1.54 / 2.61 |
| Mixed 40 | 2,000 IDs | 27.33 / 38.11 | 17.84 / 23.90 |
| Private 300 | Empty | 25.24 / 37.36 | 3.71 / 6.15 |
| Private 300 | 2,000 IDs | 24.56 / 35.52 | 15.96 / 24.20 |
| Board level 3 | Empty | 0.020 / 0.044 | 0.018 / 0.044 |
| Board level 3 | 2,000 IDs | 0.020 / 0.081 | 0.159 / 0.286 |
| Grid board | Empty | 2.87 / 5.00 | 3.80 / 6.18 |
| Grid board | 2,000 IDs | 13.47 / 17.46 | 14.45 / 23.16 |

The aggregate checks ran each selector/version in a separate Node 22 process with a 512MiB heap cap and 35-second timeout, two warm-ups and three measured draws. Both versions received the same 6,844 distinct catalogue IDs plus enough synthetic valid IDs to reach 20,000 or 600,000. The latter models the aggregate input shape of 300 devices contributing 2,000 IDs each; it is not a real group or an advertised player-capacity test. Setup/import and explicit pre-sample GC time were excluded from the measured draw; peak RSS covers the entire subprocess.

| IDs | Draw | Original median wall / CPU ms | Bounded median wall / CPU ms | Peak RSS MiB, original → bounded |
| ---: | --- | ---: | ---: | ---: |
| 20,000 | Mixed 40 | 33.55 / 51.45 | 24.92 / 36.81 | 84.8 → 91.4 |
| 20,000 | Private 300 | 33.01 / 52.16 | 25.77 / 40.56 | 85.5 → 88.3 |
| 20,000 | Board level 3 | 0.21 / 0.36 | 2.31 / 6.01 | 84.4 → 84.2 |
| 20,000 | Grid board | 20.58 / 41.43 | 21.00 / 43.22 | 85.8 → 87.0 |
| 600,000 | Mixed 40 | 37.21 / 55.82 | 65.11 / 81.02 | 150.2 → 150.4 |
| 600,000 | Private 300 | 34.72 / 62.89 | 72.47 / 113.52 | 150.8 → 149.8 |
| 600,000 | Board level 3 | 0.24 / 0.27 | 29.07 / 40.97 | 151.4 → 149.7 |
| 600,000 | Grid board | 23.45 / 40.95 | 51.68 / 75.02 | 150.6 → 149.7 |

History is still scanned in order, so very large histories cost CPU even when only a small tier is eligible. Allocation now scales with eligible question keys instead of the whole room history, and the severe multi-second/large-allocation regression is removed. These are bounded local measurements, not production-load, concurrency, network-latency or physical-device benchmarks. Grid's tail and individual large-history samples varied. After the final optimisation, **121 targeted selector/history, Grid, race, Knockout, numeric-distractor and real-room recovery tests passed**, with no skips or failures.
