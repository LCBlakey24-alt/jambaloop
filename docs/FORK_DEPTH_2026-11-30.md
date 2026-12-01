# Fork in the Tracks depth pass — 30 November 2026

Branch `work/fork-depth`. Content and tests only; the dealing code is unchanged. Not merged or deployed.

## Why

A Fork game has one round per player. Each round deals two helpful hands (6 cards each, steps 1 and 3) and one nuisance hand (6 cards, step 2), so a 12-player game needs **144 helpful** and **72 nuisance** cards. Before this pass the Family helpful bank had 141 cards, so the 24th helpful deal of a 12-player game started a new cycle and repeated cards seen earlier in the same game. The After Hours helpful bank (124) ran out at about 10 players.

## Counts (assembled runtime banks, `node scripts/content-inventory.mjs`, `creative.tracks`)

| Bank | Family before | Family after | After Hours before | After Hours after |
|---|---:|---:|---:|---:|
| Helpful / defence | 141 | **191** | 124 | **190** |
| Nuisance / sabotage | 129 | **161** | 124 | **157** |

New cards are in `fork-depth-2026-11-30.js`: 50 Family helpful, 32 Family nuisance, 66 After Hours helpful and 33 After Hours nuisance. Each has a stable id (`fd-fg-01`, `fd-fb-01`, `fd-ag-01`, `fd-ab-01` and so on). Ids are added in order and never renumbered. The pack is spread into the Family banks in `fork-game.js` and into the After Hours banks in `fork-after-dark.js`, the same way as the earlier packs.

Both helpful banks now cover 15 players without a repeat. Fork has no player cap below room capacity, so a bigger group will still go round the bank again once fewer than six unseen cards remain. The room keeps its used-card record between games, so a rematch carries on with cards it has not seen yet.

## Dealing check

`deal()` in `fork-game.js` starts a new cycle only when fewer than six unseen cards remain. That is correct, so the repeats came from the bank being too small, not from the logic, and the code is unchanged. `test/fork-depth.test.js` plays whole 12-player games through `startForkRound`, `advanceFork` and `submitFork`, three games in each edition. In every game:

- 144 distinct helpful cards and 72 distinct nuisance cards were dealt;
- every card came from that edition's bank and none from the other edition;
- at each deal the TV and the Driver received no hand, and the serialised view contained no unplayed card. Each team member saw only their own team's hand and never the other team's.

A separate case confirms that the deal uses exactly the last six unseen cards, and starts a new cycle only once none are left.

## Sentence fit

The TV prints each track as *"If the trolley takes Track A, it will hit [card], [card], and [card]."* The phone shows the card on its own. Thirty-five After Hours cards had an internal comma (for example "Stalin, doing a book signing" or "your nan, halfway through changing her will in your favour"). In that sentence the comma reads as an extra list item. Each was reworded with no comma and keeps its joke and its position in the bank. The test now requires every card in both editions to have:

- no comma, semicolon, colon, straight quote or markup;
- no closing punctuation;
- a lower-case opening unless it is a named figure;
- a length of 8–70 characters (new cards are 64 or fewer).

## Rewrites (in place, same position in each bank)

Older cards have no ids: their identity is the text, and the room's used-card record holds text for one room only. Each rewrite is in the source file that already held the card. Where a card's idea survives, its position is unchanged.

### Family nuisance: one object, many times

The Family nuisance deck had four printers, three toasters that all fire toast across the room, four suitcases, three doorbells, two deckchairs that fold mid-picnic, two car alarms, two remote controls that change the wrong TV, two "empty" vending machines, a kettle that duplicated the unskippable-advert card, and several queues, cones and doors. In a single hand these read as the same card. Duplicates were replaced with villains, animals and silly characters, which the deck was missing:

