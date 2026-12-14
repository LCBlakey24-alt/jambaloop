// Second source-checked Books & Stories estimate, true/false and ordering batch.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `books14xf-${id}`,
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

const riordan = 'https://rickriordan.com/series/percy-jackson-and-the-olympians/';
const tolkien = 'https://www.tolkienestate.com/biography/j-r-r-tolkien/';
const scholastic = 'https://www.scholastic.com/newsroom/all-news/press-release/scholastic-announces-title-and-cover-for-new-novel-in-the-worldw.html';

export const reviewedBooksExtraFormatsDecember14 = Object.freeze({
  books: Object.freeze([
    reviewed('percy-jackson-original-series-count', 'estimate', 2,
      'How many novels are in the original Percy Jackson and the Olympians series?', 5,
      riordan,
      'Rick Riordan’s official series page lists the five novels in the original Percy Jackson and the Olympians series.',
      { unit: 'novels', min: 0, max: 12, factualScope: 'The original five-book series, excluding later spin-offs' }),
    reviewed('color-purple-pulitzer-1983', 'boolean', 4,
      'The Color Purple won the Pulitzer Prize for Fiction in 1983.', true,
      'https://www.pulitzer.org/winners/alice-walker',
      'The Pulitzer Prizes’ official record lists Alice Walker’s The Color Purple as the 1983 Fiction winner.',
      { factualScope: 'Pulitzer Prize for Fiction award year' }),
    reviewed('lord-of-the-rings-original-volumes', 'estimate', 4,
      'In how many volumes was The Lord of the Rings originally published?', 3,
      tolkien,
      'The Tolkien Estate records the original publication of The Lord of the Rings in three volumes.',
      { unit: 'volumes', min: 1, max: 6, factualScope: 'Original publication format, not the number of books within the fictional story' }),
    reviewed('hunger-games-trilogy-publication-order', 'order', 6,
      'Put the original Hunger Games trilogy in order of first publication, earliest to latest.',
      ['The Hunger Games', 'Catching Fire', 'Mockingjay'], scholastic,
      'Scholastic’s publication records place The Hunger Games first, Catching Fire second and Mockingjay third.',
      { sources: [scholastic], factualScope: 'Original trilogy publication sequence; excludes later prequels' }),
  ]),
});
