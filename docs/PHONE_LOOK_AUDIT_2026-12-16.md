# Phone look audit, 16 December 2026

Owner direction (16 December 2026): "We need to improve the look of the phone to make sure everything on the
phone, all the images, all the pictures, all the buttons and everything like that match the same quality as they
do on the main screen."

This is phase 1: an audit of every released game's phone against its TV, then a first batch of fixes. Status:
**reviewed and built on the local branch `claude/phone-look-1` only. Not pushed, not merged, not deployed, and
not checked on a real phone.**

## Method

- Base: `origin/main` at b5d63cc. Local server on port 34700. Chromium in headless mode, reduced motion.
- Party and card games (21): `scripts/screen-phases-party-browser.mjs --no-motion`. This plays every phase on
  phones at 320×568, 568×320, 390×844 and 844×390, a 1024×768 touch tablet, and TVs at 1280×720 and 1920×1080.
- Question games (9): `scripts/screen-phases-browser.mjs`. Same sizes.
- Marble Race: `scripts/marble-room-browser.mjs --flat`, run once at each phone size. It now takes a
  `PHONE_SIZE` setting (default 390x844, which is unchanged).
- Shared phone screens: a new script, `scripts/phone-look-browser.mjs`. It captures the TV home and lobby, then
  on phones at 320×568, 390×844 and 844×390: the phone home, the join pop-up, a wrong code, the lobby (as a player
  and as the captain), reconnecting, the captain's Settings and the captain's game picker. It fails on:
  - a sideways scroll;
  - a control past the screen's edge or cut off by a clipping panel;
  - a target under 44px;
  - a must-reach control (Start, Ready, the picker's ‹ › and Choose, or the name field being typed in) that is
    off screen or covered.
- Each sheet shows the **before** state (main). Each row is one screen: the TV at 1280×720, then the phone at
  320×568, 390×844 and 844×390.
- Score: 1 to 5 for how closely the phone matches its TV in finish and identity. A 5 means the phone looks like
  the same show as the TV; a 1 means it is broken or generic. A score in **bold** changed in this batch.

## Per game

### Party and card games

**Fork in the Tracks** (`tracks`): **4**. [Sheet](phone-look-2026-12-16/tracks.jpg)
- The phone carries the railway identity well.
- On a phone held sideways, the reveal scrolls.

**Party Cards** (`cards`): **4**. [Sheet](phone-look-2026-12-16/cards.jpg)
- At 320px the hand tiles are cramped. Otherwise the phone is on-brand.

**Punchline Party** (`punchline`): **4**. [Sheet](phone-look-2026-12-16/punchline.jpg)
- The writing and voting phones match the stage.
- Waiting screens are plain.

**Spot the Bluff** (`bluff`): **4**. [Sheet](phone-look-2026-12-16/bluff.jpg)
- On the 1024 tablet, the captain's "Discuss the replies" and "Open the vote" were 43px tall (fixed).

**Bloodmoon** (`bloodmoon`): **3**. [Sheet](phone-look-2026-12-16/bloodmoon.jpg)
- "I'm ready" was a small chip in the corner (fixed: a full-width button).
- About half the deal and night screens are empty.
- The TV's village art is only a faint backdrop on the phone.

**Hot Potato** (`potato`): **4**. [Sheet](phone-look-2026-12-16/potato.jpg)
- Held sideways, the captain's Pause takes a whole row and pushes answers C and D below the fold.

**Same Page** (`samepage`): 3 → **4**. [Sheet](phone-look-2026-12-16/samepage.jpg)
- At 320px the final standings ran past the card and cut off names and points (broken; fixed).

**Don't Look!** (`dontlook`): **3**. [Sheet](phone-look-2026-12-16/dontlook.jpg)
- Correct and Pass are small on the clue phone.
- The waiting screens are nearly empty.

**Shade** (`shade`): **4**. [Sheet](phone-look-2026-12-16/shade.jpg)
- The board and swatches match the TV.
- The clue-giver's waiting screen is plain.

**Sketch Sprint** (`sketch`): **2**. [Sheet](phone-look-2026-12-16/sketch.jpg)
- The phone is plain off-white, while the TV has a rich studio desk.
- At 390×844 the artist's canvas is small, with half the screen empty.
- The brush-size words (Fine, Medium, Thick) are tiny.
- Held sideways, the round label was 10px (fixed: 11px).
- The live canvas itself was deliberately left alone.

**Debate Club** (`debate`): **4**. [Sheet](phone-look-2026-12-16/debate.jpg)
- The two sides read well. The results screen is busy at 320px.

**Top Answers** (`topanswers`): **4**. [Sheet](phone-look-2026-12-16/topanswers.jpg)
- At 320px the final scores were in the same overflowing list as Same Page (fixed).

**Rare Answers** (`rare`): **3**. [Sheet](phone-look-2026-12-16/rare.jpg)
- At 390×844 the small content floats in a large empty panel.
- The phone finale shows your own finish but not the winner.

**More or Less** (`moreless`): 2 → **3**. [Sheet](phone-look-2026-12-16/moreless.jpg)
- At 320px the header broke into three lines ("MORE OR / LESS · / POINTS") (fixed).
- A locked pick was barely marked (fixed: a "Your pick" label, a gold ring, and the other option dims).
- The phone finale has no winner.

**Grid Gambit** (`gridgambit`): **3**. [Sheet](phone-look-2026-12-16/gridgambit.jpg)
- At 390×844 there is an empty arch band.
- The topic rows are small.
- The phone finale has no winner.

**Brain Ladder** (`brain`): 3 → **4**. [Sheet](phone-look-2026-12-16/brain.jpg)
- At 320×568 the final standings cut off the points (broken; fixed).
- Two-column answers split a word mid-way ("Novembe/r"). This is now mitigated: a size smaller, and a word
  breaks only if it cannot fit at all. A single word wider than the key, such as "Photosynthesis", still breaks.

**Catch Up** (`catchup`): **3**. [Sheet](phone-look-2026-12-16/catchup.jpg)
- The phone has no jersey art.
- On the ready screen at 320px, the captain's Start is below the fold.

**Spotlight Wheel** (`spotlight`): **4**. [Sheet](phone-look-2026-12-16/spotlight.jpg)
- At 320px the finale points were cut off (fixed).
- On the 1024 tablet, the expert spin and reveal buttons were 42px tall (fixed).

**Bank** (`bank`): **3**. [Sheet](phone-look-2026-12-16/bank.jpg)
- On a tall phone the held card was a 76px thumbnail beside the TV's big vault card (improved: 112px on phones
  700px or taller).
