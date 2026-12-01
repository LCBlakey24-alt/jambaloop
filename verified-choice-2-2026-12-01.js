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

const tnmocColossus = 'https://www.tnmoc.org/colossus';
const tnmocWitch = 'https://www.tnmoc.org/witch';
const siPrefixes = 'https://www.nist.gov/pml/owm/metric-si-prefixes';
const bombe = 'https://bletchleypark.org.uk/our-story/6-facts-about-the-bombe/';
const microprocessor = 'https://www.computerhistory.org/siliconengine/microprocessor-integrates-cpu-function-onto-a-single-chip/';
const transistor = 'https://www.computerhistory.org/siliconengine/invention-of-the-point-contact-transistor/';
const mouse = 'https://www.computerhistory.org/revolution/input-output/14/350';
const rocket = 'https://collection.sciencemuseumgroup.org.uk/objects/co26704/rocket-locomotive';
const physics = year => `https://www.nobelprize.org/prizes/physics/${year}/summary/`;

const technology = [
  // Medium multiple choice
  choice('mc2-tech-bombe-enigma', 4, 'Alan Turing designed the Bombe to help find the daily settings of which German cipher machine?',
    'Enigma', ['Lorenz', 'Typex', 'Hagelin'], bombe,
    'Bletchley Park: Turing developed the Bombe to help work out the settings of Enigma. Lorenz was attacked with Colossus; Typex was British.', 'Wartime purpose of the Bombe'),
  choice('mc2-tech-si-tera', 4, 'Which SI prefix means a million million, or 10 to the power 12?',
    'Tera', ['Giga', 'Peta', 'Exa'], siPrefixes, 'NIST’s table gives tera 10¹², giga 10⁹, peta 10¹⁵ and exa 10¹⁸.', 'SI decimal prefixes'),
  choice('mc2-tech-4004-company', 4, 'Which company made the 4004, a 1971 chip that put a computer’s central processor on a single chip?',
    'Intel', ['IBM', 'Motorola', 'Apple'], microprocessor,
    'The Computer History Museum describes the 4004 as Intel’s first integrated CPU, built in 1971.', 'Maker of the 4004'),
  choice('mc2-tech-nobel-2014-led-colour', 4, 'The 2014 Nobel Prize in Physics honoured the invention of efficient light-emitting diodes of which colour?',
    'Blue', ['Red', 'Green', 'Yellow'], physics(2014),
    'NobelPrize.org: Akasaki, Amano and Nakamura won “for the invention of efficient blue light-emitting diodes”.', '2014 physics prize'),
  // Hard multiple choice
  choice('mc2-tech-nobel-2009-ccd', 6, 'Willard Boyle and George Smith shared the 2009 Nobel Prize in Physics for inventing which imaging sensor?',
    'The CCD', ['The CMOS sensor', 'The LCD', 'The photodiode'], physics(2009),
    'NobelPrize.org: half the 2009 prize went to Boyle and Smith “for the invention of an imaging semiconductor circuit – the CCD sensor”.', '2009 physics prize'),
  choice('mc2-tech-nobel-2009-kao', 6, 'Charles Kao shared the 2009 Nobel Prize in Physics for work on which communications technology?',
    'Optical fibre', ['Mobile phone networks', 'Satellite television', 'Wi-Fi'], physics(2009),
    'NobelPrize.org: Kao’s half of the prize was for “the transmission of light in fibers for optical communication”.', '2009 physics prize'),
  choice('mc2-tech-nobel-2000-kilby', 5, 'Jack Kilby shared the 2000 Nobel Prize in Physics for his part in inventing what?',
    'The integrated circuit', ['The laser', 'The hard disk', 'The vacuum tube'], physics(2000),
    'NobelPrize.org: Kilby’s half of the 2000 prize was “for his part in the invention of the integrated circuit”.', '2000 physics prize'),
  choice('mc2-tech-transistor-lab', 5, 'At which American research laboratory was the first point-contact transistor demonstrated in 1947?',
    'Bell Labs', ['Xerox PARC', 'IBM Research', 'Los Alamos'], transistor,
    'The Computer History Museum: Bardeen and Brattain at Bell Labs achieved transistor action in December 1947. Xerox PARC opened in 1970.', 'The December 1947 point-contact device'),
  choice('mc2-tech-transistor-material', 6, 'The first point-contact transistor of 1947 was built on a slab of which material?',
    'Germanium', ['Silicon', 'Copper', 'Quartz'], transistor,
    'The Computer History Museum: Bardeen and Brattain pressed gold contacts on to a slab of high-purity germanium.', 'The December 1947 device, not later silicon transistors'),
  choice('mc2-tech-colossus-dollis-hill', 6, 'Where did Tommy Flowers design and build the Colossus computer?',
    'Dollis Hill', ['Harwell', 'Malvern', 'Cheltenham'], tnmocColossus,
    'The National Museum of Computing: Flowers spent eleven months building Colossus at the Post Office Research Station, Dollis Hill, before it went to Bletchley Park.', 'Construction of Colossus Mk 1'),
  choice('mc2-tech-colossus-input', 6, 'How was the enciphered text fed into the wartime Colossus computer?',
    'On paper tape', ['On punched cards', 'On magnetic tape', 'By keyboard'], tnmocColossus,
    'The National Museum of Computing: the cipher text was input via paper tape.', 'Wartime Colossus input'),
  choice('mc2-tech-colossus-count', 6, 'How many Colossus computers were helping the codebreakers by the end of the Second World War?',
    '10', ['2', '4', '12'], tnmocColossus,
    'The National Museum of Computing: by the end of the war 550 people were helped by the ten Colossus computers.', 'Machines in service at the end of the war'),
  choice('mc2-tech-colossus-rebuild-leader', 6, 'Who led the team that began rebuilding a working Colossus in 1992?',
    'Tony Sale', ['Tommy Flowers', 'Max Newman', 'Alan Turing'], tnmocColossus,
    'The National Museum of Computing: in 1992 Tony Sale and his team began rebuilding a working Colossus.', 'The Colossus rebuild'),
  choice('mc2-tech-witch-oldest-working', 6, 'As of 2026, which machine is recognised as the world’s oldest original working digital computer?',
    'The Harwell Dekatron', ['Colossus', 'EDSAC', 'The Manchester Baby'], tnmocWitch,
    'The National Museum of Computing: Guinness World Records recognised the restored Harwell Dekatron (WITCH) in 2013. Colossus and EDSAC at TNMOC are rebuilds and the Baby is a replica.',
    'Original, not rebuilt or replica, machines; checked 1 December 2026', {mayChange: true, asOf: '2026-12-01'}),
  choice('mc2-tech-4004-bits', 5, 'Intel’s 4004 central processor of 1971 worked on numbers of how many bits at a time?',
    '4', ['8', '16', '32'], microprocessor,
    'The Computer History Museum calls the 4004 a 4-bit device; the later 8008 was 8-bit.', 'The 1971 Intel 4004'),
  choice('mc2-tech-si-peta', 5, 'Which SI prefix means 10 to the power 15?',
    'Peta', ['Tera', 'Exa', 'Zetta'], siPrefixes, 'NIST’s table gives peta 10¹⁵, tera 10¹², exa 10¹⁸ and zetta 10²¹.', 'SI decimal prefixes'),
  choice('mc2-tech-bombe-wrens', 6, 'Which wartime service’s women operated hundreds of Bombe machines?',
    'The Wrens', ['The WAAF', 'The ATS', 'The Land Army'], bombe,
    'Bletchley Park: hundreds of the Bombes were operated by Wrens of the Women’s Royal Naval Service.', 'Bombe operators'),
  choice('mc2-tech-rocket-railway', 5, 'Stephenson’s Rocket won the 1829 Rainhill trials to power which railway?',
    'Liverpool & Manchester', ['Stockton & Darlington', 'London & Birmingham', 'Great Western'], rocket,
    'Science Museum Group: Rocket won the Rainhill locomotive trials of 1829 for the Liverpool & Manchester Railway.', 'The 1829 trials'),
  choice('mc2-tech-mouse-engelbart', 5, 'Who reportedly conceived the computer mouse during a conference lecture in 1961?',
    'Douglas Engelbart', ['Alan Kay', 'Ted Hoff', 'Bill Gates'], mouse,
    'The Computer History Museum: Doug Engelbart reportedly conceived the mouse in 1961 and his first design followed in 1963.', 'The Engelbart mouse'),
  choice('mc2-tech-mouse-telefunken', 6, 'Which German company separately invented a rolling-ball computer mouse, first described in 1968?',
    'Telefunken', ['Siemens', 'Bosch', 'Grundig'], mouse,
    'The Computer History Museum: engineers at Telefunken invented a ball mouse in the mid-1960s, first described in 1968.', 'The Telefunken ball mouse'),
  // True/false
  truth('mc2-tech-rocket-steam', 1, 'Stephenson’s Rocket was a steam locomotive.', true, rocket,
    'Science Museum Group catalogues Rocket as a steam locomotive.', 'The 1829 locomotive'),
  truth('mc2-tech-kilowatt-megawatt', 2, 'A kilowatt is more power than a megawatt.', false, siPrefixes,
    'NIST: kilo means 1,000 and mega 1,000,000, so a megawatt is a thousand kilowatts.', 'SI prefixes'),
  truth('mc2-tech-kilo-thousand', 2, 'The prefix kilo means one thousand.', true, siPrefixes,
    'NIST: kilo means 1,000.', 'SI prefixes'),
  truth('mc2-tech-rocket-1820s', 3, 'Stephenson’s Rocket was built in the 1820s.', true, rocket,
    'Science Museum Group dates Rocket to 1829.', 'The original locomotive'),
  truth('mc2-tech-nano-millionth', 4, 'The prefix nano means one millionth.', false, siPrefixes,
    'NIST: nano is 10⁻⁹, one billionth; micro is one millionth.', 'SI prefixes'),
  truth('mc2-tech-enigma-daily-settings', 4, 'German Enigma machines typically changed their settings every 24 hours.', true, bombe,
    'Bletchley Park: Enigma machines typically changed settings every 24 hours.', 'Wartime Enigma practice'),
  truth('mc2-tech-mouse-one-button', 3, 'The first Engelbart mouse prototype had room for only one button.', true, mouse,
    'The Computer History Museum: Bill English’s first prototype had space for only one button.', 'The first prototype'),
  truth('mc2-tech-engelbart-ball', 5, 'Doug Engelbart’s first mouse design rolled on a ball underneath.', false, mouse,
    'The Computer History Museum: his 1963 design used rolling wheels; the ball came from Telefunken’s version.', 'Engelbart’s 1963 design'),
  truth('mc2-tech-colossus-declassified-1975', 6, 'The first information about Colossus was declassified in 1975.', true, tnmocColossus,
    'The National Museum of Computing: not until 1975, when the first information was declassified, could the story be told.', 'Declassification'),
  truth('mc2-tech-colossus-cipher-challenge', 6, 'In the 2007 Cipher Challenge, the rebuilt Colossus cracked the code faster than every rival.', false, tnmocColossus,
    'The National Museum of Computing: Colossus took 3.5 hours but was beaten by Joachim Schueth’s PC software in 46 seconds.', 'The 2007 Colossus Cipher Challenge'),
  truth('mc2-tech-nobel-1956-transistor', 5, 'Shockley, Bardeen and Brattain shared the 1956 Nobel Prize in Physics for work on the transistor.', true, physics(1956),
    'NobelPrize.org: the 1956 prize went jointly to them “for their researches on semiconductors and their discovery of the transistor effect”.', '1956 physics prize'),
  truth('mc2-tech-8008-eight-bit', 6, 'Intel’s 8008, announced in 1972, was an 8-bit device.', true, microprocessor,
    'The Computer History Museum: Faggin supervised the design of the 8-bit 8008 device announced in 1972.', 'The Intel 8008'),
  truth('mc2-tech-rocket-glasgow', 5, 'Stephenson’s Rocket was built in Glasgow.', false, rocket,
    'Science Museum Group: Rocket was made by Robert Stephenson & Co., Newcastle upon Tyne.', 'Place of manufacture'),
];

// NEXT-TOPIC

const packs = {books, technology};
export const reviewedChoiceDepth2 = Object.freeze(Object.fromEntries(
  Object.entries(packs).map(([topic, entries]) => [topic, Object.freeze(entries)])));
