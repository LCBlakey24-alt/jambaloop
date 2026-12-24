# Marble Race drawn flat (24 December 2026)

Status: **in branch** (`claude/marble-flat`), browser-tested in Chromium, not merged, not deployed, not tried on a real phone, TV or Fire Stick. Marble Race is still locked as **Coming Soon** and stays locked until the owner has seen it and says to open it.

## Why

On 23 December 2026 the owner asked for every 3D view to go except Pinfall Party's bowling lane, because the flat racing view "looks quite good on its own". Marble Race was the last game still drawn in 3D ([the flat views record](FLAT_VIEWS_ONLY_2026-12-23.md)). It is the next locked game on the list after Symbol Dash and Pinfall Party.

## What was kept

Everything that decides a race is unchanged, and no test of it was altered:

- the server-owned, deterministic gravity race with no player controls ([gravity redesign](MARBLE_RACE_GRAVITY_REDESIGN_2026-12-06.md));
- the three courses, the 24 marbles, the shuffled grid, house marbles and the heat cut-off;
- fairness by grid slot, the room flow, reconnection and sealed handover;
- the small plan of the whole course (`flat-course.js`), which is still the corner inset.

## What changed

The picture. `public/marble-preview/road-view.js` draws the race as a **rolling road seen from above** on one 2D canvas:

- The course is straightened out. Distance along it runs across a wide picture (down a tall one) and the road's width runs the other way, both to the physics' own scale. A marble is drawn at its true size (0.34 m across).
- Every peg, bumper, divider, spinner, gate, fan, drop and bump is drawn where the physics has it. Gates and spinners use the state the server sends on the first row, so a gate is red only while the server says it is shut.
- A bend is drawn straight; its outside wall wears orange-and-cream racing kerbs, because that is the wall the marbles are thrown at.
- **The TV watches the leaders.** It pulls back to keep the pack in, but never further than 13 m of course (`widestShot`), so a marble is at least 20 px across at 720p. The first three are named. The plan of the whole course stays in the corner with every marble on it, and the race order beside it.
- **A racing phone rides with its own marble**, marked YOU, three tenths of the way along the picture with at least 5.2 m of road ahead. On an upright phone the race panel is taller than it is wide, so the road runs down the phone; on a short or sideways phone it runs across. A phone with no marble, or whose marble has finished, watches the leaders with the plan in the corner and the leader named.
- The name of each stretch stands beside the road like a sign, and is only put up where it fits whole between the road's wall and the edge of the picture. The page's caption names the stretch as well.
- The camera eases (about a third of a second). It is measured from the marble it follows, so it does not lag behind a moving pack, and it does not jump when the leader crosses the line and the next marble becomes the one followed. It goes straight to its place on the first frame, after a screen has been away, and for viewers who ask for reduced motion.
- The race clock is blended between the server's samples along with the marbles, so a spinner's bar is drawn where it was when the marbles were where they are drawn.
- A race is painted on every frame while samples arrive. If they stop (a lost connection), the picture settles for a second and a half and is left at its last frame, so a stalled page does not keep a phone busy.

The same view is used on the solo practice page.

## What was removed

- `public/marble-preview/course.js` (the three.js scene), `camera-fit.js` and the Kenney Marble Kit models in `public/marble-preview/assets/` (CC0; the record in [BRANDING_ASSETS.md](BRANDING_ASSETS.md) is kept as history). The Marble pages no longer load three.js or any model.
- `test/marble-camera.test.js`, `test/marble-hood.test.js`, the camera half of `test/marble-pack.test.js`, and the browser checks `marble-course-budget-browser.mjs`, `marble-finishes-browser.mjs` and `marble-broadcast-browser.mjs`. They tested the 3D scene only.

Pinfall Party is now the only screen that loads a 3D library (`test/tv-immersive.test.js`).

## Checks

Run on this branch on 24 December 2026, in Chromium 1280 × 720 for the TV and 390 × 844 phones unless a size is named. All passed.

- `test/marble-road-view.test.js` (8 tests): whole seeded heats on all three courses with 4, 12 and 24 marbles through the camera (leader always in the picture with road ahead, the road fits across, the pull-back limit past the wide start hopper); a phone's marble stays three tenths along; the painter draws pegs where the layout has them, gates as the server says, names for the first three, YOU on a phone; the mounted view eases and does not jump; no 3D code is left on the Marble pages.
- `scripts/marble-preview-browser.mjs`: a whole practice race on a TV, a phone, a phone with reduced motion and a TV with WebGL switched off.
- `scripts/marble-room-browser.mjs`: one mode, WebGL switched off, real clock, ordinary screens (the third phone asks for reduced motion). Host from the home shelf, three phones and a spectator, the flat picture on each (shape, painted, marble size once past the start hopper, no scrolling, camera moving), reconnect, finish, rematch, back to the lobby, and a solo filled heat. Also run with 320 × 568 phones.
- `scripts/marble-room-layout.mjs`, `marble-remote-browser.mjs`, `marble-guide-browser.mjs` and `marble-abandoned-browser.mjs`: unchanged checks, all pass against the flat picture.
- The Marble workflow no longer has a `broadcast` job; `fallback` plays the room on a 320 × 568 phone and runs the room layout check.

The start hopper is 4.9 m wide for the first 4.5 m of every course, against 3.2 m at most afterwards, so the opening shot stands further back and a marble is about 18 px across on a 720p TV until the pack is through it.

## Known limits and ideas, not built

- With a big field strung out over the course, most marbles are behind the TV's picture; they are on the corner plan and in the race order. A "director" camera that cuts to the busiest group is an idea for later.
- The corkscrew is a long stretch with little on it. Chevrons or scenery beside the road would help.
- Marbles show their colour and mark, as the race order does. The 3D finishes (glass ribbon, ceramic stripes, stone) went with the 3D scene.
- The sound is unchanged and has not been re-checked against the new picture.
