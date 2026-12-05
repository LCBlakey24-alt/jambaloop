# Two original card games for Jambaloop

**Creator request:** 29 November 2026. **Implementation update:** 30 November 2026. **Status: both games are implemented in the current release candidate; deployment is a separate, unconfirmed milestone here.** Relic Riot and Colour Circuit have registered catalogue entries, server engines, TV/phone views, original art and guides. Their names are working product names, not a claim of commercial name clearance. Both are card games with no quiz questions.

The creator asked for approachable fantasy battling and familiar colour/number matching within **Rookie Quest presents Jambaloop**, with everyone around the shared TV table and each hand private on its owner's phone. The earlier difficulty, Marble Race discovery and transition work preceded this implementation. See [the candidate's release and QA record](CARD_TABLES_GAMEPLAY_RELEASE_2026-11-30.md) for integration checks and subsequent publication evidence.

## Creator follow-up — 1 December 2026

Relic Riot and Colour Circuit are present on verified live build `38001651819e` (PR #202); the release-candidate wording above is the dated 30 November record. The creator now wants to develop Relic Riot's character identities, special cards, reasons to choose each hero, phone health/hand presentation, and consistent talking/attack/hit/knocked-out artwork. The [detailed character and artwork roadmap](RELIC_RIOT_CHARACTERS_AND_ART_ROADMAP_2026-12-01.md) audits what is already implemented and separates the next visual/controller improvements from experimental card-balance changes. It proposes extending the existing four heroes rather than starting a second fantasy card game. This documentation does not change the released rules, create a hero picker, or deliver new character illustrations.

## Inspiration and originality

The U.S. Copyright Office distinguishes a game's underlying idea and method of play from protectable expression such as its written rules and artwork. UK government guidance likewise distinguishes ideas from their expression, and identifies separate protection for branding and product appearance. This supports using familiar card-game principles; it is not legal clearance for an exact commercial copy with renamed cards.

Develop our own code, independently written rules, character designs, ability descriptions, deck composition, card frames, icons, sound and table presentation. Do not trace existing artwork, reproduce a commercial deck card for card, copy rulebook prose, use D&D/UNO branding, or suggest either publisher sponsors Jambaloop. These are creative development boundaries, not a claim that every individual numerical rule is protected. Before release, check the chosen names and the finished product's similarity; seek qualified IP advice if retaining a particularly close commercial ruleset or distinctive presentation. No licence has been obtained or inferred from owning a physical game.

Reference sources, checked 29 November 2026:

- [U.S. Copyright Office: Games](https://www.copyright.gov/register/tx-games.html).
- [UK government: copyright and creative work](https://www.business.gov.uk/support/intellectual-property/using-copyright-protect-creative-work/).
- [UK Intellectual Property Office: IP Basics](https://www.gov.uk/government/publications/ip-basics/ip-basics).
- [Wizards of the Coast: Dungeon Mayhem rules](https://media.wizards.com/2019/dnd/downloads/DnD_Mayhem.pdf), for understanding the requested reference, not a source of reusable copy or assets.
- [Mattel: UNO product and official instructions](https://m.service.mattel.com/us/Technical/productDetail?prodno=FFK04&siteid=27), for understanding the requested reference, not a source of reusable copy or assets.

## 1. Fantasy card brawler — working title: Relic Riot

**Hook:** receive an original adventurer and use a small hand of attack, defence, healing and combination cards to outlast your friends in a playful arena.

The intended appeal is quick turns, understandable card symbols, amusing character personalities and satisfying combinations. It should be approachable for a family without knowledge of D&D or a long character sheet. Fictional combat stays light and non-graphic.

### Implemented loop

1. Join the existing room. The server randomly assigns distinct original heroes and turn order. Begin with 12 health and three private cards; the active player draws the normal turn card.
2. Inspect a card on the phone and choose a living rival if it attacks. The server resolves attack, protection, healing or a Chain. A turn contains at most three played cards.
3. Apply the explicit opening-lap protection, resource caps and deck-recycling rules. Public effects appear on the TV; unplayed cards and future draws remain private.
4. From lap nine, an escalating storm hits every survivor together. The last hero standing wins; final heroes knocked out by the same storm share first place.
5. Record authoritative places in Game Night and offer a same-room rematch. Reconnect restores the exact private hand; only the TV can deliberately pass a genuinely disconnected turn.

The implemented limit is **2–4 players**. Five or six players remain a future balance question and are not offered. The [current Relic Riot rulebook and balance record](RELIC_RIOT_RULES_2026-11-30.md) fixes deck composition, health/shield/hand caps, opening protection, Chain timing, the storm ceiling and shared places. Human playtests still need to measure learning time and waiting after elimination; no fixed match duration or perfectly balanced hero win rate is claimed.

### Original identity and meaningful choices

The four implemented heroes are **Luma Reed**, a lantern-carrying bog explorer; **Bramble-8**, a brass gardener; **Nimbus Nell**, a cloud shepherd; and **Mox Cap**, a mushroom courier. They have original portraits and tricks, a common deck foundation and different tactical benefits. Software-policy probes informed the first tuning pass; their differing results leave hero balance as an explicit human-playtest question.

Decisions concern whom to target, when to defend or recover, and which Chain to save. Retained private hands and direct tactical card effects give this game its own loop alongside Bank's shared-card predictions and Bloodmoon's hidden-allegiance discussion.

### TV and phone contract

| Screen | Visible information | Action |
| --- | --- | --- |
| Shared TV | Seats around an original arena, hero portraits, health, public protection, active turn, card counts, public effects and result | Host starts/rematches and explicitly confirms an eligible disconnected-turn pass |
| Active phone | Own readable hand, own resources, legal targets and a clear description of the selected card | Select card, inspect effect, choose target, play or finish turn |
| Other playing phones | Own hand and public table state | Inspect own cards while waiting |
| Late joins | Waiting-room status | Join the next game without receiving the current table's hands |

Engine, private-view, replay, dropout and actual sealed-server recovery tests now cover those rules. [The release/QA record](CARD_TABLES_GAMEPLAY_RELEASE_2026-11-30.md) separates these checks from browser-layout, physical-TV and deployment evidence.

## 2. Colour-and-number shedding game — working title: Colour Circuit

**Hook:** match a colour, number or symbol, manage a few action cards, and be the first to empty your hand.

The implemented game supports **2–8 players** with an original 104-card Jambaloop deck and table. A larger table remains future work; a 12-seat version is not offered.

### Implemented loop

1. Deal seven private cards per seat, open with a numbered card, and randomly select the first player.
2. Match colour, number or action symbol, or draw one card. After drawing, only that exact card may be played if legal; otherwise keep it and pass. The phone marks legal choices and explains restrictions.
3. Resolve Jump, Turnaround, Charge +2, Prism or restricted Surge +4 on the server. Penalties apply immediately without stacking. The final-card announcement is automatic, with no phone reaction penalty.
4. Empty the hand to win; any final draw penalty resolves first. Used cards recycle while the centre card stays in place. Explicit exhausted-table and 400-completed-turn endings use the fewest remaining cards, preserving equal places.

The [Colour Circuit rules and simulation record](COLOUR_CIRCUIT_RULES_2026-11-30.md) specifies the deck, two-player effects, Surge eligibility, partial penalties, exact draw/keep choice, recycling and shared ranks. One launch is one round, followed by the existing Game Night award and rematch flow. Human pacing and readability remain to be tested with the family.

### The table the creator requested

The TV shows player seats with avatars, names, card backs/counts and an active-turn marker. The centre holds the public discard, draw-pile count, active colour and direction. Played-card feedback uses Jambaloop's own table identity.

Each phone shows only its owner's face-up hand. Tapping a card opens its label and effect before an explicit Play action; colour choices and targets use buttons rather than dragging. The controller provides Draw and Keep when permitted. Other hands, future deck order and private action receipts stay on the server, including when public snapshots or event streams are sent.

Coral circles, amber diamonds, teal triangles and violet squares provide persistent shape cues as well as colour and text. Captions/written rules and optional device speech support sound-off play; the presentation respects reduced motion. Small-phone and TV browser checks belong in the QA record, followed by a physical mixed-device playtest.

## Verification and remaining release work

The candidate integrates both games into the catalogue, Host/join, authenticated phone actions, rematches, Game Night and sealed recovery. Its original illustrated guides have captions, written rules and optional device voice; no newly recorded presenter film is claimed.

Verification is recorded in [Card tables and gameplay release/QA](CARD_TABLES_GAMEPLAY_RELEASE_2026-11-30.md), the two rulebooks above, and the [existing-game balance review](GAMEPLAY_BALANCE_REVIEW_2026-11-30.md). The concrete harnesses include [card-table HTTP tests](../test/card-table-http.test.js), [room-adapter tests](../test/card-table-room.test.js), both engine test files, [the browser check](../scripts/card-table-browser.mjs), and each game's seeded balance script. A harness's presence is not a claim that every release gate has passed; the release record holds run-specific results.

Remaining human work is to measure learning time, elimination waits, hero choices, long hands, two-player and larger-table pacing, and replay appeal on the family's actual TV and phones. Bot simulation establishes the sampled mathematical behaviour, not human win rates or fixed match times. Keep PR, merge and verified live deployment as separate milestones. **Amazon contact details and submission are intentionally deferred until the creator is home**; no store upload or approval is claimed by this gameplay work.

The branch now has **30 registered games plus standalone Marble Race**. Future lifetime records and achievements remain in the [statistics roadmap](PLAYER_PROFILES_AND_STATS_ROADMAP.md); neither card game requires an account for guest play.
