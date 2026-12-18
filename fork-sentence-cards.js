// Fork in the Tracks: sentence-chain decks.
// Every round is assembled as A + B + C. A is a complete opening clause;
// B is a complete clause introduced by ", but"; C is a dependent clause
// introduced by ", although". This fixed grammar makes every cross-combination
// structurally valid without relying on a card-specific match.

// Retain the two ingredients on the server so an offer can vary both of them.
const ingredients = new Map();
const combine = (left, right, make) => Object.freeze(left.flatMap(a => right.map(b => {
  const card = make(a,b);
  ingredients.set(card,[a,b]);
  return card;
})));

export function variedForkOffer(shuffled, remaining = []) {
  const cards = [...remaining], subjects = new Set(), payoffs = new Set();
  function add(card) {
    const [subject,payoff] = ingredients.get(card) ?? [card,card];
    if (subjects.has(subject) || payoffs.has(payoff)) return;
    subjects.add(subject);
    payoffs.add(payoff);
    if (!cards.includes(card)) cards.push(card);
  }
  remaining.forEach(add);
  for (const card of shuffled) {
    if (cards.length === 6) break;
    add(card);
  }
  // Near exhaustion an unseen combination takes priority over variety.
  for (const card of shuffled) {
    if (cards.length === 6) break;
    if (!cards.includes(card)) cards.push(card);
  }
  return cards;
}

// Each place is the trolley's potential destination. The last clause gives
// the Driver a reason to spare that same place, whatever the rival played.
// Use bare singular subjects. The template supplies the article exactly once.
const familyPlaces = [
  'community centre','animal shelter','village library','science museum','seaside hotel',
  'cinema','retirement home','swimming pool','wildlife park','football club',
  'theme park','charity shop','soup kitchen','space lab','holiday camp',
  'public garden','railway station','newspaper office','wedding venue','dog salon'
];
const familyOpeners = [
  'give everyone free breakfast','find homes for abandoned pets',
  'teach shy adults how to make friends','give free lessons for life',
  'match lonely neighbours with pen pals','give night workers a quiet place to nap',
  'throw a party for the whole town','make Mondays a holiday',
  'bring the neighbours together','give every stray a second chance',
  'build a rocket with the local school','give lost toys a home',
  'serve the best chips in the county','keep local legends alive',
  'throw birthdays for rescue dogs','keep everyone warm in winter',
  'lend out bikes for free','send families on treasure hunts',
  'pay for the last bus home','run free weekend trips',
  'teach robots basic manners','look after rare owls',
  'give free haircuts','bring back proper playgrounds',
  'make sure nobody eats lunch alone','lend out musical instruments',
  'rescue the old town hall','teach students to cook',
  'bring the high street back to life','give lost penguins a safe haven',
  'run a race where the last person wins','host a screen-free Sunday lunch',
  'give local bands their first gig','hand out emergency biscuits',
  'pay for a new rescue boat','give every visitor a medal',
  'train guide dogs for free','bring free shows to the village',
  'build a secret den for children','give prizes for acts of kindness'
];
const familyRoles = [
  'manager','head teacher','caretaker','mayor','chef','lifeguard','librarian','volunteer','accountant','mascot',
  'security guard','tour guide','groundskeeper','plumber','bus driver','receptionist','chairperson','dog trainer','fitness coach','janitor'
];
const familySchemes = [
  'has swapped every chair for a beanbag','trains pigeons to issue parking fines',
  'has spent the biscuit fund on a wig','makes everyone wear matching socks',
  'is digging a tunnel to the bakery','lets the ducks run the place',
  'uses a treasure map as a staff handbook','turns every meeting into a dance-off',
  'hides the good teabags','makes you fill in a form to get a form',
  'plays the bagpipes at dawn','has put a goldfish in charge',
  'charges extra for eye contact','runs a midnight cheese exchange',
  'gives pep talks in the toilets','has taught the copier to demand a holiday',
  'sells tickets to an imaginary concert','has made napping a competitive sport',
  'gives the office plants voting rights','makes you call the kettle Your Majesty',
  'moves the building two inches every night','recruits squirrels as unpaid interns',
  'bans sensible shoes','puts lost property on public display',
  'makes staff speak only through kazoos','pins rumours on the noticeboard',
  'is investigating every missing spoon','makes staff train for an egg race',
  'gives every visitor a different fake name','has installed a door that goes nowhere',
  'has taught the snack machine to judge you','has a committee to police the committee',
  'sends visitors home via the gift shop','has hired a motivational ferret',
  'uses rude limericks as passwords','makes staff whisper like spies',
  'hides a tiny trumpet in every desk','makes the lift stop at imaginary floors',
  'has flooded the car park for a pool','keeps forty-seven goats in the lobby'
];
const familyTownSubjects = [
  'local council','caretaker','village choir','football team','town dentist','neighbourhood watch',
  'retired magician','last dodo','gardening club','bus driver','drama society',
  'fairy godmother','chess champion','postie','allotment owner','oldest tortoise',
  'weather presenter','dinner lady','detective club','mayor'
];
const familyTownPayoffs = [
  'has hidden a cure for hiccups there','keeps the emergency biscuits there',
  'runs a free Tuesday club there','has built a moon rocket there',
  'has planted a money tree there','keeps the town’s only stapler there',
  'is sheltering lost kittens there','has booked it for a charity circus',
  'runs a free music school there','stores a lifetime of cheese there',
  'has finally found a home there','is guarding a golden egg there',
  'runs a toy bank there','lends umbrellas there on rainy days',
  'hosts a weekly nap club there','teaches free comedy classes there',
  'runs a secret kindness club there','keeps the last golden potato there',
  'has found buried treasure there','has found a Roman mosaic there',
  'feeds hungry visitors there','has saved a seat there for you',
  'uses it to train rescue dogs','serves free soup there in winter',
  'has a nest of rare pigeons there','hosts a free pudding night there',
  'trains champion racing snails there','holds free dance lessons there',
  'has built a custard fountain there','runs a book club there for dogs',
  'has agreed a peace deal there','has stashed the royal jewels there',
  'holds a charity raffle there','trains future astronauts there',
  'uses it to keep the village safe','has left a winning ticket inside',
  'stores the Christmas lights there','runs a recycling club there',
  'is about to get a medal there','grows prize peas there for charity'
];

