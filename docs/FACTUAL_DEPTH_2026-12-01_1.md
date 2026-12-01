# Factual depth, batch 1 — 1 December 2026

## Scope and result

Every shared-trivia estimate and ordering cell (category × format × band) already held at least five questions. This batch deepens six everyday topics so a group can play one genre for several fresh games: **every estimate and ordering cell in History, General Knowledge, Science & Nature, Geography, Food & Drink and Games now deals at least ten questions in each band** through the real selector `makeQuestions(topic, Infinity, new Set(), format, …, band)`.

It adds **150 source-reviewed records** (80 estimates, 70 orders) in `verified-depth-1-2026-12-01.js` (`reviewedDepthOne`, ids prefixed `depth1-`). They join the shared bank through the same `reviewedFormats` loop in `questions.js` as the thin-cell packs, so they use the normal draw, history and citation paths (`verifiedSourceFor`). Bands follow `inQuestionBand`: easy = grades 1–2, medium = 3–4, hard = 5–6.

The other seven topics in the brief (World News, Christmas, Entertainment, Music, Books, Technology, Art) were **not** deepened in this batch; their cells still hold five per band. Finishing six topics properly was preferred to thin coverage everywhere. No existing record, scoring engine, `public/content-date.js` (`factsCheckedOn`) or `public/content-updates.js` was changed: this is a bounded addition, not a whole-bank re-check.

Records per category: History 30, General Knowledge 20, Science & Nature 25, Geography 30, Food & Drink 25, Games 20.

## Cell counts before and after

Counts from the real selector; “before” is `main` at `12c2a0a`.

| Topic | est. easy | est. medium | est. hard | order easy | order medium | order hard |
| --- | --- | --- | --- | --- | --- | --- |
| History | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** |
| General | 10 | 5 → **10** | 5 → **10** | 10 | 5 → **10** | 5 → **10** |
| Science | 5 → **10** | 5 → **10** | 5 → **10** | 10 | 5 → **10** | 5 → **10** |
| Geography | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** | 5 → **10** |
| Food | 5 → **10** | 5 → **10** | 5 → **10** | 10 | 5 → **10** | 5 → **10** |
| Games | 10 | 5 → **10** | 5 → **10** | 14 | 5 → **10** | 5 → **10** |

Across the ordinary pool (Mixed Bag without Christmas or specialist packs), estimates rise from 281 to 361 and orders from 284 to 354. So Close and Way Off fall back on shared estimates, so their ordinary supply rises from 365 to 445. `node scripts/content-inventory.mjs` reports no thin (≤3) estimate or ordering cell and no authored-grade errors.

## Method

- **Sources opened.** Every fact was read on the cited page, mostly fetched directly: the Royal Family’s list of monarchs and its Henry VIII, Charles I and Diana pages; GOV.UK’s past prime ministers; English Heritage’s Story of England; the Library of Congress; the Royal Mint Museum; the White House presidents list; the Weights and Measures Act 1985, Schedule 1 (legislation.gov.uk); the Highway Code stopping-distance chart; Wolfram MathWorld; the Met Office; the National Park Service Mohs table; IUPAC’s CIAAW atomic-weights table; the NIST Chemistry WebBook and NIST temperature page; the National Cancer Institute’s SEER training modules; NASA’s Earth fact sheet; the US EPA Great Lakes table; 4 U.S.C. § 1; the EU and Government of Canada flag pages; National Parks UK; the ONS geography pages; Ordnance Survey’s county tops; World Bank indicators SP.POP.TOTL and AG.SRF.TOTL.K2 (2024); the Food Standards Agency; the Eatwell Guide model report and front-of-pack guidance (GOV.UK); NHS pages on weaning, sugar, alcohol units and vitamins; Regulation 1169/2011 Annexes XIII and XIV (legislation.gov.uk); the FIDE Laws of Chess; Hasbro’s Yahtzee and Monopoly rules; Mattel’s Basic UNO rules; the CATAN base rules; and Nintendo’s company history. No answer rests on memory alone.
- **Derived answers.** Eight answers are simple arithmetic from a cited figure and carry `answerMethod: 'derived'` with the working: pints per gallon, furlongs per mile, the Roman-numeral values (from MathWorld’s subtractive rule), atom counts from NIST formulas, the number of food hygiene ratings (0–5), and the chess starting counts.
- **Time-sensitive facts.** Population figures name 2024 and the World Bank; counts that can change (UK national parks, London boroughs, ONS regions) carry `mayChange: true, asOf: '2026-12-01'`.
- **Estimates** state their unit, rounding and scope, with a min/max that contains the answer. **Orders** have four distinct items on one stated measure, with the direction given.
- **Duplicates.** Before adding a fact, the shared trivia (every topic and format, dumped through the selectors) and the raw text of every root bank (So Close, More or Less, Rare Find, numeric distractors, verified packs, trivia levels) were searched by keyword and by prompt similarity. Prompt identity is unique against every bank, so fact-identity deduplication cannot hide a new row. Ordering answers were also compared with existing ordering answers; the only overlap is the four Great Lakes, which already appear ordered by surface area and here are ordered by depth and by shoreline (different orders).

