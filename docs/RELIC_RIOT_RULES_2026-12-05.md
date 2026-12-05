# Relic Riot — rules

**Rules version:** `original-2026-12-05` · **Players:** 2–12 · **Battles:** free-for-all, or Heroes v Monsters · **Status:** implemented and simulation-balanced; not yet playtested by a real group.

This document says exactly what the server (`relic-riot-game.js`) does. It replaces [the 30 November rules](RELIC_RIOT_RULES_2026-11-30.md), which described four heroes for 2–4 players. A test (`test/relic-riot-rules.test.js`) checks that every character, deck count and card sentence below matches the engine.

Relic Riot is an original Jambaloop fantasy card battle. Every character, card name, effect, sentence and drawing is Jambaloop's own work. The TV shows the arena; each phone holds one player's private cards. There are no quiz questions.

## The aim

- **Free-for-all:** be the last character standing.
- **Heroes v Monsters:** be on the last side with anyone standing. Your side wins together, even if you were knocked out earlier.

Everyone starts with **12 health**, no shield and three cards.

## Choosing characters

There are **twelve characters: six Heroes and six Monsters.** Each one has their own deck of 24 cards.

1. Each phone shows all twelve characters with their picture, name, title and play style. Tap one to ask for it: the phone then shows that character's personality, their three named cards, what they are good at and their catch. You can change your mind until the cards are dealt. **Surprise me** asks for any character. Your last character from the previous game is marked, but not kept for you.
2. The TV shows who has asked for whom.
3. The cards are dealt as soon as everyone has chosen. The TV, or the captain's phone, can also **deal the rest at random** at any time, so nobody has to wait for a slow phone.
4. **Tapping first does not help.** When the cards are dealt, the players are taken in a random order. Each gets the character they asked for if it is still free. If two players asked for the same character, the draw decides who gets it, and the other gets a free character at random. The TV says who got a surprise.
5. **Heroes v Monsters:** picking a Hero puts you on the Heroes side; picking a Monster puts you on the Monsters side. The sides never differ by more than one player. If your side is already full when the cards are dealt, you are given a character on the other side.
6. **Rematch:** everyone picks again. Your last character is highlighted, but not kept for you.

## Seats and who goes first

- **Free-for-all:** the seats are shuffled. In a two-player duel the second player starts with **1 shield and one extra card**, because going second is a small handicap.
- **Heroes v Monsters:** the seats alternate between the sides, so every Hero sits between Monsters and the other way round.
  - **Even sides:** a coin toss decides which side starts. The side that goes second starts with a little shield, handed out 1 at a time from its first player (the table below).
  - **Uneven sides:** the smaller side starts. Each of its characters starts with extra health, and the side shares out some shield, 1 at a time from its first player (the table below).

## Your turn

1. You draw one card automatically.
2. Tap a card to read it. If it hits someone, tap the rival you want. Then tap **Play**.
3. A normal card ends your turn. A card that says **Go again** (↻) lets you play another card.
4. **No more than three cards in one turn**, even if the third says Go again.
5. After your first card you may tap **End my turn** to keep the rest of your cards. You must play at least one card each turn.

**Hand limit:** you can hold at most **seven cards**. Any draw that would go past seven is skipped. When your draw pile runs out, your used cards are shuffled into a new draw pile. The card you are playing goes onto your used pile after it works, so it can never draw itself.

Only the player whose turn it is can play. Nobody can win by tapping faster.

## Health, shield and guard

- **Hits** take away shield first, then health.
- **Shield** (◇): you can hold up to **5**. It stays until a hit uses it.
- **Health** (♥): you can never heal above your starting health. Healing or shield past the limit is lost.
- **Guard:** some cards say *block the next hit on you completely*. The next hit does nothing at all, then the guard is gone. You can only have one guard at a time.
- **Shield cannot stop it:** a few cards hit straight through shield.
- When your health reaches 0 you are **knocked out**.

## Who you can hit

