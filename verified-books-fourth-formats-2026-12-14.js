// Fourth source-checked Books & Stories estimate and true/false additions.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `books14zf-${id}`,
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

export const reviewedBooksFourthFormatsDecember14 = Object.freeze({
  books: Object.freeze([
    reviewed('sherlock-holmes-novels-count', 'estimate', 2,
      'How many full-length novels did Arthur Conan Doyle write featuring Sherlock Holmes?', 4,
      'https://www.sirconandoyle.com/canon/',
      'The Sherlock Holmes canon archive lists four full-length novels and 56 short stories.',
      { unit: 'novels', min: 0, max: 10, factualScope: 'Full-length Holmes novels, excluding short-story collections' }),
    reviewed('atticus-finch-mockingbird', 'boolean', 4,
      'Atticus Finch is a central character in To Kill a Mockingbird.', true,
      'https://news.emory.edu/features/2018/04/who-was-atticus-finch',
      'Emory University describes Atticus Finch as a central character in Harper Lee’s novel.',
      { factualScope: 'Character appearance in the novel' }),
    reviewed('ozymandias-shelley', 'boolean', 5,
      'The poem Ozymandias was written by Percy Bysshe Shelley.', true,
      'https://www.poetryfoundation.org/poems/46565/ozymandias',
      'The Poetry Foundation publishes the poem under Percy Bysshe Shelley’s name.',
      { factualScope: 'Authorship of the poem' }),
  ]),
});
