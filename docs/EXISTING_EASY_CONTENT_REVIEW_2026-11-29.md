# Existing Easy content review — 29 November 2026

## Scope and result

This is a bounded, independent review of the **24 existing questions** returned by the selected Easy pools before the new replay pack was integrated. All 24 answer keys are supported by the sources or direct calculations below. No answer or wording correction was required in this review.

The reviewed baseline was `b4380d258817ff141bd7fe318e6520041516ee32`. The 80 additions are reviewed separately in [EASY_REPLAY_CONTENT_REVIEW_2026-11-29.md](EASY_REPLAY_CONTENT_REVIEW_2026-11-29.md). This document does not certify the whole question library, change its global fact-check date, or claim a pedagogical study of the difficulty grades.

| Format | Selected topic | Existing Easy rows |
| --- | --- | ---: |
| Estimate | General | 5 |
| Estimate | Animals | 2 |
| Estimate | Space | 2 |
| Estimate | Music | 2 |
| Estimate | Games | 2 |
| Order | General | 2 |
| Order | Food | 2 |
| Order | Science | 2 |
| Order | Sports | 2 |
| Order | Games | 3 |
| **Total** | | **24** |

## Extraction method

The inventory came from actual `makeQuestions` results, using a fresh empty seen set for each topic, Easy question difficulty, and the full available pool. It was captured before the concurrent replay-pack integration. Easy here includes existing grades 1 and 2. Re-running the command after integration also includes the new pack, so the table below preserves the baseline scope.

```js
import { makeQuestions } from './questions.js';

for (const [format, topics] of [
  ['estimate', ['general', 'animals', 'space', 'music', 'games']],
  ['order', ['general', 'food', 'science', 'sports', 'games']],
]) {
  for (const topic of topics) {
    const rows = makeQuestions(
      topic, 10000, new Set(), format, false, 'standard', 'easy',
    ).sort((a, b) => a.prompt.localeCompare(b.prompt));
    console.log(JSON.stringify({ format, topic, count: rows.length, rows }));
  }
}
```

Twenty-three rows originate in `extra-questions.js`; the White-side chess-square ordering row originates in `verified-art-games-2026-11-29.js`. `questions.js` supplies the public selection and difficulty filtering used for the inventory. Source facts were checked against government, museum, governing-body, university, or publisher material. Self-contained arithmetic and alphabetical ordering were checked directly rather than assigned an irrelevant web citation.

## Estimate questions: 13 checked

