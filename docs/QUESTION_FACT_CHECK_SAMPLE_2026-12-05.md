# Question fact-check — sample, 1–5 December 2026

**What this is:** a sample fact-check. It is **not** a full library review.

**Later on 5 December:** a source pass upgraded many of the Wikipedia-only and search-read rows counted below and gave the 12 unsourced rows official sources. The counts in this file are as the sample finished; the current counts are in [QUESTION_SOURCES_2026-12-05.md](QUESTION_SOURCES_2026-12-05.md).

**What it did not do:** it did not move `factsCheckedOn` in `public/content-date.js`. The date stays 27 November 2026. The date only moves when the whole library has been checked and the review is written up as `docs/QUESTION_FACT_CHECK_<date>.md`. This file is deliberately named `_SAMPLE_` so that `test/content-date.test.js` does not treat it as such a review.

**Where the records live:**

- `docs/fact-check/checks-2026-12-02.json` holds the check records, one per row, exported through `fact-check-2026-12-02.js`.
- `scripts/fact-check-ledger.mjs` holds the ledger. Run `node scripts/fact-check-ledger.mjs` for the summary and `--rows` for every row.
- `test/fact-check-ledger.test.js` guards both.

## Scope

Rows read: 698.

| Group | Rows | How chosen |
|---|---:|---|
| Seeded sample | 518 | 15% of every older bank (seed `20261201`): 515 trivia rows and 3 Rare Find rows. The banks reviewed on 28 November–1 December were excluded because they already carry recorded official sources. |
| Time-sensitive | 51 | Every row the ledger flags as something that can change: counts of teams, states or clubs, stadium tenants, scoring rules, future hosts, and records ("most", "holds the record"). |
| Weak | 130 | Rows whose only support was Wikipedia, a named source that had not been checked, or no source. 129 of these came from the earlier worker's uncommitted ledger change. |

Some rows belong to more than one group.

**The live library:** 5,842 factual rows. These are the authored trivia, So Close, More or Less and Rare Find rows.

## Method

Each row was read with all of its answer options:

- the stored answer was confirmed;
- every distractor was confirmed wrong;
- the wording was checked for ambiguity;
- any answer that can change was checked for a named year or season.

Each row records one of five methods:

| Method | Meaning | Rows (all) | Rows (sample) |
|---|---|---:|---:|
| `fetched` | An official, primary or publisher page was opened and states the fact | 91 | 35 |
| `searched` | An official, non-Wikipedia page states the fact. It was read through its search-indexed text because opening it directly failed (Britannica and the NBA rules PDF refuse automated fetches) | 43 | 31 |
| `definition` | True by definition, arithmetic or the wording of the question | 110 | 78 |
| `reference` | Only a Wikipedia article was opened | 440 | 373 |
| `knowledge` | Judged from general knowledge; no page opened | 14 | 1 |

Only `fetched`, `definition` and `searched` with a non-Wikipedia source move a row to the ledger's "official" class. A Wikipedia-only or knowledge-only read is recorded honestly, but the row keeps its earlier class.

**The 5 December pass.** On 5 December, 37 sampled rows and 10 time-sensitive rows were re-read against official sources. They carry `checkedOn: "2026-12-05"`. The 37 sampled rows were Wikipedia-only reads on 1–2 December. The sources included:

- NHL and NBA rulebooks;
- the 2026 NFL Official Playing Rules;
- IOC, Olympics.com and Paralympic pages;
- Formula1.com;
- Pro-Football-Reference and the Pro Football Hall of Fame;
- Britannica;
- Wembley Stadium and Manchester United;
- Illinois Extension and NASA.

## Result

**Error rate:** 0 wrong answers in the 518-row sample (0%). With 518 rows and no errors, the 95% upper bound on the true error rate in the sampled banks is about 0.6%, by the rule of three. That bound assumes the sample is random. It says nothing about the banks that were excluded.

**Rows changed:** no answer was corrected and no row was removed in this pass. No wrong answers, ambiguous wordings or stale facts were found that needed a change.

**Earlier correction, already in place.** There was one correction in this fact-check effort, made on 1 December and recorded in `time-sensitive-recheck-2026-12-01.js`:

- The Formula 1 constructors' "most titles" order used to tie Williams and Mercedes.
- It now reads Ferrari > McLaren > Williams > Red Bull Racing.
- `test/time-sensitive-recheck.test.js` keeps that correction fixed.

**Borderline wording, kept:**

- *Messi spent "most of his club career wearing number 10 for Barcelona".* He wore 10 for 13 of about 22 senior seasons. That is true, but narrowly.
- *Trischa Zorn won 55 Paralympic medals.* 55 is the figure Team USA uses and the most widely cited. Some IPC database pages show a lower total because of how relay and team events are counted. The figure is used only as context; the question asks for her sport, so the answer is unaffected.

## Time-sensitive findings (checked 5 December 2026)

All of the following are still correct:

- **NFL:**
  - regular-season games can still end in a tie (2026 rules: one 10-minute overtime period);
  - 17 regular-season games per team;
  - Jerry Rice still holds the receiving-yards record (22,895).
- **Olympics:**
  - Los Angeles 2028 and Brisbane 2032 are unchanged;
  - the hosts order is Tokyo 2020 (held in 2021), Paris, Los Angeles, Brisbane.
- **Formula 1:**
  - no driver has an eighth title, so Hamilton and Schumacher still share seven;
  - Kimi Antonelli won the 2026 drivers' title on 1 November 2026, which no row contradicts.
- **NHL:** regular-season overtime is still three-on-three, followed by a shoot-out. The 2026–27 season moves to 84 games; no row states the old game count.
- **Grounds:**
  - Wembley holds 90,000;
  - Manchester United still play at Old Trafford, and the planned new stadium has no opening date.
- **The 382 "record"-class rows** checked on 29 November–1 December: no event between then and 5 December could change any of their answers.

**Re-checks already due on known dates:**

- **Band Aid's three UK Christmas number ones:** re-check after the chart of 26 December 2026.
- **Formula 1 race distance:** reported to drop to about 290 km from 2027. Reword or retire the row before the 2027 season.
- **Arrowhead Stadium as the Chiefs' home:** true through the 2030 season; the move is planned for 2031.
- **International Space Station "still in orbit":** retire the row at the end of 2030.

## What remains unchecked

- **3,233 rows** are covered only by the 27 November editorial library review. None has been individually source-checked.
- **440 rows** were read against Wikipedia only. That is a fair secondary check, but not independent verification. 373 of them are in the sample.
- **74 rows** are still in the ledger's weak class:
  - 59 name a source that has not been checked;
  - 12 have no source (curling, goalball, boccia, PDC 2027, squash and similar rows in `questions.js`). They were read and look correct, but were not source-verified;
  - 3 are Wikipedia-only.
- **Other rows read without being recorded:** about 299 library estimate and order rows, and the 360 rows in `trivia-levels-7.js` and `trivia-levels-8.js`. They were read on 1–5 December and no errors were found. These reads are not recorded as checks because no page was opened.
- **Out of scope:** opinion, prompt and word games. These include After Hours, Punchline Party, Fill the Blank, Floor Time and Don't Look!. They make no factual claims.

**What a full review would need:** every one of the 3,233 library-only rows and the 440 Wikipedia-only rows would need a recorded official source. Only then should `docs/QUESTION_FACT_CHECK_<date>.md` be written and `factsCheckedOn` moved.
