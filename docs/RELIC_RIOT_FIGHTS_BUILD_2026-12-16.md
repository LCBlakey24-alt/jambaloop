# Relic Riot fights on the TV: build note (16 December 2026)

**Status: built on the local branch `claude/relic-riot-fights-build` and tested in this sandbox. Not pushed, not reviewed, not merged, not deployed.** It follows [the brief](BRIEF_RELIC_RIOT_3D_FIGHTS_2026-12-16.md) and the owner's choices in the "Relic Riot fights" table of the owner direction record of 16 December 2026. The look test in `prototypes/relic-riot-fights/` is unchanged; nothing was deleted from it.

## What was built

The Relic Riot TV now draws the game as an arena: the characters stand as their card figures across the middle of the screen, each with a plate above it carrying the player's name, character, health, shield, cards and guard. When a play reaches another player, or the lap storm hits, the figures act it out. Below the arena a caption holds the card that was played, what happened and whose turn it is.

- **Presentation only.** No rule, scoring, deck, timer or turn changed. `relic-riot-game.js`, `card-table-room.js` and the phone views are untouched. Nothing waits for a fight: the phone's next turn, the TV's buttons and every timer run exactly as before.
- **Which plays animate.** Every card that reaches another player has a whole-body move (strike, quick jab, big lunge, magic bolt, heavy slam, shield steal, pickpocket, chains, both neighbours, help for a teammate), and the storm has its own. Self-only cards (Pocket Ward, Campfire Snack, Bright Idea, Iron Trellis and the rest) keep a short effect in place. Whoops's guard is a dodge, Madame Moth's a lamp glow, everyone else's a trellis wall.
- **Quick plays.** If a new play arrives while one is running, the running one jumps to its end and the new one starts. One update plays at most the last two fights; anything older is drawn settled.
- **Each play once per TV.** The first table a TV sees (a load, a reload, a reconnect after a long gap, a new game or a rematch) is drawn as it stands, with no fight. Presence and count updates carry no new event and change nothing.
- **Fallbacks.** Reduced motion: the flat picture, three still pictures per play ("1 · Before", "2 · The hit", "3 · After") and no movement. No WebGL, a maximum texture size under 2048, a lost graphics context, a drawing failure, or frames far too slow (median over a fight's first 31 frame gaps above 0.15 s): the flat picture, automatically. A TV that lost its context or proved too slow stays flat until it reloads.
- **Host switch.** "Fights on the TV" in the Relic Riot game settings (next to the battle type), on by default, saved like the other settings: in the room, in a queued Game Night entry, and kept for a "play again". Off brings back the seat-card layout exactly as it was.
- **Loading.** The fights code is five new modules that only a Relic Riot TV drawing the fights layout fetches (`public/relic-fights.js`, then `relic-fight-events.js`, `relic-fight-motion.js` and `relic-fight-draw.js`; `relic-fight-arena3d.js` and three.js only when the TV can draw 3D). About 90 KB of code before compression, plus three.js (about 2.1 MB uncompressed, the copy the game already serves at `/vendor/three.module.js`). The home screen still loads the same modules (the eager budget of 81 holds); phones never fetch any of it.
- **Identity.** Relic Riot's palette, Grandstander for names (`--id-display`) and DM Sans for words (`--body`). The arena, effects and the flat picture are drawn in code; the only images are the existing Moonmoss portraits, casting poses and card back. Recorded in `docs/BRANDING_ASSETS.md`. Nothing was bought or downloaded, and no dependency was added.

### Files

| File | What it does |
| --- | --- |
| `public/relic-fight-events.js` | Pure: works out each fight from the public table (move, actor, targets, guard style, effects, knock-outs, badges, "before" numbers) and remembers what this TV has shown. |
| `public/relic-fight-motion.js` | Pure: timings, the seat layout, where an attacker stands, the frame at any moment, the camera and the projection shared by the 3D arena, the flat picture and the plates. |
| `public/relic-fight-draw.js` | The figure faces (drawn in code round the existing portraits), the effect sprites and the flat 2D picture. |
| `public/relic-fight-arena3d.js` | The three.js arena: floor, rim, lanterns, backdrop, standing figures and effects. |
| `public/relic-fights.js` | The controller: keeps one arena alive across the TV's re-renders, places the plates and badges, schedules fights, picks 3D or flat, and watches for a lost context or slow frames. |
| `public/relic-riot-view.js` | The fights layout (`tvFightArena`): the arena slot with plain plates inside it until the arena arrives, and the caption. Loads the fights module on demand. Fights off keeps `tvArena`. |
| `public/card-table-view.js` | Hands every render of a Relic Riot TV to the fights module (not just a new revision), so the arena re-attaches after presence updates without replaying. |
| `public/relic-riot.css` | The fights layout. Every word in it is at least the TV text floor. |
| `server.js`, `public/app.js`, `public/night-settings.js`, `game-night-settings.js` | The "Fights on the TV" setting (`relicFights`, boolean, default on; anything else is refused). |
| `test/relic-riot-fights.test.js` | New unit tests (below). |
| `scripts/relic-riot-fights-browser.mjs` | New browser check (below), added to the Racing group (it has the most time to spare) of `.github/workflows/launcher-browser.yml` and to its paths filter. |
| `test/card-table-presentation.test.js`, `test/lazy-game-views.test.js`, `scripts/relic-riot-browser.mjs`, `scripts/relic-guide-browser.mjs` | Updated where the TV layout legitimately moved (below). |

## How the TV learns what happened, and what was added to public state

**Nothing was added to the public state.** The TV already receives the whitelist view from `relic-riot-game.js` `publicView()`: every seat's public numbers, `latestEvent` and the last eight events in `log`. Each played event already carries the player, the public card (`cardView`: key, label, icons), the chosen target, every effect (hit, damage, blocked, guarded, first-lap cap, shield lost or gained, healed, discarded, drawn, guard gained, returned), who was knocked out and the engine's message. Each storm event carries its damage, the players it hit and who it knocked out. That is everything a fight needs.

Why this is public-safe: the fights read only that view. A card that was taken or dropped face down shows only as a count (`▤ −1`) and a face-down card back; which card it was is never in the view, so the TV cannot show it. The TV still receives no hand, deck, draw order or receipt. The "before" numbers are worked backwards from the current public numbers by undoing the event's own public effects, so nothing is guessed or fetched.

Tests that prove it (`test/relic-riot-fights.test.js`):

- "privacy: the fights TV view draws only public numbers, and the public view gained no fields" checks every player's public keys are exactly the existing fifteen, that the fights TV markup contains no unplayed card id and no hand markup, that fights off keeps the seat cards, and that a phone never gets the fight slot.
- "whole engine games: …" plays six seeded engine games (2, 3, 5, 8 and 12 seats free-for-all, 6 seats teams) and checks every derived fight contains no hand or deck card id and no `hand`, `deck` or `receipts` field.
- `test/card-table-presentation.test.js` "relicriot shows only the public seats on TV …" now checks both TV layouts for hand markup and unplayed card ids.

## Where each item on the old TV went

| On the old TV (seat cards) | In the fights layout |
| --- | --- |
| Each seat's name | The plate above the figure (and on the figure's own card) |
| Character name | The plate's second line, and the figure's card; 10 to 12 seats drop it from the plate (the figure still shows it) |
| Portrait | The figure itself (the casting pose for the player whose turn it is, as before) |
| Health ♥ and the health bar | The plate's numbers and bar |
| Shield ◇ | The plate's numbers; a shield bubble on the figure during a fight |
| Cards in hand ▤ | The plate's numbers |
| GUARD | The plate's GUARD tag |
| Whose turn (PLAYING NOW, gold seat) | The plate's "Playing now" and gold border; the figure holds its cast pose; and the caption's big name with "… is choosing · n plays left" |
| Team side (Heroes / Monsters colour and tag) | The plate's side colour and tag |
| Knocked out | The plate greys and says "Knocked out"; the figure falls backwards and stays down, greyed |
| Change badges (♥ −2, ◇ −1, SAFE 1, BLOCKED, ♥ +2, ◇ +2, GUARD UP, ▤ ±n) | The same words in the same order on the plate, popping at the moment of the hit; between fights the latest play's badges stay on, as before. Added: ↻ GO AGAIN on the player. |
| Last played card (with its print) | The caption's card, print beside the words; after a storm, a storm card |
| The engine's message | The caption's first line (until the hit lands it shows only "Sam plays Lantern Lunge.", then the full message) |
| Two earlier lines | One earlier line (space) |
| First-lap or big-table rule | The caption, as before |
| Lap and battle type | The caption ("FREE-FOR-ALL · LAP 3") and the heading |
| Storm line | The caption, as before |
| Reconnect banner and Pass disconnected turn | Unchanged, below the arena |

