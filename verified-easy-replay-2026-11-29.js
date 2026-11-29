// A bounded, source-reviewed Easy edition. IDs describe facts, not their wording.
// The whole-library factsCheckedOn stamp is intentionally independent of this pack.
const jenga = 'https://www.jenga.com/about.php';
const uno = 'https://service.mattel.com/instruction_sheets/CGJ06-Eng.PDF';
const othello = 'https://www.worldothello.org/about/about-othello/othello-rules/official-rules/english';
const monopoly = 'https://www.hasbro.com/common/instruct/monins.pdf';
const connectFour = 'https://instructions.hasbro.com/en-gb/instruction/the-classic-game-of-connect-4';
const goodFood = slug => 'https://www.bbcgoodfood.com/recipes/' + slug;

const general = [
  {
    id: 'union-flag-combined-crosses', type: 'estimate', difficulty: 2,
    prompt: 'How many different saints’ crosses are combined in the UK’s Union Flag?',
    answer: 3, unit: 'crosses', min: 0, max: 10,
    source: 'https://www.royal.uk/union-jack',
    evidence: 'The Royal Household identifies three heraldic crosses in the Union Flag: those of St George, St Andrew and St Patrick.',
  },
  {
    id: 'uk-fifty-pence-sides', type: 'estimate', difficulty: 1,
    prompt: 'How many sides does a UK 50p coin have?',
    answer: 7, unit: 'sides', min: 0, max: 20,
    source: 'https://www.royalmint.com/discover/the-50-year-anniversary-of-the-50-pence-piece/the-science-behind-the-shape-of-the-50p/',
    evidence: 'The Royal Mint explains the seven-sided curved shape chosen for the fifty-pence coin.',
  },
  {
    id: 'london-eye-original-pods', type: 'estimate', difficulty: 2,
    prompt: 'How many passenger pods were built into the London Eye when it opened in 2000?',
    answer: 32, unit: 'pods', min: 0, max: 70,
    source: 'https://www.londoneye.com/about-us/history/',
    evidence: 'The operator describes the original wheel with thirty-two enclosed passenger capsules; the prompt fixes the opening design.',
  },
  {
    id: 'elizabeth-tower-clock-dials', type: 'estimate', difficulty: 1,
    prompt: 'How many clock faces are on Elizabeth Tower, the tower containing Big Ben?',
    answer: 4, unit: 'clock faces', min: 0, max: 12,
    source: 'https://www.parliament.uk/about/living-heritage/building/palace/big-ben/facts-figures/',
    evidence: 'Parliament lists four dials on the Great Clock, one facing each direction around the tower.',
  },
  {
    id: 'statue-liberty-crown-rays', type: 'estimate', difficulty: 2,
    prompt: 'How many rays stick out from the Statue of Liberty’s crown?',
    answer: 7, unit: 'rays', min: 0, max: 20,
    source: 'https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm',
    evidence: 'The National Park Service identifies seven rays in the crown of the statue.',
  },
];

const animals = [
  {
    id: 'adult-dragonfly-wings', type: 'estimate', difficulty: 1,
    prompt: 'How many wings does an adult dragonfly have?',
    answer: 4, unit: 'wings', min: 0, max: 12,
    source: 'https://www.nhm.ac.uk/discover/dragonflies-the-ultimate-hunters.html',
    evidence: 'The Natural History Museum describes dragonflies controlling their four wings independently.',
  },
  {
    id: 'garden-snail-tentacles', type: 'estimate', difficulty: 2,
    prompt: 'How many tentacles does a typical garden snail have on its head?',
    answer: 4, unit: 'tentacles', min: 0, max: 12,
    source: 'https://www.rhs.org.uk/biodiversity/slugs-and-snails',
    evidence: 'The RHS describes two pairs of tentacles, with eyes at the ends of the longer pair.',
  },
  {
    id: 'ostrich-toes-one-foot', type: 'estimate', difficulty: 2,
    prompt: 'How many toes does an ostrich have on each foot?',
    answer: 2, unit: 'toes per foot', min: 0, max: 8,
    source: 'https://sdzwildlifeexplorers.org/animals/ostrich',
    evidence: 'San Diego Zoo identifies the ostrich as having two toes on each foot.',
  },
  {
    id: 'cow-stomach-compartments', type: 'estimate', difficulty: 2,
    prompt: 'A cow has one stomach divided into how many compartments?',
    answer: 4, unit: 'compartments', min: 0, max: 12,
    source: 'https://www.fda.gov/animal-veterinary/animal-health-literacy/how-cows-eat-grass',
    evidence: 'The FDA explains that a cow has one stomach with four compartments, rather than four separate stomachs.',
  },
  {
    id: 'emperor-penguin-single-egg', type: 'estimate', difficulty: 2,
    prompt: 'How many eggs does a female emperor penguin normally lay in one breeding season?',
    answer: 1, unit: 'egg', min: 0, max: 8,
    source: 'https://www.bas.ac.uk/about/education-and-schools/antarctic-wildlife/',
    evidence: 'The British Antarctic Survey describes the female emperor penguin laying a single egg for the male to incubate.',
  },
  {
    id: 'african-elephant-trunk-tips', type: 'estimate', difficulty: 2,
    prompt: 'How many finger-like tips does an African elephant have at the end of its trunk?',
    answer: 2, unit: 'tips', min: 0, max: 8,
    source: 'https://sdzwildlifeexplorers.org/animals/african-elephant',
    evidence: 'San Diego Zoo distinguishes the two finger-like trunk tips of African elephants from the single tip of Asian elephants.',
  },
  {
    id: 'common-starfish-normal-arms', type: 'estimate', difficulty: 1,
    prompt: 'How many arms does the common starfish found around Britain normally have?',
    answer: 5, unit: 'arms', min: 0, max: 15,
    source: 'https://www.marlin.ac.uk/species/detail/1194/common_starfish_asterias_rubens',
    evidence: 'The Marine Life Information Network gives five arms for Asterias rubens, while acknowledging rare exceptions.',
  },
  {
    id: 'spider-main-body-sections', type: 'estimate', difficulty: 2,
    prompt: 'How many main sections make up a spider’s body, excluding its legs?',
    answer: 2, unit: 'body sections', min: 0, max: 8,
    source: 'https://australian.museum/learn/animals/spiders/',
    evidence: 'The Australian Museum identifies two main body sections: the fused head-and-thorax region and the abdomen.',
  },
];

