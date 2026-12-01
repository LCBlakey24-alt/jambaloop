// Source-reviewed estimate and ordering additions that deepen thin
// category/format/band cells from five to ten questions (depth batch 1,
// 1 December 2026). Each record names the page(s) checked, a short evidence
// note and its factual scope. These per-record review dates do not claim a new
// review of the whole library.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, factualScope, extra = {}) =>
  Object.freeze({id, type, difficulty, prompt, answer, source, evidence, factualScope,
    verifiedOn: '2026-12-01', reviewedOn: '2026-12-01', status: 'verified', mayChange: false, ...extra});
const number = (id, difficulty, prompt, answer, unit, min, max, source, evidence, scope, extra) =>
  reviewed(id, 'estimate', difficulty, prompt, answer, source, evidence, scope, {unit, min, max, ...extra});
const order = (id, difficulty, prompt, answer, source, evidence, scope, extra) =>
  reviewed(id, 'order', difficulty, prompt, Object.freeze(answer), source, evidence, scope, extra);

const edition = {mayChange: true, asOf: '2026-12-01'};
const derived = derivation => ({answerMethod: 'derived', derivation});

// History
const royalMonarchs = 'https://www.royal.uk/kings-and-queens-1066';
const pastPrimeMinisters = 'https://www.gov.uk/government/history/past-prime-ministers';
const wellingtonPM = 'https://www.gov.uk/government/history/past-prime-ministers/arthur-wellesley-1st-duke-of-wellington';
const henryVIII = 'https://www.royal.uk/henry-viii';
const charlesI = 'https://www.royal.uk/charles-i';
const dianaDeath = 'https://www.royal.uk/diana-princess-wales';
const queenCoronation = 'https://www.royal.uk/the-queens-accession-and-coronation';
const queenDeath = 'https://www.thegazette.co.uk/death-of-queen-elizabeth-ii';
const storyOfEngland = 'https://www.english-heritage.org.uk/learn/story-of-england/';
const columbusVoyage = 'https://www.loc.gov/exhibits/1492/columbus.html';
const decimalDay = 'https://www.royalmintmuseum.org.uk/journal/history/decimalisation/';
const usPresidents = 'https://bidenwhitehouse.archives.gov/about-the-white-house/presidents/';

// General
const weightsMeasures = 'https://www.legislation.gov.uk/ukpga/1985/72/schedule/1';
const stoppingDistances = ['https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158',
  'https://assets.publishing.service.gov.uk/media/65f828c3fc7fcf0011c647f9/the-highway-code-stopping-distance.jpg'];
const polygonNames = 'https://mathworld.wolfram.com/Polygon.html';
const romanNumerals = 'https://mathworld.wolfram.com/RomanNumerals.html';

// Science
const metOfficeRainbows = 'https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/rainbows';
const mohsScale = 'https://www.nps.gov/articles/mohs-hardness-scale.htm';
const atomicWeights = 'https://ciaaw.org/atomic-weights.htm';
const nistBook = name => `https://webbook.nist.gov/cgi/cbook.cgi?Name=${name}&Units=SI`;
const seerAxial = 'https://training.seer.cancer.gov/anatomy/skeletal/divisions/axial.html';
const seerBronchi = 'https://training.seer.cancer.gov/anatomy/respiratory/passages/bronchi.html';
const earthFacts = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html';
const nistTemperature = 'https://www.nist.gov/pml/owm/si-units-temperature';