- **Free-for-all:** any other character still standing. At **7 or more players**, you can only hit the **two nearest rivals on each side of you**, so you never have to scan the whole table. (Knocked-out seats are skipped when counting.)
- **Heroes v Monsters:** only the other side. You can never hit a teammate.
- **"The nearest rival on each side of you"** means the closest rival to your left and the closest to your right, skipping teammates and knocked-out seats. If they are the same character, they are hit once.
- **Helping cards** ("yourself or a teammate", "you and every teammate") only ever help your own side. In a free-for-all you have no teammates, so they help only you.

## The first lap is protected

In the first lap nobody can lose more than **2 health from one rival's turn**, however many cards that rival plays. Shield still blocks first. At **5 or more players**, nobody can be knocked below **6 health** in the first lap either. So everyone always gets at least one turn before they can be knocked out.

## Laps and the storm

- **A lap** is one turn for each character standing. In Heroes v Monsters the sides take turns one after another, so a lap is two turns for each character on the bigger side. After the first lap, each lap is one turn longer than that (except in a duel), so the storm lands after a different player each time.
- **The storm:** from a certain lap (the table below), a storm hits **every character still standing** at once as each lap begins, so the "lap 6 storm" lands the moment lap 5 ends. **Shield cannot stop it.** It starts small and slowly gets stronger, so every game ends.
  - At 2–4 players (and 2 v 1) it hits for 1, then 1 more every lap.
  - At 5 or more players it hits for 1 and rises by 1 only every few laps (every 3 laps at most tables, every 2 laps in a 5 v 5 battle), so the players, not the storm, settle more games. In a 6 v 5 or 6 v 6 battle it hits for 2 and rises by 2 every 2 laps.
  - In a team battle of 8 to 10 the storm begins early (lap 2) but weak: a longer team battle tips towards the Heroes, so the storm cannot wait there.
  - The TV and the phones always say when the storm begins and when it next gets stronger.
- In Heroes v Monsters each side takes turns round its own characters still standing. A side with fewer characters left gets to act with each of them more often.

## Winning, draws and places

- **Free-for-all:** the last character standing wins. If the storm knocks out everyone left at the same moment, whoever had the **most health just before that storm** wins. Equal health shares the win.
- **Heroes v Monsters:** the last side with anyone standing wins, and everyone on it shares first place. If the storm takes everyone left, the side with more health in total just before it wins. Equal totals are a draw.
- Places in a free-for-all count from the end: the first knocked out finishes last. Characters knocked out by the same card or storm share a place.

## When you are knocked out

Your phone does not go blank. It shows:

- **KNOCKED OUT** with your character, and the place you finished (free-for-all), or how many teammates are still standing (Heroes v Monsters).
- What just happened in the arena.
- **Still in the arena:** every character still standing, with their health and shield, and who is playing now.

You cannot play cards. Your cards stay private. In Heroes v Monsters your side can still win, and you share the win if it does. Everyone is back in for the rematch.

## Table numbers in one place

These are the only numbers that change with the size of the table. The TV shows the ones that matter.

