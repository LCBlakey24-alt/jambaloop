// Source-reviewed additions for the thin category/format/difficulty cells.
// These per-record review dates do not claim a new review of the whole library.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, factualScope, extra = {}) =>
  Object.freeze({id, type, difficulty, prompt, answer, source, evidence, factualScope,
    verifiedOn: '2026-11-30', reviewedOn: '2026-11-30', status: 'verified', mayChange: false, ...extra});
const number = (id, difficulty, prompt, answer, unit, min, max, source, evidence, scope, extra) =>
  reviewed(id, 'estimate', difficulty, prompt, answer, source, evidence, scope, {unit, min, max, ...extra});
const order = (id, difficulty, prompt, answer, source, evidence, scope, extra) =>
  reviewed(id, 'order', difficulty, prompt, Object.freeze(answer), source, evidence, scope, extra);
const choice = (id, difficulty, prompt, answer, distractors, source, evidence, scope, extra) =>
  reviewed(id, 'choice', difficulty, prompt, answer, source, evidence, scope,
    {distractors: Object.freeze(distractors), ...extra});

const nbaTiming = 'https://official.nba.com/rule-no-5-scoring-and-timing/';
const nbaCourt = 'https://official.nba.com/rule-no-1-court-dimensions-equipment/';
const nflTerms = 'https://operations.nfl.com/rules-officiating/nfl-football-basics/football-terms';
const nhlRules = 'https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf';
const f1Basics = 'https://www.formula1.com/en/latest/article/drivers-teams-cars-and-circuits-and-more-everything-you-need-to-know-about.7iQfL3Rivf1comzdqV5jwc';
const f1Starts = 'https://www.formula1.com/en/latest/article/rapid-decisions-driver-skills-and-intricate-procedures-why-race-starts-are.3uziERC5iPE5EYOPRmerXU';
const swimRules = 'https://resources.fina.org/fina/document/2023/01/03/87306c54-495e-43a4-92ab-f4f85f0db4c8/1_Swimming-Technical-Rules.03.01.2023_clean.pdf';
const swimming = 'https://www.teamgb.com/article/explained-swimming/475kpIQOk5GFpumPB7w5Iy';
const cinderella = 'https://d23.com/a-to-z/cinderella-film/';
const snowWhite = 'https://d23.com/a-to-z/snow-white-and-the-seven-dwarfs-film/';
const fantasticFour = 'https://www.marvel.com/teams-and-groups/fantastic-four/in-comics';
const edition = {mayChange: true, asOf: '2026-11-30'};

