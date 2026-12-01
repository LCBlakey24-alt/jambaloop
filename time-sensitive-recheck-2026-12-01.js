// Bounded re-check of time-sensitive questions, 1 December 2026.
// See docs/TIME_SENSITIVE_RECHECK_2026-12-01.md for the scan and verdicts.
//
// Prompts are NOT reworded here: a prompt's text is its history id
// (public/question-history.js), so a reworded prompt would reach players who
// had already seen it. Instead each undated time-sensitive row is registered
// with mayChange and the date its answer was last confirmed (asOf). This is a
// bounded re-check, not a full library review: public/content-date.js is
// unchanged.
//
// method: 'fetched'  - an official or primary page was read on 1 December 2026
//         'searched' - current reporting was read on 1 December 2026
//         'standing' - no event since the last check could change the answer
//                      (for example, no Summer Olympics since Paris 2024); no
//                      page was re-read for it.
const checkedOn = '2026-12-01';
const row = (bank, category, format, prompt, answer, kind, method, source, note) =>
  Object.freeze({bank, category, format, prompt, answer, kind, method, source, note,
    verdict: 'confirmed', mayChange: true, asOf: checkedOn});

const fifa2026 = 'https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey';
const uefa2026 = 'https://www.uefa.com/uefachampionsleague/news/02a5-20c02e59f219-15e92acdc717-1000/';
const nhl2026 = 'https://www.nhl.com/news/carolina-hurricanes-win-2026-stanley-cup-final';
const olympicHockey2026 = 'https://www.nhl.com/news/topic/olympics/united-states-canada-2026-olympics-gold-medal-game-recap-february-22-2026';
const f1Mercedes2026 = 'https://www.formula1.com/en/latest/article/rivals-congratulate-mercedes-on-2026-constructors-championship-after-sao-paulo-gp.5mQ3BkVs5HLP8LE8PduoWY';
const f1Drivers2026 = 'https://www.aljazeera.com/sports/2026/11/9/lando-norris-wins-sao-palo-grand-prix-but-mercedes-seal-constructors-title';
const waRecords = 'https://worldathletics.org/records/by-discipline/sprints/100-metres/all/men';
const pfrRushing = 'https://www.pro-football-reference.com/leaders/rush_yds_career.htm';
const premierLeague = 'https://www.premierleague.com/en/news/4365156/premier-leagues-beginners-guide-all-you-need-to-know';

