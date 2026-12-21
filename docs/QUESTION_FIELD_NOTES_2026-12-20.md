# Field notes, 20 December 2026

This bounded review for #255 adds 64 multiple-choice cards to the shared standard bank. The six-level inventory counts 58 additional facts after grouping nine older Science & Nature prompts into three families.

| Topic | New cards by level 1–6 | Net change | Inventory after this batch |
| --- | --- | ---: | ---: |
| Science & Nature | 11, 4, 11, 5, 0, 9 | +34 | 300 |
| Formula 1 | 2, 1, 2, 2, 2, 3 | +12 | 240 |
| NFL | 3, 2, 1, 1, 2, 3 | +12 | 241 |

Science already had 50 entries at level 5. The inventory now counts 50 at each level. It recognises explicitly linked rewordings, so a count of 300 still needs editorial review for other paraphrases.

## Evidence

The 64 cards in [the source file](../verified-field-notes-2026-12-20.js) have individual IDs, exact links, answer choices, difficulty, scope, review date and evidence. The checks used 34 distinct URLs.

- **12 NFL cards** use the [2026 official playing rules](https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf). Each card names the rule year. The replay challenge flag and the penalty flag are different.
- **12 Formula 1 cards** use the official Grand Prix results tables for 2005, 2008, 2009, 2012, 2016, 2020, 2023 and 2024. For comparisons, each option was checked against its own event row. For example, the Dutch race took the winner over 2 hours 24 minutes in 2023, longer than the other three events offered.
- **40 Science & Nature cards** use NOAA Ocean Service (19), NASA Earth Facts (5) and NIH institutes (16). The questions distinguish nearby concepts such as bile production and storage, and hurricane wind speed and gust speed.

## Replay checks

[The history index](../related-trivia-facts.js) links four wordings about the organ pumping blood, two about heart chamber count, and three about the most abundant atmospheric gas. The checks used NHLBI’s [heart overview](https://www.nhlbi.nih.gov/health/heart), [blood flow](https://www.nhlbi.nih.gov/health/heart/blood-flow) and [NASA’s atmosphere section](https://science.nasa.gov/earth/facts/). Existing saved IDs still work.

Different-level wording pairs such as the colour of an NFL penalty flag still require a grade decision. The catalogue-wide verification date stays unchanged. Difficulty reflects editorial judgement pending group playtests.

Run `node scripts/question-target-inventory.mjs` and `node --test test/field-notes.test.js test/question-target-inventory.test.js` to check the figures, live answer shuffling and saved history.
