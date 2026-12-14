// Seventh source-checked Books & Stories true/false additions.
const reviewed = (id, difficulty, prompt, answer, source, evidence, factualScope) =>
  Object.freeze({
    id: `books14sevenf-${id}`,
    type: 'boolean',
    difficulty,
    prompt,
    answer,
    source,
    verifiedOn: '2026-12-14',
    status: 'verified',
    mayChange: false,
    evidence,
    factualScope,
  });

export const reviewedBooksSeventhFormatsDecember14 = Object.freeze({
  books: Object.freeze([
    reviewed('mowgli-raised-by-wolves', 4,
      'In The Jungle Book, Mowgli is raised by wolves.', true,
      'https://www.britannica.com/topic/The-Jungle-Book',
      'Britannica describes Mowgli as a human child raised by wolves in the jungle.',
      'Mowgli’s upbringing in The Jungle Book'),
    reviewed('mahabharata-traditional-vyasa', 6,
      'The Mahabharata is traditionally attributed to the sage Vyasa.', true,
      'https://www.getty.edu/cona/CONAIconographyRecord.aspx?iconid=901000895',
      'The Getty vocabularies record identifies Vyasa as the traditional author of the Mahabharata.',
      'Traditional attribution of the Mahabharata'),
    reviewed('ramayana-traditional-valmiki', 6,
      'The Ramayana is traditionally attributed to the poet Valmiki.', true,
      'https://www.britannica.com/topic/Ramayana',
      'Britannica identifies Valmiki as the traditional author of the Ramayana.',
      'Traditional attribution of the Ramayana'),
    reviewed('book-five-rings-musashi', 6,
      'The Book of Five Rings was written by Miyamoto Musashi.', true,
      'https://www.britannica.com/topic/Book-of-Five-Rings',
      'Britannica identifies Miyamoto Musashi as the author of The Book of Five Rings.',
      'Author of The Book of Five Rings'),
  ]),
});
