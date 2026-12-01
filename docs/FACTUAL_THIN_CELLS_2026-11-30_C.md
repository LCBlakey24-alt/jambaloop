# Thin factual cells, batch C — 30 November 2026

## Scope and result

Batch C covers the shared trivia **estimate** and **ordering** cells for nine categories: sports, football, NBA, NFL, NHL, F1, Olympics, Disney and superheroes. It adds **127 source-reviewed records** in `verified-thin-c-2026-11-30.js` (`reviewedThinCNovember30`, ids prefixed `thin-c-`). They are wired into the shared bank beside `reviewedSupplyNovember30` in `questions.js`.

- 121 records bring every cell that `node scripts/content-inventory.mjs` listed as thin (1–3 questions) up to five.
- Six more records lift the six cells that held exactly four (football estimate medium, football order hard, NFL estimate medium, NHL estimate hard, F1 estimate hard and F1 order hard), so **every estimate and ordering cell in these nine categories now deals at least five questions in each band**.
- After the batch, the inventory's `thinTriviaCombinations` has no entry for these nine categories. The whole list fell from 131 to 89 cells, and the remaining cells belong to other categories.
- Ordinary Mixed Bag supply rises by 10 estimates and 7 orders, from sports, the only ordinary category here. So Close/Way Off ordinary supply rises from 230 to 240, because shared estimates are its fallback.
- The whole-bank `factsCheckedOn` (`public/content-date.js`) is unchanged. This is a bounded addition, not a recheck of the existing bank.

Each record follows the `verified-supply-2026-11-30.js` schema: source URL or URLs, a short evidence note, factual scope, `verifiedOn`/`reviewedOn` of 2026-11-30, and an authored grade. Grades 1–2 are easy, 3–4 medium and 5–6 hard. Rules, entry lists and records that can change carry `mayChange: true, asOf: '2026-11-30'`, and the question or scope names the edition or season. Historical results, such as Super Bowl scores and award winners, are stable and carry no as-of flag. Four answers are simple unit conversions or sums and are marked `status: 'derived'` with the calculation: tennis net 3 ft = 36 in, goal width 7.32 m = 732 cm, and the darts score order. Each estimate states its unit, rounding and scope, and has a min/max range that contains the answer. Each order has four distinct items on one stated measure, with the direction given.

## How it was researched

Each fact was read on the official page or rulebook on 30 November 2026. These were: the IFAB Laws of the Game; the Premier League's beginner's guide and relegation FAQ; FIFA's own match-data API, with season and 2026 match lists; the MCC Laws of Cricket (2017 Code, 4th edition 2026); the World Rugby laws and Rugby World Cup history; the WDF playing rules (20th revised edition); the WPBSA rulebook; the ITF Rules of Tennis 2026; official.nba.com rules and nba.com MVP, NBA Cup and player pages; the 2026 NFL rulebook and the 2024 NFL Record & Fact Book; the 2025–26 NHL rulebook, NHL.com's Hart list and playoff format, and the NHL Stanley Cup roster sheet; formula1.com guides and results; World Athletics discipline pages; Team GB's swimming, rowing and triathlon explainers; D23's A-to-Z entries; and dc.com character pages.

Before any record was written, the existing banks were searched for duplicates and rewordings: `questions.js`, `trivia-pack-*`, `trivia-levels-*`, `extra-questions.js`, `verified-*` and `so-close-bank.js`. Candidates that were already asked in another format were dropped (see below).

## Before and after (selector counts, easy / medium / hard)

| Category | Estimate before → after | Order before → after |
|---|---|---|
| sports | 2/2/1 → 5/5/5 | 10/2/1 → 10/5/5 |
| football | 1/4/1 → 5/5/5 | 1/3/4 → 5/5/5 |
| nba | 3/5/1 → 5/5/5 | 2/3/3 → 5/5/5 |
| nfl | 3/4/2 → 5/5/5 | 2/1/2 → 5/5/5 |
| nhl | 3/2/4 → 5/5/5 | 1/1/3 → 5/5/5 |
| f1 | 3/2/4 → 5/5/5 | 1/3/4 → 5/5/5 |
| olympics | 3/1/5 → 5/5/5 | 2/3/3 → 5/5/5 |
| disney | 3/1/5 → 5/5/5 | 3/3/5 → 5/5/5 |
| superheroes | 3/1/5 → 5/5/5 | 3/2/3 → 5/5/5 |

Records per category: sports 17, football 16, NBA 13, NFL 16, NHL 16, F1 13, Olympics 13, Disney 10, superheroes 13.

