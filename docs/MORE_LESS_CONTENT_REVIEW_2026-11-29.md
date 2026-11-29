# More or Less: approachable content and full deck review

Reviewed on **29 November 2026**. Scope: the complete More or Less comparison deck, including all 29 pre-existing questions and 24 new Easy questions. This is a content review, not a claim that the branch has been merged, deployed or playtested with a group.

## What changed and why

The previous deck contained 29 comparisons, but none at level 1 and only two at level 2. Both nominally Easy questions involved Venus; one also required knowing the duration of Expo 2025 Osaka. Most of the remaining deck uses close measurements or specialist records. That explains the mismatch between an approachable quick start and the questions available to it.

The new [Easy pack](../more-less-pack-easy-2026-11-29.js) adds 24 original comparisons across eleven topic groups. Twelve are level 1 and twelve level 2; twelve ask for the smaller quantity and twelve for the larger. Familiar contexts and clear differences take priority over exact-number recall. The pack includes sport, animals, games, everyday objects, music, geography, space, science, history, film and the human body. It avoids a run of elementary unit conversions.

The old Earth/Venus orbital-period comparison moves from level 2 to **3**. The Osaka/Venus duration comparison moves from level 2 to **4**. Their IDs, measurements and correct answers stay intact, preserving saved question history. These are editorial difficulty decisions: the questions require knowledge less familiar than the new Easy examples. The levels are not a measured prediction of anyone's success rate, and group feedback may justify further adjustment.

| Supply | Before | After |
| --- | ---: | ---: |
| Level 1 | 0 | 12 |
| Level 2 | 2 | 12 |
| Level 3 | 4 | 5 |
| Level 4 | 7 | 8 |
| Level 5 | 12 | 12 |
| Level 6 | 4 | 4 |
| **Total** | **29** | **53** |
| Easy: levels 1–2 | 2 | 24 |
| Medium: levels 3–4 | 11 | 13 |
| Hard: levels 5–6 | 16 | 16 |

The longest current More or Less game is ten questions. Every band therefore supports a complete game without repeating a question. Easy supports two such games with four comparisons left over when history is retained. The selector applies the chosen band before history; exhausting history must recycle that band's content rather than introduce a harder question. See [the shared tier definitions](../public/more-less-settings.js) and `startMoreLess` in [the engine](../more-less.js). Medium and Hard did not need extra filler to reach the ten-question minimum.

## New Easy answer inventory

Every row in the new pack contains its exact HTTPS sources, review date and an explanation of the measurement. The table below is an editorial answer key; the game shuffles the two answer positions independently.

| Question ID | Level | Compared values | Intended correct choice |
| --- | ---: | --- | --- |
| `team-size-football-basketball` | 1 | Football 11; basketball 5 players per full side | Football: more |
| `tennis-singles-doubles-players` | 1 | Singles 2; doubles 4 players total | Singles: fewer |
| `basketball-free-throw-long-shot-points` | 2 | Beyond the arc 3; free throw 1 point | Beyond the arc: more |
| `race-distance-marathon-sprint` | 1 | Sprint 100; marathon 42,195 metres | Sprint: shorter |
| `animal-legs-bee-spider` | 1 | Spider 8; bee 6 legs | Spider: more |
| `animal-appendages-octopus-squid` | 2 | Typical octopus 8; typical squid 10 arms and tentacles | Octopus: fewer |
| `insect-flight-wings-butterfly-housefly` | 2 | Butterfly 4; housefly 2 full-sized flight wings | Butterfly: more |
| `board-squares-chess-noughts-and-crosses` | 1 | Noughts and crosses 9; chess 64 squares | Noughts and crosses: fewer |
| `game-pieces-cards-dominoes` | 2 | Playing cards 52; double-six dominoes 28 pieces | Cards: more |
| `calendar-february-april` | 1 | February 28; April 30 days in a non-leap year | February: fewer |
| `music-guitar-violin-strings` | 2 | Usual acoustic guitar 6; standard violin 4 strings | Guitar: more |
| `road-sign-stop-give-way-sides` | 1 | Give Way 3; Stop 8 sides | Give Way: fewer |
| `landmark-eiffel-elizabeth-height` | 2 | Eiffel Tower 330; Elizabeth Tower about 96 metres | Eiffel Tower: taller |
| `country-area-australia-uk` | 2 | UK about 244,000; Australia about 7,690,000 square kilometres | UK: smaller |
| `ocean-area-pacific-atlantic` | 2 | Pacific about 166 million; Atlantic about 82 million square kilometres | Pacific: larger |
| `flag-stars-usa-china` | 2 | China 5; United States 50 stars | China: fewer |
| `space-width-earth-moon` | 1 | Earth 12,756; Moon 3,475 kilometres across | Earth: wider |
| `water-boiling-freezing-temperature` | 1 | Freezing about 0; boiling about 100°C | Freezing: lower |
| `history-titanic-moon-landing` | 2 | Titanic sank in 1912; Apollo 11 landed in 1969 | Titanic: earlier |
| `film-release-snow-white-frozen` | 1 | Animated Snow White 1937; Frozen 2013 | Snow White: earlier |
| `coin-sides-pound-twenty-pence` | 2 | The 2017 £1 shape 12; 20p 7 sides | £1: more |
| `teeth-milk-adult` | 1 | Complete adult set including wisdom teeth 32; milk set 20 | Adult set: more |
| `piano-white-black-keys` | 2 | Standard piano 52 white; 36 black keys | White: more |
| `space-distance-moon-sun` | 1 | Mean Earth–Moon 384,400; Earth–Sun 149,600,000 kilometres | Moon: closer |

