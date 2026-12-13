# Turnbuckle Tussle: wrestling stat-card brief

**13 December 2026 · owner request · documentation only**

## Status

**Update, 13 December 2026: the owner approved the build and a first version now exists on the `claude/slam-deck` branch only** (not merged, not deployed, not playtested). See [the build record](SLAM_DECK_BUILD_2026-12-13.md) for what was built, the decisions taken on the open questions below, balance results and known gaps. The text below is the original brief, kept as written.

~~Brief for owner approval. Not approved for build. Not built.~~ (Original status line.) Building was planned one game at a time after the physical test night; this was **build position 4 of 4**.

**Genre, not brand.** The owner asked for "a wrestling-themed card game like Top Trumps style". This brief borrows only the general stat-comparison mechanic (compare one stat, higher wins the cards). It does **not** use the Top Trumps name, its card layout (photo panel over a list of numbered rows with a brand bar) or its wording. It uses **no real wrestlers, promotions, belts, logos, catchphrases or entrance music**: every wrestler is an original, family-friendly cartoon character.

**Name.** The owner chose **Turnbuckle Tussle** on 13 December 2026 after the name-clearance check of 13 December 2026 (`docs/NAME_CLEARANCE_2026-12-13.md`, branch `claude/name-clearance`). The former working title was "Slam Deck", which sat too close to existing wrestling card products. The official register searches listed in that record are still to be run before any public release. (Avoid "Rumble" and "Royale", which are associated with existing wrestling brands.)

## One-line pitch

Everyone holds a secret wrestler; the fastest correct answer to a quick-fire question picks the stat, signature moves twist the bout, and the winner takes the cards.

## Why it is distinct (uniqueness gate)

| Gate question | Answer |
| --- | --- |
| What do players do? | Each bout: answer one quick-fire question, then (if fastest) choose a stat for everyone's current card, and optionally spend a Signature charge on their wrestler's special move. |
| What does it reward? | Quick, accurate answers (to choose the stat), knowing the roster's strengths, and timing a limited special. Card luck matters, as in any stat-card game. |
| Closest existing titles | **Relic Riot** and **Quiz Race** (see below). |
| Why a new game, not a mode? | Relic Riot's engine is turn-based action cards with health and a storm; Quiz Race is a continuous race. Neither compares stats simultaneously or moves cards between players. |
| Original look and terms | A bright cartoon arena; cards shaped like a championship belt plate, with a round portrait medallion, five stat bars with icons and a special-move ribbon; terms "bout", "bell question", "first strike", "Signature", "pinned", "ringside pile". |
| Content upkeep | The roster (fixed, original) plus existing trivia banks with no-repeat history. |

**How it differs from Relic Riot** (12 original fantasy characters, 2–12 players, private hands of action cards, turns, health, shield, storm, protected first lap, no trivia): in Turnbuckle Tussle the wrestlers *are* the cards; there are no turns or action cards; every bout is simultaneous; trivia decides who chooses; cards change hands; nobody has health in the default mode. Art and setting are different too (cartoon wrestling arena, not a fantasy bog), and no Relic Riot character, card name or art is reused.

**How it differs from Quiz Race:** speed only grants the first strike in a bout; a slow but lucky or clever player can still win the cards.

## Players and length

- **2–8 individual players** (solo with computer players). Optional **Tag teams** for 9+ (owner decision).
- **Timed match (default):** 15 bouts, about 8–10 minutes. **Title match:** play until one player holds every card (capped at 25 bouts; most cards then wins).
- Deck: the 20-card roster for 2–4 players; two copies of each (40 cards) for 5–8 players. Cards that cannot be dealt evenly start in the ringside pile.

## TV screen

- The ring in the centre; each player's card back and pile count around it; Signature charges shown as lightning tokens.
- During the bell question: the question and answer options large; a countdown bar.
- Strike order: "First strike: Lin" with the order of correct answers.
- The chooser's pick: "Lin chooses SPEED".
- Reveal: every bout card flips; specials animate in resolution order with plain text ("Shh! cancels Cold Snap"); final values; the winner's portrait flexes; cards slide to their pile.
- Pinned players leave the ring with a cheer, not a defeat animation.
- Remote: D-pad for Start, settings, Pause, Withdraw an away player. Reduced motion: cards change state without flips or slides.