const adultPlaces = [
  'members’ club','wellness retreat','tax haven','influencer school','casino',
  'divorce hotel','apology factory','survival camp','nightclub','spin academy',
  'budget motel','reality TV studio','payday loan shop','yacht club','boardroom',
  'comedy club','prison spa','crypto exchange','dating agency','tabloid office'
];
const adultOpeners = [
  'teach the rich about consequences','offer therapy for bad decisions',
  'pay off your worst impulse buy','give washed-up stars a day job',
  'take in anyone barred from the pub','rate celebrity apologies out of ten',
  'get politicians to answer questions','make billionaires live on minimum wage',
  'teach bosses to say please','deliver breakfast to the hungover',
  'make bad choices tax deductible','help influencers log off',
  'pay for awkward breakups','show landlords how a boiler works',
  'wipe your worst haircut off the web','expose a council scandal',
  'offer free legal advice after midnight','pay off your first failed business',
  'teach the rich how to queue','give cancelled mascots a pension',
  'write convincing sick notes','clean up after the town’s stag dos',
  'undo your worst group chat message','make professional liars tell the truth',
  'make bad bosses do their own paperwork','erase your search history',
  'give free coffee to anyone with regrets','teach executives to use a microwave',
  'turn your worst date into a podcast','give banned pub singers a second chance',
  'cover the cost of tattoo removal','pay the fines for your wildest night out',
  'give failed politicians honest jobs','force the rich to say sorry on camera',
  'teach school bullies some manners','block every call from your ex',
  'erase the staff party footage','find jobs for masters of the fake excuse',
  'turn village gossip into cash','delete drunk texts before they arrive'
];
const adultRoles = [
  'landlord','spin doctor','influencer','owner','tax adviser','gossip editor','promoter','crypto guru',
  'celebrity chef','lawyer','TV producer','self-help guru','wedding DJ','bouncer','estate agent',
  'consultant','ex-mayor','manager','life coach','founder'
];
const adultSchemes = [
  'has sold the fire exits to a sponsor','sells fake bail money to tourists',
  'charges rent for the staff fridge','has put the toilets behind a paywall',
  'pays the staff in exposure','has moved the pension fund offshore',
  'sells hangovers as a detox package','reads your private messages on stage',
  'is turning the loo into a VIP lounge','charges a cancellation fee if you quit',
  'has swapped the staff handbook for alibis','sells the boss’s bathwater as an asset',
  'makes staff clap when the boss walks in','buys helicopters with charity funds',
  'has sold the burglar alarm code','runs a course in dodging blame',
  'hides the debts in a novelty coffin','has replaced every contract with an IOU',
  'charges the cleaners rent for the cupboard','posts staff arguments online',
  'has put a raccoon in charge of payroll','sells tickets to the staff party',
  'runs a casino in the staff kitchen','has hired a hen party as the board',
  'makes staff pass a lie test before lunch','is auctioning off your dignity',
  'blew the petty cash on a racing pigeon','charges the staff to leave',
  'is selling your diary to the tabloids','charges extra for a convincing apology',
  'has booked a tax audit as a team treat','runs a pyramid scheme for interns',
  'has blown the wages on a hot tub','pays bonuses in expired meal deals',
  'is selling the CCTV tapes to your ex','has replaced the tips jar with a shredder',
  'keeps the tips in a private bar tab','has made sober karaoke compulsory',
  'livestreams every disciplinary hearing','rents out the staff room by the minute'
];
const adultSubjects = [
  'pub landlord','councillor','wellness guru','club owner','tabloid editor',
  'crypto millionaire','board of directors','reality star','dodgy promoter',
  'tax inspector','parking warden','billionaire’s chef','wedding DJ',
  'talent show judge','estate agent','life coach','influencer',
  'property developer','TV psychic','raffle organiser'
];
const adultPayoffs = [
  'has left the emergency gin inside','has stashed a tax refund for you there',
  'is holding your boss to account there','serves free prosecco there',
  'has hidden your ex’s diary there','keeps the keys to a yacht inside',
  'is about to confess everything there','runs a karaoke bar there for singles',
  'has hidden your pension cheque there','lets you park there for free',
  'will expose a corrupt boss there','records a true crime podcast there',
  'has locked your worst secrets inside','will host your stag do there for free',
  'hands out free alibis there','serves double measures there for free',
  'keeps a year’s supply of pies there','will trap a tax cheat there tonight',
  'stores free furniture there','hosts a club there for banned diners',
  'has stored your winning ticket there','has hidden the blackmail files there',
  'has buried your old work emails there','offers a soundproof loo there',
  'runs a late-night kebab bar there','will cancel your debts if it survives',
  'can prove your innocence there','has a free hangover cure there',
  'will refund your bar bill there','hosts a charity drag show there',
  'will pay your legal fees if it stays','has built a rent-free flat there',
  'serves free sausage rolls there','has proof of a parking scam inside',
  'runs a free bar there on Fridays','has hidden a union fund there',
  'keeps a spare getaway car there','has locked up the party photos there',
  'teaches basic decency there for free','serves the last cheap pint there'
];

