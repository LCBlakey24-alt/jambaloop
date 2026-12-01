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
};

for (const entries of Object.values(reviewedDepth3December1)) Object.freeze(entries);
Object.freeze(reviewedDepth3December1);
