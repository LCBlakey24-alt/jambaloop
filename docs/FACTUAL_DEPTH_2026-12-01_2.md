# Factual depth, batch 2 — 1 December 2026

## Scope and result

Batch 2 deepens the shared trivia **estimate** and **ordering** cells so a group can play one topic for several fresh games. The target was ten questions in every band (easy = grades 1–2, medium 3–4, hard 5–6) for thirteen categories. **Nine are finished**: maths, NBA, NFL, NHL, F1, football, space, sports and language. Animals, Olympics, Disney and superheroes were not started in this batch and still hold five per band (animals and space already had ten easy estimates).

- **263 source-reviewed records** in `verified-depth-2-2026-12-01.js` (`reviewedDepth2December1`, ids prefixed `depth2-`), wired into `questions.js` beside the `reviewedThin*` packs.
- Every estimate and ordering cell in the nine finished categories now deals **at least ten questions** through the real selectors (`test/depth-cells-2.test.js`).
- Ordinary Mixed Bag supply (sports, space, language and maths are ordinary categories) rises from 281 to **335 estimates** and from 284 to **339 orders**. So Close / Way Off ordinary supply, which falls back to shared estimates, rises from 365 to **419**.
- `node scripts/content-inventory.mjs` still lists one thin cell (World News, true/false, hard: 3), which is outside this batch. Authored grade errors: none.
- The whole-bank `factsCheckedOn` (`public/content-date.js`) is unchanged. This is a bounded addition, not a recheck of the existing bank.

Records per category: maths 29, NBA 31, NFL 33, NHL 30, F1 30, football 30, space 25, sports 25, language 30.

## How it was researched and checked

Each record follows the batch C schema: source URL or URLs, a short evidence note, factual scope, `verifiedOn`/`reviewedOn` of 2026-12-01 and an authored grade inside its band. Rules, calendars and counts that can change carry `mayChange: true, asOf: '2026-12-01'` and the question names the season or edition. Historical results (Super Bowl scores, Stanley Cup and NBA Finals winners, MVP and Hart Trophy seasons) carry no as-of flag. Counts taken from a list, unit conversions, alphabet positions and Morse timings are marked `status: 'derived'` with the working. All 29 maths records are original calculations, each with its working and an OpenStax *Contemporary Mathematics* method page.

Sources opened on 1 December 2026:

- **NBA:** official.nba.com Rules 1, 3 and 5 (and Rule 7 for the shot clock); NBA.com's MVP list (1955-56 to 2025-26), champions list (1946-47 to 2025-26) and Play-In explainer.
- **NFL:** the 2026 NFL Official Playing Rules (PDF text extracted locally) and NFL.com's Super Bowl champions list for the games of 1967–2012.
- **NHL:** the NHL Official Rules 2025–26 (PDF text extracted locally), NHL.com's playoff format and Hart Trophy list, and the NHL's Stanley Cup roster sheet (1918–2023).
- **F1:** formula1.com's 2026 season explainer, its Drivers' Championship beginner's guide and its article on multiple champions.
- **Football:** IFAB Laws 1, 2, 3, 7, 10 and 13; the Premier League's beginner's guide (2026/27); FIFA's World Cup season list (dates and hosts, 1930–2026).
- **Space:** NASA's planetary fact sheet and its asteroid and Kuiper Belt fact pages.
- **Sports:** MCC Laws of Cricket (2017 Code, 4th edition 2026), WPBSA rules of snooker (2022), WDF Playing and Tournament Rules (20th revised edition) and World Rugby Laws 1 and 3.
- **Language:** NATO's phonetic alphabet page, ITU-R M.1677-1 (International Morse code: letters, figures and timing) and the Unicode Greek chart (U0370).

Before any record was kept, every banked prompt was compared with it: all formats and categories through the real selectors, the So Close bank, More or Less comparisons and the curated difficulty sets (word-overlap screen, then manual review), plus an exact-wording search of every bank file. Candidates that repeated an existing question in another format were dropped (see below). Every estimate states its unit, rounding and scope, with a min/max range that contains the answer. Every order has four distinct items on one stated measure, with the direction in the prompt.

## Before and after (selector counts, easy / medium / hard)

| Category | Estimate before → after | Order before → after | Records |
|---|---|---|---|
| Maths | 5/6/5 → 10/10/10 | 5/5/5 → 10/10/10 | 29 |
| NBA | 5/5/5 → 10/11/10 | 5/5/5 → 10/10/10 | 31 |
| NFL | 5/5/5 → 10/11/11 | 5/5/5 → 10/11/10 | 33 |
| NHL | 5/5/5 → 10/10/10 | 5/5/5 → 10/10/10 | 30 |
| F1 | 5/5/5 → 10/10/10 | 5/5/5 → 10/10/10 | 30 |
| Football | 5/5/5 → 10/10/10 | 5/5/5 → 10/10/10 | 30 |
| Space | 10/5/5 → 10/10/10 | 5/5/5 → 10/10/10 | 25 |
| Sports | 5/5/5 → 10/10/10 | 10/5/5 → 10/10/10 | 25 |
| Language | 5/5/5 → 10/10/10 | 5/5/5 → 10/10/10 | 30 |
| Animals | 10/5/5 (unchanged) | 5/5/5 (unchanged) | 0 |
| Olympics | 5/5/5 (unchanged) | 5/5/5 (unchanged) | 0 |
| Disney | 5/5/5 (unchanged) | 5/5/5 (unchanged) | 0 |
| Superheroes | 5/5/5 (unchanged) | 5/5/5 (unchanged) | 0 |

## Tests

- `test/depth-cells-2.test.js` asserts, through `makeQuestions`, that each finished category deals at least ten estimates and ten orders per band, all inside the band and without repeated history ids. It also checks provenance (https sources, evidence, scope, review dates, derivations, as-of dates), id style and uniqueness, authored grades (`questionLevelAudit`), units and ranges, four distinct order items with a stated direction, reachability with the authored answer, grade and source, and that no prompt repeats the exact wording of any other bank file.
- `test/play-controls.test.js` and `test/play-controls-http.test.js` pinned the NBA and sports easy So Close supply at five. They now read the live supply from `settings-options.js` and still guard that draws stay in band, never duplicate and never offer more than the pool.

## Records