| Was | Now |
|---|---|
| the inventor of a kettle with an unskippable advert | a knight who challenges every bin lorry to a duel |
| a vending machine that dispenses empty receipts | a pirate who only ever steals the last biscuit |
| a remote control that changes the neighbour's TV | a goose guarding the only path to the swings |
| a printer that insists every page needs a border of ducks | a wizard who turns every puddle into a deeper puddle |
| a printer that insists every page be purple | a mole digging holes all over the football pitch |
| an automatic door that only opens for pigeons | a cat that only sits on the homework you need |
| a toaster that fires the toast behind the fridge | a dragon who sneezes out the birthday candles too early |
| a toaster that ejects each slice into a different room | a robot butler that clears your dinner mid-bite |
| a suitcase that refuses to travel on Fridays | a trampoline that only bounces sideways |
| a suitcase that insists on going through the revolving door sideways | a balloon artist who can only make sausages |
| a revolving door that spins backwards | a bouncy castle that deflates the moment it is your turn |
| a sat-nav that insists every road is a river | a castle drawbridge that rises whenever you reach it |
| a traffic light stuck on a dramatic flashing amber | a sneaky raccoon running a fake lost-property office |
| a road cone that slowly follows the person carrying the map | a sheep blocking the only lane to the beach |
| a doorbell that only rings when nobody is home | a goblin who pushes the remote down the back of the sofa |
| a loudspeaker testing every possible doorbell tune before breakfast | a disco ball that switches itself on during assembly |
| a self-folding deckchair that folds halfway through every picnic | a cloud that only rains on sports day |
| a chair that squeaks during serious conversations | a hiccuping ghost in the middle of the school play |
| a trolley of squeaky wheels sold as a matching set | a jigsaw with one piece missing from the middle |
| a bin that politely refuses all rubbish | a robot referee that sends everyone off for smiling |
| a queue that joins back onto itself | a snail delivering the school’s urgent post |
| a machine that adds decorative knots to every spare charging cable | a giant who uses the village pond as a footbath |
| a car alarm that goes off when a leaf lands nearby | a fairy who swaps everybody’s sandwich fillings |
| an alarm clock that adds five extra Mondays | a gust of wind that blows every hat into the pond |

### After Hours nuisance: repeated villains and cross-edition twins

The deck had four landlords, three phone or card scams, two loan sharks, two christening gate-crashers, two Victorian ghosts, two cult leaders, two funeral pests, two quack cures and two identity thieves. Three cards were near-twins of Family cards: the unskippable advert, the jammed printer and the kettle that needs written approval. The baby-Hitler card repeated the Hitler card.

| Was | Now |
|---|---|
| a time-travelling baby Hitler, already quite rude | Robespierre chairing the residents’ association |
| a loan shark dressed as Father Christmas | a shopping-centre Santa selling wish lists to advertisers |
| a phone scammer pretending to be the tax office | a man who invoices his friends for lifts to the airport |
| a fraudster with your nan’s bank card | a bloke who keeps a spreadsheet ranking his exes |
| a landlord who keeps every deposit | a holiday-let owner charging extra for the sea view |
| a landlord billing tenants for imaginary moonlight damage | a wedding guest who proposes during somebody else’s speech |
| a debt collector at a christening | a divorce lawyer handing out business cards at a wedding |
| an undertaker offering a two-for-one | a life coach who has never once had a job |
| the ghost of a Victorian workhouse master | the Sheriff of Nottingham running the council tax office |
| a cult leader with a tour bus | a pyramid-scheme queen recruiting at a baby shower |
| a crypto bro at a funeral | a crypto bro on his third rebrand |
| an evil twin who has stolen your identity | an evil twin who is better at your job than you |
| a quack doctor selling magnets for cancer | a pardoner selling forgiveness for parking fines |
| the inventor of the unskippable advert | the inventor of the trust fall at work away-days |
| a vampire who drains your phone battery instead of anything useful | a banshee who screams every time the bill arrives |
| a printer that only jams on the page with your signature | a smoke alarm that only chirps at four in the morning |
| a workplace kettle that requires a manager’s written approval | a hot-desk system that keeps booking you into a cupboard |

Comma-only rewording (same idea): 16 named-figure cards such as "Hitler on a gap year", "Stalin doing a book signing" and "Ivan the Terrible’s mildly irritating brother Kevin", plus "the Black Death back for a reunion tour", "the grim reaper working on commission", "a man who claps when the plane lands and then pushes to the front" and "a tyrant king in a tiny crown demanding snacks".

### Helpful cards: the same treat or helper several times

These banks are not the main audit target. The worst repeats were still replaced so that 144 distinct cards also means 144 different ideas.

**Family helpful.** There were three cookie cards, three free-popcorn cinemas, three hot-chocolate fountains, two cafés that remember your order, three bakeries, two toy-fixing wizards, three swimming pools, two treehouses and two murals:

