# Content round three — 10 December 2026

Owner-approved content round on branch `work/content-round3` (from `39e2bed`). It is **not merged or deployed**. `factsCheckedOn` in `public/content-date.js` is unchanged (`2026-11-27`): this is a bounded addition, not a full library fact check.

| Bank | Before | After |
|---|---|---|
| Rare Find panel (measured categories, Easy/Medium/Hard) | 77 (40/25/12) | 90 (40/25/25) |
| Brain Ladder | 20 puzzle structures, 36 per level, 360 puzzles | 40 structures, 60 per level, 600 puzzles |
| So Close Easy, lowest topic | 10 (on 20 of 26 topics) | 15 on every topic |
| Shared trivia: new estimate / order / true-false rows | — | 119 / 33 / 19 (171 records) |
| Quiz Family mix (“Family mix · ages 8+”) | 98 rows; language 0, maths 0, technology 1 | 133 rows; language 12, maths 11, technology 13 |

## 1. Rare Find panel: 13 more Hard categories

File `rare-panel-data.json`; data standard as in [RARE_FIND_DATA_2026-12-06.md](RARE_FIND_DATA_2026-12-06.md) and [RARE_FIND_PANEL.md](RARE_FIND_PANEL.md).

- Source: Banks & Connell UK category production norms (OSF `jgcu6`, CC BY 4.0), CSV `https://osf.io/download/nz38s/`, downloaded again on 10 December 2026 and matched to the recorded SHA-256 `9c22790b…2ada`.
- Counts are the verbatim `prod.freq` values; answers were only dropped, never edited or added. Panel size stays 20.
- New difficulty-5 categories (answers kept / in the source): fraction (46/62), positive personal quality (90/95), positive emotion (35/54), social relationship (50/60), time of day (64/71), healthcare profession (53/64), part of a building (72/84), cosmetic (36/43), social gathering (44/58), building (73/85), kitchen appliance (34/77), profession (105/110), reading material (40/47).
- Dropped answers: duplicates of another answer's alias, brand names, utensils in “kitchen appliance” (not appliances), and anything unsuitable for a family room in “social gathering” (pubs, bars, drinks, nightclubs, hen and stag dos, riots, protests, funerals). The panel now holds 3,016 answer entries.
- `test/rare-find-panel-depth.test.js` floors raised to 90 categories and 25 Hard.

## 2. Brain Ladder: twenty more puzzle structures

New file `brain-depth-2026-12-10.js` (exported `brainDepthDecember10`), joined to each level in `brain-ladder.js` after the earlier puzzles, so every existing ID keeps its place.

- Two new reasoning structures per level, twelve calculated instances each (240 puzzles, ids `brain-v3-<level>-<n>`). Level 1: counting back, bus passengers. Level 2: halving, leg counts. Level 3: month offsets, change from £1. Level 4: sharing with remainders, inclusive day counts. Level 5: add-the-last-two sequences, rectangle side from area. Level 6: missing value for a mean, percentages. Level 7: packs needed, bells ringing together. Level 8: growing gaps, four-in-a-row patterns. Level 9: digits used to number pages, ages later. Level 10: taps filling together, squares in a grid.
- Difficulty rises with the level: small whole numbers and one step at the bottom; two- and three-step reasoning (lowest common multiples, combined rates, counting squares of every size) at the top.
- Choices use the existing `balancedBrainChoices`, so the correct answer is balanced across the four sorted positions in every family (3/3/3/3).
- `test/brain-depth-2026-12-10.test.js` re-solves every instance with an independent checker, pins positions and IDs, and checks a returning group sees all 24 new puzzles of a level before any repeat. Count expectations updated in `brain-ladder`, `content-expansion-v2`, `brain-distractor-balance` (the earlier-structure distractor audit now names its scope) and `brain-exhaustion-history`.

## 3–5. Trivia depth and the Family mix

New file `verified-round3-2026-12-10.js`: `reviewedRound3December10` (shared trivia, by topic) and `familyMixRound3` (Family mix choice rows). It is registered in `questions.js` (the reviewed multi-format loop), `difficulty-questions.js` (appended after the 9 December Family rows) and `scripts/fact-check-ledger.mjs`.

### So Close Easy, estimates, put-in-order and true/false

So Close draws its Easy questions from its own measurement bank plus the shared Easy estimates, so the 119 new Easy estimates (levels 1–2) serve So Close, Way Off and single-topic estimate rounds together. Counts are what the live selectors deal (`makeSoCloseQuestions` / `makeQuestions`, Christmas excluded from other topics):