- The watching screen's lower half is empty.

**Relic Riot** (`relicriot`): 2 → **3**. [Sheet](phone-look-2026-12-16/relicriot.jpg)
- Held sideways, the character picker broke names a letter or two per line ("Lum/a Ree/d") (broken; fixed).
- The hand cards were plain boxes (fixed: framed cards that light up when playable).
- At 390×844 the lower third is empty.

**Colour Circuit** (`colourcircuit`): **3**. [Sheet](phone-look-2026-12-16/colourcircuit.jpg)
- At 320×568 the second row of the hand is partly hidden.
- On the 1024 tablet, the card-table labels were 10px (fixed).

### Question games

**Classic Quiz** (`classic`): **4**. [Sheet](phone-look-2026-12-16/classic.jpg)
- The A to D pads match the TV.
- Held sideways, C and D sit low on the screen.

**Spin the Wheel** (`wheel`): **4**. [Sheet](phone-look-2026-12-16/wheel.jpg)
- The circus identity carries over.
- Held sideways, C and D are below the fold.

**Board Race** (`board`): **4**. [Sheet](phone-look-2026-12-16/board.jpg)
- At 320px the title wraps beside the timer.

**Dice Rally** (`dice`): **4**. [Sheet](phone-look-2026-12-16/dice.jpg)
- Deco identity and dice readout both show.
- Held sideways, C and D are below the fold.

**Knockout** (`knockout`): **4**. [Sheet](phone-look-2026-12-16/knockout.jpg)
- The boxing-ring frame and hearts match the TV.
- At 390×844 the pads are small.

**Quiz Race** (`quizrace`): **4**. [Sheet](phone-look-2026-12-16/quizrace.jpg)
- The neon cockpit matches the TV.
- At 390×844 the replay ("Watch the TV") screen is almost empty.

**Team Showdown** (`showdown`): 3 → **4**. [Sheet](phone-look-2026-12-16/showdown.jpg)
- At 320px and 390px the title in the bar broke mid-word ("SHOWDO/WN") (broken; fixed).

**So Close** (`soclose`): **3**. [Sheet](phone-look-2026-12-16/soclose.jpg)
- At 390×844 the ruler is small, with a big empty middle.
- The waiting screens are almost empty.

**Way Off** (`wayoff`): **3**. [Sheet](phone-look-2026-12-16/wayoff.jpg)
- The phone shows "Waiting for the actual answer" alone in a dark panel, while the TV has a full live board.
- Held sideways, the reveal is cramped.

