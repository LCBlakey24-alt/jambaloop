// Source-reviewed estimate and ordering questions that deepen the shared
// trivia cells to ten per band (depth batch 2: animals, space, language, maths,
// sports, football, NBA, NFL, NHL, F1, Olympics, Disney and superheroes).
// Each record names the page or rulebook read on 1 December 2026. Original
// calculations are marked as derived and carry their working. Rules and records
// that can change carry mayChange/asOf. Per-record review dates do not claim a
// review of the whole library.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, factualScope, extra = {}) =>
  Object.freeze({id, type, difficulty, prompt, answer, source, evidence, factualScope,
    verifiedOn: '2026-12-01', reviewedOn: '2026-12-01', status: 'verified', mayChange: false, ...extra});
const number = (id, difficulty, prompt, answer, unit, min, max, source, evidence, scope, extra) =>
  reviewed(id, 'estimate', difficulty, prompt, answer, source, evidence, scope, {unit, min, max, ...extra});
const order = (id, difficulty, prompt, answer, source, evidence, scope, extra) =>
  reviewed(id, 'order', difficulty, prompt, Object.freeze(answer), source, evidence, scope, extra);
const derived = derivation => ({status: 'derived', derivation});
const edition = {mayChange: true, asOf: '2026-12-01'};
const derivedEdition = derivation => ({...edition, ...derived(derivation)});

// Maths method references (OpenStax Contemporary Mathematics).
const openstax = slug => `https://openstax.org/books/contemporary-mathematics/pages/${slug}`;

// NBA official rules and nba.com history pages.
const nbaRule = slug => `https://official.nba.com/${slug}/`;
const nbaCourt = nbaRule('rule-no-1-court-dimensions-equipment');
const nbaTiming = nbaRule('rule-no-5-scoring-and-timing');
const nbaMvp = 'https://www.nba.com/news/history-mvp-award-winners';
const nbaChampions = 'https://www.nba.com/news/history-nba-champions';
const nbaPlayIn = 'https://www.nba.com/news/nba-play-in-tournament';