| Topic | So Close Easy | Easy estimates | Put in order (E/M/H) | True/false (E/M/H) |
|---|---|---|---|---|
| general | 11 → 16 | 10 → 15 | 10/10/10 → 13/10/10 | 15/17/18 (unchanged) |
| history | 10 → 15 | 10 → 15 | 10/10/10 → 12/10/10 | 15/15/16 (unchanged) |
| news | 10 → 15 | 10 → 15 | 10/10/10 → 11/11/10 | 15/15/15 → 17/16/15 |
| christmas | 10 → 15 | 10 → 15 | 10/11/10 → 12/11/10 | 15/16/16 (unchanged) |
| entertainment | 10 → 15 | 10 → 15 | 10/10/10 → 12/11/10 | 15/15/16 (unchanged) |
| sports | 10 → 15 | 10 → 15 | 10/10/10 → 13/10/10 | 19/23/18 (unchanged) |
| geography | 14 → 16 | 10 → 12 | 10/10/10 (unchanged) | 15/15/15 → 17/17/15 |
| science | 10 → 15 | 10 → 15 | 10/10/10 → 12/11/10 | 15/16/17 (unchanged) |
| food | 10 → 15 | 10 → 15 | 10/10/10 → 11/11/10 | 15/16/16 (unchanged) |
| music | 10 → 15 | 10 → 15 | 10/10/10 → 11/10/10 | 15/15/16 (unchanged) |
| books | 10 → 15 | 10 → 15 | 10/10/10 → 12/11/10 | 15/15/15 → 18/15/15 |
| technology | 10 → 15 | 10 → 15 | 10/10/10 → 11/11/10 | 15/16/15 (unchanged) |
| art | 10 → 15 | 10 → 15 | 10/10/10 (unchanged) | 15/17/15 (unchanged) |
| games | 10 → 15 | 10 → 15 | 14/10/10 → 17/10/10 | 20/15/15 (unchanged) |
| animals | 13 → 15 | 10 → 12 | 10/10/10 (unchanged) | 18/15/15 (unchanged) |
| space | 15 (unchanged) | 10 (unchanged) | 10/10/10 (unchanged) | 15/16/15 (unchanged) |
| language | 11 → 16 | 10 → 15 | 10/10/10 → 12/10/10 | 15/15/15 → 18/17/15 |
| maths | 10 → 15 | 10 → 15 | 10/10/10 → 11/11/10 | 15/15/15 → 18/16/15 |
| football | 10 → 15 | 10 → 15 | 10/10/10 (unchanged) | 19/19/15 (unchanged) |
| nba | 10 → 15 | 10 → 15 | 10/10/10 (unchanged) | 15/23/15 (unchanged) |
| nfl | 10 → 15 | 10 → 15 | 10/11/10 (unchanged) | 15/19/17 (unchanged) |
| nhl | 10 → 15 | 10 → 15 | 10/10/10 (unchanged) | 15/21/17 (unchanged) |
| f1 | 10 → 15 | 10 → 15 | 10/10/10 (unchanged) | 15/21/16 (unchanged) |
| olympics | 10 → 15 | 10 → 15 | 10/10/10 (unchanged) | 15/24/15 (unchanged) |
| disney | 10 → 15 | 10 → 15 | 10/10/10 (unchanged) | 20/16/15 (unchanged) |
| superheroes | 10 → 15 | 10 → 15 | 10/10/10 (unchanged) | 21/18/15 (unchanged) |

Put-in-order rows went to the everyday topics where four well-separated, stable items exist; the five topics sitting at exactly 15 true/false rows per band got the new true/false rows. Art got no order row: every idea checked already existed.

### Quiz Family mix

35 choice rows, levels 1–3: 12 language (opposites, parts of speech, rhymes, punctuation, past tense, capital letters, compound words, a French greeting), 11 maths (shape and solid names, sum and product, triangle and circle words, the numerator, right angles, units) and 12 technology (mouse, Wi-Fi, keyboard keys, icons, cursor, scanner, webcam, microphone, apps, memory sticks, strong passwords). No option uses a number, so the mix keeps its numeric-answer balance; no answer stands out by length.

### Provenance, honestly stated

- Every record carries a source URL, an evidence line, its factual scope, `reviewedOn: '2026-12-10'` and a `sourceNote`. They were written from long-established reference knowledge, **not read from the page on the day**, so every record is `status: 'sourced'` with no `verifiedOn`; the fact-check ledger counts them as *weak* (not officially checked), and the test pins that. Re-check them against the cited page before raising any to verified.
- Sources are mostly Wikipedia articles, with official pages where a rulebook or body states the fact (IFAB Laws, NBA rulebook, SPFL, NASA DART, Bank of England, NCSC, BIPM, EU country list), OpenStax for maths definitions, and Merriam-Webster or Cambridge for word facts. Arithmetic answers carry `answerMethod: 'derived'` with the working.
- An automated check on 10 December 2026 fetched all 173 cited URLs (all returned HTTP 200) and looked for each non-derived estimate's answer in the page text: found for all 101. This is only a presence check (small numbers appear on most pages), not a reading, so it does not raise the status.
- Anything that can change names its year or season in the prompt (2025/26 and 2025–26 seasons, the 2026 F1 grid, 2024 events), so every record is `mayChange: false`.
- Duplicate screening: every prompt was searched against all banks (exact wording and the underlying fact). About 45 drafted rows were replaced or dropped because the same fact already existed in another format (for example hours in a week, Henry VIII's wives, Boxing Day's date, balls in an over, Infinity Stones, Paris 2024 and London 2012 as hosts, Ben Nevis, Oliver Twist's author). Two order rows that shared three of four items with existing rows were dropped.
- All content is original; no other show's material; no real living people in joke content; the Family rows are family-safe.

## Tests

- New: `test/content-round3-2026-12-10.test.js` (So Close Easy ≥ 15 on every topic; record shape and honest status; every row reachable in its topic and band with its source; Family mix order, floors and option rules; ledger entries and the unchanged `factsCheckedOn`).
- `test/verified-easy-replay.test.js` pins its own edition's counts; it now leaves this round's rows out of those counts and checks exhaustion against the full live pool.
- Full suite: 1,643 tests before this round; 1,653 after, all passing (10 December 2026).
