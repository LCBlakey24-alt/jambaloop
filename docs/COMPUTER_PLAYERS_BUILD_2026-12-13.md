# Computer players, phases 1 and 2: build record

**13 December 2026 · owner approved the build the same day · branch `claude/computer-players` only**

## Status

- **Built** on the branch: the shared computer-player core and phase 1 games (Classic Quiz, Knockout, Quiz Race, Board Race, Bank, Colour Circuit).
- **Tested** with automated unit, room and browser tests (see below).
- **Not merged, not deployed, not playtested** with a real group or on a physical Fire TV. Accuracy, think times and the Bank and Colour Circuit policies are starting values to tune after play.

The design follows [the computer players brief](BRIEF_COMPUTER_PLAYERS_2026-12-13.md). Where this record differs from the brief, the difference is listed under "Decisions".

- **Phase 2 (13 December 2026, later)** is built on the branch `claude/computer-players-2`, stacked on phase 1: Spin the Wheel, Dice Rally, So Close, Way Off, More or Less, Brain Ladder and Grid Gambit. Also not merged, deployed or playtested. See "Phase 2" below.

## What a computer player is

A rule-based player written in plain JavaScript that runs on the server. No runtime AI, no language model, no paid service, no network call and no new dependency. Each room has one seeded random generator (`room.computerSeed`, a plain number sealed with the room; production seeds come from `node:crypto`), so tests are reproducible.

- A bot is an ordinary entry in `room.players` with an extra plain field `computer: {level}` (`easy`, `medium` or `hard`). Engines that walk the players include it with no per-game rewrite.
- Its Map key has the reserved form `computer:<id>`. The `/api/rooms/:code` middleware refuses any request carrying such a key (403), so no client can act as a bot. Bots have no secret key at all.
- Bots act **through the same validated functions as phones**, called internally rather than over HTTP: `submitAnswer`, `raceAnswer`, `rollTurn`, `chooseBoardPath` in `server.js` (refactored out of their routes so both share one path), and the existing `submitBank` and `submitCardTable` with their receipts (`actionId`, `turnId`, `revision`). Validation, exactly-once scoring and receipts are the same as for a person.
- Fixed original robot names: Bolt, Widget, Sprocket, Pixel, Gizmo, Rivet, Dynamo, Cog, Servo, Byte. One original robot avatar, `public/computer-player.svg`.

## Files

| File | Role |
| --- | --- |
| `computer-players.js` | Pure decisions: accuracy table, think times, answer choice, symbol taps, Board lane, Bank and Colour Circuit policies, names. No room access. |
| `computer-room.js` | The driver: add/remove/bench, the public lobby summary, plans and the single bot timer, acting through the hooks `server.js` passes in. |
| `server.js` | Bot-key refusal, `POST /api/rooms/:code/computer`, shared submit functions, `computers` in room state, planning after each publish, Quiz Race tick, handover re-arm, human-only awards and captaincy. |
| `room-presence.js` | Bots always count as connected and present. |
| `room-handover.js` | `computerTimer` and `computerTimerDue` added to `TRANSIENT`. |
| `game-night-results.js` | Bots never enter the ledger; practice rule; placings among people only. |
| `public/computer-players-view.js`, `public/computer-players.css`, `public/computer-player.svg` | Lobby control, "Computer" label, robot face. |
| `public/player-face.js`, `public/room-avatars.js`, `public/game-views.js`, `public/app.js`, `public/bank-view.js`, `public/card-table-view.js`, `public/quiz-race-view.js`, `public/captain-cover-view.js` | Labels on rosters, standings and results; lobby control; remote focus after adding. |
| `test/computer-players.test.js`, `test/computer-players-room.test.js` | Unit and real-server tests. |
| `scripts/computer-players-browser.mjs` | Browser check (CI: Multiplayer browser / Cards). |

## Difficulty model

Probability of the correct answer, by bot level and question level (levels 1–6 as in the trivia banks; a question without a level counts as 3):

| Bot level | L1 | L2 | L3 | L4 | L5 | L6 |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 70% | 55% | 40% | 30% | 20% | 15% |
| Medium | 85% | 75% | 62% | 50% | 40% | 30% |
| Hard | 95% | 90% | 82% | 72% | 62% | 52% |