const space = [
  {
    id: 'solar-system-star-count', type: 'estimate', difficulty: 1,
    prompt: 'How many stars are in our Solar System?',
    answer: 1, unit: 'star', min: 0, max: 10,
    source: 'https://science.nasa.gov/sun/facts/',
    evidence: 'NASA identifies the Sun as the only star in our Solar System.',
  },
  {
    id: 'moon-main-phases-count', type: 'estimate', difficulty: 2,
    prompt: 'How many main phases are named in a standard cycle of the Moon, from new Moon back to new Moon?',
    answer: 8, unit: 'phases', min: 0, max: 20,
    source: 'https://science.nasa.gov/moon/moon-phases/',
    evidence: 'NASA divides a lunar cycle into eight main phases; the repeated new Moon at the next cycle is not an extra phase.',
  },
  {
    id: 'apollo-11-launch-crew-count', type: 'estimate', difficulty: 2,
    prompt: 'How many astronauts launched from Earth aboard Apollo 11 in 1969?',
    answer: 3, unit: 'astronauts', min: 0, max: 12,
    source: 'https://www.nasa.gov/mission/apollo-11/',
    evidence: 'NASA lists Armstrong, Aldrin and Collins as the Apollo 11 crew; the prompt asks about launch, not the two-person landing.',
  },
  {
    id: 'perseverance-rover-wheels', type: 'estimate', difficulty: 2,
    prompt: 'How many wheels were fitted to NASA’s Perseverance Mars rover?',
    answer: 6, unit: 'wheels', min: 0, max: 16,
    source: 'https://science.nasa.gov/mission/mars-2020-perseverance/rover-components/',
    evidence: 'NASA describes Perseverance as having six wheels, with a separate motor driving each wheel.',
  },
  {
    id: 'orion-belt-visible-points', type: 'estimate', difficulty: 1,
    prompt: 'How many bright points make up the familiar straight-line pattern of Orion’s Belt?',
    answer: 3, unit: 'bright points', min: 0, max: 12,
    source: 'https://science.nasa.gov/asset/hubble/orion-constellation/',
    evidence: 'NASA identifies the three bright stars marking the belt; the wording counts the visible pattern, not stars within multiple systems.',
  },
  {
    id: 'big-dipper-main-pattern-count', type: 'estimate', difficulty: 2,
    prompt: 'How many bright stars form the main pattern of the Big Dipper, also called the Plough?',
    answer: 7, unit: 'stars in the pattern', min: 0, max: 20,
    source: 'https://www.jpl.nasa.gov/news/nasas-juno-spacecraft-images-big-dipper/',
    evidence: 'JPL describes the seven-star pattern of the Big Dipper; the question does not count unresolved companion stars.',
  },
  {
    id: 'voyager-1977-probe-count', type: 'estimate', difficulty: 2,
    prompt: 'How many Voyager probes did NASA launch in 1977?',
    answer: 2, unit: 'probes', min: 0, max: 10,
    source: 'https://science.nasa.gov/mission/voyager/fact-sheet/',
    evidence: 'NASA dates the launches of the two probes, Voyager 1 and Voyager 2, to the summer of 1977.',
  },
  {
    id: 'apollo-lunar-module-landing-crew', type: 'estimate', difficulty: 2,
    prompt: 'On an Apollo Moon landing, how many astronauts rode the lunar module down to the surface?',
    answer: 2, unit: 'astronauts', min: 0, max: 8,
    source: 'https://www.nasa.gov/the-apollo-program/',
    evidence: 'NASA describes the lunar module carrying two astronauts from lunar orbit to the surface while a third remained in the command module.',
  },
];

