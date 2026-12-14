// Third source-checked Science & Nature estimate and true/false additions.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `science14cf-${id}`,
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

export const reviewedScienceThirdFormatsDecember14 = Object.freeze({
  science: Object.freeze([
    reviewed('typical-human-rib-pairs', 'estimate', 2,
      'How many pairs of ribs do most adult humans have?', 12,
      'https://my.clevelandclinic.org/health/body/22344-axial-skeleton',
      'Cleveland Clinic states that most people have 12 pairs of ribs.',
      { unit: 'pairs', min: 0, max: 20, factualScope: 'Typical adult human ribcage' }),
    reviewed('medulla-regulates-breathing-heart-rate', 'boolean', 4,
      'The medulla oblongata helps regulate breathing and heart rate.', true,
      'https://www.britannica.com/science/medulla-oblongata',
      'Britannica describes the medulla oblongata as controlling vital autonomic functions including respiration and heart rate.',
      { factualScope: 'Autonomic functions regulated by the medulla oblongata' }),
  ]),
});