## Measurements

Measured with the page's own counters (three.js renderer info) at the busiest moment of each play: the TV at 1920 × 1080, twelve plays each, sampled every frame for 3.2 seconds after each play, in this sandbox's software WebGL (SwiftShader). Texture memory is the brief's estimate: width × height × 4 bytes, plus a third for mipmaps, over every texture uploaded; MB here means 1,048,576 bytes. Ranges are the least and most busy plays.

| Table | Draw calls | Triangles | Textures | Texture memory |
| --- | --- | --- | --- | --- |
| 3 players | 22–32 | 1,785–1,961 | 8–12 | 10.5–12.9 MB |
| 5 players | 32–41 | 2,319–2,493 | 9–14 | 12.3–16.6 MB |
| 8 players | 47–56 | 3,120–3,294 | 12–17 | 17.9–23.6 MB |
| 12 players (at rest and after one play, not the busiest) | 65 | 4,184 | 15–18 | 25.0–27.5 MB |

All inside the Fire TV budget the brief uses (at most about 48 MB of textures and 100 draw calls). Lower than the look test because the floor is 512 × 512 and the backdrop 1024 × 256 (halved), and the lanterns and rim are instanced. Frame rate in this sandbox means nothing for a real TV: **not checked on a Fire TV Stick.**