const music = [
  {
    id: 'standard-trumpet-valves', type: 'estimate', difficulty: 2,
    prompt: 'How many valves does a standard modern trumpet have?',
    answer: 3, unit: 'valves', min: 0, max: 10,
    source: 'https://www.yamaha.com/en/musical_instrument_guide/trumpet/mechanism/mechanism002.html',
    evidence: 'Yamaha explains how the standard trumpet’s three valves alter the tube length.',
  },
  {
    id: 'modern-grand-piano-pedals', type: 'estimate', difficulty: 2,
    prompt: 'How many pedals does a standard modern grand piano have?',
    answer: 3, unit: 'pedals', min: 0, max: 10,
    source: 'https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/',
    evidence: 'Yamaha describes the three pedals of a modern grand piano: sustain, sostenuto and soft.',
  },
  {
    id: 'recorder-finger-thumb-hole-positions', type: 'estimate', difficulty: 2,
    prompt: 'How many finger and thumb hole positions does a standard recorder have, counting each paired hole as one?',
    answer: 8, unit: 'hole positions', min: 0, max: 20,
    source: 'https://www.yamaha.com/en/about/experience/innovation-road/information/2023/00045/',
    evidence: 'Yamaha gives eight tone holes. The prompt counts a paired lower hole as one finger position and includes the rear thumb hole.',
  },
  {
    id: 'standard-diatonic-harmonica-holes', type: 'estimate', difficulty: 2,
    prompt: 'How many holes do you blow into on a standard diatonic blues harmonica?',
    answer: 10, unit: 'holes', min: 0, max: 30,
    source: 'https://www.hohnershop.com/10-hole-diatonic-reeds/',
    evidence: 'Hohner’s standard diatonic tuning tables show ten numbered holes, for familiar models including the Marine Band and Special 20.',
  },
  {
    id: 'standard-soprano-ukulele-strings', type: 'estimate', difficulty: 1,
    prompt: 'How many strings does a standard soprano ukulele have?',
    answer: 4, unit: 'strings', min: 0, max: 12,
    source: 'https://www.fender.com/articles/setup/how-to-tune-a-ukulele',
    evidence: 'Fender describes the four strings and their usual G, C, E and A tuning.',
  },
  {
    id: 'traditional-bongo-drum-count', type: 'estimate', difficulty: 1,
    prompt: 'How many drums are joined together in a traditional set of bongos?',
    answer: 2, unit: 'drums', min: 0, max: 8,
    source: 'https://www.lpmusic.com/drums/bongos/',
    evidence: 'Percussion manufacturer LP describes traditional bongos as a pair of drums played together.',
  },
  {
    id: 'english-musical-note-letters-count', type: 'estimate', difficulty: 1,
    prompt: 'How many different letter names are used for musical notes in English, before the sequence repeats?',
    answer: 7, unit: 'letter names', min: 0, max: 20,
    source: 'https://www.open.edu/openlearn/history-the-arts/introduction-music-theory-2-pitch-and-notation/content-section-1.1',
    evidence: 'The Open University lists the repeating letter-name sequence A through G. Sharps and flats modify those names.',
  },
  {
    id: 'musical-trio-performer-count', type: 'estimate', difficulty: 1,
    prompt: 'How many performers make up a musical trio?',
    answer: 3, unit: 'performers', min: 0, max: 10,
    source: 'https://dictionary.cambridge.org/dictionary/english/trio?topic=groups-of-musicians',
    evidence: 'Cambridge defines a musical trio as a group of three musicians or singers.',
  },
];

