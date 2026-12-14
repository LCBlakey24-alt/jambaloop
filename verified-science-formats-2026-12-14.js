// First source-checked Science & Nature estimate and true/false additions.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `science14f-${id}`,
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

export const reviewedScienceFormatsDecember14 = Object.freeze({
  science: Object.freeze([
    reviewed('human-heart-chambers-count', 'estimate', 2,
      'How many chambers does a human heart have?', 4,
      'https://www.bhf.org.uk/yourheart',
      'The British Heart Foundation describes the heart’s two upper chambers and two lower chambers.',
      { unit: 'chambers', min: 1, max: 8, factualScope: 'Normal human heart anatomy' }),
    reviewed('cerebellum-balance-coordination', 'boolean', 4,
      'The cerebellum plays an important role in balance and coordination.', true,
      'https://www.britannica.com/science/cerebellum',
      'Britannica describes the cerebellum as a brain region involved in coordinating movement and maintaining balance.',
      { factualScope: 'Function of the cerebellum' }),
  ]),
});