## Tests

- `test/relic-riot-fights.test.js` (18 tests): every card the brief lists maps to its move and every other card is self-only; help for yourself stays home; the three guard styles; targets (one rival, both neighbours from the effects, everyone for the storm); badges match the classic order and words; "before" numbers undo exactly the event's effects; the opening line names the card but not the result; whole seeded engine games (each play animates at most once, the last fight's "after" numbers equal the server's, presence updates replay nothing, no private card ids); reload, long gap, new game and revision going backwards all settle with no fight; at most two fights from one update; a new fight replaces the running one and an idle frame is exactly the server's numbers with every figure at home; reduced motion gives three frozen stills; knocked-out figures lie back and an attacker's standing spot keeps clear of every other figure at 7, 8 and 12 seats; the camera fits 2 to 12 seats; the host setting; privacy; every old TV item is in the new markup; the server's setting validation.
- `scripts/relic-riot-fights-browser.mjs`: a real room through the ordinary API with four players, three of them on phones (the early plays are tapped on the phones; the rest, and every play by the fourth player, go through the same authenticated route), and four TVs on the same game: 1280 × 720 and 1920 × 1080 drawing 3D, one preferring reduced motion, one with no WebGL. The characters are fixed (Snaggle, Whoops, Bramble-8, Madame Moth) and a scripted player goes looking for the moments; it plays (with a rematch if needed, up to four games) until it has seen a shield steal, a guard, a knock-out and the lap storm. Card draws are random, so this can still miss: an engine-only simulation of the same player reached all four within four games in 995 and 998 of 1,000 runs (with three players, 971 of 1,000, which is why there is a fourth). After every play, on the 1280 TV and the reduced-motion TV, the plates must show the server's numbers once the hit lands, and no more than two fights may play from one update; at each moment and at the end, all four TVs are checked settled. Each check point asserts no page scroll, nothing outside the stage, no clipped numbers, and every visible word at least the TV text floor (16 px at 720, 24 px at 1080). It reloads the 1280 TV part-way and checks nothing replays, and that a phone reconnecting plays nothing. It checks the reduced-motion TV shows its stills and is flat ("reduced-motion"), and the no-WebGL TV is flat ("no-webgl"). Three final runs here all passed, in 136, 156 and 417 seconds (one, one and three games). That is over the brief's "about two minutes": a game where the moments come late needs a rematch, and each game costs about two minutes with four TVs drawing in software WebGL.