### Maths

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth2-maths-eight-times-six` | estimate / easy (1) — derived | 48 | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `depth2-maths-fifty-six-plus-thirty-seven` | estimate / easy (1) — derived | 93 | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `depth2-maths-half-of-250` | estimate / easy (2) — derived | 125 | <https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers> |
| `depth2-maths-egg-boxes` | estimate / easy (2) — derived | 54 eggs | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `depth2-maths-sixty-four-minus-twenty-nine` | estimate / easy (2) — derived | 35 | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `depth2-maths-fifteen-percent-of-240` | estimate / medium (3) — derived | 36 | <https://openstax.org/books/contemporary-mathematics/pages/6-1-understanding-percent> |
| `depth2-maths-252-divided-by-seven` | estimate / medium (3) — derived | 36 | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `depth2-maths-thirteen-times-fourteen` | estimate / medium (4) — derived | 182 | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `depth2-maths-mean-of-four-scores` | estimate / medium (4) — derived | 18 | <https://openstax.org/books/contemporary-mathematics/pages/8-3-mean-median-and-mode> |
| `depth2-maths-primes-below-fifty` | estimate / hard (5) — derived | 15 primes | <https://openstax.org/books/contemporary-mathematics/pages/3-1-prime-and-composite-numbers> |
| `depth2-maths-square-root-1764` | estimate / hard (5) — derived | 42 | <https://openstax.org/books/contemporary-mathematics/pages/3-5-irrational-numbers> |
| `depth2-maths-fifteenth-fibonacci` | estimate / hard (6) — derived | 610 | <https://openstax.org/books/contemporary-mathematics/pages/3-10-arithmetic-sequences> |
| `depth2-maths-podium-arrangements` | estimate / hard (6) — derived | 336 ways | <https://openstax.org/books/contemporary-mathematics/pages/7-2-permutations> |
| `depth2-maths-rise-then-fall` | estimate / hard (6) — derived | 80 pounds | <https://openstax.org/books/contemporary-mathematics/pages/6-1-understanding-percent> |
| `depth2-maths-digit-swap-order` | order / easy (1) — derived | 19 → 91 → 109 → 190 | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `depth2-maths-addition-answers` | order / easy (1) — derived | 6 + 3 → 5 + 5 → 8 + 4 → 7 + 7 | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `depth2-maths-subtraction-answers` | order / easy (2) — derived | 20 − 13 → 15 − 7 → 18 − 9 → 30 − 19 | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `depth2-maths-money-amounts` | order / easy (2) — derived | £0.45 → £0.54 → £1.05 → £1.50 | <https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers> |
| `depth2-maths-doubles-order` | order / easy (2) — derived | Double 15 → Double 18 → Double 21 → Double 25 | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `depth2-maths-small-decimals` | order / medium (3) — derived | 0.09 → 0.2 → 0.25 → 0.3 | <https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers> |
| `depth2-maths-angle-sizes` | order / medium (3) — derived | Half a right angle → Right angle → Straight angle → Full turn | <https://openstax.org/books/contemporary-mathematics/pages/10-2-angles> |
| `depth2-maths-mixed-operation-answers` | order / medium (3) — derived | 100 ÷ 4 → 3 × 9 → 6² → 120 ÷ 3 | <https://openstax.org/books/contemporary-mathematics/pages/3-3-order-of-operations> |
| `depth2-maths-negative-decimals` | order / medium (4) — derived | −2.5 → −1.75 → −0.5 → 0.25 | <https://openstax.org/books/contemporary-mathematics/pages/3-2-the-integers> |
| `depth2-maths-near-one-fractions` | order / medium (4) — derived | 2/3 → 3/4 → 4/5 → 5/6 | <https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers> |
| `depth2-maths-small-value-mix` | order / hard (5) — derived | 0.1² → 1/8 → 15% → 0.2 | <https://openstax.org/books/contemporary-mathematics/pages/3-4-rational-numbers> |
| `depth2-maths-divisor-counts` | order / hard (5) — derived | 13 → 9 → 8 → 12 | <https://openstax.org/books/contemporary-mathematics/pages/3-1-prime-and-composite-numbers> |
| `depth2-maths-probability-order` | order / hard (5) — derived | Two dice total 12 → One die shows 6 → A card drawn from a full deck is a heart → One coin lands heads | <https://openstax.org/books/contemporary-mathematics/pages/7-5-basic-concepts-of-probability> |
| `depth2-maths-root-fifty-mix` | order / hard (6) — derived | √50 → 7.2 → 22/3 → 2³ | <https://openstax.org/books/contemporary-mathematics/pages/3-5-irrational-numbers> |
| `depth2-maths-near-125-order` | order / hard (6) — derived | 5! → 11² → 5³ → 2⁷ | <https://openstax.org/books/contemporary-mathematics/pages/3-8-exponents> |

### NBA

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth2-nba-overtime-timeouts` | estimate / easy (2) — as of 2026-12-01 | 2 timeouts | <https://official.nba.com/rule-no-5-scoring-and-timing/> |
| `depth2-nba-playoff-teams-per-conference` | estimate / easy (2) — as of 2026-12-01 | 8 teams | <https://www.nba.com/news/nba-play-in-tournament> |
| `depth2-nba-play-in-teams-per-conference` | estimate / easy (2) — as of 2026-12-01 | 4 teams | <https://www.nba.com/news/nba-play-in-tournament> |
| `depth2-nba-tapped-free-throw-points` | estimate / easy (2) — as of 2026-12-01 | 2 points | <https://official.nba.com/rule-no-5-scoring-and-timing/> |
| `depth2-nba-2026-finals-games` | estimate / easy (2) — derived | 5 games | <https://www.nba.com/news/history-nba-champions> |
| `depth2-nba-jordan-mvp-count` | estimate / medium (3) — derived | 5 awards | <https://www.nba.com/news/history-mvp-award-winners> |
| `depth2-nba-backboard-width` | estimate / medium (3) — as of 2026-12-01 | 6 feet | <https://official.nba.com/rule-no-1-court-dimensions-equipment/> |
| `depth2-nba-celtics-title-count` | estimate / medium (4) — derived, as of 2026-12-01 | 18 titles | <https://www.nba.com/news/history-nba-champions> |
| `depth2-nba-mandatory-timeouts` | estimate / medium (4) — as of 2026-12-01 | 2 timeouts | <https://official.nba.com/rule-no-5-scoring-and-timing/> |
| `depth2-nba-2025-finals-games` | estimate / medium (4) — derived | 7 games | <https://www.nba.com/news/history-nba-champions> |
| `depth2-nba-disqualified-replacement-seconds` | estimate / medium (4) — as of 2026-12-01 | 30 seconds | <https://official.nba.com/rule-no-5-scoring-and-timing/> |
| `depth2-nba-kareem-mvp-count` | estimate / hard (5) — derived | 6 awards | <https://www.nba.com/news/history-mvp-award-winners> |
| `depth2-nba-pistons-title-count` | estimate / hard (5) — derived, as of 2026-12-01 | 3 titles | <https://www.nba.com/news/history-nba-champions> |
| `depth2-nba-russell-mvp-count` | estimate / hard (6) — derived | 5 awards | <https://www.nba.com/news/history-mvp-award-winners> |
| `depth2-nba-three-point-arc-inches` | estimate / hard (6) — derived, as of 2026-12-01 | 285 inches | <https://official.nba.com/rule-no-1-court-dimensions-equipment/> |
| `depth2-nba-fourth-period-timeout-limit` | estimate / hard (6) — as of 2026-12-01 | 4 timeouts | <https://official.nba.com/rule-no-5-scoring-and-timing/> |
| `depth2-nba-postseason-sequence` | order / easy (1) — as of 2026-12-01 | Regular season → Play-In Tournament → Playoff first round → NBA Finals | <https://www.nba.com/news/nba-play-in-tournament><br><https://www.nba.com/news/history-nba-champions> |
| `depth2-nba-basic-numbers` | order / easy (2) — as of 2026-12-01 | Quarters in a game → Players per team on court → Minutes in a quarter → Seconds on the shot clock | <https://official.nba.com/rule-no-5-scoring-and-timing/><br><https://official.nba.com/rule-no-7-24-second-clock/><br><https://official.nba.com/rule-no-3-players-substitutes-and-coaches/> |
| `depth2-nba-recent-champions` | order / easy (2) | Denver Nuggets → Boston Celtics → Oklahoma City Thunder → New York Knicks | <https://www.nba.com/news/history-nba-champions> |
| `depth2-nba-court-markings-from-basket` | order / easy (2) — as of 2026-12-01 | Restricted-area arc → Free-throw line → Three-point arc → Midcourt line | <https://official.nba.com/rule-no-1-court-dimensions-equipment/> |
| `depth2-nba-recent-first-mvps` | order / easy (2) | Kevin Durant → James Harden → Joel Embiid → Shai Gilgeous-Alexander | <https://www.nba.com/news/history-mvp-award-winners> |
| `depth2-nba-finals-1990-to-2002` | order / medium (3) | Pistons beat Trail Blazers → Rockets beat Knicks → Spurs beat Knicks → Lakers beat Nets | <https://www.nba.com/news/history-nba-champions> |
| `depth2-nba-champions-1970s` | order / medium (3) | Milwaukee Bucks → Golden State Warriors → Washington Bullets → Seattle SuperSonics | <https://www.nba.com/news/history-nba-champions> |
| `depth2-nba-mvp-firsts-bird-to-curry` | order / medium (4) | Larry Bird → Allen Iverson → LeBron James → Stephen Curry | <https://www.nba.com/news/history-mvp-award-winners> |
| `depth2-nba-first-title-franchises` | order / medium (4) | Milwaukee Bucks → Portland Trail Blazers → Houston Rockets → Miami Heat | <https://www.nba.com/news/history-nba-champions> |
| `depth2-nba-game-durations` | order / medium (4) — as of 2026-12-01 | Additional team timeout → Interval before an overtime period → Overtime period → Half-time interval | <https://official.nba.com/rule-no-5-scoring-and-timing/> |
| `depth2-nba-mvp-award-counts` | order / hard (5) — derived | Kobe Bryant → Steve Nash → Larry Bird → Michael Jordan | <https://www.nba.com/news/history-mvp-award-winners> |
| `depth2-nba-court-distances` | order / hard (5) — as of 2026-12-01 | Restricted-area radius → Free-throw line to backboard → Three-point arc to basket centre → Baseline to sideline hash mark | <https://official.nba.com/rule-no-1-court-dimensions-equipment/> |
| `depth2-nba-early-mvps` | order / hard (6) | Bob Pettit → Bill Russell → Oscar Robertson → Dave Cowens | <https://www.nba.com/news/history-mvp-award-winners> |
| `depth2-nba-title-totals` | order / hard (6) — derived, as of 2026-12-01 | Miami Heat → Chicago Bulls → Los Angeles Lakers → Boston Celtics | <https://www.nba.com/news/history-nba-champions> |
| `depth2-nba-mvp-counts-big-men` | order / hard (6) — derived | Dirk Nowitzki → Tim Duncan → Moses Malone → Wilt Chamberlain | <https://www.nba.com/news/history-mvp-award-winners> |

