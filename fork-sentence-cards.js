// Fork in the Tracks: sentence-chain decks.
// Every round is assembled as A + B + C. A is a complete opening clause;
// B is a complete clause introduced by ", but"; C is a dependent clause
// introduced by ", although". This fixed grammar makes every cross-combination
// structurally valid without relying on a card-specific match.

const combine = (left, right, make) => Object.freeze(left.flatMap(a => right.map(b => make(a, b))));

const familyPlaces = [
  'community centre','animal rescue shelter','tiny village library','children’s science museum','seaside hotel',
  'independent cinema','retirement home','school swimming pool','wildlife sanctuary','local football club',
  'theme park','charity shop','mobile soup kitchen','space research lab','holiday camp',
  'public garden','railway station','newspaper office','wedding venue','dog grooming salon'
];
const familyOpeners = [
  'give everyone free breakfast','find homes for abandoned pets','teach adults how to make friends','provide free lessons for life',
  'make the world a little kinder','help people finally get some sleep','give the whole town something to celebrate',
  'make Mondays considerably less awful','bring the neighbours together','offer a second chance to anyone who needs one',
  'make learning ridiculously fun','give lost toys a place to live','serve the best chips in the county','keep local legends alive',
  'make every birthday unforgettable','provide somewhere warm during winter','help people rediscover their hobbies',
  'give every visitor a proper adventure','make public transport slightly less miserable','put an end to boring weekends',
  'teach robots basic manners','protect the town’s most unusual residents','offer completely free haircuts','bring back proper playgrounds',
  'make sure nobody eats lunch alone','give everyone access to musical instruments','turn old buildings into useful spaces',
  'help people learn to cook','make the high street interesting again','provide a safe place for lost penguins',
  'organise the world’s friendliest competition','give everyone a reason to switch off their phone',
  'make the local area famous for something good','offer emergency supplies of biscuits',
  'give the community a much-needed fresh start','make every visitor feel important',
  'help the town survive another winter','bring free entertainment to the village',
  'give children somewhere brilliant to explore','make kindness an actual local policy'
];
const familyRoles = [
  'manager','head teacher','caretaker','mayor','chef','lifeguard','librarian','volunteer coordinator','accountant','mascot',
  'security guard','tour guide','groundskeeper','plumber','bus driver','receptionist','committee chair','dog trainer','fitness instructor','janitor'
];
const familySchemes = [
  'replacing every chair with a beanbag','training the pigeons to deliver parking tickets','selling the entire biscuit budget on the black market',
  'making everyone wear matching socks','building a secret tunnel to the nearest bakery','teaching the ducks to run the place',
  'replacing the staff handbook with a treasure map','turning every meeting into a dance-off','hiding the good teabags from everyone',
  'creating an unnecessarily complicated loyalty scheme','making the fire alarm play party music','appointing a goldfish as deputy manager',
  'charging people extra for eye contact','organising a midnight cheese exchange','replacing the toilets with motivational speeches',
  'teaching the photocopier to demand annual leave','selling fake tickets to an imaginary concert','starting a competitive nap league',
  'giving the office plants voting rights','making everyone address the kettle as Your Majesty',
  'secretly moving the building two inches every night','recruiting squirrels as unpaid interns','banning sensible footwear',
  'turning the lost property box into a museum','making the staff communicate only through kazoo',
  'replacing the noticeboard with a conspiracy wall','starting a very serious investigation into missing spoons',
  'making the whole team train for an egg-and-spoon marathon','giving every visitor a different fake name',
  'installing a revolving door that goes nowhere','teaching the vending machine to judge people',
  'creating a committee to investigate the committee','making the fire exit lead to a gift shop',
  'hiring a motivational ferret','replacing all passwords with rude limericks',
  'training the entire staff to communicate in dramatic whispers','hiding a tiny trumpet in every desk',
  'making the building’s lift stop only at imaginary floors','turning the car park into a paddling pool','secretly adopting forty-seven goats'
];
const familyTownSubjects = [
  'local council','school caretaker','village choir','football team','town’s only dentist','neighbourhood watch',
  'retired magician','local seagull population','community gardening club','bus timetable','amateur drama society',
  'church bell','junior chess champion','parish newsletter','mystery allotment owner','town’s oldest tortoise',
  'local weather presenter','school dinner team','amateur detective club','mayor’s enormous hat'
];
const familyTownPayoffs = [
  'has been elected chair of the universe','has already eaten the emergency biscuits','has discovered that Tuesdays are legally optional',
  'has started charging rent to the moon','has mistaken the mayor for a garden ornament','has hidden the town’s only working stapler',
  'has declared war on garden gnomes','has accidentally booked the village for a travelling circus',
  'has replaced the national anthem with a kazoo solo','has discovered a suspicious amount of cheese under the floor',
  'has entered the wrong competition and is somehow winning','has made a legally binding promise to a goose',
  'has been secretly running the local economy in coupons','has built a throne out of lost umbrellas',
  'has started a petition to make naps compulsory','has taught the traffic lights to tell jokes',
  'has been sending anonymous compliments to the postman','has replaced every clock with a potato',
  'has mistaken a wheelie bin for a visiting dignitary','has accidentally made the village famous online',
  'has started a support group for abandoned sandwiches','has hidden a second village inside the first one',
  'has demanded a rematch against the village scarecrow','has turned the public fountain into a soup dispenser',
  'has appointed a very confident pigeon as spokesperson','has put the entire town on a strict pudding diet',
  'has been secretly training for the World Snail Racing Championship','has mistaken a fire drill for a conga lesson',
  'has discovered that the local statue is full of custard','has started a book club that only reads takeaway menus',
  'has arranged a diplomatic summit with the ducks','has replaced the village sign with a giant cheese',
  'has been selling the same raffle ticket for eleven years','has made the local bus driver an honorary astronaut',
  'has declared the village car park an independent nation','has started a very suspicious collection of spoons',
  'has found the missing Christmas decorations in July','has made the town’s pigeons responsible for recycling',
  'has entered the local scarecrow in a beauty pageant','has discovered the secret to perfectly round peas'
];