## Records

### sports

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `thin-c-cricket-boundary-six-runs` | estimate / easy (1) — as of 2026-11-30 | 6 runs | <https://www.lords.org/getmedia/1d908298-5c44-468d-b6a7-e1414a1296e0/Laws-of-Cricket-2017-Code-4th-Edition-(2026)_3.pdf> |
| `thin-c-rugby-union-half-minutes` | estimate / easy (2) — as of 2026-11-30 | 40 minutes | <https://passport.world.rugby/laws-of-the-game/laws-by-number/5-time/> |
| `thin-c-darts-bull-score` | estimate / easy (2) — as of 2026-11-30 | 50 points | <https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf> |
| `thin-c-tennis-tie-break-target` | estimate / medium (3) — as of 2026-11-30 | 7 points | <https://www.world.tennis/media/7221/2026-rules-of-tennis-english.pdf> |
| `thin-c-rugby-union-replacements` | estimate / medium (4) — as of 2026-11-30 | 8 replacements | <https://passport.world.rugby/laws-of-the-game/laws-by-number/3-team/> |
| `thin-c-darts-outer-bull-score` | estimate / medium (3) — as of 2026-11-30 | 25 points | <https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf> |
| `thin-c-tennis-net-centre-inches` | estimate / hard (5) — derived, as of 2026-11-30 | 36 inches | <https://www.world.tennis/media/7221/2026-rules-of-tennis-english.pdf> |
| `thin-c-rugby-field-max-length` | estimate / hard (5) — as of 2026-11-30 | 100 metres | <https://passport.world.rugby/laws-of-the-game/laws-by-number/1-the-ground/> |
| `thin-c-cricket-ball-max-weight` | estimate / hard (6) — as of 2026-11-30 | 163 grams | <https://www.lords.org/getmedia/1d908298-5c44-468d-b6a7-e1414a1296e0/Laws-of-Cricket-2017-Code-4th-Edition-(2026)_3.pdf> |
| `thin-c-darts-throwing-distance` | estimate / hard (6) — as of 2026-11-30 | 237 centimetres | <https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf> |
| `thin-c-snooker-colour-values` | order / medium (3) — as of 2026-11-30 | Yellow → Green → Brown → Blue | <https://wpbsa.com/wp-content/uploads/Rulebook-Website-Updated-May-2022.pdf> |
| `thin-c-rugby-union-scoring-values` | order / medium (3) — as of 2026-11-30 | Conversion → Penalty goal → Try → Penalty try | <https://passport.world.rugby/laws-of-the-game/laws-by-number/8-scoring/> |
| `thin-c-darts-score-sequence` | order / medium (4) — derived, as of 2026-11-30 | Single 20 → Treble 7 → Double 11 → Treble 8 | <https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf> |
| `thin-c-tennis-court-measurements` | order / hard (5) — as of 2026-11-30 | Net to service line → Width of a singles court → Width of a doubles court → Length of the court | <https://www.world.tennis/media/7221/2026-rules-of-tennis-english.pdf> |
| `thin-c-cricket-measurements` | order / hard (6) — as of 2026-11-30 | Width of a set of stumps → Height of the stumps → Popping crease to bowling crease → Length of the bowling crease | <https://www.lords.org/getmedia/1d908298-5c44-468d-b6a7-e1414a1296e0/Laws-of-Cricket-2017-Code-4th-Edition-(2026)_3.pdf> |
| `thin-c-darts-setup-measurements` | order / hard (6) — as of 2026-11-30 | Height of the raised oche → Diameter of the dartboard → Length of the raised oche → Floor to the centre of the bull | <https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf> |
| `thin-c-rugby-world-cup-first-titles` | order / hard (5) | New Zealand → Australia → South Africa → England | <https://www.rugbyworldcup.com/news/617532/tournament-history> |