### NFL

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth2-nfl-two-converted-touchdowns` | estimate / easy (1) — derived, as of 2026-12-01 | 14 points | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-three-field-goals` | estimate / easy (1) — derived, as of 2026-12-01 | 9 points | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-overtime-timeouts` | estimate / easy (2) — as of 2026-12-01 | 2 timeouts | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-play-clock-seconds` | estimate / easy (2) — as of 2026-12-01 | 40 seconds | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-field-length-with-end-zones` | estimate / easy (2) — derived, as of 2026-12-01 | 120 yards | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-halftime-minutes` | estimate / medium (3) — as of 2026-12-01 | 13 minutes | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-cowboys-1990s-titles` | estimate / medium (3) — derived | 3 Super Bowls | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-steelers-1970s-titles` | estimate / medium (4) — derived | 4 Super Bowls | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-niners-1980s-titles` | estimate / medium (4) — derived | 5 Super Bowls | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-giants-bills-margin` | estimate / medium (4) — derived | 1 points | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-ball-long-axis` | estimate / medium (4) — as of 2026-12-01 | 11 inches | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-bears-1986-points` | estimate / hard (5) | 46 points | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-ravens-2001-points` | estimate / hard (5) | 34 points | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-ball-max-weight` | estimate / hard (5) — as of 2026-12-01 | 15 ounces | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-overtime-intermission` | estimate / hard (5) — as of 2026-12-01 | 3 minutes | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-cowboys-1993-points` | estimate / hard (6) | 52 points | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-forfeit-score` | estimate / hard (6) — as of 2026-12-01 | 2 points | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-first-half-sequence` | order / easy (1) — as of 2026-12-01 | Coin toss → Opening kickoff → End of the first quarter → Two-minute warning | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-field-lengths` | order / easy (1) — as of 2026-12-01 | One yard → Depth of an end zone → Goal line to the 50-yard line → Goal line to goal line | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-after-touchdown-sequence` | order / easy (2) — as of 2026-12-01 | Touchdown → Try for one or two points → Kickoff by the scoring team → First snap by the other team | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-scoring-combinations` | order / easy (2) — derived, as of 2026-12-01 | A safety and a field goal → A touchdown and an extra-point kick → Three field goals → Two touchdowns with no tries | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-champions-across-decades` | order / easy (2) | Green Bay beat Kansas City → Miami beat Washington → Chicago beat New England → Denver beat Green Bay | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-1980s-champions` | order / medium (3) | Pittsburgh beat the L.A. Rams → Oakland beat Philadelphia → Washington beat Miami → Chicago beat New England | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-goalpost-measurements` | order / medium (4) — as of 2026-12-01 | Width of an upright → Crossbar height above the ground → Length of the crossbar → Height of the uprights above the crossbar | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-first-wins-colts-to-giants` | order / medium (4) | Baltimore Colts → Oakland Raiders → Washington → New York Giants | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-field-measurements` | order / medium (4) — as of 2026-12-01 | Depth of one end zone → Sideline to the nearest hash marks → Width of the field → Length of the whole field | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `depth2-nfl-1990s-finals-opponents` | order / medium (4) | New York Giants 20–19 → Washington 37–24 → Dallas 52–17 → Dallas 30–13 | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-losing-scores` | order / medium (4) | Miami against Dallas, 1972 → Minnesota against Pittsburgh, 1975 → Washington against the L.A. Raiders, 1984 → Buffalo against Dallas, 1994 | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-win-counts-1967-2012` | order / hard (5) — derived | Baltimore Ravens → Denver → Oakland/L.A. Raiders → New York Giants | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-winning-margins` | order / hard (5) — derived | Giants v Bills, 1991 → Giants v Patriots, 2008 → Packers v Steelers, 2011 → Bears v Patriots, 1986 | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-champions-2000-2007` | order / hard (5) | St. Louis Rams → Baltimore Ravens → Tampa Bay Buccaneers → Indianapolis Colts | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-high-scoring-winners` | order / hard (5) | Green Bay in 1967 → Tampa Bay in 2003 → San Francisco in 1995 → Dallas in 1993 | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |
| `depth2-nfl-low-total-games` | order / hard (6) — derived | Miami v Washington, 1973 → Pittsburgh v Minnesota, 1975 → Jets v Colts, 1969 → Colts v Dallas, 1971 | <https://www.nfl.com/news/super-bowl-champions-09000d5d826acbde> |

### NHL

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth2-nhl-series-wins-needed` | estimate / easy (1) — as of 2026-12-01 | 4 wins | <https://www.nhl.com/info/standings-info/playoff-format> |
| `depth2-nhl-series-max-games` | estimate / easy (1) — as of 2026-12-01 | 7 games | <https://www.nhl.com/info/standings-info/playoff-format> |
| `depth2-nhl-playoff-team-count` | estimate / easy (2) — as of 2026-12-01 | 16 teams | <https://www.nhl.com/info/standings-info/playoff-format> |
| `depth2-nhl-division-qualifiers` | estimate / easy (2) — as of 2026-12-01 | 3 teams | <https://www.nhl.com/info/standings-info/playoff-format> |
| `depth2-nhl-wild-cards-per-conference` | estimate / easy (2) — as of 2026-12-01 | 2 wild cards | <https://www.nhl.com/info/standings-info/playoff-format> |
| `depth2-nhl-gretzky-hart-count` | estimate / medium (3) | 9 trophies | <https://www.nhl.com/news/nhl-hart-memorial-trophy-winners-complete-list-287743272> |
| `depth2-nhl-oilers-cups-1984-1990` | estimate / medium (4) — derived | 5 Cups | <https://media.nhl.com/site/asset/public/ext/2023-24/INFORMATION%20ON%20STANLEY%20CUP-WINNING%20ROSTERS%20SINCE%201917-18.pdf> |
| `depth2-nhl-lemieux-hart-count` | estimate / medium (4) — derived | 3 trophies | <https://www.nhl.com/news/nhl-hart-memorial-trophy-winners-complete-list-287743272> |
| `depth2-nhl-rink-width` | estimate / medium (4) — as of 2026-12-01 | 85 feet | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `depth2-nhl-board-height` | estimate / medium (4) — as of 2026-12-01 | 42 inches | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `depth2-nhl-howe-hart-count` | estimate / hard (5) — derived | 6 trophies | <https://www.nhl.com/news/nhl-hart-memorial-trophy-winners-complete-list-287743272> |
| `depth2-nhl-stick-max-length` | estimate / hard (5) — as of 2026-12-01 | 63 inches | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `depth2-nhl-shore-hart-count` | estimate / hard (6) — derived | 4 trophies | <https://www.nhl.com/news/nhl-hart-memorial-trophy-winners-complete-list-287743272> |
| `depth2-nhl-bowman-cup-count` | estimate / hard (6) — derived | 9 Cups | <https://media.nhl.com/site/asset/public/ext/2023-24/INFORMATION%20ON%20STANLEY%20CUP-WINNING%20ROSTERS%20SINCE%201917-18.pdf> |
| `depth2-nhl-corner-radius` | estimate / hard (6) — as of 2026-12-01 | 28 feet | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `depth2-nhl-playoff-format-numbers` | order / easy (2) — as of 2026-12-01 | Wild cards per conference → Top division places that qualify → Wins needed to take a series → Teams in the playoffs | <https://www.nhl.com/info/standings-info/playoff-format> |
| `depth2-nhl-captains-first-cup` | order / easy (2) | Maurice Richard → Jean Béliveau → Wayne Gretzky → Sidney Crosby | <https://media.nhl.com/site/asset/public/ext/2023-24/INFORMATION%20ON%20STANLEY%20CUP-WINNING%20ROSTERS%20SINCE%201917-18.pdf> |
| `depth2-nhl-first-cups-flyers-to-hurricanes` | order / easy (2) | Philadelphia Flyers → New York Islanders → New Jersey Devils → Carolina Hurricanes | <https://media.nhl.com/site/asset/public/ext/2023-24/INFORMATION%20ON%20STANLEY%20CUP-WINNING%20ROSTERS%20SINCE%201917-18.pdf> |
| `depth2-nhl-rink-features` | order / easy (2) — as of 2026-12-01 | Ideal height of the boards → Radius of the goal crease → Radius of the rounded corners → Length of the rink | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `depth2-nhl-cups-2011-2023` | order / easy (2) | Boston Bruins → Washington Capitals → Tampa Bay Lightning → Vegas Golden Knights | <https://media.nhl.com/site/asset/public/ext/2023-24/INFORMATION%20ON%20STANLEY%20CUP-WINNING%20ROSTERS%20SINCE%201917-18.pdf> |
| `depth2-nhl-hart-recent` | order / medium (3) | Taylor Hall → Leon Draisaitl → Auston Matthews → Nathan MacKinnon | <https://www.nhl.com/news/nhl-hart-memorial-trophy-winners-complete-list-287743272> |
| `depth2-nhl-dynasties` | order / medium (3) | Montreal’s five in a row → The Islanders’ four in a row → Edmonton’s 1980s run → Tampa Bay’s back-to-back | <https://media.nhl.com/site/asset/public/ext/2023-24/INFORMATION%20ON%20STANLEY%20CUP-WINNING%20ROSTERS%20SINCE%201917-18.pdf> |
| `depth2-nhl-hart-1970-to-1995` | order / medium (4) | Bobby Orr → Guy Lafleur → Mark Messier → Eric Lindros | <https://www.nhl.com/news/nhl-hart-memorial-trophy-winners-complete-list-287743272> |
| `depth2-nhl-cups-1991-1996` | order / medium (4) | Pittsburgh Penguins → New York Rangers → New Jersey Devils → Colorado Avalanche | <https://media.nhl.com/site/asset/public/ext/2023-24/INFORMATION%20ON%20STANLEY%20CUP-WINNING%20ROSTERS%20SINCE%201917-18.pdf> |
| `depth2-nhl-cups-coaches` | order / medium (4) | Toe Blake → Scotty Bowman → Glen Sather → Joel Quenneville | <https://media.nhl.com/site/asset/public/ext/2023-24/INFORMATION%20ON%20STANLEY%20CUP-WINNING%20ROSTERS%20SINCE%201917-18.pdf> |
| `depth2-nhl-cup-counts-1990-2023` | order / hard (5) — derived | Dallas Stars → Colorado Avalanche → Detroit Red Wings → Pittsburgh Penguins | <https://media.nhl.com/site/asset/public/ext/2023-24/INFORMATION%20ON%20STANLEY%20CUP-WINNING%20ROSTERS%20SINCE%201917-18.pdf> |
| `depth2-nhl-crease-and-corner` | order / hard (5) — as of 2026-12-01 | Goal post height → Goal crease radius → Referee’s crease radius → Blue line to goal line | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `depth2-nhl-hart-early` | order / hard (6) | Howie Morenz → Eddie Shore → Maurice Richard → Jean Béliveau | <https://www.nhl.com/news/nhl-hart-memorial-trophy-winners-complete-list-287743272> |
| `depth2-nhl-hart-counts` | order / hard (6) — derived | Bobby Hull → Bobby Orr → Eddie Shore → Gordie Howe | <https://www.nhl.com/news/nhl-hart-memorial-trophy-winners-complete-list-287743272> |
| `depth2-nhl-early-cups` | order / hard (6) | Toronto Arenas → Victoria Cougars → Montreal Maroons’ first → New York Rangers’ first | <https://media.nhl.com/site/asset/public/ext/2023-24/INFORMATION%20ON%20STANLEY%20CUP-WINNING%20ROSTERS%20SINCE%201917-18.pdf> |