export const reviewedDepthOne = {
  history: [
    number('depth1-history-kings-called-henry', 2, 'Counting from 1066, how many kings of England have been called Henry?', 8, 'kings', 0, 20,
      royalMonarchs, 'The Royal Family’s list of monarchs since 1066 runs from Henry I to Henry VIII.', 'Kings of England since 1066; Anglo-Saxon kings excluded'),
    number('depth1-history-kings-called-george', 2, 'How many British kings have been called George?', 6, 'kings', 0, 15,
      royalMonarchs, 'The Royal Family’s list of monarchs includes George I to George VI.', 'Monarchs of Great Britain and the United Kingdom'),
    number('depth1-history-kings-called-william', 2, 'Counting from 1066, how many kings of England and Britain have been called William?', 4, 'kings', 0, 12,
      royalMonarchs, 'The Royal Family’s list includes William I, William II, William III and William IV.', 'Kings since 1066; William III counted once though he reigned jointly with Mary II'),
    number('depth1-history-charles-iii-accession-year', 1, 'In what year did Charles III become king?', 2022, 'year', 1990, 2030,
      queenDeath, 'The Gazette records the death of Queen Elizabeth II on 8 September 2022, when Charles III acceded.', 'Accession on the Queen’s death; not the 2023 coronation'),
    number('depth1-history-diana-death-year', 2, 'In what year did Diana, Princess of Wales, die?', 1997, 'year', 1970, 2020,
      dianaDeath, 'The Royal Family states she died on Sunday 31 August 1997 following a car crash in Paris.', 'Date of death'),
    number('depth1-history-thatcher-first-pm-year', 3, 'In what year did Margaret Thatcher first become UK prime minister?', 1979, 'year', 1950, 2000,
      pastPrimeMinisters, 'GOV.UK lists Baroness Thatcher as prime minister from 1979 to 1990.', 'Start of her first term'),
    number('depth1-history-victoria-accession-year', 4, 'In what year did Queen Victoria come to the throne?', 1837, 'year', 1800, 1900,
      royalMonarchs, 'The Royal Family lists Victoria’s reign as 1837–1901.', 'Accession, not the 1838 coronation'),
    number('depth1-history-columbus-first-voyage-year', 3, 'In what year did Christopher Columbus make his first voyage across the Atlantic to the Americas?', 1492, 'year', 1400, 1600,
      columbusVoyage, 'The Library of Congress exhibition refers to “his voyage of 1492”.', 'First voyage; later voyages excluded'),
    number('depth1-history-kings-called-edward', 3, 'Counting from 1066, how many kings of England and Britain have been called Edward?', 8, 'kings', 0, 20,
      royalMonarchs, 'The Royal Family’s list includes Edward I to Edward VIII.', 'Kings since 1066; Anglo-Saxon Edwards excluded'),
    number('depth1-history-decimal-day-year', 4, 'In what year did the UK switch to decimal currency on “Decimal Day”?', 1971, 'year', 1940, 2000,
      decimalDay, 'The Royal Mint Museum says D Day “had long been set for Monday 15 February 1971”.', 'The switchover day; earlier decimal coins issued in advance excluded'),
    number('depth1-history-henry-viii-reign-length', 5, 'To the nearest whole year, how long did Henry VIII reign?', 38, 'years', 0, 60,
      [royalMonarchs, henryVIII], 'The Royal Family dates his reign from 1509 until his death in January 1547.', 'From accession in April 1509 to death in January 1547',
      derived('April 1509 to January 1547 is 37 years 9 months, which rounds to 38 years.')),
    number('depth1-history-elizabeth-i-accession-year', 5, 'In what year did Elizabeth I become queen?', 1558, 'year', 1500, 1650,
      royalMonarchs, 'The Royal Family lists Elizabeth I’s reign as 1558–1603.', 'Accession on Mary I’s death'),
    number('depth1-history-charles-i-execution-year', 5, 'In what year was King Charles I executed?', 1649, 'year', 1550, 1750,
      [charlesI, royalMonarchs], 'The Royal Family says he was sentenced on 27 January and beheaded three days later, during January 1649; his reign is listed as 1625–1649.', 'Execution outside the Banqueting House, Whitehall'),
    number('depth1-history-restoration-year', 5, 'In what year was Charles II proclaimed king, restoring the monarchy after the Interregnum?', 1660, 'year', 1600, 1750,
      charlesI, 'The Royal Family says that after eleven years of Parliamentary rule Charles II was proclaimed king in 1660.', 'The Restoration in England'),
    number('depth1-history-wellington-first-pm-year', 6, 'In what year did the Duke of Wellington first become UK prime minister?', 1828, 'year', 1780, 1880,
      wellingtonPM, 'GOV.UK lists his terms as 1828 to 1830 and 1834.', 'Start of his first term'),
    order('depth1-history-english-heritage-periods-easy', 2, 'Put these four well-known periods of English history in order, earliest first.',
      ['Roman', 'Tudor', 'Georgian', 'Victorian'], storyOfEngland,
      'English Heritage dates them AD 43–c.410, 1485–1603, 1714–1837 and 1837–1901.', 'Periods as dated in English Heritage’s Story of England'),
    order('depth1-history-royal-milestones-easy', 2, 'Put these royal events in order, earliest first.',
      ['Henry VIII becomes king', 'Queen Victoria comes to the throne', 'Elizabeth II is crowned', 'Diana, Princess of Wales, dies'], [royalMonarchs, queenCoronation, dianaDeath],
      'Dates: 1509, 1837, 2 June 1953 and 31 August 1997.', 'Accession, coronation and death dates'),
    order('depth1-history-long-span-easy', 2, 'Put these events in order, earliest first.',
      ['Columbus first sails to the Americas', 'Queen Victoria dies', 'The UK switches to decimal money', 'Charles III becomes king'], [columbusVoyage, royalMonarchs, decimalDay, queenDeath],
      'Dates: 1492, 1901, 15 February 1971 and 8 September 2022.', 'Each event’s year'),
    order('depth1-history-kings-easy', 2, 'Put these four famous kings in order of when their reign began, earliest first.',
      ['William the Conqueror', 'Richard the Lionheart', 'Henry VIII', 'George III'], royalMonarchs,
      'The Royal Family lists reigns beginning 1066, 1189, 1509 and 1760.', 'Kings of England and Great Britain'),
    order('depth1-history-pm-recent-easy', 2, 'Put these four UK prime ministers in order of when they first took office, earliest first.',
      ['Margaret Thatcher', 'Gordon Brown', 'Boris Johnson', 'Keir Starmer'], pastPrimeMinisters,
      'GOV.UK lists first terms beginning in 1979, 2007, 2019 and 2024.', 'First appointment as prime minister'),
    order('depth1-history-henry-viii-wives', 4, 'Put these wives of Henry VIII in order of marriage, earliest first.',
      ['Anne Boleyn', 'Jane Seymour', 'Anne of Cleves', 'Catherine Parr'], henryVIII,
      'The Royal Family names Anne Boleyn after Catherine of Aragon, Jane Seymour as his third wife, Anne of Cleves as his fourth and Catherine Parr as the last of two further marriages.', 'Order of Henry VIII’s marriages'),
    order('depth1-history-english-heritage-periods-medium', 3, 'As English Heritage dates them, put these periods of English history in order, earliest first.',
      ['Early medieval', 'Medieval', 'Stuart', 'Georgian'], storyOfEngland,
      'English Heritage dates them c.410–1066, 1066–1485, 1603–1714 and 1714–1837.', 'Periods as dated in English Heritage’s Story of England'),
    order('depth1-history-pm-medium', 3, 'Put these UK prime ministers of recent decades in order of when they first took office, earliest first.',
      ['Margaret Thatcher', 'John Major', 'Gordon Brown', 'Theresa May'], pastPrimeMinisters,
      'GOV.UK lists first terms beginning in 1979, 1990, 2007 and 2016.', 'First appointment as prime minister'),
    order('depth1-history-us-presidents-medium', 3, 'Put these US presidents in order of when they first took office, earliest first.',
      ['Thomas Jefferson', 'Franklin D. Roosevelt', 'Ronald Reagan', 'Barack Obama'], usPresidents,
      'The White House list numbers them the 3rd, 32nd, 40th and 44th presidents.', 'Order of presidency'),
    order('depth1-history-monarchs-medium', 4, 'Put these monarchs from the 16th to the 20th century in order of when their reign began, earliest first.',
      ['Elizabeth I', 'Charles I', 'George I', 'Edward VII'], royalMonarchs,
      'The Royal Family lists reigns beginning 1558, 1625, 1714 and 1901.', 'Monarchs of England and Great Britain'),
    order('depth1-history-pm-nineteenth-century', 6, 'Put these prime ministers in order of when they first took office, earliest first.',
      ['Duke of Wellington', 'Sir Robert Peel', 'Benjamin Disraeli', 'Marquess of Salisbury'], [pastPrimeMinisters, wellingtonPM],
      'GOV.UK lists first terms beginning in 1828, 1834, 1868 and 1885.', 'First appointment as prime minister'),
    order('depth1-history-pm-interwar-postwar', 6, 'Put these 20th-century prime ministers in order of when they first took office, earliest first.',
      ['Andrew Bonar Law', 'Neville Chamberlain', 'Sir Anthony Eden', 'Sir Alec Douglas-Home'], pastPrimeMinisters,
      'GOV.UK lists terms beginning in 1922, 1937, 1955 and 1963.', 'First appointment as prime minister'),
    order('depth1-history-later-plantagenets', 6, 'Put these later medieval kings of England in order of when their reign began, earliest first.',
      ['Henry III', 'Edward II', 'Richard II', 'Henry VI'], royalMonarchs,
      'The Royal Family lists reigns beginning 1216, 1307, 1377 and 1422.', 'Kings of England'),
    order('depth1-history-stuarts-to-hanover', 5, 'Put these 17th- and 18th-century monarchs in order of when their reign began, earliest first.',
      ['James I', 'Charles I', 'James II', 'George I'], royalMonarchs,
      'The Royal Family lists reigns beginning 1603, 1625, 1685 and 1714.', 'Reign in England or Great Britain'),
    order('depth1-history-tudor-queens-1553', 5, 'Put these Tudor and Stuart rulers in order of when their reign began, earliest first.',
      ['Lady Jane Grey', 'Mary I', 'Elizabeth I', 'James I'], royalMonarchs,
      'The Royal Family lists Lady Jane Grey (10–19 July 1553), Mary I (1553), Elizabeth I (1558) and James I (1603).', 'Rulers of England'),
  ],
  general: [
    number('depth1-general-pints-in-gallon', 3, 'How many imperial pints make one imperial gallon?', 8, 'pints', 0, 20,
      weightsMeasures, 'The Weights and Measures Act 1985 defines the gallon as 4.54609 dm³ and the pint as 0.56826125 dm³.', 'UK imperial measures, not US gallons',
      derived('4.54609 ÷ 0.56826125 = 8.')),
    number('depth1-general-pounds-in-stone', 3, 'How many pounds (lb) make one stone?', 14, 'pounds', 0, 30,
      weightsMeasures, 'Schedule 1 of the Weights and Measures Act 1985 defines a stone as 14 pounds.', 'UK imperial weight'),
    number('depth1-general-yards-in-chain', 4, 'How many yards make one chain, the old surveying unit of length?', 22, 'yards', 0, 50,
      weightsMeasures, 'Schedule 1 of the Weights and Measures Act 1985 defines a chain as 22 yards.', 'UK imperial length'),
    number('depth1-general-yards-in-mile', 4, 'How many yards make one mile?', 1760, 'yards', 500, 3000,
      weightsMeasures, 'Schedule 1 of the Weights and Measures Act 1985 defines a mile as 1760 yards.', 'Statute mile; nautical miles excluded'),
    number('depth1-general-stopping-distance-30mph', 4, 'In the Highway Code’s chart, what is the typical overall stopping distance for a car at 30 mph, in metres?', 23, 'metres', 0, 60,
      stoppingDistances, 'The Highway Code’s typical stopping distances chart gives 9 m thinking plus 14 m braking = 23 metres at 30 mph.', 'Highway Code typical stopping distance, thinking plus braking'),
    number('depth1-general-grams-in-pound', 5, 'To the nearest gram, how many grams are in one pound (lb)?', 454, 'grams', 200, 800,
      weightsMeasures, 'The Weights and Measures Act 1985 defines the pound as 0.45359237 kilogram.', 'Avoirdupois pound',
      derived('0.45359237 kg = 453.59237 g, which rounds to 454 g.')),
    number('depth1-general-millilitres-in-pint', 5, 'To the nearest millilitre, how many millilitres are in one imperial pint?', 568, 'ml', 300, 900,
      weightsMeasures, 'The Weights and Measures Act 1985 defines the pint as 0.56826125 cubic decimetre (litre).', 'UK imperial pint, not the US pint',
      derived('0.56826125 litre = 568.26125 ml, which rounds to 568 ml.')),
    number('depth1-general-metres-in-mile', 5, 'To the nearest metre, how many metres are in one mile?', 1609, 'metres', 1000, 2500,
      weightsMeasures, 'The Act defines the mile as 1760 yards and the yard as 0.9144 metre.', 'Statute mile',
      derived('1760 × 0.9144 m = 1609.344 m, which rounds to 1609 m.')),
    number('depth1-general-square-yards-in-acre', 6, 'How many square yards make one acre?', 4840, 'square yards', 1000, 10000,
      weightsMeasures, 'Schedule 1 of the Weights and Measures Act 1985 defines an acre as 4840 square yards.', 'UK imperial area'),
    number('depth1-general-stopping-distance-70mph', 6, 'In the Highway Code’s chart, what is the typical overall stopping distance for a car at 70 mph, in metres?', 96, 'metres', 40, 160,
      stoppingDistances, 'The Highway Code’s chart gives 21 m thinking plus 75 m braking = 96 metres at 70 mph.', 'Highway Code typical stopping distance, thinking plus braking'),
    order('depth1-general-imperial-lengths', 3, 'Order these imperial units of length, shortest first.',
      ['Inch', 'Foot', 'Yard', 'Mile'], weightsMeasures,
      'The Act defines the inch as 1/36 yard, the foot as 1/3 yard and the mile as 1760 yards.', 'UK imperial lengths'),
    order('depth1-general-metric-volumes', 3, 'Order these metric units of volume, smallest first.',
      ['Millilitre', 'Centilitre', 'Decilitre', 'Litre'], weightsMeasures,
      'The Act defines them as 1/1000, 1/100 and 1/10 litre, and the litre.', 'Metric capacity units'),
    order('depth1-general-polygon-names', 4, 'Order these polygons by number of sides, fewest first.',
      ['Heptagon', 'Octagon', 'Decagon', 'Dodecagon'], polygonNames,
      'Wolfram MathWorld names polygons of 7, 8, 10 and 12 sides.', 'Polygon names by number of sides'),
    order('depth1-general-imperial-weights', 4, 'Order these imperial units of weight, lightest first.',
      ['Ounce', 'Pound', 'Stone', 'Hundredweight'], weightsMeasures,
      'The Act defines the ounce as 1/16 pound, the stone as 14 pounds and the hundredweight as 112 pounds.', 'UK imperial weights'),
    order('depth1-general-imperial-capacity', 4, 'Order these imperial units of capacity, smallest first.',
      ['Fluid ounce', 'Pint', 'Quart', 'Gallon'], weightsMeasures,
      'The Act defines the fluid ounce as 1/20 pint and the quart as ¼ gallon; a gallon holds 8 pints.', 'UK imperial capacity'),
    order('depth1-general-metric-areas', 5, 'Order these metric units of area, smallest first.',
      ['Square metre', 'Are', 'Decare', 'Hectare'], weightsMeasures,
      'The Act defines the are as 100 square metres, the decare as 10 ares and the hectare as 100 ares.', 'Metric area units'),
    order('depth1-general-old-lengths', 6, 'Order these old units of length, shortest first.',
      ['Yard', 'Chain', 'Furlong', 'Mile'], weightsMeasures,
      'The Act defines the chain as 22 yards, the furlong as 220 yards and the mile as 1760 yards.', 'UK imperial lengths'),
    order('depth1-general-old-capacities', 6, 'Order these old units of capacity, smallest first.',
      ['Pint', 'Gallon', 'Peck', 'Bushel'], weightsMeasures,
      'The Act defines the peck as 2 gallons and the bushel as 8 gallons; a gallon holds 8 pints.', 'UK imperial capacity'),
    order('depth1-general-stopping-distance-parts', 6, 'Using the Highway Code’s typical stopping distances, order these by length, shortest first.',
      ['Braking distance at 30 mph', 'Thinking distance at 70 mph', 'Braking distance at 40 mph', 'Braking distance at 50 mph'], stoppingDistances,
      'The Highway Code chart gives 14 m, 21 m, 24 m and 38 m.', 'Highway Code typical distances for a car'),
    order('depth1-general-roman-subtractive', 6, 'Order these Roman numerals by value, smallest first.',
      ['XL', 'XC', 'CD', 'CM'], romanNumerals,
      'MathWorld gives X = 10, L = 50, C = 100, D = 500 and M = 1000, with a smaller symbol placed before a larger one to subtract (40 is XL).', 'Standard subtractive Roman numerals',
      derived('XL = 40, XC = 90, CD = 400 and CM = 900.')),
  ],
  science: [
    number('depth1-science-rainbow-colours', 1, 'How many colours are named in the classic rainbow sequence?', 7, 'colours', 0, 15,
      metOfficeRainbows, 'The Met Office gives the classic order red, orange, yellow, green, blue, indigo and violet (ROYGBIV).', 'The traditional seven-colour sequence; the real spectrum is continuous'),
    number('depth1-science-diamond-mohs', 2, 'On the Mohs scale of mineral hardness, what number is diamond?', 10, 'Mohs number', 0, 15,
      mohsScale, 'The National Park Service Mohs table lists diamond at 10.', 'Mohs scale reference minerals'),
    number('depth1-science-water-molecule-atoms', 2, 'How many atoms are in one molecule of water?', 3, 'atoms', 0, 10,
      nistBook('water'), 'The NIST Chemistry WebBook gives the formula H₂O: two hydrogen atoms and one oxygen atom.', 'A single H₂O molecule',
      derived('H₂O = 2 hydrogen + 1 oxygen = 3 atoms.')),
    number('depth1-science-hydrogen-atomic-number', 2, 'What is the atomic number of hydrogen?', 1, 'atomic number', 0, 10,
      atomicWeights, 'The IUPAC CIAAW table lists hydrogen as element 1.', 'Atomic number (protons in the nucleus)'),
    number('depth1-science-carbon-dioxide-oxygen-atoms', 2, 'How many oxygen atoms are in one molecule of carbon dioxide?', 2, 'atoms', 0, 10,
      nistBook('carbon%20dioxide'), 'The NIST Chemistry WebBook gives the formula CO₂.', 'A single CO₂ molecule'),
    number('depth1-science-total-ribs', 3, 'How many ribs does a typical adult human have in total?', 24, 'ribs', 0, 50,
      seerAxial, 'The National Cancer Institute’s SEER training module lists the ribs of the thoracic cage as 24.', 'Typical adult skeleton; anatomical variants excluded'),
    number('depth1-science-oxygen-atomic-number', 3, 'What is the atomic number of oxygen?', 8, 'atomic number', 0, 30,
      atomicWeights, 'The IUPAC CIAAW table lists oxygen as element 8.', 'Atomic number (protons in the nucleus)'),
    number('depth1-science-methane-hydrogen-atoms', 3, 'How many hydrogen atoms are in one molecule of methane?', 4, 'atoms', 0, 12,
      nistBook('methane'), 'The NIST Chemistry WebBook gives the formula CH₄.', 'A single methane molecule'),
    number('depth1-science-quartz-mohs', 4, 'On the Mohs scale of mineral hardness, what number is quartz?', 7, 'Mohs number', 0, 15,
      mohsScale, 'The National Park Service Mohs table lists quartz at 7.', 'Mohs scale reference minerals'),
    number('depth1-science-right-lung-lobes', 4, 'How many lobes does the human right lung have?', 3, 'lobes', 0, 10,
      seerBronchi, 'The National Cancer Institute’s SEER module says the right lung is divided into three lobes and the left into two.', 'Typical human anatomy'),
    number('depth1-science-water-boils-kelvin', 6, 'To the nearest kelvin, at what temperature does water boil at standard pressure?', 373, 'kelvin', 200, 600,
      nistTemperature, 'NIST’s temperature page gives water’s boiling point as 373 K and 0 °C as 273.15 K.', 'Boiling point at one standard atmosphere'),
    number('depth1-science-neck-vertebrae', 5, 'How many vertebrae are in the human neck (the cervical vertebrae)?', 7, 'vertebrae', 0, 20,
      seerAxial, 'The SEER training module lists the cervical vertebrae as 7, thoracic 12 and lumbar 5.', 'Typical adult human spine'),
    number('depth1-science-nitrogen-share-air', 5, 'To the nearest whole percent, how much of Earth’s atmosphere by volume is nitrogen?', 78, '%', 0, 100,
      earthFacts, 'NASA’s Earth fact sheet gives 78.08% nitrogen and 20.95% oxygen.', 'Dry air at the surface; water vapour excluded'),
    number('depth1-science-oxygen-share-air', 5, 'To the nearest whole percent, how much of Earth’s atmosphere by volume is oxygen?', 21, '%', 0, 100,
      earthFacts, 'NASA’s Earth fact sheet gives 20.95% oxygen.', 'Dry air at the surface; water vapour excluded'),
    number('depth1-science-axial-skeleton-bones', 6, 'How many bones make up the human axial skeleton (skull, spine, ribs and sternum)?', 80, 'bones', 20, 200,
      seerAxial, 'The SEER training module titles the axial skeleton “80 bones” and the appendicular skeleton 126 bones.', 'Typical adult skeleton as counted by SEER'),
    order('depth1-science-rainbow-wavelength', 3, 'Order these rainbow colours by wavelength, longest first.',
      ['Red', 'Yellow', 'Blue', 'Violet'], metOfficeRainbows,
      'The Met Office gives the sequence red, orange, yellow, green, blue, indigo, violet, with red the longest wavelength and violet the shortest.', 'Visible light in a primary rainbow'),
    order('depth1-science-mohs-common', 3, 'Order these minerals by Mohs hardness, softest first.',
      ['Talc', 'Calcite', 'Quartz', 'Diamond'], mohsScale,
      'The National Park Service table gives 1, 3, 7 and 10.', 'Mohs scale reference minerals'),
    order('depth1-science-atomic-number-medium', 4, 'Order these elements by atomic number, lowest first.',
      ['Sodium', 'Chlorine', 'Iron', 'Silver'], atomicWeights,
      'The IUPAC CIAAW table gives 11, 17, 26 and 47.', 'Atomic number'),
    order('depth1-science-air-major-gases', 4, 'Order these gases by their share of Earth’s atmosphere, largest first.',
      ['Nitrogen', 'Oxygen', 'Argon', 'Carbon dioxide'], earthFacts,
      'NASA’s Earth fact sheet gives 78.08%, 20.95%, 9340 ppm and 420 ppm.', 'Dry air by volume'),
    order('depth1-science-molecule-atoms-medium', 4, 'Order these molecules by the number of atoms in one molecule, fewest first.',
      ['Water', 'Ammonia', 'Methane', 'Ethanol'], [nistBook('water'), nistBook('ammonia'), nistBook('methane'), nistBook('ethanol')],
      'NIST gives the formulas H₂O, H₃N, CH₄ and C₂H₆O: 3, 4, 5 and 9 atoms.', 'Atoms per molecule',
      derived('H₂O = 3, NH₃ = 4, CH₄ = 5 and C₂H₆O = 9 atoms.')),
    order('depth1-science-mohs-hard', 6, 'Order these less familiar minerals by Mohs hardness, softest first.',
      ['Gypsum', 'Fluorite', 'Orthoclase', 'Topaz'], mohsScale,
      'The National Park Service table gives 2, 4, 6 and 8.', 'Mohs scale reference minerals'),
    order('depth1-science-atomic-number-hard', 6, 'Order these heavier elements by atomic number, lowest first.',
      ['Tin', 'Iodine', 'Platinum', 'Lead'], atomicWeights,
      'The IUPAC CIAAW table gives 50, 53, 78 and 82.', 'Atomic number'),
    order('depth1-science-air-trace-gases', 6, 'Order these minor gases by their share of Earth’s atmosphere, largest first.',
      ['Argon', 'Carbon dioxide', 'Neon', 'Helium'], earthFacts,
      'NASA’s Earth fact sheet gives 9340, 420, 18.18 and 5.24 parts per million.', 'Dry air by volume'),
    order('depth1-science-spine-bone-counts', 6, 'Order these parts of the human skeleton by number of bones, fewest first.',
      ['Lumbar vertebrae', 'Cervical vertebrae', 'Thoracic vertebrae', 'Ribs'], seerAxial,
      'The SEER training module lists 5 lumbar, 7 cervical and 12 thoracic vertebrae, and 24 ribs.', 'Typical adult skeleton'),
    order('depth1-science-molecule-atoms-hard', 6, 'Order these carbon compounds by the number of atoms in one molecule, fewest first.',
      ['Methane', 'Ethanol', 'Glucose', 'Sucrose'], [nistBook('methane'), nistBook('ethanol'), nistBook('glucose'), nistBook('sucrose')],
      'NIST gives the formulas CH₄, C₂H₆O, C₆H₁₂O₆ and C₁₂H₂₂O₁₁: 5, 9, 24 and 45 atoms.', 'Atoms per molecule',
      derived('CH₄ = 5, C₂H₆O = 9, C₆H₁₂O₆ = 24 and C₁₂H₂₂O₁₁ = 45 atoms.')),
  ],
};