- **Choice and true/false:** one random draw against the table. A wrong answer is weighted towards the closest numeric distractor when the options are numbers, otherwise uniform among the other options.
- **Ordering:** correct with the table's probability, otherwise one adjacent swap (two for Easy).
- **Estimates:** the answer times a log-normal error (σ 0.55 Easy, 0.32 Medium, 0.18 Hard, growing 15% per question level above 1), clamped to the allowed range.
- **Think time:** reading time (prompt words ÷ 3.5 s) plus a level-based log-normal delay (Easy about 4–8 s, Medium 3–6 s, Hard 2–4 s). Never under **1.8 s** after the question appeared, never later than 0.4 s before the deadline, and capped at 12 s when no timer runs.
- **No early knowledge:** at planning time the bot stores only *when* it will act (`room.computerPlans`: `{kind, ref, due}`). It reads the answer key and draws its random number only at that moment. Plans are never sent to any client and are not logged.

### Card and board games

- **Bank:** decides from the same `publicView` a phone in its seat receives (never the future deck). Replaces an opening Joker; Medium/Hard replace a middling opening card (6–8 Medium, 5–9 Hard). Predicts higher on 1–6, lower on 8–13, either on 7 (Easy flips its call 15% of the time). Banks by a run threshold (Easy random 1–4, Medium 3, Hard 2–5 depending on the odds and the score gap), and always at the final banking opportunity unless a rival is within three points of the target.
- **Colour Circuit:** decides from its own seat's projection (its hand with legal flags, counts of others' cards). Easy plays a random legal card; Medium and Hard keep wilds back, play action cards when the next player is down to two cards or fewer; Hard also weighs the colours it holds and uses Surge. A wild names its most-held colour.
- **Board Race:** answers like a quiz bot. The server's dice rule is unchanged. When every member of the active side is a bot, the first bot rolls after a short pause and takes the power lane with a level-based probability.
- **Quiz Race:** each bot answers its own current question from its own race view, on the race clock; in the symbol race it taps after a level-based search time (Easy 1.4–2.4 s, Medium 1.0–1.7 s, Hard 0.75–1.2 s) and misses 15%/8%/4% of the time.

Card and board turns wait at least 1.8 s, so a person can follow what the bot did.

## Lobby, labels and rules

