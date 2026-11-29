// An approachable comparison pool, reviewed against the primary sources below.
// Exact answers belong to the reveal; familiarity and a clear difference make
// these suitable for Easy without turning the pack into unit-conversion drills.
function comparison(id, difficulty, direction, prompt, first, second, unit, source, evidence, topic) {
  return {id, difficulty, direction, prompt, options:[first, second].map(([label,value]) => ({label,value})),
    unit, source, reviewedOn:'2026-11-29', evidence, topic};
}

const nasa = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';

export const comparisonsEasyNovember29 = [
  comparison('team-size-football-basketball', 1, 'more',
    'Which sport has more players from one full team on the pitch or court?',
    ['Football',11], ['Basketball',5], 'players',
    ['https://www.theifab.com/laws/latest/the-players/', 'https://official.nba.com/rule-no-3-players-substitutes-and-coaches/'],
    'Association football allows eleven players per team, including the goalkeeper; NBA basketball has five on court per team. Substitutes are excluded.', 'sport'),

  comparison('tennis-singles-doubles-players', 1, 'less',
    'Which tennis match has fewer players on court in total?',
    ['Singles',2], ['Doubles',4], 'players',
    'https://www.itftennis.com/en/about-us/organisation/tennis-glossary/',
    'Singles has two opponents; doubles has two pairs. Count all players, not just one side.', 'sport'),

  comparison('basketball-free-throw-long-shot-points', 2, 'more',
    'Which successful basketball shot scores more points?',
    ['Shot from beyond the arc',3], ['Free throw',1], 'points',
    'https://official.nba.com/rule-no-5-scoring-and-timing/',
    'NBA Rule 5 awards three points for a legal shot from beyond the three-point line and one for a successful free throw.', 'sport'),

  comparison('race-distance-marathon-sprint', 1, 'less',
    'Which running race covers the shorter distance?',
    ['100-metre sprint',100], ['Marathon',42195], 'metres',
    'https://worldathletics.org/disciplines/road-running-event/marathon',
    'The marathon distance is 42.195 kilometres, or 42,195 metres; a 100-metre sprint covers 100 metres.', 'sport'),

  comparison('animal-legs-bee-spider', 1, 'more',
    'Which adult animal normally has more legs?',
    ['Spider',8], ['Bee',6], 'legs',
    'https://naturalhistory.si.edu/education/school-programs/grades-3-5/insect-illustration',
    'The Smithsonian distinguishes six-legged insects, including bees, from eight-legged spiders. Count legs, not antennae.', 'animals'),

  comparison('animal-appendages-octopus-squid', 2, 'less',
    'Which usually has fewer arms and tentacles in total?',
    ['Octopus',8], ['Squid',10], 'arms and tentacles',
    ['https://www.mbari.org/animal/seven-arm-octopus/', 'https://www.mbari.org/animal/octopus-squid/'],
    'Octopuses have eight arms. Most squid have eight arms and two tentacles; the wording allows for unusual species such as the adult octopus squid.', 'animals'),

  comparison('insect-flight-wings-butterfly-housefly', 2, 'more',
    'Which adult insect has more full-sized wings for flying?',
    ['Butterfly',4], ['Housefly',2], 'flight wings',
    ['https://www.londonzoo.org/whats-here/habitats/butterfly-paradise/butterfly-facts', 'https://australian.museum/learn/animals/insects/flies-and-mosquitoes-order-diptera/'],
    'Butterflies have four wings. True flies have one pair of flight wings; their reduced hindwings, the halteres, are excluded.', 'animals'),

  comparison('board-squares-chess-noughts-and-crosses', 1, 'less',
    'Which standard game board has fewer squares?',
    ['Noughts and crosses',9], ['Chess',64], 'squares',
    ['https://nrich.maths.org/games/noughts-and-crosses', 'https://handbook.fide.com/chapter/e012023'],
    'The ordinary noughts-and-crosses board is a three-by-three grid. FIDE specifies an eight-by-eight chessboard.', 'games'),

  comparison('game-pieces-cards-dominoes', 2, 'more',
    'Which standard set contains more cards or tiles?',
    ['Playing cards, without Jokers',52], ['Double-six dominoes',28], 'cards or tiles',
    ['https://bicyclecards.com/how-to-play/concentration', 'https://www.jaqueslondon.co.uk/collections/dominoes/products/club-double-six-dominoes'],
    'Bicycle specifies a standard 52-card pack. Jaques specifies 28 tiles for a double-six domino set; larger domino sets are excluded.', 'games'),

  comparison('calendar-february-april', 1, 'less',
    'In a year that is not a leap year, which month has fewer days?',
    ['February',28], ['April',30], 'days',
    ['https://nrich.maths.org/problems/calendar-sorting', 'https://nrich.maths.org/problems/happy-birthday'],
    'The Gregorian calendar has 28 days in February in an ordinary year and 30 in April; leap-year February is excluded.', 'everyday'),

  comparison('music-guitar-violin-strings', 2, 'more',
    'Which instrument usually has more strings?',
    ['Standard acoustic guitar',6], ['Standard violin',4], 'strings',
    ['https://www.yamaha.com/en/musical_instrument_guide/acoustic_guitar/mechanism/mechanism002.html', 'https://www.yamaha.com/en/musical_instrument_guide/violin/mechanism/mechanism002.html'],
    'Yamaha describes the usual acoustic guitar as six-stringed and the standard violin as four-stringed; variant instruments are excluded.', 'music'),

  comparison('road-sign-stop-give-way-sides', 1, 'less',
    'Which UK road sign has fewer sides?',
    ['Give Way sign',3], ['Stop sign',8], 'sides',
    'https://www.gov.uk/government/publications/know-your-traffic-signs/the-signing-system',
    'The Department for Transport illustrates the triangular Give Way sign and octagonal Stop sign in The signing system, also page 9 of its official guide.', 'everyday'),

  comparison('landmark-eiffel-elizabeth-height', 2, 'more',
    'Which landmark is taller, including its antenna if it has one?',
    ['Eiffel Tower',330], ['Big Ben clock tower',96], 'metres (approx.)',
    ['https://www.toureiffel.paris/en/news/history-and-culture/300-330-meters-story-towers-height', 'https://www.parliament.uk/about/living-heritage/building/palace/big-ben/facts-figures/'],
    'The Eiffel Tower operator gives 330 metres including the antenna fitted in 2022. Parliament gives Elizabeth Tower, which houses Big Ben, as approximately 96 metres.', 'geography'),

  comparison('country-area-australia-uk', 2, 'less',
    'Which country covers the smaller area?',
    ['United Kingdom',244000], ['Australia',7690000], 'square km (approx.)',
    ['https://www.ga.gov.au/scientific-topics/national-location-information/geography/areas-of-australia', 'https://www.rgs.org/schools/resources-for-schools/australia/locating-australia'],
    'Geoscience Australia gives 7,688,287 square kilometres; the Royal Geographical Society gives the UK as 243,610. Displayed values are rounded to three significant figures, avoiding false precision between surveys.', 'geography'),

  comparison('ocean-area-pacific-atlantic', 2, 'more',
    'Which ocean has the larger surface area?',
    ['Pacific Ocean',166000000], ['Atlantic Ocean',82000000], 'square km (approx.)',
    'https://www.noaa.gov/jetstream/ocean',
    'Both estimates use the same NOAA JetStream table: Pacific 166 million and Atlantic 82 million square kilometres. Ocean boundaries affect exact estimates.', 'geography'),

  comparison('flag-stars-usa-china', 2, 'less',
    'Which national flag has fewer stars?',
    ['China',5], ['United States',50], 'stars',
    ['https://english.www.gov.cn/archive/laws_regulations/2014/08/23/content_281474982987458.htm', 'https://www.usa.gov/flag'],
    'Article 136 of the Chinese constitution specifies five stars; the US government describes fifty stars on the United States flag.', 'geography'),

  comparison('space-width-earth-moon', 1, 'more',
    'Which is wider across?',
    ['Earth',12756], ['The Moon',3475], 'km (approx.)',
    nasa,
    'NASA publishes Earth at 12,756 kilometres and the Moon at 3,475 kilometres across in its comparative fact sheet. These are rounded diameters.', 'space'),

  comparison('water-boiling-freezing-temperature', 1, 'less',
    'At sea-level pressure, which happens to pure water at the lower temperature?',
    ['Freezing',0], ['Boiling',100], 'degrees Celsius (approx.)',
    'https://iapws.org/faqs/faq1',
    'At one standard atmosphere, pure water freezes at about zero and boils at about one hundred degrees Celsius. Values are rounded to whole degrees; exact temperatures depend on pressure.', 'science'),

  comparison('history-titanic-moon-landing', 2, 'less',
    'Which event happened earlier?',
    ['The Titanic sank',1912], ['The first crewed Moon landing',1969], 'year',
    ['https://www.rmg.co.uk/collections/research-guides/research-guide-d1-rms-titanic-fact-sheet', 'https://www.nasa.gov/mission/apollo-11/'],
    'Royal Museums Greenwich dates the sinking to April 1912. NASA dates the first crewed lunar landing, Apollo 11, to July 1969.', 'history'),

  comparison('film-release-snow-white-frozen', 1, 'less',
    'Which Disney animated film was released earlier?',
    ['Snow White and the Seven Dwarfs',1937], ['Frozen',2013], 'year',
    ['https://www.disneyanimation.com/films/snow-white-and-the-seven-dwarfs/', 'https://www.disneyanimation.com/films/frozen/'],
    'Disney Animation dates its original animated Snow White to 1937 and Frozen to 2013. The later live-action Snow White is excluded.', 'film'),

  comparison('coin-sides-pound-twenty-pence', 2, 'more',
    'Which UK coin has more sides?',
    ['The £1 coin introduced in 2017',12], ['The 20p coin',7], 'sides',
    ['https://www.royalmint.com/new-pound-coin', 'https://lifestyle.royalmint.com/collect/collector-resources/designs-and-specifications/twenty-pence-coin-designs/'],
    'The Royal Mint describes the £1 shape introduced in 2017 as twelve-sided and the 20p as a seven-sided curved heptagon. The older round £1 is excluded.', 'everyday'),

  comparison('teeth-milk-adult', 1, 'more',
    'Which complete set normally contains more teeth?',
    ['Adult teeth, including wisdom teeth',32], ['Milk teeth',20], 'teeth',
    'https://www.nhsinform.scot/healthy-living/dental-health/your-teeth/everything-you-need-to-know-about-teeth/',
    'NHS inform describes twenty milk teeth and up to thirty-two adult teeth including wisdom teeth. The prompt asks about a complete set, not every individual.', 'human body'),

  comparison('piano-white-black-keys', 2, 'more',
    'On a standard 88-key piano, which colour has more keys?',
    ['White keys',52], ['Black keys',36], 'keys',
    'https://steinway.co.uk/which-piano-to-choose-digital-or-acoustic/',
    'Steinway describes the standard 88-key keyboard as fifty-two white keys and thirty-six black keys; smaller keyboards are excluded.', 'music'),

  comparison('space-distance-moon-sun', 1, 'less',
    'Which is closer to Earth on average?',
    ['The Moon',384400], ['The Sun',149600000], 'km (approx.)',
    ['https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html', nasa],
    'NASA gives the lunar orbital semimajor axis as 0.3844 million kilometres and Earth–Sun distance as 149.6 million kilometres. These are average orbital distances, not today’s distance.', 'space'),
];
