# Numeric wrong answers: removing the "ignore the extremes" shortcut (30 November 2026)

## The problem

The [quiz and mechanics audit](GAME_AUDIT_2026-11-30_QUIZ_AND_MECHANICS.md) found the same kind of shortcut that [Brain Ladder](CONTENT_DEPTH_REVIEW_2026-11-30.md) had, in a milder form. When all four multiple-choice options are numbers, the correct value was almost always one of the **two middle values**. The buttons were shuffled, but the answer's value rank was not balanced. Ignoring the smallest and largest numbers gave a player close to a free 50/50.

The audit counted 172 of 193 shared questions (89%) and 62 of 66 Grid Gambit rows (94%). Its scratch scan drew through `makeQuestions`, which serves one variant per fact family, and appears to have counted digit-only options. This record uses a wider and exact measure: every authored row the selectors can serve, including number words ("Four") and options that share a unit ("10 feet", "£42", "11th century", "51%"). A row counts when all four options parse to distinct numbers with the same unit.

## Before and after

The correct value's rank among the four options, smallest first:

| Measure | Shared bank before | Shared bank after | Grid Gambit before | Grid Gambit after |
|---|---|---|---|---|
| Numeric questions | 226 | 226 | 94 | 94 |
| Smallest | 10 (4.4%) | 56 (24.8%) | 2 (2.1%) | 23 (24.5%) |
| 2nd smallest | 113 (50.0%) | 58 (25.7%) | 48 (51.1%) | 24 (25.5%) |
| 2nd largest | 92 (40.7%) | 57 (25.2%) | 42 (44.7%) | 24 (25.5%) |
| Largest | 11 (4.9%) | 55 (24.3%) | 2 (2.1%) | 23 (24.5%) |
| **Middle pair (either middle value)** | **205 (90.7%)** | **115 (50.9%)** | **90 (95.7%)** | **48 (51.1%)** |

Because the buttons are shuffled, "always press the k-th smallest number" wins exactly as often as that rank's row above. The best fixed rank now wins 25.7% in the shared bank and 25.5% in Grid Gambit, close to the 25% baseline for four options. Before, it won 50.0% and 51.1%. The middle pair is now about 50%, which is simply the chance of covering two of four options. Narrowing to the middle pair no longer gives any advantage over a coin flip between two.

On the audit's digit-only subset of the shared bank (165 rows), the middle pair falls from 148 (89.7%) to 80 (48.5%). The ranks are 41 / 37 / 43 / 44.

Further shortcuts were checked, because fixing the rank must not open a new tell:

| Strategy | Shared before | Shared after | Grid before | Grid after |
|---|---|---|---|---|
| Four evenly spaced values (share of questions) | 93 (41.2%) | 12 (5.3%) | 46 (48.9%) | 4 (4.3%) |
| Pick the value nearest the average (ties shared) | 47.1% | 23.2% | 53.2% | 22.9% |
| Pick the only odd or only even value | 8.4% | 10.6% | 8.5% | 12.8% |
| Pick one of the two closest-together values | 28.8% | 29.5% | 27.7% | 29.4% |

Evenly spaced runs, such as 4, 5, 6, 7 with the answer 5, mattered. After the rank fix alone, 63 of the 228 rows would still have been evenly spaced, with the answer in the middle pair in 54 of them. "If the four values are evenly spaced, pick the second smallest" would have won 34 of those 63. A third group of revisions therefore keeps the answer's rank but breaks the even spacing. The 12 evenly spaced sets that remain are split 2 / 3 / 2 / 5 across the ranks.

The closest-pair strategy is about 4 points above chance, both before and after. It comes from deliberately close near-miss distractors such as 24 vs 25 December or 2023 vs 2024. Removing those would make the questions easier, so this residual is recorded, not chased.

## Method

The change is authored, explicit data, not a generated transform. [`numeric-distractors-2026-11-30.js`](../numeric-distractors-2026-11-30.js) lists 141 revisions. Each entry has the question's prompt, its correct answer, the previous three wrong answers and the revised three wrong answers.

