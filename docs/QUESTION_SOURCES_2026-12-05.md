# Question sources — upgrade pass, 5 December 2026

**What this is:** a provenance pass that followed the [1–5 December sample fact-check](QUESTION_FACT_CHECK_SAMPLE_2026-12-05.md). It replaced weak sources with official or primary ones where a page could be opened. It is **not** a full library review.

**What it did not do:**

- It did not move `factsCheckedOn` in `public/content-date.js`. That date stays 27 November 2026.
- It did not change any game code or CSS.
- It did not add any question text.

**Where the records live:**

- `docs/fact-check/checks-2026-12-02.json`: the same check records as the sample.
  - An upgraded record carries `checkedOn: "2026-12-05"`.
  - It keeps its earlier method and sources under `earlier`.
  - Rows that had no record before are marked with the group `unsourced` or `sources`.
- `scripts/fact-check-ledger.mjs`: the ledger. It now also reads `verified-sports-2026-12-01.js`.
- `test/fact-check-ledger.test.js`: two new guards.
  - No live factual row may be left without a source.
  - Every upgraded record must be `fetched` or `definition`, cite no Wikipedia page, keep its earlier read and say what the page states.

## Method

The ledger's own methods were used, and the ledger's rule was kept: only `fetched` (an official page opened) or `definition` (true by meaning or arithmetic) counts as an upgrade.

- Every page was opened on 5 December 2026, either with a web fetch or, for PDFs, by downloading the file and reading its text.
- Each note says what the page states.
- If the page did not state the fact, the row was left as it was. This happened, for example, with the TARDIS, Gordie Howe hat-trick and Zamboni rows.
- If an answer rested on two facts, both pages are cited. For example, Peyton Manning's career and Denver's Super Bowl 50 win.
- If a value comes from simple arithmetic on an official figure, the note shows the sum. For example, 10 ft = 304.8 cm for the basketball ring, and 15 × 8 + 27 = 147 for snooker.
- Four rows were recorded as `definition` because they are true by the meaning of a word, a name or a tuning system:
  - origami (two rows);
  - twelve semitones to the octave;
  - Connect 4 needs four in a row, not five.
- Darts' 180 (three treble 20s) is recorded as arithmetic.

## Counts, before and after

The live library has 5,842 factual rows.

**Ledger class:**

| | Before (7bb57cd) | After |
|---|---:|---:|
| Official (recorded check with an official source) | 2,535 | **2,688** |
| Library review only | 3,233 | 3,110 |
| Weak | 74 | 44 |
| — no recorded source | 12 | **0** |
| — Wikipedia is the only named source | 3 | 3 |
| — names a source nobody has recorded checking | 59 | 41 |

**How each checked row was read** (1–5 December record):

| Method | Before | After |
|---|---:|---:|
| `fetched` (official page opened) | 91 | **265** |
| `definition` | 110 | 115 |
| `searched` (official page read only through search) | 43 | **20** |
| `reference` (Wikipedia only) | 440 | **300** |
| `knowledge` | 14 | 14 |

**What changed:**

- 12 unsourced rows were verified and moved to official.
- 135 Wikipedia-only reads were upgraded to `fetched`, and 5 to `definition`.
- 23 search-only reads were upgraded to `fetched`.
- 4 weak So Close rows that had no check record were opened and recorded. These are Guernica, David, CATAN and Alice.

In all, 153 rows moved into the official class: 123 from library-review only and 30 from weak.

Of the 300 Wikipedia-only reads left, 265 are in the seeded sample, down from 373.

## The 12 unsourced rows

All twelve are true/false rows in `verified-sports-2026-12-01.js`, served through `questions.js`.

**Why they looked unsourced:** they already named sources, but the ledger did not read that file, so they counted as unsourced. The file is now registered in the ledger.

**Re-checked on 5 December:** each source page was opened again and read:

| Row | Official source opened |
|---|---|
| Curling stones are granite; only one team scores per end; a stone touching the house can count | World Curling, *About curling* |
| Goalball crowd must be silent; the goal spans the 9 m width | ParalympicsGB, goalball |
| Paris 2024 boccia: six balls per side; not every athlete releases by hand (BC1 may use feet, BC3 ramps) | IPC Paris 2024 boccia guide |
| Sculling uses two oars | USRowing. British Rowing refused automated fetches, so the row's source was changed. |
| Épée allows simultaneous double hits | British Fencing glossary |
| 2026 UCI kilometre time trial uses a standing, not flying, start | UCI 2026 programme guide |
| 2027 PDC UK Open qualifiers: a fallen dart does not count | PDC rules, rule 10.6 |
| 2025 squash serve: one foot inside the box | World Squash Singles Rules 2025 v1.1, rule 5.7.2 |

Every answer was confirmed. The rows that can change already name their year.

## Upgrades by topic

179 records were added or upgraded. They are counted here by each row's bank topic.

