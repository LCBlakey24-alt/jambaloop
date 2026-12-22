# Screen audit, group C: card, table and physical games (22 December 2026)

Owner request: go through every screen of every game, find layout problems, TV text that is too small, things the
TV does not need, and ways to look more premium. This record covers **Bank, Relic Riot, Colour Circuit, Pinfall
Party (all four ways to play), The Night Broker, Tumble Tray (counters and pot) and Marble Race**. Quiz Race, Symbol
Dash and Turnbuckle Tussle were out of scope; Pinfall's physics and all audio (draft PRs #321, #322) were not touched.

**Evidence is desktop Chromium, not a real TV or phone.** 3D was drawn with SwiftShader software WebGL; the flat
fallbacks were seen through reduced motion (Pinfall, Tumble Tray, Marble) rather than a separate `--disable-webgl` pass
for every game. The machine was heavily loaded during the runs, which caused timing-only harness errors (below).
Status of everything here: **in branch** `claude/screen-audit-tables`, not merged, not deployed.

## How it was checked

- `scripts/screen-phases-party-browser.mjs` (the shared real-screen harness) plays each game through its real phases
  with long names and captures every distinct screen on a 1280×720 TV, a 1920×1080 TV, 320×568 and 568×320 phones,
  an 844×390 phone, a 390×844 phone and a 1024×768 tablet, then runs the shared checks in `scripts/screen-checks.mjs`
  (sideways scroll, off-screen controls, cut-off text, TV text under 16 px at 720p / 24 px at 1080p, phone text under
  11 px, phone buttons under 44 px, panels hiding content, TV focus ring). The 720p TV is also pressed with the remote
  (arrow keys) on every screen.
- **Harness changes in this branch:** it now launches Chromium with SwiftShader so 3D tables really draw (`--flat`
  turns WebGL off instead), and it gained drivers for The Night Broker (`offer`), Pinfall Party
  (`strike-classic`, `strike-storm`, `strike-lastpin`, `strike-finalpin`) and Tumble Tray (`edge`, `edge-pot`). Before
  this, only Bank, Relic Riot and Colour Circuit were covered.
- Marble Race uses its own page: `scripts/marble-room-layout.mjs` (44 reduced-motion layouts with 24 racers, a
  spectator, the longest winner name, paged rankings and remote focus: **passed**) and `scripts/marble-room-browser.mjs`
  (3D, three phones, join by code, race, reconnect, finish, rematch, shared-picker re-entry: **passed**).
- Every TV screenshot was also looked at by eye for hierarchy, duplication and finish.

## Results by game

Severity: **High** = something a player needs is unreachable or unreadable; **Medium** = clearly wrong or cheap-looking;
**Low** = polish.

### Relic Riot

| Finding | Severity | Status |
| --- | --- | --- |
| TV pick screen: the host's **Deal everyone at random** button sat below a 720p screen (52 px of the panel hidden at 720p, 23 px at 1080p). Cause: every character tile reserved an empty line for the "chosen by" pill. | High | **Fixed** (`public/relic-riot.css`): on the TV the pill now sits on the portrait's lower edge, an empty pill takes no space, the footer keeps the button beside the status (status clamps to two lines) and the button is TV-sized. Harness: the pick screens now pass the cut/off-screen checks at both TV sizes. |
| 3D arena: the character title under each standee's name was baked into the card texture at about 7 px tall on a 720p TV, and repeated on the seat plate above. | Medium | **Fixed** (`public/relic-fight-draw.js`): the plate carries the name alone, up to 74 px in the texture (about a third larger on screen). Texture size and draw count unchanged, so the Fire TV budget is unchanged. |
| Knocked-out characters lie as dark grey noisy slabs: reads as placeholder 3D. | Medium | **Proposed** (3D model, see below). |
| When the same card is played twice in a row, the "earlier" story line repeats the headline almost word for word. | Low | Left (correct history, only looks like a duplicate). |

![Relic Riot pick, before](screen-audit-2026-12-22/tables/before-relicriot-01-card-table-picking--tv1280.jpg)
![Relic Riot pick, after](screen-audit-2026-12-22/tables/after-relicriot-01-card-table-picking--tv1280.jpg)

### Colour Circuit