const games = [
  {
    id: 'classic-jenga-block-count', type: 'estimate', difficulty: 2,
    prompt: 'How many wooden blocks come in a classic Jenga tower?',
    answer: 54, unit: 'blocks', min: 0, max: 120,
    source: jenga, evidence: 'The official Jenga site specifies fifty-four wooden blocks in the classic game.',
  },
  {
    id: 'classic-connect-four-grid-spaces', type: 'estimate', difficulty: 2,
    prompt: 'How many disc spaces are in the classic Connect 4 grid?',
    answer: 42, unit: 'spaces', min: 0, max: 100,
    source: 'https://assets-us-01.kc-usercontent.com/500e0a65-283d-00ef-33b2-7f1f20488fe2/c631403a-bb13-4738-b65d-4ad223897033/a94d90e30742abebf24d8018db04be2f.pdf',
    evidence: 'Hasbro’s classic rules illustrate seven columns by six rows, giving forty-two spaces.',
  },
  {
    id: 'english-draughts-starting-men-per-player', type: 'estimate', difficulty: 2,
    prompt: 'In standard English draughts, how many pieces does each player start with?',
    answer: 12, unit: 'pieces per player', min: 0, max: 30,
    source: 'https://wcdf.net/rules/rules_of_checkers_english.pdf',
    evidence: 'The World Checkers/Draughts Federation specifies twelve pieces per player in the opening position.',
  },
  {
    id: 'othello-initial-board-disc-count', type: 'estimate', difficulty: 2,
    prompt: 'How many discs are already on the board at the start of standard Othello?',
    answer: 4, unit: 'discs', min: 0, max: 16,
    source: othello, evidence: 'The official starting position has two black discs and two white discs in the central squares.',
  },
  {
    id: 'scrabble-seven-tile-bonus', type: 'estimate', difficulty: 2,
    prompt: 'In standard Scrabble, how many bonus points do you earn for playing all seven tiles in one turn?',
    answer: 50, unit: 'bonus points', min: 0, max: 150,
    source: 'https://instructions.hasbro.com/en-gb/instruction/scrabble-game',
    evidence: 'Hasbro awards a fifty-point bonus for using all seven rack tiles in one turn, on top of the word score.',
  },
  {
    id: 'classic-monopoly-ordinary-dice-count', type: 'estimate', difficulty: 1,
    prompt: 'In classic Monopoly, how many dice do you roll for an ordinary turn without a Speed Die?',
    answer: 2, unit: 'dice', min: 0, max: 8,
    source: 'https://instructions.hasbro.com/en-gb/instruction/monopoly-game',
    evidence: 'The classic set supplies two ordinary dice. The prompt excludes editions played with an extra Speed Die.',
  },
  {
    id: 'basic-uno-opening-hand-size', type: 'estimate', difficulty: 1,
    prompt: 'Under the basic UNO rules, how many cards are dealt to each player at the start?',
    answer: 7, unit: 'cards per player', min: 0, max: 20,
    source: uno, evidence: 'Mattel’s setup instructions tell the dealer to give each player seven cards.',
  },
  {
    id: 'classic-risk-continent-count', type: 'estimate', difficulty: 2,
    prompt: 'How many continents are shown on the classic Risk world-conquest board?',
    answer: 6, unit: 'continents', min: 0, max: 15,
    source: 'https://www.hasbro.com/common/instruct/Risk_World_Conquest_Game.pdf',
    evidence: 'Hasbro divides the classic Risk board into six continents; Antarctica is absent.',
  },
];

general.push(
  {
    id: 'uk-traffic-light-cycle', type: 'order', difficulty: 1,
    prompt: 'Put a normal UK traffic-light cycle in order, starting with red on its own.',
    answer: ['Red', 'Red and amber', 'Green', 'Amber'],
    source: 'https://www.gov.uk/government/publications/know-your-traffic-signs/traffic-signals',
    evidence: 'The Department for Transport gives red, red with amber, green, then amber before the cycle returns to red.',
  },
  {
    id: 'uk-seasons-from-spring', type: 'order', difficulty: 1,
    prompt: 'Put the UK’s four seasons in order, starting with spring.',
    answer: ['Spring', 'Summer', 'Autumn', 'Winter'],
    source: 'https://weather.metoffice.gov.uk/learn-about/met-office-for-schools/other-content/other-resources/our-seasons',
    evidence: 'The Met Office describes the annual UK sequence of spring, summer, autumn and winter; the starting point fixes the cycle.',
  },
  {
    id: 'weekdays-within-monday-week', type: 'order', difficulty: 1,
    prompt: 'Put these days in order within a week that starts on Monday.',
    answer: ['Monday', 'Wednesday', 'Thursday', 'Friday'],
    source: 'https://learnenglishkids.britishcouncil.org/grammar-vocabulary/grammar-chants/nine-oclock-monday',
    evidence: 'The British Council’s school-week activity follows the weekdays from Monday to Friday. Tuesday is simply omitted from this subset.',
  },
  {
    id: 'same-day-clock-times', type: 'order', difficulty: 1,
    prompt: 'Put these times in order from earliest to latest on the same day.',
    answer: ['6 am', 'Noon', '6 pm', '11 pm'],
    source: 'https://downloads.bbc.co.uk/skillswise/maths/ma25time/factsheet/ma25time-l1-f-12-and-24-hour-times.pdf',
    evidence: 'The BBC teaching table maps these times to 06:00, 12:00, 18:00 and 23:00 respectively.',
  },
  {
    id: 'human-life-stages', type: 'order', difficulty: 1,
    prompt: 'Put these stages of a typical human life in order.',
    answer: ['Newborn baby', 'Toddler', 'Primary-school child', 'Adult'],
    source: 'https://service-manual.nhs.uk/content/inclusive-content/age',
    evidence: 'The NHS vocabulary distinguishes babies, toddlers, children and adults in increasing age order; teenage/adult overlap is avoided.',
  },
  {
    id: 'uk-coins-face-values', type: 'order', difficulty: 1,
    prompt: 'Put these UK coins in order of face value, lowest first.',
    answer: ['5p', '20p', '50p', '£1'],
    source: 'https://www.royalmint.com/globalassets/kids/activity-page/trm-kids_maths_2020_final.pdf',
    evidence: 'The Royal Mint teaching sheet identifies the denominations. Comparing their face values in pence gives 5, 20, 50 and 100.',
  },
  {
    id: 'posted-letter-journey', type: 'order', difficulty: 1,
    prompt: 'Put these stages of sending a paper letter in order.',
    answer: ['Write the letter', 'Seal it in its envelope', 'Post the envelope', 'Recipient opens it'],
    source: 'https://www.postoffice.co.uk/mail/how-to-send-letter',
    evidence: 'The Post Office guide puts preparation of the letter and envelope before posting. Opening by the recipient follows delivery; intervening postage steps are omitted.',
  },
  {
    id: 'recycled-paper-to-newspaper', type: 'order', difficulty: 2,
    prompt: 'Order these stages as used paper is recycled into a new newspaper.',
    answer: ['Collect the used paper', 'Turn the paper into pulp', 'Press and dry new paper', 'Print the newspaper'],
    source: 'https://www.hants.gov.uk/wasteandrecycling/recycleforhampshire/whathappenstorecycling/recycledpaper',
    evidence: 'Hampshire’s recycling service describes collection, washing and pulping, pressing and drying, then printing newspapers on the resulting paper.',
  },
);

