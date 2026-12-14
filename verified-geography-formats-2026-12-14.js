// Geography multi-format depth pack, 14 December 2026.
// Non-choice formats are added through questions.js so they use the same
// selectors, difficulty bands, history and source-ledger paths as existing rows.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `geo14f-${id}`,
    type,
    difficulty,
    prompt,
    answer: Array.isArray(answer) ? Object.freeze(answer) : answer,
    source,
    verifiedOn: '2026-12-14',
    status: 'verified',
    mayChange: false,
    evidence,
    ...extra,
  });

const continent = 'https://education.nationalgeographic.org/resource/Continent/';
const southAmerica = 'https://education.nationalgeographic.org/resource/south-america-physical-geography/';
const reefFacts = 'https://www.gbrmpa.gov.au/learn/fascinating-facts-about-great-barrier-reef';
const reefHeritage = 'https://www.gbrmpa.gov.au/learn/world-heritage-area';
const reefAnimals = 'https://www.gbrmpa.gov.au/learn/animals/animals-on-the-reef';
const basin = 'https://education.nationalgeographic.org/resource/basin/';
const oceans = 'https://www.noaa.gov/jetstream/ocean';
const elevation = 'https://education.nationalgeographic.org/resource/elevation/';
const aconcagua = southAmerica;
const chimborazo = 'https://education.nationalgeographic.org/resource/equator/';
const kilimanjaro = 'https://education.nationalgeographic.org/resource/kilimanjaro/';

export const reviewedGeographyFormatsDecember14 = Object.freeze({
  geography: Object.freeze([
    // True / false
    reviewed('amazon-empties-into-atlantic', 'boolean', 3,
      'The Amazon River empties into the Atlantic Ocean.', true, southAmerica,
      'National Geographic states that the Amazon empties freshwater into the Atlantic Ocean.',
      { factualScope: 'The Amazon River mouth' }),
    reviewed('andes-western-edge', 'boolean', 4,
      'The Andes Mountains run along the western edge of South America.', true, southAmerica,
      'National Geographic places the Andes along the far western edge of South America.',
      { factualScope: 'Location of the Andes range' }),
    reviewed('great-barrier-reef-world-heritage', 'boolean', 5,
      'The Great Barrier Reef is a UNESCO World Heritage Area.', true, reefHeritage,
      'The Reef Authority confirms the Great Barrier Reef was inscribed on the World Heritage List in 1981.',
      { factualScope: 'World Heritage listing' }),
    reviewed('dead-sea-endorheic-basin', 'boolean', 6,
      'The Dead Sea is an endorheic basin, meaning water flows into it but does not flow out to the ocean.', true, basin,
      'National Geographic identifies the Dead Sea as an endorheic basin; water evaporates or seeps into the ground rather than draining to the sea.',
      { factualScope: 'Dead Sea drainage' }),

    // Estimates
    reviewed('south-america-independent-countries', 'estimate', 1,
      'How many independent countries make up South America?', 12, continent,
      'National Geographic lists twelve independent countries in South America.',
      { unit: 'countries', min: 0, max: 30, factualScope: 'Independent sovereign countries; excludes territories' }),
    reviewed('andes-length', 'estimate', 4,
      'Approximately how many kilometres long are the Andes Mountains?', 8850, southAmerica,
      'National Geographic gives the Andes a length of about 8,850 kilometres.',
      { unit: 'kilometres', min: 3000, max: 14000, factualScope: 'Approximate range length' }),
    reviewed('great-barrier-reef-area', 'estimate', 5,
      'Approximately how many square kilometres does the Great Barrier Reef Marine Park cover?', 344400, reefFacts,
      'The Reef Authority gives the Marine Park an area of 344,400 square kilometres.',
      { unit: 'square kilometres', min: 100000, max: 600000, factualScope: 'Marine Park area, not just coral structures' }),
    reviewed('great-barrier-reef-fish-species', 'estimate', 6,
      'How many fish species does the Reef Authority list for the Great Barrier Reef?', 1625, reefAnimals,
      'The Reef Authority lists 1,625 fish species on the Reef.',
      { unit: 'species', min: 500, max: 3000, mayChange: true, factualScope: 'Species count in the Reef Authority reference' }),

    // Ordering
    reviewed('oceans-by-surface-area', 'order', 5,
      'Order the five oceans by surface area, largest first.',
      ['Pacific Ocean', 'Atlantic Ocean', 'Indian Ocean', 'Southern Ocean', 'Arctic Ocean'], oceans,
      'NOAA’s surface-area table ranks the oceans Pacific, Atlantic, Indian, Southern and Arctic.',
      { sources: [oceans], factualScope: 'NOAA surface-area figures for the five named oceans' }),
    reviewed('mountain-summits-by-elevation', 'order', 6,
      'Order these mountain summits by elevation above sea level, highest first.',
      ['Mount Everest', 'Aconcagua', 'Chimborazo', 'Mount Kilimanjaro'], elevation,
      'National Geographic gives Everest at about 8,848 m; Aconcagua at 6,962 m; Chimborazo at 6,310 m; and Kilimanjaro at 5,895 m.',
      { sources: [elevation, aconcagua, chimborazo, kilimanjaro], factualScope: 'Summit elevation above sea level; not distance from Earth’s centre' }),
  ]),
});
