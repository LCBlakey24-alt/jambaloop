# Time-sensitive question re-check — 1 December 2026

## Scope

This is a **bounded re-check of questions whose answers can change over time**, across the shared trivia bank, So Close / Way Off measurements, More or Less comparisons and Rare Find sets. It also fills the last thin trivia cell (World News true/false, hard). It is **not** a full library review: `factsCheckedOn` in `public/content-date.js` stays at 27 November 2026, and no update label was changed.

Summary:

| | Count |
| --- | ---: |
| Live rows scanned (all selectors, all topics including specialist and Christmas) | 4,299 |
| Keyword candidates triaged by hand | 954 |
| Undated time-sensitive rows re-checked and registered with `mayChange`/`asOf` 2026-12-01 | 59 |
| … of which an official or primary page was read today | 11 |
| … of which current reporting was read today | 13 |
| … of which no event since the last check could change the answer (no page re-read) | 35 |
| Self-dated rows spot-checked against 2026 events | 3 |
| Answers corrected | 1 |
| Prompts reworded | 0 |
| Older `mayChange` rows given the as-of date of their own source check | 32 |
| Rows left unverifiable | 0 (35 "standing" rows were not re-read; see the limits below) |
| World News true/false, hard (grades 5–6) | 3 → **13** |

## Scan method

