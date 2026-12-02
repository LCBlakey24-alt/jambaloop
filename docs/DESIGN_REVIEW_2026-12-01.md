# Design review of every game — 1 December 2026

**Owner direction (1 December 2026):** "let's go through all the games in terms of their look, their design and
everything. Let's find the weakest ones and see if we can improve anything there."

This record covers all 30 released games (`released-games.js`) plus home, lobby and results. It ranks them weakest
first, records what was changed in the weakest ones, and lists the next two improvements for each of the rest.

**Status.** Review: done. Improvements: built and browser-checked on branch `work/design-weakest`, **not merged and
not deployed**. No rules, scoring, content, audio, motion modules or server data were changed.

## How the screens were looked at

- Base: `main` at `a755032`, a local server, headless Chromium, reduced motion so each screen is its settled state.
- `scripts/design-review-capture.mjs` creates a real room for every game, seats four players (more where a game needs
  them), starts it and saves the opening play screen on a 1280×720 TV, a 390×844 phone and a 320×568 phone. It also
  records sideways scrolling, clipped text, controls off the screen and phone buttons smaller than 44 px.
  `scripts/design-review-sheet.mjs` lays the three pictures side by side for reading.
- Deeper phases (reveals, results, mid-game tables) came from the existing per-game browser scripts, which save their
  own pictures, and from `scripts/design-review-phases.mjs` for the improved games.
- Pictures live in `browser-screenshots/` (ignored by git); none are committed.

**What the scores do and do not rest on.** Every game was seen on its opening play screen at all three sizes. Reveal,
results or mid-game screens were also seen for: Classic, Knockout, Showdown, So Close, Way Off, Bank, Bloodmoon, Spot
the Bluff, Board Race, Brain Ladder, Fill the Blank, Catch Up, Don't Look!, Floor Time, Fork in the Tracks, Grid
Gambit, More or Less, Punchline Party, Rare Find, Same Page, Shade, Sketch Sprint, Spotlight Wheel, Top Answers,
Relic Riot and Colour Circuit. Spin the Wheel, Dice Rally, Hot Potato and Quiz Race were judged on their opening
screen only, so their scores are less certain.

**Contrast.** The capture script measures WCAG contrast for text that sits on a solid colour. On these screens that
is a minority: most text sits on artwork, a gradient or a translucent panel, where one ratio cannot describe it.
Across the 60 opening screens (TV and phone) the measurable text passed AA everywhere except one Hot Potato name
label (4.2:1 at 16 px, needs 4.5:1). Text over artwork was judged by eye and is called out below where it is weak.
The measured pairs for the improved games are listed with each game.

**Small type.** The smallest text on the opening screens is 7 px on the Spotlight Wheel and Sketch Sprint phones and
9–10 px on most others (the shared phone header and footers). Anything under 11 px is noted as a legibility cost.

## Scores