### football

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `thin-c-football-half-minutes` | estimate / easy (1) — as of 2026-11-30 | 45 minutes | <https://theifab.com/laws/latest/the-duration-of-the-match/> |
| `thin-c-premier-league-win-points` | estimate / easy (1) — as of 2026-11-30 | 3 points | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `thin-c-premier-league-relegation-count` | estimate / easy (2) — as of 2026-11-30 | 3 clubs | <https://www.premierleague.com/en/news/4657245/202526-premier-league-relegation-faq> |
| `thin-c-premier-league-club-matches` | estimate / easy (2) — as of 2026-11-30 | 38 matches | <https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know> |
| `thin-c-football-minimum-players` | estimate / medium (3) — as of 2026-11-30 | 7 players | <https://theifab.com/laws/latest/the-players/> |
| `thin-c-football-goal-width-centimetres` | estimate / hard (5) — derived, as of 2026-11-30 | 732 centimetres | <https://theifab.com/laws/latest/the-field-of-play/> |
| `thin-c-football-ball-max-weight` | estimate / hard (5) — as of 2026-11-30 | 450 grams | <https://theifab.com/laws/latest/the-ball/> |
| `thin-c-football-international-max-length` | estimate / hard (6) — as of 2026-11-30 | 110 metres | <https://theifab.com/laws/latest/the-field-of-play/> |
| `thin-c-world-cup-2026-match-count` | estimate / hard (5) | 104 matches | <https://api.fifa.com/api/v3/calendar/matches?idSeason=285023&count=500&language=en> |
| `thin-c-football-drawn-knockout-phases` | order / easy (2) — as of 2026-11-30 | Second half → First period of extra time → Second period of extra time → Penalty shoot-out | <https://theifab.com/laws/latest/determining-the-outcome-of-a-match/> |
| `thin-c-football-goal-and-restart` | order / easy (1) — as of 2026-11-30 | A player shoots at goal → The whole ball crosses the goal line → The referee awards the goal → The conceding team kicks off | <https://theifab.com/laws/latest/determining-the-outcome-of-a-match/><br><https://theifab.com/laws/latest/the-start-and-restart-of-play/> |
| `thin-c-football-shootout-procedure` | order / easy (2) — as of 2026-11-30 | Coin toss to choose the goal → Coin toss to decide who kicks first → Each team takes five kicks → Sudden-death kicks if still level | <https://theifab.com/laws/latest/determining-the-outcome-of-a-match/> |
| `thin-c-world-cup-2026-stage-sequence` | order / easy (2) | Group stage → Round of 32 → Round of 16 → Quarter-finals | <https://api.fifa.com/api/v3/calendar/matches?idSeason=285023&count=500&language=en> |
| `thin-c-world-cup-hosts-2006-2018` | order / medium (3) | Germany → South Africa → Brazil → Russia | <https://api.fifa.com/api/v3/seasons?idCompetition=17&count=30&language=en> |
| `thin-c-football-law-one-measurements` | order / medium (4) — as of 2026-11-30 | Radius of a corner arc → Height of the goal → Depth of the goal area → Radius of the centre circle | <https://theifab.com/laws/latest/the-field-of-play/> |
| `thin-c-world-cup-first-hosting` | order / hard (6) | Switzerland → Sweden → Chile → United States | <https://api.fifa.com/api/v3/seasons?idCompetition=17&count=30&language=en> |

### nba

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `thin-c-nba-players-on-court` | estimate / easy (1) — as of 2026-11-30 | 5 players | <https://official.nba.com/rule-no-3-players-substitutes-and-coaches/> |
| `thin-c-nba-halftime-minutes` | estimate / easy (2) — as of 2026-11-30 | 15 minutes | <https://official.nba.com/rule-no-5-scoring-and-timing/> |
| `thin-c-nba-regulation-timeouts` | estimate / hard (5) — as of 2026-11-30 | 7 timeouts | <https://official.nba.com/rule-no-5-scoring-and-timing/> |
| `thin-c-nba-shot-clock-offensive-reset` | estimate / hard (6) — as of 2026-11-30 | 14 seconds | <https://official.nba.com/rule-no-7-24-second-clock/> |
| `thin-c-nba-team-foul-limit` | estimate / hard (6) — as of 2026-11-30 | 4 team fouls | <https://official.nba.com/rule-no-12-fouls-and-penalties/> |
| `thin-c-nba-restricted-area-radius` | estimate / hard (5) — as of 2026-11-30 | 4 feet | <https://official.nba.com/rule-no-1-court-dimensions-equipment/> |
| `thin-c-nba-overtime-game-sequence` | order / easy (1) — as of 2026-11-30 | Opening jump ball → Half-time interval → Fourth quarter → First overtime period | <https://official.nba.com/rule-no-5-scoring-and-timing/> |
| `thin-c-nba-cup-stage-sequence` | order / easy (2) — as of 2026-11-30 | Group Play → Quarterfinals → Semifinals → Championship | <https://www.nba.com/news/nba-cup-101> |
| `thin-c-nba-clock-spans` | order / easy (2) — as of 2026-11-30 | Backcourt limit → Shot clock → Overtime period → Quarter | <https://official.nba.com/rule-no-10-violations-and-penalties/><br><https://official.nba.com/rule-no-7-24-second-clock/><br><https://official.nba.com/rule-no-5-scoring-and-timing/> |
| `thin-c-nba-draft-years` | order / medium (4) | Tim Duncan → Dwyane Wade → Kevin Durant → Giannis Antetokounmpo | <https://www.nba.com/player/1495/tim-duncan><br><https://www.nba.com/player/2548/dwyane-wade><br><https://www.nba.com/player/201142/kevin-durant><br><https://www.nba.com/player/203507/giannis-antetokounmpo> |
| `thin-c-nba-first-mvp-2000s` | order / medium (4) | Michael Jordan → Tim Duncan → Steve Nash → Derrick Rose | <https://www.nba.com/news/history-mvp-award-winners> |
| `thin-c-nba-first-mvp-1980s-90s` | order / hard (6) | Magic Johnson → Charles Barkley → Hakeem Olajuwon → Karl Malone | <https://www.nba.com/news/history-mvp-award-winners> |
| `thin-c-nba-break-durations` | order / hard (6) — as of 2026-11-30 | Time to replace a disqualified player → Break between first and second quarters → Mandatory timeout → Overtime period | <https://official.nba.com/rule-no-5-scoring-and-timing/> |