### F1

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth2-f1-2026-grand-prix-weekends` | estimate / easy (2) — as of 2026-12-01 | 24 weekends | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-2026-sprint-weekends` | estimate / easy (2) — as of 2026-12-01 | 6 weekends | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-friday-practice-minutes` | estimate / easy (2) — as of 2026-12-01 | 60 minutes | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-points-scoring-places` | estimate / easy (2) — as of 2026-12-01 | 10 places | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ> |
| `depth2-f1-gearbox-speeds` | estimate / easy (2) — as of 2026-12-01 | 8 gears | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-q1-eliminations` | estimate / medium (3) — as of 2026-12-01 | 6 drivers | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-sixth-place-points` | estimate / medium (3) — as of 2026-12-01 | 8 points | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ> |
| `depth2-f1-2025-title-margin` | estimate / medium (4) | 2 points | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ> |
| `depth2-f1-q1-minutes` | estimate / medium (4) — as of 2026-12-01 | 18 minutes | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-wheel-size` | estimate / medium (4) — as of 2026-12-01 | 18 inches | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-hamilton-wins-before-2026` | estimate / hard (5) | 105 wins | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-monaco-minimum-distance` | estimate / hard (5) — as of 2026-12-01 | 260 km | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-hamilton-poles-before-2026` | estimate / hard (6) | 104 poles | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-ferrari-wins-before-2026` | estimate / hard (6) | 248 wins | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-uk-driver-titles` | estimate / hard (6) — as of 2026-12-01 | 21 titles | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ> |
| `depth2-f1-saturday-sequence` | order / easy (1) — as of 2026-12-01 | Third practice → Q1 → Q2 → Q3 | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-title-counts-modern` | order / easy (2) — as of 2026-12-01 | Lando Norris → Fernando Alonso → Sebastian Vettel → Lewis Hamilton | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ><br><https://www.formula1.com/en/latest/article/the-four-time-world-champions-verstappen-joins-in-the-all-time-list-and.DIIOvqAthyjnqsyOrzMon> |
| `depth2-f1-first-titles-1994-2025` | order / easy (2) | Michael Schumacher → Kimi Räikkönen → Sebastian Vettel → Lando Norris | <https://www.formula1.com/en/latest/article/the-four-time-world-champions-verstappen-joins-in-the-all-time-list-and.DIIOvqAthyjnqsyOrzMon><br><https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ> |
| `depth2-f1-2026-season-numbers` | order / easy (2) — as of 2026-12-01 | Sprint weekends → Teams → Drivers → Grand Prix weekends | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-results-by-points` | order / easy (2) — as of 2026-12-01 | Winning a Sprint → 5th in a Grand Prix → 3rd in a Grand Prix → Winning a Grand Prix | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc><br><https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ> |
| `depth2-f1-title-counts-legends` | order / medium (3) — derived | Ayrton Senna → Alain Prost → Juan Manuel Fangio → Michael Schumacher | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc><br><https://www.formula1.com/en/latest/article/the-four-time-world-champions-verstappen-joins-in-the-all-time-list-and.DIIOvqAthyjnqsyOrzMon> |
| `depth2-f1-champion-team-pairs` | order / medium (3) | Schumacher with Benetton → Alonso with Renault → Hamilton with McLaren → Vettel with Red Bull | <https://www.formula1.com/en/latest/article/the-four-time-world-champions-verstappen-joins-in-the-all-time-list-and.DIIOvqAthyjnqsyOrzMon><br><https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ> |
| `depth2-f1-midfield-points` | order / medium (3) — as of 2026-12-01 | 9th → 7th → 4th → 2nd | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ> |
| `depth2-f1-first-titles-1950-2025` | order / medium (4) | Nino Farina → Keke Rosberg → Kimi Räikkönen → Lando Norris | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ> |
| `depth2-f1-titles-1958-1985` | order / medium (4) | Mike Hawthorn’s title → Keke Rosberg’s title → Niki Lauda’s 1984 title → Alain Prost’s first title | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ><br><https://www.formula1.com/en/latest/article/the-four-time-world-champions-verstappen-joins-in-the-all-time-list-and.DIIOvqAthyjnqsyOrzMon> |
| `depth2-f1-team-wins-before-2026` | order / hard (5) | Williams → Red Bull → Mercedes → McLaren | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-driver-titles-by-team` | order / hard (5) | Williams → Red Bull → Mercedes → McLaren | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `depth2-f1-titles-2013-2021` | order / hard (5) | Vettel’s fourth title → Hamilton’s first title with Mercedes → Nico Rosberg’s title → Verstappen’s first title | <https://www.formula1.com/en/latest/article/the-four-time-world-champions-verstappen-joins-in-the-all-time-list-and.DIIOvqAthyjnqsyOrzMon><br><https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-f1-drivers-championship.53MjXJzTDxQnfxfoCLnxNZ> |
| `depth2-f1-fangio-title-teams` | order / hard (6) | Alfa Romeo → Mercedes → Ferrari → Maserati | <https://www.formula1.com/en/latest/article/the-four-time-world-champions-verstappen-joins-in-the-all-time-list-and.DIIOvqAthyjnqsyOrzMon> |
| `depth2-f1-totals-before-2026` | order / hard (6) | Hamilton’s world titles → Hamilton’s pole positions → Hamilton’s race wins → Ferrari’s race wins | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |

### Football

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth2-football-half-time-max` | estimate / easy (2) — as of 2026-12-01 | 15 minutes | <https://theifab.com/laws/latest/the-duration-of-the-match/> |
| `depth2-football-extra-time-period` | estimate / easy (2) — as of 2026-12-01 | 15 minutes | <https://theifab.com/laws/latest/determining-the-outcome-of-a-match/> |
| `depth2-football-free-kick-distance-yards` | estimate / easy (2) — as of 2026-12-01 | 10 yards | <https://theifab.com/laws/latest/free-kicks/> |
| `depth2-football-premier-league-trophies` | estimate / easy (2) — as of 2026-12-01 | 2 trophies | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `depth2-football-premier-league-promoted` | estimate / easy (2) — as of 2026-12-01 | 3 clubs | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `depth2-football-mexico-hostings` | estimate / medium (3) — derived | 3 tournaments | <https://api.fifa.com/api/v3/seasons?idCompetition=17&count=30&language=en> |
| `depth2-football-london-clubs-2026` | estimate / medium (3) — as of 2026-12-01 | 6 clubs | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `depth2-football-premier-league-first-size` | estimate / medium (4) | 22 clubs | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `depth2-football-premier-league-max-points` | estimate / medium (4) — derived, as of 2026-12-01 | 114 points | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `depth2-football-premier-league-season-matches` | estimate / medium (4) — derived, as of 2026-12-01 | 380 matches | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `depth2-football-ball-min-weight` | estimate / hard (5) — as of 2026-12-01 | 410 grams | <https://theifab.com/laws/latest/the-ball/> |
| `depth2-football-arsenal-title-gap` | estimate / hard (5) | 22 years | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `depth2-football-international-min-width` | estimate / hard (5) — as of 2026-12-01 | 64 metres | <https://theifab.com/laws/latest/the-field-of-play/> |
| `depth2-football-red-shirt-titles` | estimate / hard (6) | 19 titles | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `depth2-football-cooling-break-max` | estimate / hard (6) — as of 2026-12-01 | 3 minutes | <https://theifab.com/laws/latest/the-duration-of-the-match/> |
| `depth2-football-match-periods` | order / easy (1) — derived, as of 2026-12-01 | One period of extra time → One half → A full match without added time → A full match with extra time | <https://theifab.com/laws/latest/the-duration-of-the-match/><br><https://theifab.com/laws/latest/determining-the-outcome-of-a-match/> |
| `depth2-football-league-results` | order / easy (1) — derived, as of 2026-12-01 | One defeat → One draw → Two draws → One win | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `depth2-football-hosts-1930-2026` | order / easy (2) | Uruguay → England → Korea Republic and Japan → Canada, Mexico and the USA | <https://api.fifa.com/api/v3/seasons?idCompetition=17&count=30&language=en> |
| `depth2-football-hosts-1934-2022` | order / easy (2) | Italy → Mexico → USA → Qatar | <https://api.fifa.com/api/v3/seasons?idCompetition=17&count=30&language=en> |
| `depth2-football-laws-numbers` | order / easy (2) — as of 2026-12-01 | Coin tosses before a shoot-out → Kicks each team takes in a shoot-out’s first round → Fewest players a team may start with → Most players a team may have on the pitch | <https://theifab.com/laws/latest/determining-the-outcome-of-a-match/><br><https://theifab.com/laws/latest/the-players/> |
| `depth2-football-time-limits` | order / medium (3) — as of 2026-12-01 | A substituted player leaving the pitch → A drinks break → A cooling break → Half-time | <https://theifab.com/laws/latest/the-players/><br><https://theifab.com/laws/latest/the-duration-of-the-match/> |
| `depth2-football-kick-distances` | order / medium (3) — as of 2026-12-01 | Attackers from a defensive wall → Width of the goal → Opponents from a free kick → Penalty mark from the goal line | <https://theifab.com/laws/latest/free-kicks/><br><https://theifab.com/laws/latest/the-field-of-play/> |
| `depth2-football-premier-league-numbers` | order / medium (3) — as of 2026-12-01 | Clubs promoted each season → Clubs ever-present since 1992 → Clubs in the league → Matches each club plays | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `depth2-football-equipment-sizes` | order / medium (4) — as of 2026-12-01 | Widest a pitch line may be → Largest ball circumference → Shortest corner flagpost → Height of the crossbar | <https://theifab.com/laws/latest/the-field-of-play/><br><https://theifab.com/laws/latest/the-ball/> |
| `depth2-football-substitution-numbers` | order / medium (4) — as of 2026-12-01 | Substitution opportunities in a match → Substitutes a top competition may allow → Seconds a substituted player has to leave → Most substitutes a competition may name | <https://theifab.com/laws/latest/the-players/> |
| `depth2-football-pitch-limits` | order / hard (5) — as of 2026-12-01 | Shortest goal line allowed → Shortest international goal line → Shortest international touchline → Longest touchline allowed | <https://theifab.com/laws/latest/the-field-of-play/> |
| `depth2-football-opening-dates` | order / hard (5) | Chile 1962 → South Africa 2010 → England 1966 → Qatar 2022 | <https://api.fifa.com/api/v3/seasons?idCompetition=17&count=30&language=en> |
| `depth2-football-premier-league-totals` | order / hard (5) — derived, as of 2026-12-01 | Clubs in the 1992/93 season → Matches each club plays now → Most points possible in a season → Matches in a whole season | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `depth2-football-tournament-lengths` | order / hard (6) — derived | Italy 1934 → Uruguay 1930 → England 1966 → Canada, Mexico and the USA 2026 | <https://api.fifa.com/api/v3/seasons?idCompetition=17&count=30&language=en> |
| `depth2-football-premier-league-curiosities` | order / hard (6) — as of 2026-12-01 | Seasons with 22 clubs → London clubs in 2026/27 → Titles won by blue-shirted clubs → Titles won by red-shirted clubs | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |

