// Source-reviewed estimate and ordering additions that deepen thin
// category/format/band cells from five to ten questions (depth batch 4,
// 1 December 2026). Each record names the page(s) checked, a short evidence
// note and its factual scope. These per-record review dates do not claim a new
// review of the whole library.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, factualScope, extra = {}) =>
  Object.freeze({id, type, difficulty, prompt, answer, source, evidence, factualScope,
    verifiedOn: '2026-12-01', reviewedOn: '2026-12-01', status: 'verified', mayChange: false, ...extra});
const number = (id, difficulty, prompt, answer, unit, min, max, source, evidence, scope, extra) =>
  reviewed(id, 'estimate', difficulty, prompt, answer, source, evidence, scope, {unit, min, max, ...extra});
const order = (id, difficulty, prompt, answer, source, evidence, scope, extra) =>
  reviewed(id, 'order', difficulty, prompt, Object.freeze(answer), source, evidence, scope, extra);

const edition = {mayChange: true, asOf: '2026-12-01'};
const derived = derivation => ({answerMethod: 'derived', derivation});
const wiki = title => `https://en.wikipedia.org/wiki/${title}`;

// Books
const nobelLiterature = ['https://www.nobelprize.org/prizes/lists/all-nobel-prizes-in-literature/',
  'https://api.nobelprize.org/2.1/nobelPrizes?nobelPrizeCategory=lit&limit=200'];
const childrensLaureate = [wiki('Waterstones_Children%27s_Laureate'), 'https://www.booktrust.org.uk/what-we-do/childrens-laureate/'];
const poetLaureate = wiki('Poet_Laureate_of_the_United_Kingdom');
const holmesCanon = wiki('Canon_of_Sherlock_Holmes');
const juliaDonaldson = wiki('Julia_Donaldson');
const dahlBibliography = wiki('Roald_Dahl_bibliography');
const hungryCaterpillar = wiki('The_Very_Hungry_Caterpillar');
const wizardOfOz = wiki('The_Wonderful_Wizard_of_Oz');
const chocolateFactory = wiki('Charlie_and_the_Chocolate_Factory');
const aliceWonderland = wiki('Alice%27s_Adventures_in_Wonderland');
const philosophersStone = wiki('Harry_Potter_and_the_Philosopher%27s_Stone');
const paddington = wiki('A_Bear_Called_Paddington');
const gruffalo = wiki('The_Gruffalo');

