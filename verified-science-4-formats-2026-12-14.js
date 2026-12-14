// Fourth source-checked Science & Nature estimate and true/false additions.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `science14df-${id}`,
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

export const reviewedScienceFourthFormatsDecember14 = Object.freeze({
  science: Object.freeze([
    reviewed('adult-teeth-full-set-count', 'estimate', 2,
      'How many teeth are in a full adult human set, including wisdom teeth?', 32,
      'https://www.nhsinform.scot/healthy-living/dental-health/your-teeth/everything-you-need-to-know/',
      'NHS inform states that a full set of adult teeth totals 32, including wisdom teeth.',
      { unit: 'teeth', min: 0, max: 50, factualScope: 'Full adult dentition including wisdom teeth' }),
    reviewed('hypothalamus-regulates-temperature', 'boolean', 4,
      'The hypothalamus helps regulate the body’s temperature.', true,
      'https://www.britannica.com/science/hypothalamus',
      'Britannica describes the hypothalamus as a brain region involved in regulating body temperature.',
      { factualScope: 'Temperature regulation by the hypothalamus' }),
  ]),
});
