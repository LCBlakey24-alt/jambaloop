# Big groups for the other capped games (19 December 2026)

**Owner direction (19 December 2026):** every game should allow a large number of people. Tournament stays at 8.
This branch (`claude/big-groups-others`, based on `main` e5d05b3) covers the games that were capped under 30 and
are not being changed by the parallel worker (Turnbuckle Tussle, Colour Circuit, Relic Riot, Bank, The Offer and Edge
are out of scope here).

**Status:** built and tested on the branch. It is **not** merged, **not** deployed and **not** playtested with a real group.

## Limits at a glance

| Game | Before | Now | How a big group plays |
| --- | --- | --- | --- |
| Debate / Floor Time (`debate`) | 12 | **30** | Everyone speaks once above 12 (twice up to 12) |
| Quiz Race (`quizrace`) | 12 | **30** | Everyone races every question; the TV lists the top 8 live and all 30 at the finish |
| Grid Gambit (`gridgambit`) | 12 | **30** | One pick each; everyone else plays along privately |
| Pinfall Party / Strike (`strike`) | 16 | **30** for Pin Storm, Last Pin Standing and Classic Teams | Everyone bowls every throw (Storm, Last Pin); Classic Teams needs enough frames |
| Bloodmoon (`bloodmoon`) | 16 | **30** | More vampires as the village grows |
| Shade (`shade`) | 20 | **30** | Everyone guesses every round |
| Spotlight (`spotlight`) | 20 | **30** | Everyone has a turn; everyone else plays along privately |
| Board Race, individual | 8 | 8 (unchanged) | Teams already takes any number of players |

`public/game-config.js` gains `bigGroupModes` and `BIG_GROUP_MAX = 30`, checked first in `maximumPlayers`, so
`playerRange`, `capacityError`, the lobby picker and Game Night queues all read the new limit. Strike keeps its
per-mode limits: Classic individual 8, Final Pin 16, Pin Storm 30, Last Pin Standing 30, teams 30.

## Game by game

### Debate / Floor Time

- **What changed:** `debatePlan(seats)` in `debate.js`. Up to `DEBATE_TWICE_UP_TO = 12` players, everyone speaks
  twice as before. Above 12, everyone speaks exactly once. In an odd big group, the last debate needs one more speaker.
  That speaker is a guest who has already spoken. The guest is labelled as a guest and scores nothing, so nobody gets
  two chances to score.
- **Taking part:** everyone who is not speaking votes on every debate.
- **Length:** 30 players give 15 debates, about 37 minutes. At 12 players there are 12 debates, about 30 minutes, as
  before.
- **Open:** the recorded guide line "Everyone speaks twice" is still right up to 12 players. Above 12 it is out of
  date. The audio was left alone because a new recording needs approval. The written setup copy explains the rule.

### Quiz Race

- **What changed:**
  - `RACE_MAX = 30` in `quiz-race.js`. The starting grid is 5 by 6 at 30.
  - Above 12 racers, the TV standings show the top 8 and a "+N more racing · every phone shows its own place" line.
    The hidden rows use `data-off` rather than `hidden`, so the TV legibility floor still applies when they reappear.
  - The finish screen lists all 30 racers four across. The duplicate track picture is dropped on that screen.
- **3D at 30 karts (`public/race-3d.js`):**
  - Above 12 karts, each GLB kart's meshes are merged into one mesh (`mergeGeometries`), and the wheels no longer spin.
  - The camera frames the leading 12 only, so it does not keep pulling back.
- **Fire TV budget (SwiftShader, `scripts/quiz-race-crowd-browser.mjs`):**

  | Karts | Median draw calls | p90 or max |
  | --- | --- | --- |
  | 12 (baseline) | 154–194 | — |
  | 30, before merging | 266–280 | spikes |
  | 30, after merging | 148–179 | — |

- **Checks:** 720p and 1080p standings meet the font floor, and the canvas stays at least a third of the screen. A 320px
  phone shows 4 answers with no sideways scroll. All 30 results fit at the finish, with none clipped.
- **Length:** unchanged. The race length is set by the question count, not the number of racers.

### Grid Gambit