| Finding | Severity | Status |
| --- | --- | --- |
| TV header read **TURN 2 / 400**: the 400-turn safety limit looked like debug text. | Medium | **Fixed** (`public/card-table-view.js`): "Turn 2"; the limit appears only in the last 20 turns ("Turn 381 / 400"). Unit test added in `test/card-table-presentation.test.js`. |
| TV finale fills only the top half of the screen above the Game Night panel; the lower third is empty. | Low | **Proposed**: centre the result block in the free height or add the winning card as a hero image. |
| Centre discard card is small on the TV for the main thing everyone watches. | Low | **Proposed**: about 1.4× larger centre card (needs a check at 8 seats). |

### Bank

| Finding | Severity | Status |
| --- | --- | --- |
| All checks passed on every screen, including the Joker, pair, banked, final-stretch and winner screens. | — | — |
| The saved-banks strip truncates long names ("Persephone Wynd…") although the strip has spare width; the area under the right column on the opening turn is empty. | Low | **Proposed**: let the strip chips grow to fill the row. |
| "Last bank 15" on the progress bar is unexplained on first sight. | Low | Left (owner-settled rules wording; raise with the owner). |

### Pinfall Party (all four ways to play)

| Finding | Severity | Status |
| --- | --- | --- |
| Classic TV finale: the standings list and the full scorecard were stacked, the fourth bowler's row was cut off, **Replay this game / Choose another game / Change settings were off the screen** at 720p, and the remote's control bar covered the winner headline. The line under the headline repeated the winner's name and score. | High | **Fixed** (`public/strike-view.js`, `public/strike-night.css`): on the TV, standings and scorecard sit side by side and the repeated line is left to the phones. Harness: the finale passes off-screen, cut and covered checks. |
| Flat (reduced-motion) lane for Pin Storm, Last Pin Standing and Final Pin is a thin strip in a large black panel; most of the TV is empty. | Medium | **Proposed** (screenshot below). Not changed: Pinfall's lane and physics are being prototyped separately. |
| Storm / Last Pin / Final Pin finales: small centred list, lots of empty space. | Low | **Proposed**: same two-column finale as Classic with a per-mode highlight. |

![Pinfall finale, before](screen-audit-2026-12-22/tables/before-strike-classic-03-results-finished-tv1280.jpg)
![Pinfall finale, after](screen-audit-2026-12-22/tables/after-strike-classic-03-results-finished-tv1280.jpg)

### The Night Broker

| Finding | Severity | Status |
| --- | --- | --- |
| Phone header "Fictional points only" drew at 10.2 px on every phone size, under the 11 px phone floor. | Medium | **Fixed** (`public/offer.css`, 11.5 px). Harness passes on all phone sizes. |
| TV: the bottom contestant strip truncates names ("Persephone Wyn…") with space to spare; "Still in the hall" has an empty lower band. | Low | **Proposed**. |
| Lockers are flat teal blocks: the most-watched object on the screen. | Low | **Proposed** (3D/2D art, see below). |

### Tumble Tray (counters and pot)

| Finding | Severity | Status |
| --- | --- | --- |
| TV scoreboard cut every longer name to "Bartholome…", "Maximilian …" at 720p while the tray panel had empty width either side. | Medium | **Fixed** (`public/over-the-edge.css`): board column 22vw (was 18vw), and with up to eight rows a long name wraps to two lines instead of being cut. |
| Question screen: the question panel ends halfway down, leaving the lower left empty apart from the host button. | Low | **Proposed**: larger question type or move the order row up. |
| The tray drawing is small inside its panel and is the 2D picture, not a lit tray. | Low | **Proposed** (3D model, see below). |

![Tumble Tray, before](screen-audit-2026-12-22/tables/before-edge-01-edge-question-tv1280.jpg)
![Tumble Tray, after](screen-audit-2026-12-22/tables/after-edge-01-edge-question-tv1280.jpg)

### Marble Race (2, 3 and 24 racers)