### Space

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth2-space-pluto-moons` | estimate / medium (3) — as of 2026-12-01 | 5 moons | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-moon-orbit-days` | estimate / medium (3) | 27 days | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-jupiter-day-hours` | estimate / medium (4) | 10 hours | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-venus-mean-temperature` | estimate / medium (4) | 464 °C | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-earth-tilt` | estimate / medium (4) | 23 degrees | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-jupiter-gravity` | estimate / hard (5) | 23 m/s² | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-earth-escape-velocity` | estimate / hard (5) | 11 km/s | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-venus-surface-pressure` | estimate / hard (5) — derived | 92 times | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-mercury-solar-day` | estimate / hard (6) — derived | 176 days | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-vesta-diameter` | estimate / hard (6) | 530 km | <https://science.nasa.gov/solar-system/asteroids/facts/> |
| `depth2-space-distance-venus-uranus` | order / easy (1) | Venus → Mars → Jupiter → Uranus | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-moon-counts-inner` | order / easy (2) — as of 2026-12-01 | Venus → Earth → Mars → Jupiter | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-orbit-times-outer` | order / easy (2) | Mars → Jupiter → Saturn → Neptune | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-sizes-pluto-saturn` | order / easy (2) | Pluto → Mercury → Earth → Saturn | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-belts-outwards` | order / easy (2) | Mars → Main asteroid belt → Jupiter → Kuiper Belt | <https://science.nasa.gov/solar-system/asteroids/facts/><br><https://science.nasa.gov/solar-system/kuiper-belt/facts/> |
| `depth2-space-small-bodies-size` | order / medium (3) | Pluto → The Moon → Mercury → Mars | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-mass-moon-to-earth` | order / medium (3) | The Moon → Mercury → Mars → Earth | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-giant-diameters` | order / medium (4) | Jupiter → Saturn → Uranus → Neptune | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-moon-counts-giants` | order / medium (4) — as of 2026-12-01 | Saturn → Jupiter → Uranus → Neptune | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-orbital-speed` | order / medium (4) | Mercury → Venus → Earth → Mars | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-density` | order / hard (5) | Saturn → Uranus → Jupiter → Earth | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-axial-tilt` | order / hard (5) | Jupiter → Earth → Neptune → Uranus | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-escape-velocity` | order / hard (5) | The Moon → Mars → Earth → Neptune | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-eccentricity` | order / hard (6) | Venus → Neptune → Earth → Mercury | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |
| `depth2-space-distance-extremes` | order / hard (6) | Mercury at its farthest → Venus at its nearest → Earth at its nearest → Earth at its farthest | <https://nssdc.gsfc.nasa.gov/planetary/factsheet/> |