const food = [
  {
    id: 'thin-pancake-cooking-sequence', type: 'order', difficulty: 1,
    prompt: 'Put these steps for cooking a thin pancake in order.',
    answer: ['Mix the batter', 'Pour batter into the hot pan', 'Turn to cook the other side', 'Serve the cooked pancake'],
    source: goodFood('easy-pancakes'),
    evidence: 'Good Food’s tested recipe mixes a batter, pours it into a heated pan, cooks both sides, then serves the pancakes.',
  },
  {
    id: 'yeast-loaf-main-stages', type: 'order', difficulty: 2,
    prompt: 'Order these selected stages of making a basic kneaded yeast loaf.',
    answer: ['Mix the dough ingredients', 'Knead the dough', 'Let it rise for the first time', 'Bake the loaf'],
    source: goodFood('easy-white-bread'),
    evidence: 'The recipe mixes, kneads and gives the dough its first rise before shaping, a second rise and baking. The selected steps preserve that order.',
  },
  {
    id: 'roast-potato-preparation-sequence', type: 'order', difficulty: 2,
    prompt: 'Put these steps for making parboiled roast potatoes in order.',
    answer: ['Peel and cut the potatoes', 'Part-boil them in water', 'Drain and roughen the edges', 'Roast in the oven'],
    source: goodFood('ultimate-roast-potatoes'),
    evidence: 'The recipe cuts peeled potatoes, briefly boils them, drains and roughens them, then roasts them in hot fat.',
  },
  {
    id: 'poached-egg-water-sequence', type: 'order', difficulty: 2,
    prompt: 'Order these steps for poaching an egg in simmering water.',
    answer: ['Crack the egg into a cup', 'Slide the egg into the water', 'Cook until the white sets', 'Lift out with a slotted spoon'],
    source: goodFood('poached-eggs'),
    evidence: 'The recipe cracks an egg into a small bowl, transfers it to simmering water, cooks it and removes it with a slotted spoon.',
  },
  {
    id: 'cooked-strawberry-jam-sequence', type: 'order', difficulty: 2,
    prompt: 'Put these stages of making cooked strawberry jam in order.',
    answer: ['Prepare the strawberries', 'Dissolve the sugar with the fruit', 'Boil to the setting point', 'Ladle the jam into jars'],
    source: goodFood('strawberry-jam'),
    evidence: 'The recipe prepares the berries and dissolves the sugar before hard boiling to a set, then fills warm jars. This is an ordering question, not a complete preserving method.',
  },
  {
    id: 'french-meringue-baking-sequence', type: 'order', difficulty: 2,
    prompt: 'Order these main steps for making simple baked French meringues.',
    answer: ['Whisk the egg whites', 'Beat sugar into the whites', 'Shape mounds on a tray', 'Bake the meringues'],
    source: goodFood('ultimate-meringue'),
    evidence: 'The recipe first beats the whites, adds sugar, shapes the mixture on baking sheets and then bakes it. Other preparation steps are omitted.',
  },
  {
    id: 'cream-to-churned-butter-sequence', type: 'order', difficulty: 2,
    prompt: 'Order these stages of making butter with a hand churn.',
    answer: ['Pour cream into the churn', 'Churn until butter separates', 'Strain off the buttermilk', 'Shape the finished butter'],
    source: 'https://churncraft.com/pages/how-to-make-butter',
    evidence: 'The churn maker instructs users to add cream, churn until butter forms, strain off liquid, then rinse and shape the butter.',
  },
  {
    id: 'cheddar-cheesemaking-main-stages', type: 'order', difficulty: 2,
    prompt: 'Order these main stages of making a matured cheddar cheese.',
    answer: ['Set milk into curds', 'Cut the curds', 'Press curds into moulds', 'Mature the cheese'],
    source: 'https://www.grahamsfamilydairy.com/news-events/blog/how-is-cheese-made/',
    evidence: 'The dairy’s account forms curds, cuts them, presses the prepared curds into moulds and then ripens the cheese in storage.',
  },
];