function makeEdition(places, openings, roles, schemes, subjects, payoffs) {
  return Object.freeze({
    opening: combine(places, openings, (place, purpose) => `A new ${place} will ${purpose}`),
    continuation: combine(roles, schemes, (role, scheme) => `, but its ${role} ${scheme}`),
    twist: combine(subjects, payoffs, (subject, payoff) => `, although the ${subject} ${payoff}`),
  });
}

export const forkSentenceDecks = Object.freeze({
  family: makeEdition(familyPlaces, familyOpeners, familyRoles, familySchemes, familyTownSubjects, familyTownPayoffs),
  afterDark: makeEdition(adultPlaces, adultOpeners, adultRoles, adultSchemes, adultSubjects, adultPayoffs),
});

export const forkSentenceStages = Object.freeze([
  {kind:'opening',title:'Set the scene',prompt:'Give the Driver a reason to spare your track.'},
  {kind:'continuation',title:'Make things worse',prompt:'Sabotage the other track with a complication.'},
  {kind:'twist',title:'Add the final twist',prompt:'Defend your own track with one last twist.'}
]);

export function forkSentence(tiles, track = 'A') {
  if (!Array.isArray(tiles) || tiles.length !== 3 || tiles.some(tile => typeof tile !== 'string'))
    throw new TypeError('A Fork in the Tracks sentence needs exactly three text tiles.');
  const [opening, continuation, twist] = tiles.map(tile => tile.trim());
  if (!/^[A-Z].+/.test(opening) || !/^, but .+/.test(continuation) || !/^, although .+/.test(twist))
    throw new TypeError('Tiles must be placed in opening, continuation, and final-twist positions.');
  return `Track ${track}: ${opening.replace(/[.!?]+$/, '')}${continuation}${twist}.`;
}

export function validateForkSentenceDecks(decks = forkSentenceDecks) {
  const errors = [];
  for (const [edition, slots] of Object.entries(decks)) {
    for (const [slot, cards] of Object.entries(slots)) {
      if (!Array.isArray(cards) || cards.length !== 800) errors.push(`${edition}.${slot}: expected 800 cards`);
      if (new Set(cards).size !== cards.length) errors.push(`${edition}.${slot}: duplicate cards`);
      for (const card of cards) {
        if (typeof card !== 'string' || card.length < 20 || card.length > 72 || /[.!?]$/.test(card))
          errors.push(`${edition}.${slot}: invalid card ending or length: ${card}`);
        if (slot === 'continuation' && !/^, but .+/.test(card)) errors.push(`${edition}.continuation: bad connector: ${card}`);
        if (slot === 'twist' && !/^, although .+/.test(card)) errors.push(`${edition}.twist: bad connector: ${card}`);
        if (slot === 'opening' && !/^[A-Z].+/.test(card)) errors.push(`${edition}.opening: bad opening: ${card}`);
      }
    }
  }
  return errors;
}