### nfl

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `thin-c-nfl-regular-season-overtime` | estimate / easy (2) — as of 2026-11-30 | 10 minutes | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `thin-c-nfl-safety-points` | estimate / easy (2) — as of 2026-11-30 | 2 points | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `thin-c-nfl-crossbar-height` | estimate / medium (3) — as of 2026-11-30 | 10 feet | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `thin-c-nfl-field-width-feet` | estimate / hard (5) — as of 2026-11-30 | 160 feet | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `thin-c-nfl-upright-height` | estimate / hard (6) — as of 2026-11-30 | 35 feet | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `thin-c-super-bowl-xxiv-49ers-points` | estimate / hard (6) | 55 points | <https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2024/2024_Record_and_Fact_Book_incl_Supplemental.pdf> |
| `thin-c-nfl-overtime-game-sequence` | order / easy (1) — as of 2026-11-30 | Opening kickoff → Halftime → Fourth quarter → Overtime period | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `thin-c-super-bowl-numeral-sequence` | order / easy (2) | Super Bowl X → Super Bowl XXX → Super Bowl XL → Super Bowl LVIII | <https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2024/2024_Record_and_Fact_Book_incl_Supplemental.pdf> |
| `thin-c-nfl-field-lines-sequence` | order / easy (1) — as of 2026-11-30 | Your end line → Your goal line → The 50-yard line → The opponent’s goal line | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `thin-c-nfl-timing-spans` | order / medium (4) — as of 2026-11-30 | Play clock → Minimum break between first and second quarters → Halftime → Postseason overtime period | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `thin-c-super-bowl-host-cities` | order / medium (4) | Detroit → Indianapolis → Minneapolis → Las Vegas | <https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2024/2024_Record_and_Fact_Book_incl_Supplemental.pdf> |
| `thin-c-nfl-first-super-bowl-wins-medium` | order / medium (4) | New York Jets → Dallas Cowboys → Chicago Bears → New Orleans Saints | <https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2024/2024_Record_and_Fact_Book_incl_Supplemental.pdf> |
| `thin-c-nfl-rule-number-order` | order / medium (3) — as of 2026-11-30 | Downs in a series → Points for a touchdown → Yards needed to reach the line to gain → Players per team on the field | <https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf> |
| `thin-c-nfl-first-super-bowl-wins-hard` | order / hard (5) | Green Bay Packers → Pittsburgh Steelers → San Francisco 49ers → New England Patriots | <https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2024/2024_Record_and_Fact_Book_incl_Supplemental.pdf> |
| `thin-c-super-bowl-winning-scores` | order / hard (6) | New England Patriots in Super Bowl LIII → Pittsburgh Steelers in Super Bowl IX → Seattle Seahawks in Super Bowl XLVIII → Dallas Cowboys in Super Bowl XXVII | <https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2024/2024_Record_and_Fact_Book_incl_Supplemental.pdf> |
| `thin-c-super-bowl-attendance` | order / hard (6) | Super Bowl LV → Super Bowl LVIII → Super Bowl XLV → Super Bowl XIV | <https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2024/2024_Record_and_Fact_Book_incl_Supplemental.pdf> |

