// Geography depth pack, 14 December 2026.
// Each multiple-choice fact was checked against the source named on its record.
// New rows are balanced across all six difficulty levels.
const checked = (id, difficulty, prompt, answer, distractors, source, evidence, factualScope) =>
  Object.freeze({
    id: `geo14-${id}`,
    difficulty,
    mayChange: false,
    prompt,
    answer,
    distractors: Object.freeze(distractors),
    source,
    verifiedOn: '2026-12-14',
    status: 'verified',
    evidence,
    factualScope,
  });

const continent = 'https://education.nationalgeographic.org/resource/Continent/';
const lake = 'https://education.nationalgeographic.org/resource/lake/';
const rivers = 'https://education.nationalgeographic.org/resource/understanding-rivers/';
const kazakhstan = 'https://kazakhstan.un.org/en/289831-common-country-analysis-kazakhstan-2024';
const basin = 'https://education.nationalgeographic.org/resource/basin/';
const altitude = 'https://education.nationalgeographic.org/resource/altitude/';
const equator = 'https://education.nationalgeographic.org/resource/equator/';
const rift = 'https://education.nationalgeographic.org/resource/rift-valley/';
const landform = 'https://education.nationalgeographic.org/resource/landform/';

export const reviewedGeographyDecember14 = Object.freeze({
  geography: Object.freeze([
    // Level 1 — foundational world knowledge
    checked('africa-second-largest-continent', 1,
      'Which continent is the second-largest by land area?',
      'Africa', ['Europe', 'South America', 'Antarctica'], continent,
      'National Geographic identifies Africa as the second-largest continent, after Asia.',
      'Continental land area'),
    checked('sahara-largest-hot-desert', 1,
      'Which desert is the largest hot desert in the world?',
      'The Sahara', ['The Gobi', 'The Kalahari', 'The Atacama'], continent,
      'National Geographic identifies the Sahara as the world’s largest hot desert.',
      'Hot deserts; not the largest desert of any type'),

    // Level 2 — straightforward physical geography
    checked('suez-isthmus-connects-africa-asia', 2,
      'Which narrow land bridge in Egypt connects Africa with Asia?',
      'The Isthmus of Suez', ['The Isthmus of Panama', 'The Sinai Peninsula', 'The Strait of Gibraltar'], continent,
      'National Geographic describes Africa as connected to Asia by the Isthmus of Suez in Egypt.',
      'Continental connection at the Suez land bridge'),
    checked('titicaca-between-bolivia-peru', 2,
      'Lake Titicaca lies in the Andes between which two countries?',
      'Bolivia and Peru', ['Chile and Argentina', 'Ecuador and Colombia', 'Brazil and Paraguay'], lake,
      'National Geographic places Lake Titicaca in the Andes Mountains between Bolivia and Peru.',
      'Lake location'),

    // Level 3 — recognisable global features
    checked('baikal-deepest-lake', 3,
      'Which lake is the deepest in the world?',
      'Lake Baikal', ['Lake Superior', 'Lake Tanganyika', 'Lake Victoria'], lake,
      'National Geographic identifies Lake Baikal in Russia as the world’s deepest lake.',
      'Maximum lake depth'),
    checked('amazon-largest-river-volume', 3,
      'Which river is the largest in the world by volume of water?',
      'The Amazon', ['The Nile', 'The Yangtze', 'The Mississippi'], rivers,
      'National Geographic states that the Amazon is the largest river by volume, while noting that river-length measurements are debated.',
      'River discharge/volume, not length'),

    // Level 4 — country and elevation knowledge
    checked('kazakhstan-largest-landlocked-country', 4,
      'Which country is the largest landlocked country in the world?',
      'Kazakhstan', ['Mongolia', 'Chad', 'Bolivia'], kazakhstan,
      'The United Nations in Kazakhstan identifies Kazakhstan as the world’s largest landlocked country.',
      'Land area of landlocked countries'),
    checked('dead-sea-lowest-dry-point', 4,
      'The shore of which body of water is Earth’s lowest dry point?',
      'The Dead Sea', ['Lake Assal', 'Death Valley', 'The Caspian Sea'], basin,
      'National Geographic identifies the Dead Sea shore, between Israel and Jordan, as Earth’s lowest dry point.',
      'Lowest exposed land elevation'),

    // Level 5 — more detailed physical geography
    checked('el-alto-highest-altitude-city', 5,
      'Which Bolivian city is identified by National Geographic as the world’s highest-altitude urban area?',
      'El Alto', ['La Paz', 'Sucre', 'Potosí'], altitude,
      'National Geographic identifies the urban area of El Alto as the highest-altitude city, at about 4,150 metres above sea level.',
      'Urban-area altitude; not the highest national capital'),
    checked('himalaya-indian-subcontinent-boundary', 5,
      'Which mountain range separates the Indian subcontinent from the rest of Asia?',
      'The Himalayas', ['The Alps', 'The Andes', 'The Urals'], landform,
      'National Geographic describes the Himalaya Mountains as separating the Indian subcontinent from the rest of Asia.',
      'Physical geography of the Himalayan range'),

    // Level 6 — specialist geographic concepts
    checked('chimborazo-farthest-from-earth-centre', 6,
      'Because of Earth’s equatorial bulge, which mountain summit is farthest from the planet’s centre?',
      'Chimborazo', ['Mount Everest', 'K2', 'Aconcagua'], equator,
      'National Geographic explains that Chimborazo’s summit is farther from Earth’s centre than Everest because the equatorial bulge offsets its lower elevation above sea level.',
      'Distance from Earth’s centre, not elevation above sea level'),
    checked('endorheic-basin-definition', 6,
      'What is the geographical term for a basin in which water does not drain out to an ocean?',
      'An endorheic basin', ['An estuary', 'A watershed divide', 'A fjord'], basin,
      'National Geographic explains that water in an endorheic basin evaporates or seeps into the ground rather than flowing out to the sea.',
      'Closed drainage basin')
,
    // Additional balanced Geography depth, checked against National Geographic and reef references.
    checked('arctic-smallest-ocean', 1,
      'Which of Earth’s five traditionally recognised oceans is the smallest?',
      'The Arctic Ocean', ['The Indian Ocean', 'The Atlantic Ocean', 'The Southern Ocean'], 'https://education.nationalgeographic.org/resource/arctic-ocean-map/',
      'National Geographic identifies the Arctic as Earth’s smallest ocean basin.',
      'Relative area of the five traditionally recognised oceans'),
    checked('panama-isthmus-joins-americas', 1,
      'Which narrow land bridge connects North America and South America?',
      'The Isthmus of Panama', ['The Isthmus of Suez', 'The Yucatán Peninsula', 'The Strait of Magellan'], continent,
      'National Geographic describes South America as connected to North America by the narrow Isthmus of Panama.',
      'Continental land connection'),
    checked('south-america-fourth-largest-continent', 1,
      'Which continent is fourth-largest by land area?',
      'South America', ['Europe', 'Antarctica', 'Australia'], continent,
      'National Geographic identifies South America as the fourth-largest continent.',
      'Continental land area'),
    checked('great-barrier-reef-queensland-coast', 2,
      'The Great Barrier Reef runs alongside the coast of which Australian state?',
      'Queensland', ['New South Wales', 'Western Australia', 'South Australia'], 'https://www.gbrmpa.gov.au/learn/fascinating-facts-about-great-barrier-reef',
      'The Great Barrier Reef marine park runs almost parallel to the Queensland coast.',
      'Location of the Great Barrier Reef'),
    checked('andes-longest-continental-range', 3,
      'Which mountain range is the longest on any continent?',
      'The Andes', ['The Rocky Mountains', 'The Himalayas', 'The Alps'], 'https://education.nationalgeographic.org/resource/south-america-physical-geography/',
      'National Geographic identifies the Andes as the world’s longest mountain range.',
      'Length of continental mountain ranges'),
    checked('great-barrier-reef-largest-reef-system', 3,
      'Which natural feature is the world’s largest coral reef system?',
      'The Great Barrier Reef', ['The Belize Barrier Reef', 'The New Caledonia Barrier Reef', 'The Red Sea Coral Reef'], 'https://www.gbrmpa.gov.au/learn/fascinating-facts-about-great-barrier-reef',
      'The Great Barrier Reef facts reference identifies it as the world’s largest coral reef system.',
      'Comparative size of coral reef systems'),
    checked('aconcagua-highest-western-hemisphere', 4,
      'Which mountain is the highest peak in the Western Hemisphere?',
      'Aconcagua', ['Denali', 'Mount Logan', 'Mount Kilimanjaro'], 'https://education.nationalgeographic.org/resource/cerro-aconcagua/',
      'National Geographic identifies Aconcagua in Argentina as the highest peak in the Western Hemisphere.',
      'Highest summit in the Western Hemisphere'),
    checked('challenger-deep-deepest-ocean-point', 4,
      'What is the name of the deepest known point in the world’s oceans?',
      'Challenger Deep', ['Milwaukee Deep', 'Brownson Deep', 'Horizon Deep'], 'https://education.nationalgeographic.org/resource/all-about-the-ocean/',
      'National Geographic identifies Challenger Deep, in the Mariana Trench, as the deepest spot in the ocean.',
      'Deepest measured ocean location'),
    checked('altiplano-peru-bolivia', 5,
      'The Altiplano is a high plateau found mainly in which two countries?',
      'Peru and Bolivia', ['Chile and Argentina', 'Ecuador and Colombia', 'Brazil and Paraguay'], 'https://education.nationalgeographic.org/resource/south-america-physical-geography/',
      'National Geographic describes the Altiplano as a high plateau of Peru and Bolivia.',
      'Andean high plateau'),
    checked('great-barrier-reef-individual-reefs', 5,
      'Approximately how many individual coral reefs make up the Great Barrier Reef system?',
      'About 3,000', ['About 900', 'About 1,500', 'About 5,000'], 'https://greatbarrierreef.org/about-the-reef/great-barrier-reef-facts/',
      'The Reef Authority describes the system as including some 3,000 coral reefs.',
      'Number of individual reefs in the system'),
    checked('ocean-trenches-convergent-boundaries', 6,
      'Ocean trenches most commonly form at which type of tectonic plate boundary?',
      'Convergent boundaries', ['Divergent boundaries', 'Transform boundaries', 'Passive continental margins'], 'https://education.nationalgeographic.org/resource/ocean-trench/',
      'National Geographic explains that ocean trenches form at convergent plate boundaries where one plate subducts beneath another.',
      'Plate tectonic setting of ocean trenches'),
    checked('mariana-trench-pacific-plate-subduction', 6,
      'Which tectonic plate is subducting beneath the Philippine Plate to form the Mariana Trench?',
      'The Pacific Plate', ['The Eurasian Plate', 'The Nazca Plate', 'The African Plate'], 'https://education.nationalgeographic.org/resource/ocean-trench/',
      'National Geographic states that the Mariana Trench is formed as the Pacific Plate subducts beneath the Philippine Plate.',
      'Plate interaction at the Mariana Trench')
  ]),
});
