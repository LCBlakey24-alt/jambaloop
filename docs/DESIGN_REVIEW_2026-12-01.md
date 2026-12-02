# Design review of every game — 1 December 2026

**Owner direction (1 December 2026):** "let's go through all the games in terms of their look, their design and
everything. Let's find the weakest ones and see if we can improve anything there."

This record covers all 30 released games (`released-games.js`) plus home, lobby and results. It ranks them weakest
first, records what was changed in the weakest ones, and lists the next two improvements for each of the rest.

**Status.** Review: done. Improvements: built and browser-checked on branch `work/design-weakest`, **not merged and
not deployed**. No rules, scoring, content, audio, motion modules or server data were changed.

## How the screens were looked at

- Base: `main` at `a755032`, a local server started from this branch's own worktree on its own port, headless
  Chromium, reduced motion so each screen is its settled state.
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

## Scores (before any change)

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

The four weakest games were improved, each in its own stylesheet and view markup: Colour Circuit and Relic Riot
(they share `card-table.css` and `card-table-view.js`, so they are one commit), Grid Gambit, and Shade. The fifth and
sixth on the list, Spotlight Wheel and Fork in the Tracks, were **not** changed in this round; their suggestions are
below. Nothing here adds motion, assets, fonts or dependencies: it is CSS and markup only.

Scores after the changes, by the same seven measures:

| Game | Before | After | What still holds it back |
|------|--------|-------|--------------------------|
| Colour Circuit | 2.3 | 3.7 | The table background is still generic circuitry; the rule note in the footer is small. |
| Relic Riot | 2.7 | 3.7 | The arena floor behind the card is still a large plain oval. |
| Grid Gambit | 2.9 | 3.9 | The finale is still a short panel at the top of the screen. |
| Shade | 3.0 | 3.7 | The magnifier's squares are about 35 px on a 320 px phone (a code change, see suggestions). |

### 1–2. Colour Circuit and Relic Riot (`public/card-table.css`, `public/card-table-view.js`)

**Before.** On a 1280×720 TV the card everyone must answer was 85 px wide in a stage 1230 px wide. The active colour,
which decides every move after a Prism, was one 13 px word. The draw pile's count ran off the edge of the pile
("75 to dr"). "is choosing a card" had its letters squeezed together by an inherited heading rule. Seat rows took a
fixed share of the height whether or not they needed it. On phones the hand cards were forced to a minimum height
that broke their shape, the number sat on top of the corner shape, labels were 8–9 px, and every card was dimmed to
72% while waiting, although waiting is exactly when a player reads their hand. In Relic Riot the health numbers, the
one thing a fantasy battle is about, were 13 px.

**After.**
- **TV centre.** The played card is about 150 px wide at 720p and 225 px at 1080p, sized from the height the stage
  has left. Card type scales with the card itself (container units), so the same face is right on a phone and a TV.
  Cards have a colour wash and a clear centre.
- **Active colour.** A filled token in the colour itself, with its shape, beside the card. Direction is an arrow and
  the word "Clockwise" or "Anticlockwise".
- **Draw pile.** The count is a number on its own line.
- **Seats.** Rows take only the height they need. Two to four seats get large names (up to two lines) and larger
  hands. Five to eight seats use a compact seat: name on its own line, count below, and a second label only when
  there is news ("YOUR TURN", "One card to go"). A seat with one card left turns amber.
- **Relic Riot seats.** Larger hero art and health numbers, a thicker health bar that turns red at a third or less.
  Card corners show the card's strength ("3 ⚔", "+2 ♥") instead of repeating the symbol.
- **Phone.** Hand cards keep their 2:3 shape with one clear number or symbol; number cards drop the redundant name.
  Unplayable cards step back only on your own turn. The table's top card and active colour sit in the status line.
  Larger inspector text, 52 px rival and colour buttons, a 54 px play button.
- **Finale.** Larger winner line and rows; the winner's row is outlined and bold.

**Contrast (measured pairs).** Colour token text 8.0–11.7:1 on all four colours; card labels 14.3:1; coloured numbers
on their cards about 6.5:1; play button 10.5:1; Relic Riot health 10.5:1 (8.3:1 when low).

