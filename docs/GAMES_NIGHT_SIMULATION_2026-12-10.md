# Games-night simulation and recovery review — 10 December 2026

The starting point was live/main `e48ab19427e13cee7e5a6f43b03f683eec457db6`, after PR #223. This review uses real local room endpoints, live NDJSON connections and headless Chromium. Synthetic participants submit legal actions through their own authenticated controllers; tests do not replace the server's game state or scoring decisions.

The untouched starting checkout was retained for the full baseline Node run: all 1,652 tests passed with no failures or skips under Node 22. Fixes were made in a separate worktree, so changes could not contaminate that baseline. Final candidate CI, merge and deployment status belong in the accompanying pull request.

## Confirmed findings

| Finding | Reproduction | Change |
| --- | --- | --- |
| Sketch Sprint loses a held drawing gesture | Another player guesses correctly while the artist holds the pointer. The canvas is replaced; continuing the stroke reads detached bounds and sends a point at the far edge. | Retain the authorised same-turn canvas, restore pointer capture and discard queued actions belonging to a detached old board. |
| Delayed drawing actions reach a later turn | Hold the response to an accepted stroke, queue another stroke and Clear, then let the same artist return in a rematch. On main the old actions were submitted against the new turn. | Tie each queued action to its original canvas and discard it once that board is detached. The regression also checks that a fresh board remains empty and its Clear allowance is untouched. |
| More or Less loses keyboard focus | One phone focuses an unlocked answer, then another phone votes. The first phone's answer is replaced and focus falls to the document body. | Restore the same unlocked choice during same-phase redraws. |
| TV remote loses its highlighted action | Focus Top Answers' Advance control, then submit another player's poll. The control is replaced and Enter no longer activates it. | Preserve enabled Advance, timer and TV-focus controls through same-phase updates; never carry that selection into a new phase. |
| Team Showdown's final totals are obscured | At 720p with twelve players, team cards occupied y249–328 while the question review started at y277. The review covered roughly 50px, including the round-win totals. A three-team tablet case also failed. | Give the team totals intrinsic space, keep the replay actions together and allow the personal ranking and question review to scroll independently. |
| Startup masks an occupied port | A local restart attempt collided with an occupied port. Express 5 called the listen callback with an error; the callback read a null address and threw a TypeError instead of reporting the bind failure. A separate test deliberately occupying the port reproduced it. | Report `EADDRINUSE`, exit unsuccessfully and never print the readiness line. The new regression failed before the fix and passed after it. |

Sketch Sprint's small-screen toolbar also needed a usability adjustment: Clear could be below the initial viewport, although ordinary scrolling made it accessible. This is distinct from a blocked control or a scoring defect.

The existing Board Race absent-player regression relied on guessing option zero until it happened to be right. The same test failed in PR #224. It now selects a known authored answer through the normal controller endpoint and checks exact positive totals; its scoring and presence assertions were retained. More/Less's layout check now measures both answer rectangles atomically and asserts both fit, avoiding a detached-element measurement during live redraws.

## Reusable simulations

- `scripts/games-recovery-simulation.mjs`: full Bloodmoon and Fork games with six and twelve participants; six- and twelve-player free-for-all Relic Riot and twelve-player Heroes v Monsters. Checks actual disconnect grace, neutral TV streams, private phone recovery, fallback permissions, rejected stale actions, one-time scoring, final results and same-session rematches. It accepts a local `SITE` or starts its own server. It refuses public hosts.
- `scripts/games-night-rehearsal-browser.mjs`: six- and twelve-participant evenings covering Classic Quiz, Same Page, Team Showdown and a rematch, including two-, three- and four-team configurations. A real TV and two browser phones work alongside the other live seats. Checks private queued quiz content, avatar/name/captain continuity, refreshed locked answers, offline drafts, concurrent host/captain transitions and independently calculated evening stars.
- All four evenings completed: sixteen finished games and twelve TV/tablet finale combinations at 1280×720, 1920×1080 and 1024×768. The visible TV toolbar, expanded question review, last ranking entry and recap keyboard/focus interactions also passed.
- `scripts/sketch-browser.mjs`: real phone drawing, TV ink, secret prompts, exact scoring, held-pointer updates, delayed stroke/Clear responses across rematch and leaving during a gesture.
- `scripts/sketch-phone-browser.mjs`: the longest current drawing prompt, artist and captain roles, nine drawing controls of at least 44×44px, portrait/landscape layouts at 320×568, 390×844, 568×320 and 844×390, plus a simulated keyboard, preserved draft/caret and real submission. All eight layout cases passed.
- `scripts/live-control-focus-browser.mjs`: six keyboard/remote focus scenarios, including the existing Rare Find adjudication draft protections.
- Existing Fire TV browser checks cover TV recognition, home navigation, screen selection and restoring the hosted room after a simulated page-engine restart. These passed on the starting version.
- Existing `scripts/room-restore-browser.mjs` passed against the candidate: real server restart during a locked question; saved custom quiz, playlist and recap recovery; an open Marble Race resuming the same heat and marbles; and main/Marble legacy After Hours consent and keyboard-retry checks. No room seal keys were printed or changed.
- Existing history checks cover saved question IDs, related facts and creative/Brain exhaustion. All 20 targeted checks passed. Ordinary trivia's exhausted pool still uses shuffled reuse and can repeat a recent fact; this is an existing documented limitation, not a new regression fixed here.

New rehearsal scripts are registered in a separate CI job so their real disconnect waits do not crowd the existing controller job's time budget. Screenshots are uploaded with the browser jobs. Detailed focused evidence is in [the live-input review](LIVE_INPUT_FOCUS_REVIEW_2026-12-10.md), [the seven-game recovery record](GAMES_RECOVERY_SIMULATIONS_2026-12-10.md), [the full evening rehearsal](SHOWDOWN_NIGHT_REHEARSAL_2026-12-10.md) and [the Sketch fixes and phone captures](SKETCH_SIMULATION_FIXES_2026-12-10.md).

## Pending development and limits

PR #224 was reviewed separately at `0395b75766c82b03c56efbfe0d21334ffa07de81`. It starts before PR #223, has conflicting text and portrait files, and had two failing CI suites at review time. Its new TV, content and illustration work is not silently merged by this simulation fix. The existing painted Relic portraits are preserved. The Board fixture improvement and More/Less measurement improvement can be carried into that integration without discarding its features.

The simulations establish specific browser and server behaviours. They are not twelve physical phones, a physical Fire Stick/Silk performance test, a human balance assessment, or proof that every phase of every game is accessible. Real device keyboards, background suspension, sofa-distance reading, native 3D frame rates and a group playtest remain important. No new content, factual-verification claim, capacity increase or gameplay rule change is included in this work.