| Players | Battle | Storm from lap | Storm damage | First-lap floor | Who you can hit | Head start |
| ---: | --- | ---: | --- | ---: | --- | --- |
| 2 | Duel (either battle) | 9 | 1, then 2, 3… | — | Any rival | Second player: 1 shield and 1 extra card |
| 3 | Free-for-all | 6 | 1, then 2, 3… | — | Any rival | None |
| 3 | Heroes v Monsters (2 v 1) | 8 | 1, then 2, 3… | — | Anyone on the other side | Smaller side (1) starts, +13 health each; 1 shield each |
| 4 | Free-for-all | 6 | 1, then 2, 3… | — | Any rival | None |
| 4 | Heroes v Monsters (2 v 2) | 7 | 1, then 2, 3… | — | Anyone on the other side | Second side: 1 shield each |
| 5 | Free-for-all | 6 | 1, rising by 1 every 3 laps | 6 | Any rival | None |
| 5 | Heroes v Monsters (3 v 2) | 5 | 1, rising by 1 every 3 laps | 6 | Anyone on the other side | Smaller side (2) starts, +6 health each; 1 shield each |
| 6 | Free-for-all | 6 | 1, rising by 1 every 3 laps | 6 | Any rival | None |
| 6 | Heroes v Monsters (3 v 3) | 4 | 1, rising by 1 every 3 laps | 6 | Anyone on the other side | Second side: 1 shield each |
| 7 | Free-for-all | 6 | 1, rising by 1 every 3 laps | 6 | 2 nearest rivals each side | None |
| 7 | Heroes v Monsters (4 v 3) | 4 | 1, rising by 1 every 3 laps | 6 | Anyone on the other side | Smaller side (3) starts, +4 health each; 1 shield for each of its first 2 players |
| 8 | Free-for-all | 6 | 1, rising by 1 every 3 laps | 6 | 2 nearest rivals each side | None |
| 8 | Heroes v Monsters (4 v 4) | 2 | 1, rising by 1 every 3 laps | 6 | Anyone on the other side | Second side: 1 shield for each of its first 3 players |
| 9 | Free-for-all | 5 | 1, rising by 1 every 3 laps | 6 | 2 nearest rivals each side | None |
| 9 | Heroes v Monsters (5 v 4) | 2 | 1, rising by 1 every 3 laps | 6 | Anyone on the other side | Smaller side (4) starts, +1 health each; 3 shield for each of its first 3 players, 2 for the last |
| 10 | Free-for-all | 5 | 1, rising by 1 every 3 laps | 6 | 2 nearest rivals each side | None |
| 10 | Heroes v Monsters (5 v 5) | 2 | 1, rising by 1 every 2 laps | 6 | Anyone on the other side | Second side: 1 shield for each of its first 4 players |
| 11 | Free-for-all | 4 | 1, rising by 1 every 3 laps | 6 | 2 nearest rivals each side | None |
| 11 | Heroes v Monsters (6 v 5) | 3 | 2, rising by 2 every 2 laps | 6 | Anyone on the other side | Smaller side (5) starts, +1 health each; 2 shield for each of its first 2 players, 1 for each of the rest |
| 12 | Free-for-all | 3 | 1, rising by 1 every 3 laps | 6 | 2 nearest rivals each side | None |
| 12 | Heroes v Monsters (6 v 6) | 3 | 2, rising by 2 every 2 laps | 6 | Anyone on the other side | None |

## The twelve characters

Nobody is "the best". Each character has a style, a reason to choose them and a real catch.

| Character | Side | Play style | Personality |
| --- | --- | --- | --- |
| **Luma Reed**, Lantern Scout | Hero | Direct attacks | A fearless bog explorer whose lantern packs a bright little punch. |
| **Bramble-8**, Brass Gardener | Hero | Attack and protect | A cheerful garden automaton who grows protection while causing a little chaos. |
| **Nimbus Nell**, Cloud Shepherd | Hero | Attack and recover | A skyward wanderer who finds a soft landing in the middle of every scuffle. |
| **Mox Cap**, Mushroom Courier | Hero | Cards and combinations | A speedy forest courier with one more surprise tucked inside every parcel. |
| **Pip Thimble**, Sock Wizard | Hero | Tricks and theft | A very small wizard whose spells mostly do what they were told. |
| **Captain Marigold**, Kite Pilot | Hero | Quick combinations | A daring pilot who never plays one card when three will do. |
| **Grumble Gus**, Bridge Troll | Monster | Heavy hits | A bridge troll who only wants his toll, a nap and for everyone to stop being so loud. |
| **Fizzwick**, Soda Slime | Monster | Bounces back | A fizzy little slime who bounces back from absolutely everything. |
| **Snaggle**, Sock Goblin | Monster | Pinches cards | A goblin with a sack of odd socks and absolutely no idea how they got there. |
| **Madame Moth**, Jumper Nibbler | Monster | Nibble and heal | A very grand moth who considers your best jumper a light lunch. |
| **Boulder Bob**, Pebble Golem | Monster | Shield wall | A golem made of friendly pebbles. Slow to anger, slower to move. |
| **Whoops**, Bedsheet Ghost | Monster | Spooks and dodges | A ghost who is far more startled than startling. |

