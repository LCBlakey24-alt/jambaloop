# Jambaloop on the TV and on phones

Captures from local Chromium with test players. No live rooms or real player data were used.

## Pinfall Party

The camera now includes the ball and grip at address. A continuous neon mural fills the wide shot. The raised gutter edges have been turned down into troughs. Scoring, flight and collisions still come from the same server roll.

| Before | After |
| --- | --- |
| ![Classic lane with cropped ball](alley-before.webp) | ![Ball visible in front of the new panoramic star mural](alley-after.webp) |

The Fire TV profile keeps the controls, score and SVG at CSS resolution. Only the 3D buffer is capped. The camera sleeps when it settles and wakes on state change, resize or context loss. The extra masking panels reuse one sign texture. Classic now draws ten pin instances for the opening rack.

| Chromium measurement | Before | After |
| --- | ---: | ---: |
| Idle bowling frame requests in 1.6 seconds | 73 | 0 |
| Lane buffer on 1280×720 display at 1.5 DPR | 1776×720 | 1130×458 |
| Lane buffer after resize to 1920×1080 | 2688×1093 | 1128×459 |

The browser test forces WebGL context loss and checks the flat lane becomes visible. The Fire TV user agent exercises the compact profile. SwiftShader startup varied with competing work on the test computer. These samples do not measure Fire Stick frame rate, heat, input latency or startup speed.

## Marble Race

The whole-course shot skips the hidden driver shell. The driver's view still includes the shell. Transparent planar rings draw in a single pass, with either face visible. Physics and camera targets are unchanged.

| Course | TV draw calls, before → after | Driver draw calls, before → after |
| --- | ---: | ---: |
| Switchback | 84 → 72 | 42 → 39 |
| Whirlpool | 80 → 68 | 32 → 30 |
| Cascade | 83 → 71 | 47 → 43 |

These counts come from one forced WebGL frame per camera per course. The TV loaded 95,642 bytes of unique model resources in each measured scene, down from 107,482. Driver resources stayed at 107,482 bytes. The scripted SVG map sample with twelve racers across three courses reduced attribute writes from 15,120 to 2,750 across 180 updates. These are operation counts.

## Phone controllers

| Brain Ladder, 320×568 | More or Less, 390×844 |
| --- | --- |
| ![Personal lives, progress and captain controls](quiz-fit-brain-pick-320.webp) | ![Balance illustration and two large comparison cards](quiz-fit-moreless-pick-390.webp) |

![Brain Ladder reveal in landscape with the captain button in view](quiz-fit-brain-result-568.webp)

The phone shows the chosen letter while the answer is private. After the reveal it explains the outcome, including reprieves and shared finishes. The browser checks cover choosing, locking and revealing at 320×568, 390×844, 568×320 and 844×390. At both portrait sizes the checks also insert all 600 Brain Ladder puzzles and all 308 More or Less comparisons into the live captain layout. They check that the clock fits below the controls. Text zoom and physical devices still need testing.

## Game Night

![Poster and same-room next game control](broadcast-next.webp)

![Eight players share first place in the test evening](broadcast-champions.webp)

The panel announces completion after the final result. The recap keeps the full list for larger ties. The new artwork animates briefly when motion is enabled.

## Reproduce

Use Node 22 and the browser runner described in the repository. Start a disposable server with `PORT=32000 node server.js`. Set `SITE=http://127.0.0.1:32000` and `CHROME_BIN` to the Chromium executable. Run each script separately to avoid competing software renderers.

- `node scripts/strike-budget-browser.mjs`
- `node scripts/marble-course-budget-browser.mjs`
- `node scripts/quiz-handsets-browser.mjs`
- `node scripts/game-night-browser.mjs`
- `node --test test/strike-render.test.js test/marble-map-updates.test.js test/quiz-handsets.test.js test/night-presentation.test.js`

For the next physical playtest, start cold on a Fire Stick. Check that the active bowler sees the same pins as the TV, then resume after putting one phone to sleep. Play a simultaneous Last Pin Standing volley and a full Marble Race. Rotate the captain's phone during a question, then load the next game with the remote. Confirm that no one needs to join again.
