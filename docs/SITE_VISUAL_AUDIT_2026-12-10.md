# Site and game presentation review — 10 December 2026

This review started from `main` at `39e2bedad63392260fb2fd81d6f71610e0851d0e`. It checks the existing collection rather than replacing its design system. The site has 30 standard room modes and a separate Marble Race route. Screenshots were taken during the work on `feature/dec10-game-art-and-replayability`; the focused checks below distinguish reproduced starting issues from changes made during the review.

## Scope and evidence

The broad Chromium pass used actual rooms, the normal join/advance endpoints and authenticated host/player projections. Each standard mode had at least three joined players, or its higher minimum. The TV was 1280×720, with an ordinary phone at 390×844 and then 320×568. No fabricated game state was injected for the opening-stage captures.

The pass checked JavaScript exceptions, horizontal overflow, the visible phone header, successful live artwork requests and the separation between compact phone artwork and full TV backgrounds. The diagnostic script was an untracked copy of `scripts/tv-all-modes.mjs`, limited to these viewports and with bounded screenshot waits. Existing repository tests were not relaxed to accommodate findings.

| Group | Games reviewed | Observed presentation |
| --- | --- | --- |
| Trivia and dice | Classic Quiz, Spin the Wheel, Board Race, Dice Rally, Knockout | Question/answer stages, category wheel, board turn and bank-or-ride stage |
| Writing and choices | Punchline Party, Fill the Blank, Fork in the Tracks, Spot the Bluff, Same Page, Floor Time | Private reply/card controls, team track building, waiting and speaking stages |
| Action and team | Hot Potato, Quiz Race, Team Showdown, Catch Up, Sketch Sprint | Holder question, race, team question, ready teams, live drawing/guessing |
| Mystery and puzzles | Bloodmoon, Spotlight Wheel, Brain Ladder, Shade, Don’t Look! | Private role brief, contestant introduction, puzzle, colour grid and speaking-round introduction |
| Survey and estimates | Top Answers, Rare Find, So Close, Way Off, More or Less | Private poll, validated-answer entry, number ruler and comparison choices |
| Table games | Grid Gambit, Bank, Relic Riot, Colour Circuit | Topic board, opening card, character selection and private hand |
| Separate race route | Marble Race | Starting grid, course map, personal race status, final standings and shared-lobby return |

All 30 standard modes reached their TV stages. After the Grid asset fix, every mode passed the phone JavaScript, width and compact-art assertions at both portrait sizes. Quiz Race's completed phone pass used the existing no-WebGL fallback. Its native 3D TV stage was captured, but the subsequent software-rendered phone screenshot stalled and was interrupted; that run is not a native 3D performance or camera validation.

The existing `scripts/marble-room-browser.mjs --flat` also passed a complete three-player game: home launch, ordinary room-code join, private marble selection, course selection, race, phone refresh/reconnect, final results, rematch, return to the original room and the captain's shared-picker re-entry. It retained the same room and player sessions and reported no JavaScript exceptions. Its TV was 1280×720 and phones 390×844. This validates the supported no-WebGL/reduced-motion path, not native marble physics rendering or phone POV frame rate.

The home-to-join flow was also captured at 390×844 and 320×568, including the real captain lobby. Main audit captures and logs are temporary runner artifacts under `/dev/shm/jambaloop-dec10-qa/`, with names such as `screens/tv-brain-1280x720.png`, `screens/phone-soclose-320x568.png`, and `screens/entry-lobby-320.png`. They are not permanent public links. Focused implementation reports and their checked-in previews are linked below.

## Findings and changes in this branch

### Shared phone shell

The 320px lobby retained a bright generic blue surface even when the selected show had a very different palette. Source/review dates occupied two visible paragraphs above the main controls. During gameplay the Report and Home text buttons left very little room for a game title, especially beside a timer.

The shared phone work in `public/app.js`, `public/game-views.js` and `public/phone-simple.css` gives the lobby the selected show's existing colours, border treatment and cover art. Source dates remain available inside the existing instructions disclosure. Minimum-player and After Hours notices remain visible. The utility buttons now use labelled icons with 44px targets, preserving more title width. This changes presentation and hierarchy, not room permissions or join behaviour. The debate browser check now opens the phone guide before checking the editorial date, explicitly confirming that it starts hidden and remains available on request. Its existing assertion that opinion games do not claim factual verification is retained.

The focused phone-shell checks passed ten Node tests, the phone-home browser flow and a forced-colours check. The final short-phone browser pass is being rerun separately. One earlier navigation attempt ended with `ERR_ABORTED` during shared browser/resource activity; it was not a failed gameplay or layout assertion, and is not represented as a passing run here.

### Fork in the Tracks

The specific request for one track splitting into two has been implemented as an original illustrated junction, with six square live card mounts. The three selection stages, private phone choices and rotating Driver remain in place. The new plate is confined to the TV; phones retain concise ticket controls. See [the Fork implementation and verification report](FORK_JUNCTION_REVIEW_2026-12-10.md), including before/after captures and long-card stress checks.

### Grid Gambit

The old schematic background repeated a decorative grid around the actual 36-cell board. It was a clear mismatch beside the collection's richer illustrated show sets. The revised emerald/brass studio frames the functional board without adding another fake board. It retains the existing presenter, live topic icons and all cell actions. Narrow-phone topic choices use full-width rows to avoid splitting topic names into fragments.

