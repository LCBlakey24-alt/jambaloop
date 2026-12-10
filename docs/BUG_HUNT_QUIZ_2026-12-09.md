# Bug hunt — quiz and estimation games and the shared shell (9 December 2026)

Branch `work/bughunt-quiz` on base 525e2a7 (the live build). Scope: Classic Quiz, Spin the Wheel,
Board Race, Dice Rally, Knockout, Quiz Race, Team Showdown, Brain Ladder, Top Answers, Rare Find,
So Close, Way Off, Catch Up, More or Less, Grid Gambit, and the shared shell (home, launcher,
lobby, joining, settings dialogs, quiz editor and library, Game Night panel, results and rematch).
Everything below was driven in a real Chromium against a local server.

## What was played, and where

- **All 15 games end to end** through the real UI — a host plus three phones (320×568, 390×844
  and 844×390 landscape, touch) tapping what their screens offer — from lobby to results, twice
  over: a desktop host at 1366×768 / 1440×900 with reduced motion, and a TV host (`?tv`) at
  1280×720 with animations on. During the TV runs, every phase was also opened on the other three
  host sizes (1920×1080 TV, 1366×768, 1440×900) with the host's key and measured.
- **An edge pass in every game**, at the first answering phase: a phone reloading mid-question; a
  phone going offline and coming back; a late joiner through `/?join=CODE` and the join form; the
  host reloading; double taps everywhere (expected 409s only); at the end, the TV's ranking
  compared with the server's scores, both phones' verdicts, and **Replay this game** into a second
  game with the late joiner in the roster.
- **The host's question card under stress**: a host's own quiz at the editor's limits
  (300-character prompts, 120-character answers, one question of each type, plus unbreakable
  45-letter words) in Classic, Knockout and Dice Rally, at question and reveal, at all four host
  sizes, and with the window resized smaller and back again.
- **The shell through the real UI**: the home screen at seven sizes; Host a party with mouse and
  keyboard; three phones joining by typed room code (a wrong code first — clear error); the
  picker/carousel on a laptop; every one of the 15 games' settings dialogs opened and enumerated
  (Escape closes each); the quiz editor (create, native validation on an empty answer, save — the
  quiz lands in `quiz-club-library`); the finale's Game Night panel.
- Browser suites re-run over everything touched: board-team, game-night, lobby-picker,
  tv-immersive, screen-transitions, live-control-focus, knockout, quiz-race-error, lazy-views,
  live-layout, plus the four new checks below. Full `npm test` passes.

## Bugs found and fixed (one commit each)

1. **Host lobby cut off** (70e188e). The game summary's lines were sliced mid-text at every host
   size (a `small:nth-of-type` rule hid "lines three and up" by position, which no longer matched
   the markup); Board Race's Start button was below the screen at 1280×720 and 1366×768; the room
   code wrapped to two lines on 16:10 laptops and for Team Showdown at 720p; the summary's title
   was smaller than its lines. Lines now wrap whole-or-absent in priority order, the room code is
   sized by container width, and twelve-player rooms keep the facts date.
   *Tests: `test/host-lobby-fit.test.js`, `scripts/host-lobby-fit-browser.mjs` (in CI).*
2. **Host question card lost its controls** (4a8d39a). With a host's own quiz at the editor's
   limits the card held up to 570px more than it showed: Pause timer, Reveal answer and Next
   question were below the screen (Knockout also lost Next question at 1440×900 with an ordinary
   three-line question plus the "away" notice). The card is now measured after each draw, on
   resize and when the display font arrives late, and steps down through six sizes until it fits
   and the timer pill clears the answers; text never goes under the TV reading floor; past the
   last step the card scrolls. Spin the Wheel's timer pill sat over **Reveal answer** at every
   host size — it is now centred on the question card, not the stage.
   *Tests: `test/question-fit.test.js`, `scripts/host-question-fit-browser.mjs` (in CI).*
3. **The late joiner's waiting screen, and the finale's standings label** (30c9462). A phone that
   joined during a Quiz Race threw on every update ("could not draw a room update") because the
   race track was mounted from view code a waiting phone never fetches — the rest of each draw
   never ran. A phone that joined at the results still read "The current game is underway" — the
   server now says (only) that the game is over (`waitingAtResults`) and the phone reads "That
   game has just finished." And "GAME NIGHT STANDINGS" on the host finale broke into three lines
   and ran over its panel's edge — one line now.
   *Tests: `test/late-joiner-screen.test.js`, `scripts/finale-shell-browser.mjs` (in CI).*