### Source and wording decisions for the new pack

Sport uses the governing rules or organisers: [IFAB](https://www.theifab.com/laws/latest/the-players/), [NBA team size](https://official.nba.com/rule-no-3-players-substitutes-and-coaches/), [NBA scoring](https://official.nba.com/rule-no-5-scoring-and-timing/), [ITF terminology](https://www.itftennis.com/en/about-us/organisation/tennis-glossary/) and [World Athletics](https://worldathletics.org/disciplines/road-running-event/marathon). The football question counts an ordinary full team, not substitutes or a side reduced by dismissals.

Animal anatomy uses [the Smithsonian](https://naturalhistory.si.edu/education/school-programs/grades-3-5/insect-illustration), [MBARI's octopus description](https://www.mbari.org/animal/seven-arm-octopus/), [MBARI's squid exception](https://www.mbari.org/animal/octopus-squid/), [London Zoo](https://www.londonzoo.org/whats-here/habitats/butterfly-paradise/butterfly-facts) and [the Australian Museum](https://australian.museum/learn/animals/insects/flies-and-mosquitoes-order-diptera/). “Usually” allows for exceptional squid species. “Full-sized wings for flying” excludes a fly's reduced hindwings, the halteres. Legs exclude antennae.

Game components use [FIDE's board specification](https://handbook.fide.com/chapter/e012023), [Cambridge NRICH's original noughts-and-crosses activity](https://nrich.maths.org/games/noughts-and-crosses), [Bicycle's standard pack](https://bicyclecards.com/how-to-play/concentration) and [Jaques' double-six set](https://www.jaqueslondon.co.uk/collections/dominoes/products/club-double-six-dominoes). Card counts exclude Jokers. The calendar question is scoped to a non-leap year; Cambridge's [calendar activity](https://nrich.maths.org/problems/calendar-sorting) and [date exercise](https://nrich.maths.org/problems/happy-birthday) support the two month lengths.

Music uses the manufacturers' educational material: [Yamaha acoustic guitar](https://www.yamaha.com/en/musical_instrument_guide/acoustic_guitar/mechanism/mechanism002.html), [Yamaha violin](https://www.yamaha.com/en/musical_instrument_guide/violin/mechanism/mechanism002.html) and [Steinway's keyboard description](https://steinway.co.uk/which-piano-to-choose-digital-or-acoustic/). The wording excludes alternative string counts and small keyboards. UK signs follow [DfT's illustrated signing system](https://www.gov.uk/government/publications/know-your-traffic-signs/the-signing-system); the counts come from the triangle and octagon shown there. UK coins follow the [Royal Mint's 2017 pound](https://www.royalmint.com/new-pound-coin) and [20p specification](https://lifestyle.royalmint.com/collect/collector-resources/designs-and-specifications/twenty-pence-coin-designs/), excluding the older round pound.

The landmark comparison uses the [Eiffel Tower operator](https://www.toureiffel.paris/en/news/history-and-culture/300-330-meters-story-towers-height) and [Parliament](https://www.parliament.uk/about/living-heritage/building/palace/big-ben/facts-figures/). The Eiffel height includes its antenna; “Big Ben clock tower” is the familiar label for Elizabeth Tower, not the bell's height. Country areas use [Geoscience Australia](https://www.ga.gov.au/scientific-topics/national-location-information/geography/areas-of-australia) and [the Royal Geographical Society's geography lesson](https://www.rgs.org/schools/resources-for-schools/australia/locating-australia). Displayed areas are rounded to three significant figures: the Australian source's current 7,688,287 and the RGS lesson's older 7,692,024 both round to 7,690,000. No false claim of exact agreement between surveys is made. Both ocean areas come from one [NOAA JetStream table](https://www.noaa.gov/jetstream/ocean), preserving its boundary convention. Flag counts follow [China's constitution](https://english.www.gov.cn/archive/laws_regulations/2014/08/23/content_281474982987458.htm) and [USA.gov](https://www.usa.gov/flag).

Space measurements use [NASA's comparative table](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) and [Moon fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html). Distances are average orbital distances, not a live reading. [IAPWS](https://iapws.org/faqs/faq1) supports the rounded water temperatures at one standard atmosphere; the question expressly names sea-level pressure. [NHS inform](https://www.nhsinform.scot/healthy-living/dental-health/your-teeth/everything-you-need-to-know-about-teeth/) supports complete tooth-set counts; the wording includes wisdom teeth and does not claim everyone has 32 teeth.

History uses [Royal Museums Greenwich's Titanic fact sheet](https://www.rmg.co.uk/collections/research-guides/research-guide-d1-rms-titanic-fact-sheet) and [NASA's Apollo 11 record](https://www.nasa.gov/mission/apollo-11/). Film dates use Disney Animation's own [Snow White](https://www.disneyanimation.com/films/snow-white-and-the-seven-dwarfs/) and [Frozen](https://www.disneyanimation.com/films/frozen/) records. “Animated” distinguishes the original Snow White from the later live-action film.

## Recheck of all 29 existing comparisons

The following values were rechecked on the review date. No answer reversals or numeric corrections were needed. Source definitions matter more than apparent decimal precision.

| IDs or subject | Values confirmed | Source and qualification |
| --- | --- | --- |
| `planet-day-earth-mars` | 24 / 24.7 hours | [NASA comparative table](https://nssdc.gsfc.nasa.gov/planetary/factsheet/); solar days |
| `planet-day-jupiter-saturn` | 9.9 / 10.7 hours | Same NASA table; solar days |
| `planet-width-earth-venus` | 12,756 / 12,104 km | Same NASA table; equatorial diameters |
| `planet-width-uranus-neptune` | 51,118 / 49,528 km | Same NASA table; equatorial diameters |
| `planet-orbit-earth-venus` | Venus 224.7 / Earth 365.2 days | Same NASA table; rerated level 3 |
| `planet-escape-earth-venus` | Venus 10.4 / Earth 11.2 km/s | Same NASA table; surface escape speeds |
| `river-arkansas-ohio` | 1,469 / 1,310 miles | [USGS river table](https://www.usgs.gov/water-science-school/science/rivers-world-worlds-longest-rivers); Ohio via Allegheny |
| `river-arkansas-colorado` | 1,469 / 1,450 miles | Same USGS estimates |
| `river-yukon-rio-grande` | 1,980 / 1,900 miles | Same USGS estimates |
| `river-ohio-red` | 1,310 / 1,290 miles | Same USGS table; Ohio via Allegheny and Red River of the South |
| `river-missouri-mississippi` | 2,540 / 2,340 miles | Same USGS estimates |
| `element-copper-cobalt` | 29 / 27 protons | [NIST atomic-number table](https://physics.nist.gov/PhysRefData/Handbook/atomic_number.htm) |
| `element-potassium-calcium` | 19 / 20 protons | Same NIST table |
| `element-gold-platinum` | 79 / 78 protons | Same NIST table |
| `element-silver-cadmium` | 47 / 48 protons | Same NIST table |
| `bridge-brooklyn-new-river` | 5,989 / 3,030.5 feet overall | [Brooklyn NPS nomination](https://npgallery.nps.gov/GetAsset/763eefb2-3e0e-44e3-be5e-c7bdd9608e7b/) and [New River NPS description](https://www.nps.gov/places/new-river-gorge-bridge.htm) |
| `bridge-main-span-brooklyn-new-river` | 1,595.5 / 1,700 feet | [NYC DOT](https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml) and same New River description; main spans only |
| `volume-quarts-dry-liquid` | 1.101 / 0.946 litres | [NIST Handbook 44 Appendix C](https://www.nist.gov/system/files/documents/2025/12/30/appc-26-HB44-20251222.pdf), rounded US measures |
| `mass-ounce-troy-ordinary` | 31.103 / 28.350 grams | Same NIST appendix, troy versus avoirdupois |
| `art-met-vangogh-width` | 92.1 / 93.4 cm | Met [Irises](https://www.metmuseum.org/art/collection/search/436528) and [Wheat Field with Cypresses](https://www.metmuseum.org/art/collection/search/436535); widths of these canvases |
| `art-met-bonheur-leutze-height` | 244.5 / 378.5 cm | Met [The Horse Fair](https://www.metmuseum.org/art/collection/search/435702) and [Washington Crossing the Delaware](https://www.metmuseum.org/art/collection/search/11417); heights |
| `paralympics-london-paris-sports` | 20 / 22 sports | IPC [London 2012](https://www.paralympic.org/london-2012) and [Paris 2024 sports](https://www.paralympic.org/paris-2024/sports); sports, not disciplines or events |
| `mens-euros-2016-2024-goals` | 108 / 117 goals | UEFA [2016](https://www.uefa.com/uefaeuro/history/seasons/2016/) and [2024](https://www.uefa.com/uefaeuro/history/seasons/2024/) tournament histories |
| `f1-2024-piastri-sainz-points` | 292 / 290 points | [F1 final 2024 drivers' standings](https://www.formula1.com/en/results/2024/drivers) |
| `eu-election-2024-turnout-france-ireland` | 51.49% / 50.65% | [European Parliament's 2024 results](https://results.elections.europa.eu/en/) |
| `venus-spin-and-orbit` | 243 / 225 Earth days | [NASA Venus facts](https://science.nasa.gov/venus/venus-facts/); sidereal spin, not solar day |
| `statue-liberty-hand-and-head` | 5 / 5.26 metres | [NPS statue statistics](https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm); hand versus chin-to-cranium |
| `sherman-canopy-ground-girth` | 106.5 / 102.6 feet | [NPS General Sherman description](https://www.nps.gov/seki/learn/nature/sherman.htm); crown spread versus ground-level circumference |
| `osaka-expo-venus-orbit-days` | 184 / 225 days | [Expo 2025 organiser](https://www.expo2025.or.jp/en/overview/) and NASA Venus; rerated level 4 |

The original IUPAC PDF returned HTTP 403 during this review. All eight atomic numbers were independently confirmed in NIST's accessible primary table, and the four element questions now cite that table. The source change is not a change to their answers.

The [US Census geographical table](https://www2.census.gov/library/publications/2010/compendia/statab/129ed/tables/geo.pdf) confirms the Allegheny headwaters convention for the Ohio. Its Arkansas estimate differs from USGS, so the questions retain their expressly named USGS values; the Census table is used only for the headwaters clarification. Likewise, NYC DOT's overall Brooklyn length including approaches is 6,016 feet, while the NPS nomination says 5,989. The existing overall-length question expressly asks for the NPS description; it does not silently substitute the different DOT measurement. The main-span question remains separate and has the opposite winning bridge.

## Verification and review limits

[The Easy content tests](../test/more-less-easy-content.test.js) check all 24 approved value pairs and answers through the real selection/reveal flow, both Easy levels, topic spread, provenance, the two specialist reratings and the zero-degree freezing answer. They also assert that answer values, citations and editorial evidence remain absent while voting. [The November-pack test](../test/more-less-november.test.js) explicitly chooses the band of each of its ten existing forced questions, so the new Easy default cannot accidentally test the wrong row. The separate [tier tests](../test/more-less-difficulty.test.js) cover maximum game length, history and no cross-band fallback.

Only More or Less was rechecked end to end here. The site-wide `factsCheckedOn` in [public/content-date.js](../public/content-date.js) stays **2026-11-27**, because it covers the other question banks too and requires a separate complete catalogue review. This review provides source and answer evidence; it does not establish real-group enjoyment, international familiarity or an empirical difficulty curve. UK signs and coins are deliberately explicit about their setting. The next content expansion should use observed feedback and deepen topic variety while retaining ten-question minimums for every selectable band.