export const timeSensitiveRecheck = Object.freeze({
  checkedOn,
  entries: Object.freeze([
    // Records and title counts
    row('trivia', 'football', 'choice', 'Which country has won the most men’s World Cups?', 'Brazil', 'record', 'fetched', fifa2026,
      'Spain beat Argentina in the 19 July 2026 final (Spain’s second title). Brazil keep five; Germany and Italy four.'),
    row('trivia', 'football', 'boolean', 'Brazil have won the men’s World Cup five times.', 'true', 'record', 'fetched', fifa2026,
      'Unchanged by the 2026 tournament, won by Spain. Next change possible at the 2030 World Cup.'),
    row('trivia', 'football', 'choice', 'Which is the only country to have played at every men’s World Cup?', 'Brazil', 'record', 'searched',
      'https://www.beinsports.com/en-us/soccer/fifa-world-cup-2026/articles/national-teams-with-the-most-fifa-world-cup-appearances-2026-05-05',
      'Brazil played at the 2026 finals, their 23rd appearance; no other country has played at every edition.'),
    row('trivia', 'football', 'choice', 'Which club has won the European Cup / Champions League the most times?', 'Real Madrid', 'record', 'fetched', uefa2026,
      'Paris Saint-Germain won the 30 May 2026 final, so Real Madrid’s record 15 titles stand.'),
    row('trivia', 'nhl', 'choice', 'Which team has won the most Stanley Cups?', 'Montreal Canadiens', 'record', 'fetched', nhl2026,
      'Carolina won the 2026 Cup (their second). Montreal keep 24.'),
    row('trivia', 'nhl', 'boolean', 'The Montreal Canadiens have won more Stanley Cups than any other team.', 'true', 'record', 'fetched', nhl2026,
      'Unchanged by Carolina’s 2026 title.'),
    row('trivia', 'nhl', 'choice', 'In which year did the Toronto Maple Leafs last win the Stanley Cup?', '1967', 'holder', 'fetched', nhl2026,
      'Toronto did not win in 2026 (Carolina beat Vegas), so 1967 remains their last title. Changes when Toronto next wins.'),
    row('trivia', 'nhl', 'choice', 'Which country has won the most Olympic gold medals in men’s ice hockey?', 'Canada', 'record', 'fetched', olympicHockey2026,
      'The United States beat Canada in the 2026 final, its third gold; Canada keep nine and the lead.'),
    row('trivia', 'olympics', 'choice', 'Which country has won the most Winter Olympic medals overall?', 'Norway', 'record', 'searched',
      'https://www.euronews.com/2026/02/23/norway-tops-the-medals-count-as-milan-cortina-olympics-close-in-verona-arena',
      'Norway also topped the 2026 table (41 medals), extending its all-time lead.'),
    row('trivia', 'olympics', 'choice', 'Which swimmer has won the most Olympic medals of all time?', 'Michael Phelps', 'record', 'standing', null,
      '28 medals. No Summer Games since Paris 2024; next possible change Los Angeles 2028.'),
    row('trivia', 'olympics', 'choice', 'Which British cyclist has won the most Olympic gold medals?', 'Jason Kenny', 'record', 'standing', null,
      'Seven golds. No Summer Games since Paris 2024; next possible change Los Angeles 2028.'),
    row('trivia', 'olympics', 'choice', 'What is Usain Bolt’s 100 metres world record time?', '9.58 seconds', 'record', 'searched', waRecords,
      'World Athletics still lists 9.58 (Berlin, 16 August 2009); 2026 reports found no ratified faster time.'),
    row('trivia', 'olympics', 'boolean', 'Usain Bolt holds the men’s 100 metres world record.', 'true', 'record', 'searched', waRecords,
      'As above.'),
    row('trivia', 'nfl', 'choice', 'Who is the NFL’s all-time leading rusher?', 'Emmitt Smith', 'record', 'searched', pfrRushing,
      '18,355 yards; the nearest active player was below 13,000 after the 2025 season.'),
    row('trivia', 'nfl', 'boolean', 'Jerry Rice holds the NFL record for career receiving yards.', 'true', 'record', 'standing', null,
      '22,895 yards; no active player is within reach in a single season.'),
    row('trivia', 'nfl', 'choice', 'Which quarterback has won the most Super Bowls?', 'Tom Brady', 'record', 'searched',
      'https://africa.espn.com/nfl/story/_/id/47822193/2026-super-bowl-lx-patriots-seahawks-live-highlights-results',
      'Seven, retired 2023. Super Bowl LX (February 2026) went to Seattle; no active quarterback is close.'),
    row('trivia', 'f1', 'choice', 'Which team has won the most constructors’ championships?', 'Ferrari', 'record', 'fetched', f1Mercedes2026,
      'Formula 1, after Mercedes’ 2026 title: Ferrari 16, McLaren 10, Williams and Mercedes 9.'),
    row('trivia', 'f1', 'boolean', 'Fernando Alonso has won three world titles.', 'false', 'holder', 'fetched', f1Drivers2026,
      'Kimi Antonelli won the 2026 drivers’ title; Alonso still has two (2005, 2006).'),
    row('trivia', 'general', 'choice', 'Which language has the most native speakers in the world?', 'Mandarin Chinese', 'record', 'searched',
      'https://www.britannica.com/topic/languages-by-number-of-native-speakers-2228882',
      'Mandarin leads first-language counts by several hundred million speakers.'),
    row('trivia', 'christmas', 'estimate', 'How many times has a Band Aid recording of “Do They Know It’s Christmas?” been the UK Christmas number one?', '3 times', 'record', 'standing',
      null,
      '1984, 1989 and 2004. The 2026 Christmas number one is announced on 26 December 2026; re-check then.'),
    row('trivia', 'sports', 'choice', 'Which sport’s World Championship is played at the Crucible Theatre in Sheffield?', 'Snooker', 'holder', 'searched',
      'https://www.skysports.com/more-sports/snooker/news/29877/13523797/snooker-world-championship-to-stay-at-sheffields-crucible-theatre-until-2045-with-venue-set-to-benefit-from-a-major-refurbishment',
      'March 2026 deal keeps the event at the Crucible until at least 2045; it may move temporarily during refurbishment after 2028.'),
    row('trivia', 'news', 'order', 'Put these Summer Olympics host cities in order of their most recent Games, earliest first.', 'London > Rio de Janeiro > Tokyo > Paris', 'holder', 'standing',
      null,
      '2012, 2016, 2020 (held 2021) and 2024. None of the four is due to host again before Los Angeles 2028 or Brisbane 2032.'),

    // Counts of states, members and teams
    row('trivia', 'geography', 'choice', 'How many states make up the United States?', '50', 'count', 'standing', null, 'Unchanged since 1959.'),
    row('trivia', 'geography', 'estimate', 'How many US states are there?', '50 states', 'count', 'standing', null, 'Unchanged since 1959.'),
    row('soclose', 'geography', 'estimate', 'How many states make up the United States of America?', '50 states', 'count', 'standing', null, 'Unchanged since 1959.'),
    row('trivia', 'geography', 'estimate', 'How many countries make up the United Kingdom?', '4 countries', 'count', 'standing',
      null, 'England, Scotland, Wales and Northern Ireland.'),
    row('trivia', 'geography', 'estimate', 'How many states does Australia have, not counting its territories?', '6 states', 'count', 'standing',
      null, 'Six states; territories excluded by the prompt.'),
    row('trivia', 'geography', 'estimate', 'How many provinces does Canada have, excluding its territories?', '10 provinces', 'count', 'standing',
      null, 'Ten provinces and three territories.'),
    row('rare', 'Geography', undefined, 'Name one of Canada’s ten provinces. The three territories do not count.',
      'Ontario, Quebec, Nova Scotia, New Brunswick, Manitoba, British Columbia, Prince Edward Island, Saskatchewan, Alberta, Newfoundland and Labrador', 'count', 'standing',
      null, 'Ten provinces and three territories.'),
    row('trivia', 'geography', 'estimate', 'How many federal states (Länder) does Germany have?', '16 states', 'count', 'standing',
      null, 'Sixteen Länder since 1990.'),
    row('trivia', 'geography', 'order', 'Order these countries by their number of states or cantons, fewest first.', 'Australia > Germany > Switzerland > United States', 'count', 'standing',
      null, '6, 16, 26 and 50.'),
    row('trivia', 'nfl', 'choice', 'How many teams are in the NFL?', '32', 'count', 'standing', null, '32 teams since 2002; none added for 2026.'),
    row('trivia', 'nfl', 'boolean', 'The NFL has 30 teams.', 'false', 'count', 'standing', null, '32 teams.'),
    row('trivia', 'football', 'boolean', 'The Premier League is made up of 20 clubs.', 'true', 'count', 'standing', premierLeague,
      '20 clubs in 2026–27; the 2026–27 rule changes reported by clubs do not alter league size.'),
    row('trivia', 'football', 'estimate', 'How many clubs play in the Premier League each season?', '20 clubs', 'count', 'standing', premierLeague, 'As above.'),
    row('rare', 'Sports', undefined, 'Name one of the eight member universities of the Ivy League athletic conference.',
      'Brown, Columbia, Cornell, Dartmouth, Harvard, Penn, Princeton, Yale', 'count', 'standing',
      null, 'Eight members since the conference was formed in 1954.'),

    // Current venues and capacities
    row('trivia', 'football', 'choice', 'Which club plays its home matches at the Etihad Stadium?', 'Manchester City', 'venue', 'standing', null, 'No move announced.'),
    row('trivia', 'football', 'choice', 'Which London club plays its home matches at Selhurst Park?', 'Crystal Palace', 'venue', 'standing', null, 'No move announced.'),
    row('trivia', 'football', 'choice', 'Which club plays its home games at Anfield?', 'Liverpool', 'venue', 'standing', null, 'No move announced.'),
    row('trivia', 'football', 'choice', 'Which English club is nicknamed “the Magpies” and plays at St James’ Park?', 'Newcastle United', 'venue', 'standing',
      null, 'Still the home ground in 2026–27.'),
    row('trivia', 'football', 'choice', 'Camp Nou is the home stadium of which club?', 'Barcelona', 'venue', 'searched',
      'https://www.fcbarcelona.com/en/news/4407322/fc-barcelona-4-0-athletic-club-triumphant-return',
      'Barcelona returned to the rebuilt Spotify Camp Nou on 22 November 2025 after playing at Montjuïc.'),
    row('trivia', 'football', 'choice', 'Stamford Bridge is the home ground of which club?', 'Chelsea', 'venue', 'standing', null, 'No move announced.'),
    row('trivia', 'football', 'choice', 'Which club plays its home games at the Allianz Arena in Munich?', 'Bayern Munich', 'venue', 'standing', null, 'No move announced.'),
    row('trivia', 'football', 'choice', 'Which club plays its home games at Old Trafford?', 'Manchester United', 'venue', 'standing', null,
      'A new stadium is planned but not yet in use.'),
    row('trivia', 'nba', 'choice', 'Which NBA team plays its home games at Madison Square Garden?', 'New York Knicks', 'venue', 'standing', null, 'No move announced.'),
    row('trivia', 'nhl', 'choice', 'Which NHL team plays its home games at Madison Square Garden?', 'New York Rangers', 'venue', 'standing', null, 'No move announced.'),
    row('trivia', 'nfl', 'choice', 'Which NFL team plays its home games at Lambeau Field?', 'Green Bay Packers', 'venue', 'standing', null, 'No move announced.'),
    row('trivia', 'nfl', 'choice', 'Which team plays its home games at Lambeau Field?', 'Green Bay Packers', 'venue', 'standing', null, 'No move announced.'),
    row('trivia', 'nfl', 'choice', 'Which team plays its home games at Arrowhead Stadium?', 'Kansas City Chiefs', 'venue', 'searched',
      'https://www.nfl.com/news/chiefs-renderings-new-kansas-stadium-open-2031',
      'True through the 2030 season. The Chiefs plan to move to a new stadium in Kansas in 2031; retire or reword this row then.'),
    row('trivia', 'football', 'choice', 'What is the popular name of the stadium that is home to Boca Juniors in Buenos Aires?', 'La Bombonera', 'venue', 'standing',
      null, 'No move announced.'),
    row('trivia', 'football', 'estimate', 'What is the capacity of Wembley Stadium?', '90000 seats', 'venue', 'standing', null,
      'Published capacity 90,000; no change announced.'),
    row('soclose', 'sports', 'estimate', 'What is the capacity of Wembley Stadium, to the nearest thousand?', '90000 seats', 'venue', 'standing', null,
      'As above.'),

    // Current rules, guidance and specifications
    row('trivia', 'general', 'estimate', 'How much does a current UK £2 coin weigh, in grams?', '12 grams', 'rule', 'searched',
      'https://royalmint.com/discover/uk-coins/coin-design-and-specifications/two-pound-coin', 'The Royal Mint lists 12.0 g and 28.4 mm.'),
    row('trivia', 'food', 'estimate', 'What is the most salt, in grams, the NHS says adults should eat in a day?', '6 grams', 'rule', 'fetched',
      'https://www.nhs.uk/live-well/eat-well/food-types/salt-in-your-diet/', 'NHS: no more than 6 g a day for adults.'),
    row('soclose', 'general', 'estimate', 'What is the national speed limit for a car that is not towing on a UK motorway, in miles per hour?', '70 mph', 'rule', 'fetched',
      'https://www.gov.uk/speed-limits', 'GOV.UK: 70 mph for cars on motorways.'),
    row('trivia', 'f1', 'estimate', 'What is the minimum race distance, in kilometres, of most Grands Prix (not Monaco)?', '305 km', 'rule', 'searched',
      'https://www.tsn.ca/motorsports/formula-1/article/f1-races-to-be-15-km-shorter-from-2027-after-fia-agrees-reduction-n1-49999414',
      'Correct for 2026 (FIA 2026 Sporting Regulations). Reported to fall to 290 km from 2027: needs rewording or retiring before the 2027 season.'),
    row('trivia', 'space', 'boolean', 'Pluto is officially classed as a dwarf planet.', 'true', 'rule', 'standing',
      null, 'IAU classification since 2006; unchanged.'),
    row('trivia', 'space', 'boolean', 'The International Space Station travels around Earth.', 'true', 'holder', 'searched',
      'https://www.gao.gov/assets/gao-26-107805.pdf', 'Still in orbit; NASA plans to deorbit it at the end of 2030. Retire this row then.'),

    // Population
    row('trivia', 'geography', 'order', 'Order the four countries of the UK by population, smallest first.', 'Northern Ireland > Wales > Scotland > England', 'population', 'standing',
      null,
      'The gaps between the four nations are over a million people; the order cannot change between annual estimates.'),
  ]),

  // Rows already flagged mayChange without an asOf. Each is a game rule or an
  // edition fact whose source was checked on the stated date; that date is
  // recorded here as its as-of date. They were not re-fetched on 1 December.
  editionDated: Object.freeze([
    ['freshwater-in-ice-share', '2026-11-28'],
    ...['fide-queenside-castling-symbol', 'othello-no-flip-must-pass', 'backgammon-single-checker-blot', 'catan-base-pasture-wool',
      'uno-basic-reverse-direction', 'fide-promotion-second-queen', 'fide-files-white-order', 'othello-black-opens',
      'catan-base-winning-target', 'uno-basic-wild-value', 'classic-jenga-block-count', 'classic-connect-four-grid-spaces',
      'english-draughts-starting-men-per-player', 'othello-initial-board-disc-count', 'scrabble-seven-tile-bonus',
      'classic-monopoly-ordinary-dice-count', 'basic-uno-opening-hand-size', 'classic-risk-continent-count', 'basic-uno-setup-sequence',
      'battleship-shot-sequence', 'jenga-successful-turn-sequence', 'war-opening-round-sequence', 'memory-successful-pair-sequence',
      'snap-first-match-sequence', 'monopoly-building-progress', 'monopoly-rent-turn-sequence', 'chess-white-queenside-back-rank',
      'connect-four-disc-drop-sequence', 'standard-poker-matching-rank-hands', 'icao-alphabet-words', 'outdoor-mens-decathlon-events',
    ].map(id => [id, '2026-11-29']),
  ].map(([id, asOf]) => Object.freeze({id, mayChange: true, asOf}))),

  // Keyword-guard matches judged not time-sensitive.
  stable: Object.freeze([
    Object.freeze({prompt: 'At which Games did Bob Beamon set a long jump world record of 8.90 metres?',
      reason: 'Asks where a historical record was set; the answer names Mexico City 1968 and cannot change.'}),
  ]),

  // Corrections made in this re-check.
  corrections: Object.freeze([
    Object.freeze({id: 'thin-c-f1-constructors-title-count',
      prompt: 'Order these teams by Formula 1 constructors’ titles won, most first.',
      before: ['Ferrari', 'McLaren', 'Williams', 'Mercedes'], after: ['Ferrari', 'McLaren', 'Williams', 'Red Bull Racing'],
      source: f1Mercedes2026,
      reason: 'Mercedes won its ninth title on 8 November 2026, tying Williams, so the old order had no single answer.'}),
  ]),
});