- **What changed:** play-along.
  - While a question is live, every seated phone that is not choosing gets the question and can lock one private
    guess (`action: 'along'`). The guess scores nothing.
  - The TV already shows the question to the room, so no new information reaches anyone. The answer key never goes to
    any phone before the reveal.
  - The TV sees only "N playing along". At the reveal it shows "R of G playing along got it".
  - Each phone sees only its own guess and its own tally at the finish.
- **Taking part:** at 30 players each player gets one pick. Everyone else answers every question privately.
- **Length:** with a 36-square board, a 30-player match is 30 picks (one each), about 15 minutes.
- **Tests:** the two older tests that asserted "another phone does not get the question" now assert the play-along
  contract instead:
  - another phone gets the prompt and options, never `correct` or `result`;
  - no reveal block until the reveal;
  - `canGuess` is true for others and false for the chooser.
  The bot privacy test was updated too: Ada may see a bot's question, but not its result or the answer.

### Pinfall Party (Strike)

- **What changed:**
  - Pin Storm and Last Pin Standing take 30 bowlers, and every bowler throws every throw at once.
  - Classic Teams takes 30 players, with a new start check in `strikeStartProblem`. Teams of N need at least N
    frames, so every team-mate bowls. If no frame option is long enough, the host is asked to add teams.
  - Above 10 sides, the side board shows the leading 9 and a "+N more · scores on every phone" row. Above 12, the final
    standings go 3 across (1 across at 600px or narrower).
- **Fairness (Pin Storm start spots, `public/strike-modes.js`):** with more than 8 spots, the rotation now steps by
  about a third of the lane each throw (`spotStride`) instead of by one spot.

  | Bowlers | Edge pins, old rotation | Edge pins, new | Middle pins, old | Middle pins, new |
  | --- | --- | --- | --- | --- |
  | 30 | 5.3 | 10.4 | 20.9 | 10.9 |
  | 16 | — | 19.3 | — | 20.2 |

  A regression test checks that the off-centre spread stays at or below 0.45.
- **Length:** Pin Storm is 3 throws, each with about a 15-second window plus about 9 seconds of replay.
- **Performance:**
  - Server simulation of a 30-ball throw: about 33 ms for Storm and about 4 ms for Last Pin.
  - Alley at 30 bowlers (SwiftShader): 46–49 median draw calls, 62–66 max.
- **Checks:** `scripts/strike-crowd-browser.mjs` at 30 bowlers for Storm and Last Pin. The lock-in bar holds every
  name, the board shows 9 rows plus "+N more", and the 30-row final standings fit at 16.56px and 24.84px fonts.

### Bloodmoon

- **What changed:** `BLOODMOON_MAX = 30`. The vampire count is now `1 + floor((players − 3) / 5)`. That gives 1 vampire
  for 5–7 players, 2 for 8–12, 3 for 13–17, 4 for 18–22, 5 for 23–27 and 6 for 28–30. The old table stopped at 3
  vampires. Rows from 5 to 17 players are unchanged.
- **Village view:** the TV village and the phone vote list go 5 across for a crowd.
- **Fairness (`scripts/bloodmoon-balance.mjs`, 3,000 simulated games per size, village win rate):**

  | Players | Old table | New table |
  | --- | --- | --- |
  | 8 | 50.4% | 49.5% |
  | 12 | 68.9% | 68.7% |
  | 13 | 47.2% | 44.4% |
  | 20 | 67.0% | 48.5% |
  | 25 | 74.0% | 45.2% |
  | 30 | 78.7% | 43.7% |

  Rows 5–17 differ only by run-to-run noise. From 13 to 30 players, the new table keeps the village between 37.5% and
  60.1%. Under the old table, the village win rate climbed to 78.7%.
- **Length at 30 players:** a mean of 13.3 night-and-day cycles, longest 17. That is about 58 minutes at the
  worst-case timers. At 16 players it is about 29 minutes.
- **Privacy:** unchanged. Roles go only to their own phones, and the TV never receives them.
- **Checks:** `scripts/bloodmoon-capacity-check.mjs` and the Bloodmoon browser check passed at 16, 17 and 30 players.

### Shade

- **What changed:** the limit only. Every guesser places three guesses each round. The round closes when all 29 are
  in, and the clue-giver's points stay capped at 9, so a big room does not inflate the clue-giver's score.