### Marble Race and the shared screens

**Marble Race** (separate page): **4**. [Sheet](phone-look-2026-12-16/marble.jpg). The 844×390 column
comes from the after run, because the run on main stopped at the picker. The Marble page itself is unchanged.
- The pick, flat race and final phones match the TV's Variation B colours.
- Held sideways, the captain's game picker (reached from the rematch) could not be used (broken; fixed). This
  is the shared picker; see gap 1 below.

**Shared screens**: [sheet](phone-look-2026-12-16/shared-screens.jpg) (TV home and lobbies, then the phone
home, join, wrong code, lobby, captain lobby, settings and reconnect)
- The home, the join ticket and the lobby use the same dark-blue brand as the TV.
- At 320px the lobby had none of the game's art.
- Several targets were under 44px.
- The landscape captain lobby hid Start.

## Ranked gaps

Highest first. "Shared" causes affect many games at once; "per game" causes affect one.

### Shared

1. **The captain's game picker, held sideways (broken, fixed).** The shelf filled the screen. Previous, Next and
   Choose this game sat underneath it, out of reach, in every room. Main fails
   `marble-room-browser.mjs --flat` at 844×390 for this reason.
2. **Final standings at 320px (broken, fixed).** In five games the standings list grew to fit the longest name,
   so names and points were cut off at the card's edge.
3. **The game's name in the phone bar broke inside a word (broken, fixed).** "SHOWDO/WN". Names now break only
   between words.
4. **Join pop-up: the name being typed sat behind the sticky Join button (fixed).** This happened at 320×568 and
   when held sideways.
5. **1024×768 touch tablet: 363 findings (fixed).** The bar's Report/Safety and Home buttons were 39px tall, small
   buttons were 42–43px, and card-table labels were 10px.
6. **Captain lobby held sideways (fixed).** Start was below the fold.
7. **Join and Settings targets (fixed).** These were 28–42px tall: the selfie option, the privacy link, the scan
   and join buttons, and the settings dropdowns.
8. **No game art in the 320px lobby (fixed).** The thumbnail now shows at 320px too.
9. **Phone finales show your finish but not the winner (not fixed).** Seen in Rare Answers, More or Less and Grid
   Gambit. Fixing this needs view changes, not only CSS.
10. **Waiting and watching screens at 390×844 leave half the screen empty (not fixed).** Seen in Bank, Bloodmoon,
    Way Off, So Close, Don't Look!, the Quiz Race replay and Relic Riot.
11. **Held sideways, answers fall below the fold (not fixed).** C and D in the question games, and the answers in
    Hot Potato under the captain's Pause.
12. **At 320px the settings dropdown text is cut short (not fixed).** For example, "20 second:".
13. Captain controls use one dark-and-gold style in every game. This is deliberate, so nobody mistakes them for
    their own move, and it is left as it is.

### Per game

1. Relic Riot: names broke letter by letter in the landscape picker (broken, fixed). The hand cards were plain
   boxes (fixed).
2. More or Less: the header took three lines and the locked pick was unmarked (fixed).
3. Sketch Sprint: a plain phone beside a rich TV desk, a small artist canvas at 390×844, and tiny brush words
   (not fixed). The landscape label was 10px (fixed).
4. Brain Ladder: answer words split mid-way at 320px (mitigated).
5. Bloodmoon: "I'm ready" was a small chip (fixed). The screen is largely empty and the village art is faint
   (not fixed).
6. Bank: the held card was a thumbnail (improved on tall phones).
7. Catch Up: no jersey art, and Start is below the fold at 320px (not fixed).
8. Colour Circuit: the second row of the hand is partly hidden at 320px (not fixed).
9. Grid Gambit: an empty arch band and small topic rows (not fixed).
10. So Close: the ruler is small at 390×844 (not fixed).
11. Board Race: the title wraps beside the timer at 320px (not fixed).
12. Way Off and So Close (TV only, outside this audit): the live guesses are 22px at 1920×1080, under the 24px
    floor. This also happens on main and depends on the guesses.

## First batch: before and after

Every change below is CSS only. No rules, scores, server state, API, SSE, private data, drafts, focus handling
or live canvases changed. No assets were added, and no new modules load on the home screen.

