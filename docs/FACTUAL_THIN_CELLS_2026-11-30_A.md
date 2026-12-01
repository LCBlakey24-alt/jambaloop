# Factual thin cells, batch A — 30 November 2026

## Scope and result

This batch adds **155 source-reviewed shared-trivia records** (estimate and ordering formats only) in nine everyday topics: General Knowledge, History, World News, Christmas, Entertainment, Geography, Science & Nature, Food & Drink and Music. They live in `verified-thin-a-2026-11-30.js` (`reviewedThinCellsA`) and join the shared bank through the same loop in `questions.js` as `reviewedSupplyNovember30`, so they use the normal draw, history and citation paths (`verifiedSourceFor`).

Every estimate and ordering cell (topic × format × band) in these nine topics now deals **at least five** questions through the real selector `makeQuestions(topic, Infinity, new Set(), format, …, band)`. Bands follow `inQuestionBand`: easy = grades 1–2, medium = 3–4, hard = 5–6. No other topic, format or existing record was changed. `public/content-date.js` (`factsCheckedOn`) is untouched: this is a bounded addition, not a whole-bank re-check.

Each record carries its source URL(s), a short evidence note, its factual scope, `verifiedOn`/`reviewedOn` = 2026-11-30 and an authored grade inside its band. Facts that can change (membership counts, chart totals, building heights, catalogue counts) carry `mayChange: true` with `asOf: '2026-11-30'`, or name their year in the prompt. Two answers are calculated from a cited figure and carry `answerMethod: 'derived'` with the derivation (days from Christmas Day to New Year’s Day; iron’s melting point converted from kelvin). Every ordering answer has four distinct items on one stated measure with a stated direction; every World News prompt or scope names its year.

## Method

- Facts were checked with WebFetch (and, until the session’s search allowance ran out, WebSearch) against the cited page: official bodies, national statistics offices, NASA/JPL, the Academy, the Official Charts Company, the Royal Family, GOV.UK, the NHS, PubChem, CTBUH, and Guinness World Records where the record itself is the fact. Where a page could not be fetched directly, the indexed text of the same official page was used and the URL recorded; nothing is presented as a fresh measurement.
- Before adding a fact, the existing banks (`questions.js`, `extra-questions.js`, `question-expansion-v2.js`, `difficulty-questions.js`, `trivia-*`, `verified-*`, `so-close-*`, `more-less-*`, `board-questions.js`) were searched for the same question. Facts already asked as a question (for example the year of Agincourt, the Great Fire, the NHS, women’s first general-election vote, Abbey Road’s year, the number of planets or Mars’s moons) were left out. Prompt text is unique against every existing bank, so the fact-identity deduplication cannot hide a new row.
- `test/thin-cells-a.test.js` checks, through the real selectors, that all 54 estimate/order cells in the nine topics hold ≥5 in-band questions; that every new record has a source, evidence, scope, a grade inside its band and a unique `thin-a-` id; that each record is reachable with its authored answer, grade, unit and source; that ordering answers have four distinct items; and that World News rows name their year.

## Cell counts before and after

Counts from the real selector (Christmas drawn directly). “Before” is `c010931`.

| Topic | est. easy | est. medium | est. hard | order easy | order medium | order hard |
| --- | --- | --- | --- | --- | --- | --- |
| General | 10 → 10 | 5 → 5 | 3 → **5** | 10 → 10 | 2 → **5** | 1 → **5** |
| History | 2 → **5** | 2 → **5** | 1 → **5** | 2 → **5** | 2 → **5** | 1 → **5** |
| World News | 2 → **5** | 2 → **5** | 1 → **5** | 2 → **5** | 2 → **5** | 1 → **5** |
| Christmas | 1 → **5** | 3 → **5** | 1 → **5** | 2 → **5** | 2 → **5** | 1 → **5** |
| Entertainment | 2 → **5** | 2 → **5** | 1 → **5** | 2 → **5** | 2 → **5** | 1 → **5** |
| Geography | 2 → **5** | 2 → **5** | 2 → **5** | 2 → **5** | 2 → **5** | 2 → **5** |
| Science | 2 → **5** | 2 → **5** | 2 → **5** | 10 → 10 | 2 → **5** | 2 → **5** |
| Food | 2 → **5** | 2 → **5** | 2 → **5** | 10 → 10 | 2 → **5** | 1 → **5** |
| Music | 10 → 10 | 2 → **5** | 1 → **5** | 2 → **5** | 2 → **5** | 1 → **5** |

`node scripts/content-inventory.mjs` now lists no thin estimate or ordering cell for these nine topics (only World News true/false hard, outside this batch’s scope, remains at 3). Across the ordinary pool (Mixed Bag without Christmas or specialist packs), estimates rise from 146 to 212 and ordering from 141 to 210.

One existing test fixture changed because of the additions: `test/play-controls.test.js` expected Team Showdown’s General/order/hard count options to be `[1]`. That cell now holds five rows, so the test asserts `available === 5` and counts `[5]`, keeping the guard that offered counts are capped to the real supply.

## Left out, and why