- The TV host **or the captain** adds bots with **+ Easy / + Medium / + Hard** and removes each with **Remove**, in the lobby only, for the six phase 1 games. Up to **7 bots** per room, never over the game's player limit. The control is hidden for other games and while the game picker is open. On the TV the add buttons share the "Players" heading's line (so the lobby, which never scrolls, keeps its height) and each bot's tile has a × Remove in its corner; the captain's phone has a full section listing each bot with Remove and the note that bots never earn Game Night stars.
- Every bot shows the robot face and a **"Computer · Level"** label on the TV roster, phone lobby, leaderboards, Bank standings and turn line, Colour Circuit seats and results, and Quiz Race standings and results. Screen readers hear "Computer player".
- **Unsupported game:** switching to one benches the bots (`room.computerBench`) with a note on the TV and captain's phone naming the games they play; they come back when a supported game is chosen. A person joining a full lobby takes the latest bot's seat (the bot is benched).
- **Minimum players:** bots count, but a game cannot start without at least one connected person ("At least one person must be playing. Computer players cannot play on their own.").
- **Game Night:** bots never enter the ledger or earn stars. A game with bots and at most one person is recorded as **practice**. With two or more people, placings for stars are among people only, and the team/shared-team outcome is dropped when bots took part (so a bot's piece is never named in the ledger).
- **Awards:** desk awards (fastest, streaks and the rest) are chosen among people only.
- **Captain:** a bot can never be captain; captain hand-offs and away-passes skip bots.
- **Presence:** bots are always connected and present; grace, away banners, host pass and Withdraw never apply to them.
- **Handover:** plans are plain data sealed with the room; the timer is transient and `resumeTimers` re-arms it from each plan's `due`, so after a deploy a bot acts when it would have.

## Decisions taken during the build (for the owner to confirm)

1. **The captain may add and remove bots** (brief open question 8). The TV host can too.
2. **Symbol race taps have no 1.8 s floor.** The 1.8 s rule is for reading a question; a symbol tap is a search, timed by level (fastest 0.75 s), still slower than a quick person.
3. **Bots are benched, not deleted,** when a game cannot seat them, and return automatically.
4. **A person always takes precedence** over a bot for a seat in a full lobby.
5. **The Game Night recap leaves bots out entirely** rather than showing them with a badge, because the ledger excludes them. The live results screens do show them, labelled.
6. **Team outcomes are dropped from the ledger when bots played**, to avoid a team result that is partly a bot's.
7. A test-only environment variable `COMPUTER_TIME_SCALE` (0 < x ≤ 1) shortens bot waits for tests, like `RACE_LENGTH_SCALE`. Unset in production.

## Known limits

- **No real-group playtest and no physical Fire TV check.** All numbers are provisional.
- Bots do not use Quiz Race power-ups, Board Race power-ups or Board predictions.
- Bots cannot be removed mid-game (by design in the brief).
- With one person and only bots, desk awards still go to that person; the game is practice, so nothing is recorded.
- ~~The lobby's "connected" count includes bots.~~ Fixed in phase 2: people and bots are counted apart.
- ~~On the TV, "never earn Game Night stars" is in the add buttons' spoken label and tooltip only.~~ Fixed in phase 2: visible on the TV's counts line.
- Board Race in teams seats bots on teams like anyone; a side made only of bots rolls by itself.

## Phase 2 (branch `claude/computer-players-2`)

Seven more existing games seat computer players (`computerModes` in `computer-players.js`). Each bot still acts only through the function a phone's request uses, called inside the server: `submitAnswer`, two new shared functions refactored out of their routes with no change to HTTP behaviour (`passQuestion` for `POST /pass`, `chooseDice` for `POST /dice-choice`), and the existing `submitParty` (with its pause, clock, turn and receipt checks) for the party games.

| Game | How a bot plays | What it may see |
| --- | --- | --- |
| Spin the Wheel (`wheel`) | Answers like a quiz bot. On **Danger** it first decides whether to pass, from its own confidence for the question's level only: pass chance `(line − accuracy) ÷ 0.2`, capped at 90%, with line 0.25 Easy, 0.46 Medium, 0.6 Hard (a wrong Danger answer costs the base points, so answering pays above about one half). This draw never looks at the answer key and comes before the answer's own draw. Steal and Double need no choice (Steal goes to the fastest right answer automatically). | The question, like a phone; the answer key only at its answer time. |
| Dice Rally (`dice`) | Before the roll, banks ×1 or rides. Riding is worth about ×1.25 on average (7–10 double, 11–12 treble, 6 or under nothing), so bots lean to it: ride chance 50% Easy, 60% Medium, 70% Hard; Medium/Hard ride more when behind (+15/+25 points of chance) and bank more when ahead with three or fewer questions left (−25/−45). Then answers like a quiz bot. | Only the scores the TV shows the room (the last checkpoint while scores are hidden between checkpoints). Never the dice. Its choice is private like a phone's: the TV and other phones see only the count. |
| So Close (`soclose`), Way Off (`wayoff`) | One whole-number guess at its answer time: `answer × e^(N(0, σ))`, σ 0.55 Easy, 0.32 Medium, 0.18 Hard, widened 15% per question level above 1 (the phase 1 estimate model, now tested for calibration: the median log error is 0.674σ within 12%, and Hard beats Easy to the answer more than 70% of the time). No live wheel movement; the locked guess appears on the TV's live board like anyone's. A Way Off bot that is out stops guessing. | The answer is read only at the bot's answer time to make the noisy guess (as the brief agreed). Phones never see other guesses. |
| More or Less (`moreless`) | Votes after a think time. **A two-way choice uses "knows or guesses"**: right with `p + (1 − p) ÷ 2`, where `p` is the table's value for the question's level, so a bot is never worse than a coin. Elimination style: an eliminated bot stops voting. | Its own view; the answer only at its answer time. |
| Brain Ladder (`brain`) | Answers each rung with the quiz rule. Rungs map onto the six levels: 1→L1, 2–3→L2, 4–5→L3, 6→L4, 7–8→L5, 9–10→L6. A wrong answer leans to the closest numeric option. Loses lives like anyone. | As above. |
| Grid Gambit (`gridgambit`) | On its turn picks a square after a short pause, then answers it after a think time. Easy weighs squares by `1 ÷ level^1.6` (mostly cheap ones); Medium by expected value (points × accuracy) with the top two levels halved; Hard by expected value, reaching higher when more than 300 behind and playing safe when more than 400 ahead with eight or fewer squares left. The topic is whichever column holds the square drawn. | **Only the board a phone sees** (topics, values, used squares), never a question: a test swaps every hidden question and answer and checks the picks are identical. The question's answer only at answer time. Shown scores as for Dice Rally. |

Timing is the phase 1 model: a party-game answer waits reading time plus a level-based delay, never under 1.8 s after the bot first saw the question, never later than 0.4 s before a running phase clock ends and at most 12 s with no clock. Dice choices and Grid Gambit picks wait the 1.8 s+ turn pause. A pause now holds every bot (no bot acts while the room is paused; resuming re-arms the timer), and party answers keep their remaining think time across a pause like quiz answers. A plan an earlier bot's action has already replaced is no longer deleted by mistake (`runDue`).

**Labels:** Grid Gambit's TV says "*Bolt*'s move · Computer · Medium — The computer player is choosing a topic and value" and "*Bolt* is thinking" instead of "on their phone"; its standings, Brain Ladder's leaders and final list, and So Close's guess lists carry the "Computer · Level" tag. Every other screen already shows the robot face from the roster.

**Lobby fixes from phase 1's known gaps:**

- The lobby's "connected" count is now people only, with bots counted apart ("1 connected · 2 computer · never earn Game Night stars" on the TV; the in-game presence line says "1 connected · 2 computer"). The ready meter counts people only. `state.connected` still includes bots, because they count towards a game's minimum; the new `state.computerCount` carries the bot count.
- The TV now shows "never earn Game Night stars" as visible text on the counts line whenever bots are seated (it adds no height: `scripts/host-lobby-fit-browser.mjs` still passes).
- The "sit out" note names the games bots play from the server's list (`computers.modes`), so it stays right as games are added.

**Benched on purpose (unchanged):** the social, creative, bluffing and deduction games (Punchline Party, Fill the Blank, Spot the Bluff, Bloodmoon, Don't Look!, Floor Time, Same Page, Sketch Sprint, Shade, Fork in the Tracks, Top Answers, Spotlight Wheel), plus the games the brief puts in phase 3 or "later" (Relic Riot, Rare Find, Hot Potato, Catch Up, Team Showdown). **Marble Race grid filling** (phase 2 in the brief) is not built: Marble Race runs outside the lobby's game modes (`room.marble`, its own grid page and pick model), so filling its grid needs its own small design (who presses "fill", whether bot marbles take the shuffled grid slots, how a pick is released) rather than this lobby control. The four new games (Pinfall Party, The Night Broker, Tumble Tray and Turnbuckle Tussle; formerly Strike Night, The Offer, Over the Edge and Slam Deck) bench computer players for now and refuse new ones (`test/computer-players-room.test.js`).

### Phase 2 decisions for the owner to confirm

1. **Two-way questions use "knows or guesses"** in More or Less (never worse than 50%). Phase 1's true/false quiz questions still use the table directly, as the brief says, so an Easy bot on a level 6 true/false is right 15% of the time (worse than a coin). Owner choice: keep, or switch true/false to the same rule.
2. **Danger pass lines** (0.25 / 0.46 / 0.6) make Hard slightly cautious and Easy bold; Hard never passes a question it is more likely to get right than wrong at L1–L5.
3. **Dice Rally bots lean to riding** because it is the better bet on average; a group may feel bots are reckless.
4. **Grid Gambit Hard goes for 500 and 600 squares** most of the time, because that is where its expected points are.
5. **Bots read only the scores the TV shows** the room, so with score checkpoints they play on the last checkpoint.

### Phase 2 test evidence (branch, 13 December 2026)

- `test/computer-players-phase2.test.js` (8, no server): the mode list; Danger passes rising with question level and identical whatever the answer key; Dice Rally ride rates by level and score gap; shown scores (live versus checkpoint); More or Less two-way accuracy for every level × question level; Brain Ladder rung mapping and accuracy on real puzzles; Grid Gambit picks identical whatever the hidden questions, level ordering and used squares; So Close / Way Off estimate calibration.
- `test/computer-players-phase2-room.test.js` (9, real server): each of the seven games finished by one person and two bots, recorded as practice with no stars (More or Less in both points and elimination styles); every bot locks in on every Wheel and Dice question (Danger forced on three of five Wheel questions); Dice choices made before the roll and never shown to the person's phone; So Close bot guesses on the TV's live board and never on the phone; no bot key or plan in any phone or TV state; Grid Gambit bots take exactly their 24 of 36 squares; the lobby's separate counts; a sealed handover while a bot is choosing a Grid Gambit square resumes and the bot picks and answers.
- Browser, `scripts/computer-players-browser.mjs` (extended): after the phase 1 steps, the TV lobby's separate counts and visible stars note; More or Less with Ada tapping her vote on a 320px phone and the TV moving reveals on with the D-pad; Grid Gambit with the bot's turn labelled on the TV, Ada choosing a topic and square on her 320px phone and the TV advancing reveals with the D-pad; So Close with both bots' guesses on the TV's live board with robot faces. Screenshots looked at: TV lobby, Grid Gambit bot turn and bot reveal, More or Less reveal, So Close live board, phone lobby, phone Grid Gambit board and More or Less vote.
- Full `npm test`: **1814 tests, 1814 pass** after one deliberate test update (`test/host-lobby-fit.test.js` reads the lobby source and now expects the ready meter to be guarded by `peopleHere`, the people-only count, instead of `state.connected`). The phase 1 base 7b5fa60 had 1797 pass, 0 fail; the 17 new tests are the two phase 2 files.
- Existing browser suites rerun against this branch and passing (headless Chromium in a cloud container, not a real TV or phone): computer-players (extended), host-lobby-fit, tv-browse-legibility, phone-captain, lobby-picker, wheel-twists (with fixed twists), dice-ride, grid-gambit, more-less.

## How a future game adds bot support

1. Add the mode ID to `computerModes` in `computer-players.js` (this turns on the lobby control and keeps bots seated).
2. Write a pure decision function in `computer-players.js` that takes **only the seat's projection** (what that seat's phone would receive) and the random source.
3. In `computer-room.js`, add a branch to the planner that returns `{kind, ref, due}` when a bot has something to do, and an `act` branch that rebuilds the projection at act time and calls the game's existing validated submit function (passed in through the hooks from `server.js`, never a new shortcut).
4. Tests: the decision is identical when hidden information changes, the bot never acts before the floor or after a deadline, a 1-person-plus-2-bots game completes, and a sealed handover mid-plan resumes. Add the game to the browser check if it has new screens.
5. Label the bot in the new game's views with `computerTag()` and `face()` from `public/player-face.js`.

## Test evidence (branch, 13 December 2026)

- Unit tests: `test/computer-players.test.js` (10). Real-server tests: `test/computer-players-room.test.js` (13), covering key refusal, lobby add/remove/cap/bench, minimum with one person, each phase 1 game finishing with 1 person and 2 bots, Game Night practice and people-only placings, awards, the 1.8 s floor and a sealed handover mid-think.
- Full `npm test`: 1797 pass, 0 fail (the base commit 6941396 had 1774 pass, 0 fail; the 23 new tests are the two files above).
- Browser: `scripts/computer-players-browser.mjs` passes (TV 1280×720 with a Fire TV user agent reaches + Medium by D-pad and adds two bots; captain's 320px phone; a short Classic Quiz to the results; Bank turns; Spot the Bluff benches the bots). Existing suites rerun against the branch and passing: launcher, lobby-picker, host-lobby-fit, tv-browse-legibility, phone-captain, card-table, bank, bank-presentation, stuck-rooms, question-types, knockout, symbol-race, fire-tv, tv-home-remote, game-night, live-control-focus, board-team, phone-home. These ran in a cloud container with headless Chromium, not on a real TV or phone.
