// IDs identify the underlying fact, independently of the prompt wording.
const metObject = id => 'https://www.metmuseum.org/art/collection/search/' + id;
const metEssay = slug => 'https://www.metmuseum.org/essays/' + slug;
const fide = 'https://handbook.fide.com/chapter/E012023';
const othello = 'https://www.worldothello.org/about/about-othello/othello-rules/official-rules/english';
const catan = 'https://www.catan.com/catan';
const uno = 'https://service.mattel.com/instruction_sheets/UNO%20Basic%20IS.pdf';

const art = [
  {
    id: 'met-william-lotus', difficulty: 3, type: 'choice',
    prompt: 'Which water plants are painted on William, the blue Egyptian hippo at The Met?',
    answer: 'Lotuses', distractors: ['Papyrus reeds', 'Cattails', 'Water hyacinths'],
    source: metObject(544227), evidence: 'The object description identifies the plants painted beneath the glaze as lotuses.',
  },
  {
    id: 'hokusai-fuji-title-number', difficulty: 3, type: 'estimate',
    prompt: 'The series containing Hokusai’s Great Wave is called how many Views of Mount Fuji?',
    answer: 36, unit: 'views in the title', min: 0, max: 100,
    source: metObject(45434), evidence: 'The catalogue title names the series Thirty-six Views of Mount Fuji. The question asks for the title.',
  },
  {
    id: 'cole-oxbow-self-portrait', difficulty: 4, type: 'choice',
    prompt: 'Who is the tiny figure looking up from a sketch near the bottom of Thomas Cole’s The Oxbow?',
    answer: 'Cole himself', distractors: ['His father', 'His art dealer', 'His painting pupil'],
    source: metObject(10497), evidence: 'The museum identifies the lower-centre figure as the artist pausing from his sketch.',
  },
  {
    id: 'dendur-pharaoh-augustus', difficulty: 5, type: 'choice',
    prompt: 'Which Roman emperor appears dressed as a pharaoh on the Temple of Dendur?',
    answer: 'Augustus', distractors: ['Trajan', 'Hadrian', 'Claudius'],
    source: metObject(547802), evidence: 'The Met identifies the ruler offering to deities on the temple walls as Caesar Augustus.',
  },
  {
    id: 'medieval-window-cames-lead', difficulty: 3, type: 'choice',
    prompt: 'Which metal forms the H-shaped strips holding individual panes in a medieval stained-glass window?',
    answer: 'Lead', distractors: ['Iron', 'Copper', 'Tin'],
    source: metEssay('stained-glass-in-medieval-europe'),
    evidence: 'The assembly section identifies the H-shaped cames as lead. Iron stabilises the finished panel as an outer frame.',
  },
  {
    id: 'greek-solid-lost-wax-order', difficulty: 4, type: 'order',
    prompt: 'Put these steps of ancient Greek solid lost-wax bronze casting in workshop order.',
    answer: ['Shape the wax model', 'Cover the model in clay', 'Heat out the wax', 'Pour in molten bronze'],
    source: metEssay('the-technique-of-bronze-statuary-in-ancient-greece'),
    evidence: 'The account of the solid method gives a wax model, clay enclosure, heating to empty the mould, then pouring the metal.',
  },
  {
    id: 'ukiyoe-block-cherry', difficulty: 5, type: 'choice',
    prompt: 'Which wood did ukiyo-e carvers usually use for a Japanese print block, according to The Met?',
    answer: 'Cherry', distractors: ['Cedar', 'Pine', 'Maple'],
    source: metEssay('woodblock-prints-in-the-ukiyo-e-style'),
    evidence: 'The production account specifies that the carver’s wooden block was usually cherry wood.',
  },
  {
    id: 'van-gogh-met-irises-colour', difficulty: 4, type: 'choice',
    prompt: 'Before a red pigment faded, what colour were the flowers meant to be in Van Gogh’s Irises at The Met?',
    answer: 'Violet', distractors: ['Orange', 'Yellow', 'Scarlet'],
    source: metObject(436528), evidence: 'The catalogue identifies the intended flowers as violet, set against a pink ground, and describes the fading red pigment.',
  },
  {
    id: 'vermeer-pitcher-gilt-silver', difficulty: 6, type: 'choice',
    prompt: 'In Vermeer’s Young Woman with a Water Pitcher, what are the pitcher and basin made of?',
    answer: 'Gilt silver', distractors: ['Glazed earthenware', 'Polished copper', 'Tin-plated iron'],
    source: metObject(437881), evidence: 'The museum describes both vessels used by the woman as gilt silver.',
  },
  {
    id: 'benin-idia-mask-ivory', difficulty: 3, type: 'boolean',
    prompt: 'The Met’s Benin pendant mask of Queen Mother Idia is carved from ivory.',
    answer: true, source: metObject(318622),
    evidence: 'The object record identifies the carved mask as ivory and separately describes its metal inlay.',
  },
  {
    id: 'kimkim-jug-origin', difficulty: 4, type: 'choice',
    prompt: 'What everyday container originally became a Nigerian udu drum when makers added a second hole?',
    answer: 'A water jug', distractors: ['A grain jar', 'A cooking pot', 'A lamp for oil'],
    source: metObject(503370), evidence: 'The Kimkim catalogue notes that these pottery drums were originally water jugs with an extra hole.',
  },
  {
    id: 'david-death-socrates-cup', difficulty: 3, type: 'choice',
    prompt: 'In Jacques Louis David’s The Death of Socrates, what is in the cup Socrates reaches for?',
    answer: 'Hemlock', distractors: ['Aconite', 'Belladonna', 'Foxglove'],
    source: metObject(436105), evidence: 'The museum’s account identifies the fatal drink Socrates is about to take as hemlock.',
  },
];