const science = [
  {
    id: 'common-frog-development-stages', type: 'order', difficulty: 1,
    prompt: 'Put these stages of a common frog’s development in order.',
    answer: ['Egg', 'Legless tadpole', 'Tadpole with legs', 'Adult frog'],
    source: 'https://www.natgeokids.com/uk/discover/science/nature/frog-life-cycle/',
    evidence: 'The illustrated account starts with frogspawn, then a legless tadpole, the growth of legs and the eventual adult frog.',
  },
  {
    id: 'flowering-plant-growth-stages', type: 'order', difficulty: 1,
    prompt: 'Put these stages of an annual flowering plant’s life in order, starting with the seed.',
    answer: ['Seed', 'Young seedling', 'Plant in flower', 'Plant with ripe new seeds'],
    source: 'https://www.rhs.org.uk/get-involved/grow-with-it/pdfs/grow-with-it-support-pack.pdf',
    evidence: 'The RHS activity follows germination into a seedling, mature growth, flowering, then seed formation and ripening.',
  },
  {
    id: 'food-through-digestive-tract', type: 'order', difficulty: 2,
    prompt: 'Order these places food passes through when you swallow, starting at the mouth.',
    answer: ['Mouth', 'Oesophagus', 'Stomach', 'Small intestine'],
    source: 'https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works',
    evidence: 'NIDDK traces swallowed food down the oesophagus to the stomach and then into the small intestine.',
  },
  {
    id: 'inhaled-air-route', type: 'order', difficulty: 2,
    prompt: 'Order these places air passes when you breathe in through your nose.',
    answer: ['Nose', 'Windpipe', 'Bronchi in the lungs', 'Tiny air sacs'],
    source: 'https://www.nhlbi.nih.gov/health/lungs/respiratory-system',
    evidence: 'NHLBI traces inhaled air through the nose, windpipe and branching bronchi to the alveoli. The cards use plain-language labels for trachea and alveoli.',
  },
  {
    id: 'earth-layers-outside-to-centre', type: 'order', difficulty: 2,
    prompt: 'Put these layers of Earth in order from the outside towards the centre.',
    answer: ['Crust', 'Mantle', 'Outer core', 'Inner core'],
    source: 'https://pubs.usgs.gov/gip/dynamic/inside.html',
    evidence: 'USGS places the crust outside the mantle, with the liquid outer core surrounding the solid inner core.',
  },
  {
    id: 'lake-cloud-rain-water-cycle', type: 'order', difficulty: 2,
    prompt: 'Follow this water-cycle route, starting with water leaving a lake as vapour.',
    answer: ['Evaporation from the lake', 'Condensation into a cloud', 'Rain falls from the cloud', 'Water collects in the lake'],
    source: 'https://weather.metoffice.gov.uk/learn-about/weather/how-weather-works/water-cycle',
    evidence: 'The Met Office describes evaporation, cloud-forming condensation, precipitation and the return of water to surface stores. The prompt specifies one route through the cycle.',
  },
  {
    id: 'sedimentary-rock-formation-stages', type: 'order', difficulty: 2,
    prompt: 'Order these stages as pieces of an old rock become a new sedimentary rock.',
    answer: ['Rock breaks into fragments', 'Fragments are carried away', 'Sediment settles in layers', 'Layers compact and cement'],
    source: 'https://www.bgs.ac.uk/discovering-geology/rocks-and-minerals/',
    evidence: 'BGS describes weathering and erosion producing sediment, its deposition and burial, and eventual compaction and cementation into rock.',
  },
  {
    id: 'school-experiment-main-stages', type: 'order', difficulty: 2,
    prompt: 'Put these steps of a simple school experiment in the usual order.',
    answer: ['Ask a testable question', 'Make a prediction', 'Carry out the test', 'Examine the results'],
    source: 'https://www.sciencebuddies.org/science-fair-projects/science-fair/steps-of-the-scientific-method',
    evidence: 'Science Buddies places the question and hypothesis before testing and analysing data. The prompt describes a simple planned experiment, not every scientific investigation.',
  },
];

