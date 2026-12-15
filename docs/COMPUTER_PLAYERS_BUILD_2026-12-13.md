# Computer players, phase 1: build record

**13 December 2026 · owner approved the build the same day · branch `claude/computer-players` only**

## Status

- **Built** on the branch: the shared computer-player core and phase 1 games (Classic Quiz, Knockout, Quiz Race, Board Race, Bank, Colour Circuit).
- **Tested** with automated unit, room and browser tests (see below).
- **Not merged, not deployed, not playtested** with a real group or on a physical Fire TV. Accuracy, think times and the Bank and Colour Circuit policies are starting values to tune after play.

The design follows [the computer players brief](BRIEF_COMPUTER_PLAYERS_2026-12-13.md). Where this record differs from the brief, the difference is listed under "Decisions".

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
- The lobby's "connected" count includes bots.
- On the TV, "never earn Game Night stars" is in the add buttons' spoken label and tooltip only, to keep the lobby's height; the captain's phone shows it as text.
- Board Race in teams seats bots on teams like anyone; a side made only of bots rolls by itself.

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