## Tests

`test/depth-cells-1.test.js` checks, through the real selectors, that:

- the pack covers exactly the six finished topics, with only estimate and ordering records;
- all 36 estimate/order cells in those topics deal at least ten in-band questions;
- every record has a unique `depth1-` id and prompt identity, https sources, evidence, scope, a grade inside its band, review dates of 2026-12-01, an `asOf` date when it may change and a derivation when derived; estimates sit strictly inside their range; orders have four distinct items; `questionLevelAudit()` is clean;
- no prompt shares its wording with another question in any bank (twelve shuffled draws per cell and in Mixed Bag always deal the authored answer);
- each record is reachable with its authored answer, grade, unit and source.

One existing fixture changed because of the additions: `test/play-controls.test.js` expected Team Showdown’s General/order/hard supply to be exactly 5 with counts `[5]`. That cell now holds ten, so the test reads the live supply from the real selector, checks it is at least ten, and keeps the guard that `settingsOptions` offers that supply and caps every offered count to it.

## Left out, and why

- **Duplicates caught in review.** These planned estimates were already asked in So Close and were replaced: the year Queen Victoria became queen, Decimal Day’s year, yards in a mile, grams in a pound, millilitres in a pint and metres in a mile. Also dropped as already asked: Henry VIII’s six wives, the years the First World War began and the Second World War ended, the Acts of Union year, Waterloo and Culloden years, the Peasants’ Revolt year, the number of faces of an icosahedron, ounces in a pound, adult lungs, the Statue of Liberty’s height, the Channel Tunnel’s length, the US and Chinese flag stars, CATAN’s terrain hexes, and the heights of Ben Nevis and Yr Wyddfa.
- **Henry VIII’s reign length.** The Royal Family page gives his accession only as 1509, and the rounded length depends on the month, so his death year (28 January 1547, stated on the page) is asked instead.
- **Pages that could not be read.** parliament.uk Living Heritage (Acts of Union with Ireland, Reform Acts), Historic Royal Palaces, the National Archives’ Gunpowder Plot page, berlin.de, the Australian and New Zealand flag pages, the Pentagon tours page, London Councils, the Royal Mint coin specifications (queue page), PubChem (busy), the CERN web-history page, YouTube and Meta company pages, and the Imperial War Museum rationing page all refused or failed. Facts that depended only on them were left out.
- **Not authoritative enough or ambiguous.** CIA World Factbook (retired in February 2026); Lake Ontario figures (the EPA table now labels it differently, so it was avoided); France’s World Bank area (includes overseas departments); US vs China area (contested); the USGS geologic time chart (image only); Scrabble tile distribution (only a cartridge manual was found).
- **Topics not reached:** World News, Christmas, Entertainment, Music, Books, Technology and Art remain at five per band. Technology research had started (RFC 9110 status codes, IANA port numbers, IEEE EUI-48, Google’s and Spotify’s company pages, Wikipedia’s launch date) but not enough easy ordering questions could be sourced in this batch.

## Every record

