# Content round three port — 12 December 2026

This is a bounded content batch. It brings the useful parts of the unmerged `work/content-round3` branch (closed PR #224, record `docs/CONTENT_ROUND3_2026-12-10.md` on that branch) onto current `main` (68539f7) and adds a few new Easy estimates. It does **not** move the whole-library fact-check date: `factsCheckedOn` in `public/content-date.js` stays `2026-11-27`, and a test now checks that.

Status: built and tested on branch `claude/content-round3-port`. It has not been pushed, merged or deployed.

The review of PR #224 on `main` (`docs/PR224_CONTENT_REVIEW_2026-12-10.md`) held back two parts of that branch: its Rare Find panel additions and its 206 trivia rows. This port answers each concern that review raised.

## 1. Rare Find panel: 12 measured Hard categories

**Concern in the review.** The branch scored equivalent wordings as separate answers. Examples were quarter, fourth and two eighths; floor and floors; midday, noon and 12pm; prom and proms; electronic book and electronic books. The "building" prompt also drew named landmarks.

**What the port does.** It re-reads the same OSF CSV (`https://osf.io/download/nz38s/`). The SHA-256 was checked again and still matches `9c22790b…2ada`. From that file it adds 12 of the branch's 13 Hard categories to `rare-panel-data.json`.

- **Merged wordings.** Equivalent wordings fold into the wording most participants used. That wording keeps its own verbatim `prod.freq`, and the others become its aliases. Counts are never summed.
- **Dropped answers.** Clock readings, a.m./p.m. times, named landmarks, off-category answers and family-unsuitable answers are removed.
- **Fraction left out.** The Fraction category is omitted entirely, because equal fractions cannot be separated honestly.
- **Counts checked.** Every count kept was asserted against the CSV.

| Category | Answers kept / in source | Wordings folded | Answers dropped |
|---|---|---|---|
| Positive personal quality | 82 / 95 | 7 | 1 (beauty) |
| Positive emotion | 29 / 54 | 2 | 4 |
| Social relationship | 45 / 60 | 5 | 0 |
| Time of day | 30 / 71 | 5 (midday ← noon, 12pm, high noon; midnight ← 12am; small hours ← early hours) | 29 clock readings |
| Healthcare profession | 51 / 64 | 2 | 0 |
| Part of a building | 66 / 84 | 6 (floor ← floors, storeys …) | 0 |
| Cosmetic | 34 / 43 | 2 | 0 |
| Social gathering | 35 / 58 | 9 (prom ← proms, wedding ← marriage …) | 0 |
| Building | 66 / 85 | 2 (flats ← apartment, apartment block) | 5 landmarks/pub |
| Kitchen appliance | 29 / 77 | 4 | 1 (fan) |
| Profession | 102 / 110 | 3 | 0 |
| Reading material | 38 / 47 | 2 (electronic book ← electronic books …) | 0 |

The port also fixed two existing plural splits in `main`'s panel data: cheek is now folded into cheeks, and cabins into cabin.

| Rare Find panel | Before | After |
|---|---|---|
| Categories | 77 (40 Easy / 25 Medium / 12 Hard) | 89 (40 / 25 / 24) |
| Measured answer entries | 2,274 | 2,879 |

`test/rare-find-panel-depth.test.js` adds three new checks:

- no category has a singular/plural split;
- a set of pinned equivalence cases score as one answer;
- there are no clock readings, no landmarks under "building" and no Fraction category.

`docs/RARE_FIND_PANEL.md` records the equivalence rule.

## 2. Trivia rows: the branch's estimate, order, true/false and Family mix rows

The branch file `verified-round3-2026-12-10.js` held 206 rows, all marked `sourced`:

- 171 shared rows: 119 estimate, 33 order and 19 true/false;
- 35 Family mix rows.

They now live in `verified-round3-2026-12-12.js`, which is registered in three places, the same way `main` registers its other reviewed packs:

- `questions.js`, in the reviewed multi-format loop;
- `difficulty-questions.js`, appended to the Family mix after the 9 December rows;
- `scripts/fact-check-ledger.mjs`, in the structured records.

### Duplicates dropped: 58 rows (51 shared, 7 Family mix)

Every row was searched against every shared trivia format, the editions, Grid Gambit, So Close, More or Less and Rare Find. A row was dropped in any of these cases:

- the same fact was already asked or stated in any format, including a row whose answer sits inside another prompt;
- the row was derived only from facts already asked;
- it was an order row sharing three of its four items with an existing order row.

Overlaps only with More or Less or Rare Find, which are separate games, were tolerated.

This deals with the review's leap-year, First World War and Second World War repeats. The misleading Winter Olympics gap row was also dropped as a duplicate. The dropped rows were:

- **General:** leap year
- **History:** WW2 end, WW1 start, gap between the wars, Gunpowder Plot
- **News:** Sydney World Cup final, DART, Euro 2024 host, Team GB 2024 v Tokyo. That last one rested on a fragile 65-v-64 margin after Tokyo's total was revised.
- **Entertainment:** Jurassic Park
- **Sports:** netball side, volleyball side
- **Science:** water boils, lungs
- **Food:** grams in a kilogram, dozen eggs, weights order
- **Music:** Beatles
- **Books:** caterpillar
- **Technology:** Macintosh
- **Art:** Sistine ceiling
- **Games:** kings in a pack, noughts and crosses, Switch release
- **Language:** alphabet, plural of sheep
- **Maths:** quarter of 100, centimetres in a metre
- **Animals:** insect legs
- **Football:** points for a win, Lionesses' Euro
- **NBA:** three-point shot, quarters, quarter length, conferences
- **NFL:** quarters, number of teams, two touchdowns, downs, conferences
- **NHL:** players on ice
- **F1:** second- and tenth-place points, start lights
- **Olympics:** Beijing, every four years, London count, Winter gap
- **Disney:** Lion King year
- **Superheroes:** Burton's Batman, Reeve's Superman
- **Family mix:** opposite of hot, rhymes with cat, question mark, past tense of run, hello in French, mouse, Wi-Fi

### Re-checked against sources

The review held the rows partly because they were only `sourced`. They were not raised to `verified` by assertion. For each of the 148 rows that survived de-duplication, the cited page was opened on 12 December 2026, and a script confirmed that one sentence on the page states the fact. Every order row now cites a page for each of its four items in `sources`; this answers the review's point about compound news orders.

- Rows that are original counts or sums (for example dots on a die, letters in a word, 11 teams × 2 cars) carry `answerMethod: 'derived'` and a `derivation`.
- Some evidence text was corrected to match what the page says. For example, CD-ROM is now dated by its 1983 standard, iPlayer by its December 2007 streaming launch, and the Vitruvian Man by its X and T poses.
- The Family triangle row now uses Scalene, Right-angled and Obtuse as its wrong answers, which the review asked for.

**7 rows left out** because the check failed:

| Row | Reason |
|---|---|
| Lightest-to-heaviest everyday objects | No page found that states the typical weights |
| Fruit sizes | The cited pages give no sizes |
| School states of matter | The page lists four states, including plasma |
| Maman's legs | The page never states the number of legs |
| Monopoly board order | The order sits in a table the check could not read |
| Mickey's fingers | The page does not state the number |
| UK land borders | Ambiguous for trivia (Gibraltar–Spain, the Cyprus bases) and the page could not be read |

**Ported:** 113 shared rows and 28 Family mix rows.

- Shared rows by format: 69 estimate, 29 order and 15 true/false.
- Shared rows by band: Easy is 69 estimates, 23 orders and 10 true/false. The rest are Medium: 6 orders and 5 true/false.
- Family mix rows: 7 language, 11 maths and 10 technology, at levels 1–3.

Every row is `status: 'verified'`, with `verifiedOn`/`reviewedOn` set to `2026-12-12` and `mayChange: false`. Season-bound rows name their season, for example 2025–26 NBA and NHL conferences, the 2025/26 Scottish Premiership, 2026 F1 cars and Iceland's EU status in 2026.

## 3. Brain Ladder: skipped

`main` already has `brain-depth-2026-12-10.js`, integrated by commit 7b6fcfa and recorded in `docs/BRAIN_DEPTH_REVIEW_2026-12-10.md`. It is identical to the round-three branch except for a later bell-prompt fix. There was nothing to port.

## 4. New content: ten Easy estimates

The inventory on `main` showed no empty or thin cells: none had three rows or fewer. The thinnest per-topic cells were therefore chosen instead, among the Easy estimate cells that More or Less quick start and So Close draw. After the port, those were space, NFL, history, geography, animals, NBA and Olympics. Ten new level-2 estimates (ids `new12-`) were written for them. Each was:

- searched against every format for repeats; many candidate facts were already in the library and were discarded;
- checked against its cited page on 12 December 2026.

| Topic | Question | Answer |
|---|---|---|
| Space | Year Helen Sharman became the first British person in space | 1991 |
| Space | Year Tim Peake launched to the ISS | 2015 |
| NFL | Teams per conference in the playoffs, 2025 season | 7 (derived: 4 + 3) |
| NFL | Officials on the field in professional football | 7 |
| Geography | Traditional counties on the island of Ireland | 32 |
| Animals | Wings on a housefly | 2 |
| Animals | Days for a chicken egg to hatch | 21 |
| History | Year Tutankhamun's tomb was discovered | 1922 |
| NBA | Teams per division, 2025–26 | 5 (derived: 15 ÷ 3) |
| Olympics | Team GB gold medals at Paris 2024 | 14 |

## Counts before and after

The figures come from `node scripts/content-inventory.mjs`. It draws the "mixed" pools: the 17 general topics with fact-identity de-duplication, not the specialist sports and fandom topics. Formats and bands must not be summed.

| Pool (all levels: Easy / Medium / Hard) | Before (68539f7) | After |
|---|---|---|
| Shared estimate | 511 (171 / 170 / 170) | 564 (224 / 170 / 170) |
| Shared order | 516 (174 / 171 / 171) | 543 (195 / 177 / 171) |
| Shared true/false | 805 (267 / 271 / 267) | 820 (277 / 276 / 267) |
| Shared multiple choice | 2,875 | 2,875 |
| Shared mixed | 4,704 (1,227 / 1,862 / 1,618) | 4,799 (1,311 / 1,873 / 1,618) |
| So Close and Way Off | 609 (185 / 199 / 225) | 662 (238 / 199 / 225) |
| Rare Find panel categories | 77 (40 / 25 / 12) | 89 (40 / 25 / 24) |
| Brain Ladder | 600 instances / 40 templates | unchanged |

The per-topic Easy totals below were summed from each topic's own selector, across all 26 topics:

- Easy estimates: 261 → 340.
- Easy orders: 264 → 287.
- Every topic now has at least 12 Easy estimates. Before, 25 of the 26 topics had exactly 10.

The Family mix pool grows by 28 rows.

## Tests

- New `test/content-round3-port-2026-12-12.test.js` checks five things:
  - every row is verified, cited and well formed;
  - every shared row is served in its own topic, format and band with its citation;
  - Family rows reach the Family mix and not the Challenge mix;
  - no row shares a prompt or related-fact id with an existing row;
  - `factsCheckedOn` is unchanged.
- `test/rare-find-panel-depth.test.js` was extended as described in section 1.
- No existing count expectation had to change. Full `npm test` (node --test): 1,742 tests, 1,742 pass, 0 fail.

## Found but not changed

The 2026 Formula One Wikipedia article now says the season "was contested over twenty-three Grands Prix", after the Saudi Arabian Grand Prix was cancelled. The existing row `depth2-f1-2026-grand-prix-weekends` in `verified-depth-2-2026-12-01.js` still answers 24 to "How many Grand Prix weekends are on the 2026 Formula 1 calendar?". The same article says the calendar originally had 24. That row needs a separate decision: reword it to the original calendar, or change the answer to 23.