Each game is scored 1–5 on seven things: **I**dentity (does it look like itself?), **H**ierarchy (is the one important
thing obvious from across a room?), **S**pace (use of the TV's width and height), **L**egibility (size and contrast),
**P**hone (one obvious action, thumb-sized targets), **C**onsistency of its own style across phases, and **F**inish
(alignment, spacing, waiting/locked/done states). The average decides the rank. 3 is "works, nothing special";
4 is good; 5 is rare.

| # | Game | I | H | S | L | P | C | F | Avg | One-line reason |
|---|------|---|---|---|---|---|---|---|-----|-----------------|
| 1 | Colour Circuit | 3 | 2 | 2 | 2 | 2 | 3 | 2 | **2.3** | The card everyone must match was 85 px wide on a 1280 px TV, the active colour was one small word, the draw count was clipped, and phone hand cards carried 8–9 px labels that ran into the corner shape. |
| 2 | Relic Riot | 4 | 2 | 2 | 2 | 3 | 3 | 3 | **2.7** | Charming heroes, but the last played card and each hero's health were small type lost in a large empty arena; "is choosing a card" had collapsed letter spacing; the finale filled a third of the screen. |
| 3 | Grid Gambit | 4 | 3 | 2 | 3 | 2 | 3 | 3 | **2.9** | The board is the game, yet it sat squat in the middle with about 140 px of dead space at 720p; the active phone showed half a screen of nothing above six small topic buttons, one breaking a word ("Entertainmen/t"). |
| 4 | Shade | 3 | 4 | 3 | 3 | 4 | 2 | 2 | **3.0** | The colour board is a strong centrepiece, but everything around it was flat grey: a cramped side panel with a thumbnail photo, unused bands above and below the board, and a finale that was a bare three-line list in a corner. |
| 5 | Spotlight Wheel | 4 | 2 | 2 | 3 | 3 | 4 | 3 | **3.0** | Handsome wheel, but the half of the TV beside it was nearly empty before the spin and, once the question appeared, the question was about 26 px with four small answer bars; 7 px text on the phone. |
| 6 | Fork in the Tracks | 4 | 3 | 3 | 3 | 2 | 4 | 3 | **3.1** | The reveal with filled cards is good; the build phase is rows of empty dashed boxes, and the 390 px phone shows both tracks in 9–10 px type. |
| 7 | Sketch Sprint | 4 | 3 | 3 | 3 | 3 | 3 | 3 | **3.1** | Lovely desk artwork, but a black timer strip and a cream header band sit awkwardly on top of it, the canvas leaves wide margins, the phone has 7 px text and the Guess button is under 44 px. |
| 8 | Way Off | 3 | 4 | 3 | 3 | 3 | 4 | 3 | **3.3** | Clear question, but it is So Close's layout in different colours: yellow on olive is the least readable pairing in the quiz family, and "Look at the TV" is thin type. |
| 9 | Brain Ladder | 4 | 3 | 3 | 3 | 3 | 4 | 3 | **3.3** | Strong circuitry identity; the wide display face makes long puzzles huge and pushes the answers down, ladder labels sit on busy artwork, and on a 320 px phone only one and a half answers are visible without scrolling. |
| 10 | Bank | 4 | 3 | 3 | 3 | 3 | 4 | 4 | **3.4** | The TV card and score tiles are well made; the waiting phone floats a small block in the middle of an empty screen with 11–12 px text, and the TV leaves empty bands above and below the card. |
| 11 | Bloodmoon | 5 | 3 | 3 | 4 | 3 | 4 | 2 | **3.4** | The richest atmosphere of any game, but at 720p the host's "Start the first night" button is cut off below the panel, and the phone's "I'm ready" is a small pill (under 44 px) in an otherwise empty screen. |
| 12 | Team Showdown | 4 | 3 | 2 | 4 | 4 | 4 | 4 | **3.6** | Good phones; with private questions the TV is one sentence in a very large empty panel. |
| 13 | Floor Time | 4 | 4 | 3 | 4 | 3 | 4 | 3 | **3.6** | Two clear side cards and a calm stage; the lower third of the TV is unused and the phone's timer and instruction are small. |
| 14 | More or Less | 4 | 4 | 3 | 4 | 3 | 4 | 3 | **3.6** | Big, clear two-way choice; the phone header breaks into three ragged columns ("MORE OR / LESS · / POINTS") and the choice cards are low-contrast grey on grey. |
| 15 | So Close | 4 | 4 | 3 | 4 | 3 | 4 | 4 | **3.7** | Calm and legible; the phone's step-size buttons are under 44 px wide at 320 px and the TV leaves the lower third empty until guesses arrive. |
| 16 | Dice Rally | 5 | 4 | 4 | 4 | 3 | 4 | 3 | **3.9** | Excellent TV; the phone is three chips and a small button in a large empty panel, and "Roll the dice" is under 44 px. |
| 17 | Rare Find | 4 | 4 | 4 | 3 | 4 | 4 | 4 | **3.9** | Elegant vault setting; small-caps heading and thin rule text are a little faint over the artwork. |
| 18 | Spin the Wheel | 5 | 4 | 4 | 4 | 3 | 4 | 4 | **4.0** | The wheel reads from across a room; the phone's heading sits under a large blank block and "Spin the wheel" is under 44 px. |
| 19 | Quiz Race | 5 | 4 | 4 | 3 | 4 | 4 | 4 | **4.0** | Distinct arcade look and a full-width track; the standings strip under the track is small. |
| 20 | Catch Up | 4 | 4 | 4 | 4 | 4 | 4 | 4 | **4.0** | Clear two-sided layout with a strong clock; avatar tiles are large blank rectangles. |
| 21 | Board Race | 5 | 4 | 4 | 4 | 4 | 4 | 4 | **4.1** | A real board with a clear turn panel; the team chips on the phone are small. |
| 22 | Fill the Blank | 5 | 4 | 4 | 4 | 4 | 4 | 4 | **4.1** | Warm, bookish and consistent; hand cards on a 390 px phone are under 44 px tall. |
| 23 | Same Page | 5 | 4 | 4 | 4 | 4 | 4 | 4 | **4.1** | Friendly underwater set, clear prompt; the rule line under the prompt is small on TV. |
| 24 | Hot Potato | 5 | 4 | 4 | 4 | 4 | 4 | 4 | **4.1** | The ring of players and the clock work at a glance; one name label is just under AA contrast. |
| 25 | Classic Quiz | 4 | 5 | 4 | 5 | 4 | 4 | 4 | **4.3** | The reference quiz screen: big question, four colour answers, clear results. |
| 26 | Punchline Party | 5 | 4 | 4 | 4 | 4 | 5 | 4 | **4.3** | Comic-book identity carried through every phase. |
| 27 | Spot the Bluff | 5 | 4 | 4 | 4 | 4 | 5 | 4 | **4.3** | Detective-file look, typewriter face and acid green used with discipline. |
| 28 | Top Answers | 5 | 5 | 4 | 4 | 4 | 4 | 4 | **4.3** | Studio marquee frames the question; answers and reveal are easy to follow. |
| 29 | Don't Look! | 5 | 5 | 4 | 4 | 4 | 4 | 4 | **4.3** | Bold, and the one instruction that matters is the biggest thing on screen. |
| 30 | Knockout | 5 | 5 | 4 | 4 | 4 | 5 | 4 | **4.4** | Boxing-poster identity, lives and survivors always visible. |

### Shared screens

| Screen | Avg | One-line reason |
|--------|-----|-----------------|
| Home | 4.0 | Confident carousel and one clear "Host a party" action; the hero text line is small and long on a TV. |
| Lobby | 3.4 | The room code and QR are unmissable, but the right-hand column stacks seven separate controls in small type, and the phone's "I'm ready" and "Start quiz" are just under 44 px. |
| Results | 3.6 | The shared results screen (Classic and the quiz family) is strong. Games with their own finale vary: Shade, the two card games and Grid Gambit were bare lists. When the host bar is showing it covers the winner's name on those finales. |

## What was improved

The five weakest were improved, each in its own stylesheet and view markup, one commit per game. Details, with
before and after, are filled in below as each lands.

<!-- improvements -->

## Suggestions for the rest (top two each, in priority order)

<!-- suggestions -->