export const reviewedDepth2December1 = {
  maths: [
    // Estimates, easy
    number('depth2-maths-eight-times-six', 1, 'What is 8 multiplied by 6?', 48, '', 0, 100,
      openstax('3-2-the-integers'), 'Original calculation: 8 × 6 = 48.', 'Whole-number multiplication', derived('8 * 6 = 48')),
    number('depth2-maths-fifty-six-plus-thirty-seven', 1, 'What is 56 added to 37?', 93, '', 0, 200,
      openstax('3-2-the-integers'), 'Original calculation: 56 + 37 = 93.', 'Whole-number addition', derived('56 + 37 = 93')),
    number('depth2-maths-half-of-250', 2, 'What is half of 250?', 125, '', 0, 250,
      openstax('3-4-rational-numbers'), 'Original calculation: 250 ÷ 2 = 125.', 'Exact halving of a whole number', derived('250 / 2 = 125')),
    number('depth2-maths-egg-boxes', 2, 'A box holds 6 eggs. How many eggs are in 9 full boxes?', 54, 'eggs', 0, 100,
      openstax('3-2-the-integers'), 'Original calculation: 9 boxes × 6 eggs = 54 eggs.', 'Full boxes only; whole eggs', derived('9 * 6 = 54')),
    number('depth2-maths-sixty-four-minus-twenty-nine', 2, 'What is 64 take away 29?', 35, '', 0, 100,
      openstax('3-2-the-integers'), 'Original calculation: 64 − 29 = 35.', 'Whole-number subtraction', derived('64 - 29 = 35')),
    // Estimates, medium
    number('depth2-maths-fifteen-percent-of-240', 3, 'What is 15 percent of 240?', 36, '', 0, 240,
      openstax('6-1-understanding-percent'), 'OpenStax: part = percent × total, with the percent in decimal form; 0.15 × 240 = 36.', 'Exact percentage of a whole number', derived('0.15 * 240 = 36')),
    number('depth2-maths-252-divided-by-seven', 3, 'What is 252 divided by 7?', 36, '', 0, 100,
      openstax('3-2-the-integers'), 'Original calculation: 7 × 36 = 252, so 252 ÷ 7 = 36.', 'Exact whole-number division', derived('252 / 7 = 36')),
    number('depth2-maths-thirteen-times-fourteen', 4, 'What is 13 multiplied by 14?', 182, '', 0, 400,
      openstax('3-2-the-integers'), 'Original calculation: 13 × 14 = 130 + 52 = 182.', 'Whole-number multiplication', derived('13 * 14 = 13 * 10 + 13 * 4 = 130 + 52 = 182')),
    number('depth2-maths-mean-of-four-scores', 4, 'What is the mean of 12, 15, 18 and 27?', 18, '', 0, 50,
      openstax('8-3-mean-median-and-mode'), 'OpenStax defines the mean as the sum of the values divided by how many there are: 72 ÷ 4 = 18.', 'Arithmetic mean of four whole numbers', derived('(12 + 15 + 18 + 27) / 4 = 72 / 4 = 18')),
    // Estimates, hard
    number('depth2-maths-fifteenth-fibonacci', 6, 'In the Fibonacci sequence that begins 1, 1, 2, 3, 5, what is the 15th term?', 610, '', 0, 2000,
      openstax('3-10-arithmetic-sequences'), 'OpenStax describes the Fibonacci sequence as starting 1 and 1, each later term being the sum of the previous two.', 'Terms counted from the first 1', derived('1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610')),
    number('depth2-maths-primes-below-fifty', 5, 'How many prime numbers are less than 50?', 15, 'primes', 0, 50,
      openstax('3-1-prime-and-composite-numbers'), 'Primes below 50: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47.', 'Positive primes; 1 is not prime', derived('count of {2,3,5,7,11,13,17,19,23,29,31,37,41,43,47} = 15')),
    number('depth2-maths-podium-arrangements', 6, 'Eight runners race. In how many different ways can gold, silver and bronze be awarded?', 336, 'ways', 0, 1000,
      openstax('7-2-permutations'), 'OpenStax Example 7.4: 8 possibilities for first, 7 for second and 6 for third gives 8 × 7 × 6.', 'No ties; each medal goes to a different runner', derived('8 * 7 * 6 = 336')),
    number('depth2-maths-square-root-1764', 5, 'What is the square root of 1,764?', 42, '', 0, 100,
      openstax('3-5-irrational-numbers'), 'Original calculation: 42 × 42 = 1,764.', 'Positive square root', derived('42^2 = 1764')),
    number('depth2-maths-rise-then-fall', 6, 'A £80 price rises by 25%, then the new price falls by 20%. What is the final price in pounds?', 80, 'pounds', 0, 200,
      openstax('6-1-understanding-percent'), 'Using part = percent × total: 80 × 1.25 = 100, then 100 − 20% of 100 = 80.', 'Each percentage applies to the price at that moment', derived('80 * 1.25 = 100; 100 * 0.8 = 80')),
    // Orders, easy
    order('depth2-maths-digit-swap-order', 1, 'Order these look-alike numbers from smallest to largest.', ['19', '91', '109', '190'],
      openstax('3-2-the-integers'), 'Two-digit numbers are smaller than three-digit numbers; 19 < 91 and 109 < 190.', 'Whole numbers', derived('19 < 91 < 109 < 190')),
    order('depth2-maths-addition-answers', 1, 'Order these additions by their answers, smallest first.', ['6 + 3', '5 + 5', '8 + 4', '7 + 7'],
      openstax('3-2-the-integers'), 'Original calculation: 9, 10, 12 and 14.', 'Whole-number sums', derived('9 < 10 < 12 < 14')),
    order('depth2-maths-subtraction-answers', 2, 'Order these subtractions by their answers, smallest first.', ['20 − 13', '15 − 7', '18 − 9', '30 − 19'],
      openstax('3-2-the-integers'), 'Original calculation: 7, 8, 9 and 11.', 'Whole-number differences', derived('7 < 8 < 9 < 11')),
    order('depth2-maths-money-amounts', 2, 'Order these amounts of money, smallest first.', ['£0.45', '£0.54', '£1.05', '£1.50'],
      openstax('3-4-rational-numbers'), 'Compare the pounds first, then the decimal places: 0.45, 0.54, 1.05 and 1.50.', 'Amounts in pounds written as decimals', derived('0.45 < 0.54 < 1.05 < 1.50')),
    order('depth2-maths-doubles-order', 2, 'Order these by their answers, smallest first.', ['Double 15', 'Double 18', 'Double 21', 'Double 25'],
      openstax('3-2-the-integers'), 'Doubling multiplies by two: 30, 36, 42 and 50.', 'Whole numbers', derived('30 < 36 < 42 < 50')),
    // Orders, medium
    order('depth2-maths-small-decimals', 3, 'Order these decimals from smallest to largest.', ['0.09', '0.2', '0.25', '0.3'],
      openstax('3-4-rational-numbers'), 'Written to two places: 0.09, 0.20, 0.25 and 0.30.', 'Exact decimals', derived('0.09 < 0.20 < 0.25 < 0.30')),
    order('depth2-maths-angle-sizes', 3, 'Order these angles by size, smallest first.', ['Half a right angle', 'Right angle', 'Straight angle', 'Full turn'],
      openstax('10-2-angles'), 'OpenStax: a right angle is 90°, a straight angle 180° and a full rotation 360°; half a right angle is 45°.', 'Angles in degrees', derived('45 < 90 < 180 < 360')),
    order('depth2-maths-mixed-operation-answers', 3, 'Order these calculations by their answers, smallest first.', ['100 ÷ 4', '3 × 9', '6²', '120 ÷ 3'],
      openstax('3-3-order-of-operations'), 'Original calculation: 25, 27, 36 and 40.', 'Exact whole-number answers', derived('25 < 27 < 36 < 40')),
    order('depth2-maths-negative-decimals', 4, 'Order these positive and negative decimals from smallest to largest.', ['−2.5', '−1.75', '−0.5', '0.25'],
      openstax('3-2-the-integers'), 'On a number line, the further left a negative number sits, the smaller it is.', 'Signed decimals', derived('-2.5 < -1.75 < -0.5 < 0.25')),
    order('depth2-maths-near-one-fractions', 4, 'Order these fractions, each one part short of a whole, from smallest to largest.', ['2/3', '3/4', '4/5', '5/6'],
      openstax('3-4-rational-numbers'), 'As decimals: 0.667, 0.75, 0.8 and 0.833.', 'Exact values', derived('0.666... < 0.75 < 0.8 < 0.833...')),
    // Orders, hard
    order('depth2-maths-small-value-mix', 5, 'Order these values from smallest to largest.', ['0.1²', '1/8', '15%', '0.2'],
      openstax('3-4-rational-numbers'), 'As decimals: 0.01, 0.125, 0.15 and 0.2.', 'Exact values', derived('0.01 < 0.125 < 0.15 < 0.2')),
    order('depth2-maths-root-fifty-mix', 6, 'Order these numbers, all greater than 7, from smallest to largest.', ['√50', '7.2', '22/3', '2³'],
      openstax('3-5-irrational-numbers'), '√50 ≈ 7.071, 22/3 ≈ 7.333 and 2³ = 8.', 'Exact values, not rounded', derived('7.071... < 7.2 < 7.333... < 8')),
    order('depth2-maths-near-125-order', 6, 'Order these by value, smallest first.', ['5!', '11²', '5³', '2⁷'],
      openstax('3-8-exponents'), 'Original calculation: 120, 121, 125 and 128.', 'Whole-number factorials and powers', derived('5! = 120 < 11^2 = 121 < 5^3 = 125 < 2^7 = 128')),
    order('depth2-maths-divisor-counts', 5, 'Order these numbers by how many whole-number divisors they have, fewest first.', ['13', '9', '8', '12'],
      openstax('3-1-prime-and-composite-numbers'), '13 has 2 divisors (1, 13); 9 has 3; 8 has 4; 12 has 6 (1, 2, 3, 4, 6, 12).', 'Positive divisors including 1 and the number', derived('2 < 3 < 4 < 6')),
    order('depth2-maths-probability-order', 5, 'Order these events by probability, least likely first.',
      ['Two dice total 12', 'One die shows 6', 'A card drawn from a full deck is a heart', 'One coin lands heads'],
      openstax('7-5-basic-concepts-of-probability'), 'Favourable over total outcomes: 1/36, 1/6, 13/52 = 1/4 and 1/2.', 'Fair dice and coin; standard 52-card deck without jokers', derived('1/36 < 1/6 < 1/4 < 1/2')),
  ],
  nba: [
    // Estimates, easy
    number('depth2-nba-overtime-timeouts', 2, 'How many team timeouts does each NBA team get in an overtime period?', 2, 'timeouts', 0, 10,
      nbaTiming, 'NBA Rule 5, Section VI.2: each team is allowed two team timeouts in each overtime period.', 'Official NBA rules; per team, per overtime period', edition),
    number('depth2-nba-playoff-teams-per-conference', 2, 'Once the Play-In Tournament is over, how many teams from each NBA conference are in the playoffs?', 8, 'teams', 0, 20,
      nbaPlayIn, 'NBA.com: the top six in each conference qualify directly and the Play-In decides the 7th and 8th seeds.', '2026 NBA postseason format, per conference', edition),
    number('depth2-nba-play-in-teams-per-conference', 2, 'How many teams from each NBA conference take part in the Play-In Tournament?', 4, 'teams', 0, 15,
      nbaPlayIn, 'NBA.com: the teams finishing 7th to 10th in each conference play in the Play-In Tournament.', '2026 SoFi NBA Play-In Tournament, per conference', edition),
    number('depth2-nba-tapped-free-throw-points', 2, 'In the NBA, how many points does a player score by tapping in a missed free throw?', 2, 'points', 0, 5,
      nbaTiming, 'NBA Rule 5, Section I.7: a missed free throw tapped into the basket counts two points.', 'Official NBA rules; tap-in during live play after a missed free throw', edition),
    number('depth2-nba-2026-finals-games', 2, 'How many games were played in the 2026 NBA Finals, won by the New York Knicks?', 5, 'games', 0, 10,
      nbaChampions, 'NBA.com lists 2025-26: New York Knicks beat San Antonio Spurs 4-1, so five games were played.', '2025-26 NBA Finals', derived('4 wins + 1 loss = 5 games')),
    // Estimates, medium
    number('depth2-nba-jordan-mvp-count', 3, 'How many regular-season NBA MVP awards did Michael Jordan win?', 5, 'awards', 0, 10,
      nbaMvp, 'NBA.com lists Jordan as MVP in 1987-88, 1990-91, 1991-92, 1995-96 and 1997-98.', 'Regular-season Most Valuable Player only; Finals MVPs excluded', derived('count of 1988, 1991, 1992, 1996, 1998 = 5')),
    number('depth2-nba-backboard-width', 3, 'How wide is an NBA backboard, in feet?', 6, 'feet', 0, 20,
      nbaCourt, 'NBA Rule 1: the backboard measures 6 feet horizontally and 3½ feet vertically.', 'Official NBA rules; backboard face width', edition),
    number('depth2-nba-celtics-title-count', 4, 'As of the end of the 2025–26 season, how many NBA championships had the Boston Celtics won?', 18, 'titles', 0, 40,
      nbaChampions, 'NBA.com lists Boston titles in 1957, 1959–66 (eight), 1968, 1969, 1974, 1976, 1981, 1984, 1986, 2008 and 2024.', 'NBA Finals wins by the Boston Celtics, 1946-47 to 2025-26',
      derivedEdition('1 + 8 + 2 + 2 + 3 + 1 + 1 = 18')),
    number('depth2-nba-mandatory-timeouts', 4, 'How many mandatory timeouts are there in each NBA period?', 2, 'timeouts', 0, 10,
      nbaTiming, 'NBA Rule 5, Section VI.3: there shall be two mandatory timeouts in each period.', 'Official NBA rules; regulation periods', edition),
    number('depth2-nba-2025-finals-games', 4, 'How many games did the 2025 NBA Finals between Oklahoma City and Indiana last?', 7, 'games', 0, 10,
      nbaChampions, 'NBA.com lists 2024-25: Oklahoma City Thunder beat Indiana Pacers 4-3, so seven games were played.', '2024-25 NBA Finals', derived('4 wins + 3 losses = 7 games')),
    number('depth2-nba-disqualified-replacement-seconds', 4, 'How many seconds does an NBA team have to replace a disqualified player?', 30, 'seconds', 0, 120,
      nbaTiming, 'NBA Rule 5, Section II.5: a total of 30 seconds is permitted to replace a disqualified player.', 'Official NBA rules', edition),
    // Estimates, hard
    number('depth2-nba-kareem-mvp-count', 5, 'How many regular-season NBA MVP awards did Kareem Abdul-Jabbar win?', 6, 'awards', 0, 15,
      nbaMvp, 'NBA.com lists Abdul-Jabbar as MVP in 1970-71, 1971-72, 1973-74, 1975-76, 1976-77 and 1979-80.', 'Regular-season Most Valuable Player only', derived('count of six listed seasons = 6')),
    number('depth2-nba-russell-mvp-count', 6, 'How many regular-season NBA MVP awards did Bill Russell win?', 5, 'awards', 0, 15,
      nbaMvp, 'NBA.com lists Russell as MVP in 1957-58, 1960-61, 1961-62, 1962-63 and 1964-65.', 'Regular-season Most Valuable Player only', derived('count of five listed seasons = 5')),
    number('depth2-nba-three-point-arc-inches', 6, 'How far is the NBA three-point arc from the middle of the basket, in inches?', 285, 'inches', 100, 500,
      nbaCourt, 'NBA Rule 1: the arc is 23 feet 9 inches from the middle of the basket; 23 × 12 + 9 = 285.', 'Official NBA rules; the arc, not the 22-foot corners',
      derivedEdition('23 * 12 + 9 = 285 inches')),
    number('depth2-nba-fourth-period-timeout-limit', 6, 'What is the most timeouts one NBA team may take in the fourth period?', 4, 'timeouts', 0, 10,
      nbaTiming, 'NBA Rule 5, Section VI.1: a team may take no more than four timeouts in the fourth period.', 'Official NBA rules; regulation fourth period', edition),
    number('depth2-nba-pistons-title-count', 5, 'As of the end of the 2025–26 season, how many NBA championships had the Detroit Pistons won?', 3, 'titles', 0, 20,
      nbaChampions, 'NBA.com lists Detroit titles in 1988-89, 1989-90 and 2003-04; the Fort Wayne Pistons lost the 1955 and 1956 Finals.', 'NBA Finals wins, 1946-47 to 2025-26',
      derivedEdition('1989, 1990, 2004 = 3')),
    // Orders, easy
    order('depth2-nba-postseason-sequence', 1, 'Put these parts of the NBA season in order, first to last.',
      ['Regular season', 'Play-In Tournament', 'Playoff first round', 'NBA Finals'], [nbaPlayIn, nbaChampions],
      'NBA.com: the 2026 regular season ended 12 April, the Play-In ran 14–17 April and the playoffs began 18 April; the Finals decide the champion.', '2025-26 NBA season calendar', edition),
    order('depth2-nba-basic-numbers', 2, 'Order these NBA numbers, smallest first.',
      ['Quarters in a game', 'Players per team on court', 'Minutes in a quarter', 'Seconds on the shot clock'], [nbaTiming, 'https://official.nba.com/rule-no-7-24-second-clock/', 'https://official.nba.com/rule-no-3-players-substitutes-and-coaches/'],
      'NBA rules: 4 periods (Rule 5), five players (Rule 3), 12-minute periods (Rule 5) and a 24-second clock (Rule 7).', 'Official NBA rules; regulation play', edition),
    order('depth2-nba-recent-champions', 2, 'Order these NBA champions by the season they won the title, earliest first.',
      ['Denver Nuggets', 'Boston Celtics', 'Oklahoma City Thunder', 'New York Knicks'], nbaChampions,
      'NBA.com: Denver 2022-23, Boston 2023-24, Oklahoma City 2024-25 and New York 2025-26.', 'NBA Finals winners, 2022-23 to 2025-26'),
    order('depth2-nba-court-markings-from-basket', 2, 'Order these NBA court markings by distance from the basket, nearest first.',
      ['Restricted-area arc', 'Free-throw line', 'Three-point arc', 'Midcourt line'], nbaCourt,
      'NBA Rule 1: restricted area 4 ft from the basket centre; free-throw line 15 ft from the backboard; arc 23 ft 9 in; the midcourt line divides the court.', 'Official NBA court markings, measured from one basket', edition),
    order('depth2-nba-recent-first-mvps', 2, 'Order these recent MVPs by the season of their first award, earliest first.',
      ['Kevin Durant', 'James Harden', 'Joel Embiid', 'Shai Gilgeous-Alexander'], nbaMvp,
      'NBA.com: Durant 2013-14, Harden 2017-18, Embiid 2022-23 and Gilgeous-Alexander 2024-25.', 'Regular-season MVP award'),
    // Orders, medium
    order('depth2-nba-mvp-firsts-bird-to-curry', 4, 'Order these MVPs from four different decades by their first award, earliest first.',
      ['Larry Bird', 'Allen Iverson', 'LeBron James', 'Stephen Curry'], nbaMvp,
      'NBA.com: Bird 1983-84, Iverson 2000-01, James 2008-09 and Curry 2014-15.', 'Regular-season MVP award'),
    order('depth2-nba-first-title-franchises', 4, 'Order these franchises by their first NBA championship, earliest first.',
      ['Milwaukee Bucks', 'Portland Trail Blazers', 'Houston Rockets', 'Miami Heat'], nbaChampions,
      'NBA.com: Milwaukee 1970-71, Portland 1976-77, Houston 1993-94 and Miami 2005-06.', 'NBA Finals wins under the current franchise'),
    order('depth2-nba-finals-1990-to-2002', 3, 'Order these NBA Finals by season, earliest first.',
      ['Pistons beat Trail Blazers', 'Rockets beat Knicks', 'Spurs beat Knicks', 'Lakers beat Nets'], nbaChampions,
      'NBA.com: Detroit over Portland 1989-90, Houston over New York 1993-94, San Antonio over New York 1998-99, Lakers over New Jersey 2001-02.', 'NBA Finals results; each pairing met in the Finals once in this period'),
    order('depth2-nba-game-durations', 4, 'Order these NBA game durations, shortest first.',
      ['Additional team timeout', 'Interval before an overtime period', 'Overtime period', 'Half-time interval'], nbaTiming,
      'NBA Rule 5: additional timeout 1:15; 2:30 before each overtime; overtime five minutes; half-time 15 minutes.', 'Official NBA rules; locally televised timing where it differs', edition),
    order('depth2-nba-champions-1970s', 3, 'Order these 1970s NBA champions by season, earliest first.',
      ['Milwaukee Bucks', 'Golden State Warriors', 'Washington Bullets', 'Seattle SuperSonics'], nbaChampions,
      'NBA.com: Milwaukee 1970-71, Golden State 1974-75, Washington 1977-78 and Seattle 1978-79.', 'NBA Finals winners in the 1970s'),
    // Orders, hard
    order('depth2-nba-mvp-award-counts', 5, 'Order these retired players by number of regular-season NBA MVP awards, fewest first.',
      ['Kobe Bryant', 'Steve Nash', 'Larry Bird', 'Michael Jordan'], nbaMvp,
      'Counted from NBA.com: Bryant 1, Nash 2, Bird 3 and Jordan 5.', 'Regular-season MVP awards, career totals', derived('1 < 2 < 3 < 5')),
    order('depth2-nba-early-mvps', 6, 'Order these early NBA MVPs by the season of their first award, earliest first.',
      ['Bob Pettit', 'Bill Russell', 'Oscar Robertson', 'Dave Cowens'], nbaMvp,
      'NBA.com: Pettit 1955-56, Russell 1957-58, Robertson 1963-64 and Cowens 1972-73.', 'Regular-season MVP award'),
    order('depth2-nba-title-totals', 6, 'Order these franchises by NBA championships won to the end of 2025–26, fewest first.',
      ['Miami Heat', 'Chicago Bulls', 'Los Angeles Lakers', 'Boston Celtics'], nbaChampions,
      'Counted from NBA.com: Miami 3, Chicago 6, Lakers 17 (including Minneapolis) and Boston 18.', 'NBA Finals wins, 1946-47 to 2025-26',
      derivedEdition('3 < 6 < 17 < 18')),
    order('depth2-nba-court-distances', 5, 'Order these NBA court distances, shortest first.',
      ['Restricted-area radius', 'Free-throw line to backboard', 'Three-point arc to basket centre', 'Baseline to sideline hash mark'], nbaCourt,
      'NBA Rule 1: 4 ft; 15 ft; 23 ft 9 in; sideline hash marks 28 ft from the baseline.', 'Official NBA rules', edition),
    order('depth2-nba-mvp-counts-big-men', 6, 'Order these players by number of regular-season NBA MVP awards, fewest first.',
      ['Dirk Nowitzki', 'Tim Duncan', 'Moses Malone', 'Wilt Chamberlain'], nbaMvp,
      'Counted from NBA.com: Nowitzki 1, Duncan 2, Malone 3 and Chamberlain 4.', 'Regular-season MVP awards, career totals', derived('1 < 2 < 3 < 4')),
  ],
};

for (const entries of Object.values(reviewedDepth2December1)) Object.freeze(entries);
Object.freeze(reviewedDepth2December1);