| Finding | Severity | Status |
| --- | --- | --- |
| Lobby with QR and room code, marble pick, ready, start by remote, race, finish and rematch: all 44 layouts at 1024/1280/1920 TV and 320/390/667/844 phones passed fit and remote focus with 24 racers; the 3D three-phone race passed end to end. Watch-only, one shared track, server results untouched. | — | — |
| The TV race order shows six rows and a "1–6 of 24" pager during the race; nobody presses it, so places 7–24 are never seen on the TV. | Medium | **Proposed**: auto-cycle the pages every few seconds on the TV (taste/behaviour change, so not built). |
| Racer name tags over the 3D marbles are tiny in the wide TV shot; with 3 racers the race-order panel is mostly empty. | Low | **Proposed**. |
| "Room safety" and "How to play" are small header buttons on the TV. | Low | Left (shared pattern; group B owns shared chrome). |

## Premium proposals needing the owner's decision (not built)

1. **Pinfall flat lane** (Storm, Last Pin, Final Pin): use the panel's full height with a wider perspective lane, or a
   framed lane with lit gutters; today most of the TV is black. ![Pinfall flat lane](screen-audit-2026-12-22/tables/proposal-strike-storm-01-strike-aim-aim-tv1280.jpg)
2. **Marble Race TV ranking auto-cycles** through all 24 places during the race. ![Marble race order](screen-audit-2026-12-22/tables/proposal-1280-host-racing.jpg)
3. **Relic Riot knocked-out standees**: a proper fallen pose or tombstone instead of a grey slab. ![Relic KO](screen-audit-2026-12-22/tables/proposal-relicriot-08-card-table-playing-storm-tv1280.jpg)
4. **Card-table finales** (Colour Circuit, Pinfall non-Classic, Tumble Tray): fill the screen with a winner hero area
   (portrait or winning card) rather than a small list over empty space.
5. **Bank saved-banks strip** uses the full width so long names are not truncated. ![Bank](screen-audit-2026-12-22/tables/proposal-bank-01-bank-turn-opening-turn-start-tv1280.jpg)

## Where a better 3D model would lift a screen most

| Screen | Model | Rough size and style |
| --- | --- | --- |
| Relic Riot knocked-out seat | A fallen/kneeling pose per character, or one shared mossy tombstone with a gold rim | Under 3k triangles each, one 512 px texture, matching the painted storybook card art |
| Marble Race wide TV shot | Finish arch and start gate in the Kenney yellow-and-purple Variation B colours | Under 5k triangles, flat colours, no textures; must not change radius, collision or results |
| Tumble Tray | A low-poly pusher tray with brass rails and wooden back panel | Under 4k triangles, two 512 px textures; the drop simulation stays the shared 2D-authoritative one |
| The Night Broker | A row-of-lockers wall (one locker instanced 20 times) with brass plates | One locker under 600 triangles, instanced; Art Deco brass and teal |
| Pinfall Party | Pin and ball are fine; a back wall with pinsetter and lane lights would lift the wide shot | Under 6k triangles, one 1024 px texture |

## Fire TV budgets

No new 3D objects, lights, materials or textures were added. The Relic Riot texture change redraws the same 520×700
canvas with one fewer text line. No draw counts changed.

## Files changed

- `public/relic-riot.css`, `public/relic-fight-draw.js` (Relic Riot)
- `public/card-table-view.js` and `test/card-table-presentation.test.js` (Colour Circuit turn label; shared by Relic Riot
  and Colour Circuit views only)
- `public/strike-view.js`, `public/strike-night.css` (Pinfall Party)
- `public/offer.css` (The Night Broker)
- `public/over-the-edge.css` (Tumble Tray)
- `scripts/screen-phases-party-browser.mjs` (SwiftShader and `--flat`; new drivers)
- **No shared stylesheets and no `public/app.js` were edited.**

## Not reached or not verified

- Big groups: Relic Riot at 12 seats, Pinfall Storm at 20–30, Tumble Tray teams and The Night Broker teams were not
  re-run after the fixes (the machine was overloaded; the coordinator asked for one heavy process at a time).
- Pinfall's harness captures only three screens per mode (aim, roll, finale) because its sub-stages share one phase.
- A `--flat` (no WebGL) pass of the party harness was not run; the Marble fallback is covered by its own script.
- Harness errors left on the final loaded run were timing only: "the page never showed X" (the room had already moved
  on while a capture waited) and "TV focus toggle off the screen" measured while the host bar was still sliding in
  (the screenshot shows it on screen with a ring). Neither is a layout finding; they should be re-run on CI.
