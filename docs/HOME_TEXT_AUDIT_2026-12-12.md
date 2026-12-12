# Home screen game text audit

**12 December 2026 · branch `claude/home-text-audit` from main `68539f7` · in branch only, not merged or deployed**

The owner asked for a look over all the text describing the games, as reached from the home screen and the lobby, to find anything wrong or broken. This pass checked that text against the current engines and `public/game-config.js`. The code was treated as the truth. No rules, scoring or engine behaviour changed.

## What was read

- **Catalogue and limits:** `public/game-config.js` (names, tile descriptions, topic descriptions, `playerRange`, `questionCounts`) and `released-games.js` (30 IDs, plus Marble Race on the shelf).
- **Home screen:** `public/index.html`, `public/home-launcher.js` (tiles, Full details, three-step guides, Marble entry), `public/game-carousel.js` (shelf box steps, voice note) and `public/lobby-picker.js` (lobby shelf, After Hours notes).
- **How to play:** `public/learning.js` (explainer summaries, practice walk-throughs), `public/guide-scripts.js` and `public/guide-show.js` (TV guide lines and scene labels), `public/narration-scripts.js` and `public/duo-intros.js` (spoken introductions), `public/game-media.js` and `public/outdated-recordings.js` (which films and takes are withdrawn), and the captions of every offered film (`public/videos/*.vtt`).
- **Settings and lobby:** `public/app.js` (setup dialog, scoring notes, team help), `public/play-controls.js` (round timers), `public/game-views.js` (lobby summary and grouping lines) and `public/quiz-twists.js` (classic Wheel and Dice steps).
- **Marble Race:** `public/marble-preview/index.html`, `room.html`, `guide.js`, `room-client.js`, `preview.js` and `courses.js`.
- **Engines used to check the numbers:** `party-games.js`, `social-games.js`, `sketch-sprint.js`, `spotlight-wheel.js`, `top-answers.js`, `rare-find.js`, `same-page.js`, `debate.js`, `shade-game.js`, `dont-look.js`, `catch-up.js`, `more-less.js`, `grid-gambit.js`, `brain-ladder.js`, `quiz-race.js`, `bank-game.js`, `relic-riot-game.js`, `colour-circuit-game.js`, `bloodmoon.js`, `fork-game.js`, `marble-room.js`, `public/quiz-twists.js`, `room-presence.js` and `server.js` (So Close/Way Off scoring and elimination, Knockout, Fork round count).