const adultPlaces = [
  'private members’ club','failed wellness retreat','luxury tax-dodging resort','influencer rehabilitation centre','dodgy casino',
  'celebrity divorce hotel','corporate apology factory','billionaire survival camp','nightclub with a suspicious basement',
  'political spin academy','haunted budget motel','disgraced reality-show mansion','dodgy payday-loan office',
  'exclusive yacht club','shady business conference','underground comedy club','luxury prison spa',
  'failed crypto exchange','very questionable dating agency','tabloid newspaper headquarters'
];
const adultOpeners = [
  'teach rich people what consequences feel like','offer free therapy to terrible decision-makers','hide the evidence of one spectacularly bad idea',
  'give washed-up celebrities somewhere to disappear','provide a safe space for people banned from normal pubs',
  'turn public apologies into an Olympic sport','teach politicians how to answer a straight question',
  'give billionaires a taste of an ordinary Tuesday','help terrible bosses discover the word please',
  'provide complimentary hangovers with every booking','make bad life choices tax deductible',
  'give disgraced influencers a chance to log off','offer couples counselling to people who should absolutely break up',
  'teach landlords what a functioning boiler looks like','provide a witness-protection scheme for bad haircuts',
  'make the local scandal even more unnecessarily complicated','offer free legal advice to people who have Googled “is this illegal”',
  'give failed entrepreneurs a second imaginary chance','teach the rich how to queue without a helicopter',
  'provide a retirement home for cancelled mascots','turn terrible excuses into a competitive sport',
  'help the town recover from one truly cursed stag weekend','offer emergency support after an ill-advised group chat',
  'give professional liars somewhere to practise honesty','make the world’s worst people fill in paperwork',
  'provide a luxury escape from your own search history','offer free coffee to anyone regretting last night',
  'teach executives how to use a microwave','turn a scandal into a moderately successful podcast',
  'help people who have been kicked out of three different Wetherspoons',
  'provide a safe storage facility for terrible tattoos','make the consequences of bad decisions slightly more entertaining',
  'offer a fresh start to people with absolutely no self-awareness',
  'teach the local elite how to apologise without saying “if anyone was offended”',
  'provide a retreat for people who peaked in year nine','make questionable choices a recognised local industry',
  'help the town forget one deeply embarrassing Christmas party','offer career advice to professional excuse-makers',
  'turn the village’s worst secrets into a tourist attraction','provide a helpline for people who have accidentally texted the group chat'
];
const adultRoles = [
  'landlord','political adviser','influencer','nightclub owner','tax consultant','tabloid editor','dodgy promoter','crypto guru',
  'celebrity chef','corporate lawyer','reality-show producer','self-help millionaire','wedding DJ','bouncer','estate agent',
  'management consultant','disgraced mayor','casino manager','life coach','failed entrepreneur'
];
const adultSchemes = [
  'selling the fire exits as premium upgrades','charging extra for the privilege of being ignored','using the emergency fund to buy a suspiciously large hot tub',
  'replacing the staff with badly trained lookalikes','running a pyramid scheme for toilet roll','making everyone sign an NDA before using the kettle',
  'selling fake VIP wristbands to the cleaning crew','hiding the accounts inside a novelty sausage','turning the complaints desk into a cash bar',
  'charging people for the oxygen in the boardroom','recruiting the local exorcist as head of HR','selling the building one brick at a time',
  'making the interns pay for their own legally questionable initiation','replacing the pension fund with scratch cards',
  'training the receptionist to deny the existence of Mondays','selling motivational quotes written by a convicted fraudster',
  'making everyone pay a subscription to use the stairs','running an underground market in stolen air fryers',
  'hiring a fake priest to bless the accounts','turning the staff toilet into a members-only lounge',
  'charging a cancellation fee for resigning','replacing the company handbook with a list of alibis',
  'selling the CEO’s bathwater as an investment opportunity','making the staff clap whenever the boss enters',
  'using the charity budget to fund a private helicopter','starting a subscription service for apology statements',
  'selling access to the fire alarm code','making everyone attend a mandatory seminar on plausible deniability',
  'hiding the company’s debts in a novelty coffin','replacing every contract with a handwritten IOU',
  'charging the cleaners rent for the cupboard','making the entire office communicate through passive-aggressive emails',
  'appointing a raccoon as chief financial officer','selling the staff Christmas party back to the staff',
  'turning the staff kitchen into an unlicensed casino','recruiting a hen party as the board of directors',
  'making every employee complete a lie detector test before lunch','auctioning off the company’s remaining dignity',
  'using the petty cash to buy a suspiciously expensive pigeon','making the staff pay a fee to leave the building'
];
const adultSubjects = [
  'local landlord','town’s most corrupt councillor','celebrity wellness guru','retired nightclub owner','tabloid editor',
  'crypto millionaire','the entire board of directors','a disgraced reality star','the village’s dodgiest promoter',
  'a very confident tax inspector','the local parking enforcement team','a billionaire’s personal chef',
  'the wedding DJ from hell','a former talent-show judge','the town’s least trustworthy estate agent',
  'a self-appointed life coach','the world’s most irritating influencer','a crooked property developer',
  'a disgraced television psychic','the bloke who runs the dodgy raffle'
];
const adultPayoffs = [
  'has already spent the emergency fund on designer flip-flops','has been laundering money through a charity cake sale',
  'has mistaken a court summons for a loyalty card','has started a cult dedicated to lukewarm prosecco',
  'has been selling the town’s secrets for takeaway vouchers','has declared bankruptcy but kept the yacht',
  'has accidentally livestreamed a very expensive confession','has been using the mayor’s office as a private karaoke booth',
  'has replaced the company pension with a wheel of cheese','has been charging the dead for parking',
  'has mistaken a restraining order for a networking opportunity','has started a podcast about crimes they definitely committed',
  'has been hiding the accounts in a novelty adult shop','has tried to expense an entire stag weekend as staff training',
  'has been selling fake apologies by the paragraph','has replaced the town’s water supply with bottom-shelf gin',
  'has been taking bribes in the form of Greggs vouchers','has accidentally invited the tax inspector to the secret party',
  'has been running an illegal raffle for their own furniture','has started a support group for people banned from the buffet',
  'has spent the rent money on a life-sized waxwork of themselves','has been blackmailing the local pigeon population',
  'has mistaken the police interview room for a podcast studio','has been selling access to the VIP toilet',
  'has been secretly funding a competitive kebab league','has tried to pay off a debt with commemorative teaspoons',
  'has made a fortune selling fake screenshots of their own apology','has been using the charity account to buy novelty underwear',
  'has declared the local pub a tax haven','has been caught stealing the tips from a charity drag show',
  'has hired a solicitor to sue their own reflection','has been running a dodgy timeshare scheme for garden sheds',
  'has replaced the staff bonus with a single warm sausage roll','has been selling forged parking permits to ghosts',
  'has mistaken community service for a sponsored holiday','has been secretly paying the local choir to sing their name',
  'has tried to hide a yacht in a paddling pool','has made the entire town sign an NDA about the buffet',
  'has been selling counterfeit certificates in basic human decency','has started a pyramid scheme selling premium tap water'
];

