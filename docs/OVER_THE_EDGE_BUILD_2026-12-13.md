# Tumble Tray: build record

**13 December 2026 · branch `claude/over-the-edge`, second pass on `claude/over-the-edge-2` · branch only, not merged, not deployed, not playtested with a real group**

> **Name (owner, 13 December 2026):** renamed **Tumble Tray** (formerly "Over the Edge") on the integration branch. Display name only: the game id `edge`, file names and routes stay.

The owner approved [the Tumble Tray brief](BRIEF_OVER_THE_EDGE_2026-12-13.md) for build with its recommended defaults. This record says what was built, the decisions taken where the brief left room, and what is still missing. It was built as "Over the Edge" and renamed **Tumble Tray** on 13 December 2026 after the name-clearance check (display names only; the game id `edge` and file names are unchanged). The official register searches are still needed before any public release.

## What was built

A trivia coin-pusher for 1–12 individual players, registered as game id `edge` (the 31st registered game on its own branch; 32 tiles with Marble Race). On the integration branch `claude/new-games-integration` it is one of four new games, making 34 registered games (35 tiles), and its handset badge moved to its own cell, (128 320), because Grid Gambit's crop still points at the cell it first used.

**Rules (the brief's defaults)**

- Everyone answers the same multiple-choice question at once. A correct answer earns 1 counter, or 2 counters for a Hard question (levels 5–6). Speed does not matter.
- Players with counters then drop in turn order, one counter per drop. The starting seat moves round by one each round.
- There are four chutes, each with its own number, shape and colour so they never depend on colour alone: 1 Coral ●, 2 Amber ▲, 3 Sea green ■, 4 Harbour blue ★.
- The brass shelf slides back and forth. Between drops the tray is frozen. Each counter lands near its chute, offset by a seed that only the server holds.
- Any counter pushed over the front edge during your drop scores 1 point for you, even if a rival set it up. Counters that fall into a side gutter are lost. The one gold Lighthouse token is worth 15.
- A game is 6, 10 or 15 questions; the default is 10.
- Questions come from the existing trivia banks through the shared selector (`makeQuestions`). It honours no-repeat history and strict Easy (1–2), Medium (3–4) and Hard (5–6) bands, and never falls back to a harder band.
- Game Night placings work as for other scored games.

**Physics.** `public/over-the-edge/pusher.js` is one deterministic 2D simulation of a two-tier pusher, shared by the server and the TV.

- It runs in fixed 60 Hz integer ticks.
- It uses only + − × ÷ and `Math.sqrt`. There is no trigonometry, no `Math.random` and no wall-clock time, so it gives the same answer on every engine.
- The server runs each drop to rest and stores the result, with a hard cap on ticks.
- The TV replays the stored drop from the tray as it was before the drop. Ticks come from the time elapsed, not from frames drawn, so a slow TV skips frames rather than falling behind. Every replay ends on exactly the tray the server recorded.

**Authority and privacy (`edge-room.js`)**

- The server keeps the answer key and only reveals it at the reveal stage. The landing seed is never sent to any client and never written to the log. Public state goes through a whitelist (`publicEdge`).
- Only the active dropper can drop, and only one drop is allowed per counter they earned.
- Each drop carries a `dropId` and the drop index the phone expects. If the same player resends the same `dropId`, the server answers 204 and nothing changes. The same `dropId` sent by anyone else gets 409, and so does a stale drop index.
- The phone builds a stable `dropId` for each drop slot, so a retry after a network drop is safe.

**Absent players**

- The usual 18-second presence window applies. A player who is away is not waited for at answer time.
- If the dropper is away, the TV host (or the captain when there is no TV) can press **Let them drop later**. The first time, this moves them to the end of the round's queue. If they are still the dropper at the end of the round, the button changes to **Keep their counters for next round**, which carries their counters forward. They lose nothing.

**Handover**

- All game state is plain data in `room.party`. The one new timer, `room.edgeTimer`, which holds the replay before the game moves on, is in `TRANSIENT` and is re-armed by `armEdge` from `resumeTimers`.
- `reviveRoom` shifts `replayStarted` and `replayUntil` by the gap, as it does for other wall-clock fields.
- The optional answer timer uses the shared `phaseTimers.answer` and `room.ends` path.
- `moveOut` clears the edge timer.

**TV (`public/over-the-edge-view.js`, `public/over-the-edge/`)**

- The TV shows an original three.js tray in a palette called "Harbour Arcade": deep harbour blue, cream and brass, with coral, amber, sea-green and harbour-blue enamel counters. Each counter's face has a printed star. The Lighthouse token is gold with a tower on top. This palette is not Marble Race's Variation B and uses no third-party models.
- There is a flat 2D canvas version of the same tray, used when the viewer prefers reduced motion, when WebGL is missing, or when the page is opened with `?flat`. In the flat version the drop result appears at once.
- One stage persists across re-renders, so the canvas is never rebuilt on a presence or score update.

**Phones**

- Answer buttons are at least 56 px tall.
- The chute buttons are at least 72 px tall. They sit in a 2×2 grid in portrait and one row in landscape, with a small picture of the tray.
- There are also a locked-in screen, a verdict screen, a watch screen and a finish screen.
- The phone never shows another player's answer.

**Registration and look**

- The game is registered in `released-games.js` and has a `game-config` entry (counts 6/10/15, up to 12 players, party mode).
- Settings: Edge accepts only the choice format, standard difficulty and individual play. Category and count are kept.
- It also has a game identity, a mode style, a launcher tile and copy, carousel shelf steps, a cast intro, a guide script with three new guide scenes (chutes, shelf, Lighthouse), a spoken intro script, a learning entry and site-guide rule lines.
- It has a show mark in the badge cell that Grid Gambit leaves empty, a live-art family and a controller line.
- The display font is Alfa Slab One, used under the SIL OFL and recorded in BRANDING_ASSETS.md.
- The covers, phone live art and harbour backdrop are rendered from the game's own 3D tray by `scripts/build-edge-art.mjs`.

## Second pass (13 December 2026): drop timer, Teams, device voice

**Drop timer.** A connected but idle dropper can no longer hold the game.

- Each drop opens the room's shared clock (`room.ends`), the new **Drop timer** phase setting (`field('drop', …, 20, false)` in `public/play-controls.js`). It defaults to **20 seconds**; the host can choose 15–180 seconds or switch it off in the game settings.
- It is reset for every counter, so a player with two counters gets 20 seconds for each.
- The countdown is on the TV's dropper banner and on the dropper's phone above the chutes, with what happens when it runs out ("If time runs out, your counter drops down chute 2 ▲"). Other phones see it too. It uses the shared `#timer`, so the TV's Pause button pauses it and drops are refused while paused, as in every other party game.
- When it runs out the server drops for them **once**, down the chute that player (or team) used last this game, or **chute 2** if they have not dropped yet. The replay says "ran out of time: chute 2" on the TV and "Time ran out, so your counter dropped down chute 2 for you" on their phone. A late tap from the phone gets that same message, never a second drop.
- **Highlights were not used.** Phones drop on the first tap, so there is no "highlighted" chute to report; adding one would mean a new message type for little gain. The last chute used is clean server-side data instead.
- **A phone that has gone** (past the 18-second reconnect grace) is not dropped for. The brief's away rule applies automatically when the timer runs out: their drop moves to the end of the round, then their counters are kept for next round. The host's "Let them drop later" button still works before the timer runs out.
- Handover: nothing new to seal. `reviveRoom` already shifts `room.ends`, and `resumeTimers` already re-arms `room.deadline` for party modes, which calls `expireEdge`. `EDGE_DROP_SCALE` (tests only) shortens the timer.

**Teams** (the brief's "Teams (9+)" setting).

- Host-selectable as the existing **Teams** play style with 2–4 teams (`edge` added to `teamPlayModes`; the server's settings check no longer forces individual play). It is not automatic: the lobby says "Teams suits 9 or more" and the settings help explains the rules. Teams are dealt round-robin by the shared `teamAssignments` when the game starts. The 12-player limit is unchanged.
- **Team counters by share, not by headcount.** Every member answers on their own phone. A team earns **1 counter when at least half of its members who were here answered right, and 2 when all of them did** (doubled at levels 5–6). "Here" means they answered or their phone was connected when the question closed. This keeps the house rule that a larger team has no advantage; simply pooling every right answer would favour the bigger team when 9–12 players split unevenly.
- Teams drop in rotating order (one team later each round). **Within a team the dropper rotates one member per counter**, carrying on from where it left off, and skipping phones that are away. If the dropper goes quiet mid-turn, the host's button becomes **Pass the drop to (teammate)**; when the timer runs out a connected teammate is dropped for. Only if the whole team is away do the drop-later and keep-counters rules apply.
- Points belong to the team. Every member's score is the team's points and `room.teams[].score` carries it, so the existing team placings, team winners and Game Night team outcome all work unchanged.
- The TV shows team tallies (team name, members, points), team chips in the drop order with the current dropper's name, and "for Team Ruby" on the dropper banner. Phones show their team badge on every screen, the team's result at the reveal ("Team Ruby: 2 of 3 right, 1 counter") and "YOUR TEAM'S DROP".

**Device voice.** The TV's question reader now reads Tumble Tray questions (`public/public-prompt.js`), through the existing device-voice and caption path when Sound and Read questions are on. There are no recordings; none is claimed.

**Shared files touched (one or two lines each):** `public/play-controls.js` (drop timer field), `public/team-play.js` (Teams allowed), `server.js` (settings check), `public/public-prompt.js` (question reader), `public/app.js` (settings help line), `public/game-views.js` (lobby line), `public/learning.js` (explainer), `test/team-play.test.js` (the deliberate Teams list).

## Third pass (15 December 2026): Pot mode, "drop then answer"

The owner asked for a second way to play Tumble Tray (game id `edge`) that reverses the order: drop first, then answer for what fell. It is a room setting, **Tumble Tray style**, in the game settings: **Answer, then drop (classic)**, which stays the default, or **Pot: drop, then answer**. Players see it called **Pot mode**. Branch `claude/tumble-tray-pot`, on top of `claude/over-the-edge-2`. Local commit only: not pushed, merged, deployed or playtested with a real group.

**How a turn goes**

1. Players (or teams) take turns in seat order. Each round everyone gets one turn, and the first seat moves on by one each round, as in the classic style.
2. A turn is **three drops by one player**. They choose a chute for each, with the usual drop timer (20 seconds a drop by default). Whatever falls off the front goes into **their pot**, not their score. The TV shows the pot big: "Ben is playing for 7 points", with three dots for the drops. During a replay the number changes only when the counters land, as the tally does.
3. Then **only that player** gets one question, from the same `makeQuestions` path (strict Easy/Medium/Hard bands, no repeats, unseen first). The TV shows the question and the pot; their phone shows the four answers and the pot timer.
4. **Right:** they bank the whole pot. **Wrong, no answer, or the pot timer runs out:** the pot's counters go back onto the tray. The Lighthouse token in a pot is worth 15 as before; banked, it is theirs; missed, it goes back on the tray too.
5. **An empty pot asks no question** ("Nothing fell, so there is no question this turn") and the next turn starts.

**Decisions**

- **Three drops a turn (measured).** In the shared simulation one drop scores nothing 57% of the time (mean 1.2 points, 600 random drops from 20 trays). One drop a turn would mean a question-less turn more often than not. Two drops: mean pot 3.3, empty 22%. **Three drops: mean pot 4.1, empty 12%**, and after a missed pot is returned the next pot averages 6.9. Three gives the "playing for 7" moment without long turns (about 30 seconds of drops plus the question).
- **Where returned counters go.** The owner said "re-placed deterministically on the shelf so the next dropper benefits". Counters on the brass shelf's deck only reach the bed after a long push, so they are placed **along the front of the wooden bed, at the brink**, where the next drop is most likely to tip them. `returnToTray` in `public/over-the-edge/pusher.js` places the Lighthouse token first (the biggest), then each counter at the free spot nearest the front edge, scanning a fixed grid row by row from the front and from the middle outwards. A spot is free when the counter touches nothing on the bed and sits clear of the shelf's face and of the front edge, so a frozen tray never moves by itself. If the bed is full it tries the shelf deck the same way, and on a packed tray it uses the roomiest spot on the deck (the next drop's first step eases them apart), so a counter is never lost. Counters keep their ids, so they keep their colours. The server computes this and stores the tray; the TV and phones only draw it (the TV drops the returned counters back in over 0.9 s, and the flat tray rings them).
- **Turns from the length setting.** Short, Standard and Long (6, 10 and 15) now mean "about that many turns", rounded up to whole rounds so everyone gets the same number: rounds = ceil(length ÷ players, or ÷ teams). So 3 players on 6 play 2 rounds (6 turns); 6 players on 10 play 2 rounds (12 turns); 12 players on 10 play 1 round (12 turns); solo on 15 plays 15. The room keeps the length setting, so Play again keeps it. If a very thin topic and band cannot supply enough questions, the rounds are cut to what it can supply.
- **Pot question timer.** A new phase setting, **Pot question timer** (`field('pot', …, 20, false)` in `public/play-controls.js`), on by default at 20 seconds; the host can choose 15–180 seconds or switch it off. It is the room's shared clock, like the drop timer, so it shows on the TV and phones, pauses with Pause, and survives a handover with nothing new to seal. When it runs out the question counts as unanswered and the pot goes back on the tray. With the timer off, the host's **Close the question** does the same. While it runs and the answerer is connected, an early Next from the host is refused. The settings form shows the Pot question timer only in Pot mode, and hides the everyone-answers timer, which Pot mode does not use.
- **Play-along guesses: private, no points.** Everyone else may lock one guess on their phone while the answerer thinks. It never closes the question, is never shown to anyone else (the TV shows only "2 players playing along"), and is revealed with the verdict ("Your play-along guess was right"). It **scores nothing**: with a mean pot of about 4, even 1 point a turn for every right guess would outweigh the pots over a game. Phones show a play-along tally at the end.
- **Teams.** The team's dropper **drops the whole turn and answers** for the team's pot; the next team turn goes to the next member along (skipping away phones). Teammates can see the question on the TV and talk it over; their phones offer the private play-along. Points belong to the team, as in the classic style.
- **Away players** (the drop timer and the 18-second reconnect grace, as before):
  - away when their turn starts: it moves to the end of the round once; if they are still away then, the turn is **kept for next round** (they then take two turns in a row). A turn still kept at the end of the game is unused;
  - away part-way through their drops: no more drops; their question opens with what is already in the pot, and the pot timer decides it if they do not come back;
  - in Teams a connected teammate takes over the turn and answers;
  - the host's button says **Let them go later**, **Keep their turn for next round**, **Skip to their question** or **Pass the turn to (teammate)**, as fits.
- **Placings.** In Pot mode anyone who took a turn is placed (classic still places anyone who answered).
- **Difficulty** does not change the pot (classic gives two counters at Hard; Pot mode's pot is whatever fell).

**Authority and privacy (`edge-room.js`)**

- The pot is computed by the server's deterministic simulation, drop by drop; the TV's replay ends on the server's stored tray as before. The landing seed never leaves the server or the sealed copy.
- During the pot question no screen gets the answer key; it arrives with the verdict. The answerer's choice is shown only in the verdict.
- Only the turn's player can drop (three drops, then refused) or answer for the pot; a stale question index is refused; a repeated answer changes nothing; drops keep their receipts.
- New state is plain data in `room.party` (`style`, `rounds`, `round`, `pot`, `dropsLeft`, `verdict`, `asked`, `playAlong`). The verdict hold reuses the replay hold (`room.edgeTimer`, re-armed from `party.replayUntil`, which `reviveRoom` already shifts), and both new clocks use the room clock, so `room-handover.js` and `resumeTimers` needed no change.

**Screens**

- TV: round and "POT MODE" kicker, the turn order, the big pot panel, the dropper banner with the drop timer; for the question, the pot panel, the question, "Only Ben answers", the play-along count and the pot timer; for the verdict, the answer with their choice marked and "Ben banks 7 points!" or "Not this time! The 2 counters in Omar’s pot go back on the tray."
- Phone: one action at a time: "YOUR TURN · Drop 1 of 3" with the pot and the chutes; "Watch the TV" with the pot; "FOR 5 POINTS" with the four answers and the timer; the play-along buttons; the result.
- The TV's question reader (device voice only, when Sound and Read questions are on) also reads the pot question. No recording was made or is claimed.

**Shared files touched (one or two lines each):** `public/play-controls.js` (the Pot question timer field), `server.js` (the `edgeStyle` setting: checked, stored and sent in state), `public/night-settings.js` (`edgeStyle` kept in Game Night entries), `public/app.js` (the style selector and its note, showing the right timer rows, the phase captions), `public/game-views.js` (the lobby line), `public/public-prompt.js` (the question reader), `public/learning.js` (one added sentence block, on its own line).

**Tests (third pass)**

- `test/over-the-edge-pot.test.js` (11 tests): rounds from the length (individuals and Teams) and the 20-second pot timer field; a turn of three drops with the pot equal to the server's own sum and nothing banked until the answer; a right answer banks and leaves the tray alone; a wrong one puts every counter back on the bed near the front, touching nothing, identically for the same seed, and the next player drops on that tray; `returnToTray` pure, deterministic, Lighthouse first, never losing a counter on a packed tray; the Lighthouse banked (+15) or returned; privacy (no key or seed in any view, a private play-along guess, a stale or second answer refused or ignored, guesses score nothing); the pot timer (an early Next refused, time running out returns the pot, the host closing it with the timer off); an empty pot asks nothing and a whole game ends after every turn with entrants; the away rules (moved, kept with two turns next round, part-way to the question); Teams (one member a turn, answering, next member next time, team points, a teammate taking over); the verdict hold.
- `test/over-the-edge-handover.test.js` (+1, real servers): a Pot game handed over mid-pot-question with a play-along guess; the same pot and question, no key or seed, the guess kept, the pot timer re-armed and closing the question on the new server, the pot back on the tray, and the verdict hold moving on by itself.
- `scripts/over-the-edge-browser.mjs` (+2 rooms): the Fire TV switches a room to Pot mode in the settings form (the Pot question timer appears, the answer timer goes); three players on a 1280×720 Fire TV (D-pad presses Next turn), a 320px phone, a 740×360 landscape phone and a reduced-motion 320px phone play six turns: the pot number changes only when the replay lands, a banked pot, a missed pot with its counters back on the tray, a pot timer running out after 15 seconds, private play-along guesses, no key or seed before the verdict, no sideways scroll. Then four players in two teams play a whole Pot game with each member taking a turn.
- Full `npm test`: 1,813 tests, all passing (baseline on `claude/over-the-edge-2` at 642e3ff: 1,801, all passing). The browser script passed in full on a local server (all earlier rooms plus both Pot rooms; no page errors).
- **Not verified:** a real group playtest (is three drops a turn right? does returning a missed pot to the brink snowball too much?), a real Fire TV device (the script uses a Fire TV user agent at 1280×720), and a thin topic that cannot supply enough questions (the rounds are then cut; covered by code, not a test). The lobby's timer summary listed the everyone-answers timer in Pot mode; fixed on 16 December 2026 (`timerSummary` now lists only the question clock the chosen style uses, with a test in `test/over-the-edge-pot.test.js`).
- **Owner decisions left open:** three drops a turn; returned counters to the bed's brink rather than the shelf deck (a one-line change in `returnToTray`); play-along guesses scoring nothing; an empty pot asking no question; the 20-second pot timer default; whether the Teams answerer should be able to pass the question to a teammate.

## Decisions taken where the brief left room

1. **One drop window per counter.** A player with 2 counters drops twice in a row. Each drop is its own server action with its own receipt and replay, so authority, idempotency and handover all work per counter.
2. **Replay timing.** The game waits for the replay to finish, then holds the result for 1.8 s before moving on; there is a 0.9 s lead-in before the counter falls. The server owns this timing, so a TV that is closed or reloaded cannot stall the game. The environment variable `EDGE_REPLAY_SCALE` shortens it for tests.
3. **The seed lives only in the sealed copy.** The landing seed survives a deploy only inside the encrypted room handover. It is never in public state, host state or logs.
4. **No voice, film, theme or sting.** None has been recorded, and none is claimed. A new, deliberate `awaitingRecording` list in `public/game-media.js` (currently only `edge`) makes the guide use the illustrated show with the device voice, and makes the lobby use the shared lobby music. The tests that check every game for recordings now skip this list explicitly and do not pretend the files exist.
5. **Not After Hours.** It is a trivia game, so it is not in `afterHoursModes`.
6. **The D-pad test uses a Fire TV user agent.** `tv-remote.js` only acts on screens it recognises as a TV. The browser test lays the TV out at 1280×720 using a Fire TV user agent.

## Tests

- `test/over-the-edge.test.js` (13 tests):
  - determinism over 1,000 identical short runs and full windows from 12 seeds;
  - the same result at every render rate;
  - every drop settles within the cap;
  - who scores each fall, including a rival's counter and a Lighthouse pushed over by a crafted column;
  - whole random games with a score check after every drop;
  - the starting seat rotates;
  - strict difficulty bands and no repeats across games;
  - answer-key and seed privacy;
  - authority (only the dropper, stale or duplicate `dropId`, one drop per counter);
  - the away dropper moved to the end of the round and their counters carried;
  - entrants;
  - re-arming the timer.
- `test/over-the-edge-handover.test.js` (2 tests, real servers with `ROOM_SEAL_KEY`):
  - mid-question: the kept answer survives, and no key or seed appears in the restored state. The answer timer closes the question by itself after restore.
  - mid-drop: the same replay is restored, the duplicate `dropId` is refused, and the replay hold moves the game on by itself.
- `scripts/over-the-edge-browser.mjs` (wired into the New games suites of `launcher-browser.yml`):
  - three players finish a 6-question game: a 320×568 portrait phone, a 740×360 landscape phone and an API player;
  - a 1280×720 Fire TV with D-pad focus and Enter;
  - only the dropper sees the chute buttons, and a stranger's drop is refused;
  - one 3D replay is watched with its tally;
  - no answer key or seed appears in state during a question;
  - no sideways scroll;
  - a second room checks the reduced-motion flat TV;
  - there are no page errors.
- Tests that count or list games were updated on purpose: `bank-discovery`, `duo-hosts`, `elevenlabs-batch`, `learning-media` and `show-scenes`.
- Full `npm test` on the branch: 1,792 tests, all passing (the clean `main` baseline was 1,774 tests with 1 intermittent Bluff handover failure). Two earlier full runs under heavy machine load had timing failures in `reliability-quiz` and `room-handover`; both files pass when run on their own and in the final full run.

## Limits and known gaps

- **No computer players.** The brief's solo-with-bots and bot levels depend on the separate computer players brief. One player can play alone now, but there are no bots.
- **No Head-to-head.** The brief's two-player speed format (first correct answer earns the drop, 250 ms tie band, a wrong answer gives the rival a free drop) needs a new format setting and a speed-ordered answer flow. Left for later.
- ~~No Teams~~ and ~~no drop timer~~: both added in the second pass (above).
- **Teams limits.** Teams keeps the 12-player cap; raising it for Teams (for example to 24) is an owner decision. Team counters use the share rule above; whether 1/2 counters a team feels right needs a playtest.
- **Bots.** Still none (see the computer players brief). *(16 December 2026: computer players are built on the branch `claude/computer-players-3`; see [the computer players build record](COMPUTER_PLAYERS_BUILD_2026-12-13.md#phase-3-16-december-2026-branch-claudecomputer-players-3).)*
- **No recorded voice, film, theme or sting.** These would need the owner's approval for ElevenLabs use. No credits were spent.
- **Tuning.** The window length, counters per correct answer, the Lighthouse's 15 points and the starting tray are the brief's defaults. Whether a group scores enough, or too much, needs a real playtest.
- **Official register searches** for the name Tumble Tray are still needed.

## Tests (second pass)

- `test/over-the-edge-timer-teams.test.js` (8 tests): the timer field and default; a timed-out drop happens once, down chute 2 and later the player's own last chute, with the late tap refused; the clock resets per counter and the real (shortened) timer fires by itself exactly once; an away dropper is moved, then kept, never dropped for; a paused clock never drops and the timer can be switched off; Teams counters by share and rotating team order; team points carried by every member with team winners; an away member skipped, Pass to a teammate, and a wholly away team keeping its counters.
- `test/over-the-edge-handover.test.js` (+1, real servers): a Teams game handed over mid-countdown; the new server re-arms the drop timer and drops once for the idle team, down chute 2.
- `scripts/over-the-edge-browser.mjs` (+2 rooms): an idle dropper on a 320px phone and a 1280×720 Fire TV sees the countdown and is dropped for after 15 seconds; nine players in three teams play a whole six-question game on the Fire TV (D-pad reaches and presses the main button), a 320px phone and a 740×360 landscape phone, with team tallies, team badges and rotating droppers; no sideways scroll and no page errors.
- Full `npm test`: 1,801 tests, all passing (clean baseline on the first-pass commit: 1,792, all passing).

## Status

Built and tested on the branch `claude/over-the-edge` (second pass on `claude/over-the-edge-2`, Pot mode on `claude/tumble-tray-pot`), committed locally only. It has not been pushed, reviewed, merged, deployed or playtested with a real group.
