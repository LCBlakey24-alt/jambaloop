// Source-reviewed estimate and ordering questions that deepen the shared
// trivia cells to ten per band (depth batch 3: animals, Olympics, Disney and
// superheroes). Each record names the page or rulebook read on 1 December 2026.
// Counts taken from a list are marked as derived and carry their working.
// Rules and counts that can change carry mayChange/asOf. Per-record review
// dates do not claim a review of the whole library.
const reviewed = (id, type, difficulty, prompt, answer, source, evidence, factualScope, extra = {}) =>
  Object.freeze({id, type, difficulty, prompt, answer, source, evidence, factualScope,
    verifiedOn: '2026-12-01', reviewedOn: '2026-12-01', status: 'verified', mayChange: false, ...extra});
const number = (id, difficulty, prompt, answer, unit, min, max, source, evidence, scope, extra) =>
  reviewed(id, 'estimate', difficulty, prompt, answer, source, evidence, scope, {unit, min, max, ...extra});
const order = (id, difficulty, prompt, answer, source, evidence, scope, extra) =>
  reviewed(id, 'order', difficulty, prompt, Object.freeze(answer), source, evidence, scope, extra);
const derived = derivation => ({status: 'derived', derivation});
const edition = {mayChange: true, asOf: '2026-12-01'};

// Animals: Smithsonian's National Zoo, San Diego Zoo Wildlife Alliance, RSPB,
// NOAA Fisheries, the US National Park Service, Amphibian and Reptile
// Conservation, the Bat Conservation Trust and the Susquehanna River Basin Commission.
const nzp = slug => `https://nationalzoo.si.edu/animals/${slug}`;
const sdZoo = slug => `https://animals.sandiegozoo.org/animals/${slug}`;
const rspb = slug => `https://www.rspb.org.uk/birds-and-wildlife/${slug}`;
const noaa = slug => `https://www.fisheries.noaa.gov/species/${slug}`;
const npsSeaOtter = 'https://www.nps.gov/chis/learn/nature/sea-otter.htm';
const arcSnakes = 'https://www.arc-trust.org/pages/category/snakes';
const batTrust = 'https://www.bats.org.uk/about-bats/what-are-bats/uk-bats';
const srbcEels = 'https://www.srbc.gov/our-work/american-eels/biology.html';
// Olympics: World Athletics discipline pages, Team GB (the British Olympic
// Association) explainers and history, and the federations' current rulebooks.
// olympics.com did not respond (HTTP 503) on 1 December 2026.
const worldAthletics = slug => `https://worldathletics.org/disciplines/${slug}`;
const teamGbSport = path => `https://www.teamgb.com/sport/${path}`;
const teamGbArticle = path => `https://www.teamgb.com/article/${path}`;
const teamGbDiving = teamGbArticle('explained-olympic-diving/3QOjwbcCrNWonMx7qu0g7g');
const teamGbTriathlon = teamGbArticle('explained-olympic-triathlon/3VeIl8yleoaEy1B4PKUjO7');
const teamGbHistory1 = teamGbArticle('125-years-of-british-olympians-part-one-1896-1936/2vl7pqWmsYSdPLs2ElXZg4');
const teamGbHistory2 = teamGbArticle('125-years-of-british-olympians-part-two-1948-1996/4yvyoHiPTXyYtu4qM1d5G0');
const teamGbHistory3 = teamGbArticle('125-years-of-british-olympians-part-three-1998-present/1hCnEtr8UFLTehW9HCqLVq');
const teamGbHoy = teamGbArticle('hoy-concludes-storied-career-perfect-timing/5u1pPZFUre1Pdgg1gY0zZ3');
const teamGbRedgrave = teamGbArticle('remembering-sydney-redgrave-wins-fifth-olympic-gold-as-gb-rowers-rule-the-waves/5WYgPnxKSx1F5BtYIAv9PJ');
const teamGbParisFinalDay = 'https://teamgb.com/article/today-at-the-games-day-16-at-paris-2024/5pVhD6I8u2Vx3xWLYkzjtl';
const aquaticsRules = 'https://resources.fina.org/fina/document/2026/02/18/e6815ecc-06d9-4f0b-98e9-4c441cf5e6a3/2026-02-18_World-Aquatics_CR-Final.pdf';
const hockeyRules = 'https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf';
const volleyballRules = 'https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf';
const beachVolleyballRules = 'https://www.fivb.com/wp-content/uploads/2025/02/FIVB-BeachVolleyball_Rules2025_2028-EN-v01.pdf';
const basketballRules = 'https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-v1-0.pdf';
const basketballEquipment = 'https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf';
const handballRules = 'https://www.ihf.info/sites/default/files/2022-03/09A%20-%20Rules%20of%20the%20Game_Indoor%20Handball_E.pdf';
// Disney: D23, the official Disney fan club's Disney A to Z encyclopedia.
const d23 = slug => `https://d23.com/a-to-z/${slug}/`;
// Superheroes: marvel.com film and character pages and dc.com character pages.
const marvelFilm = slug => `https://www.marvel.com/movies/${slug}`;
const marvelComics = path => `https://www.marvel.com/${path}/in-comics`;
const dcCharacter = slug => `https://www.dc.com/characters/${slug}`;