These checked out against the engines and were left alone: the Bank numbers (targets 20/30/40, last bank 15/25/35, one or two Jokers, Ace 1 and King 13), Relic Riot's (12 characters, 2–12 players, 24-card decks, 12 health, shield 5, hand 7, three plays, first-lap limit of 2, a floor of 6 at five or more players, reach of 2 at seven or more), Colour Circuit's (2–8 players, seven cards, 400-turn limit), Dice Rally's multipliers, the So Close and Way Off points, Rare Find's panel formula (the practice's 65 and 191 points are exact), the Floor Time margin (8–2 earns 6, 5–2 earns 3), the Sketch Sprint, Spotlight, Top Answers, Same Page, Shade, Grid Gambit, Punchline/Fill the Blank and Spot the Bluff points, the Bloodmoon roles and Warden rule, the Quiz Race powers (boost, nudge, shield, streaks), Don't Look!'s team split and the Hot Potato pass rules.

Marble Race's home, shelf, written guide, room and practice text describes the watch-only gravity race throughout. Its film and recorded guide stay withdrawn and are never offered.

## Browser walk-through

A local server (`PORT=32200`) with Chromium was used at three sizes:

- **Phone 390×844:** all 8 pages of tiles, and each of the 30 game tiles' Full details plus its spoken-introduction script.
- **Laptop 1366×768:** all 31 shelf entries, with Full details opened and closed for each game. The Marble Host game and Solo practice links both load.
- **TV 1280×720 (`?tv` with a Fire TV user agent):** the same as the laptop.

On top of that:

- Real rooms were created for every game to read the TV lobby summary, the setup dialog's scoring note and team help, and the phone lobby's How to play steps.
- Film buttons, Listen to intro and the Voice guide toggle were clicked on sample games.

Nothing on the home screen was cut off, scrolled sideways or threw a page error. Every Full details panel opened and closed. Every offered film opened, and every narrator button started. Every problem found was in the words themselves.

## Issues found and fixed

| Game | Where | What was wrong | Fix |
| --- | --- | --- | --- |
| Relic Riot, Colour Circuit | TV lobby summary (`game-views.js` `partySummary`) | Fell through to the default and read **"1 round"** | Relic: "Free-for-all (or Heroes v Monsters) · 2–12 players · twelve characters · private hands". Colour Circuit: "2–8 players · seven cards each · private hands · first empty hand wins" |
| Hot Potato | TV lobby summary | A 90-second potato read "One shared **1.5-minute** countdown" / "1.5 minutes each" | Whole minutes stay in minutes; anything else reads in seconds ("90-second countdown", "90 seconds each") |
| Hot Potato | Setup scoring note | Didn't say who takes part since the eligible-entrants fix (#233) | Adds "Only players here when the first potato starts take part." |
| Sketch Sprint | Setup scoring note | Shared the card/punchline note: "select cards or write punchlines privately, then **vote on the funniest entry**". Sketch has no cards, punchlines or votes | Its own note: five guesses each, 150/100/75 for guessers, 50 for the artist |
| Sketch Sprint | Setup team help | "guess from **everyone's** live drawings". Only the artist draws | "one draws on their phone, live on the TV, and everyone else guesses" |
| Spotlight Wheel | Setup scoring note | "Everyone takes **one** contestant turn", right beside a choice of one, two or three turns | "Everyone takes a contestant turn" |
| Bloodmoon, Catch Up, Shade, Don't Look! | Setup scoring note | Only the generic "Players use their phones to enter or vote" | A short accurate note for each: roles and vampire counts; sides, freeze and swap; clues, 3/2/1 scoring and the giver's cap of 9; teams and the three rounds |
| Catch Up, Don't Look! (and Bloodmoon, Brain Ladder, More or Less, So Close, Way Off, Spotlight, Top Answers, Shade, Floor Time, Hot Potato, Spot the Bluff) | Setup team help | "This game has a **shared vote or one-holder outcome**, so it currently plays individually." That was false for Catch Up (two sides) and Don't Look! (two teams at 4+), and meaningless for most of the rest | Catch Up and Don't Look! describe their automatic sides and teams, and Bloodmoon says the roles decide the sides. The rest read "Everyone plays for themselves in this game." |
| Board Race | Tile description, Full details step, setup note | "Roll 3D **dice**", "Roll the dice", "The dice set movement". Board Race rolls one die (`randomInt(1, 7)`), as its guide and narration say | "the 3D die", "Roll the die", "The die sets movement" |
| Brain Ladder | Tile description | "climb **ten** levels", but the ladder is 5, 7 or 10 levels | "climb up to ten levels" |
| Way Off | Tile description, Full details step | Said one guess goes out each round. In a big room the engine removes up to a quarter at once, as the TV guide already says | Adds "several in a big room" / "in a big room, several go at once" |
| Top Answers | Full details / phone step 3 | "20 points per vote for **your choice**" could be read as your own favourite. The engine scores the prediction | "per vote for the answer you predicted" |
| Bloodmoon | How to play explainer summary | The only summary paragraph was about the optional Night Cipher, so the game itself went unexplained | A two-sentence description of the roles comes first; the Night Cipher text is kept |
| All quiz topics | Topic descriptions (`categories`) | American "Movies", and Oxford commas in 11 descriptions, against the project's British style and the other topics | "Films, music, TV and pop culture."; Oxford commas removed |
| Home screen | `public/index.html` tab counts | Before the script runs, the tabs read "Games **17**" and "Quiz topics **17**" | Now 31 and 26, matching what the script writes. A test keeps them in step |
| Classic Quiz (TV guide) | `guide-show.js` "order" scene | The put-in-order scene had a TV banner reading "True or false?" | "Put in order" |
| Knockout, Bloodmoon, Quiz Race | Shelf voice note | Said "Hosted by Max and Poppy" for intros that also feature Baz and Clive, Count Vesper or Vince | Names the real cast with the same `castNames` helper as Full details |

## Engine and text disagreements not changed

| Game | Text | Engine / config | Why it was left |
| --- | --- | --- | --- |
| Classic Quiz | Recorded intro: "the faster you get it right, the more you score" | A speed bonus applies only with the answer timer on (the default) | The words are in an ElevenLabs recording with caption timings; changing them would desync the captions. True under the default setup. Re-record if wanted |
| Spot the Bluff | Recorded TV guide and film: "the room talks it over" | Discussion is a setting; the default is "Vote straight away" | Recorded words. True when Discuss is chosen |
| Shade | Recorded TV guide and film: the clue-giver "scores a point for every guess on the target or right beside it" | Capped at 9 a round (`SHADE_GIVER_CAP`) | Recorded words. The Full details step and the new settings note both give the cap |
| Way Off, Knockout | "Anyone who did not guess is out" | A phone away for the whole round is forgiven once per game (`spendFreeMiss`) | A recovery edge case. The rule is shown on screen when it happens |
| Catch Up, Don't Look!, Floor Time | "sixty seconds" in steps, guides and narration | The default. The host can set 15–180 seconds or turn the timer off, and the lobby shows the actual value | Describes the default. Recorded lines can't change |
| Classic Quiz, Knockout, Board Race | Tiles show "1+ players" | `minimumPlayers` is 1. Knockout's "last one standing" assumes rivals | Config, not text. Change `minimumPlayers` only if the owner wants a two-player minimum |
| Spin the Wheel | Recorded intro: "we spin for a brand new category" | The twist wheel picks a topic and a twist | Already reviewed in `outdated-recordings.js` as still true. The guide and film are muted until re-recorded |

## Left for the owner

- **Re-recording, if wanted:** the Classic intro (speed), Spot the Bluff guide and film (discussion is optional) and Shade guide (the giver's cap). The withdrawn Marble, Relic Riot, Spin the Wheel and Dice Rally films and takes are unchanged and still withdrawn.
- **A config call, not a text fix:** whether Knockout and Classic Quiz should keep a one-player minimum.

## Verification

- **New test:** `test/home-text-audit.test.js` (8 tests). It covers:
  - no boosts, jumps, pedals, gates or charges in Marble player text, and the film stays withdrawn
  - static home tab counts match the catalogue
  - every written "N–M players" range matches `playerRange`
  - the card-table lobby lines
  - Hot Potato clocks in seconds
  - each setup note and team help belongs to its own game
  - British topic spelling and Board Race's single die
- **Browser suites run against the branch:** launcher, carousel-info, tv-home-remote, host-lobby-fit, game-guide, tv-browse-legibility, lobby-picker, marble-guide, site-guide, play-controls, big-group-tips, phone-captain and card-table. All passed.
- **Full `npm test`** (Node 22, run without the inherited `NODE_OPTIONS`): **1,742 tests, all passed**. That is 1,735 before this branch, plus 7 new.
- This was browser emulation, not a physical-device test.