An intermediate integration check found that the new CSS requested both the old and new compact phone images. This was repaired by consolidating onto the existing `phone/gridgambit.webp` path. An independent retry confirmed one compact scene request, no full TV backdrop request, no JavaScript errors and no horizontal overflow at 390×844 and 320×568. The existing full-board browser workflow also received word-fit assertions; its final result is reported with the implementation's test summary.

### Brain Ladder

The puzzle and answer rows occupied a small band within a large dark TV panel. This was readable but weaker than the presentation of Top Answers or Spotlight Wheel. The Brain-specific change enlarges the TV clue and enamel answer pads, centres their grouping and gives the current level an instrument-style badge. The illustrated ladder is retained. A subsequent focused long-puzzle check reproduced a base-layout phone overflow to 573px on a 568px viewport, so the work also compacts the long-question phone layout. `scripts/brain-ladder-browser.mjs` now checks readability and fit in addition to its existing gameplay flow.

### Relic Riot

The twelve-character roster had eight new entries without the same complete painted-portrait treatment as its first four. Eight original portraits and their repeatable optimized derivatives now give all six heroes and six monsters a consistent illustrated identity. The TV picker and private phone choices retain the existing characters and abilities. The focused owner completed a real twelve-player full-game browser flow and 25 Node tests; these results do not imply a physical twelve-device playtest.

### Timed numerical answers on a short phone

A fresh So Close room on the shared working branch reproduced a clipped submit button at 320×568: with a 60-second timer, an ordinary answers-only player's button ended at **570.859px** while the viewport ended at 568px. The untimed equivalent ended at 545.969px and fitted. The extra answer-clock row consumed the remaining space above the fixed-height number ruler. At 390×844 the timed version fitted. This reproduction included the shared phone-shell changes; it is not evidence that the same geometry occurred on unmodified `main`.

This is a confirmed layout defect rather than an inference from a thumbnail. The scoped estimator fix and new `scripts/so-close-short-phone-browser.mjs` cover timed/untimed, captain/player and full/answers-only views for So Close and Way Off. Final pass results belong in the branch test summary. The number input, ruler and server answer handling remain the existing implementation.

## Preserve the stronger work

The following already work well together and did not justify replacement artwork in this pass:

- Punchline Party's inked comedy cards and phone reply control.
- Fill the Blank's paper/card treatment and concise private hand.
- Same Page's illustrated lagoon and clear private submission state.
- Spotlight Wheel's burgundy stage, presenter and contestant hierarchy.
- Top Answers' readable poll cards and warm studio backdrop.
- Bank's vault/card treatment and clear separation of banked versus at-risk points.
- Shade's functional colour board, Sketch Sprint's drawing desk, More or Less's comparison stage and Colour Circuit's printworks table.

Don’t Look!'s backdrop looks simpler when viewed alone, but its actual pink comic stage and phone controls form a coherent identity. Replacing an isolated image solely because its contact-sheet thumbnail is sparse would not necessarily improve play.

At the start of the review, the standard games had 30 compact 480×288 controller plates totalling 696,594 bytes; the largest was about 40.5KB. The dynamic artwork loader is a useful performance foundation. The review preserved its one-show-at-a-time loading rather than adding full TV scenery to every phone. No frame-rate or loading-speed improvement is claimed from these byte counts alone.

## Replayability alongside the design work

The accompanying [bounded factual review](CONTENT_REVIEW_2026-12-10.md) adds **26** questions across Animals and Music, and fixes four reviewed Music rewording families so existing saved history recognises the same fact. Its source evidence and selection regression results are recorded separately; this visual review does not certify the rest of the factual bank.

The [creative prompt report](PROMPT_EXPANSION_2026-12-10.md) records **80** original additions: 24 silent-round actions, 24 Hard drawing scenes and 32 opt-in After Hours reply cards. These are creative prompts, not factual questions. Family/adult separation and saved prompt history remain in place. The global factual-review date is unchanged.

## Remaining limits and next checks

- Opening stages are breadth coverage, not a completed match in every game. Timed games could advance to a reveal while the phone capture was being taken. Focused gameplay suites provide deeper coverage for the changed features.
- Native Quiz Race phone rendering still needs a controlled GPU/device check. The slow software-rendered capture does not prove a production defect or justify removing the 3D race.
- At 320×568, Sketch Sprint's Clear control was below the initial viewport (bottom596.594px), but a normal trial tap scrolled it into view successfully. Compacting its tool tray is an ergonomic follow-up, not a reproduced blocked action. Board Race's optional power-up panel, long card hands and Relic Riot's twelve-character selection also merit continued small-screen attention.
- Keyboard-open layouts, screen readers, 200% zoom, all landscape/1080p stages, the highest player capacity of every game and background/resume behaviour were not comprehensively exercised by this breadth pass.
- Physical Fire TV, Android and iPhone testing, real television viewing distance and a human group playtest remain necessary. Emulated viewport sizes are not evidence of device compatibility or measured frame rates.
- No release, public deployment, merge or production-readiness claim follows from this review. Final automated totals, CI results and remaining release blockers are recorded in the branch/PR test summary.
