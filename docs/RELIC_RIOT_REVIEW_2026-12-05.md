# Relic Riot review — 5 December 2026

**Status:** built and tested; in review as [PR #212](https://github.com/LCBlakey24-alt/jambaloop/pull/212). **Not merged, not deployed, not playtested by a real group.** The rules this review measures are [RELIC_RIOT_RULES_2026-12-05.md](RELIC_RIOT_RULES_2026-12-05.md) (rules version `original-2026-12-05`). It follows the owner's 1 December direction in [the character and art plan](RELIC_RIOT_CHARACTERS_AND_ART_ROADMAP_2026-12-01.md).

Relic Riot is original. No decks, card names, card counts, effects, characters, wording or art were taken from any commercial card game, and no commercial rulebook was opened.

Statuses, kept apart:

| Step | Status |
| --- | --- |
| Rules written | Done, in the rules document above |
| Engine and privacy tests | Done and passing (see "What was verified") |
| UI checked in real browsers | Done: Chromium, TV and phone sizes, every phase listed below |
| Reviewed PR | [#212](https://github.com/LCBlakey24-alt/jambaloop/pull/212), open |
| Deployed | **No** |
| Real-group playtest | **No** |

## What changed

**The game**

- **Twelve characters, all playable:** six Heroes and six Monsters. Each has their own deck of 24 cards: 18 shared icon cards in their own mix, plus three named cards of their own (six copies in all). Every character has a play style, a reason to choose them and a catch, shown on the pick screen.
- **2 to 12 players** (was 2 to 4). Two battles: **everyone for themselves** and **Heroes v Monsters**. In Heroes v Monsters the character you pick decides your side, the sides are kept level (an odd table is one apart), seats alternate sides, and you can never hit a teammate. Helping cards can go to yourself or a teammate.
- **A pick phase replaces the random hero deal.** Each phone asks for a character or taps **Surprise me**. Wishes are public; nothing is locked by tapping first. Clashes, Surprise me and any player who has not chosen are settled by a random draw at the deal, which the TV or the captain starts. In Heroes v Monsters the draw also keeps the sides level. A rematch goes back to the pick, reshuffles every deck, and shows each player their last character only as a highlight on their own phone.
- **One play a turn, with go again.** "Chain" is gone. A card marked go again gives another play, up to three cards a turn, and the player can stop early.
- **Big-table rules**, all from one `tableRules(count, battle)` function:
  - in the first lap nobody can lose more than 2 health on one rival's turn, and at 5 or more players nobody can be pushed below 6 in the first lap;
  - at 7 or more in a free-for-all you can only hit the two nearest rivals on each side;
  - the storm starts earlier at bigger tables (lap 9 in a duel, lap 3 at 9 or more players) and grows each lap, by 2 a step above 8 players; after the first lap a lap lasts one turn longer than the number still standing, so the storm lands one seat later each time and no seat is always last before it;
  - **head starts:** whoever goes second in a duel starts with 1 shield and 1 extra card; in an even team battle the second side shares out a little shield seat by seat; in an uneven team battle the smaller side goes first with extra health and a little shared shield. Every number was measured, not guessed (below).
- **If the storm takes everyone left**, the most health going into it wins; equal health shares the win.

**Balance (this round)**

Card mixes and a few named cards were retuned by seeded simulation. Text that changed on a card:

- **Borrowed Brolly** (Pip Thimble): now also "Go again."
- **Stand Behind Me** (Boulder Bob): 2 copies, "Give 2 shield to yourself or a teammate. Go again." (was 3 copies of 3 shield).
- Copies changed: Landslide 3, Bubble Up 2, Sticky Splat 3.

**Screens**

- `public/relic-riot-view.js` now draws the whole game. The pick screen shows both sides, who asked for whom, clashes, YOUR PICK / LAST TIME labels, a Surprise me button and a "Good at / Watch out" panel. Tiles are never disabled (the earlier build read fields that did not exist and locked every tile).
- Portraits inside buttons are no longer colour-inverted by the site-wide button image rule.
- The hit strip on the phone ("you lost 2 shield and 1 health") is readable, and the phone's lap note mentions the opening floor at 5+ players.
- The TV finale is a grid with the replay buttons beside the title, and 7–12-player results use compact rows, so 12 results fit at 1280×720 without running under the buttons.
- Allies are visibly different: in Heroes v Monsters every seat, standing row and result row carries its side's colour and label, the "Who do you hit?" list only ever holds reachable rivals, and helping cards ask "Who is it for?" with YOU / TEAMMATE tags.
- Motion: card movement animates only `transform` and `opacity`; with reduced motion nothing moves (checked in the browser), and opening a finished game replays nothing.

**Descriptions** updated: the tile text in `public/game-config.js`, the shelf steps in `public/game-carousel.js`, the launcher steps in `public/home-launcher.js`, the full How to play in `public/learning.js`, the illustrated guide scene in `public/guide-show.js`, the narration, duo and guide scripts, and a dated note on the 1 December plan.

## Roster

| Character | Side | Play style | Named cards (copies) | Icon cards |
| --- | --- | --- | --- | --- |
| **Luma Reed**, Lantern Scout | Hero | Direct attacks | Lantern Lunge (3), Blinding Flash (2), Marsh Light (1) | 7 Rattle, 4 Jab, 3 Ward, 2 Snack, 2 Idea |
| **Bramble-8**, Brass Gardener | Hero | Attack and protect | Hedge Hammer (3), Iron Trellis (1), Greenhouse (2) | 8 Rattle, 3 Jab, 3 Snack, 3 Idea, 1 Swipe |
| **Nimbus Nell**, Cloud Shepherd | Hero | Attack and recover | Cloud Cushion (3), Silver Lining (2), Gentle Rain (1) | 5 Rattle, 6 Jab, 2 Ward, 1 Snack, 4 Idea |
| **Mox Cap**, Mushroom Courier | Hero | Cards and combinations | Parcel Pounce (3), Return to Sender (2), Special Delivery (1) | 7 Rattle, 3 Jab, 5 Ward, 2 Snack, 1 Swipe |
| **Pip Thimble**, Sock Wizard | Hero | Tricks and theft | Wonky Wand (3), Borrowed Brolly (2), Vanishing Trick (1) | 9 Rattle, 2 Jab, 2 Ward, 2 Snack, 1 Idea, 2 Bash |
| **Captain Marigold**, Kite Pilot | Hero | Quick combinations | Loop the Loop (3), Dive Bomb (2), Tailwind (1) | 8 Rattle, 3 Jab, 2 Ward, 3 Snack, 2 Idea |
| **Grumble Gus**, Bridge Troll | Monster | Heavy hits | Toll, Please (3), Bridge Stomp (2), Big Sulk (1) | 6 Rattle, 3 Jab, 3 Ward, 3 Snack, 1 Idea, 2 Bash |
| **Fizzwick**, Soda Slime | Monster | Bounces back | Bubble Up (2), Sticky Splat (3), Fizz Pop (1) | 7 Rattle, 4 Jab, 2 Ward, 2 Idea, 3 Swipe |
| **Snaggle**, Sock Goblin | Monster | Pinches cards | Pickpocket (3), Snatch and Grab (2), Sock Drawer (1) | 8 Rattle, 4 Jab, 1 Ward, 2 Snack, 3 Idea |
| **Madame Moth**, Jumper Nibbler | Monster | Nibble and heal | Nibble Nibble (3), Lamp Dance (1), Flutter By (2) | 7 Rattle, 1 Jab, 3 Ward, 3 Snack, 3 Idea, 1 Swipe |
| **Boulder Bob**, Pebble Golem | Monster | Shield wall | Stand Behind Me (2), Landslide (3), Skipping Stone (1) | 9 Rattle, 2 Jab, 2 Ward, 1 Snack, 2 Idea, 2 Bash |
| **Whoops**, Bedsheet Ghost | Monster | Spooks and dodges | Boo! (3), Walk Through Walls (1), Rattle the Chains (2) | 6 Rattle, 4 Jab, 2 Ward, 2 Snack, 2 Idea, 2 Swipe |

Full card text for every deck is in the rules document.

## Balance

**Method.** `node scripts/relic-riot-balance.mjs` plays seeded games with one simple scripted player for every seat and characters dealt at random (seed 20261205; about 40 seconds). It is deterministic: running it twice gives the same tables. `test/relic-riot-balance.test.js` runs a small pinned version on every `npm test`, with loose bounds that catch a broken deck or table rule, not small drifts. A scripted player is not a person, so these numbers are evidence about the rules, not predictions.

Minutes assume 20 seconds a turn. "First player out waits" is the number of turns from the first knockout to the end of the game. "Storm decides" is how often the last knockout came from the storm.

### Length and waiting

| Table | Games | Turns (median / 90th) | Minutes (median / 90th) | Laps (median) | First player out waits, turns (median / 90th) | Storm decides |
| --- | ---: | --- | --- | ---: | --- | ---: |
| Duel | 24000 | 11 / 17 | 3.7 / 5.7 | 6 | 0 / 0 | 9% |
| Free-for-all 4 | 8000 | 22 / 27 | 7.3 / 9.0 | 6 | 6 / 11 | 24% |
| Free-for-all 8 | 4000 | 37 / 41 | 12.3 / 13.7 | 5 | 11 / 16 | 50% |
| Free-for-all 12 | 4000 | 40 / 43 | 13.3 / 14.3 | 4 | 12 / 15 | 43% |
| Heroes v Monsters 2 v 2 | 8000 | 25 / 30 | 8.3 / 10.0 | 7 | 13 / 18 | 26% |
| Heroes v Monsters 4 v 4 | 4000 | 38 / 43 | 12.7 / 14.3 | 7 | 24 / 28 | 62% |
| Heroes v Monsters 6 v 6 | 4000 | 42 / 46 | 14.0 / 15.3 | 5 | 25 / 29 | 80% |
| Heroes v Monsters 2 v 1 | 4000 | 26 / 32 | 8.7 / 10.7 | 8 | 12 / 17 | 39% |
| Heroes v Monsters 3 v 2 | 4000 | 29 / 33 | 9.7 / 11.0 | 6 | 16 / 19 | 61% |
| Heroes v Monsters 4 v 3 | 4000 | 38 / 42 | 12.7 / 14.0 | 7 | 24 / 28 | 62% |
| Heroes v Monsters 5 v 4 | 4000 | 35 / 38 | 11.7 / 12.7 | 5 | 19 / 23 | 78% |
| Heroes v Monsters 6 v 5 | 4000 | 41 / 46 | 13.7 / 15.3 | 5 | 25 / 28 | 79% |

### Win rate by character (points from even)

| Character | Side | Duel | Free-for-all 4 | Free-for-all 8 | Free-for-all 12 | Heroes v Monsters 2 v 2 | Heroes v Monsters 4 v 4 | Heroes v Monsters 6 v 6 | Heroes v Monsters 2 v 1 | Heroes v Monsters 3 v 2 | Heroes v Monsters 4 v 3 | Heroes v Monsters 5 v 4 | Heroes v Monsters 6 v 5 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Luma Reed | Hero | −1.7 | −1.9 | −2.9 | −2.8 | +1.7 | +0.5 | −0.2 | −0.5 | −0.0 | −1.4 | +0.3 | −1.0 |
| Bramble-8 | Hero | +3.2 | +2.1 | +2.1 | +1.6 | +0.6 | +3.8 | −0.2 | +3.4 | −0.1 | +0.9 | +1.0 | +0.1 |
| Nimbus Nell | Hero | +2.4 | −1.6 | +2.2 | +0.6 | −4.3 | +2.3 | −0.2 | −12.3 | −3.1 | −2.9 | +0.6 | −1.1 |
| Mox Cap | Hero | −5.8 | −2.0 | −2.3 | −1.2 | −0.5 | −0.3 | −0.2 | +4.4 | −3.9 | −2.1 | −1.2 | −0.7 |
| Pip Thimble | Hero | −4.0 | −0.4 | −0.8 | −1.6 | +0.5 | +2.4 | −0.2 | +5.6 | +2.5 | +0.4 | +0.4 | −1.4 |
| Captain Marigold | Hero | −2.3 | −3.5 | −1.8 | −1.7 | −1.1 | +0.9 | −0.2 | −6.3 | −4.3 | −1.9 | −0.4 | −0.6 |
| Grumble Gus | Monster | −2.9 | +0.1 | −0.9 | −0.4 | +1.0 | −2.4 | +0.1 | +2.8 | +1.8 | +1.3 | +0.9 | +1.2 |
| Fizzwick | Monster | +2.9 | +1.5 | +4.5 | +2.5 | +0.8 | −0.7 | +0.1 | −7.5 | +2.1 | +1.9 | +1.8 | +1.4 |
| Snaggle | Monster | +0.6 | −3.1 | −3.0 | −2.1 | +2.2 | −0.0 | +0.1 | +5.8 | +2.3 | +5.6 | +1.3 | +0.7 |
| Madame Moth | Monster | +3.4 | +3.6 | +1.5 | +0.3 | +2.4 | −1.8 | +0.1 | +3.2 | +1.9 | +2.1 | +1.2 | +1.3 |
| Boulder Bob | Monster | +3.3 | +2.8 | +0.8 | +1.3 | +0.0 | −2.5 | +0.1 | −3.3 | −2.5 | +0.8 | +0.1 | +1.0 |
| Whoops | Monster | +0.8 | +2.5 | +0.7 | +3.5 | −3.0 | −2.1 | +0.1 | −3.9 | +1.1 | +2.2 | +0.8 | +0.7 |
| **Even is** | | 50.0% | 25.0% | 12.5% | 8.3% | 50.0% | 50.0% | 50.0% | 50.0% | 50.0% | 50.0% | 50.0% | 50.0% |

### Heroes v Monsters and seats

| Table | Heroes win (team battle) / hero average (free-for-all) | Who starts, points from even | Seats, points from even (seat 1 plays first) |
| --- | ---: | ---: | --- |
| Duel | −1.4 pts | +1.7 (first seat) | +1.7 −1.7 |
| Free-for-all 4 | −1.2 pts | +1.3 (first seat) | +1.3 −0.6 −0.5 −0.2 |
| Free-for-all 8 | −0.6 pts | −0.5 (first seat) | −0.5 −0.9 +0.2 +0.8 +1.1 +0.1 −0.4 −0.2 |
| Free-for-all 12 | −0.8 pts | −0.8 (first seat) | −0.8 −1.5 +0.3 +0.8 +0.8 +1.7 +1.2 +0.4 −0.2 −1.2 −0.8 −0.6 |
| Heroes v Monsters 2 v 2 | 49.5% | +2.6 (first side) | +2.6 −2.6 +2.6 −2.6 |
| Heroes v Monsters 4 v 4 | 51.6% | +2.2 (first side) | +2.2 −2.2 +2.2 −2.2 +2.2 −2.2 +2.2 −2.2 |
| Heroes v Monsters 6 v 6 | 49.9% | +3.1 (first side) | +3.1 −3.1 +3.1 −3.1 +3.1 −3.1 +3.1 −3.1 +3.1 −3.1 +3.1 −3.1 |
| Heroes v Monsters 2 v 1 | 49.7% | +2.0 (smaller side) | +2.0 −2.1 −2.1 |
| Heroes v Monsters 3 v 2 | 48.7% | +0.9 (smaller side) | +0.9 −0.9 +0.9 −0.9 −0.9 |
| Heroes v Monsters 4 v 3 | 48.3% | −4.1 (smaller side) | −4.1 +4.1 −4.1 +4.1 −4.1 +4.1 +4.1 |
| Heroes v Monsters 5 v 4 | 49.5% | −5.1 (smaller side) | −5.1 +5.1 −5.1 +5.1 −5.1 +5.1 −5.1 +5.1 +5.1 |
| Heroes v Monsters 6 v 5 | 49.1% | −1.4 (smaller side) | −1.4 +1.3 −1.4 +1.3 −1.4 +1.3 −1.4 +1.3 −1.4 +1.3 +1.3 |

### Largest distance from even (points)

| Table | Characters | Seats | Heroes v Monsters | Who starts |
| --- | ---: | ---: | ---: | ---: |
| Duel | 5.8 | 1.7 | — | 1.7 |
| Free-for-all 4 | 3.6 | 1.3 | — | 1.3 |
| Free-for-all 8 | 4.5 | 1.1 | — | 0.5 |
| Free-for-all 12 | 3.5 | 1.7 | — | 0.8 |
| Heroes v Monsters 2 v 2 | 4.3 | 2.6 | 0.5 | 2.6 |
| Heroes v Monsters 4 v 4 | 3.8 | 2.2 | 1.6 | 2.2 |
| Heroes v Monsters 6 v 6 | 0.2 | 3.1 | 0.2 | 3.1 |
| Heroes v Monsters 2 v 1 | 12.3 | 2.1 | 0.3 | 2.0 |
| Heroes v Monsters 3 v 2 | 4.3 | 0.9 | 1.3 | 0.9 |
| Heroes v Monsters 4 v 3 | 5.6 | 4.1 | 1.8 | 4.1 |
| Heroes v Monsters 5 v 4 | 1.8 | 5.1 | 0.5 | 5.1 |
| Heroes v Monsters 6 v 5 | 1.4 | 1.4 | 0.9 | 1.4 |

### Against the targets

| Target | Result |
| --- | --- |
| Characters within about ±4 points, duel | **Missed by a little:** Mox Cap −5.8, Pip Thimble −4.0, everyone else within ±3.4. On other seeds Bramble-8 reached about +5. |
| Characters within about ±4 points, free-for-all | 4 players 3.6, 12 players 3.5: met. 8 players **4.5** (Fizzwick +4.5): just over. |
| Heroes v Monsters within ±3, overall and by side size | **Met** at every size: the largest gap is 1.8 points (4 v 3). |
| Seat within ±3 | Free-for-all: **met** (largest 1.7). Team battles: 2 v 2 2.6, 4 v 4 2.2 and 3 v 2 0.9 met; 6 v 6 **3.1** just over. Uneven: 4 v 3 **4.1** and 5 v 4 **5.1** missed (the smaller side wins slightly less). In a team battle a seat's result is its side's result, so the seat columns repeat the "who starts" number. |

Characters inside a team battle were not a target, but one result should be said plainly: at **2 v 1** the lone character carries a whole side, so characters that rely on a teammate do badly there (Nimbus Nell −12.3, Fizzwick −7.5). At 4 or more players every character is within ±5.6 in team battles.

### Length at 2, 4, 8 and 12

| Players | Battle | Turns, median / 90th | Minutes, median / 90th | First player out waits, turns (median / 90th) |
| ---: | --- | --- | --- | --- |
| 2 | Duel | 11 / 17 | 3.7 / 5.7 | — |
| 4 | Free-for-all | 22 / 27 | 7.3 / 9.0 | 6 / 11 (about 2–4 minutes) |
| 4 | Heroes v Monsters | 25 / 30 | 8.3 / 10.0 | 13 / 18 (about 4–6 minutes) |
| 8 | Free-for-all | 37 / 41 | 12.3 / 13.7 | 11 / 16 (about 4–5 minutes) |
| 8 | Heroes v Monsters | 38 / 43 | 12.7 / 14.3 | 24 / 28 (about 8–9 minutes) |
| 12 | Free-for-all | 40 / 43 | 13.3 / 14.3 | 12 / 15 (about 4–5 minutes) |
| 12 | Heroes v Monsters | 42 / 46 | 14.0 / 15.3 | 25 / 29 (about 8–10 minutes) |

Real turns at 12 players will probably take longer than 20 seconds (reading the TV, choosing between more rivals), so treat the minutes as a floor.

## Waiting after a knock-out, and one option to keep people involved (not built)

At 12 players the first person knocked out waits a long time: in a 12-player free-for-all the median wait from the first knockout to the end is 12 turns (90th percentile 15), about 4–5 minutes at 20 seconds a turn; in a 6 v 6 team battle it is 25 turns (90th percentile 29), about 8–10 minutes. Their phone does not go blank. It shows how they finished, who is still standing with health and shield, who is playing, and the latest play. But they have nothing to *do*.

**Option (written up only, not built): "Arena Echoes".**

- **Heroes v Monsters:** a knocked-out character becomes an Echo. Once per lap, on their own phone, an Echo may give **1 shield to one teammate still standing** (the normal shield cap of 5 still applies). The TV shows "Echo of Grumble Gus shields Snaggle". Only teammates can be chosen, so it never decides a fight between other people. It is a small push for the side that is behind on characters.
- **Free-for-all:** an Echo cannot touch the battle. Instead, once per lap, they **call who will win** on their phone. A right call when the game ends earns a "Called it!" line on the results screen. It changes nothing in play.

**Kingmaking risk.** In a free-for-all, any power that lets a knocked-out player help or hurt someone would let them pick the winner, often from a grudge ("you knocked me out"). That is why the free-for-all Echo only predicts. In Heroes v Monsters the help only goes to your own side, so it is teamwork, not kingmaking. The real risks there are different:

- Shield from Echoes could make long team battles longer. The storm still ends every game, but it should be measured.
- Every Echo is an extra phone action. In a 6 v 6 battle that is up to 10 more lines a lap in the story, so it must be quiet on the TV.
- An Echo prompt each lap may feel like a chore rather than fun. It must be optional, with no timer.

**Before building it:** simulate the team version at 8–12 players for side balance and length; check the room adapter accepts an action from a knocked-out player only for this (today it correctly rejects everything); add it to the whitelist view, the sealed handover and the privacy tests; and ask a real group whether they want it.

## What was verified

**Automated tests.** The full `npm test` passes: **1364 tests, 0 failures, 0 skipped**. The Relic Riot tests cover:

- `test/relic-riot-rules.test.js`: rule by rule for the twelve-character game (go again, shield and health caps, hand limit, named cards, teammates and sides, opening protection and floor, reach, laps, storm, storm wipe-out, uneven-side head starts), plus whole seeded games at every table from 2 to 12 in both modes.
- `test/relic-riot-game.test.js`: the pick (a wish, not a grab; clashes settled by a draw whoever asked first; the TV or captain can deal at any moment; sides kept level), the deal and the duel head start, private hands (each phone sees only its own hand; the TV sees none; no pile order or receipt leaves the engine), only the active player acts, stale, malformed, repeated and illegal requests refused, a retry answered once, rematch reshuffles and re-picks.
- `test/relic-riot-full-games.test.js`: complete games through the real server at 2–12 players in both battles, from the pick to the rematch, with illegal-play probes (attack a teammate, a rival out of reach, the TV choosing a character, and more) and private-view checks on every state.
- `test/card-table-room.test.js` and `test/card-table-http.test.js`: the room adapter, the 2–12 limit, setup refusing quiz and After Hours fields, the pick over HTTP with nothing private in any view or stream, a sealed handover mid-pick, exact hands surviving a sealed handover, and Game Night ranks recorded once with a clean rematch.
- `test/reliability-rooms-cards.test.js`: a restart mid-turn brings back every seat, hand and private pile; reloads, a late joiner and a TV that goes away mid-turn.
- `test/relic-riot-balance.test.js`: every deck is 24 cards (18 icon + 6 named), a small pinned simulation stays inside loose bounds, and the simulation is deterministic.
- `test/relic-riot-voice.test.js` and `test/card-table-presentation.test.js`: the voice truth check, the pick screen (wishes, no locks, Surprise me, no pick buttons on the TV) and true-colour portraits.

Room state stays plain data. **No new room timer** was added (the pick waits for the TV or captain), so `resumeTimers` needed no change. After Hours never changes this game: setup refuses the field.

**Real browsers.** `scripts/relic-riot-browser.mjs` (Chromium, against `node server.js` on port 32018, reduced motion on) plays a 2-player and a 6-player free-for-all, a 12-player free-for-all and a 12-player Heroes v Monsters battle through the ordinary authenticated API, from the pick to the rematch. At each phase it checks the TV at 1280×720 and 1920×1080 and phones at 320×568, 390×844 and 844×390: nothing scrolls sideways or is clipped, every phone control is at least 44px and can be scrolled to and tapped, and there are no console errors or failed assets. Phases covered: pick (empty, chosen, clash, part-way on the TV), first turn, waiting (and reading a card while waiting), choosing a rival at 12, after a hit (TV), being hit (phone), mid-chain, knocked out (TV and phone), storm, result (TV and phone) and rematch back to the pick. All four runs pass. `scripts/card-table-browser.mjs` (Colour Circuit at 2 and 8) also passes on the same server.

Fixed while checking in the browser on 5 December: a 6-player result list ran under the Game Night panel at 1280×720 (5–6 results now use two columns on the TV); rival buttons at 320px hid the health number (the side label, always the other side in a team battle, is gone and the portrait is smaller); and pick tiles at 320px broke names mid-word (the name now runs under the portrait).

## Audio and film

Nothing was recorded and no ElevenLabs credits were spent. The truth check (`public/outdated-recordings.js`, `public/relic-riot-voice.js`) keeps the files on disk but stops untrue ones from playing:

**Muted until re-recorded** (they describe four heroes, 2–4 players, Chain cards, one starting shield and a lap-nine storm):

| Recording | File | Replacement script |
| --- | --- | --- |
| Duo introduction (`relicriot`) | `public/audio/duo/relicriot.mp3` | `public/duo-scripts.js` |
| Guide narration (`guide-relicriot`) | `public/audio/duo/guide-relicriot.mp3` | `public/guide-scripts.js` |
| Game-guide film and captions | `public/videos/relicriot.mp4`, `public/videos/relicriot.vtt` (and stills) | the guide script above; until then How to play shows the illustrated guide |

While muted, the TV shows the captions and the device voice reads the new, true script.

**Kept, but played only when true:** host calls that call everyone a hero (`react-relic-start-1`, `react-relic-start-4`, `react-finale-relicriot-3`, `react-finale-relicriot-5`) play only when every player is a hero; "a hero is down" calls (`react-relic-down-1`, `-2`, `-4`, `-5`, `-6`) only when everyone just knocked out is a hero; "let's see who survived" (`react-finale-relicriot-2`) never after a storm took everyone left. Each pool keeps at least one call that always fits, so nothing goes silent. Re-recording side-neutral versions of these would let them play at every table. The start call now waits for the deal, and the storm call follows the first storm at every table size.

## Decisions for the owner

1. **Arena Echoes** (above): build the team version, the free-for-all prediction, both, or neither.
2. **Duel head start:** the second player now gets 1 shield **and** 1 extra card. With the card alone and no shield, Pip Thimble and Snaggle fell behind; 1 shield plus the card measured closest to even (first seat +1.7). Keep it?
3. **The remaining outliers:** Mox Cap in the duel (about −6), Fizzwick at 8 players (+4.5), the smaller side at 4 v 3 and 5 v 4 (−4 to −5), and lone characters at 2 v 1. Accept for a first playtest, or keep tuning by simulation?
4. **The storm decides many big games** (43–50% of 8–12 free-for-alls, 62–80% of 8–12 team battles). It keeps games under about 15 minutes, but a group may feel the storm, not the players, won. Keep, or start it later and accept longer games?
5. **New card text:** Borrowed Brolly gains go again; Stand Behind Me becomes 2 copies of "2 shield, go again".
6. **Re-recording** the three muted recordings and, optionally, side-neutral host calls, against the current scripts.
7. **PR #209** (field guide and relic action motion) hooks into the old `card-table-view` Relic Riot markup. Its `rr-` classes, `data-action` names and `ct-stage` `data-card-*` attributes were kept compatible here, but it would need rebasing onto `public/relic-riot-view.js` before it could merge. It was not merged into this branch.

## What only a real group can judge

- Whether picking is quick and fun at 12, and whether public wishes cause arguments or good-natured bargaining.
- Real turn length at 8–12 players, and whether 13–15 minutes feels right for a party.
- Whether the first-out wait (about 4–5 minutes in a big free-for-all, 8–10 in a big team battle) is tolerable with the standing list on the phone, and whether Arena Echoes is wanted.
- Whether characters feel different in the hand, not just on paper; whether any feels unfair to face. People target the leader and form grudges; the scripted player does neither.
- Whether the storm ending feels fair, and whether reach rules at 7+ players are understood from the TV.
- Readability of the 12-seat TV across a real room, and the pick screen on real phones.
