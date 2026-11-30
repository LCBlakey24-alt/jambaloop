# Content depth and game review — 30 November 2026

## Scope and release status

This batch follows the creator’s request to keep improving the existing games, add both Family and After Hours material, deepen weak question categories and make Floor Time more playful. It starts from the released card-table/gameplay commit `efd9516140cb161f93d160b8222c17c713fad490` (PR #194).

This document describes the candidate and its local evidence. The pull request records the exact checked head, browser workflow results, merge commit and live Render deployment separately. Content files on a branch are not deployment evidence.

The catalogue remains **30 registered room modes plus standalone Marble Race**. No new game tile, account system, runtime AI, paid service, player-submission database or custom-pack format is introduced. Amazon contact details, signing and Appstore submission remain deferred as requested.

## Actual creative bank counts

These counts come from the assembled runtime banks, not just the new source modules. Text is normalised for punctuation, case and spacing; that catches exact text duplicates, while similar ideas still require editorial review. Reply cards, pairings, generated combinations and calculated puzzle instances are reported separately.

| Content unit | Family before | Family after | After Hours before | After Hours after |
|---|---:|---:|---:|---:|
| Punchline Party prompts | 216 | **312** | 116 | **180** |
| Fill the Blank prompts | 191 | **303** | 102 | **170** |
| Fill the Blank reply cards | 318 | **358** | 162 | **226** |
| Same Page prompts | 190 | **302** | 92 | **160** |
| Spot the Bluff prompts | 227 | **307** | 108 | **172** |
| Top Answers polls | 186 | **302** | — | — |
| Floor Time scenarios | 24 | **100** | 26 | **62** |
| Floor Time unordered matchups | 240 | **316** | 252 | **388** |
| Fork helpful / defence cards | 121 | **141** | 94 | **124** |
| Fork nuisance / sabotage cards | 109 | **129** | 94 | **124** |
| Don’t Look! clues | 280 | **324** | — | — |
| Sketch Sprint standalone drawings | 172 | **212** | — | — |
| Sketch Sprint animal/action combinations | 240 | **240** | — | — |
| Brain Ladder calculated instances | 240 | **360** | — | — |
| Brain Ladder reasoning structures | 10 | **20** | — | — |

The Family replay pack adds **680 authored entries** across eight games; Floor Time separately adds **76 scenarios**. Together, those batches add 756 authored content units across nine games. The six existing After Hours editions receive **424 authored entries**. Brain Ladder gains ten reasoning structures producing 120 additional numerical instances. These different units should not be combined into an advertised count of independently authored questions.

Five Family prompt banks now exceed 300 unique prompts. This does **not** justify advertising “300 questions in every game”: the After Hours banks remain smaller, several games use shared trivia, and Bank, Relic Riot, Colour Circuit, Shade, Bloodmoon and Marble Race are led by their mechanics rather than a question quota.

Fill the Blank had 192 older rows but 191 distinct prompts. Its duplicated magician sentence is removed during legacy-bank assembly; new additions still fail validation if they duplicate an active entry. Existing history identity is retained. [Family editorial evidence](FAMILY_REPLAY_EXPANSION_2026-11-30.md) records the deck-by-deck details.

Don’t Look! now has **36 clues in each of nine decks** and 180 clues eligible for Actions Only. Sketch’s new drawings target its thinner Standard bank and add Challenge variety: final Easy / Standard / Challenge counts are **167 / 104 / 181**. Its 452 total prompts comprise 212 individual drawings and 240 existing combinations.

## Floor Time: everyday arguments and absurd choices

The new Family scenarios include the creator’s requested pizza versus cheeseburger, McDonald’s versus KFC, and whether a closed door is “on” or “off”. Other themes include pineapple on pizza, cereal order, cold pizza, subtitles, birthday weeks, octopus trousers, magical pets and how to welcome aliens.

All 76 new Family scenarios have exactly two sides. The engine already supported two or more choices; the content contract and tests now recognise that valid shape. Earlier four/five-choice scenarios retain their IDs and option positions, so previous matchup histories remain meaningful. The existing no-repeat test still traverses every matchup before recycling; it was not weakened to accommodate the expansion.

The adult addition contains 16 direct two-sided arguments and 20 four-choice situations, covering shared homes, dates, workplace irritation, money/admin and fictional bureaucracy. Two copy improvements came from independent editorial review: a near-duplicate retirement-card joke was replaced, and the pet debate now makes its powers’ trade-off explicit. One older adult premise now asks about a fictional sitcom hangover scene instead of claiming an actual cure; its ID and choice positions remain unchanged.

These are original opinion prompts with no factual answer key. Recurring internet discussion topics are not labelled “trending now” or given invented popularity claims.

## Factual coverage and source review

The new sourced batch contains **106 records**: 18 multiple-choice questions, 26 estimates, 26 ordering questions, 12 dedicated So Close measurements, 12 More or Less comparisons and 12 finite Rare Find answer sets. A record is not necessarily a previously unused underlying fact: the source review identifies deliberate format reuse and derived comparisons.

The baseline inventory found **14 empty combinations** among the 26 named categories × four formats × three difficulty bands. Each affected combination receives three reviewed entries. The final inventory has **no empty combination** across those 312 cells. Many remain thin, with only one to three entries; this removes empty selections without claiming that every specialist format can yet support a long fresh match.

| Runtime pool | Before | After | Counting scope |
|---|---:|---:|---|
| Shared Mixed Bag, all formats | 1,974 | **2,002** | Runtime fact-identity deduplication; excludes Christmas and specialist topics |
| Mixed Bag multiple choice | 1,130 | **1,148** | Separate format selection |
| Mixed Bag true/false | 570 | **570** | Unchanged |
| Mixed Bag estimates | 141 | **146** | Separate format selection |
| Mixed Bag ordering | 136 | **141** | Separate format selection |
| So Close / Way Off Mixed Bag | 213 | **230** | Dedicated measurements plus eligible shared estimates |
| More or Less comparisons | 53 | **65** | Easy 26 / Medium 20 / Hard 19 |
| Rare Find room answer sets | 44 | **56** | Easy 31 / Medium 20 / Hard 5 |
| Rare Find measured-panel sets | 15 | **15** | Unchanged; no invented frequency data |

Do not add the format or difficulty totals to advertise a unique overall question count: the selector deduplicates underlying facts, and the same bank supports several games. The new choices enter the verified-choice catalogue used by Board Race and Grid Gambit as well as the ordinary shared quiz modes. The separately curated Family Favourites and Quiz Challenge packs are unchanged.

The [source-review record](FACTUAL_CONTENT_EXPANSION_2026-11-30.md) documents precise editions, years, units, rounding, closed-set membership and primary references. An independent review of the twelve dedicated estimates and twelve Rare Find sets checked the arithmetic and answer aliases; it also improved the visible scope of the sentence-types question and accepted ordinary “bass” aliases for orchestral double bass.

The measured Rare Find research-panel bank is unchanged. New room-rarity answer lists do not invent population frequencies, percentages or panel votes. Custom quizzes and player answers are excluded from bundled-content counts.

## Brain Ladder: new kinds of reasoning

Each of the ten levels keeps its original 24 instances and gains twelve from a second structure. Existing IDs and positions are stable. The new structures cover missing spaces, equal sharing, time addition, ranking, rectangle widths, age totals, symbol chains, grid routes, bicycle/tricycle wheels and restricted three-digit codes.

Answers were checked through independent methods: inverse arithmetic, clock addition using date arithmetic, ordering predicates, constraint substitution, dynamic path counting, brute-force vehicle counts and exhaustive code enumeration. Every instance has exactly one correct option and three distinct alternatives. The total of 360 represents calculated instances, not 360 independently designed puzzle ideas.

The browser harness now forces a new instance at every level through ordinary saved-question history, then plays a complete ten-level climb at 1280×720 with a 320×568 phone. Other TV/tablet runs retain the shorter climb. Questions and private choices still go through the actual multiplayer flow.

## Confirmed gameplay and presentation fixes

### Fill the Blank: stale selection under an alternative action

After a redraw, an old `handVersion: 0` submitted with `action: 'card'` correctly returned 409. The same old slot submitted as `action: 'write'` previously returned 204 and could lock a different card from the replacement hand. The mode now requires its correct action before resolving the slot. Wrong action types return 400, stale hands still return 409, and neither error locks a reply. Regression tests failed before this change and pass after it.

### Same Page and Top Answers: repeats after history exhaustion

Both selectors previously returned to unrestricted random choice when their prompt banks had all been seen. Reusing a `Set` entry also left it at its old history position. A complete history and deterministic random choice reproduced consecutive identical prompts.

The selectors now prefer unseen eligible prompts, then use the least recently played eligible prompt. They honour raw text, older prefixed history and the existing opaque IDs, use the newest occurrence when aliases coexist, and replace the replayed entry’s aliases with its canonical ID at the end of history. They preserve unrelated history and edition separation. Eleven new history tests cover the real selectors and public round flow; ten failed before the fixes.

### Brain Ladder: repeats after a complete level

An independent review reproduced the same exhaustion problem inside a Brain Ladder level. Its selector now rotates the least recently played puzzle after all unseen puzzles are used, staying strictly within the requested level. The round refreshes the existing puzzle-ID and opaque-ID history and consolidates an old raw prompt alias. Four dedicated tests cover these cases; the two replay regressions failed before the fix. The original puzzle IDs and difficulty ladder are preserved.

### Brain Ladder: a shortcut in the wrong-answer choices

Visual review exposed a more serious mathematical weakness in the old and new distractors. Although answer buttons were shuffled, the correct **value** was second-smallest in all 192 original numeric puzzles and 108 of the 120 new numeric/clock puzzles. Picking that rank without solving anything won **300 of 312 quantitative questions (96.15%)**. The older weekday and colour questions also offered predictable consecutive subsets.

Wrong-answer sets now vary their values, gaps and answer rank within each reasoning family, subject to real bounds. Positive widths and counts do not gain negative distractors; clock choices remain valid times; the second-largest-card task keeps choices that actually occur among the displayed cards. Its answer naturally occupies one of the two highest offered ranks, and those are split evenly. Other quantitative families balance all four ranks. Weekday and colour subsets also vary, removing the fixed cyclic-window shortcut.

The same second-smallest strategy now wins **75/312 (24.04%)**, close to the 25% baseline of four-option guessing. The four rank totals are 75 / 75 / 81 / 81; the small excess in the upper ranks comes from the explicitly ranked-card task. A regression forces every quantitative puzzle through the real shuffled selector and measures this strategy. This is evidence against the identified shortcut, not a claim that every possible guessing strategy has been exhaustively analysed.

All 360 prompts, answers, explanations, levels, variants, IDs and history IDs match the pre-fix snapshot. Only the wrong-answer sets change. Existing in-progress rounds keep their stored choices; fresh rounds use the corrected bank.

### Honest dates and clearer lobby copy

Floor Time no longer displays a factual quiz review label. Expanded editions show their own **content updated 30 November 2026** label on the TV and phones. The separate whole-library `factsCheckedOn` value remains **27 November 2026** because this is a bounded content review, not a new review of every older fact. New sourced records carry their own review metadata.

The updated label is withheld for private custom quizzes, true/false-only quiz selections, Symbol Dash, the unchanged Rare Find panel and separately curated quiz packs not expanded in this batch. The custom Knockout lobby explains its existing continuation rule: “Your quiz starts the ladder; built-in questions follow if players remain.” This is a copy clarification, not a change to elimination or decider rules. Card-table copy also handles “1 card” and “1 play” correctly.

## Catalogue coverage and limits

| Games | Coverage in this pass |
|---|---|
| Classic Quiz, Spin the Wheel, Board Race, Dice Rally, Knockout, Team Showdown, Hot Potato, Quiz Race, Catch Up, Spotlight Wheel, Grid Gambit | Shared question supply, category/format/difficulty inventory, selection and existing multiplayer regression coverage; custom Knockout continuation reviewed |
| Punchline Party, Fill the Blank, Same Page, Spot the Bluff, Fork in the Tracks | New Family/After Hours content, real selector reachability, hand/prompt privacy, action and stage boundaries; targeted manual engine review |
| Floor Time, Top Answers | New debates/polls, private voting, real-room popularity, repeat history and browser flow |
| Brain Ladder | Independent answer checks, ten-level supply, private choices, real phone/TV climb |
| So Close, Way Off, More or Less, Rare Find | Bounded sourced content, strict difficulty selection and existing reveal/scoring/survival tests; no fabricated panel data |
| Don’t Look!, Sketch Sprint | Clue/drawing supply, difficulty and alias checks, private prompts and existing controller tests |
| Bank, Relic Riot, Colour Circuit | Existing card-engine, turn, retry, privacy and recovery regressions; card-count grammar; no question quota or speculative rule change |
| Shade, Bloodmoon, standalone Marble Race | Existing mode-specific regression and browser gates retained; no unrelated gameplay changes |

This is a full-catalogue automated run with targeted source and manual logic review, not a claim that every code path or every device has been proven bug-free. Automated tests do not establish humour, real-group pacing, age suitability for every household, or physical Fire TV performance. Human mixed-age and adult-group playtests remain the way to judge those qualities.

## Verification and reproducibility

The unchanged baseline passed **982/982 tests**. The completed candidate, including the distractor correction, passed **1,030/1,030 tests**, with zero failures, cancellations or skips, in 92.9 seconds. The first combined run exposed four obsolete content fixtures: an incomplete family-card list, an expectation that NBA Easy estimates were still empty, the prior Easy pool's exact size, and the dedicated measurement provenance contract. The membership/supply fixtures were updated without relaxing their edition, band or replay safeguards. The dedicated additions retain the established `sourced` status, and that older provenance assertion remains unchanged.

Targeted regressions reproduced the stale-hand action bypass and the three exhausted-history repeat issues before their fixes. Five further distractor tests preserve puzzle identity, enforce feasible choices and quantify the previously exploitable strategies through the real selector. Independent maths checks, selector reachability, aliases, prompt privacy and real HTTP flows are covered by the additional tests. `git diff --check` and syntax checks for the modified browser harnesses passed. Browser acceptance and physical-device verification are distinct from this local Node result.

- `node scripts/content-inventory.mjs` reproduces the current counts, difficulty gaps, panel/room distinction and explicit catalogue. The [release inventory](CONTENT_INVENTORY_2026-11-30.json) is checked in beside this record.
- Browser acceptance covers the launcher and the card, party, quiz, racing and controller multiplayer suites. The separate Marble-specific browser workflow did not trigger in this batch because its relevant files were unchanged; Marble's Node regressions remain part of the full test suite. The Floor Time run forces the new closed-door debate through normal history, checks TV/phone update labels and the absence of a fact-check label, and completes the voting flow. The settings harness now checks the three-question NBA Easy pool and the five Hard Rare Find room sets; its old empty/smaller-pool expectations were updated after CI exposed them.
- Both question QA and browser workflow path filters now include root game/content modules, so a later edit solely to a new bank still triggers the relevant gates.
- Exact-head GitHub Actions, visual artifact inspection, merge and Render Live evidence belong in the pull request. No Amazon upload or physical-device claim follows from those web checks.

## Next content priorities

Continue filling thin subject/format/difficulty cells beyond their first three questions, grow the smaller After Hours banks, and use group feedback to remove prompts that are unclear or consistently unfunny. Keep individual authored questions distinct from generated combinations and reused facts in marketing counts. The existing custom quiz builder remains available; shared prompt packs and a reviewed player-submission pipeline are separate future work, not implied by this release.