### History (30)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth1-history-kings-called-henry` | estimate / easy (2) | 8 kings | [1](https://www.royal.uk/kings-and-queens-1066) |
| `depth1-history-kings-called-george` | estimate / easy (2) | 6 kings | [1](https://www.royal.uk/kings-and-queens-1066) |
| `depth1-history-kings-called-william` | estimate / easy (2) | 4 kings | [1](https://www.royal.uk/kings-and-queens-1066) |
| `depth1-history-charles-iii-accession-year` | estimate / easy (1) | 2022 year | [1](https://www.thegazette.co.uk/death-of-queen-elizabeth-ii) |
| `depth1-history-diana-death-year` | estimate / easy (2) | 1997 year | [1](https://www.royal.uk/diana-princess-wales) |
| `depth1-history-thatcher-first-pm-year` | estimate / medium (3) | 1979 year | [1](https://www.gov.uk/government/history/past-prime-ministers) |
| `depth1-history-victoria-death-year` | estimate / medium (3) | 1901 year | [1](https://www.royal.uk/kings-and-queens-1066) |
| `depth1-history-columbus-first-voyage-year` | estimate / medium (3) | 1492 year | [1](https://www.loc.gov/exhibits/1492/columbus.html) |
| `depth1-history-kings-called-edward` | estimate / medium (3) | 8 kings | [1](https://www.royal.uk/kings-and-queens-1066) |
| `depth1-history-henry-viii-accession-year` | estimate / medium (4) | 1509 year | [1](https://www.royal.uk/kings-and-queens-1066) [2](https://www.royal.uk/henry-viii) |
| `depth1-history-henry-viii-death-year` | estimate / hard (5) | 1547 year | [1](https://www.royal.uk/henry-viii) |
| `depth1-history-elizabeth-i-accession-year` | estimate / hard (5) | 1558 year | [1](https://www.royal.uk/kings-and-queens-1066) |
| `depth1-history-charles-i-execution-year` | estimate / hard (5) | 1649 year | [1](https://www.royal.uk/charles-i) [2](https://www.royal.uk/kings-and-queens-1066) |
| `depth1-history-restoration-year` | estimate / hard (5) | 1660 year | [1](https://www.royal.uk/charles-i) |
| `depth1-history-wellington-first-pm-year` | estimate / hard (6) | 1828 year | [1](https://www.gov.uk/government/history/past-prime-ministers/arthur-wellesley-1st-duke-of-wellington) |
| `depth1-history-english-heritage-periods-easy` | order / easy (2) | Roman → Tudor → Georgian → Victorian | [1](https://www.english-heritage.org.uk/learn/story-of-england/) |
| `depth1-history-royal-milestones-easy` | order / easy (2) | Henry VIII becomes king → Queen Victoria comes to the throne → Elizabeth II is crowned → Diana, Princess of Wales, dies | [1](https://www.royal.uk/kings-and-queens-1066) [2](https://www.royal.uk/the-queens-accession-and-coronation) [3](https://www.royal.uk/diana-princess-wales) |
| `depth1-history-long-span-easy` | order / easy (2) | Columbus first sails to the Americas → Queen Victoria dies → The UK switches to decimal money → Charles III becomes king | [1](https://www.loc.gov/exhibits/1492/columbus.html) [2](https://www.royal.uk/kings-and-queens-1066) [3](https://www.royalmintmuseum.org.uk/journal/history/decimalisation/) [4](https://www.thegazette.co.uk/death-of-queen-elizabeth-ii) |
| `depth1-history-kings-easy` | order / easy (2) | William the Conqueror → Richard the Lionheart → Henry VIII → George III | [1](https://www.royal.uk/kings-and-queens-1066) |
| `depth1-history-pm-recent-easy` | order / easy (2) | Margaret Thatcher → Gordon Brown → Boris Johnson → Keir Starmer | [1](https://www.gov.uk/government/history/past-prime-ministers) |
| `depth1-history-henry-viii-wives` | order / medium (4) | Anne Boleyn → Jane Seymour → Anne of Cleves → Catherine Parr | [1](https://www.royal.uk/henry-viii) |
| `depth1-history-english-heritage-periods-medium` | order / medium (3) | Early medieval → Medieval → Stuart → Georgian | [1](https://www.english-heritage.org.uk/learn/story-of-england/) |
| `depth1-history-pm-medium` | order / medium (3) | Margaret Thatcher → John Major → Gordon Brown → Theresa May | [1](https://www.gov.uk/government/history/past-prime-ministers) |
| `depth1-history-us-presidents-medium` | order / medium (3) | Thomas Jefferson → Franklin D. Roosevelt → Ronald Reagan → Barack Obama | [1](https://bidenwhitehouse.archives.gov/about-the-white-house/presidents/) |
| `depth1-history-monarchs-medium` | order / medium (4) | Elizabeth I → Charles I → George I → Edward VII | [1](https://www.royal.uk/kings-and-queens-1066) |
| `depth1-history-pm-nineteenth-century` | order / hard (6) | Duke of Wellington → Sir Robert Peel → Benjamin Disraeli → Marquess of Salisbury | [1](https://www.gov.uk/government/history/past-prime-ministers) [2](https://www.gov.uk/government/history/past-prime-ministers/arthur-wellesley-1st-duke-of-wellington) |
| `depth1-history-pm-interwar-postwar` | order / hard (6) | Andrew Bonar Law → Neville Chamberlain → Sir Anthony Eden → Sir Alec Douglas-Home | [1](https://www.gov.uk/government/history/past-prime-ministers) |
| `depth1-history-later-plantagenets` | order / hard (6) | Henry III → Edward II → Richard II → Henry VI | [1](https://www.royal.uk/kings-and-queens-1066) |
| `depth1-history-stuarts-to-hanover` | order / hard (5) | James I → Charles I → James II → George I | [1](https://www.royal.uk/kings-and-queens-1066) |
| `depth1-history-tudor-queens-1553` | order / hard (5) | Lady Jane Grey → Mary I → Elizabeth I → James I | [1](https://www.royal.uk/kings-and-queens-1066) |

### General Knowledge (20)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth1-general-pints-in-gallon` | estimate / medium (3) — derived | 8 pints | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-pounds-in-stone` | estimate / medium (3) | 14 pounds | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-yards-in-chain` | estimate / medium (4) | 22 yards | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-furlongs-in-mile` | estimate / medium (4) — derived | 8 furlongs | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-stopping-distance-30mph` | estimate / medium (4) | 23 metres | [1](https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158) [2](https://assets.publishing.service.gov.uk/media/65f828c3fc7fcf0011c647f9/the-highway-code-stopping-distance.jpg) |
| `depth1-general-pounds-in-ton` | estimate / hard (6) | 2240 pounds | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-acres-in-square-mile` | estimate / hard (5) | 640 acres | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-pounds-in-hundredweight` | estimate / hard (5) | 112 pounds | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-square-yards-in-acre` | estimate / hard (6) | 4840 square yards | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-stopping-distance-70mph` | estimate / hard (6) | 96 metres | [1](https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158) [2](https://assets.publishing.service.gov.uk/media/65f828c3fc7fcf0011c647f9/the-highway-code-stopping-distance.jpg) |
| `depth1-general-imperial-lengths` | order / medium (3) | Inch → Foot → Yard → Mile | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-metric-volumes` | order / medium (3) | Millilitre → Centilitre → Decilitre → Litre | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-polygon-names` | order / medium (4) | Heptagon → Octagon → Decagon → Dodecagon | [1](https://mathworld.wolfram.com/Polygon.html) |
| `depth1-general-imperial-weights` | order / medium (4) | Ounce → Pound → Stone → Hundredweight | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-imperial-capacity` | order / medium (4) | Fluid ounce → Pint → Quart → Gallon | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-metric-areas` | order / hard (5) | Square metre → Are → Decare → Hectare | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-old-lengths` | order / hard (6) | Yard → Chain → Furlong → Mile | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-old-capacities` | order / hard (6) | Pint → Gallon → Peck → Bushel | [1](https://www.legislation.gov.uk/ukpga/1985/72/schedule/1) |
| `depth1-general-stopping-distance-parts` | order / hard (6) | Braking distance at 30 mph → Thinking distance at 70 mph → Braking distance at 40 mph → Braking distance at 50 mph | [1](https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158) [2](https://assets.publishing.service.gov.uk/media/65f828c3fc7fcf0011c647f9/the-highway-code-stopping-distance.jpg) |
| `depth1-general-roman-subtractive` | order / hard (6) — derived | XL → XC → CD → CM | [1](https://mathworld.wolfram.com/RomanNumerals.html) |

### Science & Nature (25)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth1-science-rainbow-colours` | estimate / easy (1) | 7 colours | [1](https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/rainbows) |
| `depth1-science-diamond-mohs` | estimate / easy (2) | 10 Mohs number | [1](https://www.nps.gov/articles/mohs-hardness-scale.htm) |
| `depth1-science-water-molecule-atoms` | estimate / easy (2) — derived | 3 atoms | [1](https://webbook.nist.gov/cgi/cbook.cgi?Name=water&Units=SI) |
| `depth1-science-hydrogen-atomic-number` | estimate / easy (2) | 1 atomic number | [1](https://ciaaw.org/atomic-weights.htm) |
| `depth1-science-carbon-dioxide-oxygen-atoms` | estimate / easy (2) | 2 atoms | [1](https://webbook.nist.gov/cgi/cbook.cgi?Name=carbon%20dioxide&Units=SI) |
| `depth1-science-total-ribs` | estimate / medium (3) | 24 ribs | [1](https://training.seer.cancer.gov/anatomy/skeletal/divisions/axial.html) |
| `depth1-science-oxygen-atomic-number` | estimate / medium (3) | 8 atomic number | [1](https://ciaaw.org/atomic-weights.htm) |
| `depth1-science-methane-hydrogen-atoms` | estimate / medium (3) | 4 atoms | [1](https://webbook.nist.gov/cgi/cbook.cgi?Name=methane&Units=SI) |
| `depth1-science-quartz-mohs` | estimate / medium (4) | 7 Mohs number | [1](https://www.nps.gov/articles/mohs-hardness-scale.htm) |
| `depth1-science-right-lung-lobes` | estimate / medium (4) | 3 lobes | [1](https://training.seer.cancer.gov/anatomy/respiratory/passages/bronchi.html) |
| `depth1-science-water-boils-kelvin` | estimate / hard (6) | 373 kelvin | [1](https://www.nist.gov/pml/owm/si-units-temperature) |
| `depth1-science-neck-vertebrae` | estimate / hard (5) | 7 vertebrae | [1](https://training.seer.cancer.gov/anatomy/skeletal/divisions/axial.html) |
| `depth1-science-nitrogen-share-air` | estimate / hard (5) | 78 % | [1](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) |
| `depth1-science-oxygen-share-air` | estimate / hard (5) | 21 % | [1](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) |
| `depth1-science-axial-skeleton-bones` | estimate / hard (6) | 80 bones | [1](https://training.seer.cancer.gov/anatomy/skeletal/divisions/axial.html) |
| `depth1-science-rainbow-wavelength` | order / medium (3) | Red → Yellow → Blue → Violet | [1](https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/rainbows) |
| `depth1-science-mohs-common` | order / medium (3) | Talc → Calcite → Quartz → Diamond | [1](https://www.nps.gov/articles/mohs-hardness-scale.htm) |
| `depth1-science-atomic-number-medium` | order / medium (4) | Sodium → Chlorine → Iron → Silver | [1](https://ciaaw.org/atomic-weights.htm) |
| `depth1-science-air-major-gases` | order / medium (4) | Nitrogen → Oxygen → Argon → Carbon dioxide | [1](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) |
| `depth1-science-molecule-atoms-medium` | order / medium (4) — derived | Water → Ammonia → Methane → Ethanol | [1](https://webbook.nist.gov/cgi/cbook.cgi?Name=water&Units=SI) [2](https://webbook.nist.gov/cgi/cbook.cgi?Name=ammonia&Units=SI) [3](https://webbook.nist.gov/cgi/cbook.cgi?Name=methane&Units=SI) [4](https://webbook.nist.gov/cgi/cbook.cgi?Name=ethanol&Units=SI) |
| `depth1-science-mohs-hard` | order / hard (6) | Gypsum → Fluorite → Orthoclase → Topaz | [1](https://www.nps.gov/articles/mohs-hardness-scale.htm) |
| `depth1-science-atomic-number-hard` | order / hard (6) | Tin → Iodine → Platinum → Lead | [1](https://ciaaw.org/atomic-weights.htm) |
| `depth1-science-air-trace-gases` | order / hard (6) | Argon → Carbon dioxide → Neon → Helium | [1](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) |
| `depth1-science-spine-bone-counts` | order / hard (6) | Lumbar vertebrae → Cervical vertebrae → Thoracic vertebrae → Ribs | [1](https://training.seer.cancer.gov/anatomy/skeletal/divisions/axial.html) |
| `depth1-science-molecule-atoms-hard` | order / hard (6) — derived | Methane → Ethanol → Glucose → Sucrose | [1](https://webbook.nist.gov/cgi/cbook.cgi?Name=methane&Units=SI) [2](https://webbook.nist.gov/cgi/cbook.cgi?Name=ethanol&Units=SI) [3](https://webbook.nist.gov/cgi/cbook.cgi?Name=glucose&Units=SI) [4](https://webbook.nist.gov/cgi/cbook.cgi?Name=sucrose&Units=SI) |

### Geography (30)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth1-geography-great-lakes-count` | estimate / easy (1) | 5 lakes | [1](https://www.epa.gov/greatlakes/physical-features-great-lakes) |
| `depth1-geography-us-flag-stripes` | estimate / easy (2) | 13 stripes | [1](https://www.law.cornell.edu/uscode/text/4/1) |
| `depth1-geography-eu-flag-stars` | estimate / easy (2) | 12 stars | [1](https://european-union.europa.eu/principles-countries-history/symbols/european-flag_en) |
| `depth1-geography-canada-maple-points` | estimate / easy (2) | 11 points | [1](https://www.canada.ca/en/canadian-heritage/services/flag-canada-history.html) |
| `depth1-geography-uk-national-parks` | estimate / easy (2) — as of 2026-12-01 | 15 national parks | [1](https://www.nationalparks.uk/) |
| `depth1-geography-london-boroughs` | estimate / medium (3) — as of 2026-12-01 | 32 boroughs | [1](https://www.ons.gov.uk/methodology/geography/ukgeographies/administrativegeography/england) |
| `depth1-geography-english-regions` | estimate / medium (4) — as of 2026-12-01 | 9 regions | [1](https://www.ons.gov.uk/methodology/geography/ukgeographies/administrativegeography/england) |
| `depth1-geography-scafell-pike-height` | estimate / medium (4) | 978 metres | [1](https://osmaps.com/discover/guides/county-tops-the-highest-points-in-every-uk-county) |
| `depth1-geography-slieve-donard-height` | estimate / medium (4) | 850 metres | [1](https://osmaps.com/discover/guides/county-tops-the-highest-points-in-every-uk-county) |
| `depth1-geography-canada-population-2024` | estimate / medium (4) — as of 2026-12-01 | 41 million people | [1](https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&date=2024&per_page=400) |
| `depth1-geography-japan-population-2024` | estimate / hard (5) — as of 2026-12-01 | 124 million people | [1](https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&date=2024&per_page=400) |
| `depth1-geography-pen-y-fan-height` | estimate / hard (5) | 886 metres | [1](https://osmaps.com/discover/guides/county-tops-the-highest-points-in-every-uk-county) |
| `depth1-geography-ben-macdhui-height` | estimate / hard (6) | 1309 metres | [1](https://osmaps.com/discover/guides/county-tops-the-highest-points-in-every-uk-county) |
| `depth1-geography-lake-erie-max-depth` | estimate / hard (6) | 64 metres | [1](https://www.epa.gov/greatlakes/physical-features-great-lakes) |
| `depth1-geography-lake-superior-retention` | estimate / hard (6) | 191 years | [1](https://www.epa.gov/greatlakes/physical-features-great-lakes) |
| `depth1-geography-area-easy` | order / easy (2) | United Kingdom → Australia → Canada → Russia | [1](https://api.worldbank.org/v2/country/all/indicator/AG.SRF.TOTL.K2?format=json&date=2022:2024&per_page=1000) |
| `depth1-geography-population-easy` | order / easy (2) — as of 2026-12-01 | Ireland → United Kingdom → United States → India | [1](https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&date=2024&per_page=400) |
| `depth1-geography-population-easy-two` | order / easy (2) — as of 2026-12-01 | Iceland → Sweden → Germany → Brazil | [1](https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&date=2024&per_page=400) |
| `depth1-geography-area-easy-two` | order / easy (2) | Belgium → Italy → India → China | [1](https://api.worldbank.org/v2/country/all/indicator/AG.SRF.TOTL.K2?format=json&date=2022:2024&per_page=1000) |
| `depth1-geography-uk-heights-easy` | order / easy (2) | Leith Hill → Kinder Scout → Snowdon (Yr Wyddfa) → Ben Nevis | [1](https://osmaps.com/discover/guides/county-tops-the-highest-points-in-every-uk-county) |
| `depth1-geography-population-medium` | order / medium (4) — as of 2026-12-01 | Portugal → Netherlands → Australia → Canada | [1](https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&date=2024&per_page=400) |
| `depth1-geography-population-medium-two` | order / medium (4) — as of 2026-12-01 | Germany → Japan → Nigeria → India | [1](https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&date=2024&per_page=400) |
| `depth1-geography-area-medium` | order / medium (4) | Belgium → Portugal → United Kingdom → Spain | [1](https://api.worldbank.org/v2/country/all/indicator/AG.SRF.TOTL.K2?format=json&date=2022:2024&per_page=1000) |
| `depth1-geography-area-medium-two` | order / medium (4) | Kenya → South Africa → Algeria → Australia | [1](https://api.worldbank.org/v2/country/all/indicator/AG.SRF.TOTL.K2?format=json&date=2022:2024&per_page=1000) |
| `depth1-geography-scottish-bens` | order / medium (4) | Ben Lomond → Ben Lawers → Ben Macdhui → Ben Nevis | [1](https://osmaps.com/discover/guides/county-tops-the-highest-points-in-every-uk-county) |
| `depth1-geography-great-lakes-depth` | order / hard (5) | Lake Erie → Lake Huron → Lake Michigan → Lake Superior | [1](https://www.epa.gov/greatlakes/physical-features-great-lakes) |
| `depth1-geography-great-lakes-shoreline` | order / hard (6) | Lake Erie → Lake Michigan → Lake Superior → Lake Huron | [1](https://www.epa.gov/greatlakes/physical-features-great-lakes) |
| `depth1-geography-population-close` | order / hard (6) — as of 2026-12-01 | France → United Kingdom → Germany → Türkiye | [1](https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&date=2024&per_page=400) |
| `depth1-geography-area-close` | order / hard (6) | United Kingdom → New Zealand → Italy → Germany | [1](https://api.worldbank.org/v2/country/all/indicator/AG.SRF.TOTL.K2?format=json&date=2022:2024&per_page=1000) |
| `depth1-geography-uk-heights-hard` | order / hard (6) | Kinder Scout → Pen y Fan → Ben Lomond → Scafell Pike | [1](https://osmaps.com/discover/guides/county-tops-the-highest-points-in-every-uk-county) |

### Food & Drink (25)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth1-food-hygiene-top-rating` | estimate / easy (1) | 5 rating | [1](https://www.food.gov.uk/business-guidance/food-hygiene-ratings-for-businesses) |
| `depth1-food-hygiene-rating-levels` | estimate / easy (2) — derived | 6 ratings | [1](https://www.food.gov.uk/business-guidance/food-hygiene-ratings-for-businesses) |
| `depth1-food-eatwell-segments` | estimate / easy (2) | 5 segments | [1](https://assets.publishing.service.gov.uk/media/5a7f73f7e5274a2e8ab4c461/eatwell_model_guide_report.pdf) |
| `depth1-food-weaning-age-months` | estimate / easy (2) | 6 months | [1](https://www.nhs.uk/baby/weaning-and-feeding/babys-first-solid-foods/) |
| `depth1-food-cows-milk-main-drink-months` | estimate / easy (2) | 12 months | [1](https://www.nhs.uk/baby/weaning-and-feeding/babys-first-solid-foods/) |
| `depth1-food-adult-free-sugars` | estimate / medium (3) | 30 grams | [1](https://www.nhs.uk/live-well/eat-well/food-types/how-does-sugar-in-our-diet-affect-our-health/) |
| `depth1-food-weekly-alcohol-units` | estimate / medium (3) | 14 units | [1](https://www.nhs.uk/live-well/alcohol-advice/calculating-alcohol-units/) |
| `depth1-food-protein-kcal-per-gram` | estimate / medium (3) | 4 kcal | [1](https://www.legislation.gov.uk/eur/2011/1169/annex/XIV) |
| `depth1-food-fat-kcal-per-gram` | estimate / medium (4) | 9 kcal | [1](https://www.legislation.gov.uk/eur/2011/1169/annex/XIV) |
| `depth1-food-vitamin-d-micrograms` | estimate / medium (4) | 10 micrograms | [1](https://www.nhs.uk/conditions/vitamins-and-minerals/vitamin-d/) |
| `depth1-food-alcohol-kcal-per-gram` | estimate / hard (5) | 7 kcal | [1](https://www.legislation.gov.uk/eur/2011/1169/annex/XIV) |
| `depth1-food-fibre-kcal-per-gram` | estimate / hard (6) | 2 kcal | [1](https://www.legislation.gov.uk/eur/2011/1169/annex/XIV) |
| `depth1-food-reference-intake-carbohydrate` | estimate / hard (6) | 260 grams | [1](https://www.legislation.gov.uk/eur/2011/1169/annex/XIII) |
| `depth1-food-reference-intake-sugars` | estimate / hard (5) | 90 grams | [1](https://www.legislation.gov.uk/eur/2011/1169/annex/XIII) |
| `depth1-food-free-sugars-age-7-10` | estimate / hard (5) | 24 grams | [1](https://www.nhs.uk/live-well/eat-well/food-types/how-does-sugar-in-our-diet-affect-our-health/) |
| `depth1-food-hygiene-descriptions` | order / medium (3) | Very good → Good → Generally satisfactory → Major improvement is necessary | [1](https://www.food.gov.uk/business-guidance/food-hygiene-ratings-for-businesses) |
| `depth1-food-eatwell-shares` | order / medium (4) | Oils and spreads → Dairy and alternatives → Beans, pulses, fish, eggs and meat → Fruit and vegetables | [1](https://assets.publishing.service.gov.uk/media/5a7f73f7e5274a2e8ab4c461/eatwell_model_guide_report.pdf) |
| `depth1-food-reference-intakes-small` | order / medium (4) | Salt → Saturates → Protein → Total fat | [1](https://www.legislation.gov.uk/eur/2011/1169/annex/XIII) |
| `depth1-food-energy-per-gram` | order / medium (4) | Fibre → Protein → Alcohol → Fat | [1](https://www.legislation.gov.uk/eur/2011/1169/annex/XIV) |
| `depth1-food-alcohol-units-medium` | order / medium (4) | Single 25ml shot of 40% spirits → Small 125ml glass of 12% wine → Pint of 5.2% lager → 750ml bottle of 13.5% wine | [1](https://www.nhs.uk/live-well/alcohol-advice/calculating-alcohol-units/) |
| `depth1-food-reference-intakes-large` | order / hard (6) | Saturates → Total fat → Sugars → Carbohydrate | [1](https://www.legislation.gov.uk/eur/2011/1169/annex/XIII) |
| `depth1-food-front-of-pack-high` | order / hard (6) | Salt → Saturates → Fat → Sugars | [1](https://assets.publishing.service.gov.uk/media/5a80cd03ed915d74e33fc7c5/FoP_Nutrition_labelling_UK_guidance.pdf) |
| `depth1-food-nhs-needs-d-to-calcium` | order / hard (6) | Vitamin D → Iron (men) → Vitamin C → Calcium | [1](https://www.nhs.uk/conditions/vitamins-and-minerals/vitamin-d/) [2](https://www.nhs.uk/conditions/vitamins-and-minerals/iron/) [3](https://www.nhs.uk/conditions/vitamins-and-minerals/vitamin-c/) [4](https://www.nhs.uk/conditions/vitamins-and-minerals/calcium/) |
| `depth1-food-nhs-needs-b12-to-zinc` | order / hard (6) | Vitamin B12 → Folate → Vitamin A (men) → Zinc (men) | [1](https://www.nhs.uk/conditions/vitamins-and-minerals/vitamin-b/) [2](https://www.nhs.uk/conditions/vitamins-and-minerals/vitamin-a/) [3](https://www.nhs.uk/conditions/vitamins-and-minerals/others/) |
| `depth1-food-alcohol-units-hard` | order / hard (5) | 275ml alcopop at 4.6% → 330ml bottle of 5% beer → 175ml glass of 12% wine → 440ml can of 5.5% lager | [1](https://www.nhs.uk/live-well/alcohol-advice/calculating-alcohol-units/) |

### Games (20)

| id | format / band (grade) | answer | source |
| --- | --- | --- | --- |
| `depth1-games-yahtzee-score` | estimate / medium (3) | 50 points | [1](https://www.hasbro.com/common/instruct/Yahtzee.pdf) |
| `depth1-games-yahtzee-boxes` | estimate / medium (4) | 13 boxes | [1](https://www.hasbro.com/common/instruct/Yahtzee.pdf) |
| `depth1-games-monopoly-starting-money` | estimate / medium (4) | 1500 dollars | [1](https://www.hasbro.com/common/instruct/monins.pdf) |
| `depth1-games-chess-repetition-claim` | estimate / medium (4) | 3 times | [1](https://handbook.fide.com/chapter/E012023) |
| `depth1-games-uno-deck-size` | estimate / medium (4) | 108 cards | [1](https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf) |
| `depth1-games-chess-fifty-move-claim` | estimate / hard (5) | 50 moves | [1](https://handbook.fide.com/chapter/E012023) |
| `depth1-games-chess-automatic-draw-moves` | estimate / hard (6) | 75 moves | [1](https://handbook.fide.com/chapter/E012023) |
| `depth1-games-chess-automatic-repetition` | estimate / hard (6) | 5 times | [1](https://handbook.fide.com/chapter/E012023) |
| `depth1-games-yahtzee-upper-target` | estimate / hard (6) | 63 points | [1](https://www.hasbro.com/common/instruct/Yahtzee.pdf) |
| `depth1-games-catan-development-cards` | estimate / hard (5) | 25 cards | [1](https://www.catan.com/sites/default/files/2021-06/catan_base_rules_2020_200707.pdf) |
| `depth1-games-yahtzee-lower-scores` | order / medium (4) | Full House → Small Straight → Large Straight → Yahtzee | [1](https://www.hasbro.com/common/instruct/Yahtzee.pdf) |
| `depth1-games-yahtzee-numbers` | order / medium (4) | Rolls allowed in a turn → Dice → Bonus chips in the box → Score-card boxes per game | [1](https://www.hasbro.com/common/instruct/Yahtzee.pdf) |
| `depth1-games-chess-starting-counts` | order / medium (3) — derived | Kings → Bishops → Pawns → All pieces and pawns | [1](https://handbook.fide.com/chapter/E012023) |
| `depth1-games-catan-player-pieces` | order / medium (4) | Cities per player → Settlements per player → Roads per player → Development cards | [1](https://www.catan.com/sites/default/files/2021-06/catan_base_rules_2020_200707.pdf) |
| `depth1-games-nintendo-milestones-medium` | order / medium (3) | Game & Watch → Super Famicom (Super Nintendo) → Wii → Nintendo Switch 2 | [1](https://www.nintendo.co.jp/corporate/en/history/index.html) |
| `depth1-games-chess-draw-numbers` | order / hard (5) | Repetition that allows a claim → Repetition that draws automatically → Moves that allow a claim → Moves that draw automatically | [1](https://handbook.fide.com/chapter/E012023) |
| `depth1-games-yahtzee-hard` | order / hard (6) | Full House → Small Straight → Upper-section bonus → Large Straight | [1](https://www.hasbro.com/common/instruct/Yahtzee.pdf) |
| `depth1-games-nintendo-handhelds-hard` | order / hard (6) | Nintendo DSi → Nintendo 3DS → Wii U → New Nintendo 3DS | [1](https://www.nintendo.co.jp/corporate/en/history/index.html) |
| `depth1-games-catan-components-hard` | order / hard (6) | Victory point cards → Harbour pieces → Knight cards → Number tokens | [1](https://www.catan.com/sites/default/files/2021-06/catan_base_rules_2020_200707.pdf) |
| `depth1-games-nintendo-early-hard` | order / hard (5) | Donkey Kong arcade game → Family Computer (NES) → Super Mario Bros. → Game Boy | [1](https://www.nintendo.co.jp/corporate/en/history/index.html) |
