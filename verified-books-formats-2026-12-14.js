// Source-checked Books & Stories estimate, true/false and ordering additions.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `books14f-${id}`,
    type,
    difficulty,
    prompt,
    answer: Array.isArray(answer) ? Object.freeze(answer) : answer,
    source,
    verifiedOn: '2026-12-14',
    status: 'verified',
    mayChange: false,
    evidence,
    ...extra,
  });

const timeMachine = 'https://en.wikisource.org/wiki/The_time_machine';
const wizard = 'https://www.gutenberg.org/files/55/55-h/55-h.htm';
const wind = 'https://www.britannica.com/topic/The-Wind-in-the-Willows';
const hobbit = 'https://www.tolkienestate.com/biography/j-r-r-tolkien/';

export const reviewedBooksFormatsDecember14 = Object.freeze({
  books: Object.freeze([
    reviewed('harry-potter-main-series-count', 'estimate', 2,
      'How many novels are in the main Harry Potter series?', 7,
      'https://stories.jkrowling.com/faqs/',
      'J. K. Rowling’s official FAQ describes the story as spanning seven books; it distinguishes the three charity companion volumes from the main series.',
      { unit: 'books', min: 0, max: 15, factualScope: 'The seven main novels, excluding companion books' }),
    reviewed('narnia-series-count', 'estimate', 4,
      'How many books are in The Chronicles of Narnia series?', 7,
      'https://harpercollinschildrensbooks.co.uk/products/the-chronicles-of-narnia-7-book-gift-set-the-chronicles-of-narnia-c-s-lewis-9780008663407/',
      'HarperCollins describes its complete Chronicles of Narnia collection as all seven novels.',
      { unit: 'books', min: 0, max: 15, factualScope: 'The seven novels in the series' }),
    reviewed('prufrock-ts-eliot', 'boolean', 5,
      'The Love Song of J. Alfred Prufrock was written by T. S. Eliot.', true,
      'https://www.poetryfoundation.org/articles/1580188/the-love-song-of-j-alfred-prufrock-by-t-s-eliot',
      'The Poetry Foundation identifies T. S. Eliot as the poet behind The Love Song of J. Alfred Prufrock.',
      { factualScope: 'Authorship of the poem' }),
    reviewed('fantasy-novels-publication-order', 'order', 6,
      'Put these fantasy novels in order of first publication, earliest to latest.',
      ['The Time Machine', 'The Wonderful Wizard of Oz', 'The Wind in the Willows', 'The Hobbit'],
      timeMachine,
      'The Time Machine appeared in 1895, The Wonderful Wizard of Oz in 1900, The Wind in the Willows in 1908 and The Hobbit in 1937.',
      { sources: [timeMachine, wizard, wind, hobbit], factualScope: 'Original first-publication years, not later editions' }),
  ]),
});
