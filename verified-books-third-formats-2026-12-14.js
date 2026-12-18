// Third source-checked Books & Stories estimate, true/false and ordering facts.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, extra = {}) =>
  Object.freeze({
    id: `books14yf-${id}`,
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

const divergent = 'https://www.harperreach.com/authors/veronica-roth/';
const colorPurple = 'https://www.georgiaencyclopedia.org/articles/arts-culture/alice-walker-b-1944/';
const gatsby = 'https://www.simonandschuster.com/books/The-Great-Gatsby/F-Scott-Fitzgerald/9780743273565';
const grapes = 'https://www.loc.gov/item/39027282/';
const catcher = 'https://www.loc.gov/exhibits/books-that-shaped-america/1950-to-2009.html';
const solitude = 'https://www.penguinrandomhouse.com/books/196323/cien-anos-de-soledad-50-aniversario--one-hundred-years-of-solitude-by-gabriel-garcia-marquez/';

export const reviewedBooksThirdFormatsDecember14 = Object.freeze({
  books: Object.freeze([
    reviewed('divergent-trilogy-count', 'estimate', 2,
      'How many novels make up the main Divergent trilogy?', 3,
      divergent,
      'HarperReach lists Divergent, Insurgent and Allegiant as books one, two and three of the Divergent trilogy.',
      { unit: 'novels', min: 0, max: 10, factualScope: 'The original trilogy, excluding companion and later series books' }),
    reviewed('color-purple-georgia-setting', 'boolean', 4,
      'The Color Purple is set in rural Georgia during segregation.', true,
      colorPurple,
      'The New Georgia Encyclopedia describes The Color Purple as set in rural Georgia during segregation.',
      { factualScope: 'Geographic setting of the novel' }),
    reviewed('american-novels-publication-order', 'order', 6,
      'Put these novels in order of first publication, earliest to latest.',
      ['The Great Gatsby', 'The Grapes of Wrath', 'The Catcher in the Rye', 'One Hundred Years of Solitude'],
      gatsby,
      'The Great Gatsby was published in 1925, The Grapes of Wrath in 1939, The Catcher in the Rye in 1951 and One Hundred Years of Solitude in 1967.',
      { sources: [gatsby, grapes, catcher, solitude], factualScope: 'Original first-publication years, not later editions or translations' }),
  ]),
});
