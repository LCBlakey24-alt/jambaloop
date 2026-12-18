# Phone controllers and Game Night

Local Chromium captures using test players. The two 320×568 pairs show the same stages with different randomly assigned seats.

| Before | After |
| --- | --- |
| ![Pinfall waiting screen before](strike-before.webp) | ![Pinfall waiting screen with art, next turn and personal scorecard](strike-waiting-320.webp) |
| ![The last row is cut off](offer-before.webp) | ![All twenty locker choices](offer-pick-320.webp) |

[Pinfall at 390×844](strike-waiting-390.webp) · [Night Broker in landscape with one kept locker](offer-open-568.webp)

## Reproduce

Against a local server, run `node scripts/controller-fit-browser.mjs`. The script restores a waiting bowler and the active contestant on actual room sessions. It checks 320×568, 390×844, 568×320 and 844×390 including the initial pick, kept locker and opened ticket. The 20 choices fit the viewport and meet the 44 px target in those runs. The separate Night Broker browser test completed a three-phone Quick game. Game Night browser checks covered keyboard focus, discarding a suggested draft, keeping two different quiz configurations and moving to Way Off.

## Multiplayer rehearsal

`node scripts/game-night-load.mjs` starts its own disposable server. Each room played two short custom quizzes, then loaded a wheel lobby. The captain lost and recovered its stream each question. Retries left initial answers, scores and game transitions intact.

| Simulated phones | Slowest observed answer burst to TV stream |
| ---: | ---: |
| 2 | 209 ms |
| 4 | 188 ms |
| 8 | 177 ms |
| 12 | 195 ms |
| 20 | 187 ms |
| 30 | 406 ms |

These are single-run local observations from sending requests to seeing the answer count, including polling overhead. The harness uses test limits for joins. It measures neither screen paint nor a hosted service. The rooms ran in sequence. No production capacity claim follows.

The separate `scripts/games-recovery-simulation.mjs` run passed seven cases. Bloodmoon and Fork in the Tracks each ran with 6 and 12 players. Relic Riot ran with 6 and 12 individuals and 12 players on teams.

## Check on real devices

Try a small phone with enlarged text and a physical Fire TV remote. Rotate during a turn, let one phone sleep, then reopen it. Verify the next player can still play. Discard a suggested lineup, save a different one and switch to the next game. Check that the same names, captain and evening standings return.