### nhl

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `thin-c-nhl-overtime-minutes` | estimate / easy (2) — as of 2026-11-30 | 5 minutes | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `thin-c-nhl-game-roster-goalkeepers` | estimate / easy (2) — as of 2026-11-30 | 2 goalkeepers | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `thin-c-nhl-goal-width-feet` | estimate / medium (3) — as of 2026-11-30 | 6 feet | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `thin-c-nhl-shootout-shots` | estimate / medium (3) — as of 2026-11-30 | 3 shots | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `thin-c-nhl-intermission-minutes` | estimate / medium (4) — as of 2026-11-30 | 18 minutes | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `thin-c-nhl-rink-length` | estimate / hard (5) — as of 2026-11-30 | 200 feet | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `thin-c-nhl-playoff-rounds` | order / easy (1) — as of 2026-11-30 | First Round → Second Round → Conference Final → Stanley Cup Final | <https://www.nhl.com/info/standings-info/playoff-format> |
| `thin-c-nhl-tied-game-sequence` | order / easy (1) — as of 2026-11-30 | Second period → Third period → Overtime → Shootout | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `thin-c-nhl-puck-and-goal-sizes` | order / easy (2) — as of 2026-11-30 | Thickness of the puck → Diameter of the puck → Height of the goal → Width of the goal | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `thin-c-nhl-time-spans` | order / easy (2) — as of 2026-11-30 | Minor penalty → Regular-season overtime → Regulation period → Regulation game | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `thin-c-nhl-rink-measurements` | order / medium (4) — as of 2026-11-30 | End boards to goal line → Radius of a face-off circle → Goal line to blue line → Width of the rink | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `thin-c-nhl-first-hart-medium` | order / medium (4) | Wayne Gretzky → Mario Lemieux → Sidney Crosby → Connor McDavid | <https://www.nhl.com/news/nhl-hart-memorial-trophy-winners-complete-list-287743272> |
| `thin-c-stanley-cup-single-title-teams` | order / medium (4) | Calgary Flames → Dallas Stars → Anaheim Ducks → St. Louis Blues | <https://media.nhl.com/site/asset/public/ext/2023-24/INFORMATION%20ON%20STANLEY%20CUP-WINNING%20ROSTERS%20SINCE%201917-18.pdf> |
| `thin-c-nhl-stick-and-goal-lengths` | order / medium (4) — as of 2026-11-30 | Width of a stick blade → Length of a stick blade → Height of the goal → Length of a stick | <https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf> |
| `thin-c-nhl-first-hart-hard` | order / hard (5) | Jaromir Jagr → Joe Sakic → Alex Ovechkin → Nikita Kucherov | <https://www.nhl.com/news/nhl-hart-memorial-trophy-winners-complete-list-287743272> |
| `thin-c-nhl-goaltender-hart-winners` | order / hard (6) | Dominik Hasek → Jose Theodore → Carey Price → Connor Hellebuyck | <https://www.nhl.com/news/nhl-hart-memorial-trophy-winners-complete-list-287743272> |

### f1

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `thin-c-f1-practice-sessions` | estimate / easy (2) — as of 2026-11-30 | 3 sessions | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-formula-1-weekend.5RFZzGXNhEi9AEuMXwo987> |
| `thin-c-f1-cars-per-team` | estimate / easy (1) — as of 2026-11-30 | 2 cars | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `thin-c-f1-sprint-winner-points` | estimate / medium (3) — as of 2026-11-30 | 8 points | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-formula-1-weekend.5RFZzGXNhEi9AEuMXwo987> |
| `thin-c-f1-2026-team-count` | estimate / medium (3) — as of 2026-11-30 | 11 teams | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `thin-c-f1-sprint-distance` | estimate / medium (4) — as of 2026-11-30 | 100 km | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-formula-1-weekend.5RFZzGXNhEi9AEuMXwo987> |
| `thin-c-f1-1950-round-count` | estimate / hard (5) | 7 rounds | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |
| `thin-c-f1-race-start-sequence` | order / easy (2) — as of 2026-11-30 | Cars line up on the grid → Five red lights come on one by one → A short random pause → All the lights go out | <https://www.formula1.com/en/latest/article/rapid-decisions-driver-skills-and-intricate-procedures-why-race-starts-are.3uziERC5iPE5EYOPRmerXU> |
| `thin-c-f1-sprint-weekend-sessions` | order / easy (2) — as of 2026-11-30 | First practice → Sprint Qualifying → Sprint → Qualifying | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-formula-1-weekend.5RFZzGXNhEi9AEuMXwo987> |
| `thin-c-f1-qualifying-grid-order` | order / easy (2) — as of 2026-11-30 | Fastest driver in Q3 → Slowest driver in Q3 → Fastest driver knocked out in Q2 → Slowest driver in Q1 | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-formula-1-weekend.5RFZzGXNhEi9AEuMXwo987> |
| `thin-c-f1-count-sizes` | order / easy (2) — as of 2026-11-30 | Cars per team → Red starting lights → Drivers who reach Q3 → Cars on the 2026 grid | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc><br><https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-formula-1-weekend.5RFZzGXNhEi9AEuMXwo987> |
| `thin-c-f1-2025-final-points` | order / medium (4) | Lando Norris → Max Verstappen → Oscar Piastri → George Russell | <https://www.formula1.com/en/results/2025/drivers> |
| `thin-c-f1-session-lengths` | order / medium (3) — as of 2026-11-30 | Grand Prix → First practice → Q1 → Q3 | <https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-formula-1-weekend.5RFZzGXNhEi9AEuMXwo987> |
| `thin-c-f1-constructors-title-count` | order / hard (5) — as of 2026-11-30 | Ferrari → McLaren → Williams → Mercedes | <https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc> |