const sports = [
  {
    id: 'individual-medley-stroke-order', type: 'order', difficulty: 2,
    prompt: 'Put the strokes of an individual swimming medley in race order.',
    answer: ['Butterfly', 'Backstroke', 'Breaststroke', 'Freestyle'],
    source: 'https://resources.fina.org/fina/document/2026/02/18/e6815ecc-06d9-4f0b-98e9-4c441cf5e6a3/2026-02-18_World-Aquatics_CR-Final.pdf',
    evidence: 'World Aquatics rule 9.1 gives this individual-medley order. The relay has a different order and is explicitly excluded.',
  },
  {
    id: 'standard-triathlon-race-stages', type: 'order', difficulty: 1,
    prompt: 'Order these stages of a standard triathlon, from the first sport to the finish.',
    answer: ['Swim', 'Cycle', 'Run', 'Cross the finish line'],
    source: 'https://triathlon.org/elite',
    evidence: 'World Triathlon describes a continuous swim, bike and run race; the finish line follows the running leg.',
  },
  {
    id: 'standard-tennis-game-point-sequence', type: 'order', difficulty: 2,
    prompt: 'Order a tennis player’s scores from zero through their first three points in a standard game.',
    answer: ['Love', '15', '30', '40'],
    source: 'https://www.itftennis.com/en/about-us/organisation/tennis-glossary/',
    evidence: 'The ITF glossary maps zero, one, two and three points to love, fifteen, thirty and forty respectively.',
  },
  {
    id: 'football-regulation-match-stages', type: 'order', difficulty: 1,
    prompt: 'Order these moments in a football match played over two halves, with no extra time.',
    answer: ['First-half kick-off', 'Half-time interval', 'Second-half kick-off', 'Full-time whistle'],
    source: 'https://www.theifab.com/laws/latest/the-duration-of-the-match/',
    evidence: 'IFAB Law 7 divides the match into two halves separated by a half-time interval; full time follows completion of the second half.',
  },
  {
    id: 'euro-2024-knockout-rounds', type: 'order', difficulty: 1,
    prompt: 'Put the UEFA Euro 2024 knockout rounds in order from first to last.',
    answer: ['Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'],
    source: 'https://editorial.uefa.com/resources/0288-1999ab91ad50-899894098aed-1000/uefa_euro_2024_match_schedule.pdf',
    evidence: 'UEFA’s dated schedule places the round of sixteen before quarter-finals, semi-finals and the final. The completed tournament fixes the format.',
  },
  {
    id: 'long-jump-action-stages', type: 'order', difficulty: 1,
    prompt: 'Put these parts of a successful long jump in order.',
    answer: ['Run up', 'Take off', 'Travel through the air', 'Land in the sand'],
    source: 'https://worldathletics.org/disciplines/jumps/long-jump',
    evidence: 'World Athletics describes the approach, preparation and take-off, followed by flight and landing. The cards combine the approach phases.',
  },
  {
    id: 'baseball-base-running-order', type: 'order', difficulty: 1,
    prompt: 'Order baseball’s bases, starting with first base.',
    answer: ['First base', 'Second base', 'Third base', 'Home plate'],
    source: 'https://www.mlb.com/glossary/positions/baserunner',
    evidence: 'Runners advance base-to-base before reaching home plate.',
  },
  {
    id: 'tennis-serve-and-return-sequence', type: 'order', difficulty: 1,
    prompt: 'Order these moments in a tennis serve that is returned after one bounce.',
    answer: ['Server tosses the ball', 'Server strikes the ball', 'Ball bounces in the service box', 'Receiver hits the return'],
    source: 'https://www.itftennis.com/en/about-us/organisation/tennis-glossary/',
    evidence: 'The ITF describes a serve as a toss and strike into the opposite service box. With the stated one-bounce return, the receiver strikes after that bounce.',
  },
];

