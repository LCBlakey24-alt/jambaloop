# Question bank batch 1 — 16 December 2026

First bounded batch of the staged programme in [issue #255](https://github.com/LCBlakey24-alt/jambaloop/issues/255): 300 distinct facts per topic, 50 at each of levels 1–6, across the 26 selectable topics (18 everyday, 8 specialist). Mixed Bag is derived; the Family and Challenge editions are separate pools and are not counted toward the target.

**Status:** committed on the local branch `claude/question-bank-batch-1` only. Not pushed, not reviewed, not merged, not deployed.

**`factsCheckedOn` is unchanged (`2026-11-27`).** This is a bounded batch, not a full-library review, so it does not move the date players see in the lobby.

## What this batch did

| | Animals | NBA Basketball |
|---|---:|---:|
| Distinct facts before | 222 | 226 |
| New rows added | 85 | 48 |
| Same-level rewordings linked as one fact | 7 (4 families) | 0 |
| Distinct facts after | **300** (50 at every level) | **274** |
| Existing rows re-checked (seeded sample) | 30 | 30 |
| Corrections to existing rows | 0 | 0 |

133 new rows in total. Every new row is **source-verified**: its page was opened and read on 16 December 2026, and `evidence` records what the page says. No new row is editorial-only.

### Why these topics and levels

The 16 December inventory (below) put **Animals (222)**, **NBA Basketball (226)** and Olympics (227) at the bottom. Animals had the deepest level holes (L1 −21, L6 −24, L3 −15, L4 −12), so the batch filled those cells exactly and completed the topic. NBA's emptiest cells were L1 (−28), L6 (−21), L3 (−11) and L5 (−10); the batch filled L2, L3 and L5 to 50 and part of L1 and L6. Olympics was left for the next batch: the official Olympics site did not answer from this session, so it could not be sourced well.

### Added, by level and format

| Topic | L1 | L2 | L3 | L4 | L5 | L6 | Choice | True/false | Estimate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Animals | 23 | 6 | 17 | 12 | 3 | 24 | 63 | 14 | 8 |
| NBA Basketball | 11 | 4 | 11 | 0 | 10 | 12 | 41 | 2 | 5 |

Animals' L1/L2/L3 additions include seven extra rows that replace the seven duplicate rewordings now counted once (see "Duplicates" below).

No ordering questions were added: both topics already had 30+ ordering facts and the available sources suited single facts better.

### Files

- `verified-animals-2026-12-16.js` and `verified-nba-2026-12-16.js`: the new rows, each with `id`, `type`, `difficulty`, `prompt`, `answer`, `source`, `verifiedOn: '2026-12-16'`, `status: 'verified'`, `mayChange`, `evidence` and `factualScope` (plus `asOf` when the fact can change). Choice rows join the bank through `verified-questions.js`; true/false and estimate rows through `questions.js`, the same path as the 14 December packs. Both are registered in `scripts/fact-check-ledger.mjs`, where all 133 rows class as `official` with check date 2026-12-16.
- `related-trivia-facts.js`: four Animals families of same-level, same-format rewordings.
- `scripts/question-target-inventory.mjs` (existing, from PR #256) now also prints the gap to 50 at every level and a format-by-level table. Run it with `npm run inventory:questions`.
- `test/question-bank-batch-1.test.js`: schema and source metadata on every new row; no prompt repeats any existing prompt in the whole trivia bank; every row served in its intended topic, format and level with its own source as the citation; strict Easy/Medium/Hard bands; no new row in the Family or Challenge editions; unseen-first history; the linked families count once; Animals at 300 with 50 per level and NBA at 274; ledger class and the unchanged `factsCheckedOn`.

## Sources

| Source | Used for |
|---|---|
| San Diego Zoo Wildlife Alliance animal pages (`animals.sandiegozoo.org/animals/…`) | Most Animals rows: okapi, zebra, meerkat, porcupine, flamingo, hummingbird, capybara, armadillo, toucan, giraffe, koala, orangutan, rhinoceros, owl, chameleon, parrot, tiger, lion, wolf, spider, snake, whale, elephant, camel |
| NOAA Fisheries species pages | Blue whale (krill, scientific name), humpback (bubble nets) |
| Australian Museum, platypus | Bill, ankle spurs, electroreceptors |
| National Geographic, polar bear | Arctic range |
| Woodland Trust, hedgehog | Spines |
| RSPB, great spotted woodpecker | Drumming |
| Cambridge Dictionary | Hen, calf, lamb, foal, kitten |
| Basketball Reference (franchise index, champions and Finals MVPs, MVP, Rookie of the Year, career leaders, player pages) | NBA team names and history, titles, awards, records, nicknames |
| NBA Official Rulebook, rules 1 and 10 | Rim colour, ball pressure, three-second, eight-second and defensive three-second rules |

Every time-sensitive NBA question (career records, award and title counts, the current Los Angeles teams) names its season or says "as of December 2026", so it stays true as worded. The four true/false and estimate count rows (Lakers v Celtics titles, Jokić MVPs, Lakers titles, Knicks titles) also set `mayChange: true` with `asOf: '2026-12-16'`. The four-option record and team rows do not set `mayChange`, because `test/time-sensitive-recheck.test.js` requires a flagged choice record's `asOf` to be no later than that file's 1 December re-check date; they rely on the dated wording instead, which the same file's current-holder guard accepts. Animals facts are not time-sensitive.

Two wordings changed during testing: the spider silk question now reads "Through which organs at the tip of its abdomen does a spider release silk?" (the earlier wording matched the existing spider-body-sections duplicate guard in `test/verified-easy-replay.test.js`), and the Clippers question now reads "In the 2026–27 season, which NBA team shares Los Angeles with the Lakers?".

Wording is original; no question text was copied. Every choice row was checked for a single correct answer: for example the New Orleans question does not offer Jazz or Hornets (both former New Orleans NBA names), and the Sacramento question offers Royals only as a wrong answer because that was never the Sacramento name.

## Re-check of existing questions

Owner routine: re-check at least 30 existing questions in each extended topic. The sample is a seeded pick (mulberry32, seed `20261216`) of 30 rows from the ledger's live trivia rows for the topic, sorted by format then prompt, excluding this batch. Each row was checked against a page opened today; where the row already named a source, that source was re-opened.

### Animals (pool 253, 30 sampled)

All 30 answers are correct. 29 confirmed against a page read today; 1 re-read editorially only.

| Row | Result | Checked against |
|---|---|---|
| What do caterpillars grow into? — Butterflies or moths | Correct; **editorial only** (Butterfly Conservation life-cycle page did not load) | — |
| Staple food for UK puffins — Sandeels | Confirmed | RSPB puffin |
| Female brown kiwi heavier than males — true | Confirmed (2–3.9 kg against 1.4–3.2 kg) | Smithsonian's National Zoo, North Island brown kiwi |
| Pine marten throat patch — pale yellow | Confirmed | Woodland Trust pine marten |
| Diplodocus diet — plants | Confirmed (herbivorous) | NHM Dino Directory |
| Kingfisher third eyelid | Confirmed | RSPB kingfisher |
| Megaptera means big-winged | Confirmed | NOAA Fisheries humpback |
| Monotreme young hatch from an egg — true | Confirmed | Australian Museum platypus |
| Typical spider eyes — 8 | Confirmed | Australian Museum, how spiders see |
| Stag beetle jaws — fighting rival males | Confirmed | Woodland Trust stag beetle |
| Domestic cat toes — 18 | Confirmed | PetMD, polydactyl cats |
| Cuckoo eggs in other birds' nests | Confirmed | RSPB cuckoo |
| Pine marten blue droppings — bilberries | Confirmed | Woodland Trust pine marten |
| Red pandas first classed with raccoons — true | Confirmed (Procyonidae, 1825) | Smithsonian's National Zoo, red panda |
| Frogs are amphibians — true | Confirmed | San Diego Zoo, amphibians |
| Otter den — holt | Confirmed | Woodland Trust otter |
| Dormouse winter nests at ground level | Confirmed | Woodland Trust hazel dormouse |
| Giant panda cub milestones order | Confirmed (eyes 6–8 weeks, mobile 3 months, weaned 1 year, socially weaned up to 2 years) | Smithsonian's National Zoo, giant panda |
| Red squirrels mainly eat seeds and nuts | Confirmed | Woodland Trust red squirrel |
| Camel's hump a water tank — false | Confirmed (fat) | San Diego Zoo camel |
| Crocodiles lay eggs — true | Confirmed | San Diego Zoo crocodilian |
| A bat is a bird — false | Confirmed (class Mammalia) | San Diego Zoo bat |
| Humpbacks told apart by tail flukes | Confirmed | NOAA Fisheries humpback |
| Badgers carry bedding under the chin | Confirmed | Woodland Trust badger |
| Archaeopteryx means ancient wing | Confirmed | NHM Dino Directory |
| Spiders are insects — false | Confirmed (arachnids) | San Diego Zoo spider |
| Sloth bear native to South Asia | Confirmed (India, Sri Lanka, Nepal) | Smithsonian's National Zoo, sloth bear |
| Most owls awake at night — true | Confirmed | San Diego Zoo owl |
| A dolphin is a fish — false | Confirmed (dolphins are toothed whales, class Mammalia) | San Diego Zoo whale |
| Male swan — cob | Confirmed | Cambridge Dictionary |

### NBA Basketball (pool 226, 30 sampled)

All 30 answers are correct. 24 confirmed against a page read today; 6 re-read editorially only.

| Row | Result | Checked against |
|---|---|---|
| Pistons' Indiana city before Detroit — Fort Wayne | Confirmed | Basketball Reference franchises |
| 2022–23 MVP — Joel Embiid | Confirmed | Basketball Reference MVP |
| Kobe Bryant wore 8 and 24 for the Lakers — true | Correct; **editorial only** (number not in the page text read) | — |
| SuperSonics' city — Seattle | Confirmed | Basketball Reference franchises |
| Lakers' city before LA — Minneapolis | Confirmed | Basketball Reference franchises |
| Finals MVP award named after Bill Russell | Name confirmed; "since 2009" not stated on the page read | NBA.com Finals MVP history |
| Larry Bird's team — Boston Celtics | Confirmed | Basketball Reference player page |
| NBA Finals best of seven — true | Correct; **editorial only** | — |
| Kareem Abdul-Jabbar MVPs — 6 | Confirmed | Basketball Reference MVP |
| Game starts with a jump ball | Confirmed | NBA rulebook, rule 6 |
| Teams per conference in 2025–26 — 15 | Confirmed (three five-team divisions) | Basketball Reference 2025–26 season |
| Jerry West as the logo model | Correct; **editorial only** ("widely recognised") | — |
| Court length — 94 feet | Correct; **editorial only** (the rule 1 page text read did not include the diagram figures) | — |
| Stephen Curry 2015 Finals MVP — false | Confirmed (Andre Iguodala) | Basketball Reference champions |
| LeBron James has played for the Lakers — true | Confirmed (2020 Finals MVP with the Lakers) | Basketball Reference champions |
| Slam dunk definition | Confirmed | Cambridge Dictionary |
| Wilt Chamberlain's 100-point game — true | Correct; **editorial only** | — |
| MVP count order: Nowitzki 1, Duncan 2, Malone 3, Chamberlain 4 | Confirmed | Basketball Reference MVP |
| Three-point line introduced 1979 | Consistent (1979–80 is the first season table with three-point columns), not stated outright; treat as editorial | Basketball Reference 1979–80 season |
| Allen Iverson's 76ers in the 2001 Finals — true | Confirmed | Basketball Reference champions |
| Jerry West first Finals MVP in 1969 on the losing team — true | Confirmed (Celtics beat Lakers; West Finals MVP) | NBA.com Finals MVP history; Basketball Reference champions |
| Three-pointer worth five — false | Confirmed (three points) | NBA rulebook, rule 5 |
| Free throw worth 1 | Confirmed | NBA rulebook, rule 5 |
| 2023 first pick — Victor Wembanyama | Confirmed | Basketball Reference 2023 draft |
| Lakers' three straight titles from 2000 | Confirmed | Basketball Reference champions |
| Bulls' six titles in the 1990s — true | Confirmed (1991–93, 1996–98) | Basketball Reference champions |
| LeBron passed Kareem as all-time scorer in 2023 | LeBron first confirmed; the year was not on the page read | Basketball Reference career points |
| Carrying the ball without dribbling allowed — false | Confirmed | NBA rulebook, rule 10 |
| Four quarters — true | Confirmed (four twelve-minute periods) | NBA rulebook, rule 5 |
| Swish definition | Confirmed | Cambridge Dictionary |

No corrections were needed in either sample.

## Duplicates

**Linked in this batch (Animals, same level and format):** four families in `related-trivia-facts.js`, so each counts once in the inventory and question history treats the rewordings as one card:

- group of lions (4 rewordings, level 2), checked against San Diego Zoo, lion;
- bats the only mammals with true flight (3, level 3), San Diego Zoo, bat;
- the flightless bird of Antarctica, emperor penguin (2, level 1), British Antarctic Survey;
- the black-and-white striped animal, zebra (2, level 1), San Diego Zoo, zebra.

**Found but not changed** (rewordings at different levels or formats; linking them would create level conflicts, so each needs an editorial level decision first). Until they are resolved, Animals' true count of distinct facts is roughly 10–12 below the inventory's 300:

- `questions.js:288` / `trivia-pack-topups.js:285` / `trivia-levels-2.js:177`: largest living land animal, at levels 1, 2 and 3.
- `trivia-pack-topups.js:381` / `trivia-levels-2.js:216`: koalas are not bears, levels 2 and 3.
- `trivia-pack-topups.js:386` / `trivia-levels-2.js:211`: dolphins are not fish, levels 1 and 2.
- `trivia-levels-2.js:207` / `trivia-pack-topups.js:376`: penguins and the North Pole, levels 1 and 2.
- `trivia-pack-topups.js:380` / `trivia-levels-2.js:217`: male seahorses carry the eggs, both level 3. Not linked because no source page for it loaded today.
- Cross-format pairs: giant pandas and bamboo (choice and true/false, both level 1); octopus three hearts (true/false level 3, estimate level 2); caterpillar into butterfly (choice level 1, true/false level 2); bat a mammal / not a bird (levels 1 and 2); platypus lays eggs (choice level 4, true/false level 5); giraffe neck vertebrae (estimate level 4, true/false level 5).
- NBA cross-format pairs: players on court (`verified-thin-c-2026-11-30.js:150` estimate level 1, `trivia-pack-sports.js:65` choice level 2); rim height (`trivia-pack-sports.js:91` choice and `:475` estimate, both level 3); shot clock (choice, estimate and true/false, all level 3); Jokić and Serbia (choice and true/false, level 4); four quarters (true/false and estimate, level 1).

## Not done

- Olympics (227) and the other specialist topics are untouched. NBA is still 26 short (L1 −17, L6 −9).
- No ordering questions were added.
- The 7 editorial-only rows in the samples above were not source-verified this session; they stay as they were and are not described as verified.
- The cross-level duplicates above were not resolved.
- No Family-edition or After Hours content.
- The whole-library fact-check is not done, so `factsCheckedOn` stays at 2026-11-27.

## Inventory before (16 December 2026, `origin/main` f9cc95c)

Coverage: 15/26 topics at 300; 3/26 topics with at least 50 at every level.

| Topic | Total | L1 | L2 | L3 | L4 | L5 | L6 | Remaining | Ungraded |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| General Knowledge | 317 | 39 | 40 | 44 | 73 | 90 | 31 | 0 | 0 |
| History | 319 | 24 | 53 | 53 | 73 | 87 | 29 | 0 | 0 |
| World News | 317 | 17 | 59 | 50 | 81 | 79 | 31 | 0 | 0 |
| Christmas | 317 | 29 | 54 | 48 | 79 | 76 | 31 | 0 | 0 |
| Entertainment | 356 | 26 | 53 | 68 | 90 | 89 | 30 | 0 | 0 |
| Sports | 246 | 33 | 49 | 40 | 45 | 51 | 28 | 54 | 0 |
| Geography | 300 | 50 | 50 | 50 | 50 | 50 | 50 | 0 | 0 |
| Science & Nature | 266 | 42 | 47 | 41 | 45 | 50 | 41 | 34 | 0 |
| Food & Drink | 312 | 23 | 52 | 53 | 76 | 81 | 27 | 0 | 0 |
| Music | 300 | 50 | 50 | 50 | 50 | 50 | 50 | 0 | 0 |
| Books & Stories | 300 | 50 | 50 | 50 | 50 | 50 | 50 | 0 | 0 |
| Technology | 313 | 26 | 49 | 48 | 78 | 85 | 27 | 0 | 0 |
| Art & Design | 315 | 26 | 50 | 56 | 72 | 81 | 30 | 0 | 0 |
| Games & Puzzles | 318 | 36 | 51 | 50 | 72 | 79 | 30 | 0 | 0 |
| Animals | 222 | 29 | 47 | 35 | 38 | 47 | 26 | 78 | 0 |
| Space & Astronomy | 330 | 25 | 54 | 61 | 81 | 83 | 26 | 0 | 0 |
| Words & Language | 318 | 32 | 47 | 55 | 67 | 86 | 31 | 0 | 0 |
| Maths & Numbers | 327 | 37 | 48 | 67 | 67 | 83 | 25 | 0 | 0 |
| Football | 234 | 28 | 47 | 51 | 42 | 35 | 31 | 66 | 0 |
| NBA Basketball | 226 | 22 | 46 | 39 | 50 | 40 | 29 | 74 | 0 |
| NFL | 229 | 24 | 43 | 48 | 46 | 43 | 25 | 71 | 0 |
| NHL Ice Hockey | 234 | 23 | 46 | 40 | 47 | 48 | 30 | 66 | 0 |
| Formula 1 | 228 | 22 | 45 | 40 | 46 | 42 | 33 | 72 | 0 |
| Olympics | 227 | 28 | 39 | 43 | 47 | 44 | 26 | 73 | 0 |
| Disney & Pixar | 232 | 32 | 47 | 47 | 40 | 42 | 24 | 68 | 0 |
| Superheroes | 231 | 28 | 51 | 42 | 43 | 39 | 28 | 69 | 0 |


## Inventory after this batch

Coverage: 16/26 topics at 300; 4/26 topics with at least 50 at every level (Geography, Music, Books & Stories, Animals).

| Topic | Total | L1 | L2 | L3 | L4 | L5 | L6 | Remaining | Ungraded |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| General Knowledge | 317 | 39 | 40 | 44 | 73 | 90 | 31 | 0 | 0 |
| History | 319 | 24 | 53 | 53 | 73 | 87 | 29 | 0 | 0 |
| World News | 317 | 17 | 59 | 50 | 81 | 79 | 31 | 0 | 0 |
| Christmas | 317 | 29 | 54 | 48 | 79 | 76 | 31 | 0 | 0 |
| Entertainment | 356 | 26 | 53 | 68 | 90 | 89 | 30 | 0 | 0 |
| Sports | 246 | 33 | 49 | 40 | 45 | 51 | 28 | 54 | 0 |
| Geography | 300 | 50 | 50 | 50 | 50 | 50 | 50 | 0 | 0 |
| Science & Nature | 266 | 42 | 47 | 41 | 45 | 50 | 41 | 34 | 0 |
| Food & Drink | 312 | 23 | 52 | 53 | 76 | 81 | 27 | 0 | 0 |
| Music | 300 | 50 | 50 | 50 | 50 | 50 | 50 | 0 | 0 |
| Books & Stories | 300 | 50 | 50 | 50 | 50 | 50 | 50 | 0 | 0 |
| Technology | 313 | 26 | 49 | 48 | 78 | 85 | 27 | 0 | 0 |
| Art & Design | 315 | 26 | 50 | 56 | 72 | 81 | 30 | 0 | 0 |
| Games & Puzzles | 318 | 36 | 51 | 50 | 72 | 79 | 30 | 0 | 0 |
| Animals | 300 | 50 | 50 | 50 | 50 | 50 | 50 | 0 | 0 |
| Space & Astronomy | 330 | 25 | 54 | 61 | 81 | 83 | 26 | 0 | 0 |
| Words & Language | 318 | 32 | 47 | 55 | 67 | 86 | 31 | 0 | 0 |
| Maths & Numbers | 327 | 37 | 48 | 67 | 67 | 83 | 25 | 0 | 0 |
| Football | 234 | 28 | 47 | 51 | 42 | 35 | 31 | 66 | 0 |
| NBA Basketball | 274 | 33 | 50 | 50 | 50 | 50 | 41 | 26 | 0 |
| NFL | 229 | 24 | 43 | 48 | 46 | 43 | 25 | 71 | 0 |
| NHL Ice Hockey | 234 | 23 | 46 | 40 | 47 | 48 | 30 | 66 | 0 |
| Formula 1 | 228 | 22 | 45 | 40 | 46 | 42 | 33 | 72 | 0 |
| Olympics | 227 | 28 | 39 | 43 | 47 | 44 | 26 | 73 | 0 |
| Disney & Pixar | 232 | 32 | 47 | 47 | 40 | 42 | 24 | 68 | 0 |
| Superheroes | 231 | 28 | 51 | 42 | 43 | 39 | 28 | 69 | 0 |


### Remaining gaps to 50 per level and 300 per topic

| Topic | L1 | L2 | L3 | L4 | L5 | L6 | Gap to 300 |
|---|---:|---:|---:|---:|---:|---:|---:|
| General Knowledge | 11 | 10 | 6 | 0 | 0 | 19 | 0 |
| History | 26 | 0 | 0 | 0 | 0 | 21 | 0 |
| World News | 33 | 0 | 0 | 0 | 0 | 19 | 0 |
| Christmas | 21 | 0 | 2 | 0 | 0 | 19 | 0 |
| Entertainment | 24 | 0 | 0 | 0 | 0 | 20 | 0 |
| Sports | 17 | 1 | 10 | 5 | 0 | 22 | 54 |
| Geography | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Science & Nature | 8 | 3 | 9 | 5 | 0 | 9 | 34 |
| Food & Drink | 27 | 0 | 0 | 0 | 0 | 23 | 0 |
| Music | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Books & Stories | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Technology | 24 | 1 | 2 | 0 | 0 | 23 | 0 |
| Art & Design | 24 | 0 | 0 | 0 | 0 | 20 | 0 |
| Games & Puzzles | 14 | 0 | 0 | 0 | 0 | 20 | 0 |
| Animals | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Space & Astronomy | 25 | 0 | 0 | 0 | 0 | 24 | 0 |
| Words & Language | 18 | 3 | 0 | 0 | 0 | 19 | 0 |
| Maths & Numbers | 13 | 2 | 0 | 0 | 0 | 25 | 0 |
| Football | 22 | 3 | 0 | 8 | 15 | 19 | 66 |
| NBA Basketball | 17 | 0 | 0 | 0 | 0 | 9 | 26 |
| NFL | 26 | 7 | 2 | 4 | 7 | 25 | 71 |
| NHL Ice Hockey | 27 | 4 | 10 | 3 | 2 | 20 | 66 |
| Formula 1 | 28 | 5 | 10 | 4 | 8 | 17 | 72 |
| Olympics | 22 | 11 | 7 | 3 | 6 | 24 | 73 |
| Disney & Pixar | 18 | 3 | 3 | 10 | 8 | 26 | 68 |
| Superheroes | 22 | 0 | 8 | 7 | 11 | 22 | 69 |

### Formats at each level (distinct facts available in that format; L1–L6)

| Topic | Multiple choice | True/false | Estimates | Ordering |
|---|---|---|---|---|
| General Knowledge | 17/21/27/53/69/11 | 7/8/9/8/12/7 | 6/8/4/6/6/5 | 9/3/4/6/3/8 |
| History | 13/25/36/56/65/12 | 8/7/6/9/9/8 | 2/10/6/4/7/4 | 1/11/6/4/6/5 |
| World News | 10/26/36/59/55/17 | 3/13/5/10/12/4 | 3/10/5/5/7/4 | 1/10/4/7/5/6 |
| Christmas | 18/23/35/56/56/12 | 6/9/7/9/9/8 | 4/11/3/7/6/5 | 1/11/3/8/5/6 |
| Entertainment | 14/24/52/70/68/12 | 7/8/6/9/10/7 | 4/10/6/4/7/4 | 1/11/4/7/4/7 |
| Sports | 14/23/21/21/27/11 | 7/12/11/12/12/7 | 4/9/3/7/5/6 | 8/5/5/5/7/4 |
| Geography | 31/22/32/18/24/20 | 13/11/11/12/12/12 | 5/8/6/10/8/11 | 1/9/1/10/6/7 |
| Science & Nature | 28/18/25/20/29/22 | 6/9/8/12/11/7 | 4/12/5/5/6/5 | 4/8/3/8/4/7 |
| Food & Drink | 11/26/37/56/59/10 | 7/8/8/8/10/7 | 3/10/6/4/8/3 | 2/8/2/8/4/7 |
| Music | 35/20/38/20/31/30 | 7/8/6/15/10/7 | 7/12/3/7/5/6 | 1/10/3/8/4/7 |
| Books & Stories | 33/17/33/22/27/26 | 8/9/9/13/12/10 | 5/16/4/8/5/6 | 4/8/4/7/6/8 |
| Technology | 13/22/30/59/64/10 | 7/8/8/8/9/7 | 4/10/4/6/8/3 | 2/9/6/5/4/7 |
| Art & Design | 14/24/38/53/62/11 | 6/9/12/5/8/8 | 5/8/3/7/6/5 | 1/9/3/7/5/6 |
| Games & Puzzles | 15/25/35/52/58/13 | 9/11/8/7/9/7 | 4/8/3/7/6/5 | 8/8/4/6/6/5 |
| Animals | 35/18/29/26/27/28 | 11/13/13/8/9/9 | 3/10/5/9/7/8 | 1/9/3/7/7/5 |
| Space & Astronomy | 12/30/44/62/60/11 | 7/8/9/7/9/7 | 3/9/4/6/7/4 | 3/7/4/6/7/4 |
| Words & Language | 12/24/37/48/69/10 | 11/6/9/8/8/8 | 5/9/5/5/4/7 | 4/8/4/6/5/6 |
| Maths & Numbers | 15/28/46/52/59/12 | 11/7/10/6/10/5 | 6/7/5/5/7/4 | 5/6/6/5/7/4 |
| Football | 14/19/30/24/14/17 | 7/12/10/9/8/7 | 4/9/5/5/7/3 | 3/7/6/4/6/4 |
| NBA Basketball | 21/25/32/22/28/23 | 8/7/10/14/10/6 | 2/10/5/7/9/5 | 2/8/3/7/3/7 |
| NFL | 12/18/29/24/19/11 | 5/10/10/9/11/6 | 3/9/6/5/7/4 | 4/6/3/8/6/4 |
| NHL Ice Hockey | 10/20/23/23/28/13 | 6/9/11/10/12/5 | 5/9/4/6/4/6 | 2/8/2/8/4/6 |
| Formula 1 | 13/17/20/25/22/17 | 5/10/9/12/11/5 | 3/9/6/4/4/6 | 1/9/5/5/5/5 |
| Olympics | 12/18/22/24/23/12 | 8/7/13/11/8/7 | 4/8/5/5/6/4 | 4/6/3/7/7/3 |
| Disney & Pixar | 13/23/27/24/18/13 | 11/9/9/7/8/7 | 7/6/4/6/7/3 | 1/9/7/3/9/1 |
| Superheroes | 16/19/24/23/19/13 | 8/13/10/8/9/6 | 3/10/4/6/5/5 | 1/9/4/6/6/4 |


### Format coverage (format counts overlap when the same fact is available in multiple formats)

| Topic | Multiple choice | True/false | Estimates | Ordering |
|---|---:|---:|---:|---:|
| General Knowledge | 198 | 51 | 35 | 33 |
| History | 207 | 47 | 33 | 33 |
| World News | 203 | 47 | 34 | 33 |
| Christmas | 200 | 48 | 36 | 34 |
| Entertainment | 240 | 47 | 35 | 34 |
| Sports | 117 | 61 | 34 | 34 |
| Geography | 147 | 71 | 48 | 34 |
| Science & Nature | 142 | 53 | 37 | 34 |
| Food & Drink | 199 | 48 | 34 | 31 |
| Music | 174 | 53 | 40 | 33 |
| Books & Stories | 158 | 61 | 44 | 37 |
| Technology | 198 | 47 | 35 | 33 |
| Art & Design | 202 | 48 | 34 | 31 |
| Games & Puzzles | 198 | 51 | 33 | 37 |
| Animals | 163 | 63 | 42 | 32 |
| Space & Astronomy | 219 | 47 | 33 | 31 |
| Words & Language | 200 | 50 | 35 | 33 |
| Maths & Numbers | 212 | 49 | 34 | 33 |
| Football | 118 | 53 | 33 | 30 |
| NBA Basketball | 151 | 55 | 38 | 30 |
| NFL | 113 | 51 | 34 | 31 |
| NHL Ice Hockey | 117 | 53 | 34 | 30 |
| Formula 1 | 114 | 52 | 32 | 30 |
| Olympics | 111 | 54 | 32 | 30 |
| Disney & Pixar | 118 | 51 | 33 | 30 |
| Superheroes | 114 | 54 | 33 | 30 |

