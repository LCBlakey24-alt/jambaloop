// Second source-checked Science & Nature estimate and true/false additions.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `science14bf-${id}`,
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

export const reviewedScienceSecondFormatsDecember14 = Object.freeze({
  science: Object.freeze([
    reviewed('human-somatic-cell-chromosome-count', 'estimate', 2,
      'How many chromosomes are normally found in a human body cell?',
      46,
      'https://www.genome.gov/about-genomics/fact-sheets/Chromosomes-Fact-Sheet',
      'The National Human Genome Research Institute states that humans have 23 pairs, or 46 chromosomes, in typical body cells.',
      { unit: 'chromosomes', min: 0, max: 100, factualScope: 'Typical human somatic cell' }),
    reviewed('ozone-layer-stratosphere', 'boolean', 4,
      'Most of Earth’s atmospheric ozone is found in the stratosphere.', true,
      'https://uk-air.defra.gov.uk/research/ozone-uv/ozone-concerns',
      'The UK Department for Environment, Food & Rural Affairs states that about 90% of atmospheric ozone is in the stratospheric ozone layer.',
      { factualScope: 'Location of the atmospheric ozone layer' }),
  ]),
});