games.push(
  {
    id: 'basic-uno-setup-sequence', type: 'order', difficulty: 1,
    prompt: 'Put these basic UNO setup steps in order.',
    answer: ['Shuffle the cards', 'Deal the starting hands', 'Stack the remaining cards face down', 'Turn up the first discard'],
    source: uno,
    evidence: 'Mattel’s setup sequence shuffles and deals, places the remaining cards as a draw pile, then turns over its top card to start the discard pile.',
  },
  {
    id: 'battleship-shot-sequence', type: 'order', difficulty: 1,
    prompt: 'Put these steps of taking one shot in classic Battleship in order.',
    answer: ['Choose a target square', 'Call its letter and number', 'Opponent says hit or miss', 'Mark that result on your grid'],
    source: 'https://www.hasbro.com/common/documents/dad261471c4311ddbd0b0800200c9a66/43CF7E435056900B10CCAC194A742BB5.pdf',
    evidence: 'Hasbro’s attack instructions choose and announce a coordinate, receive the opponent’s hit-or-miss reply, then record the result with a peg.',
  },
  {
    id: 'jenga-successful-turn-sequence', type: 'order', difficulty: 1,
    prompt: 'Order these actions during a successful Jenga turn, with the tower staying upright.',
    answer: ['Choose a block to move', 'Pull it out of the tower', 'Balance it on the top', 'Next player takes a turn'],
    source: jenga,
    evidence: 'The official rules allow testing a loose block, removing one block and placing it on top; play then passes to the next player.',
  },
  {
    id: 'war-opening-round-sequence', type: 'order', difficulty: 2,
    prompt: 'Order these steps at the start of the card game War, when the first two revealed cards have different ranks.',
    answer: ['Deal the cards into two piles', 'Both players reveal a top card', 'Compare the two ranks', 'Higher card’s player takes both'],
    source: 'https://bicyclecards.com/how-to-play/war',
    evidence: 'Bicycle deals the pack into two face-down piles, reveals one card per player and awards both cards to the higher rank. The prompt excludes ties.',
  },
  {
    id: 'memory-successful-pair-sequence', type: 'order', difficulty: 1,
    prompt: 'Order these events when you collect a matching pair in Memory, also called Concentration.',
    answer: ['Turn up the first card', 'Turn up a second card', 'See that the cards match', 'Take the matching pair'],
    source: 'https://bicyclecards.com/how-to-play/concentration',
    evidence: 'Bicycle’s rules reveal a first card and a second card, then let the player take them if they form a matching pair.',
  },
  {
    id: 'snap-first-match-sequence', type: 'order', difficulty: 1,
    prompt: 'Order these events leading to the first successful call of Snap.',
    answer: ['Deal cards face down', 'Players begin turning cards up', 'Matching top cards appear', 'A player calls “Snap!”'],
    source: 'https://bicyclecards.com/how-to-play/snap',
    evidence: 'Bicycle deals face-down piles, has players reveal top cards and allows a Snap call when two exposed top cards match.',
  },
  {
    id: 'monopoly-building-progress', type: 'order', difficulty: 2,
    prompt: 'Order these stages as a classic Monopoly street is developed, without selling buildings.',
    answer: ['No buildings', 'Two houses', 'Four houses', 'A hotel'],
    source: monopoly,
    evidence: 'Hasbro requires houses to be built evenly up to four on each street in a colour set before a hotel can replace the four houses on a street.',
  },
  {
    id: 'monopoly-rent-turn-sequence', type: 'order', difficulty: 1,
    prompt: 'Order a classic Monopoly turn with no doubles, landing on a rival’s street where rent is due and paid.',
    answer: ['Roll the dice', 'Move your token', 'Pay the rent', 'Pass the dice to the next player'],
    source: monopoly,
    evidence: 'Hasbro’s turn starts with rolling and moving, then resolving the landed-on space. The stated no-doubles, paid-rent case then passes play on.',
  },
  {
    id: 'chess-white-queenside-back-rank', type: 'order', difficulty: 2,
    prompt: 'At the start of standard chess, order these White back-rank pieces from the queenside corner towards the queen.',
    answer: ['Rook', 'Knight', 'Bishop', 'Queen'],
    source: 'https://fide.com/FIDE/handbook/LawsOfChess.pdf',
    evidence: 'The starting-position diagram in Article 2.3 of FIDE’s 2009 rules places a rook, knight, bishop and queen on a1 through d1. This stable layout is not Chess960.',
  },
  {
    id: 'connect-four-disc-drop-sequence', type: 'order', difficulty: 1,
    prompt: 'Order these actions when placing a disc in a classic Connect 4 grid.',
    answer: ['Choose a column with space', 'Drop a disc into its top', 'Let the disc settle', 'Check for a winning line'],
    source: connectFour,
    evidence: 'Hasbro’s classic game drops a disc into a chosen column and checks the resulting grid for a winning line. The order follows the physical move.',
  },
  {
    id: 'standard-poker-matching-rank-hands', type: 'order', difficulty: 2,
    prompt: 'Order these standard high-poker hands from weakest to strongest.',
    answer: ['One pair', 'Two pairs', 'Three of a kind', 'Four of a kind'],
    source: 'https://bicyclecards.com/how-to-play/basics-of-poker',
    evidence: 'Bicycle ranks a single pair below two pairs, then three matching cards, with four matching cards higher. Other hand types are omitted.',
  },
);

export const reviewedEasyReplay = Object.fromEntries(Object.entries({ general, animals, space, music, games, food, science, sports }).map(([topic, entries]) => [
  topic,
  entries.map(entry => ({
    ...entry, status: 'verified', verifiedOn: '2026-11-29',
    // Unversioned rules and product designs deserve periodic source rechecks.
    mayChange: topic === 'games',
  })),
]));
