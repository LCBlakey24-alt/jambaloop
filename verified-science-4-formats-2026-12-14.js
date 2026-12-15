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
    reviewed('bones-in-one-human-hand', 'estimate', 2,
      'How many bones are in one human hand, including the wrist?', 27,
      'https://my.clevelandclinic.org/health/body/25060-hand-anatomy',
      'Cleveland Clinic describes the 27 bones that make up each human hand.',
      { unit: 'bones', min: 0, max: 40, factualScope: 'One adult human hand including the carpal bones' }),
    reviewed('hypothalamus-regulates-temperature', 'boolean', 4,
      'The hypothalamus helps regulate the body’s temperature.', true,
      'https://www.britannica.com/science/hypothalamus',
      'Britannica describes the hypothalamus as a brain region involved in regulating body temperature.',
      { factualScope: 'Temperature regulation by the hypothalamus' }),
  ]),
});