### The Heroes

#### Luma Reed — Lantern Scout

- **Play style:** Direct attacks
- **Personality:** A fearless bog explorer whose lantern packs a bright little punch.
- **Why choose them:** The clearest attacker: point at a rival and hit hard.
- **The catch:** Her own cards add no healing, shield or extra cards.
- Icon cards (18): 7 Relic Rattle, 4 Quick Jab, 3 Pocket Ward, 2 Campfire Snack, 2 Bright Idea.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 3 | **Lantern Lunge** | Hit a rival for 4. |
| 2 | **Blinding Flash** | Hit the nearest rival on each side of you for 2. |
| 1 | **Marsh Light** | Hit a rival for 3. Shield cannot stop it. |

#### Bramble-8 — Brass Gardener

- **Play style:** Attack and protect
- **Personality:** A cheerful garden automaton who grows protection while causing a little chaos.
- **Why choose them:** A steady fighter who rebuilds a little protection while attacking.
- **The catch:** Shield never stops the storm, so hiding cannot win.
- Icon cards (18): 8 Relic Rattle, 3 Quick Jab, 3 Campfire Snack, 3 Bright Idea, 1 Cheeky Swipe.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 3 | **Hedge Hammer** | Hit a rival for 3. If you have no shield, gain 1. |
| 1 | **Iron Trellis** | Block the next hit on you completely. |
| 2 | **Greenhouse** | You and every teammate gain 2 shield. |

#### Nimbus Nell — Cloud Shepherd

- **Play style:** Attack and recover
- **Personality:** A skyward wanderer who finds a soft landing in the middle of every scuffle.
- **Why choose them:** Attacks while repairing a little of the damage already taken.
- **The catch:** Healing is wasted at full health and cannot bring anyone back.
- Icon cards (18): 5 Relic Rattle, 6 Quick Jab, 2 Pocket Ward, 1 Campfire Snack, 4 Bright Idea.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 3 | **Cloud Cushion** | Hit a rival for 3 and heal 1. |
| 2 | **Silver Lining** | Heal yourself or a teammate 3. |
| 1 | **Gentle Rain** | You and every teammate heal 2. Go again. |

#### Mox Cap — Mushroom Courier

- **Play style:** Cards and combinations
- **Personality:** A speedy forest courier with one more surprise tucked inside every parcel.
- **Why choose them:** More cards in hand means a better second and third play.
- **The catch:** Seven cards in hand and three plays a turn are the limit.
- Icon cards (18): 7 Relic Rattle, 3 Quick Jab, 5 Pocket Ward, 2 Campfire Snack, 1 Cheeky Swipe.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 3 | **Parcel Pounce** | Hit a rival for 1, draw 2 cards, go again. |
| 2 | **Return to Sender** | Take the top card of your discard pile back. Go again. |
| 1 | **Special Delivery** | Draw 3 cards. |

#### Pip Thimble — Sock Wizard

- **Play style:** Tricks and theft
- **Personality:** A very small wizard whose spells mostly do what they were told.
- **Why choose them:** Borrows a rival’s shield and keeps the cards coming.
- **The catch:** His hits are small, and the Brolly is weak against a rival with no shield.
- Icon cards (18): 9 Relic Rattle, 2 Quick Jab, 2 Pocket Ward, 2 Campfire Snack, 1 Bright Idea, 2 Shield Bash.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 3 | **Wonky Wand** | Hit a rival for 2 and draw 1 card. |
| 2 | **Borrowed Brolly** | Take all of a rival’s shield for yourself, then hit them for 1. Go again. |
| 1 | **Vanishing Trick** | A rival loses 2 cards at random. Go again. |

#### Captain Marigold — Kite Pilot