| Topic / grade | Exact prompt | Existing answer | Evidence and decision |
| --- | --- | --- | --- |
| General / 2 | A container holds 3.6 litres of water. How many millilitres is that? | 3600 ml | [NIST volume][nist-volume] gives 1000 mL per litre. Calculation: 3.6 × 1000 = 3600. Keep. |
| General / 2 | A roll of ribbon measures 18 metres. How many centimetres long is it? | 1800 cm | [NIST prefixes][nist-prefixes] defines centi as 10⁻², so one metre is 100 centimetres. Calculation: 18 × 100 = 1800. Keep. |
| General / 1 | A tank contains 250 litres and is filled with another 175 litres. How many litres does it now contain? | 425 litres | Self-contained addition of the stated quantities: 250 + 175 = 425. No external factual premise is needed. Keep. |
| General / 2 | How many minutes are in a day? | 1440 minutes | [NIST SP 330, section 4][nist-time] defines a day as 24 hours and an hour as 60 minutes. Calculation: 24 × 60 = 1440. The ordinary unit of duration is intended. Keep. |
| General / 1 | How many squares are on a standard chessboard? | 64 squares | [FIDE Laws of Chess][fide], Article 2.1, describes an 8 × 8 board of 64 equal squares. This counts the individual board spaces. Keep. |
| Animals / 2 | How many hearts does an octopus have? | 3 hearts | [Natural History Museum][octopus], section on hearts, describes three: two for the gills and one for the rest of the body. Keep. |
| Animals / 1 | How many legs does a lobster have, counting its claw-bearing legs? | 10 legs | [NOAA Fisheries, American Lobster][lobster], Appearance section, gives ten legs and describes the two large claws. The prompt expressly includes the claw-bearing pair. Keep. |
| Space / 1 | How many planets orbit the Sun? | 8 planets | [NASA, About the Planets][planets], distinguishes the eight planets from dwarf planets. Keep. |
| Space / 2 | In what year did Apollo 11 land on the Moon? | 1969 | [NASA mission overview][apollo], Mission Highlights, records the July 1969 mission and the July 20 lunar landing. Keep. |
| Music / 2 | How many keys does a standard full-size modern piano have? | 88 keys | [Yamaha's explanation][piano] identifies 88 as the established modern keyboard size. The existing qualifiers appropriately allow for exceptional instruments with other key counts. Keep. |
| Music / 1 | How many strings do three standard six-string guitars have in total? | 18 strings | The six strings per guitar are stipulated. Calculation: 3 × 6 = 18. Keep. |
| Games / 1 | How many different digits are used in a standard 9 × 9 Sudoku? | 9 digits | [Nikoli's Sudoku rules][sudoku] require the numbers 1 through 9 in each row, column, and 3 × 3 block. Nine distinct digits. Keep. |
| Games / 2 | How many spaces are on a standard English-language Monopoly board? | 40 spaces | Hasbro's [80th-anniversary fact sheet][monopoly-facts] explicitly gives 40 board spaces, including 28 properties. The [publisher's release][monopoly-release] identifies the associated Business Wire media package. Standard-board wording excludes variant games. Keep. |

## Ordering questions: 11 checked

The answer column records the intended order, not the shuffled presentation order.

| Topic / grade | Exact prompt | Existing answer order | Evidence and decision |
| --- | --- | --- | --- |
| General / 1 | Put these units of time in order from shortest to longest. | Second → Minute → Hour → Day | [NIST SP 330, section 4][nist-time]: 60 seconds per minute, 60 minutes per hour, 24 hours per day. Keep. |
| General / 2 | Put these words in alphabetical order. | Apricot → Banana → Coconut → Date | Direct English alphabetical comparison: the distinct first letters are A, B, C, D. Keep. |
| Food / 2 | Put these measures in order from lightest to heaviest. | One milligram → One gram → One kilogram → One tonne | [NIST prefixes][nist-prefixes] establishes milli and kilo; [NIST SP 330, section 4][nist-time] defines a tonne as 1000 kg. The quantities rise by factors of 1000. Keep. |
| Food / 1 | Put these quantities in order from smallest to largest volume. | 5 mL → 15 mL → 250 mL → 1 litre | [NIST volume][nist-volume] gives 1 litre = 1000 mL; direct comparison is 5 < 15 < 250 < 1000. Keep. |
| Science / 1 | Order these stages of a butterfly’s life from earliest to latest. | Egg → Caterpillar → Pupa → Adult butterfly | [Smithsonian National Museum of Natural History][butterfly] describes eggs hatching into caterpillars, the pupal stage, and adult emergence. Start at the egg as the prompt's earliest stage. Keep. |
| Science / 2 | Put these levels of biological organisation in order from smallest to largest. | Cell → Tissue → Organ → Organ system | [National Cancer Institute SEER training][organisation] explains tissues as groups of cells, organs as groups of tissues, and systems as groups of organs. This is the conventional organisation hierarchy, not a measurement of particular specimens. Keep. |
| Sports / 1 | Put these medals or finishes in order from best to worst. | Gold medal → Silver medal → Bronze medal → Fourth place | [IOC's medal FAQ][medals] assigns gold, silver, and bronze to first, second, and third respectively; fourth follows those placements. Keep. |
| Sports / 2 | Put these standard running races in order from shortest to longest. | 100 metres → 400 metres → Half marathon → Marathon | World Athletics gives a [half marathon][half-marathon] as 21.0975 km and a [marathon][marathon] as 42.195 km. In metres: 100 < 400 < 21097.5 < 42195. Keep. |
| Games / 2 | Looking from White’s side of a chessboard, put these squares in order from left to right. | b6 → d4 → f1 → h3 | [FIDE Laws of Chess][fide], Appendix C.5, orders files a through h from White's left to right. Thus b, d, f, h is correct regardless of each square's rank number. Keep. |
| Games / 2 | Order these classic playing-card ranks from low to high, with aces high. | Three → Seven → Jack → King | [Bicycle's published card ranking][cards] places numerical ranks below Jack, Queen, King, Ace. Selecting the four stated ranks gives 3 < 7 < J < K. The question states its high-ace convention. Keep. |
| Games / 1 | Order these numbered dice from fewest faces to most. | d4 → d6 → d12 → d20 | [D&D Beyond's Basic Rules, Game Dice][dice] defines the number after d as the number of sides. Direct comparison: 4 < 6 < 12 < 20. Keep. |

## Source access notes

The source review occurred on **29 November 2026**. Links are evidence for the narrow facts above, not endorsements of unrelated statements on those pages.

- The current FIDE online handbook timed out. The official, reachable PDF used here is the edition adopted in November 2008 and effective from 1 July 2009. Article 2.1 and Appendix C.5 support the two stable board facts; this review does not describe that PDF as the current competition rules.
- Hasbro's 40-space statement was read in the indexed text of its publisher fact-sheet PDF. The PDF is hosted in the Business Wire media package linked from Hasbro's own 21 January 2015 release. Its image-only PDF parser output is not substituted for the explicit indexed statement.
- The World Athletics half-marathon fact was available in the official page's indexed text; a subsequent direct fetch returned 403. Its separate official marathon page was accessible and gives 42.195 km. Both URLs are retained below.
- No source images, publisher rule text, or paid assets were added to the game. The review records only the facts needed to assess the existing answer keys.

[nist-volume]: https://www.nist.gov/pml/owm/si-units-volume
[nist-prefixes]: https://www.nist.gov/pml/owm/metric-si-prefixes
[nist-time]: https://www.nist.gov/pml/special-publication-330/sp-330-section-4
[fide]: https://fide.com/FIDE/handbook/LawsOfChess.pdf
[octopus]: https://www.nhm.ac.uk/discover/octopuses-keep-surprising-us-here-are-eight-examples-how.html
[lobster]: https://www.fisheries.noaa.gov/species/american-lobster
[planets]: https://science.nasa.gov/solar-system/planets/
[apollo]: https://www.nasa.gov/missions/apollo/apollo-11-mission-overview/
[piano]: https://hub.yamaha.com/pianos/p-acoustic/why-arent-there-more-than-88-keys-on-a-piano/
[sudoku]: https://www.nikoli.co.jp/en/puzzles/sudoku/
[monopoly-facts]: https://mms.businesswire.com/media/20150121006051/en/448463/1/80_Things_You_Didn%27t_Know_About_Monopoly_FINAL.pdf?download=1
[monopoly-release]: https://newsroom.hasbro.com/news-releases/news-release-details/hasbros-iconic-monopoly-brand-celebrates-80-years-pop-culture
[butterfly]: https://naturalhistory.si.edu/education/teaching-resources/life-science/butterflies-and-beyond
[organisation]: https://training.seer.cancer.gov/anatomy/body/
[medals]: https://www.olympics.com/ioc/faq/sports-programme-and-results/what-do-winners-at-the-olympic-games-receive
[half-marathon]: https://worldathletics.org/disciplines/road/half-marathon
[marathon]: https://worldathletics.org/disciplines/road-running-event/marathon
[cards]: https://bicyclecards.com/how-to-play/page-one
[dice]: https://www.dndbeyond.com/sources/dnd/basic-rules-2014/introduction
