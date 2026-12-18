# More or Less, Rare Find, Spot the Bluff and Hot Potato

## More or Less

On 18 December 2026 the World Bank Development Indicators API returned the following data for 24 extra close comparisons. Each indicator contributes one larger and one smaller question at both level 3 and level 4. The bank now contains 368 comparisons, including 82 in Regular. When the level and topic rotation allow it, Regular prefers countries or other options the players have yet to see in this match.

| Measure | Reference year | Last update reported by API | Pairs |
| --- | --- | --- | --- |
| [Total population](https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?date=2024&format=json&per_page=400) | 2024 | 16 December 2026 | 4 |
| [Population per km² of land](https://api.worldbank.org/v2/country/all/indicator/EN.POP.DNST?date=2024&format=json&per_page=400) | 2024 | 16 December 2026 | 4 |
| [Agricultural land as a percentage of land area](https://api.worldbank.org/v2/country/all/indicator/AG.LND.AGRI.ZS?date=2024&format=json&per_page=400) | 2024 | 16 December 2026 | 4 |
| [Cereal yield in kg per hectare](https://api.worldbank.org/v2/country/all/indicator/AG.YLD.CREL.KG?date=2024&format=json&per_page=400) | 2024 | 16 December 2026 | 4 |
| [Total forest area in km²](https://api.worldbank.org/v2/country/all/indicator/AG.LND.FRST.K2?date=2024&format=json&per_page=400) | 2024 | 11 November 2026 | 4 |
| [People using the internet as a percentage of the population](https://api.worldbank.org/v2/country/all/indicator/IT.NET.USER.ZS?date=2023&format=json&per_page=400) | 2023 | 16 December 2026 | 4 |

For a repeat check, take the final two country codes of each ID in [worldCloseCalls](../more-less-statistics-2026-12-18.js). Match each to the API response by indicator, year and countryiso3code. The game uses Vietnam for Viet Nam. Check the question direction against the raw pair and the displayed numbers. All 48 new observations matched the evidence, names and display rounding. The order of every pair was preserved, with gaps below 15% of the smaller figure. [The offline answer key](../test/more-less-world.test.js) exercises the real voting path after shuffling.

The [earlier statistics review](MORE_LESS_STATISTICS_2026-12-18.md) included 26 other World Bank comparisons. I fetched those nine series again and checked all 52 values against the published observations, including the country and year. They still match. The other publishers and the wider quiz catalogue were outside this pass. The site-wide fact-check date is unchanged. The servers use local data during play, so later revisions to estimates cannot change the result mid-game.

## Replay and pacing

- **Rare Find.** Before the fix, the validator counted a dollar coin as a pound coin, a negative square as positive and a sharp as a natural note. Meaningful symbols now survive matching. Unmatched entries go to the TV host. Room and measured-panel decks both recycle the oldest eligible set after unseen prompts run out. This preserves the original 20-person research counts and the existing score calculation.
- **Spot the Bluff.** A four-player rehearsal with 200 new role cycles gave 48 consecutive turns to the previous cycle's last bluffer before the change and zero afterwards. The new shuffle moves a repeated starter to a random other slot. Away players keep their queued turn. Fresh prompts favour a different answer shape from the last round. The family and adult hint indexes are built separately and hold no player data.
- **Hot Potato.** The history-aware dealer now fetches up to 96 questions at a time. A local comparison of 20 four-seat practice rooms per queue size measured the mean gzip size of the serialised room data at launch. It fell from 40,764 to 7,494 bytes. These are sample payload sizes before encryption and transport encoding. Rehearse repeated skips across a refill and a TV restore, then check the holder still needs a correct answer to pass.

The results above come from server simulations. Check pacing with a real group, particularly when the bluffer has been away and comes back to a queued turn.