4. **Arrow keys in the room's carousel** (efd8b9c). On a laptop the home screen's shelf turns
   with ← →, but the identical "Pick a game" carousel in the room ignored them. They now step it
   for whoever may drive; a TV remote, an open dialog, a text field and the welcome show keep
   their own arrows. *Tests: `test/picker-keyboard.test.js`, a keyboard step in
   `scripts/lobby-picker-browser.mjs`.*
5. **Pause timer under the room's controls** (afa8f04). In games whose timer sits in a strip
   across the top of the host's screen (Catch Up, Top Answers, Rare Find, Brain Ladder, More or
   Less, the party games), moving the mouse brings the room's controls down **over** the strip —
   they covered all but 24px of Pause timer at 1280px for as long as the mouse moved. The
   controls now rest beneath the strip. *Tests: `test/host-pause-mouse.test.js`,
   `scripts/host-pause-mouse-browser.mjs` (in CI; moves a real mouse and clicks).*
6. **Estimate step sizes off the phone's screen** (2181456). For a host's own 0–1,000,000,000
   estimate, the step chips (1…1m) sat in a sideways scroller with its scrollbar hidden: on
   320–390px phones 10k, 100k and 1m were off screen with nothing to show they existed. The chips
   now wrap onto a second row. So Close and Way Off are unchanged. *Test: the `estimatesteps`
   scenario in `scripts/live-layout-browser.mjs`.*

## Checked and found clean

- Scores: the TV's final ranking matched the server's in every game that lists one; phones agreed
  on the winner. Replay started game 2 with the same roster plus the late joiner, in every game.
- Reconnects: a phone offline for 3.5s showed its notice and came back to the right phase; a
  reloaded phone and a reloaded host both land on the live phase; the late joiner always lands in
  `waiting` (now with the right wording) and plays game 2.
- Quiz Race phone taps: probed directly — the answer button is not re-created or moved during the
  race, a tap at its point lands and the next question arrives. (The automated player's
  "tap timeout" findings were its own marker being wiped when a question advanced mid-click.)
- The quiz editor validates an empty answer natively, saves to the browser library, and the
  library reopens it. Lazy views (holding frame on a throttled connection, retry) pass their
  suite; no console errors anywhere except the fixed race-track one; the only 4xx seen were
  deliberate (double taps → 409, wrong room code → 404, second live stream per key → 409 by
  design with polling fallback).
- The score ceremony's large "hidden" content is its own staged reveal (cards clipped until their
  moment), not a defect.

## Judgement calls for the owner (not changed)

- **TV reading floor on browsing screens.** In-game text is raised to the sofa floor by
  `tv-legibility.js`, but the home screen and the lobby are not: at 1280×720 / 1920×1080 much of
  their text sits at 9–20px against the 16/24px floor (nav, tabs, carousel captions, lobby
  summary lines, "JOIN ON YOUR PHONE", Game Night panel). Raising them is a redesign of those
  screens, not a patch.
- **"Review N questions"** on the host finale is a 22–26px-tall summary (the phone version has a
  44px floor), and with long names or Board Race team cards the review box can be partly cut
  (17–84px at 1366×768 / 1440×900). Growing or hiding it changes the deliberately compact
  5 December finale layout.
- **Board Race finale** names the winning *team* in the headline while the right-hand list ranks
  *individuals* by quiz points — two orderings on one screen read oddly together.
- Top Answers' final score list is cut by ~11px at 720p even with three players; the order
  question's up/down arrows are 42×40px on the compact phone deck (44px is the usual floor);
  Board Race's "Space 5 · 0 pts before" line is 10.2px on phones (11px floor); the landscape
  phone home (844×390) needs a scroll to reach Join.

## Not reached

Fire TV user-agent behaviour beyond the existing `fire-tv` suite; sound on (audio) and voice
lines; After Hours (none of these games are in it); real phone hardware; multi-game playlists
beyond the `game-night` suite; the party, card and Marble games (the other worker's area).
