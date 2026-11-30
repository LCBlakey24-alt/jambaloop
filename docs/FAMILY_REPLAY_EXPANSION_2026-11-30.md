# Family replay expansion — 30 November 2026

## Scope and status

This authored content batch is implemented in the working release candidate. It is not deployment evidence. It adds **680 original entries** across eight existing games, with no new game tile, runtime generation, external content service or client endpoint. After Hours remains a separate, explicitly selected edition; its additions are documented separately.

The owner requested continued content expansion toward 300–500 real questions or prompts where the game benefits from a bank. The first family batch brings the five main writing/matching/poll banks above 300 unique prompts. Card games and other gameplay-led modes do not acquire artificial question quotas.

## Actual before and after

Counts are the unique active text in the assembled runtime banks, including earlier packs. Case, whitespace and punctuation are normalised for duplicate checking. Reply cards, word clues, authored drawings and generated combinations are separate content units.

| Game / content unit | Before | Added | After |
|---|---:|---:|---:|
| Punchline Party prompts | 216 | 96 | 312 |
| Fill the Blank prompts | 191 | 112 | 303 |
| Fill the Blank reply cards | 318 | 40 | 358 |
| Same Page prompts | 190 | 112 | 302 |
| Spot the Bluff prompts | 227 | 80 | 307 |
| Top Answers polls | 186 | 116 | 302 |
| Don’t Look! words / phrases | 280 | 44 | 324 |
| Sketch Sprint standalone authored drawings | 172 | 40 | 212 |
| Sketch Sprint animal/action combinations | 240 | 0 | 240 |
| Fork in the Tracks good cards | 121 | 20 | 141 |
| Fork in the Tracks bad cards | 109 | 20 | 129 |

Fill the Blank previously contained 192 rows but only 191 distinct prompts. The sentence `The magician's final trick involved ____.` occurred in both v2 and v3. The family bank now keeps one copy of that older sentence before appending the new pack. Earlier pack contents, other prompt text and stable history IDs are retained. The new bank is checked for duplicates rather than silently deduplicating new additions.

Don’t Look! now has **36 entries in each of its nine decks**. Backstage receives twelve additions; each other deck receives four. Its Actions Only round can draw 180 eligible clues from the existing five allowed decks. The three round styles continue to share their banks.

Sketch Sprint receives **20 Standard and 20 Challenge drawings**, selected individually. Its final difficulty counts are Easy 167, Standard 104 and Challenge 181. The 240 existing animal/action combinations remain explicitly distinguished from independently chosen content. New answer aliases cover natural alternatives, with no accepted guess shared by different pictures. Original drawing IDs remain unchanged.

Fork’s seven family scene introductions and three stage instructions are unchanged. Its replay expansion is in the cards that players actually combine and argue for, not extra introductory flavour lines.

## Editorial decisions

- The new source is `family-replay-expansion.js`; family-only imports assemble it into the existing game modules.
- Punchline uses varied original situations spanning everyday objects, community events, fantasy, journeys, food, games and inventions.
- Fill setups have exactly one complete noun-phrase gap. New reply cards carry their own articles, so setups do not add a second `a` or `an` immediately before the gap.
- Same Page uses familiar, short prompts with several plausible answers. It does not require personal disclosures or claim a factual answer key.
- Each new Bluff prompt has an explicit intended broad answer shape. Tests exercise the actual hint function and confirm that only the bluffer receives the hint, informed players receive the prompt, and the TV receives neither during writing.
- Top Answers has exactly four distinct opinion choices per prompt. Popularity continues to come from the people playing, without invented survey figures or factual correctness claims.
- New Fork cards remain sentence-safe noun phrases, with helpful things in the good pool and harmless fictional nuisances in the bad pool.
- A comparison with the older banks caught and replaced several near-duplicate ideas, including the unnecessary-app/gadget setup, a weekly newspaper column, a secret castle passage, and a vending machine selling empty packets. Exact duplicate and answer-alias checks are automated; semantic originality still needs editorial judgement.

Frozen server-only exports expose the assembled family Punchline, Bluff and Fork pools for reproducible inventory. They do not expose complete content banks through a client API. The factual review date is unchanged because this is a creative content batch, not a full trivia-library verification.

## Verification

Before editing, the focused existing game/content checks passed **39/39**.

The added `test/family-replay-expansion.test.js` passed **8/8**. It covers assembled-bank uniqueness and inclusion, family/After Hours separation, returning-player selection of every new core prompt, blank grammar shape, every new Bluff hint and its private projection, valid reachable polls, word lengths and deck eligibility, drawing aliases/difficulty/old IDs, and real Fork good/bad dealing with hands hidden from the driver and TV.

A combined focused run passed **52/53** tests. The sole failure was the old `test/content-expansion-v2.test.js` assertion that every Brain Ladder level contains exactly 24 puzzles, which conflicts with the separate concurrent Brain Ladder expansion. No family-content test failed. The release owner is handling that fixture and the full-suite gate.

## Remaining review

Automated checks establish selection, structure, uniqueness and privacy contracts. They do not prove that every prompt is equally funny, that a room will naturally converge on the same answer, or that every drawing feels right at its assigned difficulty. Mixed-age group playtesting should sample the new Standard/Challenge drawings, broad Bluff shapes, noun-phrase combinations and actable clues. Existing non-prompt card games need gameplay testing rather than hundreds of questions. Future custom prompts remain a separate editor/validation task and are not counted as bundled authored content.
