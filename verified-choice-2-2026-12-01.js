// Multiple-choice and true/false depth, pack 2 (1 December 2026).
// Books, technology, art, games, animals, space, language and maths, plus small
// top-ups for the sports and screen topics. Every record names the page that
// was opened on 1 December 2026 and what it says. The per-record date does not
// claim a review of the whole library; public/content-date.js is unchanged.
//
// status: 'verified' — checked against an official or authoritative page.
// status: 'derived'  — an original maths calculation; the working is recorded.
// Only verified multiple-choice rows join verifiedChoiceQuestions (and so Grid
// Gambit); derived rows reach the shared quiz bank through questions.js.
const record = (id, type, difficulty, prompt, answer, source, evidence, factualScope, extra = {}) =>
  Object.freeze({id, type, difficulty, prompt, answer, source, evidence, factualScope,
    verifiedOn: '2026-12-01', reviewedOn: '2026-12-01', status: 'verified', mayChange: false, ...extra});
const choice = (id, difficulty, prompt, answer, distractors, source, evidence, scope, extra) =>
  record(id, 'choice', difficulty, prompt, answer, source, evidence, scope,
    {distractors: Object.freeze(distractors), ...extra});
const truth = (id, difficulty, prompt, answer, source, evidence, scope, extra) =>
  record(id, 'boolean', difficulty, prompt, answer, source, evidence, scope, extra);
// Original calculations: no external fact, so no verification date.
const derived = (working, scope) => ({status: 'derived', verifiedOn: undefined, derivation: working, factualScope: scope});

const nobel = year => `https://www.nobelprize.org/prizes/literature/${year}/summary/`;
const nobelFacts = 'https://www.nobelprize.org/prizes/facts/nobel-prize-facts/';
const folger = play => `https://www.folger.edu/explore/shakespeares-works/${play}/`;
const folgerLife = 'https://www.folger.edu/explore/shakespeares-life/';