export const reviewedSupplyNovember30 = {
  nba: [
    number('nba-regulation-period-count', 1, 'How many quarters make up regulation play in an NBA game?', 4, 'quarters', 0, 10,
      nbaTiming, 'Rule 5 ends regulation after the fourth period.', 'NBA Rule 5, regulation only', edition),
    number('nba-overtime-period-minutes', 2, 'How many minutes are on the clock at the start of each NBA overtime period?', 5, 'minutes', 0, 15,
      nbaTiming, 'Rule 5 II sets every overtime period to five minutes.', 'NBA Rule 5; each overtime, not the total game', edition),
    number('nba-unsportsmanlike-technical-ejection-count', 2, 'After how many technical fouls for unsportsmanlike conduct must an NBA player be ejected?', 2, 'technical fouls', 0, 8,
      'https://official.nba.com/rule-no-12-fouls-and-penalties/', 'Rule 12 A V requires ejection after two unsportsmanlike acts; other technical fouls are excluded.', 'NBA conduct technical fouls; not all technical-foul types', edition),
    order('nba-equipment-measurement-order', 4, 'Order these NBA measurements from shortest to longest.',
      ['Inside diameter of the rim', 'Width of the backboard’s target rectangle', 'Full width of the backboard', 'Free-throw line to the backboard'],
      nbaCourt, 'In inches: 18, 24, 72 and 180 respectively.', 'NBA Rule 1; horizontal dimensions; line to face of backboard', edition),
    order('nba-iconic-jersey-number-order', 3, 'Order these retired NBA jerseys by number, lowest first.',
      ['Allen Iverson (76ers)', 'Michael Jordan (Bulls)', 'Kobe Bryant’s later Lakers jersey', 'Shaquille O’Neal (Lakers)'],
      ['https://www.nba.com/team/1610612755/historic-roster', 'https://www.nba.com/team/1610612741/franchise-leaders',
        'https://www.nba.com/news/nba-players-two-numbers-retired', 'https://www.nba.com/team/1610612747/players-traditional'],
      'Iverson 3; Jordan 23; Bryant after 2006: 24; O’Neal’s Lakers number: 34.', 'Named retired jersey; Bryant’s earlier number 8 is excluded'),
    order('nba-first-titles-2011-2023', 4, 'Order these teams by the year they first won the NBA championship.',
      ['Dallas Mavericks', 'Cleveland Cavaliers', 'Toronto Raptors', 'Denver Nuggets'],
      'https://www.nba.com/news/history-nba-champions', 'First titles: 2011, 2016, 2019, 2023.', 'Franchise first championships through 2023'),
  ],
  nfl: [
    number('nfl-timeouts-per-half', 2, 'How many charged team timeouts does each NFL team start a regulation half with?', 3, 'timeouts', 0, 10,
      nflTerms, 'The Timeout entry allocates three to each team in each half.', 'Regulation half; official or injury stoppages excluded', edition),
    number('nfl-warning-minute-mark', 1, 'The NFL’s automatic warning near the end of each half is named for how many minutes remaining?', 2, 'minutes', 0, 10,
      nflTerms, 'The two-minute warning happens after the last play begun before that clock mark.', 'Name of the warning; a live play may run past the mark', edition),
    number('nfl-run-pass-try-value', 2, 'After an NFL touchdown, how many extra points does a successful running or passing conversion score?', 2, 'points', 0, 10,
      nflTerms, 'The Two-Point Conversion entry assigns two additional points.', 'Successful run or pass on the try, excluding a kick', edition),
  ],
  nhl: [
    number('nhl-regulation-period-count', 1, 'How many periods make up regulation play in the NHL’s 2025–26 rules?', 3, 'periods', 0, 10,
      nhlRules, 'Rule 77.1 specifies three periods.', '2025–26 NHL rulebook; regulation only'),
    number('nhl-regulation-period-minutes', 2, 'Under the NHL’s 2025–26 rules, how many playing minutes are in one regulation period?', 20, 'minutes', 0, 45,
      nhlRules, 'Rule 77.1 sets each regulation period to twenty minutes of actual play.', '2025–26 NHL rulebook; intermissions excluded'),
    number('nhl-blue-line-count', 1, 'How many blue lines run across an NHL rink to divide it into three zones?', 2, 'blue lines', 0, 8,
      nhlRules, 'Rules 1.5–1.6 identify the two blue lines and three zones.', '2025–26 NHL rink markings; red lines excluded'),
  ],
  f1: [
    number('f1-complete-tyre-set-count', 1, 'How many tyres are fitted to one modern Formula 1 car?', 4, 'tyres', 0, 12,
      f1Basics, 'F1’s introduction describes changing all four tyres in a pit stop.', 'Modern Formula 1 car; spare tyres excluded', edition),
    number('f1-driver-podium-places', 1, 'How many race drivers stand on a Formula 1 Grand Prix winners’ podium?', 3, 'drivers', 0, 10,
      'https://www.formula1.com/en/latest/article/f1-glossary-p-t.GBhLQtpeu9b8LrK5VM0F1', 'The glossary defines the podium as the platform for the top three drivers.', 'Drivers only; team representative excluded', edition),
    number('f1-start-red-light-count', 2, 'How many red lights are used in the normal Formula 1 race-start sequence?', 5, 'red lights', 0, 12,
      f1Starts, 'The official explanation describes five red starting lights.', 'Normal Grand Prix standing start, as described in March 2024'),
    order('f1-2024-top-four-final-points', 4, 'Order these drivers by their final 2024 F1 championship points, most first.',
      ['Max Verstappen', 'Lando Norris', 'Charles Leclerc', 'Oscar Piastri'], 'https://www.formula1.com/en/results/2024/drivers',
      'Final points: 437, 374, 356, 292.', 'Completed 2024 drivers’ championship'),
    order('f1-2024-opening-race-sequence', 4, 'Order the first four Grands Prix of the 2024 F1 season from first to fourth.',
      ['Bahrain', 'Saudi Arabia', 'Australia', 'Japan'], 'https://www.formula1.com/en/racing/2024',
      'Rounds one to four were held on 2 March, 9 March, 24 March and 7 April.', 'Completed 2024 season; Grand Prix races, not testing'),
    order('f1-standard-weekend-selected-sessions', 3, 'On a standard F1 weekend without a Sprint, put these sessions in order.',
      ['First practice', 'Third practice', 'Qualifying', 'Grand Prix'],
      'https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-formula-1-weekend.5RFZzGXNhEi9AEuMXwo987',
      'The ordinary weekend has practice before qualifying and the Grand Prix.', 'Standard Friday-to-Sunday weekend in the 2026 guide; second practice omitted', edition),
  ],
  olympics: [
    number('olympic-long-course-pool-length', 1, 'How long is the Olympic swimming pool from one end wall to the other, in metres?', 50, 'metres', 0, 150,
      swimming, 'Team GB identifies the Olympic long-course pool as fifty metres long.', 'Olympic pool swimming; not open-water swimming', edition),
    number('olympic-individual-triathlon-disciplines', 1, 'How many different sporting disciplines does one athlete complete in an individual Olympic triathlon?', 3, 'disciplines', 0, 10,
      'https://www.teamgb.com/article/explained-olympic-triathlon/3VeIl8yleoaEy1B4PKUjO7', 'The individual event combines swimming, cycling and running.', 'Individual triathlon; transitions are not separate disciplines'),
    number('olympic-medley-relay-swimmer-count', 2, 'How many swimmers race for one team in an Olympic 4 × 100 m medley relay?', 4, 'swimmers', 0, 12,
      swimming, 'The event has four hundred-metre legs, one swimmer for each stroke.', 'One race team, excluding swimmers used only in earlier heats'),
    order('olympic-individual-medley-strokes', 3, 'Put the strokes of an Olympic individual medley in race order.',
      ['Butterfly', 'Backstroke', 'Breaststroke', 'Freestyle'], swimRules,
      'SW 9.1 lists these four sections in this order.', 'Individual medley, 2023–25 technical rules used at Paris 2024'),
    order('olympic-medley-relay-strokes', 3, 'Put the four legs of an Olympic medley relay in race order.',
      ['Backstroke', 'Breaststroke', 'Butterfly', 'Freestyle'], swimRules,
      'SW 9.3 lists the relay order, which differs from the individual medley.', 'Medley relay, 2023–25 technical rules used at Paris 2024'),
    order('mens-decathlon-first-four-events', 4, 'Put the first four events of the men’s outdoor decathlon in competition order.',
      ['100 metres', 'Long jump', 'Shot put', 'High jump'], 'https://worldathletics.org/disciplines/combinedevents/decathlon',
      'The first day starts with these four events, followed by 400 metres.', 'Men’s outdoor decathlon order', edition),
  ],
  disney: [
    number('aladdin-genie-wish-allocation', 1, 'In Disney’s animated Aladdin, how many wishes does the Genie normally grant each master?', 3, 'wishes', 0, 10,
      'https://d23.com/disney-character-wishes/', 'D23 describes Aladdin receiving three wishes.', 'Aladdin, animated film released in 1992'),
    number('sleeping-beauty-good-fairy-count', 1, 'In Disney’s Sleeping Beauty, how many good fairies look after Princess Aurora?', 3, 'fairies', 0, 10,
      'https://d23.com/all-kinds-of-valentines/', 'Aurora is cared for by Flora, Fauna and Merryweather.', 'Sleeping Beauty, animated film released in 1959'),
    number('cinderella-midnight-clock-hour', 1, 'In Disney’s Cinderella (1950), what number does the clock strike when the magic is due to end?', 12, 'o’clock', 0, 24,
      cinderella, 'The spell is due to end at midnight: twelve on the clock.', 'Animated 1950 film; hour on a twelve-hour clock'),
    order('cinderella-1950-story-sequence', 2, 'Put these Cinderella (1950) moments in story order.',
      ['Fairy Godmother provides a gown and coach', 'Cinderella attends the royal ball', 'Cinderella flees and loses a slipper', 'The slipper helps identify Cinderella'],
      cinderella, 'D23’s synopsis places the transformation, ball, midnight escape and identification in that sequence.', 'Disney’s animated 1950 film'),
    order('snow-white-1937-story-sequence', 2, 'Put these Snow White (1937) moments in story order.',
      ['Snow White shelters with the dwarfs', 'She bites the poisoned apple', 'The dwarfs place her in a glass coffin', 'The Prince’s kiss awakens her'],
      snowWhite, 'D23 describes shelter, poisoning, the coffin and awakening in order.', 'Disney’s animated 1937 film'),
    order('lion-king-1994-story-sequence', 2, 'Put these Simba moments from The Lion King (1994) in story order.',
      ['Mufasa dies', 'Simba flees the Pride Lands', 'Simba grows up with Timon and Pumbaa', 'Simba returns to challenge Scar'],
      'https://d23.com/a-to-z/lion-king-the-film/lion-king/', 'The synopsis follows Simba’s loss, exile, upbringing with his friends and return.', 'Disney’s animated 1994 film'),
    order('aladdin-1992-story-sequence', 3, 'Put these Aladdin (1992) events in story order.',
      ['Jafar sends Aladdin into the Cave of Wonders', 'Aladdin gains the lamp', 'The Genie transforms him into a prince', 'Aladdin defeats Jafar'],
      'https://d23.com/a-to-z/aladdin-film/', 'The original film’s synopsis establishes this progression.', 'Disney’s animated 1992 film'),
    order('pinocchio-1940-story-sequence', 3, 'Put these Pinocchio (1940) events in story order.',
      ['The Blue Fairy brings the puppet to life', 'Pinocchio is sent to Pleasure Island', 'Pinocchio saves Geppetto from Monstro', 'The Blue Fairy turns Pinocchio into a real boy'],
      'https://d23.com/a-to-z/pinocchio-film/', 'D23 places Pleasure Island before the rescue and the final reward.', 'Disney’s animated 1940 film; first animation and final human transformation are distinct'),
    order('beauty-beast-1991-story-sequence', 3, 'Put these Beauty and the Beast (1991) events in story order.',
      ['Maurice is imprisoned in the castle', 'Belle takes her father’s place', 'Gaston leads an attack on the castle', 'Belle declares her love and breaks the spell'],
      'https://d23.com/a-to-z/beauty-and-the-beast-film/', 'The synopsis establishes imprisonment, substitution, attack and release from the enchantment.', 'Disney’s animated 1991 film'),
  ],
  superheroes: [
    number('doctor-octopus-original-arm-count', 2, 'In Marvel comics, how many mechanical arms are attached to Doctor Octopus’s original harness?', 4, 'mechanical arms', 0, 12,
      'https://www.marvel.com/characters/doctor-octopus-otto-octavius/in-comics', 'Otto’s original chest harness controls four mechanical arms.', 'Original Otto Octavius harness; his human arms are excluded'),
    number('avengers-2012-core-team-count', 2, 'How many heroes make up the main Avengers team in the 2012 film The Avengers?', 6, 'heroes', 0, 15,
      'https://d23.com/a-to-z/avengers-marvels-the-film/', 'The synopsis names Iron Man, Hulk, Thor, Captain America, Hawkeye and Black Widow.', 'The six assembled heroes in the 2012 film, excluding support staff'),
    number('fantastic-four-founding-member-count', 1, 'How many people gain powers on the space flight that creates the original Fantastic Four?', 4, 'people', 0, 12,
      fantasticFour, 'The origin names Reed Richards, Ben Grimm, Susan Storm and Johnny Storm.', 'Original comics origin; later recruits excluded'),
    order('fantastic-four-comics-origin-sequence', 2, 'Put these steps in the original Fantastic Four origin in story order.',
      ['The four set off on an experimental space flight', 'They are exposed to cosmic rays', 'They gain superhuman abilities', 'They pledge to stay together as a team'],
      fantasticFour, 'Marvel’s origin places the flight, exposure, powers and decision to form the team in sequence.', 'Original comics origin'),
    order('steve-rogers-screen-origin-sequence', 2, 'Put these early MCU Steve Rogers events in story order.',
      ['Rejected for ordinary military service', 'Transformed by the Super Soldier project', 'Frozen in suspended animation', 'Revived in the modern era'],
      'https://d23.com/14-times-chris-evans-joined-the-worlds-of-disney/', 'D23 recounts the military rejection and transformation, then freezing and revival.', 'MCU history before the 2012 Avengers team assembles'),
    order('doctor-strange-2016-origin-sequence', 2, 'Put these Doctor Strange (2016) origin events in story order.',
      ['Works as a neurosurgeon', 'A car crash injures his hands', 'Travels abroad seeking a cure', 'Learns mystical arts from the Ancient One'],
      'https://d23.com/a-to-z/doctor-strange-film/', 'D23 describes the surgeon’s accident, search for treatment and mystical training.', '2016 MCU film; not the comics continuity'),
  ],
  football: [
    order('football-knockout-round-sequence', 3, 'Put these rounds of a football knockout competition in order, ending with the title match.',
      ['Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'],
      'https://www.fifa.com/en/tournaments/mens/worldcup/2026/articles/knockout-stage-match-schedule-bracket',
      'The bracket progresses through these rounds; any earlier round and the third-place match are excluded.', 'Selected knockout rounds; not a claim about the total tournament size'),
    order('football-selected-world-cup-first-titles', 4, 'Order these countries by their first men’s FIFA World Cup title.',
      ['England', 'Argentina', 'France', 'Spain'],
      'https://www.fifa.com/en/member-associations/france/articles/watch-match-highlights-full-replays-previous-fifa-world-cup-finals',
      'Their first winning finals were in 1966, 1978, 1998 and 2010.', 'Men’s World Cup first titles through 2010'),
    order('football-centre-pitch-markings', 3, 'Walk straight from a goal towards the centre spot. Order these markings as you reach them.',
      ['Front edge of the goal area', 'Penalty mark', 'Front edge of the penalty area', 'Halfway line'],
      'https://theifab.com/laws/latest/the-field-of-play/',
      'The first three distances are 5.5 m, 11 m and 16.5 m; halfway is farther away on a regulation pitch.', 'Association football, along the central axis from the goal; near goal area only', edition),
  ],
};