| Fix | Files | Before / after |
| --- | --- | --- |
| Captain's game picker held sideways: shelf on the left, name and controls on the right | `public/game-carousel.css` | [ba-picker-landscape.jpg](phone-look-2026-12-16/ba-picker-landscape.jpg) (the before picture is main, 844×390) |
| Final standings keep names and points inside the card | `public/phone-simple.css` | [ba-finale-standings-320.jpg](phone-look-2026-12-16/ba-finale-standings-320.jpg) (Brain Ladder, Same Page, Spotlight at 320×568) |
| Team Showdown's name in the bar is whole | `public/phone-simple.css` | [ba-showdown-title.jpg](phone-look-2026-12-16/ba-showdown-title.jpg) (320×568, 390×844) |
| Join: the name field clears the sticky button, all targets at least 44px, 320px lobby art | `public/phone-simple.css` | [ba-join-and-lobby.jpg](phone-look-2026-12-16/ba-join-and-lobby.jpg) (320×568, 390×844) |
| Captain lobby held sideways: two columns, with Start on screen | `public/phone-simple.css` | [ba-captain-lobby-landscape.jpg](phone-look-2026-12-16/ba-captain-lobby-landscape.jpg) |
| Touch tablet: 44px bar and small buttons, 11px labels | `public/phone-simple.css` | Checked by the harness: 363 findings on main, 0 after |
| More or Less: kicker on one line, "Your pick" label and ring, the other option dims, tiles press down | `public/more-less.css` | [ba-moreless.jpg](phone-look-2026-12-16/ba-moreless.jpg) (320×568, 390×844) |
| Relic Riot: landscape picker stacks the portrait over the name | `public/relic-riot.css` | [ba-relicriot-picker-landscape.jpg](phone-look-2026-12-16/ba-relicriot-picker-landscape.jpg) |
| Relic Riot: framed hand cards that light up when playable | `public/relic-riot.css` | [ba-relicriot-hand.jpg](phone-look-2026-12-16/ba-relicriot-hand.jpg) (320×568, 390×844) |
| Bloodmoon: full-width "I'm ready" | `public/bloodmoon.css` | [ba-bloodmoon.jpg](phone-look-2026-12-16/ba-bloodmoon.jpg) (320×568, 390×844) |
| Bank: a bigger held card on tall phones | `public/bank.css` | [ba-bank.jpg](phone-look-2026-12-16/ba-bank.jpg) (320×568 unchanged, 390×844) |
| Brain Ladder: answer keys break between words at 320×568 | `public/brain-ladder.css` | Checked with a small test page (the questions are random, so the harness rarely shows it) |
| Sketch Sprint: the landscape round label is 11px | `public/sketch-sprint.css` | Checked by the harness |

Automated checks:
- `test/phone-look-2026-12-16.test.js` pins the CSS each fix depends on.
- `scripts/phone-look-browser.mjs` checks the shared screens, including the landscape picker and the focused name
  field.
- `scripts/marble-room-browser.mjs` takes `PHONE_SIZE`, so the shared-picker step can run sideways.

## Checks run on the branch

| Check | Result |
| --- | --- |
| `npm test` | 1,848 tests, 1,848 pass |
| `scripts/screen-phases-party-browser.mjs --no-motion` (all 21 games) | Pass: 230 screens, 0 problems. Main had 363, almost all on the tablet |
| `scripts/screen-phases-browser.mjs` (9 question games) | Every phone and tablet screen passes. The only finding left is the TV live-guess text at 1920×1080 (gap 12), which also fails on main |
| `scripts/phone-look-browser.mjs` | Pass at 320×568, 390×844 and 844×390 |
| `scripts/marble-room-browser.mjs --flat` with `PHONE_SIZE` set to 320x568, 390x844 and 844x390 | All three pass. On main, 844x390 fails at the captain's picker |

## Not done in this batch

- Gaps 9 to 12 in the shared list. Each needs view logic or a layout decision per game.
- Sketch Sprint's phone desk, Catch Up's jersey art, Bloodmoon's village art on the phone, and Grid Gambit's and
  So Close's empty space.

## Not verified

- Real phones, iOS Safari, Android Chrome and the installed-app mode. Every check here ran in headless Chromium
  with phone sizes and touch emulation.
- On-screen keyboards. The focused-field check uses `focus()` and does not open a keyboard.
- Brain Ladder's mid-word break in a live game. It was only checked with a test page.

## Second batch, 16 December 2026 (evening)

Status: **built and tested on the local branch `claude/phone-look-2` only. Not pushed, not merged, not
deployed, and not checked on a real phone.** It is based on `main` at 2cd8710. The batch 1 record above is
unchanged; its "not fixed" notes for gaps 9 to 12 and the per-game items are answered here.

