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
- `scripts/over-the-edge-browser.mjs` (wired into the Quiz suites of `launcher-browser.yml`):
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
- **Bots.** Still none (see the computer players brief).
- **No recorded voice, film, theme or sting.** These would need the owner's approval for ElevenLabs use. No credits were spent.
- **Tuning.** The window length, counters per correct answer, the Lighthouse's 15 points and the starting tray are the brief's defaults. Whether a group scores enough, or too much, needs a real playtest.
- **Official register searches** for the name Tumble Tray are still needed.

## Tests (second pass)

- `test/over-the-edge-timer-teams.test.js` (8 tests): the timer field and default; a timed-out drop happens once, down chute 2 and later the player's own last chute, with the late tap refused; the clock resets per counter and the real (shortened) timer fires by itself exactly once; an away dropper is moved, then kept, never dropped for; a paused clock never drops and the timer can be switched off; Teams counters by share and rotating team order; team points carried by every member with team winners; an away member skipped, Pass to a teammate, and a wholly away team keeping its counters.
- `test/over-the-edge-handover.test.js` (+1, real servers): a Teams game handed over mid-countdown; the new server re-arms the drop timer and drops once for the idle team, down chute 2.
- `scripts/over-the-edge-browser.mjs` (+2 rooms): an idle dropper on a 320px phone and a 1280×720 Fire TV sees the countdown and is dropped for after 15 seconds; nine players in three teams play a whole six-question game on the Fire TV (D-pad reaches and presses the main button), a 320px phone and a 740×360 landscape phone, with team tallies, team badges and rotating droppers; no sideways scroll and no page errors.
- Full `npm test`: 1,801 tests, all passing (clean baseline on the first-pass commit: 1,792, all passing).

## Status

Built and tested on the branch `claude/over-the-edge` (second pass on `claude/over-the-edge-2`), committed locally only. It has not been pushed, reviewed, merged, deployed or playtested with a real group.