- The bank files are not edited. The shared selectors apply a revision in `formatQuestion` in `questions.js`, which every multiple-choice draw passes through: Classic Quiz and its relatives, Board Race, Knockout, curated editions, Catch Up, Spotlight Wheel and the party games that use `makeQuestions`. Grid Gambit applies the same revision when it builds its catalogue in `grid-gambit-bank.js`. One table therefore serves both games consistently.
- A revision applies only while the authored row still has exactly the previous wrong answers, in any order, with the same prompt and correct answer. If a content worker later edits that row, the revision stops applying and the regression test fails. It is never silently overwritten.
- Rows were chosen to balance both pools at once. In Grid Gambit, 17 middle answers became the smallest value, 4 upper-middle answers became the smallest and 21 became the largest. The shared-only rows were then balanced the same way. Where a set was a natural run, the existing near-miss distractors were kept and only the wrong-side values were replaced.
- New values use the answer's own units and step size, are positive and whole for counts, and are plausible traps where possible: the discount instead of the sale price (£12, £6), 9 × 6 instead of 9 + 6 (54), the total pieces in chess (32), the number of rooms in Cluedo (9), rugby league's 13, real Disney acquisition years (2009 Marvel, 2012 Lucasfilm, 2019 Fox), and other medieval English battles for Agincourt (Crécy 1346, Poitiers 1356, Shrewsbury 1403).
- Every revision was reviewed by eye for correctness. That meant no neighbouring count that could be argued, no anniversary or reissue year, no rounding that could match, and no value that is right under a different reading of the prompt. Three questionable old distractors were removed on the way: **0.5** points for a free throw (impossible), **25** Advent calendar doors (many calendars have 25) and **7** points for a touchdown (defensible if the conversion is counted).

Prompts, correct answers, question ids, levels and history ids are unchanged. The identity hash of all 204 served occurrences of the revised questions (shared bank plus Grid Gambit tiles) was captured before the change and still matches.

## Tests

`test/numeric-distractor-balance.test.js`:

1. Forces **every** numeric authored row through the selector that really serves it: bank rows through `specialistLevelQuestion` with every competing row already asked, curated edition rows through `makeQuestions`, and the two board-expert rows through `boardQuestion`. Each served question must show its reviewed choices.
2. Measures the value rank on the shuffled buttons as served. Each rank must be 22–28%, the middle pair at most 52%, and no fixed rank above 28%. **It fails before the fix** (rank 1 of 4 is 10/226).
3. Applies the same bounds to Grid Gambit's catalogue, and checks 25 dealt boards against it (fails before the fix: 2/94).
4. Checks spacing, parity and closeness to the average. Fewer than 10% may be evenly spaced, the unique-parity answer must be at most 15% and the nearest-average answer at most 28%. This fails before the fix: 93/226 were evenly spaced.
5. Checks that each revision still matches its authored row. Each changed question must have exactly one correct option and three distinct wrong ones, in the answer's unit, positive and whole for counts.
6. Checks that prompts, correct answers, levels and history ids of the revised questions match the pre-change hash.

## Changed questions

"Rank" is the correct value's position among the four, smallest = 1. "Where" says whether the row is served by the shared bank, Grid Gambit or both. Values are listed smallest first.

