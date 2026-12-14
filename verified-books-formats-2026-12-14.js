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
const fellowship = 'https://www.tolkienestate.com/biography/j-r-r-tolkien/';

export const reviewedBooksFormatsDecember14 = Object.freeze({
  books: Object.freeze([
    reviewed('hunger-games-original-trilogy-count', 'estimate', 2,
      'How many novels make up the original Hunger Games trilogy?', 3,
      'https://www.scholastic.com/newsroom/all-news/press-release/scholastic-announces-title-and-cover-for-new-novel-in-the-worldw.html',
      'Scholastic identifies The Hunger Games, Catching Fire and Mockingjay as the original three-book trilogy.',
      { unit: 'novels', min: 0, max: 10, factualScope: 'The original trilogy only; excludes later prequel novels' }),
    reviewed('earthsea-series-count', 'estimate', 4,
      'How many books make up Ursula K. Le Guin’s Earthsea cycle?', 6,
      'https://www.ursulakleguin.com/the-books-of-earthsea',
      'Le Guin’s official website identifies six books in the Earthsea cycle.',
      { unit: 'books', min: 0, max: 12, factualScope: 'The six main books in the Earthsea cycle' }),
    reviewed('prufrock-ts-eliot', 'boolean', 5,
      'The Love Song of J. Alfred Prufrock was written by T. S. Eliot.', true,
      'https://www.poetryfoundation.org/articles/1580188/the-love-song-of-j-alfred-prufrock-by-t-s-eliot',
      'The Poetry Foundation identifies T. S. Eliot as the poet behind The Love Song of J. Alfred Prufrock.',
      { factualScope: 'Authorship of the poem' }),
    reviewed('fantasy-novels-publication-order', 'order', 6,
      'Put these fantasy novels in order of first publication, earliest to latest.',
      ['The Time Machine', 'The Wonderful Wizard of Oz', 'The Wind in the Willows', 'The Fellowship of the Ring'],
      timeMachine,
      'The Time Machine appeared in 1895, The Wonderful Wizard of Oz in 1900, The Wind in the Willows in 1908 and The Fellowship of the Ring in 1954.',
      { sources: [timeMachine, wizard, wind, fellowship], factualScope: 'Original first-publication years, not later editions' }),
  ]),
});
