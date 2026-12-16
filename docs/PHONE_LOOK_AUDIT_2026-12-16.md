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