const nistUnits = 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-5-units-outside-si';
const lakes = 'https://www.epa.gov/greatlakes/physical-features-great-lakes';
const hubble = 'https://science.nasa.gov/mission/hubble/observatory/design/optics/';
const welsh = 'https://www.carmarthenshire.gov.wales/media/pk0nhrbv/cymraeg-cyflym.pdf';
const nutritionEnergy = 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8';
const combinations = 'https://openstax.org/books/contemporary-mathematics/pages/7-3-combinations';

Object.assign(reviewedSupplyNovember30, {
  technology: [
    choice('first-web-server-next-computer', 5, 'What make of computer ran Tim Berners-Lee’s first Web server at CERN in 1990?',
      'NeXT', ['Amiga', 'Acorn', 'Atari'], 'https://home.cern/science/computing/the-birth-of-the-web/short-history-web/',
      'CERN identifies the machine hosting the first server as a NeXT computer.', 'The original CERN server in 1990'),
  ],
  books: [
    choice('first-folio-compilers', 5, 'Which two fellow actors helped compile Shakespeare’s First Folio?',
      'John Heminges and Henry Condell', ['Christopher Marlowe and Ben Jonson', 'John Donne and Andrew Marvell', 'William Wordsworth and Samuel Coleridge'],
      'https://folgerpedia.folger.edu/First_Folios_at_the_Folger',
      'The Folger names Heminges and Condell as the two actors who compiled the collection.', '1623 First Folio; compilers, not printers'),
    order('narnia-first-four-publication-order', 5, 'Put the first four published Narnia novels in publication order, not the order of events in Narnia.',
      ['The Lion, the Witch and the Wardrobe', 'Prince Caspian', 'The Voyage of the Dawn Treader', 'The Silver Chair'],
      'https://www.cslewis.com/the-narnian-order-of-things/', 'The official Lewis site gives this original release sequence.',
      'Original publication order; modern chronological numbering excluded'),
  ],
  art: [
    choice('michelangelo-david-material', 2, 'What material did Michelangelo carve his original David from?',
      'White marble', ['Bronze', 'Oak', 'Terracotta'], 'https://www.galleriaaccademiafirenze.it/en/artworks/david-michelangelo/',
      'The museum identifies the technique and material as white marble.', 'The original sculpture completed in 1504, not later replicas'),
    choice('guernica-madrid-museum-2026', 4, 'As of November 2026, which Madrid museum houses Picasso’s Guernica?',
      'Museo Reina Sofía', ['Museo del Prado', 'Museo Thyssen-Bornemisza', 'Museo Sorolla'],
      'https://museoreinasofia.es/en/collections/artwork/guernica-0/', 'The museum’s own collection page lists Guernica on display.',
      'Permanent collection and display checked 30 November 2026', edition),
  ],
  music: [
    choice('royal-albert-hall-organ-nickname', 4, 'What nickname does the Royal Albert Hall give its great pipe organ?',
      'The Voice of Jupiter', ['The Voice of Neptune', 'The Thunder of Mars', 'The Echo of Apollo'],
      'https://catalogue.royalalberthall.com/Record.aspx?id=PERF15512&pos=4&src=CalmView.Performance',
      'The Hall’s archived organ celebration uses this nickname.', 'The Royal Albert Hall’s Henry Willis organ'),
    choice('midi-full-name', 3, 'In electronic music, what does MIDI stand for?',
      'Musical Instrument Digital Interface', ['Music Input and Digital Instructions', 'Multiple Instrument Data Integration', 'Musical Information Display Interface'],
      'https://midi.org/about-midi-part-1overview', 'The MIDI Association spells out the standard’s name.', 'Expansion of the MIDI acronym'),
  ],
  games: [
    choice('rummikub-number-range', 3, 'Which numbers appear on the ordinary numbered tiles in standard Rummikub?',
      '1 through 13', ['0 through 9', '1 through 10', '1 through 20'], 'https://rummikub.com/product/rummikub-experience/',
      'The publisher describes four colours of numbered tiles from one to thirteen.', 'Standard numbered tiles, excluding jokers'),
    choice('classic-clue-first-player', 3, 'In the classic Clue rules with Mrs White, which suspect takes the first turn?',
      'Miss Scarlet', ['Colonel Mustard', 'Professor Plum', 'Mrs Peacock'],
      'https://www.hasbro.com/common/documents/dad2885d1c4311ddbd0b0800200c9a66/2C1CA1135056900B108B82E94889DBA7.pdf',
      'Setup step seven assigns the first turn to Miss Scarlet.', 'The publisher’s classic six-suspect edition, not every newer variant'),
  ],
  geography: [
    choice('great-lake-lowest-mean-depth', 4, 'Which North American Great Lake has the smallest average depth?',
      'Lake Erie', ['Lake Superior', 'Lake Michigan', 'Lake Huron'], lakes,
      'EPA’s low-water averages are 19 m for Erie and at least 59 m for each other Great Lake.',
      'Average depth measured at low water in EPA’s reference table', edition),
    number('lake-superior-reference-maximum-depth', 5, 'What is Lake Superior’s maximum depth in metres in the EPA’s low-water reference table?',
      406, 'metres', 50, 1000, lakes, 'The maximum-depth row gives 406 m.', 'EPA reference maximum depth at low water', edition),
    order('great-lakes-selected-surface-areas', 5, 'Order these Great Lakes by water surface area, smallest first.',
      ['Lake Erie', 'Lake Michigan', 'Lake Huron', 'Lake Superior'], lakes,
      'EPA water areas in square kilometres: 25,700; 57,800; 59,600; 82,100.', 'Water area rather than drainage basin area', edition),
  ],
  history: [
    choice('rosetta-stone-decree-king', 5, 'The decree on the Rosetta Stone was issued during the reign of which ruler?',
      'Ptolemy V', ['Tutankhamun', 'Ramesses II', 'Cleopatra VII'],
      'https://www.britishmuseum.org/sites/default/files/2022-10/Hieroglyphs_unlocking_ancient_Egypt_large_print_guide_The_British_Museum.pdf',
      'The museum dates the priestly decree to 196 BC under Ptolemy V.', 'The decree’s ruler, not the people who rediscovered or deciphered it'),
  ],
  science: [
    choice('metric-carat-physical-quantity', 2, 'What does the metric carat measure when describing a gemstone?',
      'Mass', ['Hardness', 'Purity', 'Temperature'], nistUnits,
      'NIST defines one metric carat as 200 milligrams.', 'Metric carat for gemstone mass; gold-purity karat excluded'),
    number('standard-atmosphere-pascals', 5, 'How many pascals equal one standard atmosphere of pressure?',
      101325, 'pascals', 10000, 200000, nistUnits, 'NIST gives the standard atmosphere as exactly 101,325 Pa.',
      'Defined standard atmosphere, not today’s weather pressure'),
    order('si-small-prefix-factor-order', 5, 'Order these SI prefixes by their multiplying factor, smallest first.',
      ['Femto', 'Pico', 'Nano', 'Micro'], 'https://www.bipm.org/en/measurement-units/si-prefixes',
      'Their powers of ten are −15, −12, −9 and −6.', 'Official SI decimal prefix factors'),
  ],
  space: [
    choice('webb-mirror-base-metal', 4, 'Under its gold coating, what metal forms the James Webb telescope’s primary mirror segments?',
      'Beryllium', ['Copper', 'Lead', 'Iron'], 'https://science.nasa.gov/mission/webb/faqs-full/',
      'NASA describes the eighteen primary segments as lightweight beryllium.', 'Mirror substrate, excluding the reflective gold coating'),
    choice('hubble-primary-reflective-coating', 5, 'Which metal provides the reflective coating on Hubble’s primary mirror?',
      'Aluminium', ['Gold', 'Silver', 'Copper'], hubble,
      'NASA distinguishes the aluminium reflector from its magnesium-fluoride protective layer.', 'Hubble primary mirror’s reflecting layer, not the glass substrate'),
    number('hubble-primary-mirror-centimetres', 5, 'What is the diameter of Hubble’s primary mirror in centimetres?',
      240, 'cm', 50, 600, hubble, 'NASA gives 2.4 m; multiplying by 100 gives 240 cm.',
      'Hubble’s primary mirror, not the telescope body', {derivation: '2.4 * 100 = 240'}),
    order('galilean-moon-radius-order', 5, 'Order Jupiter’s four Galilean moons by radius, smallest first.',
      ['Europa', 'Io', 'Callisto', 'Ganymede'], 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html',
      'Reference radii in km: 1560.8, 1821.5, 2410.3, 2631.2.', 'NASA satellite fact sheet radii checked 30 November 2026', edition),
  ],
  language: [
    choice('welsh-digraph-letter-example', 3, 'Which of these pairs counts as one letter in the modern Welsh alphabet?',
      'ch', ['ck', 'st', 'mp'], welsh, 'The alphabet guide lists ch as a digraph letter; the other offered pairs are not letters.',
      'Modern Welsh alphabet; not English consonant blends'),
    choice('imperative-original-sentence', 2, 'What type of sentence is “Please close the gate”?',
      'Imperative', ['Interrogative', 'Exclamative', 'Declarative'],
      'https://dictionary.cambridge.org/grammar/british-grammar/sentences',
      'The original example gives an instruction, matching Cambridge’s imperative category.',
      'Grammatical sentence type, not emotional tone'),
    order('welsh-alphabet-around-ng', 5, 'Put these Welsh letters in their order in the Welsh alphabet.',
      ['ff', 'g', 'ng', 'h'], welsh, 'The alphabet places the digraph ng after g and before h.',
      'Modern Welsh alphabet; each displayed digraph counts as one letter'),
  ],
  food: [
    choice('food-calorie-kilocalorie', 3, 'A food-label Calorie is another name for which energy unit?',
      'Kilocalorie', ['Millicalorie', 'Kilowatt', 'Newton'], 'https://www.nist.gov/system/files/documents/2017/05/09/fs376-b.pdf',
      'NIST identifies the nutrition calorie as the thermochemical kilocalorie.', 'Food-label energy Calorie, not the smaller physics calorie'),
    number('food-kilocalorie-joules', 5, 'How many joules equal one thermochemical kilocalorie, the Calorie used in food energy?',
      4184, 'joules', 500, 10000, nutritionEnergy, 'NIST’s factor for the nutrition kilocalorie is 4.184 × 10^3 J.',
      'Thermochemical definition, not the international-table calorie'),
  ],
  maths: [
    number('eleven-players-three-person-group-count', 5, 'From 11 different players, how many different groups of three can be chosen if order does not matter?',
      165, 'groups', 0, 400, combinations, 'Original calculation: 11 × 10 × 9 divided by 3 × 2 × 1 equals 165.',
      'Three distinct people selected without replacement; no captain or other ordered role',
      {status: 'derived', derivation: '(11 * 10 * 9) / (3 * 2 * 1) = 165'}),
  ],
  news: [
    choice('hera-2024-launch-target', 4, 'ESA’s Hera mission launched in October 2024 to study which asteroid moonlet struck by NASA’s DART?',
      'Dimorphos', ['Bennu', 'Ryugu', 'Eros'], 'https://www.esa.int/media/hera-asteroid-mission-liftoff',
      'ESA’s launch report identifies Dimorphos as the mission’s main target.', 'Launch purpose announced on 7 October 2024; no claim about later mission outcomes'),
    choice('odysseus-2024-operator', 4, 'Which company’s Odysseus lander reached the Moon in February 2024?',
      'Intuitive Machines', ['Rocket Lab', 'Blue Origin', 'Virgin Galactic'],
      'https://www.nasa.gov/news-release/nasa-tech-contributes-to-soft-moon-landing-agency-science-underway/',
      'NASA’s 22–23 February 2024 release names Intuitive Machines as Odysseus’s operator.', 'The February 2024 IM-1 mission'),
  ],
});

for (const entries of Object.values(reviewedSupplyNovember30)) Object.freeze(entries);
Object.freeze(reviewedSupplyNovember30);
export const reviewedChoicesNovember30 = Object.freeze(Object.fromEntries(
  Object.entries(reviewedSupplyNovember30).map(([topic, entries]) => [topic, Object.freeze(entries.filter(row => row.type === 'choice'))])
    .filter(([, entries]) => entries.length)
));
