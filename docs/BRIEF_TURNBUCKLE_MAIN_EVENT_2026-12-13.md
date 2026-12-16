# Turnbuckle Tussle: Main Event (brief, 13 December 2026)

**Status: brief and standalone look test only. Not approved for build. Not built into the game.** Nothing in the game engine, room flow, `released-games.js` or `public/game-config.js` changes. The look test lives in [`prototypes/turnbuckle-main-event/`](../prototypes/turnbuckle-main-event/README.md) and is not served by the Jambaloop server.

Written 13–16 December 2026 against `main` d685a0b. Turnbuckle Tussle (game id `slamdeck`, formerly "Slam Deck") is built on `origin/claude/new-games-integration` only, and is not on `main` or live. Read with [the original brief](BRIEF_SLAM_DECK_2026-12-13.md), [the build record](https://github.com/LCBlakey24-alt/jambaloop/blob/claude/new-games-integration/docs/SLAM_DECK_BUILD_2026-12-13.md) on that branch and [the name clearance report](NAME_CLEARANCE_2026-12-13.md).

**Version 2 (16 December 2026) is at the top and replaces Version 1 wherever they disagree.** Version 1 is kept below as history.

---

## Version 2, 16 December 2026

The owner reviewed the first look test and asked for: more realistic wrestlers alongside the comedy ones; each wrestler with their own **named attacks** animated in 3D (punches, clotheslines, off the top rope); better card quality; **unlocks by playing**; **hit points**; unique special moves, with **a Signature and a Finisher** each; a **D100 roll-off** for turn order; an **announcer and a ring bell**; **tag teams**; and a **pack wheel** of sealed foil packs, with the host choosing between picking wrestlers and opening random packs that can hold a rarer card.

Owner decisions already made: **"House collection on the TV for now"**, and **"Go with a small edge for rares, no duplicates."**

Everything below is still a proposal. Nothing is built into the game. Where this section reads the owner's words a particular way, it says **(interpretation)**. Every number is a **first number, untested**, to be checked by a seeded simulation and a real group.

### What changes from Version 1

| Version 1 | Version 2 |
| --- | --- |
| Simultaneous secret choices each round | **Turn-based**: one wrestler acts at a time, in a fixed order set by a D100 roll-off |
| A bell question sets the order every round | **D100 roll-off** once, at the opening bell. A bell question is only an optional host variant |
| Grit | **Hit points (HP)**, because the owner said hit points (interpretation; Grit stays available if the owner prefers it) |
| Three moves (Strike, Grapple, High-flyer) and a triangle | **Four tiers of named moves** per wrestler: two basics, two specials, one Signature, one Finisher. Three classes: Strike, Grapple, Aerial. No triangle |
| Signature meter from bell answers | **Momentum** (0–5) from landing and taking hits |
| 20 comedy wrestlers | **20 Showstoppers** (the existing comedy roster) plus **12 Contenders** (realistic) |
| Pick only | **Pick** or **Pack wheel**, host's choice; rare cards with a small, bounded edge; no duplicates |
| Tag teams "later" | **Free-for-all** and **Tag Team** as the two modes |
| Device voice reading captions | **Announcer** (device voice, short original lines, captions) and a **ring bell** made in code |

### Turn-based play

1. **Opening bell and roll-off.** When every wrestler is in the ring, the bell rings and every player rolls a D100. The **server** rolls from the room seed and stores the result before the TV shows anything. The TV shows each die tumbling and settling, then ranks them. **Ties roll again**, between the tied players only. **Highest goes first**, and the order is **fixed for the whole match**. Knocked-out wrestlers are skipped.
2. **Your turn.** Your phone asks for one thing at a time: **who to attack**, then **which move**. The TV shows whose turn it is (a glowing name plate and an order chip), then plays the move.
3. **Between turns (optional).** A host setting, **Defender reaction**, gives the targeted player one quick choice while the attack is announced (about 4 seconds): **Brace** (take 25% less) or **Counter** (name the class of the incoming move: Strike, Grapple or Aerial. Right: the attack is reversed, no damage, and the attacker loses 5 HP. Wrong: take 25% more). A Signature can be braced but not countered. A Finisher can be neither. No answer means no reaction. **The turn structure does not depend on this**: with the setting off, or with nobody answering, the match plays exactly the same.
4. **Bell question variant (optional host setting).** Instead of the D100, one question from the existing trivia banks sets the order: correct answers first by server receipt time, then everyone else by Speed. This is the only place a question appears, and it is off by default.
5. **Slow and absent players.** The turn timer is 15 seconds (the existing Relaxed setting makes it 25). If it runs out, **autopilot** plays the wrestler's strongest available basic on the rival who last hit them (or a seeded rival). After the presence grace and `longAway`, the TV host (or the captain while the TV is away) can **Withdraw** a wrestler. An absent player's wrestler can still be targeted; it just does not react.

### Hit points, momentum and the four move tiers

- **Hit points:** every wrestler starts at **100 HP** (a Foil card 105, a Prism card 110: see Pack wheel). The TV shows a number and a bar; low HP turns the bar orange.
- **Damage** = the move's power + (class stat − 60) ÷ 10, rounded. Strike uses Power, Grapple uses Stamina, Aerial uses Agility. So the wrestler you pick changes how hard each move lands. **The number printed on the card is the damage that move does for that wrestler.**
- **Momentum** (five pips): +1 for landing a basic or special, +1 for being hit. The Signature spends 3. The Finisher needs all 5 and spends them.

| Tier | Each wrestler has | Base power | Condition | Damage for the current roster |
| --- | --- | --- | --- | --- |
| Basic | 2 | 9–11 | Always ready | 6–15 (median 12) |
| Special | 2, unique to the wrestler | Strike 13, Grapple 16, Aerial 20 | Grapple: target at 85 HP or less. Aerial: not two turns running | 13–24 (median 19) |
| Signature | 1, unique | 24 | Costs 3 momentum | 21–28 (median 26) |
| Finisher | 1, unique | 35 | Full momentum (5) **and** target at 35 HP or less | 35–39 (never below 35) |

A Finisher never does less than 35, so a Finisher that is allowed always ends that wrestler's match. It cannot be braced or countered. That is what makes it a Finisher: you have to build to it and wear the target down first.

**Match length (estimate, untested).** About 6 to 8 hits knock a wrestler out. A two-player match is about 12 to 14 turns, about 2 to 3 minutes. Eight players at 100 HP would be too long, so the proposal is to **scale starting HP by player count** (2–3 players 100, 4–5 players 80, 6–8 players 60), with the rare bonus unchanged, plus a **Final Bell** after 12 laps of the order: most HP left wins. Both need the simulation.

### Phone flow (one action per screen, 320 px safe)

1. **Your turn: who?** Big rival cards with portrait, name and HP. Knocked-out and apron wrestlers are not shown. With one rival left, this screen is skipped.
2. **Your turn: which move?** Up to six large buttons, one per move: class icon, move name, damage number. Moves you cannot use are **greyed with the reason in words**: "Target must be at 85 HP or less", "Used last turn", "Needs 3 momentum (you have 1)", "Needs full momentum and target at 35 HP or less". A small **Change target** link goes back one step. In Tag Team, **Tag in Dayo** is a button on this screen.
3. **Waiting.** "Rosa Valdera is choosing…", with your own HP and momentum.
4. **Targeted (only with Defender reaction on).** "Dot Dynamo is coming for you!" **Brace** or **Counter: Strike / Grapple / Aerial**. Four seconds.
5. **Out.** "You're out. Stay to watch." No further input.

Buttons follow the existing 320 px and landscape rules. Colour is never the only signal: every move has an icon and a word.

### Against Relic Riot (current rules)

Relic Riot (2–12 players, Free-for-all or Heroes v Monsters) gives each of 12 characters its own 24-card deck: draw one card a turn, a hand limit of 7, up to three plays a turn with "Go again", 12 health, shields (up to 5) and guard, first-lap protection, and a storm from a set lap.

Main Event is different where it matters:

- **No deck, no draw, no hand.** Your whole move list is printed on your card and always visible. The decision is which of six known moves, on whom, and when to spend momentum.
- **One move a turn**, not a chain of plays.
- **Momentum** builds to a Signature and a Finisher with a condition, instead of drawing the right card.
- **D100 order** at the opening bell; the optional **defender reaction**; **tag teams** with apron recovery; **pins** and a 3D wrestling show.
- **We must not copy:** shield or guard tokens, storms or shrinking arenas, "Go again", per-character decks, Relic Riot art or vocabulary. We say "HP" or "hit points", never "health".

### Roster growth: 20 Showstoppers and 12 Contenders

**Showstoppers** are the existing 20 comedy wrestlers, each now with two basics, two named specials, a Signature and a Finisher (full lists in `prototypes/turnbuckle-main-event/roster.js`). For example: Dot Dynamo (Dropkick, Knife-edge Chop; Spoke Spinner, Rail Ride Crossbody; Signature Wheelie Whirl; Finisher Ramp Rocket), The Polite Yeti (Big Boot, Shoulder Block; Avalanche Apology, Snowdrift Splash; Signature Excuse Me Express; Finisher Terribly Sorry Tumble), Granite Gran (Forearm Smash, Knife-edge Chop; Tea Tray Slam, Kerbside Elbow; Signature Mortar Mixer; Finisher Kerbstone Drop).

**Contenders** are 12 new, **realistic** wrestlers in a semi-realistic painted sports-card style. They are original characters: the names and ring names have **not** been through name clearance yet. They mix nationalities, sizes, ages and styles. Stats are Power / Speed / Agility / Stamina / Crowd. Damage is for that wrestler.

| # | Wrestler | Look and build | Style | Stats | Basics | Specials | Signature | Finisher |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Rosa Valdera "Skylark"** | Latina, 5'4", wiry; crimson and gold gear, feathered shoulder fringe | High-flyer | 45/92/95/60/58 | Dropkick 10, Knife-edge Chop 9 | Skylark Moonsault 24 (Aerial), Valdera Suplex 16 (Grapple) | Wingbeat Kick 23 | Skylark Spiral 39 (corkscrew dive) |
| 2 | **Dayo Adeyemi "The Anchor"** | Black British-Nigerian, 6'5", heavy and powerful; navy singlet, rope-coil belt | Powerhouse | 96/48/40/90/76 | Punch 13, Shoulder Block 15 | Harbour Slam 19, Dockside Splash 18 | Tidebreaker Lariat 28 | Anchor Drop 38 (overhead lift) |
| 3 | **Hana Mori "Iron Lotus"** | Japanese, 5'6", athletic; violet kickboxing shorts, wrapped shins | Striker | 70/88/80/62/50 | Knife-edge Chop 11, Dropkick 12 | Lotus Backbreaker 16, Falling Petal 22 (missile dropkick) | Petal Storm 25 | Iron Bloom 37 (corkscrew dive) |
| 4 | **Callum Reid "Highland Hammer"** | Scottish, 6'2", broad; red beard, green tartan trunks | Brawler | 92/60/45/85/68 | Forearm Smash 13, Running Lariat 14 | Caber Toss 19, Peak Elbow 19 | Glen Hammer 27 | Highland Fling 38 (overhead lift) |
| 5 | **Priya Shah "The Comet"** | British-Indian, 5'7", lean; saffron and midnight-blue gear with a comet trail | All-rounder | 62/90/86/58/54 | Dropkick 11, Forearm Smash 10 | Orbit Suplex 16, Comet Trail 23 (crossbody) | Meteor Kick 24 | Starfall 38 (corkscrew dive) |
| 6 | **Tomasz Nowak "Timber"** | Polish, 6'8", giant; brown work-wear trunks, braces | Giant | 98/35/40/95/82 | Big Boot 14, Knife-edge Chop 14 | Sawmill Slam 20, Treetop Elbow 18 | Lumber Lariat 28 | Timber Fall 39 (overhead lift) |
| 7 | **Jada Brooks "Bulldozer"** | Black American, 5'10", muscular; hi-vis yellow and charcoal | Powerhouse | 90/66/50/84/60 | Shoulder Block 14, Forearm Smash 13 | Groundwork Slam 18, Site Clearance Splash 19 | Full Throttle 27 | Bulldozer Drop 37 (overhead lift) |
| 8 | **Mateo Ríos "The Rooftop"** | Mexican, 5'9", light; brick-red and white tights, city skyline print | High-flyer | 48/94/96/55/57 | Dropkick 10, Knife-edge Chop 9 | Rooftop Crossbody 24, Chimney Suplex 16 | Skyline Kick 23 | Rooftop Corkscrew 39 (corkscrew dive) |
| 9 | **Grace Lind "Northern Light"** | Swedish, 6'0", tall and strong; ice-blue and green aurora gear | Technician | 74/70/66/82/58 | Forearm Smash 11, Dropkick 12 | Fjord Suplex 18, Polar Elbow 21 | Midnight Sun Kick 25 | Aurora Bridge 37 (bridging suplex) |
| 10 | **Samir Haddad "The Engineer"** | Lebanese-British, 5'11", compact; forest-green trunks, blueprint-line knee pads | Technician | 76/68/62/88/56 | Punch 11, Knife-edge Chop 12 | Load-bearing Backbreaker 19, Cantilever Elbow 20 | Precision Strike 26 | Blueprint Slam 38 (overhead lift) |
| 11 | **Ika Fale "Tidewall"** | Tongan, 6'4", gentle giant; teal sarong-style trunks with a wave pattern | Gentle giant | 95/40/52/93/70 | Big Boot 14, Shoulder Block 15 | Breakwater Slam 19, High Tide Splash 19 | Undertow Lariat 28 | King Tide Drop 38 (overhead lift) |
| 12 | **Bernie Marsh "Old Reliable"** | Irish woman in her 50s, sturdy; grey braid, brown and cream vintage singlet | Veteran brawler | 80/50/45/90/85 | Punch 11, Running Lariat 13 | Old School Suplex 19, Veteran's Elbow 19 | Thirty Years Lariat 26 | Long Service Slam 38 (overhead lift) |

**Image prompts (for when art credits return; nothing has been generated).** Shared style for every Contender: *"Semi-realistic painted sports trading-card portrait, waist up, dramatic arena lighting with a soft purple and pink crowd blur behind, confident heroic pose, clean readable silhouette, rich brush texture, no text, no logos, no belts or championship titles, an original fictional character who does not resemble any real person."* Then per wrestler:

1. Rosa Valdera: "a small, wiry Latina high-flyer in her late twenties, crimson and gold wrestling gear with a feathered shoulder fringe, hair in a high braid, mid-leap energy, arms spread like wings."
2. Dayo Adeyemi: "a towering, heavily muscled Black British man in his thirties, navy singlet, a coiled-rope belt, shaved head and short beard, arms folded, calm and immovable."
3. Hana Mori: "an athletic Japanese woman in her early thirties, violet kickboxing shorts and top, wrapped shins and hand tape, a lotus motif on the shorts, fists raised in a guard."
4. Callum Reid: "a broad Scottish brawler in his late thirties with a full red beard, green tartan trunks and black boots, one fist raised, cheerful and fierce."
5. Priya Shah: "a lean British-Indian woman in her late twenties, saffron and midnight-blue gear with a comet-trail stripe, hair tied back, pointing to the sky."
6. Tomasz Nowak: "a giant, bearded Polish man in his forties, brown work-wear style trunks with braces, enormous hands, gentle smile, sawdust in the air."
7. Jada Brooks: "a muscular Black American woman in her thirties, hi-vis yellow and charcoal gear, short locs, shoulder lowered as if about to charge."
8. Mateo Ríos: "a light, agile Mexican man in his twenties, brick-red and white tights with a city skyline print, crouched on a top rope, ready to dive."
9. Grace Lind: "a tall, strong Swedish woman in her thirties, ice-blue and green aurora-patterned gear, platinum hair in a long plait, arms crossed, focused."
10. Samir Haddad: "a compact Lebanese-British man in his thirties, forest-green trunks with blueprint-line knee pads, neat beard, holding a pencil behind one ear, precise and calm."
11. Ika Fale: "a huge, gentle Tongan man in his thirties, teal sarong-style trunks with a wave pattern, warm smile, palms open."
12. Bernie Marsh: "a sturdy Irish woman in her fifties, long grey braid, brown and cream vintage singlet, taped wrists, a knowing grin, thumbs up."

Avoid in every prompt: real wrestlers' faces, gear or poses; promotion logos; championship belts; any trademarked finisher names.

### Unlocks: the house collection on the TV

**Owner decision: "House collection on the TV for now."** The collection belongs to the **TV**, not to any player. Everyone playing in that room uses it.

- **Where it lives.** The TV page's `localStorage`, under one key (proposed `jambaloop.mainEvent.collection`), as plain data: `{v: 1, matches: 7, unlocked: ["granite-gran", …], rares: [{id: "dot-dynamo", rarity: "prism"}], looks: ["gold-frame"], updatedAt: "2026-12-16"}`. **Nothing personal**: no player names, no device ids, no room codes.
- **How it is earned.** Only by **finishing matches** on that TV. No purchases, no paid packs, no random paid rewards, no currency, no daily log-in rewards. Nothing gambling-like.
- **What the server does.** When the TV hosts a Main Event room, it sends the collection to the server. The server **checks every id** against the roster and that the unlocked count is no more than the track allows for that many matches, keeps a copy as **plain room data** (so the **sealed handover** and a **TV reload** keep it), and sends back the updated collection when a match finishes. The TV writes it to `localStorage`.
- **Honest limit.** Because the collection is held by the TV, a determined person can edit it in the browser. That is acceptable because **unlocks only add choices and looks**, never strength, and the rare **hit-point edge comes only from the server's pack roll in that match**, never from the stored collection. Signing the collection with `ROOM_SEAL_KEY` is possible later but not recommended now.
- **Edge cases.** A **second TV**, or a TV whose storage is cleared, starts a fresh house collection. The **Fire TV app and the Fire TV browser have separate storage**, so a house that uses both has two collections. Private browsing loses the collection when the window closes. The page must still work with storage blocked (try/catch; it falls back to the new-house set).
- **Guests are never at a disadvantage.** Nobody needs an account. Every player in the room uses the same house collection, and a brand-new house can already seat 8 players with no duplicates.
- **Personal collections are later only.** They would need accounts ([#59](https://github.com/LCBlakey24-alt/jambaloop/issues/59)), which are **not approved**.

**Unlock track (sketch, untested).**

| After | House has | Also unlocks |
| --- | --- | --- |
| New house | **12 wrestlers**: 8 Showstoppers (Granite Gran, The Polite Yeti, Dot Dynamo, Marmalade Max, Turbo Tortoise, The Masked Librarian, Thunderwool, Glitter Goliath) and 4 Contenders (Rosa Valdera, Dayo Adeyemi, Priya Shah, Callum Reid). Enough for 8 players with 4 spare | |
| 1 match | 10 Showstoppers, 5 Contenders | |
| 3 matches | 12 and 6 | Entrance flourishes (cosmetic) |
| 5 matches | 14 and 7 | Gold frame looks (cosmetic, no hit points; separate from Foil rarity) |
| 10 matches | 18 and 9 | Alternative special moves (sidegrades: same power, different style) |
| 20 matches | All 20 and all 12 | Legend frames (cosmetic) |

**Fairness rule (proposed): unlocks never make moves stronger.** Every wrestler plays the same numbers whatever the house has unlocked, and the "Lv 1" on the card is a look label, not a level. If the owner wants levels that change numbers, everyone in a match must play at the same level.

### Announcer and ring bell

- **Ring bell:** made with Web Audio in code (a few metallic partials around 760 Hz, struck two or three times). **No audio file.** It rings at the opening bell and after the pin.
- **Announcer:** the TV's device voice (`speechSynthesis`, British English where available) reads **short original lines**, always shown as a caption strip with a microphone mark: "In the pink corner, the wheelchair high-flyer… Dot Dynamo!", "Dot Dynamo rolls 83. She goes first, all match long.", "Your winner, by pinfall… Dot Dynamo!", "A Prism card! Dot Dynamo, shining bright."
- **No real catchphrases.** Nothing like "Let's get ready to rumble", no real announcers' lines, no real entrance music.
- **Opt-in** on the TV (a Sound switch), phones silent. Speech and the bell **never hold up a timer**: the server's clock moves on whatever the voice is doing. Text-only play is always complete. No ElevenLabs recordings (the allowance is used up until 26 December, and none are needed).

### Modes: Free-for-all and Tag Team

**Free-for-all:** 2–8 players, every wrestler in the ring, any standing rival can be targeted, last one standing wins (or most HP at the Final Bell).

**Tag Team:**

- **One legal wrestler per team** is in the ring; partners wait on the apron outside the ropes.
- On your team's turn, the legal wrestler's player either **attacks the other team's legal wrestler** or **tags** a partner. **Tagging uses the turn.** The incoming partner gets +1 momentum.
- **Apron recovery:** a partner on the apron gets back 3 HP at the start of each of their own team's turns, never above their starting HP.
- When a legal wrestler is knocked out, they are pinned and **out**; the next partner climbs in. **A team loses when all its wrestlers are out.**
- **Order:** everyone rolls the D100; the team with the **highest single roll starts**, then the teams alternate.
- **Team sizes:** 2 players: Free-for-all only. 3 players: Free-for-all only (proposed; a 2-against-1 handicap is possible later). 4: 2 v 2. 5: 3 v 2. 6: 3 v 3 (or three teams of 2). 7: 4 v 3. 8: 4 v 4 (or four teams of 2).
- **Odd numbers:** both teams start with the **same total HP**. 3 v 2: the team of three at 100 each (300), the team of two at 150 each (300). 4 v 3: 100 each (400) against 135 each (405, rounded to 5).

### Pick or Pack wheel

The host chooses in the lobby (proposed default: **Pick**).

**Pick.** Players pick in a server-shuffled seat order from the **standard cards in the house collection**. A wrestler who has been taken is **greyed out with who took them** ("Taken by Sam"). 20 seconds each, then a random free wrestler. **No rarity in Pick.**

**Pack wheel.** A wheel of sealed foil packs turns on the TV. Each player in turn presses **Spin** on their phone. The wheel slows, a pack comes forward, tears open on the TV, and the wrestler rises out of it. For 6 or more players, a host option **Open all together** tears every pack at once to save time.

- **Pack colours are cosmetic.** Silver, gold and holographic wrappers are chosen at random from the seed and **never hint at rarity**.
- **Rare cards: a small, bounded edge (owner decision).** The only difference is starting HP. Same wrestler, same moves, same stats, same damage.

| Rarity | Proposed odds | Starting HP | In plain terms |
| --- | --- | --- | --- |
| Standard | 80% | 100 | |
| Foil | 17% | 105 | about half of one basic hit |
| Prism | 3% | 110 | about one basic hit, the most any card can have |

- **Arithmetic: why a standard card still beats a rare with good play.** A wrestler takes 6 to 8 hits to knock out. Basics do 6–15 (median 12), so +10 HP is **at most about one extra basic hit over a whole match**, and +5 is half that. One better choice outweighs it: using a Signature (median 26) instead of a basic (median 12) is worth about 14; a correct Brace on a Signature saves about 6; a correct Counter turns a 19 hit into 5 against the attacker, a swing of about 24. The average edge per pack is 0.17 × 5 + 0.03 × 10 = **about 1.2 HP**. With HP scaled down for big groups, the bonus stays +5 / +10 so it never grows past one basic hit.
- **No duplicates, in both modes.** A rare and a standard of the same wrestler count as the same wrestler. Packs are **dealt without replacement** from the room seed, so two players can never get the same wrestler.
- **Packs never unlock wrestlers.** They are dealt only from wrestlers the house already has. The only thing a pack adds to the collection is a **rare version** as a trophy in the house gallery. In Pick, it plays as standard (proposed; owner decision 9).
- **Late joiner.** Before the opening bell: they get the next spin from the packs that are left (the wheel holds the number of players + 2, between 6 and 10 packs). After the bell: they watch, and join the next match.
- **Reconnect mid-reveal.** The result is already stored. A phone that comes back shows its wrestler. A TV that comes back jumps to the right moment of the opening. A player who has not spun yet can spin when back; after 15 seconds the TV host can **Spin for them**, which opens the same stored pack.

**Authority and privacy.**

- The **server decides every pack's contents from the room seed before anyone spins**, and stores them as server-private room data. The spin is theatre: it does not change what you get.
- The TV only animates the stored result: the wheel's motion is a **pure function of the stored result and the clock**, so every viewer sees the same thing and a reload lands in the same place.
- **Nothing about unopened packs** appears in any phone or TV state or stream. A pack's contents enter the public view only at its tear.
- **Not gambling:** nothing is staked, bought or won back; there is no currency; packs cost nothing and are earned by playing. **Amazon Appstore note:** the content-rating questionnaire asks about simulated gambling. Our proposed answer is that Pack wheel is a **random free card reveal with no purchase, stake or currency**, so not simulated gambling, but the owner should check Amazon's current wording before answering. `docs/appstore/` has **not** been changed.
- **Reduced motion:** the wheel does not spin; the chosen pack is highlighted and opens with a cut.

### Fire TV texture memory budget

Measured in the look test, as an estimate of GPU texture memory (width × height × 4 bytes, plus a third for mipmaps):

| Scene (v2 look test) | Draw calls | Triangles | Textures | Texture memory |
| --- | --- | --- | --- | --- |
| Bout, two cards | 63 | 7,352 | 15 | 34.6 MB |
| Tag, four cards | 60–72 | 7,196–7,520 | 14–17 | 44.0 MB |
| Pack wheel, 10 packs | 148–150 | 9,946–9,950 | 16 | 39.8 MB |
| Card close-up | 45 | 6,754 | 13 | 27.8 MB |
| Three rarities | 56 | 7,076 | 19 | 37.8 MB |
| Move gallery | 64 | 7,354 | 17 | 37.4 MB |

A card face at 768 × 1152 is about **4.7 MB** on the GPU; at 512 × 768 it is about **2.1 MB**. Eight full-size faces would be about 38 MB on their own.

Budget for the build: **at most about 48 MB of textures** and 100 draw calls in a match. Use **512 × 768 faces in the ring** (eight players about 17 MB) and the full 768 × 1152 face only for one card at a time (pack reveal, winner close-up). Masks stay at a quarter size. Pack wheel needs merging into fewer meshes (it is at about 150 draw calls). Card text is **not readable on the TV at ring size**; readability comes from the name plates and captions, and the full card is for close-ups and phones.

**Frame rate.** In this environment (software WebGL, SwiftShader): bout **6.1**, tag **6.2**, pack wheel **5.2**, bout on low quality **6.8** frames a second; the flat 2D fallback **60**. Software rendering says nothing useful about a real GPU. **A real Fire TV Stick has still not been tried.**

### Decisions for the owner (Version 2)

1. Main Event as a **format inside Turnbuckle Tussle**, not a new tile? (unchanged)
2. **Hit points (HP)** instead of Grit?
3. **Turn-based with a D100 roll-off**, order fixed all match; bell question only as an optional host variant (off by default)?
4. **Defender reaction** (Brace / Counter): host setting, on or off by default?
5. First numbers: 100 HP, the four tiers' powers, momentum 0–5, Signature cost 3, Finisher at full momentum and target at 35 HP or less (never below 35 damage). Accept for simulation?
6. Do moves get **stronger with unlocks**, or **only looks and choices** (proposed)?
7. **Same-level rule**: no levels that change numbers (proposed), or everyone in a match at the same level?
8. **Rarity sizes and odds**: Foil +5 HP, Prism +10 HP, odds 80 / 17 / 3?
9. A rare pulled: a **trophy** in the house gallery that plays as standard in Pick (proposed), or pickable as rare?
10. **Pick or Pack wheel by default** (proposed Pick), and **Open all together** for 6+ players?
11. **Tag Team sizes** and the equal-total-HP rule for odd numbers; 3 players Free-for-all only?
12. **HP scaling** by player count and a **Final Bell** after 12 laps?
13. **Autopilot** for a timed-out turn (proposed), or skip the turn?
14. **Announcer and bell** on the TV, opt-in?
15. The **12 Contenders**: names, looks and move names, after name clearance?
16. **Art**: wait for the licence check on the seven portraits and new art credits for the other 25 wrestlers, or launch with "Art to come" / code-drawn portraits?
17. **Unlock thresholds** after 1, 3, 5, 10 and 20 matches?
18. A second look test for the **5–8 player** layout?

### Not checked in Version 2

- A real **Fire TV Stick** or any real GPU: frame rates and texture memory on the device.
- Whether the **Fire TV app's WebView** has `speechSynthesis` voices, allows Web Audio without a tap, and keeps `localStorage` across app updates.
- The **balance numbers**: no simulation has been run.
- **Name clearance** for the 12 Contenders, their ring names and all new move names. Generic wrestling terms (suplex, moonsault, lariat, dropkick, crossbody, backbreaker) are assumed to be free to use.
- The **licence wording** for the seven Canva AI portraits: still unverified, prototype only.
- Amazon's current **simulated gambling** questionnaire wording.
- **Phone screens**: none were built; this section describes them.
- A **real group**, and the 5–8 player layout.

---

## Version 1 (13 December 2026, history)

The text below is the original brief. Version 2 above replaces it wherever they disagree (in particular: turns, hit points, the move tiers, the roster, tag teams and the voice).

## The owner's idea

Each player picks a wrestler card with a strong design. On the TV the cards come to life in a 3D ring and wrestle each other. Players choose who to attack and what kind of attack. A quick question could decide who hits first.

## One-sentence hook

Everyone picks one wrestler, a bell question sets the order of attack, then each player secretly chooses a target and a Strike, Grapple or High-flyer. The TV plays out the round as cards slamming, lifting and diving across the ring, until one wrestler is left standing.

## What it is, and is not

Main Event is a **second format inside Turnbuckle Tussle**, not a new game tile. It uses the same 20 wrestlers, the same bell question banks, the same receipt-time ordering and the same card frame. It takes the place of the brief's **Belt match**, which was never built because it "needs a health model and different reveal" (build record, decision 1). This brief is that health model and reveal.

Classic Turnbuckle Tussle stays as it is: a card grab where you hold a hidden pile, bouts compare one stat, and the winner takes the cards. In Main Event you keep **one** wrestler all match. Nothing changes hands, and the decision each round is who to hit and how.

## Core loop

1. **Pick.** Each phone shows the roster as a scroll of card faces. Players take turns in a seat order the server shuffles, and a wrestler can be picked once. A player who does not pick in 20 seconds gets a random free wrestler. With five or more players, the roster still has room: 20 wrestlers, 8 players at most.
2. **Bell (8 s).** One four-option question from the existing trivia banks, with the existing no-repeat history.
   - Correct answers attack first, in the order of **server receipt time**. Answers within the existing **250 ms band** are ordered by lower Grit first (the wrestler in trouble gets the help), then by higher Speed.
   - Wrong answers and no answers attack after every correct answer, ordered by Speed, then by a seat order shuffled at the start of the match.
   - A correct answer adds one **Signature** pip. A wrong answer does not hurt you; it only costs you the early slot and the pip.
3. **Choose (10 s).** Each phone shows one decision at a time: **target** (a row of rival portraits with their Grit), then **move** (three big buttons), then, if the meter is full, **Signature: use it now?** A player can change their mind until the timer ends. The TV shows only a tick for each wrestler who has locked in.
4. **Resolve.** The server works out the whole round at once and stores it as a list of beats. The TV plays the beats in order. Phones show what happened to their own wrestler.
5. **Knockout.** A wrestler at 0 Grit falls flat on the canvas. If they had not acted yet this round, they do not act. Last wrestler standing wins.
6. **Final Bell.** If more than one wrestler is still standing after round 10, the match ends. The most Grit left wins. Ties are broken by most damage dealt, then by a sudden-death bell question between the tied wrestlers.

### Moves and damage (first numbers, to be checked by simulation)

| Move | Stat it uses | Beats |
| --- | --- | --- |
| Strike | Power | Grapple (you hit them before they can get hold of you) |
| Grapple | Stamina | High-flyer (you catch them in the air) |
| High-flyer | Agility | Strike (you sail over the punch) |

- Every wrestler starts with **100 Grit**. The game says "Grit", never "health" or "HP".
- A normal hit does **6 + stat ÷ 8**, rounded (between 10 and 18 for the current roster).
- If your move beats the move your target chose this round, it is a **clean hit**: half as much again (15 to 27).
- If your target's move beats yours, your attack is **reversed**: you do no damage, lose 5 Grit, and your target gains a Signature pip.
- If both chose the same move, it is an even hit.
- **Mirror clash:** if two wrestlers target each other with the same move, the earlier one in the order lands an even hit and the later one's attack is cancelled.
- The other two stats still matter. **Speed** orders wrestlers who did not answer correctly, and breaks ties in the band. **Crowd** of 80 or more starts the match with one Signature pip.

These numbers mean a round of two people does about 25 to 45 Grit, and a two-player match lasts about five or six rounds. At eight players, being targeted by several rivals makes it shorter. The build must run a seeded simulation (the existing `scripts/slam-deck-balance.mjs` approach) before the numbers are fixed.

### Signature meter and specials

- The meter has three pips. You gain one for a correct bell answer and one for each reversal you cause. Using a Signature empties the meter.
- Each wrestler keeps the **name** of their classic special, so a card means the same wrestler in both formats, but the Main Event effect is new. Proposed:

| Wrestler | Signature | Main Event effect (proposal) |
| --- | --- | --- |
| Granite Gran | Cuppa Break | Skip your attack; recover 20 Grit |
| The Polite Yeti | After You | Act last this round, but every hit you land is clean |
| Dot Dynamo | Ramp Rocket | A High-flyer that cannot be reversed |
| Marmalade Max | Curious Cat | After the others lock in, see your target's move, then choose (only Max's phone sees it) |
| Turbo Tortoise | Slow and Steady | Take no damage this round; no attack |
| The Masked Librarian | Shh! | Cancel every other Signature this round |
| Glitter Goliath | Crowd Roar | Your hit is clean, and every rival loses one pip |
| Neon Nightjar | Night Flight | Your High-flyer hits two targets |
| Hailstorm Hattie | Cold Snap | 6 Grit off every rival; no other attack |
| Iron Pudding | Wobble | You cannot drop below 1 Grit this round |
| Jetpack Juno | Afterburner | Act first this round, whatever the bell said |
| Banjo the Bouncer | Not on the List | One rival's attack on you is turned away |
| Captain Compost | Second Wind | Recover a quarter of the Grit you have lost, then attack |
| Pixel Pirate | Loot Drop | Take up to two pips from your target |
| Duchess Drizzle | Rain Delay | No clean hits can land on you this round |
| Professor Pretzel | Knot Trick | If you act before your target, your Grapple cancels their attack |
| Thunderwool | Stampede | Strike every rival who targeted you |
| Kettlebell Kai | Tag Partner | Your hit cannot be reversed and does a quarter more (in Tag teams: both partners hit) |
| Moonbeam Mabel | Topsy-Turvy | The triangle runs backwards for everyone this round |
| Sir Scone | Jam Tomorrow | Dodge the first hit on you this round and gain a pip |

Resolution order for Signatures, so the server is predictable: Shh! first, then order changes (Afterburner, After You), then Topsy-Turvy, then the beats in order, with defensive effects (Slow and Steady, Wobble, Rain Delay, Not on the List, Jam Tomorrow) checked on each hit.

### Absent and slow players

- **Not answering the bell** puts you after the correct answers. It is not a penalty beyond that.
- **Not choosing**: the wrestler stays in the ring and does not attack. To stop an idle wrestler being a free target, it defends with a **stance** the server draws at random (seeded and stored when the choose step opens, and shown only in the reveal). So attacking an idle wrestler is still a guess.
- **Away players** (the existing presence grace): same as not choosing. After `longAway`, the TV host (or the captain while the TV is away) can **Withdraw** them; the wrestler leaves the ring and takes no placing.
- **Knocked-out players** can still answer the bell as **ringside** for fun, with no effect on the match by default (owner decision 6).

## Round length and match length

| Step | 2–4 players | 5–8 players |
| --- | --- | --- |
| Bell | 8 s (ends early when everyone has answered) | 8 s |
| Choose | 10 s | 10 s |
| Resolution | about 2.5 s an attack | about 1.6 s an attack, capped at about 15 s |
| Round summary | 3 s | 3 s |
| **Round** | **about 30 s** | **about 35–40 s** |

Matches should run 4 to 6 minutes. The existing **Relaxed bell** setting uses its 15-second bell and adds 5 seconds to choosing. The TV host's **Next** skips the rest of a resolution.

## Screens

**Phone, one action at a time** (the house rule):

1. Pick: a scroll of card faces, one big **Pick** button.
2. Bell: the question and four answer buttons.
3. Target: rival portraits with their Grit; knocked-out wrestlers are greyed and cannot be tapped.
4. Move: three large buttons, each with its icon, word and number (for example "Strike 95"). The triangle is printed under them.
5. Signature (only when full): **Use Cuppa Break** or **Save it**.
6. Watching: "Locked in: Grapple on Dot Dynamo". During the reveal: your Grit and what happened to you.

**TV**: the 3D ring with the cards, a name plate for each wrestler (portrait, Grit number and bar, Signature pips), the round number and order chips, a caption line for every beat, and the triangle legend. During Choose the TV shows only the locked-in ticks. Tested in the look test at 1280 × 720.

## Privacy and authority

- Targets, moves and Signature choices are **secret until the reveal**: each phone sees only its own; the TV and other phones see a locked-in tick. This is the same whitelist public-view pattern as classic Turnbuckle Tussle.
- The question's correct answer stays on the server until the bell closes.
- Curious Cat's peek goes only to that player's phone and is not logged.
- Choices carry a round id and an action id; stale, duplicate and late actions are refused (as in `slam-room.js`).
- **The server decides everything.** At the end of Choose it resolves the whole round into a stored list of beats: `{actor, target, move, targetMove, result: clean|even|reversed|cancelled|dodged, damage, signature, koAfter}`. The TV does not compute outcomes.
- **Deterministic animation.** The TV turns the beats into keyframes as a pure function of the beat list, the round seed and the clock. The look test is built this way: every frame is a function of time T, so it can be redrawn at any moment. A TV that reconnects mid-reveal jumps to the right beat at the right moment, and every viewer sees the same thing.
- The server knows how long the reveal will take (from the beat list) and schedules the next bell itself, so a slow TV cannot hold up the room.
- Room state stays plain data, and the round timer is re-armed in `resumeTimers` for the sealed handover, following `room.slam`.

## Look and feel

The look test shows the direction:

- A stylised arena: purple and pink crowd with camera-flash sparkles, four coloured lighting beams, and a blue-skirted ring with red, white and blue ropes on three sides (the front ropes are left out so they never cross a card face).
- Each wrestler is a thick trading card with a gold belt-plate frame, a large illustration, a red-to-pink name ribbon, three move numbers with icons and a Signature line. The card back is the shared Turnbuckle Tussle star.
- **Strike**: the attacker lunges and tilts into the target, an impact burst ("WHAM!"), the target is knocked back and wobbles, the camera shakes.
- **Grapple**: the attacker hops over, lifts the target sideways overhead and slams it flat on the canvas with dust rings ("SLAM!").
- **High-flyer**: the attacker runs to the ropes, the ropes bounce, then it flips through the air (showing its back) and lands on the target ("BOOM!").
- **Reversal**: the target sidesteps; the attacker stumbles and loses 5 Grit.
- **Knockout**: the card falls flat on its back and dims, a referee's count of 1, 2, 3, then the winner stands under a spotlight with confetti.

**Words and art.** All copy, wrestlers, move names and the arena are original. No real wrestlers, promotions, championships, catchphrases, entrance music, branded belts, or logos. "Main Event", "Strike", "Grapple" and "High-flyer" are generic terms.

**Art status (provisional).** Seven illustrated portraits exist (Granite Gran, The Polite Yeti, Dot Dynamo, Marmalade Max, Turbo Tortoise, The Masked Librarian, Thunderwool). They were made with Canva AI on the owner's account. **The licence wording has not been verified**, so they are used **only in the look test**, are not cleared for the game, and must not be wired into it until that check is done. The other **13 wrestlers have no illustration yet**: the look test draws them as a plain coloured card with their initials and "Art to come" (`?art=plain` shows this on every card). The game's existing code-drawn SVG portraits (`public/slam-deck-art.js` on the integration branch) remain the fallback.

**Voice.** Device voice only for now (the browser's speech synthesis reading the caption line, opt-in on the TV, phones silent). No ElevenLabs recordings for Main Event in this brief.

## Fire TV and performance budget

Measured in the look test (three.js 0.187 from the repository's own `node_modules`, no new dependency):

| Scene | Draw calls | Triangles | Textures |
| --- | --- | --- | --- |
| Two cards | 52 | 7,030 | 9 |
| Four cards | 55 | 7,036 | 9 |
| Two cards, reduced motion | 57 | 7,244 | 11 |

Budget for the build:

- At most about 100 draw calls and 15,000 triangles at eight cards.
- No real-time shadows (soft blob shadows under each card instead), three lights, fog for depth.
- Pixel ratio capped at 1.5, and 1 with antialiasing off on the **low** setting; low also caps painting at 30 frames a second.
- Card faces drawn once to a canvas at 512 × 768 and reused.
- Effects (bursts, dust, confetti) are pooled and instanced; nothing is created during a reveal.
- **Must add in the build:** automatic drop to low quality if the first two seconds average more than 40 ms a frame, and to the flat 2D view if WebGL is missing or the context is lost (the look test does the context-lost switch already).

**Frame rate.** In this environment Chromium draws WebGL in software (SwiftShader on 4 CPU cores), which managed about **6 to 7 frames a second** for the 3D ring at 1280 × 720 and **60 frames a second** for the flat 2D fallback. Software rendering says nothing useful about a real GPU. **A real Fire TV Stick has not been tested**, and that is the main open risk.

## Reduced motion, no WebGL, and accessibility

- **Reduced motion** (device setting, or a TV setting): the camera stays still, there is no shake, no flashes, no flying confetti. Each beat **cuts** between key poses (standing, hit, flat), and Grit bars jump instead of draining. The look test does this.
- **No WebGL** (or file opened from disk): a flat 2D canvas view with the same camera, the same cards, the same timings and the same overlay. The look test does this.
- The move is always shown by **icon, word and colour**, never colour alone. Grit is a number as well as a bar.
- Every beat has a caption ("The Polite Yeti · Grapple. Grapple catches Dot's High-flyer · clean hit −18"), marked `aria-live` for screen readers.
- Impact flashes stay well under three flashes a second.
- Phone buttons follow the existing 320 px and landscape rules; one action per screen.

## Player counts

- **2–4**: all cards in the ring, as in the look test (two at full size, four at 0.78 scale in two rows).
- **5–8** (**not prototyped**): proposal: the attacker and target step into the centre at full size while everyone else stands on the apron at about 0.55 scale, with name plates in two rows of four. This needs its own look test before the build.
- **Tag teams** (optional, later): pairs share a corner, either partner can be targeted, and a partner who is knocked out leaves the other alone. Owner decision 8.

## Uniqueness gate

**Closest titles:** classic Turnbuckle Tussle (same wrestlers and bell) and Relic Riot (a fight to be the last one standing).

**Against Relic Riot** (Grit, turns, action cards, storm):

- Relic Riot is **turn-based**: one player acts at a time with a **hand of action cards**, and a **storm** closes in. Main Event is **simultaneous and secret**: everyone commits to a target and a move at once, and the round plays out together. There is no hand, no deck, no drawing, no storm and no shrinking arena.
- The skill is **reading the room**: guessing what your target will choose (the triangle) and who is coming for you. In Relic Riot the skill is managing a hand over turns.
- Order comes from a **trivia bell**, which Relic Riot does not have.
- Damage comes from the **stats printed on the wrestler you picked**, so your pick changes your best move.
- **What we must not copy:** no shield or ward cards, no healing snack cards, no card hand, no storm or shrinking ring, no turn-by-turn action economy, no Moonmoss art or vocabulary, and no "health"/"HP" wording (we say Grit).

**Against classic Turnbuckle Tussle:** classic is a card grab with a hidden pile, one stat compared per bout, and cards changing hands. Main Event keeps one wrestler, reduces a shared Grit total, and adds targeting and the move triangle. It is a format of the same game, not a new tile.

**The ten gate questions in short:**

1. *Hook and action:* answer the bell, then pick a target and a move; watch the cards fight.
2. *Who sees what:* each phone sees its own choices; the TV sees ticks until the reveal; nobody sees the answer before the bell closes.
3. *Skill rewarded:* guessing a rival's move and choosing who to gang up on, under a quiz-set order.
4. *Win and size:* last wrestler standing, or most Grit after 10 rounds; 2–8 players; Tag teams optional later.
5. *Feel vs closest two:* see above.
6. *New game or mode:* a **format of Turnbuckle Tussle**, replacing the unbuilt Belt match. No new tile.
7. *Original assets:* the existing original roster, an original arena and card frame; illustrations provisional (licence unchecked).
8. *Content:* reuses the existing trivia banks and their fact-check routine; no new question content.
9. *Tests:* privacy (choices hidden), fairness (receipt-time band, seeded stances), reconnect mid-reveal, handover, reduced motion, no WebGL, 320 px phones.
10. *Repeat play:* 20 wrestlers with different stat shapes and specials, and the existing question banks.

## Build stages and honest estimate

| Stage | What | Rough size |
| --- | --- | --- |
| 0 | This brief and the look test | Done |
| 1 | Pure rules engine (pick, bell order, choose, resolve to beats, Grit, knockouts, Final Bell, whitelist views), room adapter reusing `slam-room.js`, phone screens, TV 3D ring with flat fallback, Main Event as a host setting. Tests: engine, privacy, HTTP, handover, browser. Specials limited to a few, or none | 4–6 working days, then a real-group playtest |
| 2 | All 20 Signatures, balance simulation, 5–8 player staging | 2–3 days |
| 3 | Tag teams, ringside answering, device voice lines | 2–3 days |
| Art | Licence check for the seven portraits; 13 more portraits in the same style | Owner and art time, outside the build |

Total: about two working weeks of build and review for Stages 1–3, plus playtests. The animation is the riskiest part on Fire TV; Stage 1 should be tried on a real Fire TV Stick before Stage 2 starts.

## Decisions for the owner

1. Approve Main Event as a **format inside Turnbuckle Tussle** (replacing the unbuilt Belt match), not a new tile?
2. The move triangle: **Strike > Grapple > High-flyer > Strike**, with stats Power, Stamina and Agility?
3. Starting Grit 100, damage 6 + stat ÷ 8, clean hits half as much again, reversals cost 5: accept as first numbers, to be tuned by simulation?
4. Round cap: **10 rounds, then Final Bell** (most Grit wins)?
5. Wrong or no answer: only moves you to the back and costs the pip (proposed), or also a small Grit penalty?
6. Knocked-out players: watch only, or answer **ringside** for fun with no effect (proposed), or win back a "kick-out" (one return at 10 Grit if they answer correctly, once a match)?
7. Wrestler pick: one of each wrestler per match (proposed), or allow duplicates?
8. Tag teams: build in Stage 3, or leave out?
9. Signatures: build all 20 in Stage 2, or ship Stage 1 with none?
10. Art: wait for the licence check and all 20 illustrations before release, or ship with the code-drawn SVG portraits and swap the illustrations in later?
11. 5–8 players: accept the "centre stage and apron" layout for a second look test?
12. Device voice reading captions on the TV, opt-in: yes for Stage 1?

## What was not checked

- A real Fire TV Stick, or any real GPU: the frame rate above is software rendering only.
- The balance numbers: no simulation has been run.
- The 5–8 player layout.
- The licence of the seven illustrations.
- A real group, and phone screens (none were built; this brief describes them).
