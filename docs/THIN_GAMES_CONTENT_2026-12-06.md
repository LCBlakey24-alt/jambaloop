# Thin games content batch, 6 December 2026

Branch `work/thin-games`, based on `claude/marvel-race-continuation-ejnw29`. This content review covers only three games. It does **not** move `factsCheckedOn` in `public/content-date.js`, and this is not a full-library fact check. Nothing here has been pushed, merged or deployed.

## Counts

Counts come from `node scripts/content-inventory.mjs`.

| Bank | Before | After |
|---|---|---|
| More or Less comparisons (Easy / Medium / Hard) | 65 (26 / 20 / 19) | **308 (102 / 103 / 103)** |
| Rare Find room sets (Easy / Medium / Hard) | 78 (31 / 20 / 27) | **114 (45 / 35 / 34)** |
| Rare Find research panel categories (Easy / Medium / Hard) | 15 (11 / 4 / 0) | **77 (40 / 25 / 12)** |
| Don't Look! decks / words | 9 / 324 | **14 / 516** |

## More or Less (`more-less-depth-2026-12-06.js`)

There are 243 new comparisons, and each row records its source, evidence, topic and `reviewedOn`.

- **Arithmetic rows:** these are marked `status: 'derived'` and record a `derivation`.
- **Answers that depend on a year:** the prompt names the year and the row carries `yearNamed` (World Cup 2026, Paris 2024, 2026 bank holidays). I did not use as-of dates later than the last full check.
- **Tier selection:** strict tier selection is unchanged. A test confirms that Easy never serves level 3 or above, even after every row has been seen.

Sources, by area:

- **Space and science:** NASA planetary, Sun and Apollo 11 pages; NIST (atomic numbers, speed of light); NASA Glenn (speed of sound); BIPM SI brochure; Smithsonian; the National Zoo.
- **Measures and law:** legislation.gov.uk (Weights and Measures Act, Schedule 1); NIST Handbook 44; Royal Mint coin specifications.
- **UK and government:** ONS mid-2022 and mid-2024 population estimates; OS county tops; Lake District National Park; Highway Code; GOV.UK bank holidays; Senedd; parliament.uk; house.gov; senate.gov; NHS.
- **Sport:** World Rugby, IFAB, MCC, RFL, WPBSA, FIDE, NBA, World Athletics, World Triathlon, FIVB, netball.sport, IIHF, Premier League and EFL.
- **History and places:** English Heritage; Museum of London; The National Archives; Royal Museums Greenwich; royal.uk; The Shard; Tour Eiffel; NPS (Statue of Liberty); Cambridge Dictionary.

## Rare Find

### Research panel (`rare-panel-data.json`)

There are 62 new categories from the Banks & Connell UK category production norms (OSF jgcu6, CC BY 4.0, 20 participants per category).

- **Counts:** every count is the verbatim `prod.freq` value. A script re-checked all 2,274 entries against the source CSV and also against `prod.freq.percent` × 20. The CSV's SHA-256 matches the hash in `docs/RARE_FIND_PANEL.md`.
- **Edits:** entries were only removed, never invented or re-weighted. The removed entries were wrong answers, brand names, off-category answers or entries that are unsuitable for families.
- **Excluded categories:** alcohol, drugs, crime, illness, weapons, religion, politics, and negative emotions or qualities.
- **Hard tier:** the panel now has a real Hard tier of 12 categories. Before this batch it had none, and Hard panel rooms were refused.

### Room sets (`rare-find-depth-2026-12-06.js`)

There are 36 new finite published lists. Each set records its evidence, factual scope, aliases and at least three near misses, which never score. I opened every source on 6 December 2026.

- **UK:** GOV.UK (Highway Code, bank holidays, Crown Dependencies); Bank of England; Royal Mint; royal.uk (Union Flag, Henry VIII); National Parks UK; Lake District National Park (16 lakes, ten highest fells); OS county tops.
- **Science and health:** NASA (Moon phases, Galilean moons); BGS; Met Office (cloud genera); British Heart Foundation; NHS (blood groups, vitamins).
- **Nature, music and sport:** Woodland Trust native trees; Philharmonia; MCC Laws 32–40; Six Nations; Wizarding World.
- **World:** UN Security Council.
- **No outside source:** four arithmetic sets (square numbers, cube numbers, primes from 10 to 30, triangles by angle) are marked `derived`.

## Don't Look! (`dont-look-depth-2026-12-06.js`)

- **New decks:** five original decks of 36 words each: Weather and nature, Science, Music, Film and TV, and Transport. Film and TV uses genres and screen ideas only, with no titles.
- **Top-ups:** Animals, Jobs and Places gain four words each.
- **Duplicates:** no word repeats across decks, even after case and punctuation are folded.
- **Actions round:** the mimeable deck list for the actions-only round is unchanged.

## Tests

- **New test files:**
  - `test/more-less-depth.test.js` checks per-tier floors, sources, uniqueness, an answer key and strict Easy selection.
  - `test/rare-find-panel-depth.test.js` checks panel depth, measured-count bounds, excluded categories and Hard selection.
  - `test/rare-find-depth.test.js` checks room floors, sources or derivations, aliases, near misses, duplicates and strict Easy selection.
  - `test/dont-look-depth.test.js` checks deck count, deck size and cross-deck duplicates.
- **Updated tests:**
  - `play-controls`, `play-controls-http` and `rare-find-hard` previously asserted that the panel had no Hard tier. They now expect a Hard panel room to open.
  - `family-replay-expansion` now allows decks that have no family-replay additions.
  - `elevenlabs-batch` now measures voice coverage only on rows dated before 6 December.

## What could not be done honestly

- **Rare Find room sets reached 114, not the 200 target.** Many candidate lists (London Underground lines, Nordic countries, the Seven Wonders, G7, Scottish cities, Paralympic colours, netball positions, dance styles, Tudor monarchs, the peerage) had sources that returned 403 or 404 to automated checks, or pages that did not state the list. I left them out rather than cite unchecked pages. I found no published UK survey with answer frequencies other than the Banks & Connell norms, so no survey figures were added anywhere.
- **No voiceover for the new More or Less rows.** The 243 new prompts have no presenter recordings, and only two happen to match existing clips. I did not record any audio or spend credits.
- **Some sources block automated fetches.** parliament.uk, smithsonianmag.com, toureiffel.paris and olympics.com return 403 or time out to scripted checks, but they exist and were read where possible. The un.org Security Council page is rendered by script; its permanent-member list was confirmed through a search snippet of that page. The EPA Great Lakes page currently shows an unexpected fifth-lake name, so I did not add a Great Lakes set.
- **The Lake District 16-lake list is the park authority's own selection.** It includes Brotherswater and omits Elterwater; Elterwater is recorded as a near miss for the host to judge.