| # | Prompt | Answer | Old wrong answers | New wrong answers | Rank | Where |
|---|---|---|---|---|---|---|
| 1 | Across the EU, roughly what share of eligible voters turned out for the 2024 European elections? | 51% | 43%, 58%, 66% | 58%, 63%, 70% | 2 → 1 | Both |
| 2 | How deep is each end zone on an NFL field? | 10 yards | 5 yards, 15 yards, 20 yards | 12 yards, 15 yards, 20 yards | 2 → 1 | Both |
| 3 | How many bits make up one byte? | 8 | 4, 10, 16 | 10, 12, 16 | 2 → 1 | Both |
| 4 | How many sides does a hexagon have? | 6 | 5, 7, 8 | 7, 8, 10 | 2 → 1 | Both |
| 5 | How many drivers does each Formula 1 team enter in a Grand Prix? | Two | One, Three, Four | Three, Four, Six | 2 → 1 | Both |
| 6 | How many faces does an ordinary dice have? | Six | Four, Eight, Ten | Eight, Ten, Twenty | 2 → 1 | Both |
| 7 | How many goals must a player score in one game to complete a hat-trick? | Three | Two, Four, Five | Four, Five, Seven | 2 → 1 | Both |
| 8 | How many lines are there on a standard musical stave? | Five | Four, Six, Seven | Six, Seven, Nine | 2 → 1 | Both |
| 9 | How many sides does a triangle have? | Three | Two, Four, Five | Four, Six, Eight | 2 → 1 | Both |
| 10 | How many tiles are there in a standard double-six set of dominoes? | 28 | 24, 30, 36 | 30, 32, 36 | 2 → 1 | Both |
| 11 | In backgammon, how many checkers does each player start with? | 15 | 12, 16, 18 | 16, 17, 20 | 2 → 1 | Both |
| 12 | In the 2026 season, how many teams are in each of the NFL’s eight divisions? | Four | Three, Five, Six | Five, Six, Eight | 2 → 1 | Both |
| 13 | In the poem often known as ’Twas the Night Before Christmas, how many reindeer pull the sleigh? | Eight | Six, Nine, Twelve | Nine, Ten, Twelve | 2 → 1 | Both |
| 14 | In which year did Disney complete its purchase of Pixar? | 2006 | 2004, 2009, 2012 | 2009, 2012, 2019 | 2 → 1 | Both |
| 15 | In which year did the Peterloo Massacre take place in Manchester? | 1819 | 1799, 1832, 1848 | 1832, 1848, 1867 | 2 → 1 | Both |
| 16 | In which year was the first live-action X-Men film released? | 2000 | 1998, 2002, 2003 | 2002, 2003, 2006 | 2 → 1 | Both |
| 17 | In which year were the first Winter Olympic Games held, at Chamonix in France? | 1924 | 1920, 1928, 1932 | 1928, 1932, 1948 | 2 → 1 | Both |
| 18 | One hen lays 9 eggs and another lays 6. How many eggs is that altogether? | 15 | 13, 14, 16 | 16, 17, 54 | 3 → 1 | Both |
| 19 | What is the next prime number after 13? | 17 | 14, 15, 19 | 19, 21, 25 | 3 → 1 | Both |
| 20 | What is the sum of all the whole numbers from 1 to 20? | 210 | 190, 200, 220 | 220, 231, 400 | 3 → 1 | Both |
| 21 | Just Fontaine of France scored 13 goals at a single men’s World Cup. In which year? | 1958 | 1950, 1954, 1962 | 1962, 1966, 1974 | 3 → 1 | Both |
| 22 | A theatre has 17 rows with 14 seats in each row. How many seats are there? | 238 | 228, 248, 258 | 248, 252, 258 | 2 → 1 | Shared |
| 23 | At sea level, at what temperature does water boil in degrees Celsius? | 100 | 90, 110, 212 | 110, 120, 212 | 2 → 1 | Shared |
| 24 | From how many yards is a penalty kick taken? | 12 | 10, 15, 18 | 15, 18, 20 | 2 → 1 | Shared |
| 25 | How high above the floor is an NBA rim? | 10 feet | 9 feet, 11 feet, 12 feet | 11 feet, 12 feet, 14 feet | 2 → 1 | Shared |
| 26 | How long is an NFL field between the goal lines? | 100 yards | 90 yards, 110 yards, 120 yards | 110 yards, 120 yards, 150 yards | 2 → 1 | Shared |
| 27 | How many cards are in a standard deck, not counting jokers? | 52 | 48, 54, 56 | 54, 56, 60 | 2 → 1 | Shared |
| 28 | How many doors does a traditional Advent calendar have? | 24 | 12, 25, 31 | 28, 30, 31 | 2 → 1 | Shared |
| 29 | How many hours are there in a week? | 168 | 144, 172, 186 | 172, 186, 192 | 2 → 1 | Shared |
| 30 | How many legs does a spider have? | 8 | 6, 10, 12 | 10, 12, 16 | 2 → 1 | Shared |
| 31 | How many legs does an adult insect normally have? | 6 | 4, 8, 10 | 8, 10, 14 | 2 → 1 | Shared |
| 32 | How many letter tiles does each Scrabble player hold? | 7 | 6, 8, 9 | 8, 9, 12 | 2 → 1 | Shared |
| 33 | How many minutes long is a quarter in the NBA? | 12 | 10, 15, 20 | 15, 20, 24 | 2 → 1 | Shared |
| 34 | How many periods are in a regulation NHL game? | 3 | 2, 4, 5 | 4, 6, 9 | 2 → 1 | Shared |
| 35 | How many points does a safety give the defending team? | 2 | 1, 3, 6 | 3, 4, 6 | 2 → 1 | Shared |
| 36 | How many points is a successful free throw worth? | 1 | 0.5, 2, 3 | 2, 3, 5 | 2 → 1 | Shared |
| 37 | How many seconds does an NBA team have to attempt a shot on each possession? | 24 | 20, 30, 35 | 30, 35, 45 | 2 → 1 | Shared |
| 38 | How many world titles did Ayrton Senna win? | 3 | 2, 4, 5 | 4, 5, 7 | 2 → 1 | Shared |
| 39 | In what year did the Berlin Wall fall? | 1989 | 1985, 1991, 1993 | 1991, 1993, 1996 | 2 → 1 | Shared |
| 40 | In what year was Magna Carta first issued? | 1215 | 1066, 1415, 1492 | 1265, 1415, 1492 | 2 → 1 | Shared |
| 41 | In which century did the Battle of Hastings occur? | 11th century | 9th century, 13th century, 15th century | 12th century, 13th century, 15th century | 2 → 1 | Shared |
| 42 | In which year did Damon Hill win the world title? | 1996 | 1993, 1999, 2001 | 1998, 1999, 2001 | 2 → 1 | Shared |
| 43 | What is 144 divided by 12? | 12 | 11, 14, 16 | 13, 14, 16 | 2 → 1 | Shared |
| 44 | What is 9 × 9? | 81 | 72, 90, 99 | 89, 90, 99 | 2 → 1 | Shared |
| 45 | What is the maximum break in snooker without free balls? | 147 | 140, 155, 180 | 155, 160, 180 | 2 → 1 | Shared |
| 46 | What is the value of π to two decimal places? | 3.14 | 3.12, 3.16, 3.41 | 3.16, 3.18, 3.41 | 2 → 1 | Shared |
| 47 | Approximately how long ago did the solar system form? | 4.6 billion years ago | 3.8 billion years ago, 5.4 billion years ago, 6.2 billion years ago | 2.2 billion years ago, 3.1 billion years ago, 3.8 billion years ago | 2 → 4 | Both |
| 48 | How many prime numbers are there below 30? | 10 | 9, 11, 12 | 6, 8, 9 | 2 → 4 | Both |
| 49 | In which year did the Acts of Union join the parliaments of England and Scotland? | 1707 | 1603, 1745, 1801 | 1603, 1660, 1688 | 2 → 4 | Both |
| 50 | In which year was the Battle of Agincourt fought? | 1415 | 1346, 1485, 1513 | 1346, 1356, 1403 | 2 → 4 | Both |
| 51 | What do the interior angles of a hexagon add up to? | 720 degrees | 540 degrees, 900 degrees, 1,080 degrees | 360 degrees, 540 degrees, 600 degrees | 2 → 4 | Both |
| 52 | What is one quarter of 100? | 25 | 20, 40, 50 | 5, 10, 20 | 2 → 4 | Both |
| 53 | What is the square root of 121? | 11 | 10, 12, 13 | 7, 9, 10 | 2 → 4 | Both |
| 54 | A jumper priced at £40 is reduced by 30%. What is the sale price? | £28 | £12, £26, £30 | £12, £24, £26 | 3 → 4 | Both |
| 55 | How many balls are on a snooker table at the start of a frame, including the cue ball? | 22 | 20, 21, 23 | 16, 20, 21 | 3 → 4 | Both |
| 56 | On the Beaufort wind scale, which number stands for hurricane force? | 12 | 8, 10, 15 | 8, 9, 10 | 3 → 4 | Both |
| 57 | What is 13 squared? | 169 | 144, 156, 196 | 26, 143, 156 | 3 → 4 | Both |
| 58 | What is 2 to the power of 6? | 64 | 32, 36, 128 | 12, 32, 36 | 3 → 4 | Both |
| 59 | What is the cube root of 729? | 9 | 7, 8, 11 | 5, 7, 8 | 3 → 4 | Both |
| 60 | What is three-quarters of 84? | 63 | 56, 60, 66 | 21, 42, 60 | 3 → 4 | Both |
| 61 | In which year did the merged NFL and AFL first play a season as a single league? | 1970 | 1960, 1966, 1976 | 1960, 1966, 1967 | 3 → 4 | Both |
| 62 | How many world drivers’ championships did Alain Prost win? | Four | Two, Three, Five | One, Two, Three | 3 → 4 | Both |
| 63 | In the English version of Scrabble, how many points is the letter Q worth? | Ten | Five, Eight, Twelve | Five, Six, Eight | 3 → 4 | Both |
| 64 | How many hurdles does each runner have to clear in a 110 metres hurdles race? | Ten | Eight, Nine, Twelve | Six, Eight, Nine | 3 → 4 | Both |
| 65 | How many keys does a standard full-size piano have? | 88 | 76, 84, 92 | 61, 76, 84 | 3 → 4 | Both |
| 66 | How many players does a netball team have on court at one time? | Seven | Five, Six, Eight | Three, Five, Six | 3 → 4 | Both |
| 67 | Under IFAB Law 3, what is the maximum number of players one football team may have on the pitch? | Eleven | Nine, Ten, Twelve | Seven, Nine, Ten | 3 → 4 | Grid only |
| 68 | A £48 board game is reduced by one eighth of its price. What is the new price? | £42 | £40, £44, £46 | £6, £36, £40 | 2 → 4 | Shared |
| 69 | How long is a standard football match, not counting stoppage time? | 90 minutes | 80 minutes, 100 minutes, 120 minutes | 60 minutes, 75 minutes, 80 minutes | 2 → 4 | Shared |
| 70 | How long is each period in an NHL game? | 20 minutes | 15 minutes, 25 minutes, 30 minutes | 10 minutes, 12 minutes, 15 minutes | 2 → 4 | Shared |
| 71 | How many bones does a typical adult human have? | 206 | 186, 226, 246 | 186, 196, 204 | 2 → 4 | Shared |
| 72 | How many degrees are in a right angle? | 90 | 45, 180, 360 | 30, 45, 60 | 2 → 4 | Shared |
| 73 | How many minutes are there in a day? | 1,440 | 1,200, 1,640, 2,400 | 720, 1,200, 1,400 | 2 → 4 | Shared |
| 74 | A quiz awards 7 points for each correct answer. How many points are earned for 13 correct answers? | 91 | 81, 84, 98 | 77, 81, 84 | 3 → 4 | Shared |
| 75 | After how many personal fouls is an NBA player disqualified from a game? | 6 | 4, 5, 7 | 2, 4, 5 | 3 → 4 | Shared |
| 76 | How many beats does a whole note usually last in 4/4 time? | 4 | 1, 2, 8 | 1, 2, 3 | 3 → 4 | Shared |
| 77 | How many dice are rolled in Yahtzee? | 5 | 2, 3, 6 | 2, 3, 4 | 3 → 4 | Shared |
| 78 | How many gold medals did Michael Phelps win at Beijing 2008? | 8 | 6, 7, 9 | 4, 6, 7 | 3 → 4 | Shared |
| 79 | How many holes are in a standard full round of golf? | 18 | 12, 16, 20 | 9, 12, 16 | 3 → 4 | Shared |
| 80 | How many Infinity Stones are there? | 6 | 4, 5, 7 | 2, 4, 5 | 3 → 4 | Shared |
| 81 | How many points is a touchdown worth? | 6 | 3, 5, 7 | 2, 3, 5 | 3 → 4 | Shared |
| 82 | How many points is a try worth in rugby union? | 5 | 3, 4, 7 | 2, 3, 4 | 3 → 4 | Shared |
| 83 | How many points is the black ball worth in snooker? | 7 | 5, 6, 10 | 2, 5, 6 | 3 → 4 | Shared |
| 84 | How many sides does an octagon have? | 8 | 6, 7, 10 | 4, 6, 7 | 3 → 4 | Shared |
| 85 | How many world titles did Juan Manuel Fangio win? | 5 | 3, 4, 7 | 1, 3, 4 | 3 → 4 | Shared |
| 86 | In which year did Nigel Mansell win the world title? | 1992 | 1986, 1989, 1995 | 1986, 1987, 1989 | 3 → 4 | Shared |
| 87 | In which year did the Second World War end? | 1945 | 1918, 1944, 1946 | 1918, 1939, 1944 | 3 → 4 | Shared |
| 88 | In which year did the Toronto Raptors win their first NBA title? | 2019 | 2014, 2016, 2021 | 2014, 2016, 2017 | 3 → 4 | Shared |
| 89 | Max Verstappen won his fourth world title in which year? | 2024 | 2022, 2023, 2025 | 2021, 2022, 2023 | 3 → 4 | Shared |
| 90 | Since 2010, how many points does a Grand Prix winner receive? | 25 | 10, 20, 30 | 10, 15, 18 | 3 → 4 | Shared |
| 91 | What is 1,000 divided by 8? | 125 | 80, 120, 150 | 75, 100, 120 | 3 → 4 | Shared |
| 92 | A standard violin has how many strings? | Four | Three, Five, Six | Three, Five, Seven | 2 → 2 | Shared |
| 93 | How long is an Olympic swimming pool? | 50 metres | 25 metres, 75 metres, 100 metres | 25 metres, 80 metres, 100 metres | 2 → 2 | Shared |
| 94 | How many bones does a typical adult human skeleton have? | 206 | 106, 306, 406 | 106, 270, 406 | 2 → 2 | Both |
| 95 | How many corners does a square have? | Four | Three, Five, Six | Three, Five, Eight | 2 → 2 | Shared |
| 96 | How many degrees do the angles of a triangle add up to? | 180 | 90, 270, 360 | 120, 270, 360 | 2 → 2 | Shared |
| 97 | How many downs does an offence get to gain ten yards? | 4 | 3, 5, 6 | 3, 5, 8 | 2 → 2 | Shared |
| 98 | How many downs, or attempts, does an NFL team get to move the ball ten yards? | Four | Three, Five, Six | Three, Five, Ten | 2 → 2 | Both |
| 99 | How many drivers stand on the podium after a Grand Prix? | Three | Two, Four, Five | Two, Four, Six | 2 → 2 | Both |
| 100 | How many interlocking rings appear on the Olympic flag? | Five | Four, Six, Seven | Four, Six, Eight | 2 → 2 | Both |
| 101 | How many lines make up a standard musical staff? | 5 | 4, 6, 7 | 4, 6, 8 | 2 → 2 | Shared |
| 102 | How many planets are in the Solar System? | 8 | 7, 9, 10 | 7, 9, 12 | 2 → 2 | Shared |
| 103 | How many players are required for a standard game of noughts and crosses? | 2 | 1, 3, 4 | 1, 3, 5 | 2 → 2 | Shared |
| 104 | How many players does each NBA team have on the court at once? | 5 | 4, 6, 7 | 4, 6, 11 | 2 → 2 | Shared |
| 105 | How many points is a normal basket scored from inside the three-point line worth? | Two | One, Three, Four | One, Three, Five | 2 → 2 | Both |
| 106 | How many points is a safety worth in the NFL? | Two | One, Three, Four | One, Three, Six | 2 → 2 | Both |
| 107 | How many rings are on the Olympic flag? | 5 | 4, 6, 7 | 3, 6, 7 | 2 → 2 | Shared |
| 108 | How many sides does a dodecagon have? | 12 | 10, 14, 16 | 10, 14, 20 | 2 → 2 | Shared |
| 109 | How many strings does a violin have? | Four | Three, Five, Six | Three, Six, Seven | 2 → 2 | Both |
| 110 | How many suspects are there in classic Cluedo? | 6 | 5, 7, 8 | 5, 7, 9 | 2 → 2 | Shared |
| 111 | How many zones do the two blue lines divide a hockey rink into? | 3 | 2, 4, 5 | 2, 4, 6 | 2 → 2 | Shared |
| 112 | In A Christmas Carol, how many spirits visit Scrooge after the ghost of Jacob Marley? | Three | Two, Four, Five | Two, Four, Seven | 2 → 2 | Both |
| 113 | In cricket, how many legal balls are in a standard over? | 6 | 5, 7, 8 | 5, 8, 10 | 2 → 2 | Shared |
| 114 | In noughts and crosses, how many of your marks in a row do you need to win? | Three | Two, Four, Five | Two, Four, Six | 2 → 2 | Both |
| 115 | In tennis, what score comes after 30 in a standard game? | 40 | 35, 45, 50 | 35, 45, 60 | 2 → 2 | Shared |
| 116 | In the NHL regular season, how many skaters per side play in overtime? | 3 | 2, 4, 5 | 2, 4, 6 | 2 → 2 | Shared |
| 117 | In what year was Yellowstone National Park established? | 1872 | 1868, 1876, 1880 | 1864, 1876, 1890 | 2 → 2 | Both |
| 118 | In which year did James Hunt win the world title? | 1976 | 1972, 1980, 1984 | 1973, 1979, 1984 | 2 → 2 | Shared |
| 119 | In which year did the First World War begin? | 1914 | 1912, 1916, 1918 | 1912, 1916, 1919 | 2 → 2 | Both |
| 120 | What do the three angles inside any triangle add up to? | 180 degrees | 90 degrees, 270 degrees, 360 degrees | 90 degrees, 270 degrees, 540 degrees | 2 → 2 | Both |
| 121 | What is 144 shared equally between 12? | 12 | 11, 13, 14 | 11, 13, 16 | 2 → 2 | Both |
| 122 | What is the average of 4, 8 and 12? | 8 | 6, 10, 12 | 6, 9, 12 | 2 → 2 | Shared |
| 123 | How long is a cricket pitch, measured from one set of stumps to the other? | 22 yards | 18 yards, 20 yards, 24 yards | 16 yards, 20 yards, 24 yards | 3 → 3 | Both |
| 124 | How many pieces does each player have at the start of a game of chess? | 16 | 12, 14, 18 | 12, 14, 32 | 3 → 3 | Both |
| 125 | How many players does a football team have on the pitch at the start of a match? | Eleven | Nine, Ten, Twelve | Seven, Ten, Twelve | 3 → 3 | Shared |
| 126 | How many players does each team have on the field at once? | 11 | 9, 10, 12 | 9, 10, 15 | 3 → 3 | Shared |
| 127 | How many players does one football team have on the pitch at kick-off? | Eleven | Nine, Ten, Twelve | Eight, Ten, Twelve | 3 → 3 | Both |
| 128 | How many points is a field goal worth? | 3 | 1, 2, 4 | 1, 2, 6 | 3 → 3 | Shared |
| 129 | How many rings are on the Olympic flag? | Five | Three, Four, Six | Three, Four, Seven | 3 → 3 | Shared |
| 130 | How many teams are in the NFL? | 32 | 28, 30, 34 | 28, 30, 36 | 3 → 3 | Shared |
| 131 | In Scrabble, how many letter tiles does each player draw to begin the game? | Seven | Five, Six, Eight | Four, Six, Eight | 3 → 3 | Both |
| 132 | In association football, how many players form a full side on the field at kick-off? | 11 | 9, 10, 12 | 9, 10, 13 | 3 → 3 | Shared |
| 133 | In which year did the WNBA, the NBA’s sister league for women, play its first season? | 1997 | 1987, 1992, 2002 | 1984, 1992, 2002 | 3 → 3 | Both |
| 134 | Kimi Räikkönen won the world title in which year? | 2007 | 2003, 2005, 2009 | 2003, 2005, 2008 | 3 → 3 | Shared |
| 135 | Since the 2022–23 season, how many substitutes can a Premier League team normally use in a match? | 5 | 3, 4, 6 | 3, 4, 9 | 3 → 3 | Shared |
| 136 | Under the April 2026 WCA rules, what is the maximum written solution length for 3×3×3 Fewest Moves, counting rotations? | 80 moves | 60 moves, 70 moves, 90 moves | 50 moves, 75 moves, 100 moves | 3 → 3 | Grid only |
| 137 | What is 25 multiplied by 12? | 300 | 250, 275, 325 | 250, 275, 350 | 3 → 3 | Both |
| 138 | What is the next prime number after 7? | 11 | 9, 10, 12 | 9, 10, 13 | 3 → 3 | Shared |
| 139 | What is the total of all the whole numbers from 1 to 20? | 210 | 190, 200, 220 | 190, 200, 231 | 3 → 3 | Both |
| 140 | You have 12 sweets and eat 5 of them. How many are left? | 7 | 5, 6, 8 | 5, 6, 17 | 3 → 3 | Both |
| 141 | How many edges does a cube have? | 12 | 6, 8, 10 | 4, 6, 8 | 4 → 4 | Both |

