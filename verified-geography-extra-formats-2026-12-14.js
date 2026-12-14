// Additional Geography true/false and estimate facts, source-checked 14 December 2026.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `geo14x-${id}`,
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

const africa = 'https://education.nationalgeographic.org/resource/africa-physical-geography/';
const asia = 'https://education.nationalgeographic.org/resource/asia/';
const rift = 'https://education.nationalgeographic.org/resource/rift-valley/';

export const reviewedGeographyExtraFormatsDecember14 = Object.freeze({
  geography: Object.freeze([
    // True / false
    reviewed('great-lakes-largest-freshwater-area', 'boolean', 1,
      'The Great Lakes form the largest area of freshwater on Earth.', true,
      'https://education.nationalgeographic.org/resource/north-america-physical-geography/',
      'National Geographic describes the Great Lakes as forming the planet’s largest area of freshwater.',
      { factualScope: 'Combined Great Lakes freshwater area' }),
    reviewed('tanganyika-second-deepest-lake', 'boolean', 4,
      'Lake Tanganyika is the world’s second-deepest lake.', true, rift,
      'National Geographic identifies Lake Tanganyika as the world’s second-deepest lake, after Lake Baikal.',
      { factualScope: 'Maximum lake depth ranking' }),
    reviewed('east-african-rift-lakes-extent', 'boolean', 5,
      'The East African Rift Valley lakes stretch from Ethiopia to Malawi.', true, rift,
      'National Geographic describes the Rift Valley lakes as stretching from Ethiopia to Malawi.',
      { factualScope: 'Geographic extent of the Rift Valley lake system' }),
    reviewed('tigris-euphrates-meet-at-qurna', 'boolean', 6,
      'The Tigris and Euphrates rivers meet near Qurna before flowing into the Persian Gulf.', true, asia,
      'National Geographic states that the rivers converge at Qurna, Iraq, before emptying into the Persian Gulf.',
      { factualScope: 'Lower course of the Tigris and Euphrates' }),

    // Estimates
    reviewed('major-african-great-lakes-count', 'estimate', 3,
      'How many major African Great Lakes does National Geographic identify?', 7, africa,
      'National Geographic lists seven major African Great Lakes.',
      { unit: 'lakes', min: 0, max: 20, factualScope: 'The seven major lakes named in the reference' }),
    reviewed('yangtze-length', 'estimate', 4,
      'Approximately how many kilometres long is the Yangtze River?', 6300, asia,
      'National Geographic gives the Yangtze a length of about 6,300 kilometres.',
      { unit: 'kilometres', min: 2000, max: 10000, factualScope: 'Approximate river length' }),
    reviewed('baikal-age', 'estimate', 5,
      'Approximately how many million years old is Lake Baikal?', 25, asia,
      'National Geographic describes Lake Baikal as about 25 million years old.',
      { unit: 'million years', min: 1, max: 100, factualScope: 'Approximate geological age' }),
    reviewed('baikal-unfrozen-freshwater-share', 'estimate', 6,
      'Approximately what percentage of the world’s unfrozen fresh water is held by Lake Baikal?', 20, asia,
      'National Geographic states that Lake Baikal contains about 20 percent of the world’s unfrozen fresh water.',
      { unit: 'per cent', min: 0, max: 50, factualScope: 'Share of global unfrozen fresh water' }),
  ]),
});
