# TV reading floor on the home screen and the lobby (10 December 2026)

Branch `work/tv-home-legibility` from 39e2bed. Owner-approved follow-up to the judgement call in
[the 9 December quiz bug hunt](BUG_HUNT_QUIZ_2026-12-09.md#judgement-calls-for-the-owner-not-changed): in-game TV
text is raised to a sofa floor by `public/tv-legibility.js`, but the home screen and the room's lobby were not.
Status: **built and tested on this branch only** — not reviewed, merged or deployed.

## What the floor is, and when it applies

- The floor is the same one the in-game screens use: `tvTextFloor()` = height × 0.022, rounded, between 16 and
  40px — **16px at 1280×720 and 24px at 1920×1080**.
- It applies only when the screen *is* the TV: `html.tv-screen` (set by `device.js` for a TV browser, the
  Jambaloop Fire TV app, a remote-only landscape screen, `?tv`, or "This is my TV") **and** wider than a phone
  (`min-width: 761px`, the same width test the in-game floor uses). A laptop or desktop browser at the same size,
  and every phone, keeps its existing sizes — the browser check asserts the laptop home still has its 12/13/10px
  tab, nav and note text.
- New file `public/tv-browse.css`, loaded last. It is a type scale, not a blanket "raise everything":
  meta 16/24px (labels, captions, counts, small buttons), body 18/27px (descriptions, main buttons),
  lead 21/31px (titles of a game or panel), title 28/42px (section headings). The CSS floor is
  `max(16px, min(40px, 2.2vh + .5px))` so it is never under `tvTextFloor()` at any height (the unit test checks
  every height from 360 to 2400px) and never more than about a pixel above it.

## Measurements (Chromium, `?tv` screen, reduced motion)

Every visible line of text was counted on each screen (own text only; SVG, canvas, `aria-hidden` art such as the
shelf's game wordmarks, and screen-reader-only text excluded).

| Screen | 1280×720 before | after | 1920×1080 before | after |
|---|---|---|---|---|
| Home: game shelf | 33 of 43 under 16px, smallest 9px | 0 of 35, smallest 16.3px | 40 of 46 under 24px, smallest 9px | 0 of 36, smallest 24.3px |
| Home: all tiles | 91 of 94, 9px | 0 of 24, 16.3px | 91 of 94, 9px | 0 of 24, 24.3px |
| Home: a game's full details | 43 of 44, 9px | 0 of 33, 16.3px | 44 of 45, 9px | 0 of 33, 24.3px |
| Home: quiz topics | 48 of 67, 9px | 0 of 51, 16.3px | 83 of 86, 9px | 0 of 51, 24.3px |
| Lobby: gathering ("Join the party") | 15 of 19, 10.4px | 0 of 18, 16.3px | 16 of 19, 11px | 0 of 18, 24.3px |
| Lobby: game shelf ("Pick a game") | 17 of 25, 9.4px | 0 of 24, 16.3px | 20 of 25, 13.4px | 0 of 24, 24.3px |
| After Hours declaration (the switch's 18+ check) | 4 of 7, 12px | 0 of 7, 16.3px | 5 of 7, 12px | 0 of 7, 24px |
| Lobby: game shelf with After Hours on | 18 of 26, 9.4px | 0 of 25, 16.3px | 21 of 26, 13.3px | 0 of 25, 24.3px |
| Lobby: Classic Quiz, 4 players | 39 of 49, 10.4px | 0 of 47, 16.3px | 41 of 51, 13.3px | 0 of 48, 24.3px |
| Lobby: Board Race, 12 players, 4 teams | 49 of 59, 10px | 0 of 57, 16.3px | 54 of 64, 10px | 0 of 60, 24.3px |
| Lobby: Fork in the Tracks, After Hours | 40 of 50, 10px | 0 of 48, 16.3px | 41 of 51, 10px | 0 of 49, 24.3px |

(The counts differ before/after where a duplicate or decorative line steps aside — see the decisions below — and
where the larger summary shows a different number of whole lines.)

Named elements, before → after:

| Element | 1280×720 | 1920×1080 |
|---|---|---|
| **Home** nav link (How to play) | 13 → 16.3px | 13 → 24.3px |
| Join game (site bar) | 12 → 16.3px | 12 → 24.3px |
| "A ROOKIE QUEST GAMES PRODUCTION" | 10 → 16.3px | 10 → 24.3px |
| Tab "Games" / its count badge | 12 / 9 → 16.3px | 12 / 9 → 24.3px |
| "No downloads · Works on mobile data · On a TV?" | 10 → 16.3px | 10 → 24.3px |
| Host a party (intro) | 11.5 → 16.3px | 13 → 24.3px |
| Shelf hint / filters | 12 / 11 → 16.3px | 12 / 11 → 24.3px |
| Carousel caption ("TRIVIA · 1+ PLAYERS · …") | 11 → 16.3px | 15 → 24.3px |
| Carousel description / steps | 16 → 18.4px | 22 / 21 → 27.3px |
| Carousel buttons | 14 → 18.4px | 16 → 27.3px |
| Voice note (shown at 1080 only) | — | 12 → 24.3px |
| **Gathering** "JOIN THE PARTY" | 11 → 16.3px | 11 → 24.3px |
| How to join / player names | 15.8 / 15.1 → 21.2 / 18.4px | 23.8 / 21.6 → 31.5 / 27.3px |
| Skip the intro | 13 → 18.4px | 19.4 → 27.3px |
| **Game shelf** "JOIN ON YOUR PHONE" | 14.7 → 16.3px | 16 → 24.3px |
| Game caption / description | 11 / 14.4 → 16.3 / 18.4px | 15 / 21.6 → 24.3 / 27.3px |
| Player names in the room strip | 9.4 → 16.3px | 13.4 → 24.3px |
| Game settings / top bar buttons | 13.4 / 12 → 16.3px | 15 / 17 → 24.3px |
| After Hours 18+ switch | 16 → 16.3px | 16 → 24.3px |
| **Game lobby** "JOIN ON YOUR PHONE" | 13.7 → 16.3px | 20.5 → 24.3px |
| Join help / Copy join link | 16.6 / 15 → 18.4px | 24.8 / 21.6 → 27.3px |
| "Lobby open" / studio label | 10.4 → 16.3px | 15.7 → 24.3px |
| Player names / Change captain | 12.2 / 13 → 16.3px | 17.6 / 19.4 → 24.3px |
| Summary title / lines | 18 / 13 → 21.2 / 16.3px | 27 / 19.4 → 31.5 / 24.3px |
| Start quiz | 13 → 18.4px | 19.4 → 27.3px |
| Game Night label / help / Build a playlist | 10.4 / 12.2 / 14 → 16.3px | 15.7 / 18.4 / 14 → 24.3px |

## Layout decisions (where the larger type needed room)

Fewer, larger elements rather than smaller complete ones:

- **Home intro sentence hidden on a TV.** "Party games and quizzes made for your TV … Host on a laptop plugged into
  the TV …" is advice for laptop hosts; on the TV it is already the TV. The welcome heading, publisher line and
  Host/Join buttons stay.
- **The decorative "01 HOST A GAME · 02 SCAN THE QR · 03 PLAY TOGETHER" strip** and the shelf's **"1 / 31"
  counter** are hidden on a TV (the shelf itself shows where you are). The counter was already hidden on short
  laptop windows.
- **Tile captions in "Show all tiles".** With 31 tiles on one TV screen each tile is about 105px wide at 720p; a
  16px "TRIVIA · 1+" strip could only be trimmed to fragments. On a TV the strip is visually hidden but kept for
  screen readers (clipped, not `display:none`); each tile's art carries its name, and the shelf and Full details
  show the type and player count at full size.
- **Wider home on a TV:** the shell and site bar use up to 1760px (was 1400px) and the shelf's info box up to
  1500px, so 1080p TVs get room for the larger type instead of a centred 1400px column. The site bar grows with
  the floor (about 53px at 720p, 79px at 1080p).
- **Carousel captions** trim with "…" on one line; descriptions keep two whole lines; steps keep two lines each.
  The browser check turns through all 31 games and fails if any caption runs out of the box.
- **Quiz topics:** cards size to their content (they used to be fixed at 102px, so larger text would have run
  into the next card); descriptions are two lines at most.
- **Lobby top bar:** "Lobby open" and the studio share one line under the screen's name; the publisher line
  follows on that line when there is room and otherwise wraps out of sight whole (the existing rule on laptops:
  game status and room buttons take priority). At 720p the bar is two lines (it was three at 10px, and would be four at 16px).
- **Lobby room panel:** the "IN THE ROOM" eyebrow above "Players (4)" said the same thing twice and is hidden on a
  TV; the heading stays. The join and room columns are 0.85 : 1.15 (was 1 : 1) so the room's four buttons stay on
  one row at 16px.
- **Lobby summary:** keeps the 9 December whole-or-absent mechanism and its priority order. On a TV its lines may
  fill a second column inside the card (a third column lies outside and is hidden), so at 720p Classic Quiz now
  shows all nine summary lines at 16px, where it showed eight at 13px.
- **Game Night strip:** label, title and help share one line along the foot; the help line wraps out of sight
  whole when a long title needs the room; the title trims with "…".
- **Room's game shelf:** the 3D shelf is a little smaller on a TV (29% of the height, was 36%) so the join code,
  the game and the room panel fit beneath it. This also fixes a defect found while measuring: at 1280×720 the
  **After Hours 18+ switch was below the bottom of the screen** before this change.
- **Remote navigation:** the intro's Host/Join buttons use the 16/24px step (not the larger body step) so that
  ↓ from the site bar's "How to play" still lands on **Host a party** (the Fire TV route in
  `tv-home-remote-browser.mjs`). Before this change that route did not work at 1920×1080 either (it landed on the
  filters); it now works at both TV sizes and the new check asserts it.
- Unchanged: the carousel and its arrow keys, the room's join code sizing (one line, sized by column width), QR
  codes, captain controls, game switcher, After Hours labels, reduced-motion behaviour (no new animation), and
  focus handling. Presence updates do not replay the lobby's entrance (checked when a late player joins the
  shelf).

## Tests

- `scripts/tv-browse-legibility-browser.mjs` (new, in CI with the multiplayer Controllers suites): drives a TV
  through the home shelf, all tiles, a game's details, quiz topics, Host a party → gathering → game shelf →
  After Hours declaration → shelf with After Hours on → Classic lobby, plus Board Race for twelve and an After
  Hours party lobby, at 1280×720 and 1920×1080. It fails if any visible line is under `tvTextFloor()`, a
  heading is under 1.25× the floor, any line is sliced by a non-scrolling box or the screen edge, the page scrolls
  (sideways anywhere; at all on home and lobby), or a host control (nav, tabs, Host a party, shelf arrows and
  buttons, join code, QR, Copy join link, captain controls, Start, Game Night's button, After Hours switch, …) is
  missing, off screen, cut or covered. It also checks the shelf's arrow keys, the remote route to Host a party,
  that arrivals do not replay the shelf's entrance, and that a laptop keeps its own sizes. `--report` prints
  every screen and saves screenshots. Before this change it reported problems on all 22 screen/size pairs.
- `test/tv-browse-legibility.test.js` (new, in `npm test`): the sheet is last; every rule is scoped to
  `html.tv-screen` inside `min-width: 761px`; in a room only the lobby is touched; the CSS floor is ≥
  `tvTextFloor()` at every height; every font size is a step of the scale or a multiple ≥ 1 of the floor; exactly
  which elements step aside; the whole-or-absent summary, status line and Game Night strip; CI wiring.
- `test/tv-immersive.test.js`: the stylesheet order now ends with `/tv-browse.css`.
- Re-run and passing: `host-lobby-fit` (all 8 rooms × 6 sizes, TV and laptop), `tv-home-remote`, `lobby-picker`,
  `carousel-info`, `after-hours-night`, `fire-tv`, `launcher`, `game-night`, `finale-shell`,
  `screen-transitions`, `welcome-show`, `show-title-layout`, `entry-polish`, `install-app`; full `npm test`.

## Not covered

Dialogs opened from these screens (Game settings, Build your lineup, How to play, Styles, My quizzes) keep their
own sizes apart from the After Hours declaration; the in-game screens are unchanged (still raised by
`tv-legibility.js`); the phone and laptop layouts are unchanged by design. Real TV hardware was not used — the
Fire TV app lays the page out at 1280 wide, which is the 720p case measured here.