## Phone screen

One current action at a time:

1. **Your card** (private): portrait, name, five stat bars with numbers, special-move ribbon, Signature charges, cards left.
2. **Bell question:** four big answer buttons.
3. **First strike (only the chooser):** five big stat buttons with your values on them. 6 seconds.
4. **Signature window (if your card's special is usable and you hold a charge):** one big "Use [special]" button and "Save it". 5 seconds.
5. **Result:** won or lost the bout, your new card count.

At 320px portrait the card is a compact vertical layout; in landscape the card sits left and the buttons right.

## Round-by-round rules

1. **Deal.** The server shuffles with `node:crypto` and deals face down. Each phone sees only its own top card.
2. **Bell question.** One quick-fire multiple-choice question for everyone (8-second window).
3. **Strike order.** Correct answers rank by server receipt time. Within a **250 ms photo-finish band**, the player with fewer cards goes first, then a seat order shuffled at the start. A **wrong answer stuns** that player's wrestler: −10 on the bout stat. No answer: no effect. If nobody is correct, the last bout's winner chooses (first bout: a random seat).
4. **Choose.** The first striker picks one of Power, Speed, Agility, Stamina, Crowd. If they do not pick within 6 seconds, the server picks their card's highest stat.
5. **Signature window.** For 5 seconds, any player whose current card's special can apply and who holds a charge may use it. Choices are hidden until the reveal.
6. **Reveal and resolve** in this fixed order: (a) **Shh!** cancels all other specials; (b) stat changes (Ramp Rocket, Crowd Roar, Rain Delay), with the earliest striker's change applying if several; (c) reversals (Topsy-Turvy, Slow and Steady); (d) bonuses and penalties, including stun; (e) compare; (f) result effects (Cuppa Break, Wobble, Loot Drop, Jam Tomorrow). Cancelled specials still spend their charge.
7. **Winner.** Highest final value wins and takes every bout card plus the ringside pile, placed at the bottom of their pile in a server-set order. **Ties:** the tied player earliest in strike order wins; if no tied player answered correctly, it is a **stand-off** and the bout cards go to the ringside pile for the next winner.
8. **Pinned.** A player with no cards left is pinned and watches. In the Timed match, the bell after bout 15 ends it.

### Signature moves (how specials are limited)

- Each player starts with **1 Signature charge**, gains **1 more for every 3 correct answers**, and can hold **at most 2**.
- A special belongs to the wrestler card, so it is only available while that wrestler is your current card. "Chooser only" specials work only when you are the first striker.
- **Built version (balance pass):** Crowd Roar and Rain Delay cost two charges. A **ring-size edge** also applies at step 6(d): in a two-wrestler bout the rival gets Guard +15, in a three-wrestler bout every rival gets Guard +5, and in bouts of six, seven or eight the chooser gets First strike +3, +5 or +8, which keeps the chooser winning about 60% of bouts at every size.

## Starter roster (20 original wrestlers)

**Balance update (13 December 2026, build branch):** this table now shows the balanced stats and specials that the build uses, so the brief and the code agree. Stats run 30–95 and every wrestler's five stats still add up to **350**, so no card beats another on everything. Names, gimmicks, portraits and each special's idea are unchanged; Crowd Roar and Rain Delay now cost two Signature charges and Afterburner is +12 on Speed or Agility. The original stats and the simulation results are in [the build record](SLAM_DECK_BUILD_2026-12-13.md#balance-results). All characters are original, cartoon and family-friendly, with a mix of ages, genders, body types and abilities, presented as heroes, never as jokes.

| # | Wrestler | Gimmick | Pow | Spd | Agi | Sta | Crd | Special move |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Granite Gran | Retired stonemason in her seventies who still lifts the kerbstones herself | 95 | 55 | 48 | 89 | 63 | **Cuppa Break:** if you lose, keep Gran (she goes to the bottom of your pile) |
| 2 | The Polite Yeti | Huge, fluffy and terribly sorry about all of it | 95 | 61 | 36 | 79 | 79 | **After You:** you win any tie this bout |
| 3 | Dot Dynamo | Wheelchair high-flyer who launches off the ropes with built-in ramp rails | 47 | 91 | 91 | 60 | 61 | **Ramp Rocket:** change the bout stat to Agility |
| 4 | Marmalade Max | Ginger tomcat who always lands on his feet | 31 | 90 | 94 | 55 | 80 | **Curious Cat** (chooser only): before choosing, privately see one rival's card |
| 5 | Turbo Tortoise | The slowest wrestler in the league, and proud of it | 86 | 30 | 65 | 89 | 80 | **Slow and Steady:** if the bout stat is Speed, lowest Speed wins |
| 6 | The Masked Librarian | Mysterious, organised and very strict about noise | 60 | 92 | 93 | 48 | 57 | **Shh!:** cancel every other special this bout |
| 7 | Glitter Goliath | Giant showman in a sequinned cape | 94 | 43 | 57 | 62 | 94 | **Crowd Roar:** change the bout stat to Crowd (costs 2 charges) |
| 8 | Neon Nightjar | Masked flyer who only comes out under the arena lights | 50 | 88 | 92 | 48 | 72 | **Night Flight:** +15 Agility this bout |
| 9 | Hailstorm Hattie | Weather presenter by day, whirlwind by night | 88 | 95 | 79 | 40 | 48 | **Cold Snap:** every rival's bout stat −8 |
| 10 | Iron Pudding | Soft in the middle, impossible to knock down | 86 | 31 | 66 | 92 | 75 | **Wobble:** if you would lose, the bout becomes a stand-off |
| 11 | Jetpack Juno | Rocket engineer with a running-blade leg who built her own entrance | 42 | 92 | 85 | 49 | 82 | **Afterburner:** +12 to your bout stat if it is Speed or Agility |
| 12 | Banjo the Bouncer | Gentle giant who minds the door at the village dance | 93 | 59 | 48 | 84 | 66 | **Not on the List:** +12 Power this bout |
| 13 | Captain Compost | Allotment champion who never runs out of energy | 77 | 62 | 69 | 90 | 52 | **Second Wind:** +20 to your bout stat if you have the fewest cards (or equal fewest) |
| 14 | Pixel Pirate | Speed-running gamer with a cardboard cutlass | 36 | 95 | 91 | 33 | 95 | **Loot Drop:** if you win, also take the bottom card of the biggest rival pile |
| 15 | Duchess Drizzle | Never leaves home without an umbrella, or a plan | 50 | 65 | 70 | 89 | 76 | **Rain Delay:** change the bout stat to Stamina (costs 2 charges) |
| 16 | Professor Pretzel | Yoga teacher who can tie herself in knots | 53 | 75 | 93 | 63 | 66 | **Knot Trick:** the rival with the highest bout stat loses 12 |
| 17 | Thunderwool | Sheep farmer with a very solid fleece | 94 | 89 | 45 | 67 | 55 | **Stampede:** +10 to your bout stat if it is Power or Stamina |
| 18 | Kettlebell Kai | Gym coach who counts every rep out loud | 86 | 69 | 57 | 81 | 57 | **Tag Partner:** add a quarter of your next card's bout stat (rounded down) |
| 19 | Moonbeam Mabel | Stargazer who does everything upside down | 46 | 89 | 94 | 44 | 77 | **Topsy-Turvy:** the lowest bout stat wins this bout |
| 20 | Sir Scone | Knight of the tea room, polite to a fault | 61 | 90 | 67 | 37 | 95 | **Jam Tomorrow:** if you lose, gain one Signature charge |

Moves are playful and non-violent in presentation (no weapons, injuries, chairs or blood). Before art begins, review names and gimmicks for unintended resemblance to real performers and for respectful portrayal of the wheelchair and prosthetic-limb characters.

## Scoring and winning

- **Timed match:** after bout 15, most cards wins; equal counts are joint winners. **Title match:** the last player with cards wins.
- Game Night: podium stars from placings (pinned players placed by the bout they were pinned in). Bots never earn stars.
- **Optional damage mode ("Belt match", owner decision):** nobody's cards change hands. Each player holds a private hand of five wrestlers and secretly chooses which to send in each bout; every player starts with 30 health; the bout winner deals each loser `ceil((winner − loser) / 5)` damage (minimum 1). Zero health is pinned. This adds a choice each bout but is longer and more complex.

## Fairness, timing and authority

- The server owns the deck order, deals, questions, deadlines, strike order, choices, specials, resolution and results. Phones send answers, stat choices and special use with `boutId` and `actionId` receipts; retries return the stored result.
- **Answer speed** uses server receipt time with a 250 ms photo-finish band so ordinary Wi-Fi jitter does not decide close calls; the band favours the player with fewer cards, which also helps a trailing player. (Owner decision: phone-measured reaction time instead, with server bounds.)
- Seat order for ties is shuffled once at the start. The 350-point stat budget and the special-move strength are tuned together (see balance notes).

## Privacy

- Deck order and every unrevealed card live only on the server. Each phone sees its own current card only. The TV shows pile counts and revealed bout cards only.
- Answers are private until the bell closes; special choices are hidden until the reveal.
- Curious Cat's peek goes only to that phone and is never logged. Nothing private appears in public state, logs or Game Night records.

## Reconnects and absent players

- Nobody's turn ever blocks play: an away player's current card still enters each bout automatically. They simply cannot answer (no stun, no strike), choose or use a special.
- If the chooser goes away during the 6-second choice, the server picks their highest stat.
- After the room's "away for a while" time (two minutes, `longAway`), the TV host (or captain while the TV is gone) may **Withdraw** them: their pile goes to the ringside pile and they are listed as withdrawn, excluded from placings and stars.
- A refresh shows the same card, charges and step. Plain room data: `room.slam = {deck:Map(player→[ids]), ringside:[], bout, strike, chosen, specials, charges:Map, correctCounts:Map}`.
- New timers (bell deadline, choice, Signature window, reveal staging) go in `TRANSIENT` and are re-armed in `resumeTimers` from stored deadlines.

## Bots

- Host-added, labelled "Computer", never earn Game Night stars; count toward the 2-player minimum, with one human always required; one human with only bots is practice for Game Night.
- **Answering:** the shared quiz-bot rules ([computer players brief](BRIEF_COMPUTER_PLAYERS_2026-12-13.md)). Bots answer through the same receipt path, so their "speed" is a simulated think time, never faster than a human could read.
- **Choosing:** Easy random; Medium its card's highest stat; Hard the stat where its value ranks highest against the roster, adjusted for cards already revealed this match (public information only, like a player with a good memory).
- **Specials:** Easy rarely; Medium when its bout stat is weak; Hard by expected value from public information. Bot code reads only its own card.

## Accessibility

- Stat buttons carry icon + name + number; colour never the only cue. Text for every special effect and result. Captions, no sound needed.
- **Timing:** the bell question rewards speed. Host setting **Relaxed bell** (owner decision): a 15-second window and a 1-second photo-finish band, so accuracy matters more than reflexes. Reduced motion removes flips and slides.
- Fire TV 1280×720 with D-pad only. Screen-reader labels for card stats and specials.

## Content and art needs

- **Questions:** existing trivia banks via `makeQuestions` and the room's no-repeat history (`room.seen`, `rememberTriviaFact`); short prompts suited to an 8-second bell. Family only; **not After Hours**.
- **Art:** one original portrait per wrestler (20), in one consistent cartoon style; a card frame; five stat icons; ring and arena backdrop; an original trophy belt for the winner (no resemblance to real title belts). Follow the project's existing approach for original character art and record source and licence for every image in [BRANDING_ASSETS.md](BRANDING_ASSETS.md) before use. Any third-party pack (CC0 preferred) is for this game only.
- **Audio:** bell, crowd cheer, card swish; CC0 sources recorded. No new voice audio promised.

## Reuse of existing code

- Server-private deck and whitelist public view; receipts, revision and duplicate handling (`bank-game.js`, `relic-riot-game.js` patterns). Fair seat shuffle (`startBank`).
- Quiz question selection, no-repeat history and answer windows (`questions.js`, `related-trivia-facts.js`, `watchDeadline`).
- Presence, captain cover, `longAway` (`room-presence.js`); results and Game Night (`result-ranks.js`, `game-night-results.js`); staged reveal timing (`estimate-reveal.js`).

## Balance notes

- Every card totals 350. Across the roster each stat averages about 70 (Power 69.8, Speed 70.5, Agility 68.9, Stamina 69.2, Crowd 71.7), with 3–6 cards at 90+ per stat.
- A rough two-player simulation on these stats alone (200,000 bouts, random chooser picking their own best stat, no specials) gave per-card win rates of **36% to 64%**. Flat "all-rounder" cards (Librarian, Sir Scone, Duchess Drizzle) score lowest, so they carry stronger specials (Shh!, Jam Tomorrow, Rain Delay); peaky cards (Professor Pretzel, Banjo, Jetpack Juno) carry plain bonuses.
- When built: re-simulate with specials, charges, stun and 2/4/8 players; target every card between 42% and 58%; adjust stats within the 350 budget before changing rules. Check that the first striker's advantage is meaningful but not decisive (target 55–65% bout wins for the chooser).
- **Done on the build branch (13 December 2026):** the two bullets above describe the original stats. With full rules the original roster ran 36–70% (2 players), 23–96% (4) and 10–111% (8), with the chooser winning 83%, 60% and 38%. The balanced roster in the table above, the two-charge switchers and the ring-size edge give 44–55%, 43–57% and 38–50%, with the chooser at 59%, 62% and 60%. Each stat now averages Power 68.5, Speed 73.0, Agility 72.0, Stamina 65.0, Crowd 71.5. Details: [build record](SLAM_DECK_BUILD_2026-12-13.md#balance-results).

## Risks and open questions for the owner

1. **Default mode:** Card grab (winner takes the cards, proposed) or Belt match (damage)?
2. **Match length:** Timed 15 bouts by default, with Title match as an option?
3. **Speed timing:** server receipt time with a 250 ms photo-finish band (proposed), or phone-measured reaction time?
4. **Wrong answers:** stun (−10) as proposed, or no penalty?
5. **Signature charges:** start with 1, +1 per 3 correct answers, hold 2: right pace? Should cancelled specials still spend their charge?
6. **Roster:** happy with these 20 wrestlers, names, gimmicks and specials? Grow to 24 later?
7. **Pinned players:** just watch (proposed), or a comeback rule?
8. **Big groups:** cap at 8, or add Tag teams for 9+?
9. **Relaxed bell** accessibility setting: include?
10. **Art route:** how will the 20 portraits be produced, and by whom, with what licence record?
11. **Name:** decided 13 December 2026: **Turnbuckle Tussle** (formerly "Slam Deck").

## Tests to write when built

- Rules: deal sizes for 2–8 players and 20/40 decks; strike order with photo-finish band; stun; nobody correct; chooser timeout; every special and the fixed resolution order (including Shh! against each, competing stat changes, reversals with stun); ties and stand-offs; ringside pile; pinned; Timed and Title endings.
- Balance: the simulation harness from the balance notes, kept as a test with tolerance bands.
- Privacy: no unrevealed card or deck order in TV state, other phones, logs or Game Night records; Curious Cat peek only to its owner; special choices hidden until reveal.
- Authority and retries: only the chooser chooses; duplicate answers/specials idempotent; stale `boutId` refused.
- Recovery: away player's card auto-enters; chooser away; Withdraw; sealed handover mid-window re-arms timers; new timers in `TRANSIENT`.
- Bots: labelled, use only phone-equivalent views, never in the Game Night ledger.
- Browser: 320px portrait card, landscape, TV 1280×720 with D-pad only, reduced motion.

## Rough build size and order

**Medium to Large** (rules engine and specials are moderate; 20 portraits and balance testing are the bulk). **Build position 4 of 4.**