- **BBC-dated facts** (EastEnders’ 1985 launch, Doctor Who actors, Top of the Pops, Grange Hill): bbc.co.uk and bbc.com could not be fetched from this environment. Doctor Who’s first year and season count use the Guinness World Records record page instead; Blue Peter uses Guinness.
- **James Bond film order and the count of Eon films**: 007.com loads its film list dynamically and no official page could be read.
- **Length of Queen Victoria’s reign**: the Royal Family page says “almost 64 years”, which makes a rounded answer ambiguous.
- **A Christmas Carol staves and plot order**: Project Gutenberg and the Morgan Library were unavailable; not added.
- **Paris 2024 medal-table orders and gold counts**: olympics.com returned errors. Only Team GB’s total (65, from Team GB) is used.
- **Eurovision facts** (UK and Ireland win counts, first contest): eurovision.tv refused the request.
- **Ocean size ranking**: NOAA’s pages describe one global ocean without a size ranking.
- **2024 UK general election turnout**: the official results page gives counts but no published turnout percentage.
- **Best Picture at the 2025 and 2026 ceremonies**: the Academy page fetched for 2025 gave a winner inconsistent with its own ceremony number, so neither ceremony is used.
- **Royal Society of Chemistry data** was blocked; element facts use PubChem (NIH) instead.
- **Harry Potter and Star Wars release orders**: no official page with release years could be read; Star Wars uses episode numbers from StarWars.com instead.
- **Year of the Battle of Agincourt, Hadrian’s Wall start date, number of kidneys**: an existing choice question already asks the first; English Heritage says the wall “probably began” in AD 122; no NHS page was retrieved for the third.
- **Eurostat populations**: only Malta’s and Germany’s figures and the France/Italy shares were readable, so the EU population ordering uses exactly those four countries.

## Every record