### olympics

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `thin-c-olympic-pool-lanes` | estimate / easy (2) — as of 2026-11-30 | 8 lanes | <https://www.teamgb.com/article/explained-swimming/475kpIQOk5GFpumPB7w5Iy> |
| `thin-c-olympic-800-free-lengths` | estimate / easy (2) | 16 lengths | <https://www.teamgb.com/article/explained-swimming/475kpIQOk5GFpumPB7w5Iy> |
| `thin-c-olympic-rowing-distance` | estimate / medium (3) — as of 2026-11-30 | 2000 metres | <https://www.teamgb.com/article/explained-olympic-rowing/53K5JxNZhK2JgwbEb0ExHd> |
| `thin-c-olympic-marathon-swim-distance` | estimate / medium (3) — as of 2026-11-30 | 10 km | <https://www.teamgb.com/article/explained-swimming/475kpIQOk5GFpumPB7w5Iy> |
| `thin-c-olympic-underwater-limit` | estimate / medium (4) — as of 2026-11-30 | 15 metres | <https://www.teamgb.com/article/explained-swimming/475kpIQOk5GFpumPB7w5Iy> |
| `thin-c-decathlon-day-one-events` | estimate / medium (4) — as of 2026-11-30 | 5 events | <https://worldathletics.org/disciplines/combinedevents/decathlon> |
| `thin-c-olympic-swim-distances` | order / easy (1) | 50 m freestyle → 400 m individual medley → 1500 m freestyle → Open-water marathon swim | <https://www.teamgb.com/article/explained-swimming/475kpIQOk5GFpumPB7w5Iy> |
| `thin-c-olympic-rowing-crew-sizes` | order / easy (2) | Single sculls → Pair → Quadruple sculls → Eight | <https://www.teamgb.com/article/explained-olympic-rowing/53K5JxNZhK2JgwbEb0ExHd> |
| `thin-c-olympic-multi-part-events` | order / easy (2) | Individual triathlon → Individual medley → Heptathlon → Decathlon | <https://www.teamgb.com/article/explained-olympic-triathlon/3VeIl8yleoaEy1B4PKUjO7><br><https://www.teamgb.com/article/explained-swimming/475kpIQOk5GFpumPB7w5Iy><br><https://worldathletics.org/disciplines/combinedevents/heptathlon><br><https://worldathletics.org/disciplines/combinedevents/decathlon> |
| `thin-c-heptathlon-day-one-order` | order / medium (4) — as of 2026-11-30 | 100 m hurdles → High jump → Shot put → 200 m | <https://worldathletics.org/disciplines/combinedevents/heptathlon> |
| `thin-c-decathlon-day-two-order` | order / medium (4) — as of 2026-11-30 | 110 m hurdles → Discus throw → Pole vault → Javelin throw | <https://worldathletics.org/disciplines/combinedevents/decathlon> |
| `thin-c-heptathlon-closing-order` | order / hard (5) — as of 2026-11-30 | 200 m → Long jump → Javelin throw → 800 m | <https://worldathletics.org/disciplines/combinedevents/heptathlon> |
| `thin-c-decathlon-mixed-order` | order / hard (5) — as of 2026-11-30 | High jump → 400 m → Discus throw → 1500 m | <https://worldathletics.org/disciplines/combinedevents/decathlon> |