const games = [
  {
    id: 'fide-queenside-castling-symbol', difficulty: 4, type: 'choice',
    prompt: 'In FIDE chess notation, what move does 0-0-0 record?',
    answer: 'Queenside castling', distractors: ['Kingside castling', 'En passant', 'Pawn promotion'],
    source: fide, evidence: 'Appendix C.13.2 defines 0-0-0 as castling with the a-file rook, on the queenside.',
  },
  {
    id: 'fide-promotion-second-queen', difficulty: 3, type: 'boolean',
    prompt: 'In standard chess, you must lose your original queen before promoting a pawn to another queen.',
    answer: false, source: fide, evidence: 'Articles 3.7.3.3–4 allow promotion to a queen and explicitly remove any requirement that the piece was previously captured.',
  },
  {
    id: 'fide-files-white-order', difficulty: 2, type: 'order',
    prompt: 'Looking from White’s side of a chessboard, put these squares in order from left to right.',
    answer: ['b6', 'd4', 'f1', 'h3'], source: fide,
    evidence: 'Appendix C.5 labels the eight files a to h from White’s left. Each selected square is in a different file.',
  },
  {
    id: 'othello-black-opens', difficulty: 2, type: 'boolean',
    prompt: 'Under the official rules of Othello, Black makes the opening move.',
    answer: true, source: othello, evidence: 'Rule 1 assigns the first move to Black.',
  },
  {
    id: 'othello-no-flip-must-pass', difficulty: 3, type: 'choice',
    prompt: 'It’s your Othello turn. You cannot flip any opponent’s disc, but your opponent can. What happens?',
    answer: 'Your opponent takes the turn', distractors: ['You place a disc without flipping', 'You remove one of your own discs', 'The game ends immediately'],
    source: othello, evidence: 'Rule 2 makes a player with no outflanking move forfeit that turn to the opponent.',
  },
  {
    id: 'backgammon-single-checker-blot', difficulty: 5, type: 'choice',
    prompt: 'In backgammon, what is a point occupied by just one checker called?',
    answer: 'A blot', distractors: ['A pip', 'A prime', 'A bar'],
    source: 'https://usbgf.org/backgammon-basics-how-to-play/', evidence: 'The US Backgammon Federation defines a point with a single checker as a blot in its section on hitting and entering.',
  },
  {
    id: 'catan-base-pasture-wool', difficulty: 2, type: 'choice',
    prompt: 'When a pasture produces in the CATAN base game, which resource do neighbouring settlements collect?',
    answer: 'Wool', distractors: ['Grain', 'Ore', 'Lumber'],
    source: catan, evidence: 'The publisher’s base-game introduction pairs pastures with wool, fields with grain, mountains with ore and forests with lumber.',
  },
  {
    id: 'catan-base-winning-target', difficulty: 3, type: 'estimate',
    prompt: 'How many victory points do you need to reach to win the standard CATAN base game on your turn?',
    answer: 10, unit: 'victory points', min: 0, max: 25,
    source: catan, evidence: 'The base-game introduction sets the winning target at ten victory points.',
  },
  {
    id: 'uno-basic-wild-value', difficulty: 4, type: 'estimate',
    prompt: 'Using Mattel’s Basic UNO scoring, how many points is a plain Wild left in an opponent’s hand worth?',
    answer: 50, unit: 'points', min: 0, max: 100,
    source: uno, evidence: 'The English scoring table lists Wild at 50 points. It gives the same value to Wild Draw Four.',
  },
  {
    id: 'uno-basic-reverse-direction', difficulty: 1, type: 'choice',
    prompt: 'Four friends are playing Basic UNO clockwise. Which card switches play to anticlockwise?',
    answer: 'Reverse', distractors: ['Skip', 'Draw Two', 'Wild'],
    source: uno, evidence: 'The Reverse Card rule switches the direction of play. The other three named cards have different listed actions.',
  },
  {
    id: 'ticket-legacy-west-campaign-length', difficulty: 5, type: 'estimate',
    prompt: 'How many games make up the planned Ticket to Ride Legacy: Legends of the West campaign?',
    answer: 12, unit: 'games', min: 0, max: 30,
    source: 'https://www.daysofwonder.com/game/ticket-to-ride-legends-of-the-west/',
    evidence: 'Days of Wonder distinguishes the twelve-game Legacy campaign from further games possible on the finished board.',
  },
  {
    id: 'wca-2026-fewest-moves-limit', difficulty: 6, type: 'estimate',
    prompt: 'Under the April 2026 World Cube Association rules, how many minutes are allowed for one 3×3×3 Fewest Moves attempt?',
    answer: 60, unit: 'minutes', min: 0, max: 120,
    source: 'https://github.com/thewca/wca-regulations/blob/415be0875246ba1c946a4d65eaa595f8d14e1a84/wca-regulations.md#L757',
    evidence: 'Article E2b of the published April 1, 2026 regulations gives all competitors 60 minutes to find and write a solution.',
  },
];

export const reviewedArtGames = Object.fromEntries(Object.entries({ art, games }).map(([topic, entries]) => [
  topic,
  entries.map(entry => ({
    ...entry, status: 'verified', verifiedOn: '2026-11-29',
    // Unversioned game rules may change. The WCA question names a specific edition.
    mayChange: topic === 'games' && !['wca-2026-fewest-moves-limit', 'ticket-legacy-west-campaign-length'].includes(entry.id),
  })),
]));
