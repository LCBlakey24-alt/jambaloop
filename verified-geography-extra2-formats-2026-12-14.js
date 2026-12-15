// Additional Geography true/false and estimate facts, source-checked 14 December 2026.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `geo14y-${id}`,
    type,
    difficulty,
    prompt,
    answer,
    source,
    verifiedOn: '2026-12-14',
    status: 'verified',
    mayChange: false,
    evidence,
    ...extra,
  });

const strait = 'https://education.nationalgeographic.org/resource/strait/';
const delta = 'https://education.nationalgeographic.org/resource/delta/';
const isthmus = 'https://education.nationalgeographic.org/resource/isthmus/';
const sea = 'https://education.nationalgeographic.org/resource/sea/';
const rivers = 'https://education.nationalgeographic.org/resource/understanding-rivers/';
const europe = 'https://education.nationalgeographic.org/resource/europe-physical-geography/';

export const reviewedGeographyExtra2FormatsDecember14 = Object.freeze({
  geography: Object.freeze([
    // True / false
    reviewed('magellan-links-two-oceans', 'boolean', 4,
      'The Strait of Magellan links the Atlantic and Pacific Oceans.', true, strait,
      'National Geographic describes the Strait of Magellan as linking the Pacific and Atlantic Oceans.',
      { factualScope: 'Waterway at the southern tip of South America' }),
    reviewed('okavango-inland-delta', 'boolean', 5,
      'The Okavango Delta is an inland delta whose water does not reach another body of water.', true, delta,
      'National Geographic explains that the Okavango Delta spreads water across the Kalahari Desert, where it is evaporated rather than reaching another body of water.',
      { factualScope: 'Inland delta drainage' }),
    reviewed('bay-of-bengal-largest-bay', 'boolean', 5,
      'The Bay of Bengal is the largest bay in the world.', true,
      'https://education.nationalgeographic.org/resource/asia/',
      'National Geographic identifies the Bay of Bengal as the world’s largest bay.',
      { factualScope: 'Comparative bay area' }),
    reviewed('volga-empties-into-caspian', 'boolean', 6,
      'The Volga River empties into the Caspian Sea.', true, rivers,
      'National Geographic states that the Volga flows across Russia and empties into the Caspian Sea.',
      { factualScope: 'Mouth of the Volga River' }),

    // Estimates
    reviewed('panama-canal-length', 'estimate', 3,
      'Approximately how many kilometres long is the Panama Canal?', 77, isthmus,
      'National Geographic gives the Panama Canal’s length as 77 kilometres.',
      { unit: 'kilometres', min: 20, max: 150, factualScope: 'Canal length across the Isthmus of Panama' }),
    reviewed('suez-canal-length', 'estimate', 4,
      'Approximately how many kilometres long is the Suez Canal?', 192, isthmus,
      'National Geographic gives the Suez Canal’s length as 192 kilometres.',
      { unit: 'kilometres', min: 50, max: 300, factualScope: 'Canal length through the Isthmus of Suez' }),
    reviewed('world-seas-count', 'estimate', 6,
      'Approximately how many seas are there on Earth?', 50, sea,
      'National Geographic estimates that there are about 50 seas around the world, noting that definitions can vary.',
      { unit: 'seas', min: 10, max: 100, mayChange: true, factualScope: 'Approximate count; depends on geographic definitions' }),
    reviewed('volga-watershed-area', 'estimate', 6,
      'Approximately how many million square kilometres does the Volga River watershed cover?', 1.38, europe,
      'National Geographic lists the Volga River as Europe’s largest watershed at about 1.38 million square kilometres.',
      { unit: 'million square kilometres', min: 0.2, max: 3, factualScope: 'Drainage basin area' }),
  ]),
});