No rule, score, timer, room state, API, SSE or server view changed, and no field was added to any state. A phone
shows only what its own state already holds:
- the finish: the public top ten (ranked by the server) that every phone already receives;
- So Close and Way Off: the phone's own locked guess (`state.selection`).

Waiting art is a picture only. It is the game's own cover (the same picture as its tile on the TV). It carries no
player data, takes no layout space, sits behind the words, cannot be tapped (`pointer-events: none`) and does not
move. High-contrast (forced colours) mode keeps the plain screen. No home-screen modules were added
(`test/lazy-game-views.test.js` passes).

### What was fixed

| Fix | Files | Before / after |
| --- | --- | --- |
| Gap 9. Phone finales name the winner above "Your finish": Rare Answers, More or Less, Floor Time, Punchline Party, Fill the Blank and Grid Gambit. Quiz Race tells a phone that did not win who did. Hot Potato still names the player caught, not a winner, as before | `public/party-finale.js` (opt-in `winner` flag), `rare-find-view.js`, `more-less-view.js`, `debate-view.js`, `party-views.js`, `grid-gambit-view.js`, `quiz-race-view.js`, `rare-find.css`, `quiz-race.css` | [ba-finales-390.jpg](phone-look-2026-12-16-batch-2/ba-finales-390.jpg) |
| Gap 10. Waiting screens on tall phones show the game's own art: Bank (watching), Grid Gambit (another player's turn), Don't Look! (the team describing), Rare Answers (answer locked), Catch Up (the other side's leg), So Close and Way Off (waiting for the answer) | `public/phone-simple.css` | [ba-waiting-390.jpg](phone-look-2026-12-16-batch-2/ba-waiting-390.jpg) |
| So Close and Way Off: a waiting phone shows its own locked guess, and the ruler shows up to nine rows on a tall phone | `public/so-close-view.js`, `public/so-close.css`, `public/phone-simple.css` | Unit test; harness |
| Gap 11. Held sideways: the Spin the Wheel and Dice Rally twist is one line; Hot Potato's holder sees all four answers, two by two; the captain's Pause sits in the top bar instead of taking a row | `public/phone-simple.css` | [ba-potato-sideways.jpg](phone-look-2026-12-16-batch-2/ba-potato-sideways.jpg) |
| Gap 12. Settings dropdowns take the full width below 360px ("20 second:" is now "20 seconds") | `public/phone-simple.css` | [ba-settings-320.jpg](phone-look-2026-12-16-batch-2/ba-settings-320.jpg) |
| Sketch Sprint: the paper lies on the TV's studio desk; the sheet ends where its content ends; bigger inks and brush buttons from 360px | `public/sketch-sprint.css` | [ba-sketch-390.jpg](phone-look-2026-12-16-batch-2/ba-sketch-390.jpg) |
| Catch Up: line-ups wear the TV's shirts; on a short phone the captain's Start comes before the line-ups | `public/catch-up.css` | [ba-catchup-320.jpg](phone-look-2026-12-16-batch-2/ba-catchup-320.jpg) |
| Colour Circuit: two whole rows of the hand at 320×568 | `public/card-table.css` | [ba-colourcircuit-320.jpg](phone-look-2026-12-16-batch-2/ba-colourcircuit-320.jpg) |
| Grid Gambit: bigger topic rows on tall phones; the show's picture fills the empty arch | `public/grid-gambit.css`, `public/phone-simple.css` | [ba-waiting-390.jpg](phone-look-2026-12-16-batch-2/ba-waiting-390.jpg) |
| Board Race: the name stays on one line beside the timer at 320px | `public/phone-simple.css` | Harness |
| TV only: live guesses in So Close and Way Off are 24.8px at 1920×1080 (were 22px) and 16.6px at 1280×720 | `public/so-close.css` | Question harness |

Found and fixed while checking: the moved Hot Potato Pause was first drawn behind the top bar, where nobody
could see or tap it (the harness cannot see a covered control, so a unit test now pins its stacking). Practice
potatoes keep their note and End button in their own row.

### New scores

A score in **bold** changed in this batch.

