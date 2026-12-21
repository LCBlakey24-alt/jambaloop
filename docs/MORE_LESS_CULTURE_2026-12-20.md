# More or Less • 20 December 2026

The 48 new comparisons in `more-less-culture-2026-12-20.js` take the bank from 368 to 416 and the Regular pool from 82 to 130. Medium can also deal them. No earlier history IDs changed.

I checked all 96 observations against the downloads below, including the exact Netflix season, the sex and spelling in the names file, and the state and geographic level in the Census file. Each question stores its source, period, evidence, verification date and two display values on the server. The TV shows the publisher after voting. There are no runtime requests to publishers.

| Publisher and source | Pairs | How to check |
| --- | ---: | --- |
| [Netflix, What We Watched](https://about.netflix.com/en/news/what-we-watched-the-first-half-of-2025) | 12 | Download the January–June 2025 workbook. Read **Views** on Movies for eight pairs and Shows for four. Compare the exact season named on screen. These are the published views for the half-year, distinct from viewing hours or unique viewers. |
| [US Social Security national data](https://www.ssa.gov/oact/babynames/names.zip) and [coverage](https://www.ssa.gov/oact/babynames/background.html) | 8 | Read `yob2025.txt` by exact spelling and F or M. These are counts in Social Security records for births in the 50 states and DC. |
| [US Census Bureau, Vintage 2024](https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/cities/totals/sub-est2024.csv) | 8 | Match city and state with `SUMLEV=162`. Use `POPESTIMATE2024`, the 1 July 2024 estimate for the incorporated place. Metro-area totals would change some answers. |
| [ALVA visitor figures](https://www.alva.org.uk/details.cfm?p=620) | 8 | Use **Total visits** in 2025. The Natural History Museum entry is South Kensington. Royal Museums Greenwich is a combined entry. |
| [World Bank rail lines](https://api.worldbank.org/v2/country/all/indicator/IS.RRS.TOTL.KM?date=2021&format=json&per_page=400) | 4 | Total railway route kilometres in 2021, including passenger and freight routes. |
| [World Bank electricity](https://api.worldbank.org/v2/country/all/indicator/EG.ELC.RNEW.ZS?date=2021&format=json&per_page=400) | 4 | Renewable generation as a percentage of all electricity generated in 2021. |
| [World Bank air travel](https://api.worldbank.org/v2/country/all/indicator/IS.AIR.PSGR?date=2023&format=json&per_page=400) | 4 | Passengers carried worldwide in 2023, grouped by the country of airline registration, regardless of route. |

The World Bank files reported an update on 16 December 2026. Evidence preserves the reported precision. Display values use at most one decimal place and rounding preserves every winner. Historical datasets can be revised, so refresh both sides together and recheck the winning label.

Each level has 12 higher and 12 lower questions. The gap relative to the smaller display value ranges from 6.3% to 13.9% at level 3 and from 0.8% to 5.2% at level 4. This is an editorial difficulty estimate pending group playtests.

Run `node --test test/more-less*.test.js`. The new tests check the answer key through actual voting, unseen selection, withheld figures and TV credits. They also reject repeated pairs and excessive gaps. Run `scripts/more-less-browser.mjs` against a local server for the settings and play-through checks. This review covers the new batch only.