### History (20)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `thin-a-history-britain-declares-war-1939` | estimate / easy (2) | 1939 year | [1](https://blog.nationalarchives.gov.uk/the-outbreak-of-the-second-world-war-in-1939/) [2](https://encyclopedia.ushmm.org/content/en/timeline-event/holocaust/1939-1941/britain-and-france-declare-war) |
| `thin-a-history-elizabeth-ii-complete-years` | estimate / easy (2) | 70 years | [1](https://www.royal.uk/queen-elizabeth-iis-life-and-reign) [2](https://www.royal.uk/the-queens-accession-and-coronation) [3](https://www.thegazette.co.uk/death-of-queen-elizabeth-ii) |
| `thin-a-history-thirteen-original-states` | estimate / easy (2) | 13 states | [1](https://www.archives.gov/founding-docs/declaration-transcript) |
| `thin-a-history-elizabeth-ii-coronation-year` | estimate / medium (3) | 1953 year | [1](https://www.royal.uk/the-queens-accession-and-coronation) |
| `thin-a-history-elizabeth-ii-prime-ministers` | estimate / medium (4) | 15 prime ministers | [1](https://www.royal.uk/queen-elizabeth-iis-life-and-reign) |
| `thin-a-history-great-exhibition-year` | estimate / medium (4) | 1851 year | [1](https://londonmuseum.org.uk/collections/london-stories/what-was-great-exhibition-1851) [2](https://collections.vam.ac.uk/item/O8820/the-opening-of-the-great-oil-painting-selous-henry-courtney) |
| `thin-a-history-trafalgar-year` | estimate / hard (5) | 1805 year | [1](https://www.rmg.co.uk/national-maritime-museum/attractions/nelson-navy-nation-gallery) |
| `thin-a-history-claudian-invasion-year` | estimate / hard (6) | 43 year AD | [1](https://www.english-heritage.org.uk/learn/story-of-england/romans/invasion/) |
| `thin-a-history-lindisfarne-raid-year` | estimate / hard (6) | 793 year AD | [1](https://www.english-heritage.org.uk/visit/places/lindisfarne-priory/history/viking-raid/) |
| `thin-a-history-union-of-crowns-year` | estimate / hard (5) | 1603 year | [1](https://www.royal.uk/kings-and-queens-1066) |
| `thin-a-history-pm-first-office-easy` | order / easy (2) | Winston Churchill → Margaret Thatcher → Tony Blair → David Cameron | [1](https://www.gov.uk/government/history/past-prime-ministers) |
| `thin-a-history-twentieth-century-to-2022` | order / easy (2) | Britain declares war on Germany → Apollo 11 lands on the Moon → The Channel Tunnel opens → Charles III becomes king | [1](https://blog.nationalarchives.gov.uk/the-outbreak-of-the-second-world-war-in-1939/) [2](https://www.nasa.gov/mission/apollo-11/) [3](https://press.getlinkgroup.com/photos/historical-inauguration-of-the-channel-tunnel-6-may-1994-at-the-eurotunnel-terminal-in-coquelles-3e80-0791e.html?lang=en) [4](https://www.thegazette.co.uk/death-of-queen-elizabeth-ii) |
| `thin-a-history-twentieth-century-monarchs` | order / easy (2) | George V → George VI → Elizabeth II → Charles III | [1](https://www.royal.uk/kings-and-queens-1066) [2](https://www.royal.uk/the-queens-accession-and-coronation) [3](https://www.thegazette.co.uk/death-of-queen-elizabeth-ii) |
| `thin-a-history-tudor-monarchs` | order / medium (3) | Henry VII → Henry VIII → Edward VI → Mary I | [1](https://www.royal.uk/kings-and-queens-1066) |
| `thin-a-history-us-presidents` | order / medium (3) | George Washington → Abraham Lincoln → Theodore Roosevelt → John F. Kennedy | [1](https://bidenwhitehouse.archives.gov/about-the-white-house/presidents/) |
| `thin-a-history-pm-first-office-medium` | order / medium (4) | David Lloyd George → Clement Attlee → Harold Wilson → John Major | [1](https://www.gov.uk/government/history/past-prime-ministers) |
| `thin-a-history-medieval-kings` | order / hard (5) | William I → Richard I → Edward I → Henry V | [1](https://www.royal.uk/kings-and-queens-1066) |
| `thin-a-history-stuart-hanoverian-monarchs` | order / hard (5) | Charles II → Anne → George III → William IV | [1](https://www.royal.uk/kings-and-queens-1066) |
| `thin-a-history-late-medieval-events` | order / hard (5) | Black Death first reaches England → Battle of Agincourt → Battle of Bosworth → Spanish Armada sails against England | [1](https://www.nationalarchives.gov.uk/explore-the-collection/explore-by-time-period/early-modern/plague) [2](https://www.nationalarchives.gov.uk/agincourt/campaign-and-battle/) [3](https://www.royal.uk/kings-and-queens-1066) [4](https://www.rmg.co.uk/collections/objects/search/spanish%20armada?page=1) |
| `thin-a-history-norman-plantagenet-kings` | order / hard (6) | Henry I → Henry II → John → Edward III | [1](https://www.royal.uk/kings-and-queens-1066) |

### News (20)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `thin-a-news-commons-seats-2024` | estimate / easy (2) | 650 MPs | [1](https://www.parliament.uk/about/how/elections-and-voting/constituencies/) [2](https://electionresults.parliament.uk/general-elections/6/political-parties) |
| `thin-a-news-charles-coronation-year` | estimate / easy (1) | 2023 year | [1](https://www.royal.uk/news-and-activity/2023-05-06/the-coronation-service-order-of-service) |
| `thin-a-news-artemis-ii-crew-2026` | estimate / easy (1) | 4 astronauts | [1](https://www.nasa.gov/mission/artemis-ii/) |
| `thin-a-news-team-gb-medals-2024` | estimate / medium (3) | 65 medals | [1](https://teamgb.com/article/today-at-the-games-day-16-at-paris-2024/5pVhD6I8u2Vx3xWLYkzjtl) |
| `thin-a-news-labour-seats-2024` | estimate / medium (4) | 411 seats | [1](https://electionresults.parliament.uk/general-elections/6/political-parties) |
| `thin-a-news-nato-members-2024` | estimate / medium (4) | 32 member countries | [1](https://www.nato.int/cps/en/natohq/topics_52044.htm) [2](https://www.act.nato.int/article/sweden-joins-nato-as-32nd-alliance-member/) |
| `thin-a-news-lib-dem-seats-2024` | estimate / hard (5) | 72 seats | [1](https://electionresults.parliament.uk/general-elections/6/political-parties) |
| `thin-a-news-conservative-seats-2024` | estimate / hard (6) | 121 seats | [1](https://electionresults.parliament.uk/general-elections/6/political-parties) |
| `thin-a-news-euro-area-members-2026` | estimate / hard (5) | 21 countries | [1](https://www.ecb.europa.eu/euro/intro/html/index.en.html) |
| `thin-a-news-artemis-ii-duration-2026` | estimate / hard (5) | 9 days | [1](https://www.nasa.gov/mission/artemis-ii/) |
| `thin-a-news-prime-ministers-2016-2022` | order / easy (2) | Theresa May → Boris Johnson → Liz Truss → Rishi Sunak | [1](https://www.gov.uk/government/history/past-prime-ministers) |
| `thin-a-news-events-2022-2026` | order / easy (2) | Platinum Jubilee weekend for Elizabeth II → Coronation of King Charles III → UK general election won by Labour → Artemis II crew flies around the Moon | [1](https://www.royal.uk/platinum-jubilee-central-weekend) [2](https://www.royal.uk/news-and-activity/2023-05-06/the-coronation-service-order-of-service) [3](https://electionresults.parliament.uk/general-elections/6/political-parties) [4](https://www.nasa.gov/mission/artemis-ii/) |
| `thin-a-news-ge2024-seats-major` | order / easy (2) | Labour → Conservative → Liberal Democrats → Reform UK | [1](https://electionresults.parliament.uk/general-elections/6/political-parties) |
| `thin-a-news-nato-accessions` | order / medium (4) | Montenegro → North Macedonia → Finland → Sweden | [1](https://www.nato.int/cps/en/natohq/topics_52044.htm) |
| `thin-a-news-ge2024-vote-share` | order / medium (4) | Labour → Conservative → Reform UK → Liberal Democrats | [1](https://electionresults.parliament.uk/general-elections/6/political-parties) |
| `thin-a-news-jpl-launches-2023-2025` | order / medium (4) | Euclid → Psyche → Europa Clipper → NISAR | [1](https://www.jpl.nasa.gov/missions) |
| `thin-a-news-nobel-peace-2021-2025` | order / hard (5) | Maria Ressa and Dmitry Muratov → Narges Mohammadi → Nihon Hidankyo → María Corina Machado | [1](https://www.nobelprize.org/prizes/lists/all-nobel-peace-prizes/) |
| `thin-a-news-euro-adoption-2007-2014` | order / hard (6) | Slovenia → Slovakia → Estonia → Latvia | [1](https://www.ecb.europa.eu/euro/intro/html/index.en.html) |
| `thin-a-news-events-2024` | order / hard (5) | Sweden joins NATO → UK general election → Paris Paralympic Games open → Europa Clipper launches | [1](https://www.act.nato.int/article/sweden-joins-nato-as-32nd-alliance-member/) [2](https://electionresults.parliament.uk/general-elections/6/political-parties) [3](https://www.paralympic.org/paris-2024) [4](https://www.jpl.nasa.gov/missions) |
| `thin-a-news-ge2024-seats-smaller` | order / hard (6) | Liberal Democrats → SNP → Reform UK → Green Party | [1](https://electionresults.parliament.uk/general-elections/6/political-parties) |

### Christmas (20)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `thin-a-christmas-day-date` | estimate / easy (1) | 25 December | [1](https://www.gov.uk/bank-holidays) |
| `thin-a-christmas-new-year-gap` | estimate / easy (2) | 7 days | [1](https://www.gov.uk/bank-holidays) |
| `thin-a-christmas-ladbaby-run` | estimate / easy (2) | 5 Christmas number ones | [1](https://officialcharts.com/chart-news/every-official-christmas-number-1-ever-__3618) |
| `thin-a-christmas-king-first-broadcast` | estimate / easy (2) | 2022 year | [1](https://www.royal.uk/the-christmas-broadcast) |
| `thin-a-christmas-spice-girls-run` | estimate / medium (3) | 3 Christmas number ones | [1](https://officialcharts.com/chart-news/every-official-christmas-number-1-ever-__3618) |
| `thin-a-christmas-wham-first-number-one` | estimate / medium (4) | 2023 year | [1](https://officialcharts.com/chart-news/every-official-christmas-number-1-ever-__3618) |
| `thin-a-christmas-first-royal-broadcast` | estimate / hard (5) | 1932 year | [1](https://www.royal.uk/the-christmas-broadcast) |
| `thin-a-christmas-first-televised-broadcast` | estimate / hard (5) | 1957 year | [1](https://www.royal.uk/the-christmas-broadcast) |
| `thin-a-christmas-beatles-number-ones` | estimate / hard (5) | 4 Christmas number ones | [1](https://officialcharts.com/chart-news/every-official-christmas-number-1-ever-__3618) |
| `thin-a-christmas-band-aid-song-count` | estimate / hard (6) | 3 times | [1](https://officialcharts.com/chart-news/every-official-christmas-number-1-ever-__3618) |
| `thin-a-christmas-number-ones-eras` | order / easy (2) | “Do They Know It’s Christmas?” by Band Aid → “Can We Fix It?” by Bob the Builder → “We Built This City” by LadBaby → “Last Christmas” by Wham! | [1](https://officialcharts.com/chart-news/every-official-christmas-number-1-ever-__3618) |
| `thin-a-christmas-first-broadcast-by-monarch` | order / easy (2) | George V → George VI → Elizabeth II → Charles III | [1](https://www.royal.uk/the-christmas-broadcast) |
| `thin-a-christmas-festive-days` | order / easy (2) | Christmas Day → St Stephen’s Day (Boxing Day) → New Year’s Day → Epiphany | [1](https://www.churchofengland.org/node/9709) [2](https://www.leeds.anglican.org/content/pages/documents/liturgical-calendar-for-church-of-england-schools-2025_2026.pdf) [3](https://www.gov.uk/bank-holidays) |
| `thin-a-christmas-ladbaby-number-ones` | order / medium (3) | “We Built This City” → “I Love Sausage Rolls” → “Don’t Stop Me Eatin’” → “Food Aid” | [1](https://officialcharts.com/chart-news/every-official-christmas-number-1-ever-__3618) |
| `thin-a-christmas-broadcast-milestones` | order / medium (4) | First broadcast, on the radio → Elizabeth II’s first broadcast → First broadcast shown on television → First broadcast recorded in advance | [1](https://www.royal.uk/the-christmas-broadcast) |
| `thin-a-christmas-number-ones-1973-1996` | order / medium (4) | “Merry Xmas Everybody” by Slade → “Merry Christmas Everyone” by Shakin’ Stevens → “Mr Blobby” by Mr Blobby → “2 Become 1” by the Spice Girls | [1](https://officialcharts.com/chart-news/every-official-christmas-number-1-ever-__3618) |
| `thin-a-christmas-number-ones-1957-1979` | order / hard (5) | “Mary’s Boy Child” by Harry Belafonte → “Lily the Pink” by The Scaffold → “Mull of Kintyre” by Wings → “Another Brick in the Wall (Part 2)” by Pink Floyd | [1](https://officialcharts.com/chart-news/every-official-christmas-number-1-ever-__3618) |
| `thin-a-christmas-number-ones-1999-2009` | order / hard (6) | “I Have a Dream/Seasons in the Sun” by Westlife → “Sound of the Underground” by Girls Aloud → “A Moment Like This” by Leona Lewis → “Killing in the Name” by Rage Against the Machine | [1](https://officialcharts.com/chart-news/every-official-christmas-number-1-ever-__3618) |
| `thin-a-christmas-church-season` | order / hard (5) | Advent Sunday → St Stephen’s Day → Epiphany → Candlemas | [1](https://www.churchofengland.org/node/9709) [2](https://www.leeds.anglican.org/content/pages/documents/liturgical-calendar-for-church-of-england-schools-2025_2026.pdf) |
| `thin-a-christmas-first-number-one-acts` | order / hard (6) | Elvis Presley → Tom Jones → Pink Floyd → Michael Jackson | [1](https://officialcharts.com/chart-news/every-official-christmas-number-1-ever-__3618) |

### Entertainment (20)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `thin-a-entertainment-harry-potter-film-count` | estimate / easy (1) | 8 films | [1](https://www.wbstudiotour.co.uk/about/) |
| `thin-a-entertainment-skywalker-saga-count` | estimate / easy (2) | 9 films | [1](https://www.starwars.com/films) |
| `thin-a-entertainment-toy-story-film-count` | estimate / easy (2) | 5 films | [1](https://www.pixar.com/feature-films) |
| `thin-a-entertainment-oppenheimer-oscars` | estimate / medium (3) | 7 Oscars | [1](https://www.oscars.org/oscars/ceremonies/2024) |
| `thin-a-entertainment-doctor-who-first-year` | estimate / medium (3) | 1963 year | [1](https://www.guinnessworldrecords.com/world-records/94773-most-consecutive-sci-fi-tv-episodes-ever) |
| `thin-a-entertainment-titanic-nominations` | estimate / medium (4) | 14 nominations | [1](https://www.oscars.org/oscars/ceremonies/1998) |
| `thin-a-entertainment-oscars-2024-edition` | estimate / hard (5) | 96 | [1](https://www.oscars.org/oscars/ceremonies/2024) |
| `thin-a-entertainment-blue-peter-first-year` | estimate / hard (5) | 1958 year | [1](https://www.guinnessworldrecords.com/world-records/66919-longest-running-childrens-magazine-tv-programme) |
| `thin-a-entertainment-doctor-who-original-seasons` | estimate / hard (6) | 26 seasons | [1](https://www.guinnessworldrecords.com/world-records/94773-most-consecutive-sci-fi-tv-episodes-ever) |
| `thin-a-entertainment-gladiator-nominations` | estimate / hard (6) | 12 nominations | [1](https://www.oscars.org/oscars/ceremonies/2001) |
| `thin-a-entertainment-skywalker-episode-order` | order / easy (2) | The Phantom Menace → A New Hope → The Force Awakens → The Rise of Skywalker | [1](https://www.starwars.com/films) |
| `thin-a-entertainment-pixar-mixed-releases` | order / easy (2) | Toy Story → The Incredibles → Toy Story 4 → Inside Out 2 | [1](https://www.pixar.com/feature-films) |
| `thin-a-entertainment-pixar-sequels` | order / easy (2) | Toy Story 2 → Cars 2 → Finding Dory → Inside Out 2 | [1](https://www.pixar.com/feature-films) |
| `thin-a-entertainment-best-picture-2001-2020` | order / medium (4) | Gladiator → Slumdog Millionaire → The King’s Speech → Parasite | [1](https://www.oscars.org/oscars/ceremonies/2001) [2](https://www.oscars.org/oscars/ceremonies/2009) [3](https://www.oscars.org/oscars/ceremonies/2011) [4](https://www.oscars.org/oscars/ceremonies/2020) |
| `thin-a-entertainment-oscar-wins` | order / medium (4) | Titanic → Slumdog Millionaire → Oppenheimer → Gladiator | [1](https://www.oscars.org/oscars/ceremonies/1998) [2](https://www.oscars.org/oscars/ceremonies/2009) [3](https://www.oscars.org/oscars/ceremonies/2024) [4](https://www.oscars.org/oscars/ceremonies/2001) |
| `thin-a-entertainment-pixar-2020s` | order / medium (4) | Soul → Luca → Elemental → Elio | [1](https://www.pixar.com/feature-films) |
| `thin-a-entertainment-best-picture-classics` | order / hard (5) | Casablanca → The Sound of Music → The Godfather → Rocky | [1](https://www.oscars.org/oscars/ceremonies/1944) [2](https://www.oscars.org/oscars/ceremonies/1966) [3](https://www.oscars.org/oscars/ceremonies/1973) [4](https://www.oscars.org/oscars/ceremonies/1977) |
| `thin-a-entertainment-best-picture-2021-2024` | order / hard (6) | Nomadland → CODA → Everything Everywhere All at Once → Oppenheimer | [1](https://www.oscars.org/oscars/ceremonies/2021) [2](https://www.oscars.org/oscars/ceremonies/2022) [3](https://www.oscars.org/oscars/ceremonies/2023) [4](https://www.oscars.org/oscars/ceremonies/2024) |
| `thin-a-entertainment-pixar-early` | order / hard (5) | A Bug’s Life → Monsters, Inc. → Cars → WALL-E | [1](https://www.pixar.com/feature-films) |
| `thin-a-entertainment-pixar-2012-2022` | order / hard (6) | Brave → The Good Dinosaur → Incredibles 2 → Lightyear | [1](https://www.pixar.com/feature-films) |

### Geography (18)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `thin-a-geography-uk-countries` | estimate / easy (1) | 4 countries | [1](https://www.ons.gov.uk/methodology/geography/ukgeographies/administrativegeography) [2](https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationestimates/bulletins/annualmidyearpopulationestimates/latest) |
| `thin-a-geography-australian-states` | estimate / easy (2) | 6 states | [1](https://peo.gov.au/understand-our-parliament/how-parliament-works/three-levels-of-government/three-levels-of-government-governing-australia) |
| `thin-a-geography-eu-members-2026` | estimate / easy (2) | 27 countries | [1](https://www.ecb.europa.eu/euro/intro/html/index.en.html) |
| `thin-a-geography-german-states` | estimate / medium (3) | 16 states | [1](https://deutschland.de/en/topic/politics/germany-europe/federal-states) |
| `thin-a-geography-swiss-cantons` | estimate / medium (4) | 26 cantons | [1](https://www.ch.ch/en) [2](https://www.swissstats.bfs.admin.ch/data/webviewer/appId/ch.admin.bfs.swissstat/article/issue20000252000-27/package) |
| `thin-a-geography-un-members` | estimate / medium (4) | 193 member states | [1](https://news.un.org/en/node/381552) [2](https://www.un.org/sites/un2.un.org/files/un_memberstates_2022.pdf) |
| `thin-a-geography-scotland-councils` | estimate / hard (5) | 32 council areas | [1](https://www.gov.scot/publications/local-authorities-factsheet/) [2](https://www.ons.gov.uk/methodology/geography/ukgeographies/administrativegeography/scotland) |
| `thin-a-geography-uk-population-2025` | estimate / hard (5) | 69 million people | [1](https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationestimates/bulletins/annualmidyearpopulationestimates/latest) |
| `thin-a-geography-merdeka-118-height` | estimate / hard (6) | 679 metres | [1](https://www.skyscrapercenter.com/buildings) |
| `thin-a-geography-uk-nations-population` | order / easy (2) | Northern Ireland → Wales → Scotland → England | [1](https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationestimates/bulletins/annualmidyearpopulationestimates/latest) |
| `thin-a-geography-eu-population-2025` | order / easy (2) | Malta → Italy → France → Germany | [1](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20250711-1) |
| `thin-a-geography-skyscrapers-easy` | order / easy (2) | Empire State Building → One World Trade Center → Shanghai Tower → Burj Khalifa | [1](https://www.skyscrapercenter.com/buildings) |
| `thin-a-geography-subdivision-counts` | order / medium (4) | Australia → Germany → Switzerland → United States | [1](https://peo.gov.au/understand-our-parliament/how-parliament-works/three-levels-of-government/three-levels-of-government-governing-australia) [2](https://deutschland.de/en/topic/politics/germany-europe/federal-states) [3](https://www.ch.ch/en) [4](https://www.usa.gov/state-governments) |
| `thin-a-geography-organisation-sizes` | order / medium (4) | Euro area → European Union → NATO → United Nations | [1](https://www.ecb.europa.eu/euro/intro/html/index.en.html) [2](https://www.nato.int/cps/en/natohq/topics_52044.htm) [3](https://news.un.org/en/node/381552) [4](https://www.un.org/sites/un2.un.org/files/un_memberstates_2022.pdf) |
| `thin-a-geography-uk-nation-summits` | order / medium (4) | Slieve Donard → Scafell Pike → Yr Wyddfa (Snowdon) → Ben Nevis | [1](https://osmaps.com/discover/guides/county-tops-the-highest-points-in-every-uk-county) |
| `thin-a-geography-skyscrapers-hard` | order / hard (6) | Petronas Twin Towers → Taipei 101 → Shanghai Tower → Merdeka 118 | [1](https://www.skyscrapercenter.com/buildings) |
| `thin-a-geography-australian-state-areas` | order / hard (5) | Tasmania → Victoria → South Australia → Western Australia | [1](https://ga.gov.au/scientific-topics/national-location-information/dimensions/area-of-australia-states-and-territories) |
| `thin-a-geography-eu-accession` | order / hard (5) | Ireland → Greece → Finland → Croatia | [1](https://european-union.europa.eu/principles-countries-history/eu-countries_en) |

### Science (15)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `thin-a-science-earth-solar-day-hours` | estimate / easy (1) | 24 hours | [1](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) |
| `thin-a-science-heart-chambers` | estimate / easy (2) | 4 chambers | [1](https://www.bhf.org.uk/heart-health/how-your-heart-works/how-a-healthy-heart-works) [2](https://www.lhch.nhs.uk/adult-heart-surgery-the-normal-healthy-heart) |
| `thin-a-science-middle-ear-bones` | estimate / easy (2) | 3 bones | [1](https://www.nidcd.nih.gov/health/how-do-we-hear) |
| `thin-a-science-carbon-atomic-number` | estimate / medium (3) | 6 protons | [1](https://pubchem.ncbi.nlm.nih.gov/element/Carbon) [2](https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON) |
| `thin-a-science-copper-atomic-number` | estimate / medium (4) | 29 protons | [1](https://pubchem.ncbi.nlm.nih.gov/element/Copper) [2](https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON) |
| `thin-a-science-dwarf-planet-count` | estimate / medium (4) | 5 dwarf planets | [1](https://science.nasa.gov/dwarf-planets/) |
| `thin-a-science-uranium-atomic-number` | estimate / hard (5) | 92 protons | [1](https://pubchem.ncbi.nlm.nih.gov/element/Uranium) [2](https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON) |
| `thin-a-science-earth-mean-radius` | estimate / hard (6) | 6371 km | [1](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) |
| `thin-a-science-iron-melting-point` | estimate / hard (6) | 1538 °C | [1](https://pubchem.ncbi.nlm.nih.gov/element/Iron) [2](https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON) |
| `thin-a-science-atmosphere-layers` | order / medium (4) | Troposphere → Stratosphere → Mesosphere → Thermosphere | [1](https://www.noaa.gov/jetstream/atmosphere/layers-of-atmosphere) |
| `thin-a-science-metal-density` | order / medium (4) | Aluminium → Iron → Lead → Gold | [1](https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON) |
| `thin-a-science-noble-gas-atomic-numbers` | order / medium (4) | Neon → Argon → Krypton → Xenon | [1](https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON) |
| `thin-a-science-metal-melting-points` | order / hard (5) | Mercury → Lead → Iron → Tungsten | [1](https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON) |
| `thin-a-science-outer-world-discoveries` | order / hard (6) | Uranus → Neptune → Pluto → Eris | [1](https://ssd.jpl.nasa.gov/planets/discovery.html) [2](https://science.nasa.gov/dwarf-planets/) |
| `thin-a-science-dwarf-planet-distance` | order / hard (5) | Ceres → Pluto → Haumea → Eris | [1](https://science.nasa.gov/dwarf-planets/) |

### Food (16)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `thin-a-food-nhs-five-a-day` | estimate / easy (1) | 5 portions | [1](https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/eating-a-balanced-diet/) |
| `thin-a-food-nhs-fish-portions` | estimate / easy (2) | 2 portions | [1](https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/eating-a-balanced-diet/) |
| `thin-a-food-nhs-women-calories` | estimate / easy (2) | 2000 kcal | [1](https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/eight-tips-for-healthy-eating/) |
| `thin-a-food-nhs-salt-limit` | estimate / medium (3) | 6 grams | [1](https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/eight-tips-for-healthy-eating/) |
| `thin-a-food-nhs-portion-grams` | estimate / medium (3) | 80 grams | [1](https://www.nhs.uk/live-well/eat-well/5-a-day/5-a-day-what-counts/) |
| `thin-a-food-fridge-maximum` | estimate / medium (4) | 5 °C | [1](https://www.gov.uk/government/publications/how-to-chill-freeze-and-defrost-food-safely/how-to-chill-freeze-and-defrost-food-safely) |
| `thin-a-food-nhs-fibre` | estimate / hard (5) | 30 grams | [1](https://www.nhs.uk/live-well/eat-well/digestive-health/how-to-get-more-fibre-into-your-diet/) [2](https://assets.publishing.service.gov.uk/media/5a749fece5274a44083b82d8/government_dietary_recommendations.pdf) |
| `thin-a-food-nhs-red-meat-limit` | estimate / hard (5) | 70 grams | [1](https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/eating-a-balanced-diet/) |
| `thin-a-food-nhs-juice-limit` | estimate / hard (5) | 150 ml | [1](https://www.nhs.uk/live-well/eat-well/5-a-day/5-a-day-what-counts/) |
| `thin-a-food-safety-temperatures` | order / medium (4) | Freezer setting in UK food-safety guidance → Top of the recommended fridge range → Top of the food “danger zone” → Boiling point of water at sea level | [1](https://www.gov.uk/government/publications/how-to-chill-freeze-and-defrost-food-safely/how-to-chill-freeze-and-defrost-food-safely) [2](https://iapws.org/faqs/faq1) |
| `thin-a-food-caffeine-common` | order / medium (4) | 50g bar of plain milk chocolate → Can of cola → Cup of tea → Cup of instant coffee | [1](https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/) |
| `thin-a-food-energy-by-age` | order / medium (4) | Girl aged 7–10 → Boy aged 7–10 → Woman aged 19–64 → Man aged 19–64 | [1](https://assets.publishing.service.gov.uk/media/5a749fece5274a44083b82d8/government_dietary_recommendations.pdf) |
| `thin-a-food-caffeine-hard` | order / hard (6) | 50g bar of plain dark chocolate → Can of cola → Cup of tea → 250ml can of energy drink | [1](https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/) |
| `thin-a-food-women-daily-figures` | order / hard (6) | Salt (maximum) → Saturated fat (maximum) → Fibre → Protein | [1](https://assets.publishing.service.gov.uk/media/5a749fece5274a44083b82d8/government_dietary_recommendations.pdf) |
| `thin-a-food-men-daily-figures` | order / hard (5) | Saturated fat (maximum) → Free sugars (maximum) → Protein → Total fat (maximum) | [1](https://assets.publishing.service.gov.uk/media/5a749fece5274a44083b82d8/government_dietary_recommendations.pdf) |
| `thin-a-food-chilling-temperatures` | order / hard (5) | Freezer setting → Lowest recommended fridge setting → Highest recommended fridge setting → Start of the “danger zone” | [1](https://www.gov.uk/government/publications/how-to-chill-freeze-and-defrost-food-safely/how-to-chill-freeze-and-defrost-food-safely) |

### Music (17)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `thin-a-music-now-and-then-year` | estimate / medium (3) | 2023 year | [1](https://www.officialcharts.com/artist/10363/beatles/) |
| `thin-a-music-spice-girls-number-ones` | estimate / medium (4) | 9 number ones | [1](https://www.officialcharts.com/artist/1633/spice-girls/) |
| `thin-a-music-sgt-pepper-year` | estimate / medium (4) | 1967 year | [1](https://www.thebeatles.com/albums) |
| `thin-a-music-beatles-number-ones` | estimate / hard (5) | 18 number ones | [1](https://www.officialcharts.com/artist/10363/beatles/) [2](https://www.officialcharts.com/chart-news/artists-with-the-most-number-1-singles-on-the-uk-chart__23765/) |
| `thin-a-music-bryan-adams-weeks` | estimate / hard (5) | 16 weeks | [1](https://www.officialcharts.com/chart-news/the-songs-that-spent-the-longest-at-number-1__14522/) |
| `thin-a-music-glastonbury-first-year` | estimate / hard (5) | 1970 year | [1](https://www.glastonburyfestivals.co.uk/history/) |
| `thin-a-music-i-believe-weeks` | estimate / hard (6) | 18 weeks | [1](https://www.officialcharts.com/chart-news/the-songs-that-spent-the-longest-at-number-1__14522/) |
| `thin-a-music-first-number-one-eras` | order / easy (2) | The Beatles → Queen → Wham! → Spice Girls | [1](https://www.officialcharts.com/artist/10363/beatles/) [2](https://www.officialcharts.com/artist/21275/queen/) [3](https://www.officialcharts.com/artist/19823/wham/) [4](https://www.officialcharts.com/artist/1633/spice-girls/) |
| `thin-a-music-beatles-albums-easy` | order / easy (2) | Please Please Me → Help! → Sgt Pepper’s Lonely Hearts Club Band → Abbey Road | [1](https://www.thebeatles.com/albums) |
| `thin-a-music-beatles-singles-easy` | order / easy (2) | She Loves You → Help! → Hey Jude → Now and Then | [1](https://www.officialcharts.com/artist/10363/beatles/) |
| `thin-a-music-number-one-counts` | order / medium (3) | Wham! → Queen → Spice Girls → The Beatles | [1](https://www.officialcharts.com/artist/19823/wham/) [2](https://www.officialcharts.com/artist/21275/queen/) [3](https://www.officialcharts.com/artist/1633/spice-girls/) [4](https://www.officialcharts.com/artist/10363/beatles/) |
| `thin-a-music-spice-girls-singles` | order / medium (4) | Wannabe → Spice Up Your Life → Viva Forever → Holler/Let Love Lead the Way | [1](https://www.officialcharts.com/artist/1633/spice-girls/) |
| `thin-a-music-most-number-ones` | order / medium (4) | Elvis Presley → The Beatles → Madonna → ABBA | [1](https://www.officialcharts.com/chart-news/artists-with-the-most-number-1-singles-on-the-uk-chart__23765/) |
| `thin-a-music-beatles-albums-hard` | order / hard (6) | With the Beatles → Beatles for Sale → Rubber Soul → Revolver | [1](https://www.thebeatles.com/albums) |
| `thin-a-music-weeks-at-number-one` | order / hard (5) | “I Will Always Love You” by Whitney Houston → “Love Is All Around” by Wet Wet Wet → “(Everything I Do) I Do It for You” by Bryan Adams → “I Believe” by Frankie Laine | [1](https://www.officialcharts.com/chart-news/the-songs-that-spent-the-longest-at-number-1__14522/) |
| `thin-a-music-beatles-singles-hard` | order / hard (6) | Can’t Buy Me Love → Paperback Writer → Lady Madonna → The Ballad of John and Yoko | [1](https://www.officialcharts.com/artist/10363/beatles/) |
| `thin-a-music-wham-number-ones` | order / hard (6) | Wake Me Up Before You Go-Go → Freedom → I’m Your Man → The Edge of Heaven | [1](https://www.officialcharts.com/artist/19823/wham/) |

### General (9)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `thin-a-general-two-pound-coin-weight` | estimate / hard (5) | 12 grams | [1](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/two-pound-coin-designs/) |
| `thin-a-general-dodecahedron-edges` | estimate / hard (6) | 30 edges | [1](https://mathworld.wolfram.com/PlatonicSolid.html) |
| `thin-a-general-si-prefixes-large` | order / medium (3) | Kilo → Mega → Giga → Tera | [1](https://www.bipm.org/en/measurement-units/si-prefixes) |
| `thin-a-general-coin-diameters` | order / medium (4) | 5p → 20p → 10p → £2 | [1](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/five-pence-coin-designs/) [2](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/twenty-pence-coin-designs/) [3](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/ten-pence-coin-designs/) [4](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/two-pound-coin-designs/) |
| `thin-a-general-platonic-faces` | order / medium (4) | Tetrahedron → Cube → Octahedron → Dodecahedron | [1](https://mathworld.wolfram.com/PlatonicSolid.html) |
| `thin-a-general-coin-diameters-hard` | order / hard (6) | 20p → £1 → 10p → 50p | [1](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/twenty-pence-coin-designs/) [2](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/one-pound-coin-designs/) [3](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/ten-pence-coin-designs/) [4](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/fifty-pence-coin-designs/) |
| `thin-a-general-coin-weights` | order / hard (6) | 20p → 10p → 50p → £1 | [1](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/twenty-pence-coin-designs/) [2](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/ten-pence-coin-designs/) [3](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/fifty-pence-coin-designs/) [4](https://www.royalmint.com/collect/collector-resources/designs-and-specifications/one-pound-coin-designs/) |
| `thin-a-general-si-prefixes-small` | order / hard (5) | Deci → Deca → Hecto → Kilo | [1](https://www.bipm.org/en/measurement-units/si-prefixes) |
| `thin-a-general-platonic-vertices` | order / hard (6) | Tetrahedron → Octahedron → Cube → Dodecahedron | [1](https://mathworld.wolfram.com/PlatonicSolid.html) |