| Game | Batch 1 | Batch 2 | Why |
| --- | --- | --- | --- |
| Sketch Sprint | 2 | **3** | Studio desk and readable tools. The artist's canvas is still small at 390×844 |
| Rare Answers | 3 | **4** | Winner on the finale; art on the locked-answer screen |
| More or Less | 3 | **4** | Winner on the finale |
| Grid Gambit | 3 | **4** | Winner, arch art, bigger topics |
| Catch Up | 3 | **4** | Shirts, Start on screen, art while watching |
| Colour Circuit | 3 | **4** | Whole hand at 320px |
| Bank | 3 | **4** | The vault fills the watching screen |
| So Close | 3 | **4** | Bigger ruler, own guess and art while waiting |
| Way Off | 3 | 3 | Own guess and art while waiting; sideways reveal still cramped |
| Don't Look! | 3 | 3 | Art while the team describes; Correct and Pass still small |
| Hot Potato, Spin the Wheel, Dice Rally, Board Race, Quiz Race, Punchline Party, Party Cards, Debate Club | 4 | 4 | Fixed items above; no change of grade |

### Automated checks

- `test/phone-look-2-2026-12-16.test.js`: 12 tests. They pin each view change (winner banner, Quiz Race winner
  line, So Close own guess), the privacy limits (no other guess, no answer, TV unchanged, names escaped) and the
  CSS for each fix.
- `test/party-finales.test.js`: the Punchline Party test now expects the phone to name the winner (it used to
  expect the opposite); the full podium is still TV only.
- `scripts/phone-look-browser.mjs`: a new check fails when a dropdown cuts its chosen option's words short. It
  fails on `main` ("Time per question: 20 seconds" at 320×568) and passes on this branch. The script is still
  run by hand; it is not in the CI workflow.

### Checks run on the branch

| Check | Result |
| --- | --- |
| `npm test` | 1,872 tests, 1,872 pass, 0 fail |
| `scripts/screen-phases-party-browser.mjs --no-motion` (all 23 games) | 228 screens, 16 accepted findings, 0 layout problems. Bank did not finish its game in 2 of 4 runs ("did not finish"); the harness plays Bank through the API with a random deck and a 500-step limit, so screen styles cannot affect it. A Bank-only rerun passed |
| `scripts/screen-phases-browser.mjs` (9 question games) | Pass, 6 accepted findings. On `main` it failed on the live-guess text (fixed here) and on Dice Rally's vote share at 1920×1080 (20.6px); the Dice finding depends on the votes and did not appear in this run |
| `scripts/phone-look-browser.mjs` | Pass at 320×568, 390×844 and 844×390 (with the new dropdown check) |

### Still open

- Bloodmoon: waiting art was left out because the private role brief can open on the same screen; the village
  art is still faint.
- Sketch Sprint: the artist's canvas is not bigger at 390×844 (the live canvas was left alone).
- Don't Look!: Correct and Pass are small on the clue phone.
- Relic Riot: the lower third at 390×844 is empty.
- Punchline Party and Shade: the waiting screens are plain.
- Quiz Race: the replay ("Watch the TV") screen is still nearly empty. Art there landed over the text, so it was
  taken out.
- Grid Gambit: the reveal screen on another player's phone is half empty.
- Way Off: the sideways reveal is cramped.
- TV: Dice Rally's vote share is 20.6px at 1920×1080 (seen on `main`; not touched).

### Not checked

- Real phones, iOS Safari, Android Chrome and the installed-app mode. Every check ran in headless Chromium with
  phone sizes and touch emulation.
- Screen readers. The banner reuses the TV's existing markup (`role="note"`); the waiting art is a CSS picture
  with no text.

## Third batch, 17 December 2026

Branch `claude/phone-look-3`, from `main` at b163963. Not pushed, merged or deployed.

This batch works through the second batch's "Still open" list. It is mostly CSS, with four small view changes.
No rule, score, timer, room state, API, SSE or server view changed, and no field was added to any state. Each new
thing a phone shows comes from that phone's own state:

- Relic Riot: each card's words, from the phone's own hand (the same text was already in each card's
  `aria-label`);
- Shade: the phone's own guesses (`party.mine`), now with a colour chip each;
- Grid Gambit: the question, on the reveal only, when the server has already made it public to every phone (the
  TV shows it too). While the question is live, another phone still does not receive it;
- Punchline Party and Party Cards: a status card for the phone's own "Entry locked in".

All waiting art uses pictures the phone already has: the phone's own small picture (`--hand-scene`,
`/live-art/phone/<mode>.webp`) or the game's cover (`--id-cover`). It never fetches the TV's full-size background
(`scripts/tv-all-modes.mjs` checks this and passes). The art is in the flow of the page, never laid on top, so it
cannot cover words or controls. It cannot be tapped, it does not move, and high-contrast (forced colours) mode
keeps the plain screen.

### What was fixed

Each picture shows before (top row) and after (bottom row) at 320×568, 390×844 and 844×390, and at 568×320 where
that size was the problem.