- **Play style:** Quick combinations
- **Personality:** A daring pilot who never plays one card when three will do.
- **Why choose them:** Strings small hits together in one turn.
- **The catch:** Three plays a turn is still the limit, and each hit is small.
- Icon cards (18): 8 Relic Rattle, 3 Quick Jab, 2 Pocket Ward, 3 Campfire Snack, 2 Bright Idea.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 3 | **Loop the Loop** | Hit a rival for 2. Go again. |
| 2 | **Dive Bomb** | Hit a rival for 2, plus 1 for each card you already played this turn. |
| 1 | **Tailwind** | Draw 2 cards and gain 1 shield. Go again. |

### The Monsters

#### Grumble Gus — Bridge Troll

- **Play style:** Heavy hits
- **Personality:** A bridge troll who only wants his toll, a nap and for everyone to stop being so loud.
- **Why choose them:** Hits hard and knocks a card out of a rival’s hand.
- **The catch:** Slow: almost nothing in his deck lets him go again.
- Icon cards (18): 6 Relic Rattle, 3 Quick Jab, 3 Pocket Ward, 3 Campfire Snack, 1 Bright Idea, 2 Shield Bash.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 3 | **Toll, Please** | Hit a rival for 3. They lose 1 card at random. |
| 2 | **Bridge Stomp** | Hit the nearest rival on each side of you for 2. |
| 1 | **Big Sulk** | Heal 4. |

#### Fizzwick — Soda Slime

- **Play style:** Bounces back
- **Personality:** A fizzy little slime who bounces back from absolutely everything.
- **Why choose them:** Heals and shields at once, then sneaks a hit past a shield.
- **The catch:** Not much damage, and healing is wasted at full health.
- Icon cards (18): 7 Relic Rattle, 4 Quick Jab, 2 Pocket Ward, 2 Bright Idea, 3 Cheeky Swipe.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 2 | **Bubble Up** | Heal 2 and gain 1 shield. |
| 3 | **Sticky Splat** | Hit a rival for 2. Shield cannot stop it. Go again. |
| 1 | **Fizz Pop** | You and every teammate heal 2. Go again. |

#### Snaggle — Sock Goblin

- **Play style:** Pinches cards
- **Personality:** A goblin with a sack of odd socks and absolutely no idea how they got there.
- **Why choose them:** Empties a rival’s hand while filling her own.
- **The catch:** Pinching cards does not hurt anyone by itself.
- Icon cards (18): 8 Relic Rattle, 4 Quick Jab, 1 Pocket Ward, 2 Campfire Snack, 3 Bright Idea.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 3 | **Pickpocket** | A rival loses 1 card at random and you draw 1. Go again. |
| 2 | **Snatch and Grab** | Take all of a rival’s shield for yourself, then hit them for 2. |
| 1 | **Sock Drawer** | Draw 3 cards. |

#### Madame Moth — Jumper Nibbler

- **Play style:** Nibble and heal
- **Personality:** A very grand moth who considers your best jumper a light lunch.
- **Why choose them:** Every nibble hurts a rival and patches her up.
- **The catch:** Her hits are small, and the healing is wasted at full health.
- Icon cards (18): 7 Relic Rattle, 1 Quick Jab, 3 Pocket Ward, 3 Campfire Snack, 3 Bright Idea, 1 Cheeky Swipe.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 3 | **Nibble Nibble** | Hit a rival for 2 and heal 2. |
| 1 | **Lamp Dance** | Block the next hit on you completely. Draw 1 card. |
| 2 | **Flutter By** | Hit the nearest rival on each side of you for 2. |

#### Boulder Bob — Pebble Golem

- **Play style:** Shield wall
- **Personality:** A golem made of friendly pebbles. Slow to anger, slower to move.
- **Why choose them:** Builds a big shield, shares it, then hits harder for each shield he holds.
- **The catch:** Landslide is weak without a shield, and the storm ignores shield.
- Icon cards (18): 9 Relic Rattle, 2 Quick Jab, 2 Pocket Ward, 1 Campfire Snack, 2 Bright Idea, 2 Shield Bash.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 2 | **Stand Behind Me** | Give 2 shield to yourself or a teammate. Go again. |
| 3 | **Landslide** | Hit a rival for 2, plus 1 for each shield you have. |
| 1 | **Skipping Stone** | Hit the nearest rival on each side of you for 1. Go again. |

