# Thin quiz topics, round two: depth pack, 8 December 2026

This is the second bounded content update under the content update routine in `CLAUDE.md`, following [round one](THIN_TOPICS_2026-12-08.md). It is **not** a full-library fact check, so `factsCheckedOn` in `public/content-date.js` stays at `2026-11-27`. A test checks this.

- **Branch:** `work/thin-topics-2`, from `claude/marvel-race-continuation-ejnw29`. It is not pushed, merged or deployed.
- **Pack:** `verified-thin-topics-2026-12-08b.js`, 817 multiple-choice rows. Every id starts with `thin8b-`.
- **How the rows join the game:** through the `verified-questions.js` catalogue and the fact-check ledger (`scripts/fact-check-ledger.mjs`), in the same way as round one.
- **Tests:** `test/thin-topics-2026-12-08b.test.js`. It sets a floor of 200 choice rows for art, games, space, general, maths, history and food, and 240 for entertainment, with at least 30 rows in each of easy, medium and hard. It also checks provenance fields, four distinct options, no length giveaway, no duplicate prompts across the whole bank, and that `factsCheckedOn` has not moved.

## Counts: choice rows by level

Counts are taken with `choiceRowsForAudit()`, the same rows the depth tests count. They are listed as level 1 / 2 / 3 / 4 / 5 / 6. Easy is levels 1–2, medium 3–4 and hard 5–6.

| Topic | Before | After | Added |
|---|---|---|---|
| Art | 96 (14/17/15/17/21/12) | **205** (14/24/39/53/63/12) | 109 |
| Games | 96 (15/16/16/17/20/12) | **203** (15/27/37/53/59/12) | 107 |
| General | 98 (19/16/16/14/21/12) | **202** (19/21/27/53/70/12) | 104 |
| Space | 98 (14/19/15/15/23/12) | **224** (14/31/44/62/61/12) | 126 |
| Maths | 98 (15/17/18/13/23/12) | **212** (15/28/46/52/59/12) | 114 |
| History | 99 (13/18/16/15/25/12) | **211** (13/26/36/56/68/12) | 112 |
| Food | 99 (12/24/16/14/21/12) | **206** (12/30/37/56/59/12) | 107 |
| Entertainment | 202 (14/24/46/56/50/12) | **240** (14/24/52/70/68/12) | 38 |

By band, after the update:

| Topic | Easy | Medium | Hard |
|---|---|---|---|
| Art | 38 | 92 | 75 |
| Games | 42 | 90 | 71 |
| General | 40 | 80 | 82 |
| Space | 45 | 106 | 73 |
| Maths | 43 | 98 | 71 |
| History | 39 | 92 | 80 |
| Food | 42 | 93 | 71 |
| Entertainment | 38 | 122 | 80 |

**Where the new rows sit:**
- Every new row is on levels 2 to 5. Board Race shows the whole level-1 and level-6 pools on one twelve-question board, so new rows stay off those levels.
- No new row is marked `mayChange`. Anything that could change names its year or date in the prompt (for example "in 2024", "the 1981 wedding", "since 1952").
- Maths rows that are worked out rather than looked up carry `answerMethod: 'derived'` and a `derivation` with the working, and the evidence names the OpenStax method used. They keep `status: 'verified'`, because Grid Gambit only serves verified rows.

## Sources

Every row records its source page, the evidence quoted from it and a factual scope. Each fact was read from a page fetched on 8–9 December 2026; none came from memory. No row cites Wikipedia.

- **Art (109).** Tate art-terms pages (78 rows) for movements, techniques and artists; National Gallery painting pages (31) for individual works.
- **Games (107).** The Strong National Museum of Play: the National Toy Hall of Fame and World Video Game Hall of Fame inductee pages, covering video, board and card games with their years. Gambling games were left out, and so were shooter games (Doom, GoldenEye, Quake, Halo, Grand Theft Auto) for a family audience.
- **Space (126).** NASA Science planet, moon and mission pages (95), nasa.gov mission and history pages (23), NASA Space Place (7) and Royal Museums Greenwich (1). Counts that change (moons, missions, records) name their year.
- **General (104).** Royal Museums Greenwich stories (59) on time, the Prime Meridian, Harrison's clocks, the calendar, the solstice and equinoxes; the Royal Mint (16) on coins; the Met Office (13) on weather records and terms; the US National Park Service (9) on the Liberty Bell, Mount Rushmore and Old Faithful; and the Empire State Building's own fact pages (7).
- **Maths (114).** OpenStax *Contemporary Mathematics* (71) as the method source for worked questions, with the working shown; MacTutor History of Mathematics biographies (43) for mathematicians. There is a spread of easy arithmetic (level 2) as well as harder problems.
- **History (112).** Royal Museums Greenwich (39): the Mary Celeste, Franklin's lost expedition, the Armada Portrait, HMS Gloucester, HMS Captain, Bartholomew Roberts, the ice trade, Turner's *Battle of Trafalgar*, the 1919 eclipse, the Great Equatorial Telescope and the Merchant Navy. English Heritage site histories (35): Battle Abbey and 1066, Housesteads, Dover Castle, Whitby Abbey, Osborne, Kenilworth, Eltham Palace and Stonehenge. The US Office of the Historian's Milestones (26): the Louisiana Purchase, the Alaska Purchase, the Panama Canal, the UN, the Marshall Plan, the Berlin Airlift, NATO and the Cuban Missile Crisis. The National Park Service (6): Yellowstone, Hot Springs and Alcatraz. The US National Archives (4): the Declaration of Independence. The UK National Archives (2): Magna Carta.
- **Food (107).** The GOV.UK register of protected food names (66 rows from 45 product specifications, read from the PDF linked on each register page), Food Standards Agency guidance on GOV.UK (18: allergens, date labels, chilling, freezing, cooking, Campylobacter, raw milk, additives), NHS vitamins and minerals pages (16) and the British Nutrition Foundation (7: fibre, protein, fat).
- **Entertainment (38).** These are the broader set beyond the Oscars that was asked for: BBC history timelines (21) for television and radio from the 1930s to the 1980s; the National Theatre (5), the Royal Opera House (5) and the Tony Awards (4) for theatre and opera; and the Rock & Roll Hall of Fame (2) and Glastonbury Festival (1) for music. No existing entertainment row was removed.

