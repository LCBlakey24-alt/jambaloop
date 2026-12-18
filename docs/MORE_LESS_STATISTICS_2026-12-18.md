# More or Less statistics review

On 18 December 2026 I checked the [36 new comparisons](../more-less-statistics-2026-12-18.js) against the publishers’ tables below. Each of levels 3 and 4 has nine questions asking for the larger figure and nine asking for the smaller one. All 36 qualify for Regular. They also belong to Medium, which uses the full level 3–4 bank. The largest figure in any pair exceeds the smaller one by at most 14.3% of the smaller value. These are editorial difficulty ratings. No group playtest is implied.

The metadata field `asOf` records the end of the reference year (31 December). The question and source query use the year alone. `verifiedOn` records when the table was checked.

## Verification

I fetched the nine World Bank series for 2024, the 2025 ALVA table and the official 2025 Formula 1 standings. I checked each comparison against the data for its two named options, year and measure. A separate local check matched all 72 raw observations to the evidence in the pack, checked the display rounding and compared the winner before and after rounding. All pairs remained distinct. The online verification was performed during this review. The [offline tests](../test/more-less-statistics.test.js) check the answers and scoring using a separate key without fetching live data.

| Publisher and measure | Pairs | Reading the figures |
| --- | ---: | --- |
| [World Bank population](https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?date=2024&format=json&per_page=400) | 8 | Total residents. Australia had 27,194,286 and Nepal 29,651,054. |
| [World Bank surface area](https://api.worldbank.org/v2/country/all/indicator/AG.SRF.TOTL.K2?date=2024&format=json&per_page=400) | 4 | Total area including inland water, in square kilometres. |
| [World Bank forest](https://api.worldbank.org/v2/country/all/indicator/AG.LND.FRST.ZS?date=2024&format=json&per_page=400) | 4 | Forest as a percentage of land area. |
| [World Bank urban population](https://api.worldbank.org/v2/country/all/indicator/SP.URB.TOTL.IN.ZS?date=2024&format=json&per_page=400) | 2 | Percentage of residents classified as urban under each country's definition. |
| [World Bank life expectancy](https://api.worldbank.org/v2/country/all/indicator/SP.DYN.LE00.IN?date=2024&format=json&per_page=400) | 2 | Life expectancy at birth in years for both sexes combined. |
| [World Bank older population](https://api.worldbank.org/v2/country/all/indicator/SP.POP.65UP.TO.ZS?date=2024&format=json&per_page=400) and [children](https://api.worldbank.org/v2/country/all/indicator/SP.POP.0014.TO.ZS?date=2024&format=json&per_page=400) | 2 | Ages 65 and over or ages 0–14, each as a percentage of residents. |
| [World Bank mobile subscriptions](https://api.worldbank.org/v2/country/all/indicator/IT.CEL.SETS.P2?date=2024&format=json&per_page=400) | 2 | Subscriptions per 100 people can exceed 100 because a person can have several subscriptions. |
| [World Bank cereal production](https://api.worldbank.org/v2/country/all/indicator/AG.PRD.CREL.MT?date=2024&format=json&per_page=400) | 2 | Metric tonnes of cereal grain produced. |
| [Association of Leading Visitor Attractions](https://www.alva.org.uk/details.cfm?p=620) | 6 | Total visits in 2025. Repeat visits count. Windsor Castle recorded 1,259,964 visits and Stonehenge 1,253,397. |
| [Formula 1](https://www.formula1.com/en/results/2025/drivers) | 4 | Final 2025 championship points for each driver. Lewis Hamilton had 156 and Kimi Antonelli 150. |

For a recheck, each World Bank ID ends in the two ISO alpha-3 country codes in source order. Read the numeric value for each country and the specified year. The source names for South Korea and Türkiye are “Korea, Rep.” and “Turkiye”. ALVA lists Kew Gardens as “Royal Botanic Gardens Kew”. Tower Bridge counts attraction visits. The F1 driver table uses the final points column.

The World Bank API returned a release date of 16 December 2026 for the selected series except cereal production, which returned 11 November 2026. Historical estimates can be revised. Keep the year in the prompt and review both sides of a pair together when refreshing the pack. The server uses local values throughout a game.

Run `node --test test/more-less-statistics.test.js` for the pack checks and `node scripts/content-inventory.mjs` to recount the bank. This review covers only the new questions and leaves the site-wide fact-check date unchanged.
