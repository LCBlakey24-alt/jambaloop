// Sixth source-checked Books & Stories estimate and true/false additions.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `books14sixf-${id}`,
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

export const reviewedBooksSixthFormatsDecember14 = Object.freeze({
  books: Object.freeze([
    reviewed('unfortunate-events-series-count', 'estimate', 2,
      'How many novels are in A Series of Unfortunate Events?', 13,
      'https://www.lemonysnicket.com/books/',
      'Lemony Snicket’s official website lists the thirteen novels in A Series of Unfortunate Events.',
      { unit: 'novels', min: 0, max: 20, factualScope: 'The thirteen main novels, excluding companion works' }),
    reviewed('outsiders-greasers-socs', 'boolean', 4,
      'In The Outsiders, the Greasers are opposed by a rival group called the Socs.', true,
      'https://www.penguin.co.uk/books/58990/the-outsiders-by-hinton-s-e/9780141368887',
      'Penguin’s description of The Outsiders identifies the Greasers and the Socs as opposing groups in the novel.',
      { factualScope: 'The two rival youth groups in the novel' }),
  ]),
});
