# Thin quiz topics: depth pack, 8 December 2026

This is a bounded content update under the content update routine in `CLAUDE.md`. It is **not** a full-library fact check, so `factsCheckedOn` in `public/content-date.js` stays at `2026-11-27`. A test checks this.

- **Branch:** `work/thin-topics`. It is not pushed, merged or deployed.
- **Pack:** `verified-thin-topics-2026-12-08.js`, 536 multiple-choice rows. Every id starts with `thin8-`.
- **How the rows join the game:** through the `verified-questions.js` catalogue and the fact-check ledger (`scripts/fact-check-ledger.mjs`).
- **Tests:** `test/thin-topics-2026-12-08.test.js`. It sets a floor of 200 choice rows for each topic below, with at least 30 rows in each of easy, medium and hard.

## Counts: choice rows by level

Counts are taken with `choiceRowsForAudit()`, the same rows the depth tests count. They are listed as level 1 / 2 / 3 / 4 / 5 / 6.

| Topic | Before | After | Added |
|---|---|---|---|
| Christmas | 91 (16/14/12/18/19/12) | **200** (18/23/35/56/56/12) | 109 |
| Entertainment | 94 (14/18/18/13/19/12) | **202** (14/24/46/56/50/12) | 108 |
| Language | 94 (12/18/19/13/22/10) | **200** (12/24/37/48/69/10) | 106 |
| Technology | 94 (14/17/12/18/21/12) | **201** (14/22/30/59/64/12) | 107 |
| News | 96 (9/21/14/16/19/17) | **202** (9/26/36/59/55/17) | 106 |
| Art | 96 | 96 | not reached |
| Games | 96 | 96 | not reached |

**Where the new rows sit:**
- New rows use levels 2 to 5. The only exceptions are two Christmas rows at level 1.
- Board Race needs its level-1 and level-6 pools to fit on one 12-question board, so new rows stay off those levels.
- News already had 17 level-6 rows, so its new rows stay off levels 1 and 6. `choice-depth-1` already skips news for the same reason.

**What the new rows avoid:**
- No new row is marked `mayChange`.
- Every time-sensitive prompt names its year. For example, the Met Office "last widespread white Christmas" row says "before Christmas 2026", and the UK winter solstice row says "in 2026".
- Where every option is a number, the correct answer was placed so that the rank-balance test still passes.

## Sources

Every row records its source page, the evidence quoted from it, and a factual scope. Each fact was read from a page fetched on 8 December 2026; none came from memory. No row uses Wikipedia.

**Christmas.** Sources for this topic:
- HISTORY: Christmas history, Christmas trees, worldwide traditions, carols, The Nutcracker, A Charlie Brown Christmas.
- King's College Cambridge: Nine Lessons and Carols.
- Hymnary.org: carol texts.
- Project Gutenberg: *A Christmas Carol*, *The Gift of the Magi* and *A Visit from St. Nicholas*.
- Met Office: white Christmas records.
- Royal Museums Greenwich: the solstice.
- Woodland Trust and RSPB.
- Alaska Department of Fish and Game, and the US National Park Service: reindeer and caribou.
- Merriam-Webster definitions.
- Smithsonian Magazine.
- Visit Iceland.
- Catholic Culture: Las Posadas.
- Philstar: Simbang Gabi.
- Nuremberg Christkindlesmarkt.
- Library of Congress blog: the National Recording Registry.
- Oscars.org: the 1948 ceremony.
- Texas Public Radio: the Grinch.
- The Children's Society: Christingle.
- Trinity College Dublin: *Messiah*.

**Entertainment.** The Academy Awards ceremony pages on oscars.org cover 18 ceremonies between 1940 and 2026, including the 98th ceremony on 15 March 2026.

**Language.** Merriam-Webster sources:
- Word History articles on Dutch, Nahuatl, Russian, Japanese, Arabic and Yiddish borrowings.
- Articles on Latin abbreviations, words that changed meaning, military slang, false etymologies, Halloween words, "o'clock", "beeline", words from "mother" and "sanguine".
- Dictionary etymologies for 27 words, such as quarantine, muscle, candidate and pedigree.

**Technology.** The Computer History Museum's timeline pages for 19 years: 1946, 1951, 1964, 1969, 1973, 1975 to 1977, 1981, 1984, 1985, 1990, 1991, 1993, 1995, 1998, 2001, 2004 and 2007.

**News.** HISTORY's "This Day in History" pages for every year from 2004 to 2022. Murders, shootings, terror attacks and other mass-casualty events were left out for a family audience.

## Re-check of existing questions in these topics

No existing answer was found to be wrong, and no existing row was changed.

**Christmas.**
- Every existing answer still agrees with the sources above.
- The Advent calendar numeric row already had its corrected distractors (28/30/31).
- Two near-duplicate pairs remain:
  - "Who composed the music for The Nutcracker" appears twice.
  - The reindeer count in "A Visit from St. Nicholas" is asked twice, once under each title of the poem.

**Language.**
- The existing true/false row "English borrowed the word 'mammoth' from Dutch" (true) matches Merriam-Webster's dictionary etymology, which gives Dutch *mammut* from Russian. A draft row saying English took "mammoth" from Russian was dropped, because the two would contradict each other.
- Near-duplicates remain:
  - the plural of "mouse" (three rows);
  - "kindergarten" (two);
  - palindrome "Level" (two);
  - onomatopoeia (two);
  - the spelling of "necessary" (two);
  - antonym (two).

**Technology.**
- No errors were found.
- Near-duplicates remain:
  - what PDF stands for (three);
  - bits in a byte (three);
  - what CPU stands for (three);
  - "www" (two);
  - who invented the Web (three);
  - what RAM stands for (two).

**Entertainment.** No errors were found on a read-through.

**News.**
- The 2022 to 2025 rows were scanned, and no conflict was found with the sources used here.
- This review did not verify the 2026 rows: Andy Burnham as Prime Minister, the 2026 World Cup, the 2026 Grammys, the 2026 Mercury Prize and the King's Speech. They need a separate check.

## Rejected or dropped

These items were considered and left out:
- St Francis's living nativity: the source dates conflict.
- The claim that the 1752 calendar change created the "12 days".
- Victorian postmen nicknamed "robins": the source could not be fetched, and the story is partly legend.
- The Polar Express Caldecott Medal: the ALA page did not list it.
- Twelfth Night cake and mince-pie history: English Heritage blocks automated fetching.
- Dresden Striezelmarkt: the site returned a 503 error.
- Eurovision facts: eurovision.tv returned a 403 error.
- The oscars.org page for the 2025 ceremony: it showed data from the 98th ceremony under the wrong label.
- *20 Days in Mariupol*: sensitive for a party quiz.
- The "mammoth from Russian" draft: see above.
- A "spit and polish" detail about shoes: the source credits officers' cleaning in general, not shoes. The row was rewritten.
- Not dropped, but adjusted: the Ken Jennings, Thai cave and 2008 electoral vote rows had their distractors changed to keep the rank balance.
- Usain Bolt's 9.58 seconds: a sport row already asks this.
- James Webb's launch day: a space row already gives the launch year.
- Several HISTORY items about tragedies, such as Grenfell Tower and MH370.
- nobelprize.org: blocks automated fetching.
- The Guardian: cannot be fetched.

## Still to do

- Art and Games are still at 96 choice rows each and were not reached in this pack.
- Entertainment is now heavy on Oscars questions. A later pack should add television, music and theatre.