const familyA = combine(familyPlaces, familyOpeners, (place, purpose) => `A new ${place} has opened to ${purpose}`);
const familyB = combine(familyRoles, familySchemes, (role, scheme) => `, but its ${role} is secretly ${scheme}`);
const familyC = combine(familyTownSubjects, familyTownPayoffs, (subject, payoff) => `, although the ${subject} ${payoff}`);
const afterDarkA = combine(adultPlaces, adultOpeners, (place, purpose) => `A deeply questionable ${place} has opened to ${purpose}`);
const afterDarkB = combine(adultRoles, adultSchemes, (role, scheme) => `, but its ${role} is secretly ${scheme}`);
const afterDarkC = combine(adultSubjects, adultPayoffs, (subject, payoff) => `, although the ${subject} ${payoff}`);

export const forkSentenceDecks = Object.freeze({
  family: Object.freeze({opening:familyA, continuation:familyB, twist:familyC}),
  afterDark: Object.freeze({opening:afterDarkA, continuation:afterDarkB, twist:afterDarkC})
});

export const forkSentenceStages = Object.freeze([
  {kind:'opening',title:'Set the scene',prompt:'Choose the opening line for your track.'},
  {kind:'continuation',title:'Make things worse',prompt:'Continue the sentence with a surprising complication.'},
  {kind:'twist',title:'Add the final twist',prompt:'Finish the sentence with the most unexpected turn.'}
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
        if (typeof card !== 'string' || card.length < 20 || card.length > 190 || /[.!?]$/.test(card))
          errors.push(`${edition}.${slot}: invalid card ending or length: ${card}`);
        if (slot === 'continuation' && !/^, but .+/.test(card)) errors.push(`${edition}.continuation: bad connector: ${card}`);
        if (slot === 'twist' && !/^, although .+/.test(card)) errors.push(`${edition}.twist: bad connector: ${card}`);
        if (slot === 'opening' && !/^[A-Z].+/.test(card)) errors.push(`${edition}.opening: bad opening: ${card}`);
      }
    }
  }
  return errors;
}