### 3. Grid Gambit (`public/grid-gambit.css`, `public/grid-gambit-view.js`)

**Before.** The board sat in the middle of the stage with about 140 px unused at 720p and the value squares capped at
42 px high. On the phone whose turn it was, half the panel was empty above six small topic buttons, and a long topic
broke mid-word ("Entertainmen/t"). The answering phone had the same empty half.

**After.**
- **TV board.** The table stretches into the spare height (squares 60 px at 720p). Topics are paper tabs with a gold
  edge. Each level down is a deeper green with a brighter gold border, so risk reads without reading the numbers.
  The "choose on your phone" line is a pill beside the player's name.
- **TV question and result.** Larger question, answers, verdict and final standings; the winner's row is gold.
- **Phone.** Topic and value pickers fill the panel with large tiles. Topic names wrap between words. Six pips on each
  topic show what is left. Answers are full-height tiles; a short, narrow phone gets four full-width answers instead
  of two columns of broken words. The result leads with the points and the correct answer.

**Contrast.** Topic tabs 11.1:1; values 4.4:1 (level 1) to 8.6:1 (level 6) at 30 px or more, where 3:1 is required;
winner row 9.6:1.

### 4. Shade (`public/shade.css`, `public/shade-view.js`)

**Before.** The side panel was a small box floating beside the board; its word badge broke over two lines ("THIRD
WORD · 3 OF / 3"). Final scores were a bare three-line list in the corner. On the phone the place button looked like
a faded primary button before a square was chosen, magnifier labels were dark grey on dark squares, and placed
guesses were only listed as text.

**After.**
- **TV panel.** Runs the full height of the board. Badge on one line, larger name (two lines at most, so a
  24-character name never pushes the button off), a dot per guesser that fills as guesses land, a three-row scoring
  legend and a full-width button. At the reveal the found colour is a wide swatch under its name, with score rows.
- **Final scores.** A spectrum rule under the title, numbered rows in columns, the winner outlined in pink.
- **Phone.** Magnifier labels are white on a dark chip, so they read on every colour. Until a square is picked the
  place button is a dashed "waiting" button. Placed guesses show as colour chips. On a phone held sideways the
  magnifier keeps 45 px squares with the buttons beside it. Results and action buttons are at least 48 px.

**Contrast.** Badge 6.3:1; panel text 9.7:1; pink figures 8.1:1; waiting button 12.3:1; column labels 11.1:1.

### What was checked

- Each improved game at 1280×720, 1920×1080, 390×844, 320×568 and 844×390, through its phases, with 24-character
  names and with reduced motion (`scripts/design-review-phases.mjs <game> --long`); opening screens again with motion
  on. Grid Gambit also with the longest prompt (128 characters) and the three longest answers in its catalogue.
- The capture reports sideways scrolling, clipped text, controls off the screen and phone buttons under 44 px. After
  the changes it reports none inside the four games' own screens. It still reports the shared Game Night buttons
  ("Build a playlist", "View recap") on phone results, and Shade's whole-board aiming squares, which are a first tap
  to choose an area and not a final choice.
- Found and fixed along the way: a long name pushed Shade's TV button below the screen; Grid Gambit's value picker
  overflowed a sideways phone; Colour Circuit seats truncated names to four letters in the first compact layout.
- Browser scripts, all passing on the final code: `card-table-browser`, `grid-gambit-browser`, `shade-browser`,
  `screen-phases-browser`, `tv-immersive-browser`, `live-layout-browser`, `short-phone-browser`,
  `phone-captain-browser`, `game-night-browser`, `more-less-browser`. Full `npm test`: 1,189 of 1,189 pass (the same count as before the
  changes). `scripts/tv-all-modes.mjs` stops at Quiz Race on unchanged `main` as well (its track-opacity check), so it
  was not used as a gate. `more-less-browser` failed once in the first baseline batch and passes on the final code.

## Suggestions for the rest (top two each, in priority order)

Not built. Ordered by rank; the first two are the next candidates for a full pass.

| Game | First | Second |
|------|-------|--------|
| Spotlight Wheel | Once the question is showing, shrink the wheel to a third of the width and give the question and answers the rest (the question is about 26 px today). | Before the spin, replace the three stacked boxes with one large "Blake spins" line; raise the phone's 7 px text to at least 11 px. |
| Fork in the Tracks | Build phase: show each empty slot as a card back with its role, so the TV is not rows of dashed boxes. | 390 px phone: show only your own team's track in the build phase, at twice the type size. |
| Sketch Sprint | Remove the black timer strip and the cream header band from over the desk artwork; put round, artist and timer in one bar. | Make the canvas fill the height; raise 7 px phone text and give "Guess" a 48 px height. |
| Way Off | Replace yellow-on-olive with a darker field so the question and wheel reach AA comfortably. | Give it one element So Close lacks: a "who is furthest" danger strip while guesses are live. |
| Brain Ladder | Size the puzzle by its length (a smaller face over about 90 characters) so answers stay on screen. | Put a solid panel behind the ladder labels; show all four answers without scrolling on a 320 px phone. |
| Bank | Waiting phone: fill the panel (large card, the three totals as a row, "your bank" as the headline). | TV: let the card and the score tiles grow into the empty bands at 720p. |
| Bloodmoon | Keep "Start the first night" inside the panel at 720p (it is cut off below it today). | Make the phone's "I'm ready" a full-width 48 px button near the bottom of the screen. |
| Team Showdown | With private questions, show team scores and who has answered in the empty TV panel. | Larger "answer on your phones" line with the team colours. |
| Floor Time | Use the lower third of the TV for a large timer bar. | Phone: larger timer and instruction. |
| More or Less | Phone header: one line ("Round 1 / 5 · Level 1") instead of three ragged columns. | Give the two choice cards distinct colours so A and B are told apart at a glance. |
| So Close | Widen the step-size buttons to 44 px on a 320 px phone. | Use the TV's empty lower third for the live guess board from the start. |
| Dice Rally | Phone: one full-width 48 px "Roll the dice" button; fill the panel with the player's own score. | TV: slightly larger leaderboard names. |
| Rare Find | Heavier weight for the rule text over the artwork. | Larger "0 of 4 submitted" counter. |
| Spin the Wheel | Phone: move the heading to the top and make "Spin the wheel" a 48 px button. | TV: larger "0/5 answered" pill. |
| Quiz Race | Larger standings strip under the track. | A clearer "your car" marker on the phone. |
| Catch Up | Put avatars or initials in the large blank player tiles. | Bolder "Start their run" button on the TV. |
| Board Race | Larger team chips on the phone. | A stronger highlight on the active team's piece. |
| Fill the Blank | Hand cards at least 48 px tall on a 390 px phone. | A larger prompt on the phone. |
| Same Page | Larger rule line under the prompt on TV. | A clearer locked state after submitting. |
| Hot Potato | Darken the one name label that measures 4.2:1. | Larger "round 1 of 3" label. |
| Classic Quiz | Lobby: group the seven right-hand controls into two or three. | Phone lobby: 48 px "I'm ready" and "Start quiz". |
| Punchline Party | Larger "0 of 4 replies in" counter. | None needed now. |
| Spot the Bluff | A larger submitted counter. | None needed now. |
| Top Answers | Slightly larger answer letters on the phone. | None needed now. |
| Don't Look! | Phone: a larger turn-order line. | None needed now. |
| Knockout | Phone: slightly larger answer text on a 320 px screen. | None needed now. |

Shared screens:

1. **Results with the host bar showing.** The host control bar covers the winner's name on finales that start at the
   top of the screen (Shade, Grid Gambit, the card games). Push the finale down by the bar's height, or collapse the
   bar on results.
2. **Game Night buttons on phones.** "Build a playlist" and "View recap" are under 44 px on every game's results.
3. **Lobby.** Group the right-hand controls and bring the two phone buttons up to 48 px.
4. **Shade magnifier on a 320 px phone.** Squares are about 35 px. Showing a 5×5 patch on narrow phones needs a small
   change in `shade-view.js` (the `ZOOM` constant) and its browser check.