### Sports

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth2-sports-darts-per-turn` | estimate / easy (1) — as of 2026-12-01 | 3 darts | <https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf> |
| `depth2-sports-snooker-colours` | estimate / easy (2) — as of 2026-12-01 | 6 colours | <https://wpbsa.com/wp-content/uploads/Rulebook-Website-Updated-May-2022.pdf> |
| `depth2-sports-snooker-reds` | estimate / easy (2) — as of 2026-12-01 | 15 reds | <https://wpbsa.com/wp-content/uploads/Rulebook-Website-Updated-May-2022.pdf> |
| `depth2-sports-cricket-umpires` | estimate / easy (2) — as of 2026-12-01 | 2 umpires | <https://www.lords.org/getmedia/1d908298-5c44-468d-b6a7-e1414a1296e0/Laws-of-Cricket-2017-Code-4th-Edition-(2026)_3.pdf> |
| `depth2-sports-snooker-pink-value` | estimate / easy (2) — as of 2026-12-01 | 6 points | <https://wpbsa.com/wp-content/uploads/Rulebook-Website-Updated-May-2022.pdf> |
| `depth2-sports-cricket-helmet-penalty` | estimate / medium (4) — as of 2026-12-01 | 5 runs | <https://www.lords.org/getmedia/1d908298-5c44-468d-b6a7-e1414a1296e0/Laws-of-Cricket-2017-Code-4th-Edition-(2026)_3.pdf> |
| `depth2-sports-rugby-max-width` | estimate / medium (4) — as of 2026-12-01 | 70 metres | <https://passport.world.rugby/laws-of-the-game/laws-by-number/1-the-ground/> |
| `depth2-sports-rugby-uncontested-scrum` | estimate / medium (4) — as of 2026-12-01 | 8 players | <https://passport.world.rugby/laws-of-the-game/laws-by-number/3-team/> |
| `depth2-sports-rugby-blood-replacement` | estimate / medium (4) — as of 2026-12-01 | 15 minutes | <https://passport.world.rugby/laws-of-the-game/laws-by-number/3-team/> |
| `depth2-sports-cricket-test-follow-on` | estimate / medium (4) — as of 2026-12-01 | 200 runs | <https://www.lords.org/getmedia/1d908298-5c44-468d-b6a7-e1414a1296e0/Laws-of-Cricket-2017-Code-4th-Edition-(2026)_3.pdf> |
| `depth2-sports-cricket-bat-length` | estimate / hard (5) — as of 2026-12-01 | 38 inches | <https://www.lords.org/getmedia/1d908298-5c44-468d-b6a7-e1414a1296e0/Laws-of-Cricket-2017-Code-4th-Edition-(2026)_3.pdf> |
| `depth2-sports-rugby-hia-minutes` | estimate / hard (5) — as of 2026-12-01 | 12 minutes | <https://passport.world.rugby/laws-of-the-game/laws-by-number/3-team/> |
| `depth2-sports-rugby-min-field-length` | estimate / hard (6) — as of 2026-12-01 | 94 metres | <https://passport.world.rugby/laws-of-the-game/laws-by-number/1-the-ground/> |
| `depth2-sports-snooker-table-height` | estimate / hard (6) — as of 2026-12-01 | 864 mm | <https://wpbsa.com/wp-content/uploads/Rulebook-Website-Updated-May-2022.pdf> |
| `depth2-sports-darts-board-diameter` | estimate / hard (6) — as of 2026-12-01 | 451 mm | <https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf> |
| `depth2-sports-snooker-high-colours` | order / medium (3) — as of 2026-12-01 | Black → Pink → Blue → Yellow | <https://wpbsa.com/wp-content/uploads/Rulebook-Website-Updated-May-2022.pdf> |
| `depth2-sports-darts-big-numbers` | order / medium (3) — derived, as of 2026-12-01 | Score for the bull → Highest double finish → Highest three-dart score → Starting score in a 501 leg | <https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf> |
| `depth2-sports-darts-close-scores` | order / medium (4) — derived, as of 2026-12-01 | Double 12 → Outer bull → Treble 9 → Bull | <https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf> |
| `depth2-sports-cricket-lengths` | order / medium (4) — as of 2026-12-01 | Longest bat allowed → Width of the pitch → Shortest non-turf pitch → Length of the pitch | <https://www.lords.org/getmedia/1d908298-5c44-468d-b6a7-e1414a1296e0/Laws-of-Cricket-2017-Code-4th-Edition-(2026)_3.pdf> |
| `depth2-sports-rugby-lines-from-halfway` | order / medium (4) — derived, as of 2026-12-01 | 10-metre line → 22-metre line → 5-metre line before the try line → Try line | <https://passport.world.rugby/laws-of-the-game/laws-by-number/1-the-ground/> |
| `depth2-sports-snooker-table-measurements` | order / hard (5) — as of 2026-12-01 | Baulk-line to bottom cushion → Height of the table → Width of the playing area → Length of the playing area | <https://wpbsa.com/wp-content/uploads/Rulebook-Website-Updated-May-2022.pdf> |
| `depth2-sports-cricket-follow-on-leads` | order / hard (5) — as of 2026-12-01 | One-day match → Two-day match → Three- or four-day match → Match of five days or more | <https://www.lords.org/getmedia/1d908298-5c44-468d-b6a7-e1414a1296e0/Laws-of-Cricket-2017-Code-4th-Edition-(2026)_3.pdf> |
| `depth2-sports-cricket-equipment-cm` | order / hard (5) — as of 2026-12-01 | Widest bat blade → Largest men’s ball circumference → Longest bat → Width of the pitch | <https://www.lords.org/getmedia/1d908298-5c44-468d-b6a7-e1414a1296e0/Laws-of-Cricket-2017-Code-4th-Edition-(2026)_3.pdf> |
| `depth2-sports-rugby-ground-limits` | order / hard (5) — as of 2026-12-01 | Shortest in-goal allowed → Longest in-goal allowed → Narrowest field allowed → Longest field of play allowed | <https://passport.world.rugby/laws-of-the-game/laws-by-number/1-the-ground/> |
| `depth2-sports-dartboard-rings` | order / hard (6) — as of 2026-12-01 | Inside diameter of the bull → Centre to the outside of the treble wire → Centre to the outside of the double wire → Overall board diameter | <https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf> |

### Language

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth2-language-nato-echo-position` | estimate / easy (1) — derived | 5 position | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `depth2-language-nato-kilo-position` | estimate / easy (2) — derived | 11 position | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `depth2-language-greek-delta-position` | estimate / easy (2) — derived | 4 position | <https://unicode.org/Public/18.0.0/charts/PDF/U0370.pdf> |
| `depth2-language-morse-sos-symbols` | estimate / easy (2) — derived | 9 symbols | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-nato-november-letters` | estimate / easy (2) — derived | 8 letters | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `depth2-language-nato-sierra-position` | estimate / medium (3) — derived | 19 position | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `depth2-language-morse-dash-length` | estimate / medium (3) | 3 dots | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-greek-pi-position` | estimate / medium (4) — derived | 16 position | <https://unicode.org/Public/18.0.0/charts/PDF/U0370.pdf> |
| `depth2-language-morse-figure-length` | estimate / medium (4) | 5 symbols | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-morse-letter-gap` | estimate / medium (4) | 3 dots | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-morse-word-gap` | estimate / hard (5) | 7 dots | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-nato-alphabet-year` | estimate / hard (5) | 1956 year | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `depth2-language-itu-first-phonetic-alphabet` | estimate / hard (6) | 1927 year | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `depth2-language-greek-upsilon-position` | estimate / hard (6) — derived | 20 position | <https://unicode.org/Public/18.0.0/charts/PDF/U0370.pdf> |
| `depth2-language-raf-able-baker-year` | estimate / hard (6) | 1943 year | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `depth2-language-nato-word-lengths` | order / easy (2) — derived | Golf → Delta → Quebec → Foxtrot | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `depth2-language-nato-long-words` | order / easy (2) — derived | November → Whiskey → Oscar → Mike | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `depth2-language-morse-dash-count` | order / easy (2) — derived | E → A → M → O | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-greek-early-letters` | order / easy (2) | Beta → Delta → Lambda → Sigma | <https://unicode.org/Public/18.0.0/charts/PDF/U0370.pdf> |
| `depth2-language-morse-figure-dashes` | order / easy (2) — derived | 5 → 4 → 3 → 2 | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-greek-middle-letters` | order / medium (3) | Epsilon → Iota → Mu → Omicron | <https://unicode.org/Public/18.0.0/charts/PDF/U0370.pdf> |
| `depth2-language-morse-figure-dots` | order / medium (3) — derived | 0 → 9 → 8 → 7 | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-morse-dashes-harder` | order / medium (4) — derived | H → R → G → J | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-greek-last-letters` | order / medium (4) | Omega → Psi → Chi → Phi | <https://unicode.org/Public/18.0.0/charts/PDF/U0370.pdf> |
| `depth2-language-morse-dots-most` | order / medium (4) — derived | H → V → D → Y | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-morse-letter-durations` | order / hard (5) — derived | E → I → A → O | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-morse-timings` | order / hard (5) — derived | Gap inside a letter → A dash → The whole letter A → Gap between words | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |
| `depth2-language-spelling-alphabet-history` | order / hard (6) | ITU’s first international phonetic alphabet → US forces adopt Able Baker → The RAF adopts Able Baker → The NATO alphabet takes effect | <https://www.nato.int/en/about-us/nato-history/history-by-theme/symbols-of-nato/nato-phonetic-alphabet> |
| `depth2-language-greek-late-letters` | order / hard (6) | Nu → Xi → Rho → Tau | <https://unicode.org/Public/18.0.0/charts/PDF/U0370.pdf> |
| `depth2-language-morse-figure-durations` | order / hard (6) — derived | 5 → 6 → 2 → 0 | <https://www.itu.int/dms_pubrec/itu-r/rec/m/R-REC-M.1677-1-200910-I!!PDF-E.pdf> |

## Left out

**Categories not done in this batch:** animals (needs 25: medium and hard estimates, all order bands), Olympics, Disney and superheroes (30 each). They remain at five per band; this batch did not add thin or unsourced filler for them.

**Dropped because the fact is already asked elsewhere:** 17², 1,000 ÷ 8 and 6 × 7 (maths multiple choice); shapes by number of sides (general order); NBA free-throw points, quarter length, free-throw line distance, the Celtics' eight titles in a row, the Lakers' 2000–02 three-peat, the Bulls' six 1990s titles, Finals best-of-seven and the Spurs' five titles (Tim Duncan true/false); the Islanders' four and the Canadiens' five Stanley Cups in a row; Fangio's and Prost's title counts and second-place points (F1 multiple choice and true/false); the two shoot-out coin tosses (football order); cricket balls per over, pitch length, the 180 maximum and the 147 maximum break; the number of Greek letters.

**Not verifiable from an opened source, so left out:** days in a week (the NIST page lists the day but not the week); pence-to-pound ordering (the Royal Mint maths PDF was unreadable); the 2025–26 NFL season's Super Bowl results (NFL.com's results list stops at 2012); the number of NHL players on the ice (not found in the 2025–26 rulebook text); the number of distinct F1 champions (formula1.com's guide says 35 while its Hall of Fame lists 36, so the count is unsettled at 1 December 2026); the maximum named substitutes in senior A internationals (the IFAB page reads "six eight"); the 2026 tennis rulebook (the PDF did not download); and a 2016 title-margin item that would have named the wrong champion.