| Fix | Files | Before / after |
| --- | --- | --- |
| Don't Look!: Correct and Pass on the clue phone are never under 56px. They take the full width upright, and on a tall phone they fill the empty lower half (Correct 160px, Pass 110px at 390×844). Held sideways, the word sits beside the two keys, so both keys are on screen at 568×320 (before, they fell below the fold). The guesser's phone is unchanged | `public/dont-look.css` | [dont-look-clue-phone.jpg](phone-look-2026-12-17-batch-3/dont-look-clue-phone.jpg) |
| Relic Riot: on a tall phone, health and shield are a two-chip strip, and the hand cards are bigger. With four cards or fewer, each card also shows its words, so the lower third is no longer empty | `public/relic-riot-view.js`, `public/relic-riot.css` | [relic-riot-hand.jpg](phone-look-2026-12-17-batch-3/relic-riot-hand.jpg) |
| Punchline Party (and Party Cards): "Entry locked in." is a clear status card, in the same style as "Vote locked in", saying what to do next | `public/party-views.js` | [punchline-entry-locked.jpg](phone-look-2026-12-17-batch-3/punchline-entry-locked.jpg) |
| Shade: "Guess placed" shows the phone's own guesses as colour chips. On a tall phone, the gallery picture sits framed below them; the panel drops its faded copy of the same picture | `public/shade-view.js`, `public/shade.css` | [shade-guess-placed.jpg](phone-look-2026-12-17-batch-3/shade-guess-placed.jpg) |
| Grid Gambit: on another player's phone, the reveal shows the question above the correct answer (tall phones), and the game's cover stands in the empty arch | `public/grid-gambit-view.js`, `public/grid-gambit.css` | [grid-gambit-reveal-other-phone.jpg](phone-look-2026-12-17-batch-3/grid-gambit-reveal-other-phone.jpg) |
| Way Off: held sideways, the final result is two columns: who is out on the left, the actual answer and the phone's own result on the right. At 568×320 the result and the source link are now on screen | `public/so-close.css` | [way-off-sideways-reveal.jpg](phone-look-2026-12-17-batch-3/way-off-sideways-reveal.jpg) |
| Quiz Race: the replay ("Watch the TV") screen shows the track picture between the words and the phone's own finish. It is in the flow of the card, so it cannot land on the text (the second batch's attempt did) | `public/quiz-race.css` | [quiz-race-replay.jpg](phone-look-2026-12-17-batch-3/quiz-race-replay.jpg) |
| Bloodmoon: upright, the village picture is clearly visible at the foot of every screen, and at full strength on a waiting screen (nothing to pick, no brief or cipher open). It is the panel's own background, not a layer, so it cannot cover or crowd the private brief. The day phases keep their warmer colour | `public/bloodmoon.css` | [bloodmoon-village.jpg](phone-look-2026-12-17-batch-3/bloodmoon-village.jpg) |
| Sketch Sprint: on a tall phone, the artist's canvas is about 10% wider and taller (318×213 → 348×234 at 390×844; 288×193 → 318×214 at 360×740). Only the side padding and the paper border shrink. The canvas is still 1000×680 with the same shape | `public/sketch-sprint.css` | [sketch-artist-canvas.jpg](phone-look-2026-12-17-batch-3/sketch-artist-canvas.jpg) |
| TV only: the vote share on a multiple-choice reveal keeps the TV floor when a long question steps its answers down: 24.0px at 1920×1080 (was 20.6px) and 16.0px at 1280×720. It was seen in Dice Rally, and on this branch's first run in Knockout too: the cause is shared, so the rule covers every multiple-choice reveal on the TV. `max()` only raises text that was under the floor, so an ordinary question, already at the floor, does not change | `public/tv-immersive.css` | [dice-tv-vote-share-1920.jpg](phone-look-2026-12-17-batch-3/dice-tv-vote-share-1920.jpg) |

Sketch Sprint, checked before and after with a real touch drag in the browser (from 20%,30% to 80%,70% of the
canvas, at 390×844, 320×568, 844×390 and 360×740): the stroke sent to the server starts at about (200, 300) and
ends at about (800, 700) on the 1000×680 drawing, the same as before, so the line lands under the finger and other
phones and the TV receive the same points. `pointAt` in `public/sketch-canvas.js` scales by the canvas's own
on-screen box, so a CSS size change cannot move a stroke.

Vote share: the two pictures are Dice Rally and show different questions. The before picture is the second batch's failing run (a
long question, 20.6px). The after value was measured on the TV at 1920×1080 and 1280×720 with the question card
forced to each fit step (`data-fit` 1, 3 and 6): the share stayed at 24.0px and 16.0px.