### disney

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `thin-c-aurora-curse-birthday` | estimate / easy (2) | 16 birthday | <https://d23.com/a-to-z/sleeping-beauty-film/> |
| `thin-c-up-russell-age` | estimate / easy (2) | 8 years old | <https://d23.com/a-to-z/up-film/> |
| `thin-c-dalmatians-litter-size` | estimate / medium (3) | 15 puppies | <https://d23.com/a-to-z/one-hundred-and-one-dalmatians-film/> |
| `thin-c-up-carl-age` | estimate / medium (3) | 78 years old | <https://d23.com/a-to-z/up-film/> |
| `thin-c-rapunzel-hair-feet` | estimate / medium (4) | 70 feet | <https://d23.com/a-to-z/tangled-film/> |
| `thin-c-fantasia-sequence-count` | estimate / medium (4) | 8 sequences | <https://d23.com/a-to-z/fantasia-film/> |
| `thin-c-little-mermaid-story-order` | order / easy (2) | Ariel falls for Prince Eric → Ariel rescues Eric in a storm → Ursula swaps Ariel’s voice for legs → Ariel and Eric foil Ursula | <https://d23.com/a-to-z/little-mermaid-the-film/> |
| `thin-c-dalmatians-story-order` | order / easy (2) | Pongo arranges to marry Perdita → Perdita gives birth to puppies → Cruella has the puppies kidnapped → The stolen puppies are found at Hell Hall | <https://d23.com/a-to-z/one-hundred-and-one-dalmatians-film/> |
| `thin-c-walt-disney-world-park-openings` | order / medium (4) | Magic Kingdom → EPCOT → Disney’s Hollywood Studios → Disney’s Animal Kingdom | <https://d23.com/a-to-z/walt-disney-world-resort/> |
| `thin-c-disney-resort-openings` | order / medium (3) | Disneyland → Tokyo Disneyland → Hong Kong Disneyland → Shanghai Disney Resort | <https://d23.com/a-to-z/disneyland/><br><https://d23.com/a-to-z/tokyo-disneyland/><br><https://d23.com/a-to-z/hong-kong-disneyland/><br><https://d23.com/a-to-z/shanghai-disney-resort/> |

### superheroes

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `thin-c-guardians-2014-team-size` | estimate / easy (2) | 5 heroes | <https://d23.com/a-to-z/guardians-of-the-galaxy-film/> |
| `thin-c-incredibles-children-count` | estimate / easy (2) | 3 children | <https://d23.com/a-to-z/incredibles-the-film/> |
| `thin-c-black-panther-release-year` | estimate / medium (3) | 2018 year | <https://d23.com/a-to-z/black-panther-film/> |
| `thin-c-endgame-runtime-minutes` | estimate / medium (4) | 181 minutes | <https://d23.com/a-to-z/avengers-endgame-film/> |
| `thin-c-incredibles-release-year` | estimate / medium (4) | 2004 year | <https://d23.com/a-to-z/incredibles-the-film/> |
| `thin-c-ant-man-release-year` | estimate / medium (4) | 2015 year | <https://d23.com/a-to-z/ant-man-film/> |
| `thin-c-batman-origin-sequence` | order / easy (2) | Thomas and Martha Wayne are killed → Alfred raises the orphaned Bruce → Bruce vows war on all criminals → Bruce becomes Batman | <https://www.dc.com/characters/batman> |
| `thin-c-black-panther-2018-story-order` | order / easy (2) | The King of Wakanda dies → T’Challa returns home to Wakanda → A powerful old enemy reappears → T’Challa rallies his allies | <https://d23.com/a-to-z/black-panther-film/> |
| `thin-c-mcu-2014-2019-releases` | order / medium (3) | Guardians of the Galaxy → Doctor Strange → Avengers: Infinity War → Avengers: Endgame | <https://d23.com/a-to-z/guardians-of-the-galaxy-film/><br><https://d23.com/a-to-z/doctor-strange-film/><br><https://d23.com/a-to-z/avengers-infinity-war-film/><br><https://d23.com/a-to-z/avengers-endgame-film/> |
| `thin-c-dc-debut-superman-to-harley` | order / medium (4) | Superman → The Flash → Supergirl → Harley Quinn | <https://www.dc.com/characters/superman><br><https://www.dc.com/characters/the-flash><br><https://www.dc.com/characters/supergirl><br><https://www.dc.com/characters/harley-quinn> |
| `thin-c-dc-debut-batman-to-justice-league` | order / medium (4) | Batman → Green Lantern → Wonder Woman → Justice League | <https://www.dc.com/characters/batman><br><https://www.dc.com/characters/green-lantern><br><https://www.dc.com/characters/wonder-woman> |
| `thin-c-mcu-2016-2018-releases` | order / hard (5) | Ant-Man → Captain America: Civil War → Thor: Ragnarok → Black Panther | <https://d23.com/a-to-z/ant-man-film/><br><https://d23.com/a-to-z/captain-america-civil-war-film/><br><https://d23.com/a-to-z/thor-ragnarok-film/><br><https://d23.com/a-to-z/black-panther-film/> |
| `thin-c-batman-early-comics-sequence` | order / hard (6) | Batman debuts → Batman’s origin is revealed → Robin debuts → Gotham City is named | <https://www.dc.com/characters/batman> |

