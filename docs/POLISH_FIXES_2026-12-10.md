# Polish fixes, 10 December 2026

The owner approved the "Judgement calls" items from [the party bug hunt](BUG_HUNT_PARTY_2026-12-09.md) and [the quiz bug hunt](BUG_HUNT_QUIZ_2026-12-09.md). They were fixed on branch `work/polish-judgement`, which starts from 39e2bed. The branch is local only: it has not been pushed, merged or deployed.

| # | Item | Fix | Evidence |
|---|------|-----|----------|
| 1 | Relic Riot TV, 12 players: the damage chip covered a shortened name | The chips now have their own grid column beside the name (`public/relic-riot.css`). They are no longer absolutely positioned. | `scripts/relic-riot-browser.mjs` now fails if any chip overlaps a seat name. It passes all 4 scenarios. |
| 2 | Marble Race, short landscape phones: 33px header links and a 9.9px "Course" label | The header links are 44px in both short layouts (`room.css`). The label is now at least 11px (`brand.css`). The race area does not shrink, because the header was already 44px tall. | `scripts/marble-room-layout.mjs` checks the 11px label floor and the 44px links. It passes all 44 layouts. |
| 3 | Marble practice page, 1280×720: eyebrows of 10.6–11.8px | In windows of 1100×600 and larger, the small labels use TV reading sizes of 16px at 720p, scaling with height (`preview.css`). | `scripts/marble-preview-browser.mjs` checks the label floor. It passes. |
| 4 | Late joiner on the results screen read "underway" | Already handled on the base by commit 30c9462. The wording now says the game "has just finished and its results are being shown". | `scripts/finale-shell-browser.mjs` checks the new wording. A unit test pins it. |
| 5 | "Game night standings" wrapped to three lines | Already fixed on the base by commit 30c9462. | Checked again with `finale-shell-browser`. |
| 6 | Punchline Party, 1440×900: the writing panel was 7px too tall | A new measure-then-step fitter, `fitHostWriting` in `question-fit.js`, shrinks a long prompt in up to four steps (`tv-immersive.css`). It also applies to Fill the Blank. | `screen-phases-party-browser punchline` at desk1440 showed the 7px cut before the fix and passes after. `punchline-show-browser` passes. |
| 7 | Without WebGL, three.js logged console errors before the fallback | New `public/webgl-support.js` probes WebGL2 once. Marble practice, the Marble room, Dice/Board and Quiz Race all check it before importing three.js. | Before the fix, Dice, Quiz Race host and Quiz Race phone logged "Error creating WebGL context". After it, none do. `marble-preview-browser` (no-WebGL case) confirms course.js is never fetched and there are no console errors. `marble-room-browser --flat` passes. A unit test pins the guard order. |
| 8 | Host finale: the "Review N questions" control was 22–26px tall and could be cut | The summary is at least 44px tall. New `fitHostResults` steps the headline down and sizes an open review list to the panel (`host-viewport.css`, `question-fit.js`). | A new section of `finale-shell-browser` checks Classic, Knockout and Board at 1280/1920 TV and 1366/1440 laptop sizes. It passes. |
| 9 | Board Race finale: the individual list had no label | Board Race now shows an "Individual quiz points" heading above the ranking. | Checked in `finale-shell-browser` and pinned by a unit test. |
| 10 | Top Answers: the final list was cut by about 11px at 720p | The final scores sit up to three in a row, and a list of six or fewer is never clipped (`top-answers.css`). | `top-answers-browser` showed the 11px cut before the fix. It now checks that no row is clipped, off screen, or under the controls, and passes. |
| 11 | Order-question arrows were 42×40 on the phone deck | The arrows are now 44×44. The row height is unchanged (`mobile-deck.css`). | `short-phone-browser` asserts the arrows are at least 44px. It passes. |
| 12 | Board Race phone: "Space 5 · 0 pts before" was 10.2px | The line is now 11px (`score-break.css`). | Measured at 11px at 320, 390 and 844 wide. A unit test pins it. |
| 13 | Landscape phone home (844×390): reaching Join needed a scroll | Sideways phones get a two-column home and a two-column join form (`phone-simple.css`). | A new section of `phone-home-browser` covers 844×390, 740×360, 667×375 and 568×320. Before the fix, Join ended at 405px; it now sits on screen. `test/phone-home.test.js` now checks selectors inside the media block. |

New unit tests are in `test/polish-judgement-2026-12-10.test.js`.

## Test results

The full `npm test` ran 1650 tests: all 1650 pass.

These browser suites passed on a local server:

- relic-riot
- marble-room-layout
- marble-preview
- marble-room (flat)
- top-answers
- finale-shell
- screen-phases-party (punchline)
- screen-phases (board, classic)
- short-phone
- phone-home
- punchline-show
- host-pause-mouse
- host-question-fit
- live-layout
- board-team
- tv-all-modes
- host-lobby-fit
- phone-ballot

## Left as they are

These were outside the approved items, so nothing was changed:

- The number-scroller buttons on the phone deck are 44×41.
- The score-break pager buttons are 36px.
- At 568×320, the name placeholder in the join form is cut.
- In Board Race at 720p, a review that has been opened falls back to a short scroll inside the panel, at least 64px tall.