export const reviewedDepth3December1 = {
  animals: [
    // Estimates, medium
    number('depth3-animals-panda-bamboo-pounds', 4, 'According to the Smithsonian’s National Zoo, up to how many pounds of bamboo does a giant panda need to eat each day?', 100, 'pounds', 0, 500,
      nzp('giant-panda'), 'National Zoo: a panda needs to consume “from 70 to 100 pounds of bamboo each day”.', 'Upper figure of the zoo’s daily range for a giant panda'),
    number('depth3-animals-cheetah-acceleration', 4, 'A cheetah can go from a standstill to what speed in just 2.5 seconds, in miles per hour?', 45, 'mph', 0, 100,
      nzp('cheetah'), 'National Zoo: cheetahs can accelerate from zero to 45 miles per hour in just 2.5 seconds.', 'Smithsonian’s National Zoo figure'),
    number('depth3-animals-uk-native-snakes', 3, 'How many snake species are native to the UK?', 3, 'species', 0, 20,
      arcSnakes, 'Amphibian and Reptile Conservation: “There are three native snake species in the UK as well as several non-native species.”', 'Native species only; escaped or introduced snakes excluded', edition),
    number('depth3-animals-sumatran-tiger-gestation', 4, 'About how many days does a Sumatran tiger’s pregnancy last?', 100, 'days', 0, 400,
      nzp('sumatran-tiger'), 'National Zoo: “Gestation lasts approximately 100 days.”', 'Smithsonian’s National Zoo figure; approximate'),
    number('depth3-animals-two-toed-sloth-gestation', 4, 'How many months does a two-toed sloth’s pregnancy last?', 6, 'months', 0, 24,
      nzp('two-toed-sloth'), 'National Zoo: “After a gestation period of six months, they give birth.”', 'Smithsonian’s National Zoo figure'),
    // Estimates, hard
    number('depth3-animals-uk-bat-species', 5, 'According to the Bat Conservation Trust, how many species of bat are found in the UK?', 18, 'species', 0, 60,
      batTrust, 'Bat Conservation Trust: “18 species of bat in the UK, 17 of which are known to be breeding here”.', 'All recorded UK species, including one not known to breed', edition),
    number('depth3-animals-sea-otter-fur', 6, 'Sea otters have the densest fur of any mammal. Up to about how many hairs grow on one square inch of their skin?', 1000000, 'hairs', 0, 5000000,
      npsSeaOtter, 'US National Park Service (Channel Islands): sea otter fur is the densest of any mammal, “850,000 to one million hairs per square inch”.', 'Upper figure of the NPS range'),
    number('depth3-animals-cheetah-stride', 5, 'At top speed, about how many feet does a cheetah cover in a single stride?', 23, 'feet', 0, 60,
      nzp('cheetah'), 'National Zoo: at top speed cheetahs “advance 23 feet (7 meters) in a single stride”.', 'Smithsonian’s National Zoo figure'),
    number('depth3-animals-panda-newborn-fraction', 6, 'A newborn giant panda is a tiny fraction of its mother’s size: 1 over what number, according to the Smithsonian’s National Zoo?', 900, '', 0, 5000,
      nzp('giant-panda'), 'National Zoo: “the cub is 1/900th the size of its mother”.', 'Size at birth relative to the mother'),
    number('depth3-animals-salmon-eggs', 5, 'According to NOAA Fisheries, on average how many eggs does a female Atlantic salmon lay?', 7500, 'eggs', 0, 50000,
      noaa('atlantic-salmon'), 'NOAA Fisheries: “Females lay an average of 7,500 eggs in these gravel nests which are called redds.”', 'Average per spawning female'),
    // Orders, easy
    order('depth3-animals-wingspan-easy', 2, 'Order these British birds by wingspan, smallest first.', ['Blue tit', 'Kestrel', 'Grey heron', 'Golden eagle'],
      [rspb('blue-tit'), rspb('kestrel'), rspb('grey-heron'), rspb('golden-eagle')], 'RSPB wingspans: blue tit 18 cm, kestrel 71–80 cm, grey heron 175–195 cm, golden eagle 204–220 cm.', 'Adult wingspan as given on each RSPB species page'),
    order('depth3-animals-zoo-small-weights', 2, 'Order these zoo animals by typical adult weight, lightest first.', ['Naked mole-rat', 'Golden lion tamarin', 'Two-toed sloth', 'Komodo dragon'],
      [nzp('naked-mole-rat'), nzp('golden-lion-tamarin'), nzp('two-toed-sloth'), nzp('komodo-dragon')],
      'National Zoo: naked mole-rat 1–1.5 oz; golden lion tamarin 17–24 oz; two-toed sloth 9–17 lb; Komodo dragon typically about 154 lb.', 'Typical adult weights from Smithsonian’s National Zoo pages; ranges do not overlap'),
    order('depth3-animals-bird-length-easy', 2, 'Order these British birds by body length, shortest first.', ['Goldcrest', 'Little owl', 'Buzzard', 'Gannet'],
      [rspb('goldcrest'), rspb('little-owl'), rspb('buzzard'), rspb('gannet')], 'RSPB lengths: goldcrest 9 cm, little owl 21–23 cm, buzzard 51–57 cm, gannet 87–100 cm.', 'Adult length as given on each RSPB species page'),
    order('depth3-animals-top-speeds', 2, 'Order these animals by top running speed, slowest first.', ['Komodo dragon', 'American bison', 'Ostrich', 'Cheetah'],
      [nzp('komodo-dragon'), nzp('american-bison'), sdZoo('ostrich'), nzp('cheetah')],
      'Komodo dragon up to 13 mph and bison 30 mph (National Zoo); ostrich sprints up to 43 mph (San Diego Zoo); cheetah 60–70 mph (National Zoo).', 'Short-burst top speeds on land from zoo fact pages'),
    order('depth3-animals-newborn-weights', 2, 'Order these newborn animals by weight at birth, lightest first.', ['Giant panda cub', 'Cheetah cub', 'California sea lion pup', 'Giraffe calf'],
      [nzp('giant-panda'), nzp('cheetah'), nzp('california-sea-lion'), sdZoo('giraffe')],
      'Birth weights: giant panda 3–5 oz and cheetah 9–12 oz (National Zoo); California sea lion about 18 lb (National Zoo); giraffe 100–220 lb (San Diego Zoo).', 'Weight at birth; ranges do not overlap'),
    // Orders, medium
    order('depth3-animals-raptor-wingspans', 3, 'Order these British birds of prey by wingspan, smallest first.', ['Sparrowhawk', 'Buzzard', 'Osprey', 'White-tailed eagle'],
      [rspb('sparrowhawk'), rspb('buzzard'), rspb('osprey'), rspb('white-tailed-eagle')], 'RSPB wingspans: sparrowhawk 55–70 cm, buzzard 113–128 cm, osprey 145–170 cm, white-tailed eagle 200–240 cm.', 'Adult wingspan as given on each RSPB species page'),
    order('depth3-animals-panda-cub-milestones', 4, 'Order these milestones in a giant panda cub’s early life, earliest first.', ['Opens its eyes', 'Starts moving about', 'Is weaned from milk', 'Leaves its mother'],
      nzp('giant-panda'), 'National Zoo: eyes open at 6–8 weeks; not mobile until 3 months; nutritionally weaned at 1 year; may stay with its mother for up to three years.', 'Typical ages given by Smithsonian’s National Zoo'),
    order('depth3-animals-bird-weights', 4, 'Order these British birds of prey and owls by adult weight, lightest first.', ['Kestrel', 'Tawny owl', 'Red kite', 'Golden eagle'],
      [rspb('kestrel'), rspb('tawny-owl'), rspb('red-kite'), rspb('golden-eagle')], 'RSPB weights: kestrel 156–252 g, tawny owl 350–590 g, red kite 800–1,300 g, golden eagle 2,800–6,600 g.', 'Adult weight as given on each RSPB species page'),
    order('depth3-animals-mammal-weights', 3, 'Order these mammals by adult weight, lightest first.', ['Red panda', 'Cheetah', 'Lion', 'American bison'],
      [nzp('red-panda'), nzp('cheetah'), nzp('lion'), nzp('american-bison')], 'National Zoo: red panda 8–17 lb; cheetah 75–140 lb; lion 265–550 lb (females from 265, males to 550); bison 1,800–2,400 lb.', 'Adult weights from Smithsonian’s National Zoo pages; ranges do not overlap'),
    order('depth3-animals-salmon-stages', 4, 'Order these stages in an Atlantic salmon’s life, earliest first.', ['Alevin', 'Fry', 'Parr', 'Smolt'],
      noaa('atlantic-salmon'), 'NOAA Fisheries: eggs hatch into alevin; in spring the alevin emerge and enter the fry stage; fry become parr; parr transform into smolts.', 'Freshwater stages before the sea'),
    // Orders, hard
    order('depth3-animals-zoo-gestation', 5, 'Order these animals by length of pregnancy, shortest first.', ['Fishing cat', 'Lion', 'Western lowland gorilla', 'Asian elephant'],
      [nzp('fishing-cat'), nzp('lion'), nzp('western-lowland-gorilla'), nzp('asian-elephant')],
      'National Zoo: fishing cat about 65 days; lion about 3½ months; western lowland gorilla about 8½ months; Asian elephant 21.5–22 months.', 'Typical gestation from Smithsonian’s National Zoo pages'),
    order('depth3-animals-eel-stages', 6, 'Order these stages in an American eel’s life, earliest first.', ['Glass eel', 'Elver', 'Yellow eel', 'Silver eel'],
      srbcEels, 'Susquehanna River Basin Commission: larvae become clear “glass eels”, then pigmented “elvers”, then the “yellow eel” phase, and finally “silver eels” return to the Sargasso Sea.', 'Stages after the larval leptocephalus'),
    order('depth3-animals-sea-turtle-weights', 5, 'Using NOAA Fisheries’ adult weight ranges, order these sea turtles from lightest to heaviest.', ['Kemp’s ridley', 'Hawksbill', 'Loggerhead', 'Leatherback'],
      [noaa('kemps-ridley-turtle'), noaa('hawksbill-turtle'), noaa('loggerhead-turtle'), noaa('leatherback-turtle')],
      'NOAA adult weights: Kemp’s ridley 70–100 lb; hawksbill 100–150 lb; loggerhead 200–350 lb; leatherback 750–1,000 lb.', 'Adult weight ranges on NOAA species pages; ranges meet only at 100 lb'),
    order('depth3-animals-giraffe-lengths', 6, 'Order these parts of a giraffe by length, shortest first.', ['Tongue', 'Heart', 'Umbilical cord', 'Neck'],
      sdZoo('giraffe'), 'San Diego Zoo: tongue 18 in (46 cm); heart 2 ft (0.6 m) long; umbilical cord about 3 ft (1 m); neck 6 ft (1.8 m).', 'Adult giraffe, except the umbilical cord at birth'),
    order('depth3-animals-lifespans', 5, 'Order these animals by typical lifespan, shortest first.', ['Golden lion tamarin', 'Sumatran tiger', 'Komodo dragon', 'American flamingo'],
      [nzp('golden-lion-tamarin'), nzp('sumatran-tiger'), nzp('komodo-dragon'), nzp('american-flamingo')],
      'National Zoo: golden lion tamarins usually live about eight years; wild tigers 10–15 years; Komodo dragons about 30 years in the wild; American flamingos about 40–60 years.', 'Typical lifespans from Smithsonian’s National Zoo pages'),
  ],
  olympics: [
    // Estimates, easy
    number('depth3-olympics-boxing-rounds', 2, 'How many rounds make up a bout in Olympic boxing?', 3, 'rounds', 0, 15,
      teamGbSport('boxing/7e18qXM1K20YeLeDxEJW0J'), 'Team GB: “There are three-rounds in Olympic boxing which are either won by points or by knock-out.”', 'Olympic boxing as described by Team GB', edition),
    number('depth3-olympics-water-polo-players', 2, 'Including the goalkeeper, how many players does each water polo team start with in the pool?', 7, 'players', 0, 20,
      [teamGbSport('water-polo/2bMW18CDjbEUdgo3aDNaqB'), aquaticsRules], 'World Aquatics competition regulations: each team must start the match with seven players on the field of play, one of them a goalkeeper. Team GB says the same.', 'Players on the field of play at the start; substitutes excluded', edition),
    number('depth3-olympics-diving-platform-height', 1, 'How high above the water is the Olympic diving platform, in metres?', 10, 'metres', 0, 30,
      teamGbDiving, 'Team GB: platform divers descend from the highest level of the tower, “which measures 10m from the surface of the water”.', 'Olympic platform event', edition),
    number('depth3-olympics-womens-gymnastics-apparatus', 2, 'On how many apparatus do women compete in Olympic artistic gymnastics?', 4, 'apparatus', 0, 10,
      teamGbSport('gymnastics-artistic/6DEmTOCOFK7kUU4xmW44Tn'), 'Team GB: “Women participate in four apparatus: vault, uneven bars, balance beam and floor.”', 'Women’s artistic gymnastics', edition),
    number('depth3-olympics-table-tennis-game-points', 2, 'In Olympic table tennis, how many points win a game, unless it reaches 10–10?', 11, 'points', 0, 30,
      teamGbSport('table-tennis/3iaySu1xPNlCCzhsGI3YjS'), 'Team GB: “First athlete to 11 points (or by two clear points if a game reaches 10-10) wins each game.”', 'Olympic table tennis scoring', edition),
    // Estimates, medium
    number('depth3-olympics-10000m-laps', 3, 'How many laps of a standard 400 m track make up the 10,000 metres?', 25, 'laps', 0, 60,
      worldAthletics('middlelong/10000-metres'), 'World Athletics: “A 10,000m race is run by completing 25 continuous laps of a standard 400m track.”', 'Track race on a 400 m oval', derived('10,000 ÷ 400 = 25')),
    number('depth3-olympics-archery-distance', 3, 'From how many metres away do Olympic archers shoot at the target?', 70, 'metres', 0, 200,
      teamGbSport('archery/51wW14Ev0GiYVcIk8varo8'), 'Team GB: “Olympic archers shoot at a 122cm-diameter target from a distance of 70m.”', 'Olympic recurve archery', edition),
    number('depth3-olympics-diving-judges', 4, 'How many poolside judges score each dive in an individual Olympic diving event?', 7, 'judges', 0, 20,
      teamGbDiving, 'Team GB: “In individual events, seven poolside judges score each dive individually.”', 'Individual events; synchronised diving uses more judges', edition),
    number('depth3-olympics-boxing-judges', 4, 'How many judges score a bout in Olympic boxing?', 5, 'judges', 0, 15,
      teamGbSport('boxing/7e18qXM1K20YeLeDxEJW0J'), 'Team GB: “Scoring is decided by five judges who assess the number of blows to target areas…”.', 'Olympic boxing as described by Team GB', edition),
    number('depth3-olympics-table-tennis-games-to-win', 3, 'In Olympic singles table tennis, how many games must a player win to take the match?', 4, 'games', 0, 10,
      teamGbSport('table-tennis/3iaySu1xPNlCCzhsGI3YjS'), 'Team GB: “each match is the best of seven games … the first to four games wins the match.”', 'Singles matches', edition),
    // Estimates, hard
    number('depth3-olympics-steeplechase-water-jumps', 5, 'How many water jumps does each runner clear in the 3,000 metres steeplechase?', 7, 'water jumps', 0, 30,
      worldAthletics('middlelong/3000-metres-steeplechase'), 'World Athletics: “Throughout the 3000m race, there are 28 fixed barriers and seven water jumps.”', 'Standard 3,000 m steeplechase', edition),
    number('depth3-olympics-mens-javelin-weight', 6, 'How heavy is the men’s javelin, in grams?', 800, 'grams', 0, 3000,
      worldAthletics('throws/javelin-throw'), 'World Athletics: “The standard javelin weight is 800g … for men and 600g … for women.”', 'Senior men’s implement', edition),
    number('depth3-olympics-archery-target-size', 5, 'What is the diameter of an Olympic archery target face, in centimetres?', 122, 'cm', 0, 300,
      teamGbSport('archery/51wW14Ev0GiYVcIk8varo8'), 'Team GB: “Olympic archers shoot at a 122cm-diameter target from a distance of 70m.”', 'Olympic recurve archery target face', edition),
    number('depth3-olympics-synchro-diving-judges', 6, 'How many judges score an Olympic synchronised diving event?', 11, 'judges', 0, 30,
      teamGbDiving, 'Team GB: “There are 11 judges involved in synchronised diving with six judging the execution … and five judging synchronisation.”', 'Synchronised events', edition),
    number('depth3-olympics-handball-indoor-year', 6, 'At the Olympics of which year did handball first appear as a seven-a-side indoor game?', 1972, 'year', 1896, 2024,
      teamGbSport('handball/5bwnYxpZxXbr46A6IT98hB'), 'Team GB: handball “began life in the Olympics as an 11-a-side outdoor game but moved to seven-a-side indoor format for 1972”.', 'Men’s tournament; the women’s event followed in 1976'),
    // Orders, easy
    order('depth3-olympics-long-jump-phases', 1, 'Put these parts of a long jump in order, first to last.', ['Approach run', 'Take-off from the board', 'Flight through the air', 'Landing in the sandpit'],
      worldAthletics('jumps/long-jump'), 'World Athletics breaks the long jump into the approach run, the take-off, the flight (hang, sail and hitch-kick) and the landing.', 'One competition jump'),
    order('depth3-olympics-pole-vault-phases', 2, 'Put these parts of a pole vault in order, first to last.', ['Approach run', 'Planting the pole', 'Extension as the pole straightens', 'Fly-away over the bar'],
      worldAthletics('jumps/pole-vault'), 'World Athletics: the approach; the take-off, planting the pole in the box; the extension phase from maximum bend; then the fly-away over the bar onto the mat.', 'One competition vault'),
    order('depth3-olympics-triple-jump-phases', 2, 'Put these parts of a triple jump in order, first to last.', ['Sprint down the runway', 'Hop', 'Step', 'Jump'],
      worldAthletics('jumps/triple-jump'), 'World Athletics: the approach sprint, then the hop, the skip or step, and the jump into the sand.', 'One competition jump'),
    order('depth3-olympics-sprint-start', 1, 'Put these moments of a 100 metres race in order, first to last.', ['“On your marks”', '“Set”', 'The starting pistol fires', 'A runner’s torso crosses the finish line'],
      worldAthletics('sprints/100-metres'), 'World Athletics: the call “On your marks”, then “Set”, then the starting pistol is fired; the winner’s torso crosses the finish line first.', 'One 100 metres race'),
    order('depth3-olympics-team-sizes', 2, 'Order these Olympic team sports by players per team on court or pitch, fewest first.', ['Beach volleyball', 'Basketball', 'Volleyball', 'Hockey'],
      [beachVolleyballRules, basketballRules, volleyballRules, hockeyRules], 'Beach volleyball: a team “is composed exclusively of two players” (FIVB); basketball: teams of 5 (FIBA); volleyball: six players per team in play (FIVB); hockey: a maximum of eleven players on the field (FIH).', 'Players in play at once; substitutes excluded', edition),
    // Orders, medium
    order('depth3-olympics-team-gb-golds', 4, 'Order these British Olympians by Olympic gold medals won, fewest first.', ['Kelly Holmes', 'Mo Farah', 'Steve Redgrave', 'Chris Hoy'],
      [teamGbHistory3, teamGbRedgrave, teamGbHoy], 'Team GB: Holmes won two of Britain’s nine golds at Athens 2004; Farah’s “double-double” of 5,000 m and 10,000 m in 2012 and 2016; Redgrave’s fifth consecutive gold at Sydney 2000; Hoy ended with six golds.', 'Career Olympic gold medals; all four have retired', derived('2 < 4 < 5 < 6')),
    order('depth3-olympics-triathlon-legs', 4, 'Order these Olympic triathlon legs by distance, shortest first.', ['Mixed relay swim', 'Individual swim', 'Individual run', 'Individual bike ride'],
      teamGbTriathlon, 'Team GB: the individual race is a 1.5 km swim, 40 km bike ride and 10 km run; each mixed relay athlete swims 300 m.', 'Olympic triathlon distances', edition),
    order('depth3-olympics-court-lengths', 3, 'Order these Olympic playing areas by length, shortest first.', ['Volleyball court', 'Basketball court', 'Handball court', 'Hockey pitch'],
      [volleyballRules, basketballRules, handballRules, hockeyRules], 'Rulebooks: volleyball court 18 × 9 m (FIVB); basketball 28 × 15 m (FIBA); handball 40 × 20 m (IHF); hockey 91.40 × 55.00 m (FIH).', 'Length of the field of play, excluding free zones', edition),
    order('depth3-olympics-ball-sizes', 4, 'Order these balls by circumference, smallest first.', ['Hockey ball', 'Men’s handball', 'Volleyball', 'Men’s basketball'],
      [hockeyRules, handballRules, volleyballRules, basketballEquipment], 'Circumferences: hockey ball 224–235 mm (FIH); men’s handball 55.5–60 cm (IHF size 3); volleyball 65–67 cm (FIVB); men’s basketball 750–770 mm (FIBA size 7).', 'Senior men’s balls where sizes differ', edition),
    order('depth3-olympics-period-lengths', 4, 'Order these periods of play by length, shortest first.', ['Water polo period', 'Basketball quarter', 'Hockey quarter', 'Handball half'],
      [aquaticsRules, basketballRules, hockeyRules, handballRules], 'Rulebooks: water polo four periods of eight minutes (World Aquatics); basketball 4 quarters of 10 minutes (FIBA); hockey four quarters of 15 minutes (FIH); handball 2 halves of 30 minutes (IHF).', 'Playing time per period in senior matches', edition),
    // Orders, hard
    order('depth3-olympics-throw-implements', 5, 'Order these athletics implements by weight, lightest first.', ['Women’s discus', 'Men’s discus', 'Women’s shot', 'Men’s hammer'],
      [worldAthletics('throws/discus-throw'), worldAthletics('throws/shot-put'), worldAthletics('throws/hammer-throw')], 'World Athletics: discus 1 kg for women and 2 kg for men; women’s shot 4 kg; men’s hammer 7.26 kg.', 'Senior implements', edition),
    order('depth3-olympics-sport-debuts', 5, 'Order these sports by their first appearance at the Olympics, earliest first.', ['Water polo', 'Modern pentathlon', 'Triathlon', 'Rugby sevens'],
      [teamGbSport('water-polo/2bMW18CDjbEUdgo3aDNaqB'), teamGbSport('modern-pentathlon/2TsqrjqhaeVXP8VtanmCly'), teamGbSport('triathlon/641cWBype3zwAHU60mjI4q'), teamGbSport('rugby-sevens/206qg0QZKU64ZvZfTJ6hks')],
      'Team GB: water polo debuted at Paris 1900; men’s modern pentathlon at Stockholm 1912; triathlon at Sydney 2000; rugby sevens first featured in Rio (2016).', 'Summer Olympic debut of each discipline'),
    order('depth3-olympics-team-gb-medal-totals', 6, 'Order these Summer Games by Team GB’s total medal count, fewest first.', ['Atlanta 1996', 'Sydney 2000', 'Athens 2004', 'London 2012'],
      [teamGbHistory3, teamGbParisFinalDay], 'Team GB: 15 medals at Atlanta 1996, 28 at Sydney 2000, 30 at Athens 2004; Paris 2024’s 65 matched the total from London 2012.', 'All medals, Summer Games only', derived('15 < 28 < 30 < 65')),
    order('depth3-olympics-hosts-1952-1988', 5, 'Order these Summer Olympics hosts by the year of their Games, earliest first.', ['Helsinki', 'Mexico City', 'Moscow', 'Seoul'],
      [teamGbHistory2, teamGbHistory3], 'Team GB’s history names Helsinki 1952, Mexico City 1968, Moscow 1980 and Seoul 1988.', 'Summer Games hosted once each in this period'),
    order('depth3-olympics-british-champions', 6, 'Order these British Olympic champions by the year of their first gold, earliest first.', ['Charlotte Cooper', 'Harold Abrahams', 'David Hemery', 'Mary Peters'],
      [teamGbHistory1, teamGbHistory2], 'Team GB: Cooper became the first individual female Olympic champion at Paris 1900; Abrahams won 100 m gold at Paris 1924; Hemery won at Mexico City 1968; Peters won pentathlon gold at Munich 1972.', 'First Olympic title of each athlete'),
  ],
  disney: [
    // Estimates, easy
    number('depth3-disney-nemo-age', 2, 'In Finding Nemo (2003), how old is Nemo?', 6, 'years old', 0, 20,
      d23('finding-nemo-film'), 'D23: “Nemo, a 6-year-old clownfish, is tragically stolen away…”.', 'Age at the start of the film'),
    number('depth3-disney-darling-children', 1, 'In Disney’s Peter Pan (1953), how many Darling children fly to Never Land?', 3, 'children', 0, 10,
      d23('peter-pan-film'), 'D23: Peter “teaches the three Darling children—Wendy, John, and Michael—to fly to Never Land”.', 'Disney’s 1953 animated film'),
    number('depth3-disney-hades-sidekicks', 2, 'In Disney’s Hercules (1997), how many sidekicks does Hades send to snatch baby Hercules?', 2, 'sidekicks', 0, 10,
      d23('hercules-film'), 'D23: “Hades sends his two dim-witted sidekicks, Pain and Panic, to abduct Hercules”.', 'Disney’s 1997 animated film'),
    number('depth3-disney-duchess-kittens', 1, 'In The Aristocats (1970), how many kittens does Duchess have?', 3, 'kittens', 0, 10,
      d23('aristocats-the-film'), 'D23: “a pedigreed mother cat, Duchess, and her three kittens, Toulouse, Berlioz, and Marie”.', 'Disney’s 1970 animated film'),
    number('depth3-disney-wolf-houses', 1, 'In Disney’s Three Little Pigs (1933), how many houses does the Big Bad Wolf blow down?', 2, 'houses', 0, 10,
      d23('three-little-pigs-film'), 'D23: “The Big Bad Wolf manages to huff and puff and blow down the first two houses, but meets his match at the third.”', 'Disney’s 1933 Silly Symphony'),
    // Estimates, medium
    number('depth3-disney-kevin-height', 3, 'In Pixar’s Up (2009), how tall is Kevin, the rare flightless bird, in feet?', 13, 'feet', 0, 40,
      d23('up-film'), 'D23: Carl and Russell “try to save a rare 13-foot-tall flightless bird they name Kevin”.', 'Height as given by D23'),
    number('depth3-disney-stolen-puppies', 3, 'In One Hundred and One Dalmatians (1961), how many stolen puppies do Pongo and Perdita find at Hell Hall?', 99, 'puppies', 0, 200,
      d23('one-hundred-and-one-dalmatians-film'), 'D23: “Pongo and Perdita go into action and locate 99 stolen puppies in Cruella’s sinister-looking home, Hell Hall.”', 'Disney’s 1961 animated film'),
    number('depth3-disney-incredibles-years', 4, 'At the start of The Incredibles (2004), how many years have passed since Bob Parr’s days as a celebrated superhero?', 15, 'years', 0, 50,
      d23('incredibles-the-film'), 'D23: Bob Parr used to be one of the world’s greatest superheroes, “But now, 15 years later”, he lives a civilian life.', 'Time jump in the first film'),
    number('depth3-disney-encanto-songs', 4, 'How many original songs did Lin-Manuel Miranda write for Encanto (2021)?', 8, 'songs', 0, 30,
      d23('encanto-film'), 'D23: “Score by Germaine Franco, with 8 original songs by Lin-Manuel Miranda.”', 'Original songs in the film'),
    number('depth3-disney-wart-age', 4, 'In Disney’s The Sword in the Stone, how old is Arthur, known as Wart?', 11, 'years old', 0, 30,
      d23('sword-in-the-stone-the-film'), 'D23: “Merlin the Magician begins to teach eleven-year-old Arthur who is called ‘Wart’”.', 'Disney’s animated film'),
    // Estimates, hard
    number('depth3-disney-walt-birth-year', 6, 'In what year was Walt Disney born?', 1901, 'year', 1850, 1950,
      d23('disney-walt'), 'D23: “Walt Disney was born on December 5, 1901, in Chicago, Illinois”.', 'Date of birth'),
    number('depth3-disney-company-founded', 5, 'In what year did Walt and his brother Roy start the Disney company in California?', 1923, 'year', 1880, 1960,
      d23('disney-walt'), 'D23: “Walt moved to California, and there, with his brother Roy, he started the Disney company in 1923.”', 'Founding of the studio in California'),
    number('depth3-disney-mickey-cartoon-count', 6, 'According to D23, how many Mickey Mouse theatrical cartoons have there been in all?', 121, 'cartoons', 0, 500,
      d23('mickey-mouse'), 'D23: “In all, there have been 121 Mickey Mouse theatrical cartoons”.', 'Theatrical Mickey Mouse series only; TV shorts excluded', edition),
    number('depth3-disney-encanto-hit-weeks', 5, 'For how many weeks did a song from Encanto (2021) top the Billboard Hot 100?', 5, 'weeks', 0, 30,
      d23('encanto-film'), 'D23: the song “held the No. 1 spot on the Billboard Hot 100 for 5 weeks—a record for any song from a Disney film.”', 'Billboard Hot 100 chart run, 2022'),
    number('depth3-disney-dumbo-budget', 6, 'According to D23, how much did Dumbo (1941) cost to make, in US dollars?', 812000, 'dollars', 0, 5000000,
      d23('dumbo-film'), 'D23: “Dumbo was made for only $812,000”.', 'Production cost in 1941 dollars'),
    // Orders, easy
    order('depth3-disney-dumbo-story', 1, 'Put these events from Dumbo (1941) in story order, earliest first.', ['Dumbo is born with huge ears', 'Dumbo and his mother are mocked', 'Timothy the mouse befriends Dumbo', 'Dumbo discovers he can fly'],
      d23('dumbo-film'), 'D23: Dumbo is born with huge ears; he and his mother suffer humiliation; with the help of his mouse friend Timothy he discovers he can use his ears to fly.', 'Main plot of the 1941 film'),
    order('depth3-disney-bambi-story', 2, 'Put these events from Bambi (1942) in story order, earliest first.', ['Bambi makes friends with Thumper and Flower', 'Bambi’s mother is killed by hunters', 'Bambi falls in love with Faline', 'Bambi escapes a forest fire'],
      d23('bambi-film'), 'D23: Bambi grows up with Thumper and Flower; “in the meantime he suffers through the death of his mother…, falls in love with Faline, and barely escapes a catastrophic forest fire.”', 'Main plot of the 1942 film'),
    order('depth3-disney-mulan-story', 2, 'Put these events from Mulan (1998) in story order, earliest first.', ['Mulan’s father is called to war', 'Mulan joins the army disguised as a man', 'Mulan’s disguise is discovered', 'Mulan defeats the Huns and saves the Emperor'],
      d23('mulan-film'), 'D23: her father is called to war; she disguises herself as a man and joins the army; the masquerade is revealed; she defeats the Hun invaders and saves the Emperor.', 'Main plot of the 1998 film'),
    order('depth3-disney-jungle-book-story', 2, 'Put these events from The Jungle Book (1967) in story order, earliest first.', ['Mowgli meets Baloo', 'Mowgli meets King Louie', 'Mowgli runs away alone', 'Mowgli defeats Shere Khan'],
      d23('jungle-book-the-film'), 'D23: Mowgli meets Baloo; after an encounter with King Louie he runs away; alone in the jungle he meets Shere Khan and, with his friends’ help, defeats the tiger.', 'Main plot of the 1967 film'),
    order('depth3-disney-princess-frog-story', 2, 'Put these events from The Princess and the Frog (2009) in story order, earliest first.', ['Prince Naveen is turned into a frog', 'Tiana meets the frog prince', 'Tiana kisses the frog', 'Tiana becomes a frog too'],
      d23('princess-and-the-frog-the-film'), 'D23: Tiana meets Prince Naveen, “who has been turned into a frog”; she falls for the “kiss the frog” line and becomes a frog herself with the kiss.', 'Opening act of the 2009 film'),
    // Orders, medium
    order('depth3-disney-pocahontas-story', 3, 'Put these events from Pocahontas (1995) in story order, earliest first.', ['Pocahontas meets Captain John Smith', 'Kocoum is killed', 'Pocahontas begs her father to spare Smith', 'Smith sails home to England'],
      d23('pocahontas-film'), 'D23: Pocahontas meets John Smith; Thomas kills Kocoum and Smith is condemned; Pocahontas begs Chief Powhatan to spare him; the wounded Smith must return to England.', 'Main plot of the 1995 film'),
    order('depth3-disney-hercules-story', 3, 'Put these events from Hercules (1997) in story order, earliest first.', ['Pain and Panic snatch baby Hercules', 'Hercules grows up on Earth', 'Hercules learns the truth about his birth', 'Phil trains Hercules as a hero'],
      d23('hercules-film'), 'D23: Pain and Panic abduct the infant; he is raised on Earth; as he grows up he discovers the truth about his origins and sets out to prove himself a hero with the help of Philoctetes.', 'Main plot of the 1997 film'),
    order('depth3-disney-tarzan-story', 3, 'Put these events from Tarzan (1999) in story order, earliest first.', ['Gorillas adopt the orphaned baby', 'Tarzan defeats the leopard Sabor', 'Jane’s expedition arrives', 'Tarzan uncovers Clayton’s plot'],
      d23('tarzan-film'), 'D23: the orphaned baby is raised by gorillas; he defeats Sabor; his world is turned upside down by the arrival of Clayton’s expedition with Jane; Clayton’s plot to harm the gorillas is discovered.', 'Main plot of the 1999 film'),
    order('depth3-disney-animation-2009-2021', 4, 'Order these Walt Disney Animation Studios films by release date, earliest first.', ['The Princess and the Frog', 'Wreck-It Ralph', 'Zootopia (Zootropolis)', 'Encanto'],
      [d23('princess-and-the-frog-the-film'), d23('wreck-it-ralph-film'), d23('zootopia-film'), d23('encanto-film')], 'D23 release dates: 25 November 2009; 2 November 2012; 4 March 2016; 24 November 2021.', 'US release dates'),
    order('depth3-disney-animation-1970-1981', 4, 'Order these Disney animated films from 1970 to 1981 by release date, earliest first.', ['The Aristocats', 'Robin Hood', 'The Rescuers', 'The Fox and the Hound'],
      [d23('aristocats-the-film'), d23('robin-hood-film'), d23('rescuers-the-film'), d23('fox-and-the-hound-the-film')], 'D23 release dates: 24 December 1970 (general release); 8 November 1973; 22 June 1977; 10 July 1981.', 'US general release'),
    // Orders, hard
    order('depth3-disney-character-debuts', 5, 'Order these Disney characters by their first cartoon appearance, earliest first.', ['Mickey Mouse', 'Pluto', 'Goofy', 'Donald Duck'],
      [d23('mickey-mouse'), d23('pluto'), d23('goofy'), d23('donald-duck')], 'D23: Mickey debuted in Steamboat Willie (1928); Pluto in The Chain Gang (1930); Goofy in Mickey’s Revue (1932); Donald in The Wise Little Hen (1934).', 'First screen appearance of each character'),
    order('depth3-disney-classics-release', 5, 'Order these Disney animated films by release date, earliest first.', ['Dumbo', 'Bambi', 'Peter Pan', 'The Jungle Book'],
      [d23('dumbo-film'), d23('bambi-film'), d23('peter-pan-film'), d23('jungle-book-the-film')], 'D23 release dates: 23 October 1941; August 1942; 5 February 1953; 18 October 1967.', 'Original release'),
    order('depth3-disney-1990s-release', 5, 'Order these 1990s Disney animated films by release date, earliest first.', ['Pocahontas', 'Hercules', 'Mulan', 'Tarzan'],
      [d23('pocahontas-film'), d23('hercules-film'), d23('mulan-film'), d23('tarzan-film')], 'D23 general releases: 23 June 1995; 27 June 1997; 19 June 1998; 18 June 1999.', 'US general release'),
    order('depth3-disney-runtimes', 6, 'Order these films by running time, shortest first.', ['Toy Story', 'Lilo & Stitch', 'Up', 'The Incredibles'],
      [d23('toy-story-film'), d23('lilo-stitch-film'), d23('up-film'), d23('incredibles-the-film')], 'D23 running times: Toy Story 81 min; Lilo & Stitch 85 min; Up 96 min; The Incredibles 115 min.', 'Theatrical running times listed by D23'),
    order('depth3-disney-walt-life', 5, 'Order these events in Walt Disney’s life, earliest first.', ['His family moves to Kansas City', 'He marries Lillian Bounds', 'He creates Mickey Mouse', 'Disneyland opens'],
      [d23('disney-walt'), d23('mickey-mouse')], 'D23: the family moved to Kansas City in 1911; Walt married Lillian Bounds in 1925; he created Mickey Mouse in 1928; Disneyland was built in 1955.', 'Walt Disney’s life, 1901–1966'),
  ],
  superheroes: [
    // Estimates, easy
    number('depth3-superheroes-web-shooters', 1, 'In Marvel comics, how many web-shooters does Peter Parker wear?', 2, 'web-shooters', 0, 10,
      marvelComics('characters/spider-man-peter-parker'), 'Marvel: he “designs and crafts two wrist-worn ‘web-shooters’”, strapped to both his wrists.', 'Peter Parker’s comic-book equipment'),
    number('depth3-superheroes-aquaman-seas', 2, 'DC calls Aquaman the king of how many seas?', 7, 'seas', 0, 20,
      dcCharacter('aquaman'), 'DC: “Monarch of the undersea realm of Atlantis and King of the Seven Seas”.', 'DC’s character profile'),
    number('depth3-superheroes-civil-war-camps', 2, 'In Captain America: Civil War (2016), into how many camps do the Avengers split?', 2, 'camps', 0, 10,
      marvelFilm('captain-america-civil-war'), 'Marvel: the new status quo fractures the Avengers, “resulting in two camps”, one led by Steve Rogers and the other following Tony Stark.', 'Marvel Studios’ 2016 film'),
    number('depth3-superheroes-flash-title-holders', 2, 'According to DC, how many men have held the title of the Flash, “The Fastest Man Alive”?', 3, 'men', 0, 10,
      dcCharacter('the-flash'), 'DC: “Three men have held the title of ‘The Fastest Man Alive’—Jay Garrick, Barry Allen and Wally West.”', 'DC’s character profile', edition),
    number('depth3-superheroes-xmen-first-class', 2, 'In Marvel comics, how many teenagers made up Professor X’s first class of X-Men?', 5, 'teenagers', 0, 20,
      marvelComics('teams-and-groups/x-men'), 'Marvel: “Professor Charles Xavier gathered five gifted teenagers to be his first class of students.”', 'The original X-Men'),
    // Estimates, medium
    number('depth3-superheroes-infinity-war-years', 3, 'Marvel describes Avengers: Infinity War (2018) as how many years in the making?', 10, 'years', 0, 50,
      marvelFilm('avengers-infinity-war'), 'Marvel: “An unprecedented cinematic journey ten years in the making”.', 'Marvel Studios’ description of the 2018 film'),
    number('depth3-superheroes-iron-man-helmet', 3, 'In Marvel comics, Iron Man’s helmet display gives Tony Stark how many degrees of vision?', 360, 'degrees', 0, 720,
      marvelComics('characters/iron-man-tony-stark'), 'Marvel: the helmet provides “a heads-up display that gives him 360-degree vision”.', 'Comic-book armour'),
    number('depth3-superheroes-avengers-founders', 3, 'In Marvel comics, how many heroes agreed to form the original Avengers team?', 5, 'heroes', 0, 20,
      marvelComics('teams-and-groups/avengers'), 'Marvel: “At Ant-Man’s suggestion, the five heroes agreed to form a team, and Wasp quickly named them ‘the Avengers’.”', 'Founding comic-book line-up'),
    number('depth3-superheroes-eternals-count', 4, 'How many Eternals does Marvel list as characters in Eternals (2021)?', 10, 'Eternals', 0, 30,
      marvelFilm('eternals'), 'Marvel’s film page lists Ajak, Druig, Gilgamesh, Ikaris, Kingo, Makkari, Phastos, Sersi, Sprite and Thena.', 'Characters listed on marvel.com for the 2021 film', derived('count of the ten listed Eternals = 10')),
    number('depth3-superheroes-groot-height', 4, 'In Marvel comics, how tall can Groot grow at full height, in feet?', 23, 'feet', 0, 100,
      marvelComics('characters/groot'), 'Marvel: “At full height, he can reach 23 feet tall and weigh 8,000 pounds.”', 'Comic-book Groot'),
    // Estimates, hard
    number('depth3-superheroes-endgame-film-count', 5, 'Marvel calls Avengers: Endgame (2019) the grand conclusion to how many films?', 22, 'films', 0, 60,
      marvelFilm('avengers-endgame'), 'Marvel: “Marvel Studios’ grand conclusion to twenty-two films, ‘Avengers: Endgame.’”', 'Marvel Studios’ description of the 2019 film'),
    number('depth3-superheroes-avengers-runtime', 6, 'How many minutes long is Marvel Studios’ The Avengers (2012)?', 143, 'minutes', 0, 300,
      marvelFilm('the-avengers'), 'Marvel’s film page lists a run time of 143 for The Avengers, released May 4, 2012.', 'Theatrical run time listed on marvel.com'),
    number('depth3-superheroes-spider-man-lift', 5, 'In Marvel comics, Spider-Man can lift nearly how many tons?', 10, 'tons', 0, 100,
      marvelComics('characters/spider-man-peter-parker'), 'Marvel: his strength allows him “to lift nearly 10 tons”.', 'Comic-book Peter Parker'),
    number('depth3-superheroes-steve-rogers-weight', 5, 'Before the Super Soldier serum, Marvel comics describe Steve Rogers as a weakling of how many pounds?', 98, 'pounds', 0, 300,
      marvelComics('characters/captain-america-steve-rogers'), 'Marvel: “the former ninety-eight-pound weakling” after the serum.', 'Comic-book origin'),
    number('depth3-superheroes-seven-spheres-years', 6, 'In Marvel comics, for how many years did Doctor Strange fight in the War of the Seven Spheres?', 5000, 'years', 0, 20000,
      marvelComics('characters/doctor-strange-stephen-strange'), 'Marvel: a conflict “he fought for five thousand years in another reality, yet which only transpired over several months on Earth.”', 'Time in the other reality'),
    // Orders, easy
    order('depth3-superheroes-spider-man-origin', 2, 'Put these steps in Spider-Man’s comic-book origin in story order, earliest first.', ['Peter is bitten by a spider', 'Peter wins a masked wrestling match', 'Peter lets a burglar escape', 'Uncle Ben is killed'],
      marvelComics('characters/spider-man-peter-parker'), 'Marvel: the bite at a science exhibition; testing his powers in a wrestling ring wearing a mask; letting a burglar escape; learning of Uncle Ben’s murder by the same burglar.', 'Original comic-book origin'),
    order('depth3-superheroes-iron-man-film-story', 1, 'Put these events from Iron Man (2008) in story order, earliest first.', ['Tony Stark is kidnapped', 'Tony builds a suit of armour', 'Tony escapes captivity', 'Tony uncovers a global plot'],
      marvelFilm('iron-man'), 'Marvel: Tony is kidnapped and forced to build a weapon; instead he builds a high-tech suit of armour and escapes; then he uncovers a nefarious plot with global implications.', 'Marvel Studios’ 2008 film'),
    order('depth3-superheroes-thor-film-story', 2, 'Put these events from Thor (2011) in story order, earliest first.', ['Thor is about to be crowned', 'Frost Giants enter the palace', 'Thor strikes back with brutality', 'Odin banishes Thor to Earth'],
      marvelFilm('thor'), 'Marvel: on the day he is to be crowned, the Frost Giants enter the palace; Thor reacts with brutality; as punishment Odin banishes him to Earth.', 'Marvel Studios’ 2011 film'),
    order('depth3-superheroes-green-lantern-origin', 2, 'Put these events in Hal Jordan’s Green Lantern origin in story order, earliest first.', ['Hal sees his father die in a crash', 'Hal becomes a test pilot', 'Hal finds Abin Sur’s crashed spaceship', 'Abin Sur gives Hal his power ring'],
      dcCharacter('green-lantern'), 'DC: Hal witnessed the death of his father, a pilot; as an adult and trained pilot he was summoned to Abin Sur’s crashed spaceship; upon his death Abin entrusted his ring to Hal.', 'DC’s character profile'),
    order('depth3-superheroes-guardians-film-story', 2, 'Put these events from Guardians of the Galaxy (2014) in story order, earliest first.', ['Peter Quill steals an orb', 'Ronan hunts Quill', 'Quill teams up with four misfits', 'Quill learns the orb’s true power'],
      marvelFilm('guardians-of-the-galaxy'), 'Marvel: Quill becomes the object of a bounty hunt after stealing an orb coveted by Ronan; to evade Ronan he forms a truce with Rocket, Groot, Gamora and Drax; then he discovers the orb’s true power.', 'Marvel Studios’ 2014 film'),
    // Orders, medium
    order('depth3-superheroes-winter-soldier-story', 3, 'Put these events from Captain America: The Winter Soldier (2014) in story order, earliest first.', ['Steve lives quietly in Washington, D.C.', 'A S.H.I.E.L.D. colleague is attacked', 'Steve joins forces with Black Widow', 'They enlist the Falcon'],
      marvelFilm('captain-america-the-winter-soldier'), 'Marvel: Steve is living quietly in Washington, D.C.; a S.H.I.E.L.D. colleague comes under attack; he joins forces with Black Widow; they enlist a new ally, the Falcon.', 'Marvel Studios’ 2014 film'),
    order('depth3-superheroes-captain-america-films', 3, 'Order these Captain America films by release date, earliest first.', ['Captain America: The First Avenger', 'Captain America: The Winter Soldier', 'Captain America: Civil War', 'Captain America: Brave New World'],
      [marvelFilm('captain-america-the-first-avenger'), marvelFilm('captain-america-the-winter-soldier'), marvelFilm('captain-america-civil-war'), marvelFilm('captain-america-brave-new-world')],
      'Marvel release dates: 22 July 2011; 4 April 2014; 6 May 2016; 14 February 2025.', 'US release dates on marvel.com'),
    order('depth3-superheroes-thor-films', 3, 'Order these Thor films by release date, earliest first.', ['Thor', 'Thor: The Dark World', 'Thor: Ragnarok', 'Thor: Love and Thunder'],
      [marvelFilm('thor'), marvelFilm('thor-the-dark-world'), marvelFilm('thor-ragnarok'), marvelFilm('thor-love-and-thunder')], 'Marvel release dates: 6 May 2011; 8 November 2013; 3 November 2017; 8 July 2022.', 'US release dates on marvel.com'),
    order('depth3-superheroes-iron-man-films', 4, 'Order these films featuring Tony Stark by release date, earliest first.', ['Iron Man', 'Iron Man 2', 'Iron Man 3', 'Avengers: Endgame'],
      [marvelFilm('iron-man'), marvelFilm('iron-man-2'), marvelFilm('iron-man-3'), marvelFilm('avengers-endgame')], 'Marvel release dates: 2 May 2008; 7 May 2010; 3 May 2013; 26 April 2019.', 'US release dates on marvel.com'),
    order('depth3-superheroes-spider-man-films', 4, 'Order these films featuring Tom Holland’s Spider-Man by release date, earliest first.', ['Captain America: Civil War', 'Spider-Man: Homecoming', 'Spider-Man: Far From Home', 'Spider-Man: No Way Home'],
      [marvelFilm('captain-america-civil-war'), marvelFilm('spider-man-homecoming'), marvelFilm('spider-man-far-from-home'), marvelFilm('spider-man-no-way-home')],
      'Marvel: Homecoming notes his debut in Captain America: Civil War. Release dates: 6 May 2016; 7 July 2017; 2 July 2019; 17 December 2021.', 'US release dates on marvel.com'),
    // Orders, hard
    order('depth3-superheroes-2019-2021-releases', 5, 'Order these Marvel Studios films from 2019 to 2021 by release date, earliest first.', ['Captain Marvel', 'Black Widow', 'Shang-Chi and the Legend of the Ten Rings', 'Eternals'],
      [marvelFilm('captain-marvel'), marvelFilm('black-widow'), marvelFilm('shang-chi-and-the-legend-of-the-ten-rings'), marvelFilm('eternals')], 'Marvel release dates: 8 March 2019; 9 July 2021; 3 September 2021; 5 November 2021.', 'US release dates on marvel.com'),
    order('depth3-superheroes-runtimes', 6, 'Order these Marvel Studios films by running time, shortest first.', ['Thor: The Dark World', 'Guardians of the Galaxy', 'Black Panther', 'Captain America: Civil War'],
      [marvelFilm('thor-the-dark-world'), marvelFilm('guardians-of-the-galaxy'), marvelFilm('black-panther'), marvelFilm('captain-america-civil-war')], 'Marvel run times: 112, 121, 134 and 147 minutes.', 'Run times listed on marvel.com'),
    order('depth3-superheroes-hulk-origin', 5, 'Put these steps in the Hulk’s comic-book origin in story order, earliest first.', ['Rick Jones wanders onto the test site', 'The gamma bomb explodes', 'Banner turns into a grey monster', 'The Hulk’s skin turns green'],
      marvelComics('characters/hulk-bruce-banner'), 'Marvel: Rick Jones wandered onto the test field; the bomb exploded, bathing Banner in radiation; he later transformed into a large, grey monstrosity; the Hulk was “now with green skin, rather than grey”.', 'Original comic-book origin'),
    order('depth3-superheroes-avengers-era-releases', 5, 'Order these Marvel Studios films from 2008 to 2018 by release date, earliest first.', ['The Incredible Hulk', 'The Avengers', 'Avengers: Age of Ultron', 'Avengers: Infinity War'],
      [marvelFilm('the-incredible-hulk'), marvelFilm('the-avengers'), marvelFilm('avengers-age-of-ultron'), marvelFilm('avengers-infinity-war')], 'Marvel release dates: 13 June 2008; 4 May 2012; 1 May 2015; 27 April 2018.', 'US release dates on marvel.com'),
    order('depth3-superheroes-runtimes-longest', 6, 'Order these Marvel Studios films by running time, longest first.', ['Avengers: Infinity War', 'Captain America: The Winter Soldier', 'Spider-Man: Homecoming', 'Iron Man'],
      [marvelFilm('avengers-infinity-war'), marvelFilm('captain-america-the-winter-soldier'), marvelFilm('spider-man-homecoming'), marvelFilm('iron-man')], 'Marvel run times: 149, 136, 133 and 126 minutes.', 'Run times listed on marvel.com'),
  ],
};

for (const entries of Object.values(reviewedDepth3December1)) Object.freeze(entries);
Object.freeze(reviewedDepth3December1);