- **Length:** the match is still 8 rounds with 8 clue-givers, so it does not get longer.
- **Open:** at 30 players, 22 people guess all night without giving a clue. The same was true at 20 (12 people).
  A longer "everyone gives one clue" option would be a later design choice.
- **Checks:** `scripts/big-groups-browser.mjs` with `GAMES=shade`. It showed 3 words, 29 guessers on the board, a top-8
  reveal list and no overflow.

### Spotlight

- **What changed:** play-along, with the same contract as Grid Gambit.
  - Phones that are neither the contestant nor the expert can lock one private guess, which scores nothing.
  - The contestant and expert are refused with 409, and an unseated phone with 403.
  - The TV gets "N playing along" and, at the reveal, "R of G playing along got it". Each phone sees "YOUR GUESS" only
    on its own playbill, and its own tally at the end.
  - The final ranking goes 5 across above 12 players.
- **Length:** about 40 seconds a turn. At 30 players, one lap (one turn each) is about 20 minutes, and three laps are
  about 60 minutes.
- **Checks:** `scripts/big-groups-browser.mjs` at 30 players. The final ranking fits at 720p and 1080p. Three of the
  longest names are cut short with an ellipsis at 720p.

### Board Race (individual) — left at 8

With 30 solo pieces, a match would need about 210 turns, so everyone would wait a long time between turns. Board Race
Teams already lets any number of players answer every question. The individual limit was deliberately left at 8.

## Room state, handover and privacy

- New room fields are plain data:
  - `room.spotlightAlong`, a Map keyed by player key;
  - `party.along` and `party.alongTally`, Maps;
  - Debate's plan, an array.
- No new timers were added, so `resumeTimers` and `TRANSIENT` in `room-handover.js` did not need changes.
- Play-along guesses never go to other phones, the TV or logs. The TV and other phones receive only counts.

## Scripts (run locally against a local server)

- `scripts/quiz-race-crowd-browser.mjs`. Environment variables: `SIZES` (default `12,30`), `FINISH`, `REDUCED`.
- `scripts/strike-crowd-browser.mjs`. Environment variables: `SIZE`, `MODES` (default `storm,lastpin`), `FULL`.
- `scripts/big-groups-browser.mjs`. Environment variables: `GAMES` (default `spotlight,gridgambit,debate`; `shade` is
  also supported), `SIZE` (default 30).
- `scripts/bloodmoon-balance.mjs`, a new simulator. `scripts/bloodmoon-capacity-check.mjs`, updated.

## Tests

New or updated capacity and regression tests:

- player caps at 30 and 31;
- Quiz Race at 30 racers: grid, view and finish;
- Game Night lineups and queue checks at 30 and 31;
- the lobby picker: 30 enabled, 31 disabled;
- Spotlight at 30, including play-along privacy;
- Grid Gambit play-along, including privacy and bots;
- Strike setup at 30 and 31, Classic Teams frames, and the Pin Storm spread;
- Bloodmoon roles and capacity;
- Debate plans;
- Shade at 30.

Full suite on commit 8efdfb7: **2,259 tests, 2,259 passed, 0 failed**. Before this work, `main` had 2,249 tests with
one failure: "Showdown preserves its captains... across a server handover". That test passed in this run, so it looks
intermittent and is not related to these changes.

## Open items

1. **Debate guide audio:** the recorded line says "Everyone speaks twice", which is only true up to 12 players.
2. **Leftover limit entries:** the older shared `maximumPlayers` entries for these modes are now unreachable. They were
   left alone to avoid conflicts with the parallel branch and can be tidied after both branches merge.
3. **Pin Storm at 8 or fewer bowlers:** the old spot imbalance is unchanged there. It is about 24 vs 47 pins between
   the edge and middle spots over a game.
4. **Quiz Race reduced-motion overview:** this view costs about 1,090 draw calls even at 12 karts. The problem was
   already there and is not affected by crowd size.
5. **Quiz Race wheels:** kart wheels do not spin above 12 karts. This is the price of merging the meshes.
6. **Long names:** they are cut short with an ellipsis in the 5-across Spotlight final ranking at 720p.
7. **Limits left as they were:** Classic individual stays at 8, Final Pin individual at 16, and Board Race individual
   at 8.
8. **Not playtested:** none of this has been played by a real group. The Bloodmoon balance figures are simulated.