### New scores

A score in **bold** changed in this batch.

| Game | Batch 2 | Batch 3 | Why |
| --- | --- | --- | --- |
| Don't Look! | 3 | **4** | Big Correct and Pass; both keys on screen held sideways |
| Relic Riot | 3 | **4** | Health and shield strip, bigger cards with their words |
| Way Off | 3 | **4** | The sideways result fits, source link included |
| Grid Gambit | 4 | 4 | The other phone's reveal is full |
| Quiz Race | 4 | 4 | The replay has the track picture |
| Punchline Party, Shade | 4 | 4 | Clear status; Shade's own guesses in colour, with art |
| Bloodmoon | 3 | 3 | The village is clearly visible, but the deal and night screens still have an empty middle |
| Sketch Sprint | 3 | 3 | The canvas is bigger upright. Held sideways (844×390) the canvas is stretched: 314×138, a 2.28 ratio for a 1.47 drawing. This is the same on `main` |
| Dice Rally, Knockout (TV) | 4 | 4 | Vote share at the TV floor |

### Automated checks

- `test/phone-look-3-2026-12-17.test.js`: 11 tests. They pin each view change and the CSS each fix depends on, and
  the privacy limits. The Don't Look! guesser never gets the word or the keys. Relic Riot shows each phone only its
  own hand's words, and the TV gets none. Shade shows only the phone's own guesses. Grid Gambit gives another phone
  the question only at the reveal. The TV is unchanged in each game. No third-batch art fetches a picture by URL,
  so the TV's full-size backgrounds stay off phones. The one TV rule is the vote-share floor, and it applies to the
  TV only.

### Checks run on the branch

All were run against a local server on this branch, in headless Chromium.

| Check | Result |
| --- | --- |
| `npm test` | 2,147 tests, 2,147 pass, 0 fail |
| `scripts/phone-look-browser.mjs` | Pass at 320×568, 390×844 and 844×390 |
| `scripts/screen-phases-party-browser.mjs --no-motion` (all 23 games) | Pass: 227 screens, 16 accepted findings, 0 layout problems. One earlier full run flagged Don't Look!'s TV "Stop the clock" as off-screen at 1280×720. That TV screen is unchanged by this batch (every Don't Look! rule here is phone-only), the same finding appeared once on `main` in this batch's own before-capture, and two Don't Look!-only reruns and the final full run passed. It is intermittent and predates this batch |
| `scripts/screen-phases-browser.mjs` (9 question games) | Pass, 6 accepted findings. The first run on this branch failed on Knockout's vote share at 1920×1080 (20.6px): the same cause as Dice Rally. The floor now covers every multiple-choice reveal on the TV, and the rerun passed |
| `scripts/tv-all-modes.mjs` | Pass, 102 checks. Each phone loads only its own `/live-art/phone/<mode>.webp`, never the TV's full-size set |

The before pictures were taken on unchanged `main` code with the same scripts, plus an extended capture of the
other seats at 390×844 (the standard party harness captures one seat at that size). That extended capture found
one problem that is not in this batch's list and was not fixed: in Shade's magnifier, the squares are 43.4px
tall at 390×844, just under the 44px target. It is the same on `main`.

### Still open

- Bloodmoon: the deal and night screens still have an empty middle. The village is now clearly visible below it.
- Sketch Sprint: held sideways (844×390) the canvas is stretched (314×138 on a 1000×680 drawing). Strokes still
  land under the finger, because `pointAt` scales each axis separately, but the drawing looks squashed while it is
  drawn. This is the same on `main`. Fixing it means changing the sideways layout so the frame keeps its shape.
- Shade: the magnifier's squares are 43.4px tall at 390×844, under the 44px target (on `main` too).
- Don't Look!: the TV's "Stop the clock" was once found off-screen at 1280×720 (intermittent, on `main` too).
- Relic Riot: with five or more cards, the cards' words stay hidden on a tall phone, so the hand fits.

### Not checked

- Real phones, iOS Safari, Android Chrome and the installed-app mode. Every check ran in headless Chromium with
  phone sizes and touch emulation.
- A real finger on the Sketch Sprint canvas. The stroke check used emulated touch (Chrome DevTools touch events).
- Screen readers. The new status card uses `role="status"`. The Shade chips keep a hidden comma, so the guesses
  are still read as a list. Relic Riot's card words repeat the `aria-label` and are hidden from screen readers.
