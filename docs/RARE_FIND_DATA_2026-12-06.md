# Rare Find room sets: second data pass, 6 December 2026

Branch `work/rare-find-2`, based on `claude/marvel-race-continuation-ejnw29`. This pass covers only Rare Find's room-scoring bank. It does **not** move `factsCheckedOn` in `public/content-date.js`, and it is not a full-library fact check. Nothing has been pushed, merged or deployed.

## Counts

| Bank | Before | After |
|---|---|---|
| Rare Find room sets (Easy / Medium / Hard) | 114 (45 / 35 / 34) | **200 (70 / 64 / 66)** |
| Rare Find research panel categories | 77 | 77 (unchanged) |

There are 86 new sets in `rare-find-data-2026-12-06.js` (25 Easy, 29 Medium, 32 Hard). `rare-find-bank.js` loads them after the first 6 December pass. `node scripts/content-inventory.mjs` now reports 200 room rows.

## How rarity works for these sets

The rules match the earlier passes (`rare-find-depth-2026-12-06.js`, `rare-find-hard-2026-11-30.js`):

- **Rarity comes from the room.** A room set is a finite, published list. The players' own answers decide what is rare (200 points for a unique answer, 100 for a pair, 50 for three or more). No popularity figure is attached to an answer, and the tests reject a room set that carries `counts`.
- **Rankings become lists.** Where a set comes from a published ranking (2021 census languages and countries of birth, 2020 census apportionment, YouGov's 2018 city table), the prompt names the ranking and its year. The list stops at a clean boundary in the published figures. For example, the YouGov set stops at the nine cities on 79% or more, because the next four tie on 78%. The source figures are quoted in `evidence`, but they are never used as scores.
- **Every set records its checks.** Each set has its source, evidence, factual scope, aliases and at least three `nearMisses`. Near misses never score; the host sees them in the normal review step.
- **Time-bound lists name their year.** Such lists carry `yearNamed` and keep `mayChange: false`, as the first pass did.
- **Arithmetic needs no source.** Ten sets are pure arithmetic (factors, multiples, primes, powers of two, triangular and Fibonacci numbers, repdigits, even numbers). They are marked `status: 'derived'`, record their `derivation`, and are all in the Maths category.

## How each source was checked

Every source page was fetched on 6 December 2026, through the session's normal HTTPS proxy, with a plain `curl` user agent. A script then checked each canonical answer, or one of its aliases, against the page's visible text with tags removed. All 76 sourced sets pass that check with HTTP 200. I also read the surrounding text by hand for every set, to confirm that the page itself gives the stated count or boundary (for example "six species of wild deer", "the eight Royal Parks", "the five least-populous states"). Sets whose answers are short numbers, such as the Apollo landing missions, pass the text check trivially, so those were confirmed from the surrounding text.

## Sources used

Publisher and year are given for every set. "Current page" means the list is a standing one that is not tied to a year; the page was read on 6 December 2026.

### Easy (25)

| Set | Level | Publisher | Year | Source |
|---|---|---|---|---|
| `met-office-warning-colours` | 1 | Met Office | current page | <https://www.metoffice.gov.uk/weather/warnings-and-advice/uk-warnings> |
| `va-chinese-zodiac-animals` | 1 | V&A | current page | <https://www.vam.ac.uk/blog/imperial-chinese-robes-va/12-zodiac-animals-va> |
| `usgs-earth-layers` | 2 | US Geological Survey | current page | <https://pubs.usgs.gov/gip/dynamic/inside.html> |
| `highway-code-crossing-types` | 2 | GOV.UK | current page | <https://www.gov.uk/guidance/the-highway-code/rules-for-pedestrians-1-to-35> |
| `factors-of-twenty-four` | 2 | Derived (arithmetic) | — | Tested each whole number from 1 to 24 for an exact division of 24. |
| `multiples-of-seven-to-seventy` | 2 | Derived (arithmetic) | — | Multiplied 7 by each whole number from 1 to 10. |
| `peter-rabbit-site-characters` | 2 | Frederick Warne & Co (Penguin) | current page | <https://www.peterrabbit.com/characters/> |
| `two-digit-repdigits` | 1 | Derived (arithmetic) | — | Multiplied 11 by each whole number from 1 to 9. |
| `night-before-christmas-reindeer` | 2 | Academy of American Poets | current page | <https://poets.org/poem/visit-st-nicholas> |
| `natgeo-seven-continents` | 1 | National Geographic Society | current page | <https://education.nationalgeographic.org/resource/Continent/> |
| `enid-blyton-famous-five` | 2 | Hodder Children’s Books (Enid Blyton) | current page | <https://enidblyton.co.uk/landing-page/enid-blyton/enid-blyton-books/enid-blyton-the-famous-five> |
| `disney-pooh-character-list` | 1 | Disney | current page | <https://winniethepooh.disney.com/> |
| `peppa-pig-family-members` | 1 | Hasbro (Peppa Pig) | current page | <https://www.peppapig.com/en-gb/characters> |
| `multiples-of-five-to-fifty` | 1 | Derived (arithmetic) | — | Multiplied 5 by each whole number from 1 to 10. |
| `oumnh-five-senses` | 1 | Oxford University Museum of Natural History | current page | <https://learningzone.oumnh.ox.ac.uk/sensitivity> |
| `met-office-water-cycle-processes` | 2 | Met Office | current page | <https://www.metoffice.gov.uk/weather/learn-about/weather/how-weather-works/water-cycle> |
| `cbeebies-teletubbies` | 1 | BBC (CBeebies) | current page | <https://www.bbc.co.uk/cbeebies/shows/teletubbies> |
| `cbeebies-hey-duggee-club` | 2 | BBC (CBeebies) | current page | <https://www.bbc.co.uk/cbeebies/shows/hey-duggee> |
| `cbeebies-twirlywoos` | 2 | BBC (CBeebies) | current page | <https://www.bbc.co.uk/cbeebies/shows/twirlywoos> |
| `cbeebies-go-jetters` | 2 | BBC (CBeebies) | current page | <https://www.bbc.co.uk/cbeebies/shows/go-jetters> |
| `even-numbers-to-twenty` | 1 | Derived (arithmetic) | — | Multiplied 2 by each whole number from 1 to 10. |
| `disney-princess-line-up` | 2 | Disney | current page | <https://princess.disney.com/> |
| `gruffalo-five-creatures` | 1 | Julia Donaldson (official site) | current page | <https://www.juliadonaldson.co.uk/book/the-gruffalo/> |
| `disney-mickey-and-friends` | 1 | Disney | current page | <https://mickey.disney.com/> |
| `disney-frozen-2-travellers` | 2 | Disney UK | current page | <https://www.disney.co.uk/frozen> |

### Medium (29)

| Set | Level | Publisher | Year | Source |
|---|---|---|---|---|
| `bds-six-wild-deer-species` | 3 | British Deer Society | current page | <https://bds.org.uk/information-advice/about-deer/deer-species/> |
| `royal-parks-eight-london` | 3 | GOV.UK | current page | <https://www.gov.uk/government/organisations/royal-parks/about> |
| `nasa-five-mars-rovers` | 3 | NASA | current page | <https://spaceplace.nasa.gov/mars-rovers/en/> |
| `tudor-monarchs` | 3 | The Royal Household | current page | <https://www.royal.uk/tudors> |
| `tfl-eleven-tube-lines` | 3 | Transport for London | current page | <https://api.tfl.gov.uk/Line/Mode/tube> |
| `nasa-artemis-ii-crew-2026` | 4 | NASA | 2026 | <https://www.nasa.gov/mission/artemis-ii/> |
| `nasa-electromagnetic-spectrum` | 4 | NASA | current page | <https://science.nasa.gov/ems/> |
| `eu-twenty-seven-members` | 4 | European Union | current page | <https://european-union.europa.eu/principles-countries-history/eu-countries_en><br><https://european-union.europa.eu/principles-countries-history/eu-countries_en?page=1> |
| `genome-dna-four-bases` | 4 | US National Human Genome Research Institute | current page | <https://www.genome.gov/genetics-glossary/Base-Pair> |
| `factors-of-one-hundred` | 3 | Derived (arithmetic) | — | Tested each whole number from 1 to 100 for an exact division of 100. |
| `powers-of-two-to-1024` | 4 | Derived (arithmetic) | — | Doubled 2 nine times to reach 1,024. |
| `primes-thirty-to-sixty` | 4 | Derived (arithmetic) | — | Checked each whole number from 31 to 59 for divisors other than 1 and itself. |
| `benelux-three-countries` | 3 | Benelux Union | current page | <https://www.benelux.int/en/> |
| `census-2020-largest-house-delegations` | 4 | US Census Bureau | 2020 | <https://www.census.gov/library/stories/2021/04/2020-census-data-release.html> |
| `ons-itl1-english-regions` | 4 | Office for National Statistics | current page | <https://www.ons.gov.uk/methodology/geography/ukgeographies/eurostat> |
| `met-office-weather-fronts` | 3 | Met Office | current page | <https://www.metoffice.gov.uk/weather/learn-about/weather/atmosphere/weather-fronts> |
| `usgs-four-volcano-types` | 4 | US Geological Survey | current page | <https://pubs.usgs.gov/gip/volc/types.html> |
| `scotland-eight-cities` | 4 | Scottish Government | current page | <https://www.gov.scot/policies/cities-regions/> |
| `nps-mount-rushmore-presidents` | 3 | US National Park Service | current page | <https://www.nps.gov/moru/learn/historyculture/index.htm> |
| `census-bureau-four-us-regions` | 4 | US Census Bureau | current page | <https://www.census.gov/programs-surveys/economic-census/guidance-geographies/levels.html> |
| `natgeo-seven-ancient-wonders` | 4 | National Geographic Society | current page | <https://education.nationalgeographic.org/resource/seven-wonders-ancient-world/> |
| `rugby-world-cup-winners-to-2023` | 3 | World Rugby | 2023 | <https://www.world.rugby/news/617532/tournament-history> |
| `nhs-eatwell-food-groups` | 3 | NHS | current page | <https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/> |
| `oumnh-seven-life-processes` | 3 | Oxford University Museum of Natural History | current page | <https://learningzone.oumnh.ox.ac.uk/the-living-animal> |
| `f1-teams-2026` | 4 | Formula 1 | 2026 | <https://www.formula1.com/en/teams> |
| `ecb-euro-banknote-values` | 4 | European Central Bank | current page | <https://www.ecb.europa.eu/euro/banknotes/html/index.en.html> |
| `nhs-five-steps-wellbeing` | 4 | NHS | current page | <https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/five-steps-to-mental-wellbeing/> |
| `cycling-three-grand-tours` | 4 | Canadian Olympic Committee | current page | <https://olympic.ca/2023/05/17/everything-you-need-to-know-about-the-grand-tours-of-road-cycling> |
| `queen-four-band-members` | 3 | Queen (official site) | current page | <https://www.queenonline.com/> |

### Hard (32)

| Set | Level | Publisher | Year | Source |
|---|---|---|---|---|
| `arc-six-native-reptiles` | 5 | Amphibian and Reptile Conservation | current page | <https://www.arc-trust.org/reptiles> |
| `arc-seven-native-amphibians` | 5 | Amphibian and Reptile Conservation | current page | <https://www.arc-trust.org/amphibians> |
| `met-office-beaufort-descriptions` | 6 | Met Office | current page | <https://www.metoffice.gov.uk/weather/guides/coast-and-sea/beaufort-scale> |
| `met-office-shipping-forecast-areas` | 6 | Met Office | current page | <https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/shipping-forecast> |
| `nasa-six-shuttle-orbiters` | 5 | NASA | current page | <https://www.nasa.gov/space-shuttle/> |
| `nasa-five-pluto-moons` | 6 | NASA | current page | <https://science.nasa.gov/dwarf-planets/pluto/moons/> |
| `nasa-galaxy-shape-types` | 5 | NASA | current page | <https://science.nasa.gov/universe/galaxies/types/> |
| `usgs-plate-boundary-types` | 5 | US Geological Survey | current page | <https://pubs.usgs.gov/gip/dynamic/understanding.html> |
| `eu-members-outside-euro-2026` | 6 | European Union | 2026 | <https://european-union.europa.eu/principles-countries-history/eu-countries_en><br><https://european-union.europa.eu/principles-countries-history/eu-countries_en?page=1> |
| `tfl-overground-line-names-2024` | 6 | Transport for London | 2024 | <https://api.tfl.gov.uk/Line/Mode/overground> |
| `triangular-numbers-to-fifty-five` | 5 | Derived (arithmetic) | — | Added the whole numbers 1 to n for each n from 1 to 10. |
| `fibonacci-numbers-to-one-hundred` | 5 | Derived (arithmetic) | — | Added the previous two terms from 1, 1 until passing 100. |
| `arctic-council-eight-states` | 5 | Arctic Council | current page | <https://www.arctic-council.org/about/states/> |
| `iss-five-partner-agencies` | 5 | NASA | current page | <https://www.nasa.gov/international-space-station/space-station-international-cooperation/> |
| `nasa-mercury-seven-astronauts` | 6 | NASA | current page | <https://www.nasa.gov/history/mercury-seven-astronaut-biographies/> |
| `nasa-sun-regions` | 6 | NASA | current page | <https://science.nasa.gov/sun/facts/> |
| `glasgow-2026-commonwealth-sports` | 5 | Glasgow 2026 Commonwealth Games | 2026 | <https://glasgow2026.com/news/4152372/glasgow-2026-sport-programme> |
| `census-2020-least-populous-states` | 6 | US Census Bureau | 2020 | <https://www.census.gov/library/stories/2021/04/2020-census-data-release.html> |
| `ons-census-2021-main-languages` | 6 | Office for National Statistics | 2021 | <https://www.ons.gov.uk/peoplepopulationandcommunity/culturalidentity/language/bulletins/languageenglandandwales/census2021> |
| `oxford-museum-mohs-minerals` | 5 | Oxford University Museum of Natural History | current page | <https://learningzone.oumnh.ox.ac.uk/node/2168211> |
| `world-cup-2026-host-cities` | 5 | Major League Soccer (reporting FIFA) | 2026 | <https://www.mlssoccer.com/news/fifa-names-the-16-host-cities-for-the-2026-world-cup> |
| `bct-eighteen-uk-bat-species` | 6 | Bat Conservation Trust | current page | <https://www.bats.org.uk/pages/uk_bats.html> |
| `nasa-apollo-landing-missions` | 5 | NASA | current page | <https://science.nasa.gov/moon/moon-walkers/> |
| `esa-member-states-2026` | 6 | European Space Agency | 2026 | <https://www.esa.int/About_Us/Corporate_news/ESA_facts> |
| `census-bureau-nine-us-divisions` | 6 | US Census Bureau | current page | <https://www.census.gov/programs-surveys/economic-census/guidance-geographies/levels.html> |
| `premiership-rugby-clubs-2026-27` | 5 | Premiership Rugby | 2026 | <https://www.premiershiprugby.com/clubs> |
| `scottish-premiership-clubs-2026-27` | 5 | Scottish Professional Football League | 2026 | <https://spfl.co.uk/clubs> |
| `eu-twenty-four-official-languages` | 6 | European Union | current page | <https://european-union.europa.eu/principles-countries-history/languages_en> |
| `census-2020-states-gaining-seats` | 5 | US Census Bureau | 2020 | <https://www.census.gov/library/stories/2021/04/2020-census-data-release.html> |
| `ons-census-2021-countries-of-birth` | 6 | Office for National Statistics | 2021 | <https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/internationalmigration/bulletins/internationalmigrationenglandandwales/census2021> |
| `eu-members-joined-2004` | 6 | European Union | 2004 | <https://european-union.europa.eu/principles-countries-history/eu-countries_en><br><https://european-union.europa.eu/principles-countries-history/eu-countries_en?page=1> |
| `yougov-2018-most-liked-cities` | 5 | YouGov | 2018 | <https://yougov.com/en-gb/articles/21327-york-britains-most-liked-city> |

## Sets to watch

- **League line-ups for the current season.** `premiership-rugby-clubs-2026-27` and `scottish-premiership-clubs-2026-27` come from the leagues' live pages, read in December 2026; the SPFL table was updated on 5 December 2026. Both prompts name the 2026–27 season. When that season ends they stay true, but they stop being current.
- **F1 2026 teams.** `f1-teams-2026` comes from formula1.com's teams page for the 2026 season. I did **not** add a 2026 drivers set, because the same page lists a Haas pairing I could not reconcile with other information.
- **World Cup host cities.** `world-cup-2026-host-cities` cites MLS's report of FIFA's announcement, because FIFA's own release did not render the list for a scripted fetch. The first pass sourced its World Cup hosts set the same way.
- **Single-page lists.** Peppa Pig's page is mostly rendered by script; only the seven Pig family names were readable, so the set is limited to them. The CBeebies sets (Teletubbies, Hey Duggee, Twirlywoos, Go Jetters) rest on each show's one-line description.
- **Simplified aliases.** In `oumnh-seven-life-processes`, "breathing" is accepted for respiration, which is a school-level simplification.
- **Grand Tours.** The source is the Canadian Olympic Committee's guide, not the UCI, because the UCI page returned 404.

## Rejected or left out, and why

**Surveys with answer frequencies.** Room sets cannot carry frequencies; the tests forbid `counts`. Measured frequencies belong in the research panel, which uses verbatim norms data. I found no new published UK free-answer survey with a full table that could join the panel:

- YouGov results pages are rendered by script, and the topic result URLs returned 404.
- Ipsos's UK "latest" page returned 404.
- ALVA's visitor-figures page returned 403.

The one usable YouGov table (2018 city ratings) was turned into a ranked room set, as described above. No survey figures were invented or estimated anywhere.

**Sources that blocked scripted fetches (403, 404, 429 or timeout).** Candidate sets were dropped unless another fetchable source gave the full list:

- Britannica (403), for the Seven Wonders, Benelux, the Baltic states, the G7, Scandinavia, South America and the Greek alphabet. The Wonders and Benelux were then sourced from National Geographic Education and benelux.int; the rest were dropped.
- Poetry Foundation (403), for the reindeer poem; poets.org was used instead.
- tfl.gov.uk (403); the TfL Unified API was used instead.
- norden.org (403), for the Nordic countries; dropped.
- National Trails (403), England Netball (429), British Triathlon (403), SANParks (403), thespicegirls.com (403), and the official Teletubbies site (403; CBeebies was used instead).
- canada.ca and australia.gov.au timed out, for Canada's territories and Australia's states; dropped.
- The CIA World Factbook renders by script, so the planned land-neighbour sets for France and others were dropped.
- The Premier League and BBC Sport club lists render by script or only partly; the 2025–26 and 2026–27 Premier League sets were dropped.
- The RSPB owls page and roalddahl.com (Golden Ticket winners) render by script; dropped.

**Pages that did not state a complete or clean list:**

- London's 32 boroughs: no fetchable official list.
- The royal.uk residences, House of Windsor, Stuarts and Hanoverians pages returned 404 or were incomplete; only the Tudors page was used.
- ONS baby names 2024: the top tens sit in an interactive explorer, and the 2023 bulletin text names only the top three.
- Teeth types: the Oak National Academy lesson names only three types (no premolars), and no NHS page was found.
- Blood components: the NHS Blood and Transplant page gives examples, not a closed list.
- Imperial units: the entries are omitted from Schedule 1 of the Weights and Measures Act 1985 (and the schedule itself is omitted by a 2025 Act).
- Met Office fog types: no fixed list.
- NASA's moons page does not say that Mercury and Venus have none.
- Saturn's "major" moons are not defined on NASA's page.
- The five most populous US states: only the top three are named in the Census text, so the top four House delegations were used instead.
- The Open venues page lists only upcoming venues.
- The ECB (cricket) County Championship page returned 404.
- In the Night Garden, Clangers, Octonauts, Room on the Broom, Bluey, the Teenage Mutant Ninja Turtles, Snow White's dwarfs, the Beatles (the homepage lacks Lennon) and ABBA: each official page lists only some names, or adds "and friends".
- Harry Potter books: no fetchable official list.

**Left out for stability or scope:**

- UK Overseas Territories, while the Chagos sovereignty change is in progress.
- Commonwealth realms, which change.
- Eurovision's "Big Five", which changed for 2026.
- UNESCO sites by UK nation, which would need my own geographic assignment.
- The native-snakes subset of the reptiles set, as a near duplicate.
- The five sense organs, as a near duplicate of the five senses.
- The Great Lakes, which the first pass flagged.

## Tests

- **New test file:** `test/rare-find-data.test.js` checks per-band additions (25 / 29 / 32, and at least 86 overall). It also checks sources or derivations, review dates, named years, answer counts, the absence of `counts`, and duplicates against all older sets and within the pass. Further checks cover alias targets, near misses that never score, exact derived values, alias spot checks, and strict Hard selection.
- **Updated test file:** `test/rare-find-depth.test.js` now guards the whole bank at **200 sets, with floors of 70 Easy, 64 Medium and 66 Hard**. Previously it guarded 114 sets with floors of 45 / 35 / 34.
- **Full suite:** `npm test` passes in full on 6 December 2026: 1,507 tests, 1,507 passed, 0 failed, 0 skipped.