| Was | Now |
|---|---|
| a tiny train delivering warm cookies | a hot-air balloon giving free rides over the town |
| a bakery that gives away warm cookies every hour | a seaside donkey who knows every child’s name |
| a cinema with free popcorn refills forever | an aquarium where the seals wave at every visitor |
| a café that remembers everyone’s favourite order | a dentist who hands out stickers for brave smiles |
| a hot chocolate fountain in the town square | a superhero whose only power is finding lost socks |
| a friendly wizard who fixes broken toys | a mermaid who returns every ball kicked into the sea |
| a swimming pool shaped like a lazy river | a baby panda doing its very first forward roll |
| a playground with a real treehouse village | a puppet theatre giving free shows in the park |
| an artist painting a mural for the whole town | a vet who makes house calls by bicycle |
| a bakery offering free birthday cakes | a koala sanctuary with a waiting list for cuddles |

**After Hours helpful.** There were four organ and kidney cards, two heart surgeons, two paramedics, two midwives, two guide dogs, two lollipop ladies and two toddlers. Five cards were wedding-day cards, and one was a near-copy of the Family Wi-Fi card:

| Was | Now |
|---|---|
| a kidney in a cool box marked URGENT | a kebab van still open at two in the morning |
| a kidney donor walking to the hospital | a ferry captain who waited for the last car |
| the surgeon holding your new heart | an eighty-year-old skydiving for the hospice |
| a paramedic doing chest compressions | the only GP receptionist who ever finds you an appointment |
| a midwife who has delivered half the village | a babysitter who lets you have a whole night out |
| a guide dog in training, nearly qualified | a sheepdog one whistle away from winning the trials |
| a lollipop lady who has never missed a day | the barmaid who serves you before the loud bloke |
| the only person who knows your Wi-Fi password | the only person who understands the heating timer |
| a firefighter carrying a kitten down a ladder | a sniffer dog that has just found a missing hiker |
| a toddler’s first steps | a widower going on his first date in fifty years |
| the person carrying the wedding rings | a comedian doing a free gig on the children’s ward |

The other 13 comma-split After Hours helpful cards were reworded without the comma, for example "your nan halfway through changing her will in your favour" and "a charity walker on mile ninety-nine of a hundred".

## New material

- **Family helpful:** animals and silly heroes (a giraffe rescuing frisbees from rooftops, a ballet class for nervous hippos, a brave little tugboat), community figures (a goalkeeper who lets every small child score, a school nurse with a plaster for every knee) and places (a street party with a table long enough for everyone).
- **Family nuisance:** villains and pests (a troll charging a toll to cross the paddling pool, a witch whose spells only make things smell of cabbage, a llama that spits at the school photographer) and situations (a board game that has been going since Easter, a campsite on a slope with only one tent peg).
- **After Hours helpful:** grown-up life (the colleague who covers your shift without asking why, a first-time buyer collecting her keys) and dark humour (a getaway driver who stops at every zebra crossing, a crematorium organist who takes requests, a dog who ate the evidence against you).
- **After Hours nuisance:** public-domain or long-dead villains (Al Capone doing your tax return, Sweeney Todd opening a barber franchise, Lady Macbeth running a hand-washing workshop) and adult-life menaces (the man who brings an acoustic guitar to every party, a boss who says we are a family before cutting the bonus).

House rules held: there are no real living people, nothing sexually explicit, no slurs and no jokes about real atrocities' victims. All cards pass `textSafetyIssue` for their edition, and the new Family cards also pass a short adult-theme word check.

## Tests

- `test/fork-depth.test.js` checks:
  - counts and pack sizes;
  - stable, unique ids and that every pack card is live once;
  - no exact or lexical near-duplicates (a content-word overlap guard) within or across editions;
  - TV sentence and phone fit;
  - content safety;
  - the 144-distinct deal with hand privacy in both editions;
  - the recycle boundary.
- Existing Fork tests (`fork-cards`, `fork-game-integration`, `after-hours-life`, `family-replay-expansion`, creative v2/v4/v5/v6) pass unchanged.
- Full `npm test`: 1037 passed, 0 failed.

The 30 November content-depth review table still shows 141/129 and 124/124. Its owners can update it from `scripts/content-inventory.mjs`.