### Results on 16 and 17 December 2026 (this sandbox)

- `npm test`: 1,878 tests in 20 suites, 1,878 passed, 0 failed, 0 cancelled, 0 skipped (run twice, the second after the last change).
- `scripts/relic-riot-fights-browser.mjs`: passed three times in a row after the four-player change; earlier three-player runs missed a moment in 3 of 7 runs, which led to that change.
- `scripts/relic-riot-browser.mjs` (fights off): passed, 2, 6 and 12 players free-for-all and 12 Heroes v Monsters.
- `scripts/relic-guide-browser.mjs`: passed after its selector change.
- `scripts/card-table-browser.mjs`: passed.

### Existing tests and scripts changed, and why

- `test/card-table-presentation.test.js`: three tests about the seat cards (the last card after a storm, the seat badges, the portraits) now ask for fights off, because the seat cards are the "off" layout now; the privacy test checks both layouts.
- `test/lazy-game-views.test.js`: the five new modules are listed as not loaded with the home screen and as versioned in the import map.
- `scripts/relic-riot-browser.mjs`: creates its rooms with fights off, so it keeps checking the seat-card layout it was written for; the fights layout has its own script.
- `scripts/relic-guide-browser.mjs`: waits for either TV layout when the cards are dealt.

## Pictures

In `docs/relic-riot-fights-2026-12-16/` (JPEG, about 2.0 MB in all). The "before" and "after" rooms are separate games, so the characters differ.

- `before-5-seats-seat-cards-1280.jpg`, `before-12-teams-seat-cards-1920.jpg`: the seat-card TV (now the "off" choice).
- `after-5-seats-arena-1280.jpg`: the arena at rest.
- `after-5-seats-relic-rattle-mid-fight-1280.jpg`: a strike in progress; the caption shows only the opening line.
- `after-12-teams-parcel-pounce-1920.jpg`: twelve seats, Heroes v Monsters, plates in two staggered rows.
- `after-7-seats-knock-out-falling-1280.jpg`, `after-7-seats-knocked-out-lying-back-1280.jpg`: a knock-out at seven seats.
- `after-3-seats-shield-steal-settled-1280.jpg`, `after-3-seats-guard-settled-1920.jpg`, `after-3-seats-lap-storm-settled-1920.jpg`: the browser check's moments, settled.
- `after-3-seats-flat-no-webgl-1280.jpg`: the flat picture with no WebGL.
- `after-5-seats-reduced-motion-still-1280.jpg`: the reduced-motion still "2 · The hit".

## Rough edges

- **The browser check's length.** It runs 2 to 7 minutes here, longer than the brief's two minutes, and depends on random card draws; a simulated miss rate of about 1 in 300 remains. It joins the Racing group, which ran in about 5 of its 18 minutes before this was added.

- **The finishing blow is not acted out.** When a play ends the game, the result screen replaces the arena at once (so the TV's Play again controls are immediate), and the arena is gone before that fight could play.
- **Badges at 10 to 12 seats.** A player's badge stack can sit over the plate in the row above it for a moment.
- **Three seats.** The two outer figures turn in sharply towards the middle and stand close to the camera, so they look large and angled.
- **Long names** shorten with an ellipsis on narrow plates (10 to 12 seats at 1280 × 720).
- **"Before" numbers across quick plays.** When two plays arrive in one update, the first one's "before" numbers are worked back through both events; a card drawn at the end of a turn between them is already in the numbers. The plates always end on the server's numbers.
- **Slow-frame check.** It only runs while a fight plays, and a TV is only moved to the flat picture after a fight has started slowly.
- The 3D was only seen in software WebGL here; colours, light and speed on a real TV may differ.

## Not checked

- A real Fire TV Stick (or any real TV): frame rate, texture limits, a lost context, legibility from a sofa.
- Real phones.
- A real group playing a whole game with fights on.
- Screen readers on the arena (the arena is a labelled group, each plate has an `aria-label` with its numbers, the drawing is hidden from them, and the caption's status line is unchanged).
- Other browsers than Chromium.