const books = [
  // Easy multiple choice
  choice('mc2-books-tiger-tea-girl', 2, 'In Judith Kerr’s The Tiger Who Came to Tea, what is the little girl called?',
    'Sophie', ['Lucy', 'Daisy', 'Emily'], 'https://www.harpercollins.co.uk/products/the-tiger-who-came-to-tea-judith-kerr',
    'HarperCollins: the doorbell rings just as Sophie and her mummy sit down to tea.', 'The original picture book'),
  choice('mc2-books-peter-rabbit-garden', 1, 'In The Tale of Peter Rabbit, whose vegetable garden does Peter sneak into?',
    'Mr McGregor’s', ['Mr Brown’s', 'Mr Bennet’s', 'Mr Fisher’s'],
    'https://www.penguin.co.uk/books/56346/the-tale-of-peter-rabbit-by-beatrix-potter/9780723247708',
    'Penguin: Peter loves the vegetables in Mr McGregor’s garden.', 'Beatrix Potter’s 1902 tale'),
  choice('mc2-books-elmer-animal', 1, 'What kind of animal is Elmer, David McKee’s colourful patchwork hero?',
    'An elephant', ['A giraffe', 'A zebra', 'A hippo'], 'https://www.andersenpress.co.uk/books/elmer/',
    'Andersen Press describes Elmer as the patchwork elephant created by David McKee.', 'Elmer picture books'),
  // Hard multiple choice
  choice('mc2-books-sartre-declined-1964', 5, 'Which writer declined the 1964 Nobel Prize in Literature?',
    'Jean-Paul Sartre', ['Albert Camus', 'André Malraux', 'Simone de Beauvoir'], nobelFacts,
    'NobelPrize.org: Sartre, awarded the 1964 prize, declined it because he declined all official honours.', '1964 literature prize'),
  choice('mc2-books-churchill-1953', 5, 'Which British prime minister won the 1953 Nobel Prize in Literature?',
    'Winston Churchill', ['Clement Attlee', 'Anthony Eden', 'Harold Macmillan'], nobel(1953),
    'NobelPrize.org: the 1953 prize was awarded to Sir Winston Leonard Spencer Churchill.', '1953 literature prize'),
  choice('mc2-books-tagore-1913', 6, 'Which Bengali poet, born in Calcutta, won the 1913 Nobel Prize in Literature?',
    'Rabindranath Tagore', ['Kazi Nazrul Islam', 'Sarojini Naidu', 'Bankim Chandra Chattopadhyay'],
    'https://www.nobelprize.org/prizes/literature/1913/tagore/facts/',
    'NobelPrize.org: the 1913 prize went to Rabindranath Tagore, born in Calcutta on 7 May 1861.', '1913 literature prize'),
  choice('mc2-books-pasternak-1958', 6, 'Which winner of the 1958 Nobel Prize in Literature was pressured by Soviet authorities into declining it?',
    'Boris Pasternak', ['Mikhail Sholokhov', 'Anna Akhmatova', 'Vladimir Nabokov'], nobelFacts,
    'NobelPrize.org: Pasternak, the 1958 laureate, first accepted and was then coerced by the Soviet authorities to decline.', '1958 literature prize'),
  choice('mc2-books-beckett-godot', 5, 'Which Dublin-born writer, who settled in Paris, wrote the play Waiting for Godot?',
    'Samuel Beckett', ['Brendan Behan', 'Seán O’Casey', 'J. M. Synge'],
    'https://www.nobelprize.org/prizes/literature/1969/beckett/facts/',
    'NobelPrize.org: Beckett was born near Dublin, settled in Paris in 1938, and his most famous work is Waiting for Godot.', 'Authorship of the play'),
  choice('mc2-books-neruda-1971', 5, 'Which Chilean poet won the 1971 Nobel Prize in Literature?',
    'Pablo Neruda', ['Octavio Paz', 'Jorge Luis Borges', 'César Vallejo'],
    'https://www.nobelprize.org/prizes/literature/1971/neruda/facts/',
    'NobelPrize.org: the 1971 laureate Pablo Neruda was born in Parral, Chile. Paz was Mexican, Borges Argentine and Vallejo Peruvian.', '1971 literature prize'),
  choice('mc2-books-gurnah-2021', 6, 'Which novelist, who grew up on the island of Zanzibar, won the 2021 Nobel Prize in Literature?',
    'Abdulrazak Gurnah', ['Ngũgĩ wa Thiong’o', 'Nuruddin Farah', 'Ben Okri'],
    'https://www.nobelprize.org/prizes/literature/2021/gurnah/facts/',
    'NobelPrize.org: Gurnah, the 2021 laureate, grew up on Zanzibar before settling in England.', '2021 literature prize'),
  choice('mc2-books-fosse-2023', 5, 'Which Norwegian writer won the 2023 Nobel Prize in Literature?',
    'Jon Fosse', ['Karl Ove Knausgård', 'Jo Nesbø', 'Per Petterson'], nobel(2023),
    'NobelPrize.org: the 2023 prize was awarded to Jon Fosse, born in Haugesund, Norway.', '2023 literature prize'),
  choice('mc2-books-han-kang-2024', 5, 'Which South Korean author won the 2024 Nobel Prize in Literature?',
    'Han Kang', ['Shin Kyung-sook', 'Hwang Sok-yong', 'Ko Un'], nobel(2024),
    'NobelPrize.org: the 2024 prize was awarded to Han Kang, born in Gwangju, South Korea.', '2024 literature prize'),
  choice('mc2-books-ishiguro-2017', 5, 'Which British novelist won the 2017 Nobel Prize in Literature?',
    'Kazuo Ishiguro', ['Ian McEwan', 'Julian Barnes', 'Salman Rushdie'], nobel(2017),
    'NobelPrize.org: the 2017 prize was awarded to Kazuo Ishiguro.', '2017 literature prize'),
  choice('mc2-books-winters-tale-bear', 5, 'Which Shakespeare play features Leontes, Hermione and a famous scene with a bear?',
    'The Winter’s Tale', ['The Tempest', 'Cymbeline', 'Pericles'], folger('the-winters-tale'),
    'The Folger’s Winter’s Tale page names Leontes and Hermione and discusses Antigonus and the famous bear scene.', 'Shakespeare’s play'),
  choice('mc2-books-twelfth-night-steward', 5, 'In Twelfth Night, what is the name of Countess Olivia’s pretentious steward?',
    'Malvolio', ['Feste', 'Orsino', 'Antonio'], folger('twelfth-night'),
    'The Folger: Olivia’s would-be suitors include her pretentious steward, Malvolio. Orsino is a duke, Feste a fool and Antonio a sea captain.', 'Shakespeare’s play'),
  choice('mc2-books-tempest-prospero-milan', 5, 'In The Tempest, Prospero was formerly the duke of which city?',
    'Milan', ['Venice', 'Verona', 'Florence'], folger('the-tempest'),
    'The Folger: Prospero is a former duke of Milan displaced by his brother Antonio.', 'Shakespeare’s play'),
  choice('mc2-books-bottom-trade', 5, 'In A Midsummer Night’s Dream, what is Bottom’s trade?',
    'Weaver', ['Carpenter', 'Tailor', 'Baker'], folger('a-midsummer-nights-dream'),
    'The Folger: Titania falls in love with a weaver named Bottom.', 'Shakespeare’s play; Quince is the carpenter and Starveling the tailor'),
  choice('mc2-books-two-noble-kinsmen-fletcher', 6, 'With which playwright did Shakespeare write The Two Noble Kinsmen?',
    'John Fletcher', ['Christopher Marlowe', 'Ben Jonson', 'Thomas Kyd'], folgerLife,
    'The Folger: Shakespeare wrote The Two Noble Kinsmen with his frequent collaborator John Fletcher, most likely in 1613.', 'Co-authorship of that play'),
  choice('mc2-books-shakespeare-father-trade', 6, 'What was the trade of William Shakespeare’s father, John?',
    'Leatherworker', ['Blacksmith', 'Stonemason', 'Carpenter'], folgerLife,
    'The Folger: John Shakespeare was a leatherworker who specialised in the soft white leather used for gloves.', 'John Shakespeare’s trade'),
  choice('mc2-books-shortest-tragedy', 5, 'Which is Shakespeare’s shortest tragedy?',
    'Macbeth', ['Hamlet', 'King Lear', 'Othello'], folger('macbeth'),
    'The Folger calls Macbeth Shakespeare’s shortest tragedy.', 'Shakespeare’s tragedies'),
  choice('mc2-books-shakespeare-only-son', 5, 'What was the name of William Shakespeare’s only son?',
    'Hamnet', ['Gilbert', 'Edmund', 'Richard'], folgerLife,
    'The Folger: Shakespeare’s only son, Hamnet, died in 1596 aged 11. Gilbert, Richard and Edmund were his brothers.', 'Shakespeare’s children'),
  // True/false
  truth('mc2-books-peter-rabbit-first-book', 2, 'The Tale of Peter Rabbit was Beatrix Potter’s first book.', true,
    'https://www.penguin.co.uk/books/56346/the-tale-of-peter-rabbit-by-beatrix-potter/9780723247708',
    'Penguin: “From her first book, The Tale of Peter Rabbit (1902)…”.', 'Beatrix Potter’s published books'),
  truth('mc2-books-caterpillar-collage', 2, 'The pictures in The Very Hungry Caterpillar are made with collage.', true,
    'https://www.penguin.co.uk/books/1094/the-very-hungry-caterpillar-by-eric-carle/9780241003008',
    'Penguin describes the book’s vivid and colourful collage illustrations.', 'Eric Carle’s original book'),
  truth('mc2-books-tiger-breakfast', 2, 'In The Tiger Who Came to Tea, the doorbell rings as Sophie and her mummy sit down to breakfast.', false,
    'https://www.harpercollins.co.uk/products/the-tiger-who-came-to-tea-judith-kerr',
    'HarperCollins: the doorbell rings just as they are sitting down to tea.', 'The original picture book'),
  truth('mc2-books-tempest-miranda', 4, 'In The Tempest, Prospero’s daughter is called Miranda.', true, folger('the-tempest'),
    'The Folger: on the island Prospero’s companions are his daughter Miranda, the spirit Ariel and Caliban.', 'Shakespeare’s play'),
  truth('mc2-books-bottom-pig-head', 3, 'In A Midsummer Night’s Dream, Bottom’s head is turned into a pig’s head.', false,
    folger('a-midsummer-nights-dream'), 'The Folger: Bottom’s head is temporarily transformed into that of a donkey.', 'Shakespeare’s play'),
  truth('mc2-books-macbeth-denmark', 3, 'Shakespeare’s Macbeth is set in Denmark.', false, folger('macbeth'),
    'The Folger: Shakespeare turned to Scottish history for Macbeth.', 'Setting of the play'),
  truth('mc2-books-beckett-rome', 5, 'Samuel Beckett settled permanently in Rome.', false,
    'https://www.nobelprize.org/prizes/literature/1969/beckett/facts/',
    'NobelPrize.org: Beckett settled permanently in Paris in 1938.', 'Beckett’s home from 1938'),
  truth('mc2-books-tagore-school', 6, 'Rabindranath Tagore founded a school at Shantiniketan.', true,
    'https://www.nobelprize.org/prizes/literature/1913/tagore/facts/',
    'NobelPrize.org: in 1901 Tagore founded an experimental school in Shantiniketan.', 'Tagore’s school, founded 1901'),
  truth('mc2-books-anne-hathaway-younger', 5, 'Shakespeare’s wife, Anne Hathaway, was younger than him when they married.', false, folgerLife,
    'The Folger: when they married in late 1582, Anne was 26 and William was 18.', 'Ages at the 1582 marriage'),
  truth('mc2-books-karlfeldt-posthumous', 6, 'Erik Axel Karlfeldt was awarded the 1931 Nobel Prize in Literature after his death.', true, nobelFacts,
    'NobelPrize.org: before 1974 the prize was awarded posthumously only twice, including to Karlfeldt (Literature 1931).', '1931 literature prize'),
  truth('mc2-books-susanna-john-hall', 6, 'Shakespeare’s daughter Susanna married a Stratford doctor, John Hall.', true, folgerLife,
    'The Folger: his older daughter Susanna later married a well-to-do Stratford doctor, John Hall.', 'Shakespeare’s family'),
  truth('mc2-books-fosse-danish', 5, 'Jon Fosse, the 2023 Nobel literature laureate, writes mainly in Danish.', false,
    'https://www.nobelprize.org/prizes/literature/2023/fosse/facts/',
    'NobelPrize.org: Fosse’s immense body of work is written in Nynorsk, a written form of Norwegian.', 'Fosse’s writing language'),
];

export const reviewedChoiceDepth2 = Object.freeze({books: Object.freeze(books)});
