# TV browsing recovery — 10 December 2026

Recovered the TV-only home/lobby reading improvements from draft PR #224 (`0395b75`) onto `f3e4d2c`, after PRs #223 and #225. This is a selective recovery: it changes the browsing type scale and spacing, not game rules, room/session behavior, gameplay finales or artwork.

## Reproduced on current main

A real Chromium TV context showed the home shelf at 1280×720 with 33 of 43 visible text elements below the existing 16px TV reading floor; the smallest was 9px. At 1920×1080, 40 of 46 were below the 24px floor, again with 9px text. The remote's Down button from “How to play” also failed to reach “Host a party” at 1080p. These were measured before adding the new sheet. The baseline run intentionally failed and saved screenshots.

## Recovered changes

- `public/tv-browse.css` uses the same height-relative reading floor as the gameplay TV system: about 16.3px at 720p and 24.3px at 1080p, with larger headings and principal actions.
- The navigation, selected game's explanation, quiz-topic cards, gathering screen, room picker, join instructions, player roster, captain controls, Game Night strip and adult declaration remain readable within the TV viewport.
- Wider layout and simpler duplicate decoration provide room for the larger text. TV “all tiles” controls retain their existing accessible names/descriptions; selecting a game exposes its player requirements and full description. Every tile and action remains present. The compact all-tiles artwork is a browsing overview, not a claim that all printed artwork can be read from a sofa.
- The new sheet is last in `public/index.html`, scoped to TV screens wider than 760px. Computer mode and phone styles are retained. No new animations, WebGL content, downloads or dependencies were added.
- Current painted Relic Riot portraits and the PR #225 Showdown finale layout remain in place. The broader PR #224 finale fitter and generated replacement portraits are not part of this recovery.

## Regression coverage

The original PR #224 browser check had an ineffective all-games loop: focus was on “Host a party”, so Right arrows navigated buttons instead of turning the shelf. The recovered check derives the current game list from `homeLauncherModes()`, focuses the selected tile before every turn and asserts that every expected game is visited exactly once. It checks each game's visible text and relevant actions, including Marble Race's separate Host/Solo practice links. It also checks every tile's control, rather than only the first one.

The runner is restricted to a local HTTP origin, rejects credentials/paths/query/fragment, bounds API requests and always closes Chromium. Logs do not dump API response bodies or room credentials. `TV_BROWSE_SCREENSHOTS` can separate before/after captures; `--report` captures every measured screen. CI placement is maintained in the parent integration change.

## Verification

- Baseline: reading-floor failures reproduced at both TV sizes; 1080p remote Down route failed.
- Recovered `tv-browse-legibility-browser.mjs`: **passed**, 22 home/lobby/declaration screen-size states, all 31 shelf entries at both resolutions (62 distinct visits), all tile controls and laptop sizing. No browser JavaScript exceptions. Runtime: **53.1 seconds**.
- Four external/decorated origin cases rejected before browser or network work.
- Existing `tv-home-remote-browser.mjs`: **passed**, remote navigation and all 31 games' shared home background.
- Existing `host-lobby-fit-browser.mjs`: **passed**, eight rooms across six TV/laptop sizes (48 layouts), including 12-player Board Race and Knockout.
- Targeted Node tests: **26 passed, 0 failed, 0 skipped** across TV browse, immersive TV, live layout and visual polish.
- JavaScript syntax and `git diff --check`: **passed**.

Before captures: `/dev/shm/pr224-review/before/`. After captures: `browser-screenshots/tv-browse/`. Logs: `/dev/shm/pr224-review/` (`baseline-browse.log`, `recovered-browse.log`, `tv-home-remote.log`, `host-lobby-fit.log`). Browser screenshots are local/CI artifacts, not committed artwork.

## Limits

These checks use headless Chromium with reduced motion and TV screen selection. They do not establish physical Fire Stick/TV performance, actual viewing-distance readability, native mobile keyboards or human group playtesting. Settings/editor dialogs retain their existing designs. Full project tests, GitHub CI, merge and deployment are separate statuses in the parent integration report.