| Topic | Rows | Official sources |
|---|---:|---|
| NFL | 30 | 2026 NFL Official Playing Rules; Official 2025 NFL Record & Fact Book; NFL.com 2026 standings; MetLife Stadium; NFL.com |
| sports | 27 | The 12 rows above; World Athletics 2026 rules; World Aquatics November 2026 regulations; ITF 2026 Rules of Tennis; WPBSA rules; World Squash rules; MCC Laws of Cricket 2026; NBA rules; World Rugby; The FA |
| Disney | 24 | D23 Disney A to Z; CalArts |
| NHL | 22 | NHL Official Rules 2026-27; NHL 2025 Awards Guide; NHL.com; NHL official player and standings data; Madison Square Garden |
| NBA | 15 | Official 2025-26 NBA Playing Rules; NBA.com teams, champions, draft and award histories; WNBA.com; Madison Square Garden |
| Formula 1 | 13 | Formula1.com results, Hall of Fame, glossary and regulation guides |
| geography | 9 | US Census Bureau; Bundesrat; ONS; Government of Canada; Getlink |
| history | 9 | Royal Family; English Heritage; the Monument; British Library |
| football | 7 | Liverpool, Crystal Palace and Newcastle United official sites; Wembley Stadium; The FA; UEFA.com |
| space and science | 9 | NASA; BIPM SI Brochure; US National Cancer Institute (SEER) |
| art, books, games, music, technology | 9 | Museo Reina Sofía; Galleria dell'Accademia; CATAN; Project Gutenberg; USB-IF; four definitions |
| news | 3 | UNFCCC; Global Affairs Canada |
| olympics | 2 | World Athletics (marathon); IPC (Trischa Zorn) |

## Corrections

**No answer, distractor or question wording was wrong**, so `factCheckDecember2.corrections` and `removals` stay empty. No answer was changed.

Two pieces of supporting metadata were corrected in `verified-sports-2026-12-01.js`:

- **PDC fallen-dart row:** the scope note cited "rule 6". The 2027 UK Open Amateur Qualifier rules number it **10.6**.
- **Sculling row:** the source was changed from British Rowing to USRowing's disciplines page. British Rowing now refuses automated fetches, so its page could not be re-opened. The statement is unchanged.

**Things noticed, with no row affected:**

- **LeBron James:** NBA.com now lists him with the Philadelphia 76ers (December 2026). The only rows about him say he *has played for* the Lakers or joined them in 2018, which stays true.
- **CIA World Factbook:** the site has been retired. No row cites it.

## What remains

**300 Wikipedia-only reads.** 270 of them are library-class rows. The rest are mostly questions that cannot change.

| Topic | Left | Topic | Left |
|---|---:|---|---:|
| geography | 25 | olympics | 22 |
| superheroes | 22 | animals | 19 |
| food | 19 | music | 18 |
| christmas | 17 | history | 16 |
| science | 16 | entertainment | 16 |
| books | 15 | football | 14 |
| nba | 12 | games | 11 |
| sports | 10 | general | 9 |
| technology | 7 | art | 7 |
| language | 6 | disney | 5 |
| f1 | 4 | nhl | 4 |
| news | 3 | nfl | 2 |
| space | 1 | | |

Several official sites could not be opened from this environment:

- **Olympics:** olympics.com and its IOC document host returned 503, so all 22 Olympics rows stay Wikipedia-only, including Barcelona 1992, Antwerp 1920 and the Olympic rings.
- **Comics:** marvel.com returned 403.
- **FIFA:** fifa.com pages render empty, so the World Cup winners and the 1930 row stay as they are.
- **Others that refused or returned 403:** parliament.uk, Britannica, the Chelsea, Manchester City and Bayern sites, UNESCO, and royal.uk's Elizabeth II page.

**20 search-only reads.** Most are olympics.com or marvel.com pages, which could not be opened.

Two were kept as `searched` because the opened page does not state the whole fact:

- **Jerry West:** NBA.com says he is the only Finals MVP from a losing team, but not that 1969 was the first Finals MVP award.
- **Hamilton:** the Formula1.com page on his seventh title does not mention Schumacher.

**41 weak rows that name an unchecked source:**

- mountain heights: Everest, K2, Kilimanjaro, Fuji, Angel Falls;
- the Elizabeth Tower, Angel of the North and Humber Bridge (their official sites refused fetches);
- IUPAC element groups (the table is an image);
- the Welsh alphabet (the council PDF is an image);
- the Royal Albert Hall organ (its catalogue host is not reachable from this session);
- the 15 Rare Find panel lists from the OSF dataset.

**3 rows with only a Wikipedia source:** Ben Nevis, Yr Wyddfa and *Please Please Me*. The Eryri park pages returned 404.

**Not covered:** the 3,110 library-only rows were not part of this pass.

A full review would still need every library-only and Wikipedia-only row to carry a recorded official source before `docs/QUESTION_FACT_CHECK_<date>.md` is written and `factsCheckedOn` moves.