## Numeric options

Where all four options are numbers in the same unit, the correct value's position was chosen so the served bank and Grid Gambit's catalogue stay balanced (`test/numeric-distractor-balance.test.js`). After the update:

- the served bank's correct-value ranks are 24.6 / 25.4 / 24.8 / 25.2%;
- Grid Gambit's 297 numeric rows are 73 / 75 / 73 / 76, so always picking one rank wins at most 25.6% (limit 28%);
- parity-unique answers are 6.3% (limit 15%), answers nearest the mean are 15.1% (limit 28%) and evenly spaced option sets are 3.9% (limit under 10%).

## Test change outside the pack

`test/question-history.test.js` drew 100 space questions and expected that to be the whole pool. Space now has more than 100 rows, so the test draws 1000 and still checks the whole pool. The behaviour it tests is unchanged.

## Re-check of existing questions in these topics

Every existing multiple-choice, true/false, number and order row in the eight topics was read against the sources above or a quick source check. **No existing answer was found to be wrong, and no existing row was changed.**

Near-duplicates that remain (not removed, so the change stays bounded):

- **Art:** the Sistine Chapel ceiling (3 rows), the *Arnolfini Portrait* (2), *Girl with a Pearl Earring* (2), *The Scream* (2), the Sagrada Família (2), *Sunflowers* (2).
- **Games:** the knight's L-shaped move (4), the bishop's diagonal move (3), Mario's job as a plumber (2). The existing Blackjack row is about a gambling game; it is left for review, and no new gambling rows were added.
- **Space:** the Great Red Spot (3), Sputnik (3), Venus as the hottest planet (3), Gagarin (2), sunlight taking about 8 minutes (2), Uranus's tilt (2), Ganymede (2), Mercury closest to the Sun (2).
- **General:** blue plus yellow paint (2), bees making honey (2).
- **Maths:** 2¹⁰ (2), 7 × 8 (3), 144 ÷ 12 (2), degrees in a right angle (2), the angle sum of a triangle (3), the sum of 1 to 20 (2), the highest common factor of 36 and 48 (2).
- **History:** Hadrian's Wall (2), the Mayflower (2), the Titanic (2), Pompeii (2), Augustus (2), Mansa Musa (2).
- **Food:** guacamole and avocado (4), paella's country (2), prunes (2 plus a true/false row), risotto rice (3), tofu (2 plus true/false), yeast making bread rise (3), raisins (2 plus true/false), pesto basil (2), borscht and beetroot (2), choux for profiteroles (2), saffron in paella (2).
- **Entertainment:** the Friends coffee shop (2), the Simpsons' home (2), Shrek's colour (2). This review did not re-fetch the oscars.org pages for the March 2026 ceremony rows; they were sourced in round one.

## Rejected or dropped

- **Blocked or missing sources, so no rows were written from them:** Britannica, the Met Museum, MoMA, Smithsonian Magazine, the Library of Congress main site, BoardGameGeek, the Royal Society of Chemistry, parliament.uk, UNESCO, Kew, the Imperial War Museum, the British Museum, the Royal Collection Trust, the Science Museum, the Eiffel Tower site, TasteAtlas, Historic Royal Palaces, the Smithsonian, BAFTA, the Postal Museum, eurovision.tv, the Royal Albert Hall and the Science and Media Museum all returned 403; BBC Good Food, the RHS, the Natural History Museum, several Met Office, RMG and English Heritage pages, Shakespeare's Globe, the Edinburgh Fringe, the Official Charts article and the Television Academy page returned 404; the CIA World Factbook has been retired; some Strong Museum slugs returned 404.
- **Near-duplicates dropped while writing:** a Met Office snow-temperature row (an existing row already asks it), a Gauss schoolboy row (kept the Gauss sum row instead), a Yellowstone "which president signed the act" row (an existing row asks it; replaced by the Hayden Expedition row), a second Dunlop cheese row on its year, and banknote and bank-holiday rows that existing rows already cover.
- **Left out for a family audience:** shooter video games and gambling games.
- **Not used because the source was ambiguous:** the Beatles' first US number one (the Rock Hall caption could not be tied to one song), and protected-name pages that were rejected applications, except Dundee Cake, where the rejection itself is the fact.
- **Rejected applications noted, not asked:** the Wiltshire Cured Ham application was rejected; no row claims it is protected.
