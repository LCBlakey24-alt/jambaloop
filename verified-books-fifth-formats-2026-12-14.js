// Fifth source-checked Books & Stories estimate and true/false additions.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `books14zzf-${id}`,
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

const inheritance = 'https://www.penguin.co.uk/series/INHRTNC/the-inheritance-cycle';
const bookThief = 'https://www.penguin.co.uk/books/393019/the-book-thief-by-zusak-markus/9780552779739';
const rime = 'https://www.poetryfoundation.org/poems/43997/the-rime-of-the-ancient-mariner-text-of-1834';

export const reviewedBooksFifthFormatsDecember14 = Object.freeze({
  books: Object.freeze([
    reviewed('inheritance-cycle-count', 'estimate', 2,
      'How many main novels make up The Inheritance Cycle?', 4,
      inheritance,
      'Penguin describes the core Eragon story as four books and identifies Inheritance as book four.',
      { unit: 'novels', min: 0, max: 10, factualScope: 'The four main novels, excluding companion works and later spin-offs' }),
    reviewed('book-thief-narrated-by-death', 'boolean', 4,
      'The Book Thief is narrated by Death.', true,
      bookThief,
      'Penguin’s publisher description explicitly states that the novel is narrated by Death.',
      { factualScope: 'Narrative point of view' }),
    reviewed('rime-ancient-mariner-coleridge', 'boolean', 5,
      'The Rime of the Ancient Mariner was written by Samuel Taylor Coleridge.', true,
      rime,
      'The Poetry Foundation publishes the poem under Samuel Taylor Coleridge’s name.',
      { factualScope: 'Authorship of the poem' }),
  ]),
});