export const reviewedDepthFour = {
  books: [
    number('depth4-books-gruffalo-year', 2, 'In what year was Julia Donaldson’s picture book The Gruffalo first published?', 1999, 'year', 1970, 2020,
      gruffalo, 'The Gruffalo was first published in 1999 in Britain by Macmillan Children’s Books (23 March 1999).', 'First UK publication'),
    number('depth4-books-philosophers-stone-year', 2, 'In what year was Harry Potter and the Philosopher’s Stone first published in the UK?', 1997, 'year', 1980, 2010,
      philosophersStone, 'The book was first published in the United Kingdom on 26 June 1997 by Bloomsbury.', 'First UK edition; the 1998 US edition excluded'),
    number('depth4-books-oz-companions', 2, 'In The Wonderful Wizard of Oz, how many travelling companions does Dorothy gather on the road, not counting Toto?', 3, 'companions', 0, 10,
      wizardOfOz, 'Dorothy frees the Scarecrow, oils the Tin Woodman and meets the Cowardly Lion, and the three journey with her and Toto.', 'L. Frank Baum’s 1900 novel; Toto excluded'),
    number('depth4-books-quidditch-team', 2, 'In the Harry Potter books, how many players are on one Quidditch team?', 7, 'players', 1, 20,
      wiki('Quidditch_(Harry_Potter)'), 'Each team is made up of seven players: three Chasers, two Beaters, one Keeper and one Seeker.', 'One team on the pitch; reserves excluded'),
    number('depth4-books-matilda-year', 2, 'In what year was Roald Dahl’s Matilda first published?', 1988, 'year', 1950, 2010,
      [wiki('Matilda_(novel)'), dahlBibliography], 'Matilda is a 1988 children’s novel by Roald Dahl, published by Jonathan Cape.', 'First publication of the novel; films excluded'),
    number('depth4-books-paddington-year', 4, 'In what year was Michael Bond’s first Paddington book, A Bear Called Paddington, published?', 1958, 'year', 1920, 2000,
      paddington, 'A Bear Called Paddington was published on 13 October 1958.', 'First book in the series'),
    number('depth4-books-shakespeare-death-year', 3, 'In what year did William Shakespeare die?', 1616, 'year', 1500, 1700,
      wiki('William_Shakespeare'), 'Shakespeare died on 23 April 1616, at the age of 52.', 'Date of death'),
    number('depth4-books-holmes-novels', 3, 'How many novels about Sherlock Holmes did Arthur Conan Doyle write?', 4, 'novels', 0, 20,
      holmesCanon, 'The canon consists of the 56 short stories and four novels written by Arthur Conan Doyle.', 'Doyle’s canon; short stories and plays excluded'),
    number('depth4-books-nobel-literature-first', 4, 'In what year was the Nobel Prize in Literature first awarded?', 1901, 'year', 1850, 1950,
      nobelLiterature, 'NobelPrize.org says the prize has been awarded between 1901 and 2026; the first laureate was Sully Prudhomme in 1901.', 'First award year'),
    number('depth4-books-first-childrens-laureate', 4, 'In what year was the first UK Children’s Laureate appointed?', 1999, 'year', 1970, 2020,
      childrensLaureate, 'Quentin Blake was appointed the first UK Children’s Laureate in 1999, serving 1999–2001.', 'UK (Waterstones) Children’s Laureate'),
    number('depth4-books-johnson-dictionary-year', 6, 'In what year was Samuel Johnson’s A Dictionary of the English Language published?', 1755, 'year', 1650, 1850,
      wiki('A_Dictionary_of_the_English_Language'), 'It was published on 15 April 1755.', 'First edition'),
    number('depth4-books-canterbury-tales-count', 6, 'How many stories make up Geoffrey Chaucer’s The Canterbury Tales?', 24, 'stories', 5, 60,
      wiki('The_Canterbury_Tales'), 'The Canterbury Tales is an anthology of twenty-four stories written by Chaucer between 1387 and 1400.', 'The tales as usually counted; the General Prologue excluded'),
    number('depth4-books-holmes-short-stories', 6, 'How many Sherlock Holmes short stories did Arthur Conan Doyle write?', 56, 'short stories', 10, 120,
      holmesCanon, 'The canon consists of the 56 short stories and four novels written by Arthur Conan Doyle.', 'The traditional canon; novels excluded'),
    number('depth4-books-booker-first-year', 5, 'In what year was the Booker Prize for fiction first awarded?', 1969, 'year', 1900, 2010,
      wiki('Booker_Prize'), 'Wikipedia’s Booker Prize page gives the first award as 1969.', 'The Booker Prize, not the International Booker'),
    number('depth4-books-dickens-birth-year', 5, 'In what year was Charles Dickens born?', 1812, 'year', 1750, 1870,
      wiki('Charles_Dickens'), 'Charles Dickens was born on 7 February 1812.', 'Date of birth'),
    order('depth4-books-donaldson-books', 2, 'Order these Julia Donaldson picture books by first publication, earliest first.',
      ['The Gruffalo', 'Room on the Broom', 'Stick Man', 'Superworm'], juliaDonaldson,
      'Dates given: The Gruffalo 1999, Room on the Broom 2001, Stick Man 2008, Superworm 2012.', 'First UK publication'),
    order('depth4-books-caterpillar-fruit', 1, 'In The Very Hungry Caterpillar, order these fruits by how many of them the caterpillar eats, fewest first.',
      ['Apples', 'Pears', 'Strawberries', 'Oranges'], hungryCaterpillar,
      'He eats one apple on Monday, two pears on Tuesday, three plums on Wednesday, four strawberries on Thursday and five oranges on Friday.', 'Eric Carle’s 1969 picture book; plums left out'),
    order('depth4-books-oz-meetings', 2, 'In The Wonderful Wizard of Oz, put these characters in the order Dorothy first meets them.',
      ['The Scarecrow', 'The Tin Woodman', 'The Cowardly Lion', 'The Wizard'], wizardOfOz,
      'On the yellow brick road she frees the Scarecrow, oils the Tin Woodman and meets the Cowardly Lion; later each is called to see the Wizard in the Emerald City.', 'Baum’s 1900 novel, not the 1939 film'),
    order('depth4-books-wonka-tour', 2, 'In Charlie and the Chocolate Factory, put these children in the order they leave the factory tour, first to leave first.',
      ['Augustus Gloop', 'Violet Beauregarde', 'Veruca Salt', 'Mike Teavee'], chocolateFactory,
      'Augustus falls into the Chocolate River, Violet turns into a blueberry, Veruca goes down a rubbish chute and Mike is shrunk by television.', 'Roald Dahl’s 1964 novel'),
    order('depth4-books-childrens-favourites', 2, 'Order these much-loved picture and story books by first publication, earliest first.',
      ['A Bear Called Paddington', 'The Very Hungry Caterpillar', 'Harry Potter and the Philosopher’s Stone', 'The Gruffalo'], [paddington, hungryCaterpillar, philosophersStone, gruffalo],
      'Dates: 13 October 1958, 3 June 1969, 26 June 1997 and 23 March 1999.', 'First publication of each book'),
    order('depth4-books-alice-story', 3, 'Put these moments from Alice’s Adventures in Wonderland in story order.',
      ['Alice swims in a pool of her own tears', 'Alice meets a Caterpillar on a mushroom', 'Alice joins the Hatter’s tea party', 'Alice plays croquet with the Queen of Hearts'], aliceWonderland,
      'The plot summary runs from the pool of tears and the Caucus Race to the Caterpillar, the Duchess and Cheshire Cat, the tea party, then the Queen’s croquet game and the trial.', 'Lewis Carroll’s 1865 novel'),
    order('depth4-books-childrens-laureates', 4, 'Order these UK Children’s Laureates by when their term began, earliest first.',
      ['Quentin Blake', 'Michael Morpurgo', 'Julia Donaldson', 'Cressida Cowell'], childrensLaureate,
      'Terms: Blake 1999–2001, Morpurgo 2003–2005, Donaldson 2011–2013, Cowell 2019–2022.', 'Waterstones Children’s Laureate terms'),
    order('depth4-books-holmes-novels-order', 4, 'Order these Sherlock Holmes novels by first publication, earliest first.',
      ['A Study in Scarlet', 'The Sign of the Four', 'The Hound of the Baskervilles', 'The Valley of Fear'], holmesCanon,
      'The canon list gives 1887, 1890, 1901–1902 and 1914–1915.', 'First publication, including serialisation'),
    order('depth4-books-nobel-medium', 4, 'Order these writers by the year they won the Nobel Prize in Literature, earliest first.',
      ['Rudyard Kipling', 'George Bernard Shaw', 'Ernest Hemingway', 'Bob Dylan'], nobelLiterature,
      'The Nobel Prize list gives 1907, 1925, 1954 and 2016.', 'Prize year as listed by NobelPrize.org'),
    order('depth4-books-dahl-early-eighties', 4, 'Order these four Roald Dahl stories for children by first publication, earliest first.',
      ['The Twits', 'George’s Marvellous Medicine', 'The BFG', 'The Witches'], dahlBibliography,
      'The bibliography gives 1980, 1981, 1982 and 1983.', 'First publication of the children’s books'),
    order('depth4-books-poets-laureate', 5, 'Order these UK Poets Laureate by when they were appointed, earliest first.',
      ['William Wordsworth', 'Alfred, Lord Tennyson', 'John Betjeman', 'Carol Ann Duffy'], poetLaureate,
      'Appointments: 6 April 1843, 19 November 1850, 20 October 1972 and 1 May 2009.', 'Date of appointment as Poet Laureate'),
    order('depth4-books-hardy-novels', 6, 'Order these Thomas Hardy novels by first publication, earliest first.',
      ['Far from the Madding Crowd', 'The Return of the Native', 'Tess of the d’Urbervilles', 'Jude the Obscure'], wiki('Thomas_Hardy'),
      'Dates given: 1874, 1878, 1891 and 1895.', 'Publication year of each novel'),
    order('depth4-books-nobel-english-language', 6, 'Order these English-language writers by the year they won the Nobel Prize in Literature, earliest first.',
      ['T. S. Eliot', 'William Golding', 'Seamus Heaney', 'Harold Pinter'], nobelLiterature,
      'The Nobel Prize list gives 1948, 1983, 1995 and 2005.', 'Prize year as listed by NobelPrize.org'),
    order('depth4-books-nobel-women', 6, 'Order these women by the year they won the Nobel Prize in Literature, earliest first.',
      ['Selma Lagerlöf', 'Toni Morrison', 'Doris Lessing', 'Alice Munro'], nobelLiterature,
      'The Nobel Prize list gives 1909, 1993, 2007 and 2013.', 'Prize year as listed by NobelPrize.org'),
    order('depth4-books-later-childrens-laureates', 5, 'Which of these authors held the UK Children’s Laureate role first? Order them by term, earliest first.',
      ['Anne Fine', 'Jacqueline Wilson', 'Anthony Browne', 'Chris Riddell'], childrensLaureate,
      'Terms: Fine 2001–2003, Wilson 2005–2007, Browne 2009–2011, Riddell 2015–2017.', 'Waterstones Children’s Laureate terms'),
  ],
};
