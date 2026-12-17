# Pinfall Party: stage 1 (Classic) build record

**13 December 2026 · owner-approved build · branch `claude/strike-night` only.** Not merged, not deployed, **not playtested with a real group.** Physics feel, meter speeds, zone widths and replay timings are provisional until the physical test night.

The owner approved building the bowling game from [the brief](BRIEF_STRIKE_NIGHT_BOWLING_2026-12-13.md) in stages. This branch is **stage 1: Classic mode in a 3D alley.** Pin Storm, Last Pin Standing, Final Pin and Teams (stage 2) are not built; the simulation is written so they can be added without a rewrite (see [Designed for stage 2](#designed-for-stage-2)).

**Update 13 December 2026:** stage 2 (Pin Storm, Last Pin Standing, Final Pin and Teams) is built on the local branch `claude/strike-night-stage2`, stacked on this one; see [the stage 2 build record](STRIKE_NIGHT_STAGE2_BUILD_2026-12-13.md). The statements below about stage 2 being unbuilt describe this branch alone. The owner has chosen **Pinfall Party** as the display name; it is applied on the integration branch `claude/new-games-integration`.

## What was built

| Part | File | What it does |
| --- | --- | --- |
| Lane simulation | `public/strike-sim.js` | Deterministic fixed-step simulation shared by the server and the TV: 240 integer ticks a second, a hard cap of 8 seconds (1,920 ticks), gutters, a settled threshold, ball–pin and pin–pin collisions, toppling and pin attribution. Each step uses only `+ − × ÷`, `Math.sqrt`, `Math.min/max/abs` (all exactly rounded), so the TV's re-run is bit-identical to the server's. |
| Meters and launch | `public/strike-meters.js` | The seeded start spot and perfect zone for each frame and ball (same for every bowler), the four control styles, the swinging arrow and sliding power bar as pure functions of time (triangle waves), and `launchFor`, which turns an aim and power into a launch. Inside the zone the ball goes at the ideal speed ("Perfect!"); outside it a smooth, deterministic penalty: too soft is slower and fades towards the nearer gutter on the oil, too hard skids and carries the pins less well. No hidden randomness. |
| Scorecard | `public/strike-score.js` | Standard ten-pin scoring for 3, 5 (default) or 10 frames, with the final-frame bonus balls. A strike or spare shows its mark with the running total blank until its bonus balls are bowled. |
| Room adapter | `strike-room.js` | The authoritative match: bowling order, active bowler, throw IDs, spot and zone, one simulation per throw, stored receipts for retries, Bowl later / Finish without them, replay and idle timers, ranks and the whitelist public view. |
| Server wiring | `server.js`, `room-handover.js`, `game-night-settings.js` | Settings (`strikeFrames`), routes `POST /api/rooms/:code/strike` and `/strike-absent`, `/advance` (skip replay), start, rankings, finish ranks, presence publishing, captain cover, sealed-handover TRANSIENT timers, clock shift on restore and `resumeTimers`. Game Night playlists accept `strikeFrames`. |
| TV and phone views | `public/strike-view.js`, `public/strike-night.css` | The phone's lane picture, style chooser, meters and Stop button; the TV's HUD, call, flat lane, compact scorecard, absent-bowler controls, skip and final scores. Loaded lazily (`public/view-loader.js`). |
| 3D alley | `public/strike-alley.js` | three.js alley for the TV only: maple lane with target arrows and guide dots, half-pipe gutters, capping boards and kickbacks, five lanes, pin deck, pit and masking panel, ball return, seating, an overhead scoreboard and warm and neon lighting; lathe pins with neck stripes and sphere balls in each player's colour. The camera starts behind the ball, follows it, cuts to a pin-deck close-up, and plays a slow low-angle replay on a strike. |
| Registration | `released-games.js`, `public/game-config.js` and the identity, launcher, carousel, learning, guide, scene, live-art and cover files | `strike` was the 31st registered game on its own branch (32 tiles with standalone Marble Race); on the integration branch `claude/new-games-integration` it is one of four new games, making 34 (35 tiles). Party shelf, 1–8 players, not After Hours. |

## Phone, TV and authority

- **The phone measures, the server decides.** The arrow and the bar are pure functions of the time since they started. On Stop the phone reads its own monotonic clock from the press event (`pointerdown`'s `event.timeStamp`, or the click's for keyboard and D-pad) and sends `{game, throwId, aim, power, style}` only. A slow phone or dropped frames cannot change a value, and network latency cannot affect a throw.
- **The server applies the spot and zone itself.** Any spot, zone or pins a client sends are ignored. It checks the authenticated bowler is the active one, the throw ID is the current unused one, the style is known (and unchanged within a frame) and the values are finite and in range (Pick must use one of its seven arrows). It runs the simulation **once**, stores the pins and publishes. A retried throw ID gets its stored receipt (`duplicate: true`) and never rolls a second ball.
- **The TV re-runs the stored throw only to animate it**, timed from the server's roll time, and at rest always draws the pins the server stored. While a ball is rolling, that ball is left off everyone's scorecard so the crash is seen first; the phones show the result once the ball reaches the pins.
- **Same chance for everyone.** The start spot and perfect zone come from the match seed, frame and ball, so every bowler faces the same spot and zone on the same ball. Equal totals share a place.
- **Control styles** (scores rank together; the frame shows the style's icon): Standard; **Pro ★** (faster bar, narrower zone); **Steady ◷** (half speed, wider zone); **Pick ☰** (seven arrows, then Gentle, Firm or Perfect). The phone remembers the last style (local storage, per viewer only); a style is locked for the rest of a frame once its first ball is bowled.
- **Absent bowlers.** After the usual reconnect grace the TV host (or the captain, while the TV itself is gone) can choose **Bowl later** (their frame waits at the end of this frame round, with no penalty) or, once only absent bowlers are left in the round, **Finish without them** (shown as "did not finish", left out of placings and Game Night stars, as Hot Potato's eligible entrants). There is no automatic throw. A 45-second idle nudge appears on the TV.
- **Late joiners watch**, with no match data on their phone, and join the next game.
- **Recovery.** A phone that refreshes mid-turn gets the same throw ID; its chosen style (and an aim already stopped) come back from session storage, and the meter restarts. Room state is plain data. The replay and idle timers are in `TRANSIENT`, re-armed by `armStrike` from `resumeTimers`, and a restored room shifts the roll and nudge clocks by the time it was away, so a replay part-way through carries on.

## Rulebook checked

Scoring was checked against the **United States Bowling Congress (USBC) *Playing Rules and Commonly Asked Questions*, Chapter 2: USBC General Playing Rules**: Rule 2a (a game is ten frames; two deliveries a frame unless a strike; three deliveries in the tenth frame after a strike or spare) and Rules 3a–3f (strike: 10 plus the next two deliveries; double; triple; spare: 10 plus the next delivery; open frame; perfect game 300 from twelve strikes). The worked scoring example in that chapter (X X X 7-2 8/ F-9 X 7/ 9- X X 8, totals 30 57 76 85 95 104 124 143 152 180) is a regression test (`test/strike-score.test.js`).

The copy read was a public mirror of the USBC PDF (`bookofthrees.com/media/Rules_USBC.pdf`); the edition year is not printed on that copy. The current 2026–27 rulebook link on bowl.com returned "not found" when checked on 13 December 2026, and bowl.com's "Keeping score" page agreed with the rules above. **A match of 3 or 5 frames treats its own last frame as the tenth** (bonus balls there); this adaptation is ours, not a USBC rule.

## Decisions taken in this build

The brief left sixteen owner questions open (fourteen when this build started; Last Pin Standing and Final Pin were added to the brief on 13 December while it was under way). The caller's build instruction settled these; the rest stay open for stage 2:

1. **Match length:** 3, 5 or 10 frames, default 5.
2. **Scoring:** proper strike and spare scoring only (no "Pins only" mode yet).
3. **Realism:** straight balls, no curve or spin. Too soft fades towards the gutter on the oil; too hard skids.
4. **Randomness:** none. The same aim and power against the same pins always give the same result.
5. **Styles:** Standard, Pro, Steady and Pick rank together, with an icon.
6. **Idle players:** no automatic throw; Bowl later and Finish without them only.
7. **Waiting players:** phones stay quiet (no "Call it").
8. **Name:** built as "Strike Night"; renamed **Pinfall Party** on 13 December 2026 after the name-clearance check (display names only; the game id `strike` and file names are unchanged). **The official register searches are still needed before public release.**
10. **Moving start spot:** the ball's start spot moves (nine seeded spots across the lane); the Stop button stays put.
11. **Perfect zone:** moves each ball (seeded, centre 0.55–0.85 of the bar). Pro is included.
14. **Stages:** Classic first; Pin Storm, Last Pin Standing, Final Pin and Teams later.

Other choices: the bowling order is shuffled once per match; the overhead scoreboard and the "Starlight Lanes" name are the game's own fictional venue; the TV's slow replay runs only on a strike (3 s at 0.35×); each result holds for 1.8 s before the next ball.

## Identity and assets

All original: the "Starlight Lanes" identity (plum night `#140a24`/`#22123a`, tangerine `#ff8a4c`, cyan `#5fe0ff`, cream `#fff4ea`; not Marble Race's yellow and purple), the cover (`public/covers/strike.webp`, `-small.webp`), the TV set (`public/live-art/strike-set.webp`), the phone scene (`public/live-art/phone/strike.webp`), the handset badge (a new sixth row in `public/live-art/controls/show-marks.svg`), the panel scene (`public/scenes/strike.svg`), the emblem, and every 3D texture (drawn in code). The display face is **Shrikhand** (SIL Open Font License 1.1, `public/fonts/shrikhand-OFL.txt`), recorded in [BRANDING_ASSETS.md](BRANDING_ASSETS.md#strike-night).

**No audio.** The host introduction, guide and narration lines are written only (`public/duo-intros.js`, `public/guide-scripts.js`, `public/narration-scripts.js`); they are **not recorded**, are not listed in `duo-recordings.js`, and How to play shows the illustrated guide with the optional device voice. There is no theme, title sting, game sound or film. Tests that asserted every game has recordings, a theme, a sting or a film now name Pinfall Party as the one exception, so nothing unrecorded is described as shipped.

## Tests

- `test/strike-score.test.js`: gutter game, all spares, perfect 90/150/300, strike then spare, consecutive strikes waiting for bonuses, the final frame, 3/5/10 frames, the USBC example.
- `test/strike-sim.test.js`: 1,000 bit-identical runs; recording and drawing rate never change the outcome (25–144 fps); every throw on a grid of aims, powers and frames settles inside the cap; a gutter ball touches no pins; a pocket hit with perfect power strikes; standing pins carry into the second ball at their final places; power penalties; meter purity and style speeds; seeded spot and zone identical and varied; a two-ball volley and a 91-pin bumpered rack; the arithmetic allow-list.
- `test/strike-room.test.js`: whitelist projections (no seed, keys, receipts or another bowler's throw ID; late joiner gets nothing); only the active bowler, stale/duplicate throw IDs, out-of-range and non-finite values, Pick arrows; retries answered from the stored receipt; server-applied spot and zone; scorecard waits during the roll; a full 3-frame match with a joint win; style lock; Bowl later; Finish without them with the captain covering a missing TV; refresh keeps the throw ID; idle nudge; skip permissions; sealed handover mid-replay drops and re-arms the timers.
- `test/strike-http.test.js`: setup validation, a full two-bowler 3-frame HTTP match with retries and skips, and a real keep/restore onto a new server mid-replay.
- `scripts/strike-night-browser.mjs` (CI: multiplayer **New games** group): a 1280×720 TV started and skipped with the D-pad, a 320 px portrait phone and an 844×390 landscape phone, Standard, Pick and Steady, a full match to the final scores, the reduced-motion flat lane resting on the stored pins, and the no-WebGL flat lane.

## Known limits

- **Not playtested.** Meter speeds, zone widths, the soft/hard penalties, pin action and the camera are tuned by simulation sweeps and screenshots only.
- **Physics is a 2D top-down model** (pins topple when struck hard enough or pushed far enough; they do not bounce off the side boards or the pit curtain, and pins lying down sweep neighbours with a larger radius). The 3D alley animates that model; pins fall in the direction they were struck.
- The 3D alley is drawn with SwiftShader in CI; it has not been seen on a real Fire TV. On a lost WebGL context or no WebGL, the flat lane shows the same result.
- No audio, film, Max and Poppy calls, or game sounds; no bots; no Pin Storm, Last Pin Standing, Final Pin or Teams; no "Pins only" scoring.
- The overhead scoreboard text in 3D uses the system font; the HTML HUD uses Shrikhand.

## Designed for stage 2

`simulate` takes any number of balls (`{id, x, y, vx, vy, drift, carry, mass}`) and any list of pins, credits each fallen pin to the ball or balls that toppled it (two balls in the same step share it), and `laneFor(rows, {bumpers})` widens the lane for a giant rack and adds bumpers. A 91-pin, two-ball smoke test runs inside the cap. Pin Storm and Teams need new room rules and views. Final Pin can pass the settled standing pins of one ball as the next ball's rack (the second ball of a Classic frame already does this). **Last Pin Standing needs one simulation addition:** balls do not yet collide with each other (bumpers already return balls to the lane).

## Status

| Step | State |
| --- | --- |
| Rules approval | Owner approved stage 1 on 13 December 2026 |
| Engine and privacy tests | Written and passing on this branch |
| UI and browser test | `scripts/strike-night-browser.mjs` passing locally; full `npm test` 1,811/1,811 (main: 1,774); existing browser suites re-run locally and passing (tv-all-modes, launcher, show-title-layout, film-library, film-picture, site-guide, tv-browse-legibility, lobby-picker, tv-home-remote, fire-tv, lazy-views, game-guide, carousel-info, phone-shell, game-night, card-table, bank, stuck-rooms, phone-captain, host-lobby-fit, screen-transitions). Not yet run in GitHub CI |
| Reviewed PR | None yet (branch committed locally, not pushed) |
| Deployed | No |
| Real-group playtest | No |