## Left unchanged, and why

- **87 numeric rows keep their wrong answers.** A balanced bank needs about half its answers in the middle two ranks. Rows were left as they were when their answer was already the smallest or largest (for example 1 point for a free throw, 9.58 seconds, 1967, CDXLIV = 444, 99, 626), or when their existing middle placement was needed for the 25% split and their spacing was uneven.
- **"How many corners does a square have?" (4 with 3, 5, 6) is kept on purpose.** It is the real level 1 tile shown in the recorded Grid Gambit guide film (`scripts/show-films/grid-gambit-example.json`, checked by `test/grid-gambit-film.test.js`) and in the Grid Gambit practice demo in `public/learning.js`. Changing it would make the film show choices the game no longer deals. "How many sides does a hexagon have?" took its place in the balance.
- **Twelve evenly spaced sets remain** (2 / 3 / 2 / 5 across the ranks). For example, 1 with 2, 3, 4 and 2 with 4, 6, 8, the only even prime. Some runs are the natural choices: four titles with one, two and three, or Verstappen's fourth title year with his first three. They are balanced, so they point nowhere.
- **Options that do not share one unit are out of scope.** Examples are "0 degrees" with "45 degrees west" and "90 degrees east" (longitude), and Christmas Eve with "6 January". Value order is not obvious there, so no rank shortcut was measured. Their wrong answers are unchanged.
- **Brain Ladder** has its own balanced generator and regression ([content depth review](CONTENT_DEPTH_REVIEW_2026-11-30.md)). Estimate and order questions (So Close, Way Off, More or Less, Rare Find) have no wrong-answer sets and are untouched.
- **Source files.** No bank file, prompt or answer was edited. Other workers are adding estimate and order records in parallel, and the revision table keeps this change in one place. A later content pass may fold the revised wrong answers into the source rows. If so, delete the matching entries here in the same commit; test 5 will flag any entry left orphaned.
- **New numeric questions** added later are not automatically balanced. Tests 2 to 4 will fail if new rows push any rank above 28% or the middle pair above 52%.