1. **Assemble the live banks.** Every row the real selectors can serve: `makeQuestions()` for every topic × choice/true-false/estimate/order at all grades (including the eight specialist packs and Christmas), the two curated editions, Board Race expert rows, `soCloseBank`, `comparisons` and `rareFindBank`/`panelBank` — 4,299 rows before this batch’s additions.
2. **Broad keyword pass.** Records and superlatives (most, largest, tallest, fastest, record), current holders (current, reigning, who is, holds, still, latest, newest), counts (how many countries/states/teams/titles/medals, members), population and economic words, and winners. 446 matches, 91 of them already naming a year or "as of".
3. **Change-prone topic pass.** Venues and home grounds, capacities, organisations (EU, UN, NATO, euro, Premier League), awards and championships, rules and limits, coins and prices, technology products, "lives/alive/exist". 508 further undated matches.
4. **Manual triage** of the 954 candidates into: time-sensitive and undated (registered below); already dated by year, season or "as of"; or stable (geography, biology, physics, retired players' completed careers, past events, fictional facts, rules with no live dispute). Natural superlatives such as the largest ocean or fastest land animal were judged stable.
5. **Structured `mayChange` records.** All 872 structured records were read for their `mayChange`/`asOf` fields: 155 are flagged, 123 already carry an `asOf` from the 29–30 November batches, and 32 had none.
6. **Re-check each registered row against 2026 events** (World Cup, Champions League, Stanley Cup, Winter Olympics, Super Bowl LX, the 2026 Formula 1 season) and official pages where available.

### Why no prompt was reworded

A question's history id is a hash of its prompt text (`public/question-history.js`; the server uses `triviaFactId`, which falls back to the same hash). Rewording a prompt to add a year would give it a new id and reissue it to players who had already seen it. The array rows have no scope or as-of field to carry a year instead. So every undated time-sensitive row is registered in `time-sensitive-recheck-2026-12-01.js` with `mayChange: true` and `asOf: '2026-12-01'`, the date its answer was confirmed. The new test fails if any registered row's live answer changes without a re-check.

## Correction

| Question | Old answer | New answer | Reason | Source |
| --- | --- | --- | --- | --- |
| Order these teams by Formula 1 constructors’ titles won, most first. (`thin-c-f1-constructors-title-count`) | Ferrari > McLaren > Williams > Mercedes | Ferrari > McLaren > Williams > **Red Bull Racing** | Mercedes clinched its ninth title at the São Paulo Grand Prix on 8 November 2026, tying Williams on nine, so the old order had no single answer. The record was already wrong when added on 30 November, because its source page still gave Mercedes eight. Red Bull Racing has six (2010–13, 2022, 2023). The prompt and id are unchanged; the record keeps `asOf: 2026-11-30`, which is also true of the new order. | [Formula 1](https://www.formula1.com/en/latest/article/rivals-congratulate-mercedes-on-2026-constructors-championship-after-sao-paulo-gp.5mQ3BkVs5HLP8LE8PduoWY) (Ferrari 16, McLaren 10, Mercedes 9 "joint with Williams") |

The single-choice question "Which team has won the most constructors’ championships?" (Ferrari) is still correct.

## Self-dated rows spot-checked against 2026 events

| Question | Answer | Verdict | Source |
| --- | --- | --- | --- |
| As of 2026, the New England Patriots and Pittsburgh Steelers share the record of six Super Bowl wins. | True | Confirmed: Seattle beat New England 29–13 in Super Bowl LX (8 February 2026) | [ESPN](https://africa.espn.com/nfl/story/_/id/47822193/2026-super-bowl-lx-patriots-seahawks-live-highlights-results) |
| Which country had won the most men’s Rugby World Cups by 2023? | South Africa | Confirmed; dated, and the next tournament is 2027 | — |
| Order these teams by Formula 1 constructors’ titles won, most first. | — | **Corrected** (above) | — |

The remaining dated candidates name a completed event or a season, so their answers cannot change. Rows added on 29–30 November with their own `asOf` were checked by those batches and were not re-fetched, except where a 2026 event touched them (the Formula 1 order above).

## Time-sensitive rows re-checked

Every row below was confirmed on 1 December 2026. "Standing" means no event since the previous check could have changed the answer (for example, no Summer Olympics since Paris 2024, no new US state), and no page was re-read today; no source is claimed for those.

### Records and title counts

| Bank | Question | Answer | Method | Note | Source |
| --- | --- | --- | --- | --- | --- |
| trivia | Which country has won the most men’s World Cups? | Brazil | fetched | Spain beat Argentina in the 19 July 2026 final (Spain’s second title). Brazil keep five; Germany and Italy four. | [link](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| trivia | Brazil have won the men’s World Cup five times. | true | fetched | Unchanged by the 2026 tournament, won by Spain. Next change possible at the 2030 World Cup. | [link](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| trivia | Which is the only country to have played at every men’s World Cup? | Brazil | searched | Brazil played at the 2026 finals, their 23rd appearance; no other country has played at every edition. | [link](https://www.beinsports.com/en-us/soccer/fifa-world-cup-2026/articles/national-teams-with-the-most-fifa-world-cup-appearances-2026-05-05) |
| trivia | Which club has won the European Cup / Champions League the most times? | Real Madrid | fetched | Paris Saint-Germain won the 30 May 2026 final, so Real Madrid’s record 15 titles stand. | [link](https://www.uefa.com/uefachampionsleague/news/02a5-20c02e59f219-15e92acdc717-1000/) |
| trivia | Which team has won the most Stanley Cups? | Montreal Canadiens | fetched | Carolina won the 2026 Cup (their second). Montreal keep 24. | [link](https://www.nhl.com/news/carolina-hurricanes-win-2026-stanley-cup-final) |
| trivia | The Montreal Canadiens have won more Stanley Cups than any other team. | true | fetched | Unchanged by Carolina’s 2026 title. | [link](https://www.nhl.com/news/carolina-hurricanes-win-2026-stanley-cup-final) |
| trivia | Which country has won the most Olympic gold medals in men’s ice hockey? | Canada | fetched | The United States beat Canada in the 2026 final, its third gold; Canada keep nine and the lead. | [link](https://www.nhl.com/news/topic/olympics/united-states-canada-2026-olympics-gold-medal-game-recap-february-22-2026) |
| trivia | Which country has won the most Winter Olympic medals overall? | Norway | searched | Norway also topped the 2026 table (41 medals), extending its all-time lead. | [link](https://www.euronews.com/2026/02/23/norway-tops-the-medals-count-as-milan-cortina-olympics-close-in-verona-arena) |
| trivia | Which swimmer has won the most Olympic medals of all time? | Michael Phelps | standing | 28 medals. No Summer Games since Paris 2024; next possible change Los Angeles 2028. | — |
| trivia | Which British cyclist has won the most Olympic gold medals? | Jason Kenny | standing | Seven golds. No Summer Games since Paris 2024; next possible change Los Angeles 2028. | — |
| trivia | What is Usain Bolt’s 100 metres world record time? | 9.58 seconds | searched | World Athletics still lists 9.58 (Berlin, 16 August 2009); 2026 reports found no ratified faster time. | [link](https://worldathletics.org/records/by-discipline/sprints/100-metres/all/men) |
| trivia | Usain Bolt holds the men’s 100 metres world record. | true | searched | As above. | [link](https://worldathletics.org/records/by-discipline/sprints/100-metres/all/men) |
| trivia | Who is the NFL’s all-time leading rusher? | Emmitt Smith | searched | 18,355 yards; the nearest active player was below 13,000 after the 2025 season. | [link](https://www.pro-football-reference.com/leaders/rush_yds_career.htm) |
| trivia | Jerry Rice holds the NFL record for career receiving yards. | true | standing | 22,895 yards; no active player is within reach in a single season. | — |
| trivia | Which quarterback has won the most Super Bowls? | Tom Brady | searched | Seven, retired 2023. Super Bowl LX (February 2026) went to Seattle; no active quarterback is close. | [link](https://africa.espn.com/nfl/story/_/id/47822193/2026-super-bowl-lx-patriots-seahawks-live-highlights-results) |
| trivia | Which team has won the most constructors’ championships? | Ferrari | fetched | Formula 1, after Mercedes’ 2026 title: Ferrari 16, McLaren 10, Williams and Mercedes 9. | [link](https://www.formula1.com/en/latest/article/rivals-congratulate-mercedes-on-2026-constructors-championship-after-sao-paulo-gp.5mQ3BkVs5HLP8LE8PduoWY) |
| trivia | Which language has the most native speakers in the world? | Mandarin Chinese | searched | Mandarin leads first-language counts by several hundred million speakers. | [link](https://www.britannica.com/topic/languages-by-number-of-native-speakers-2228882) |
| trivia | How many times has a Band Aid recording of “Do They Know It’s Christmas?” been the UK Christmas number one? | 3 times | standing | 1984, 1989 and 2004. The 2026 Christmas number one is announced on 26 December 2026; re-check then. | — |

### Current holders and present-tense facts

| Bank | Question | Answer | Method | Note | Source |
| --- | --- | --- | --- | --- | --- |
| trivia | In which year did the Toronto Maple Leafs last win the Stanley Cup? | 1967 | fetched | Toronto did not win in 2026 (Carolina beat Vegas), so 1967 remains their last title. Changes when Toronto next wins. | [link](https://www.nhl.com/news/carolina-hurricanes-win-2026-stanley-cup-final) |
| trivia | Fernando Alonso has won three world titles. | false | fetched | Kimi Antonelli won the 2026 drivers’ title; Alonso still has two (2005, 2006). | [link](https://www.aljazeera.com/sports/2026/11/9/lando-norris-wins-sao-palo-grand-prix-but-mercedes-seal-constructors-title) |
| trivia | Which sport’s World Championship is played at the Crucible Theatre in Sheffield? | Snooker | searched | March 2026 deal keeps the event at the Crucible until at least 2045; it may move temporarily during refurbishment after 2028. | [link](https://www.skysports.com/more-sports/snooker/news/29877/13523797/snooker-world-championship-to-stay-at-sheffields-crucible-theatre-until-2045-with-venue-set-to-benefit-from-a-major-refurbishment) |
| trivia | Put these Summer Olympics host cities in order of their most recent Games, earliest first. | London > Rio de Janeiro > Tokyo > Paris | standing | 2012, 2016, 2020 (held 2021) and 2024. None of the four is due to host again before Los Angeles 2028 or Brisbane 2032. | — |
| trivia | The International Space Station travels around Earth. | true | searched | Still in orbit; NASA plans to deorbit it at the end of 2030. Retire this row then. | [link](https://www.gao.gov/assets/gao-26-107805.pdf) |

### Counts of states, members and teams

| Bank | Question | Answer | Method | Note | Source |
| --- | --- | --- | --- | --- | --- |
| trivia | How many states make up the United States? | 50 | standing | Unchanged since 1959. | — |
| trivia | How many US states are there? | 50 states | standing | Unchanged since 1959. | — |
| soclose | How many states make up the United States of America? | 50 states | standing | Unchanged since 1959. | — |
| trivia | How many countries make up the United Kingdom? | 4 countries | standing | England, Scotland, Wales and Northern Ireland. | — |
| trivia | How many states does Australia have, not counting its territories? | 6 states | standing | Six states; territories excluded by the prompt. | — |
| trivia | How many provinces does Canada have, excluding its territories? | 10 provinces | standing | Ten provinces and three territories. | — |
| rare | Name one of Canada’s ten provinces. The three territories do not count. | Ontario, Quebec, Nova Scotia, New Brunswick, … | standing | Ten provinces and three territories. | — |
| trivia | How many federal states (Länder) does Germany have? | 16 states | standing | Sixteen Länder since 1990. | — |
| trivia | Order these countries by their number of states or cantons, fewest first. | Australia > Germany > Switzerland > United St… | standing | 6, 16, 26 and 50. | — |
| trivia | How many teams are in the NFL? | 32 | standing | 32 teams since 2002; none added for 2026. | — |
| trivia | The NFL has 30 teams. | false | standing | 32 teams. | — |
| trivia | The Premier League is made up of 20 clubs. | true | standing | 20 clubs in 2026–27; the 2026–27 rule changes reported by clubs do not alter league size. | [link](https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know) |
| trivia | How many clubs play in the Premier League each season? | 20 clubs | standing | As above. | [link](https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know) |
| rare | Name one of the eight member universities of the Ivy League athletic conference. | Brown, Columbia, Cornell, Dartmouth, Harvard,… | standing | Eight members since the conference was formed in 1954. | — |

### Current venues and capacities

| Bank | Question | Answer | Method | Note | Source |
| --- | --- | --- | --- | --- | --- |
| trivia | Which club plays its home matches at the Etihad Stadium? | Manchester City | standing | No move announced. | — |
| trivia | Which London club plays its home matches at Selhurst Park? | Crystal Palace | standing | No move announced. | — |
| trivia | Which club plays its home games at Anfield? | Liverpool | standing | No move announced. | — |
| trivia | Which English club is nicknamed “the Magpies” and plays at St James’ Park? | Newcastle United | standing | Still the home ground in 2026–27. | — |
| trivia | Camp Nou is the home stadium of which club? | Barcelona | searched | Barcelona returned to the rebuilt Spotify Camp Nou on 22 November 2025 after playing at Montjuïc. | [link](https://www.fcbarcelona.com/en/news/4407322/fc-barcelona-4-0-athletic-club-triumphant-return) |
| trivia | Stamford Bridge is the home ground of which club? | Chelsea | standing | No move announced. | — |
| trivia | Which club plays its home games at the Allianz Arena in Munich? | Bayern Munich | standing | No move announced. | — |
| trivia | Which club plays its home games at Old Trafford? | Manchester United | standing | A new stadium is planned but not yet in use. | — |
| trivia | Which NBA team plays its home games at Madison Square Garden? | New York Knicks | standing | No move announced. | — |
| trivia | Which NHL team plays its home games at Madison Square Garden? | New York Rangers | standing | No move announced. | — |
| trivia | Which NFL team plays its home games at Lambeau Field? | Green Bay Packers | standing | No move announced. | — |
| trivia | Which team plays its home games at Lambeau Field? | Green Bay Packers | standing | No move announced. | — |
| trivia | Which team plays its home games at Arrowhead Stadium? | Kansas City Chiefs | searched | True through the 2030 season. The Chiefs plan to move to a new stadium in Kansas in 2031; retire or reword this row then. | [link](https://www.nfl.com/news/chiefs-renderings-new-kansas-stadium-open-2031) |
| trivia | What is the popular name of the stadium that is home to Boca Juniors in Buenos Aires? | La Bombonera | standing | No move announced. | — |
| trivia | What is the capacity of Wembley Stadium? | 90000 seats | standing | Published capacity 90,000; no change announced. | — |
| soclose | What is the capacity of Wembley Stadium, to the nearest thousand? | 90000 seats | standing | As above. | — |

### Current rules, guidance and specifications

| Bank | Question | Answer | Method | Note | Source |
| --- | --- | --- | --- | --- | --- |
| trivia | How much does a current UK £2 coin weigh, in grams? | 12 grams | searched | The Royal Mint lists 12.0 g and 28.4 mm. | [link](https://royalmint.com/discover/uk-coins/coin-design-and-specifications/two-pound-coin) |
| trivia | What is the most salt, in grams, the NHS says adults should eat in a day? | 6 grams | fetched | NHS: no more than 6 g a day for adults. | [link](https://www.nhs.uk/live-well/eat-well/food-types/salt-in-your-diet/) |
| soclose | What is the national speed limit for a car that is not towing on a UK motorway, in miles per hour? | 70 mph | fetched | GOV.UK: 70 mph for cars on motorways. | [link](https://www.gov.uk/speed-limits) |
| trivia | What is the minimum race distance, in kilometres, of most Grands Prix (not Monaco)? | 305 km | searched | Correct for 2026 (FIA 2026 Sporting Regulations). Reported to fall to 290 km from 2027: needs rewording or retiring before the 2027 season. | [link](https://www.tsn.ca/motorsports/formula-1/article/f1-races-to-be-15-km-shorter-from-2027-after-fia-agrees-reduction-n1-49999414) |
| trivia | Pluto is officially classed as a dwarf planet. | true | standing | IAU classification since 2006; unchanged. | — |

### Population

| Bank | Question | Answer | Method | Note | Source |
| --- | --- | --- | --- | --- | --- |
| trivia | Order the four countries of the UK by population, smallest first. | Northern Ireland > Wales > Scotland > England | standing | The gaps between the four nations are over a million people; the order cannot change between annual estimates. | — |

## Rows that will go out of date (action needed later)

These are correct today but have a known expiry. They are registered with `asOf: 2026-12-01`; their wording needs a year, or they need retiring, at the stated time. A reworded prompt gets a new history id, so that should be a deliberate content update.

| Question | Expires | Why |
| --- | --- | --- |
| What is the minimum race distance, in kilometres, of most Grands Prix (not Monaco)? (305 km) | **Before the 2027 F1 season (March 2027)** | Reported to fall to 290 km from 2027 ([TSN](https://www.tsn.ca/motorsports/formula-1/article/f1-races-to-be-15-km-shorter-from-2027-after-fia-agrees-reduction-n1-49999414)). The FIA 2027 regulations were not read, so this is not yet confirmed from the primary text. |
| How many times has a Band Aid recording … been the UK Christmas number one? (3) | 26 December 2026 | The 2026 Christmas number one is announced then. |
| Which team plays its home games at Arrowhead Stadium? | 2031 season | The Chiefs plan to move to a new stadium in Kansas ([NFL](https://www.nfl.com/news/chiefs-renderings-new-kansas-stadium-open-2031)). |
| The International Space Station travels around Earth. | End of 2030 | NASA plans to deorbit the station ([GAO, June 2026](https://www.gao.gov/assets/gao-26-107805.pdf)). |
| Which sport’s World Championship is played at the Crucible Theatre in Sheffield? | Possibly 2029 | The event may move temporarily during the refurbishment that follows the 2028 championship ([Sky Sports](https://www.skysports.com/more-sports/snooker/news/29877/13523797/snooker-world-championship-to-stay-at-sheffields-crucible-theatre-until-2045-with-venue-set-to-benefit-from-a-major-refurbishment)). |
| Records held by Phelps and Kenny; Brazil’s five World Cups; most-recent Summer Games order | Los Angeles 2028; World Cup 2030 | Next events that could change them. |

## Older `mayChange` rows given an as-of date

32 structured records were flagged `mayChange: true` without an `asOf`: 30 board- and card-game rule rows (CATAN, UNO, Othello, FIDE chess, Jenga, Connect 4, Monopoly, Risk, Scrabble, Battleship, draughts, poker and others), the ICAO spelling alphabet and decathlon Rare Find sets, and the USGS freshwater-in-ice share. They describe a named edition or ruleset, so the date their own source was checked (29 November 2026; 28 November for the USGS row) is recorded as their as-of date in `editionDated`. They were **not** re-fetched on 1 December.

## What could not be verified from a primary page today

No registered answer was found wrong or left unresolved. The limits of the evidence are:

- The 35 "standing" rows were not re-read. They depend on no 2026 event (state and province counts, league sizes, home grounds with no announced move, Summer Olympic records).
- The 2026 drivers’ title (Kimi Antonelli), used to confirm that Fernando Alonso still has two titles, comes from Al Jazeera’s race report, not the Formula 1 results page.
- The 100 m record was confirmed from the World Athletics record listing as returned in search results and 2026 reporting; the World Athletics page itself returned only navigation when fetched.
- The Mandarin native-speaker ranking was confirmed from Britannica as returned in search results; Ethnologue was not read.
- The five-substitute rule question names "since the 2022–23 season" and was left as dated. The Premier League’s 2026–27 rule changes reported by clubs do not mention substitutes, but the league’s own handbook was not read.

## World News true/false, hard: 3 → 13

`verified-news-boolean-2026-12-01.js` adds ten source-reviewed statements at grades 5–6, five true and five false. Each names the year of a completed event, so `mayChange` is false. They join the reviewed-format route in `questions.js`, so they reach every true/false draw, Board Race tiers and the source lookup (`verifiedSourceFor`).

| Id | Statement | Answer | Grade | Source |
| --- | --- | --- | ---: | --- |
| news-dec1-world-cup-2026-final-shootout | The 2026 men’s FIFA World Cup final was decided by a penalty shoot-out. | False | 5 | [FIFA](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| news-dec1-ucl-2026-final-arsenal | Arsenal won the 2026 UEFA Champions League final in Budapest. | False | 5 | [UEFA](https://www.uefa.com/uefachampionsleague/news/02a5-20c02e59f219-15e92acdc717-1000/) |
| news-dec1-stanley-cup-2026-carolina | The Carolina Hurricanes won the 2026 Stanley Cup. | True | 5 | [NHL.com](https://www.nhl.com/news/carolina-hurricanes-win-2026-stanley-cup-final) |
| news-dec1-olympic-hockey-2026-canada | At the 2026 Winter Olympics, Canada beat the United States in the men’s ice hockey final. | False | 5 | [NHL.com](https://www.nhl.com/news/topic/olympics/united-states-canada-2026-olympics-gold-medal-game-recap-february-22-2026) |
| news-dec1-mercedes-2026-constructors-brazil | Mercedes clinched the 2026 Formula 1 constructors’ title at the São Paulo Grand Prix. | True | 6 | [Al Jazeera](https://www.aljazeera.com/sports/2026/11/9/lando-norris-wins-sao-palo-grand-prix-but-mercedes-seal-constructors-title) |
| news-dec1-leo-xiv-first-us-pope | Pope Leo XIV, elected in 2025, is the first pope from the United States. | True | 5 | [Vatican](https://www.vatican.va/content/leo-xiv/en/biography/documents/biografia_leone-xiv.html) |
| news-dec1-merz-first-ballot-2025 | In May 2025, Friedrich Merz was elected German chancellor at the Bundestag’s first vote. | False | 6 | [Al Jazeera](https://www.aljazeera.com/news/2025/5/6/merz-fails-to-be-elected-germanys-chancellor-in-first-parliament-vote) |
| news-dec1-eurovision-2025-austria | Austria won the 2025 Eurovision Song Contest. | True | 5 | [EBU](https://www.ebu.ch/news/2025/05/eurovision-song-contest-winner) |
| news-dec1-super-bowl-lx-patriots | The New England Patriots won Super Bowl LX in February 2026. | False | 5 | [ESPN](https://africa.espn.com/nfl/story/_/id/47822193/2026-super-bowl-lx-patriots-seahawks-live-highlights-results) |
| news-dec1-norway-2026-medal-table | Norway topped the medal table at the 2026 Winter Olympics. | True | 5 | [Euronews](https://www.euronews.com/2026/02/23/norway-tops-the-medals-count-as-milan-cortina-olympics-close-in-verona-arena) |

Every page above was read on 1 December 2026, except that the Merz second-round result and the Super Bowl box score were confirmed from search results (several outlets), not a single fetched page. None duplicates an existing news prompt; related existing questions (the 2025 pope's chosen name, the 2025 Eurovision host city) ask about different facts. After this batch the content inventory reports **no** category × format × band cell with three or fewer questions. Ordinary true/false rises from 570 to 580, hard from 139 to 149.

## Tests

`test/time-sensitive-recheck.test.js` (6 tests):

- every registered row is still served exactly once, in the stated bank, with the answer that was re-checked;
- every registered row names a year in its prompt or carries `mayChange` with an `asOf`, plus a method and, unless "standing", an HTTPS source;
- a current-holder guard over all live prompts (current, reigning, latest, all-time, world record, won the most, holds the … record, last won …): every match is dated, carries a record-level `asOf`, or is registered;
- every structured `mayChange` record has an as-of date, and a recorded edition date equals the record's own `verifiedOn`;
- the Formula 1 constructors order is served with the corrected answer and no Mercedes option;
- World News true/false hard has at least ten questions; each new record has provenance, a dated prompt and a grade of 5–6, reaches the live hard draw with the right answer and source, and an unseen new question is preferred to played ones.

Run: `node --test test/time-sensitive-recheck.test.js`. `node scripts/content-inventory.mjs` runs cleanly with no authored-grade errors.