#### Whoops — Bedsheet Ghost

- **Play style:** Spooks and dodges
- **Personality:** A ghost who is far more startled than startling.
- **Why choose them:** Breaks a shield, dodges a hit and makes rivals drop cards.
- **The catch:** Easily hurt once the one dodge is used.
- Icon cards (18): 6 Relic Rattle, 4 Quick Jab, 2 Pocket Ward, 2 Campfire Snack, 2 Bright Idea, 2 Cheeky Swipe.

| Copies | Named card | What it does |
| ---: | --- | --- |
| 3 | **Boo!** | Hit a rival for 2. They lose 1 card at random. |
| 1 | **Walk Through Walls** | Block the next hit on you completely. Go again. |
| 2 | **Rattle the Chains** | Break all of a rival’s shield, then hit them for 3. |

Shared icon cards:

| Card | What it does |
| --- | --- |
| **Relic Rattle** | Hit a rival for 3. |
| **Quick Jab** | Hit a rival for 1. Go again. |
| **Pocket Ward** | Gain 2 shield. |
| **Campfire Snack** | Heal 2. |
| **Bright Idea** | Draw 1 card. Go again. |
| **Shield Bash** | Hit a rival for 2. Gain 1 shield. |
| **Cheeky Swipe** | Hit a rival for 2. Heal 1. |

## Reliability and fairness guarantees

- **The server decides everything.** Phones send a request ("play this card on this rival"); the server checks it and works out the result. A phone never changes health, shield or cards itself.
- **Only the active player can play.** Every request carries the game, turn, revision and its own request ID. A double tap or a retry does nothing twice. A request from an old turn, a card you do not hold, a teammate as an attack target, a rival out of reach, a fourth card or a play after the game is finished is refused and changes nothing.
- **Picks:** two phones may choose at the same moment, so a pick is checked against the game and the pick phase, not the revision. A repeated pick changes nothing. Only the TV host or the captain can deal. No card is dealt before the pick ends.
- **Disconnected turn:** the game never plays for anyone. After the reconnect grace, the TV host can pass the turn of a player whose phone has gone. That player keeps their cards, health and shield; the storm still moves on.
- **Server restart:** the whole game, including a pick in progress, is plain data. It travels in the TV's sealed copy of the room and comes back exactly as it was, mid-pick or mid-turn. Relic Riot has no countdown timers.
- **Game Night:** Relic Riot can be a Game Night game; the pick, the battle and the result all run in the playlist. **After Hours never changes this game.**

## What each screen may see

| Screen | Sees | Can do |
| --- | --- | --- |
| TV | Every seat's character, side, health, shield, guard and number of cards; who is playing; the card just played and what it did; the storm; in the pick, who asked for which character; the result | Deal at random during the pick; pass a disconnected turn; start a rematch |
| Phone on its turn | Everything the TV sees, plus its own cards, which cards it can play and who it can hit | Pick a character; play a card; end the turn |
| Any other phone | Everything the TV sees, plus its own cards to read | Pick a character; read its own cards |

Nobody's hand, draw pile order, used pile or request receipts are ever sent to the TV, to another phone or down the live stream. The only card names that leave a phone are cards that have really been played. The server sends each screen a whitelist view (`publicView()`), never its own state.

## Balance

The deck numbers and table numbers above were tuned by thousands of seeded simulated games with a simple scripted player. The tables, the method and what a simulation cannot tell us are in [the 5 December review](RELIC_RIOT_REVIEW_2026-12-05.md). Simulated win rates are engineering evidence about the rules, not predictions of how real people will play. Run `node scripts/relic-riot-balance.mjs` to reproduce them.