## Left out, and why

**Not verified on an official source:**

- **Erling Haaland's 36 Premier League goals in 2022/23.** The premierleague.com record page could not be retrieved, and only secondary sources gave the final total.
- **Miroslav Klose's 16 men's World Cup goals.** This was not confirmed on a FIFA page.
- **Paris 2024 medal totals (USA 126, China 91, Great Britain 65) and the five Olympic rings.** olympics.com returned 503 errors or timed out throughout, and only press sources were reachable.
- **Rugby union goalpost width and crossbar height.** On World Rugby's Law 1 page these appear only in a diagram, not in the text.
- **World Athletics hurdle heights.** The official technical-rules table was not retrieved.
- **NFL quarterback draft years (Manning, Brady, Rodgers, Mahomes).** The nfl.com player pages show no draft details.
- **NBA playoff round names and Play-In seeding.** No official nba.com format page was found.
- **Marvel comic first appearances, such as Black Panther, Iron Man and Wolverine.** marvel.com returned 403. DC and D23 sources were used instead.
- **The 2026 F1 calendar size and order.** formula1.com's 2026 racing page lists 23 rounds, with a round headed "Bahrain Grand Prix in Malaysia". That conflicts with the 24 races in its introduction article, so no calendar question was written.
- **2026 World Cup results.** FIFA's match API shows a final score, but match results were not used. Only the published schedule (104 matches) and stage names were used.

**Dropped as duplicates or rewordings of existing questions:**

- Snooker's maximum break (147) and the black ball's value
- A cricket pitch's 22 yards, and six balls to an over
- Rugby union's try value and team size
- The highest three-dart score (180)
- The Premier League's point for a draw, and substitutes allowed
- NBA fouling out after six personal fouls, and quarter length
- NHL minor penalty length, and players on the ice
- NFL downs, field-goal value, end-zone depth and quarter length
- F1 second-place points (18)
- The heptathlon and decathlon event totals
- The number of Infinity Stones
- Snow White's seven dwarfs
- Superman's debut in Action Comics #1
- Disneyland Paris's 1992 opening

**Caveats kept in the records:**

- The WPBSA rulebook read was the May 2022 PDF; the WPBSA says a September 2024 version is current. The snooker colour values are long-standing, but the record is marked `mayChange`.
- The WDF rules read are the 2018 20th revised edition and are marked the same way.
- D23 gives Guardians of the Galaxy's date as "release planned for August 1, 2014". It is used only to order that film before films from 2016 to 2019.

## Tests and fixture updates

`test/thin-cells-c.test.js` runs through the real `makeQuestions` selector. It asserts that:

- every estimate and order cell for the nine categories deals at least five questions in each band, all inside the band and without duplicates;
- each record has a unique `thin-c-` id and prompt, a source, evidence, scope, verification dates and a grade inside its band;
- each estimate has a unit and its range contains the answer, and each order has four distinct items;
- each record is reachable with its authored answer, grade, unit/range and `verifiedSourceFor` source;
- `questionLevelAudit()` reports nothing.

Three existing fixtures changed because these cells are now deeper. What each one guards is kept:

- `test/factual-supply-november30.test.js`: the 14 formerly empty cells must still contain their three original records, inside the band. The test no longer assumes the cell holds only those three.
- `test/play-controls.test.js`: So Close NBA easy now deals 5, not 3, and asking for 10 still returns no duplicates and stays in band. Sports easy now offers a round of 5, not 2. The "offer only the live size" check now uses any category whose easy band is below five, found from live supply.
- `test/play-controls-http.test.js`: the same supply changes, plus a check that a round larger than the offered size, or a too-small band, is rejected. The untimed So Close room now plays its five questions.
