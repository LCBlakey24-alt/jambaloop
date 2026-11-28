# Jambaloop — Codex continuation review

28 November 2026. Development and verification record; no production release.

## Starting point and branch relationships

The latest Codex work at the start of this review was PR #156, `feature/marble-race-physics-and-povs`, commit `2a3751d3793a8e83dc9dff18c14198c117838cb5`. It includes the illustrated sets, 26 narrated game guides, Floor Time, More or Less, the private Bloodmoon night, racing cameras and the Marble Race playtest through the earlier stacked pull requests.

The separate PR #154, `fix/game-night-launch-and-lineups`, commit `25b9a568f6e64d1384df6c4e6334c77ec4410bb7`, was not an ancestor of that build. Its supported game defaults and group-aware playlist fixes are integrated into this review branch. Their original commit remains in the branch history. This restores selection and playlist transitions for Bloodmoon, Way Off, Catch Up, Shade and Don't Look!, and keeps the group's sessions and standings when a requested transition is refused.

At inspection, `main` was `44a5c5c50bd96226c7bd3ee1fdd5ed4355366564`, with 24 registered games. This branch has 26 registered games plus the separate Marble Race preview. Symbol Dash is a Quiz Race variant. A branch or a passing test does not establish the current Render deployment. No merge to `main`, live deployment or APK replacement is part of this review.

PR #145 (`feature/mobile-simple`) remains a separate branch. Its broader phone-home/PWA work, native Fire TV renderer recovery and wider captain-control policy need reconciliation with the newer game views before integration. This review takes the compatible Sketch Sprint and Spotlight captain-control correction without replacing the newer game screens.

## Review scope

Reviewed the branch and CI history, shared room lifecycle/authentication and private-state filtering, the game engines and their regression coverage, games-night selection and transitions, Board Race rendering, quiz/race input identity, phone and TV controls, the Fire TV wrapper, and the Marble Race engine, cameras and room clients. Ran the complete Node suite, structural question audit and JavaScript syntax checks. Existing tests cover all 26 registered games; these checks do not constitute a fresh editorial fact-check of the entire question library.

The inherited PR #156 had a failed Controllers browser job: `lobby-picker-browser.mjs` expected the captain's selection to become Dice Rally after a swipe, but it still displayed Board Race. The continuation retains that assertion and adds a deliberate swipe ending outside the shelf. The browser evidence below distinguishes observed results from code-review conclusions.

## Corrections in this review

### Board Race nicknames remain text

In individual play, pawn names come from player nicknames. `rollRecap()` inserted that name into HTML without escaping it, including on the TV and phone recap. It now escapes the name while retaining the original text in the room data. The regression follows a valid markup-shaped nickname through real team assignment into each recap and the flat board, and was shown to fail before the fix.

### Working captain controls

Sketch Sprint and Spotlight Wheel displayed stage buttons on the captain's phone, but the server rejected them with HTTP 403. Those two games now accept the captain's existing stage controls. Other phones remain unable to advance the game, and delayed repeated stage requests cannot advance the next stage. In Spotlight, the captain's own advice/answer turn shows the answer controls; the TV retains its fallback to end an unresponsive turn. A real HTTP regression completes both games from the captain's phone.

The existing host-only policies for Fork in the Tracks, Rare Find and Floor Time remain pending the broader #145 reconciliation.

### Answers and power-ups belong to the displayed race or question

Quiz Race restarts its question numbers for each league race while retaining the same room-game identifier. Previously a delayed answer or power-up request from race one could affect race two. Requests now carry the displayed league round, and the server rejects another round before changing an answer or a charge. Both Quiz Race and Symbol Dash use the guard.

Board Race's New Question power replaces a card without changing its turn index. The server now increments a question version for each replacement. Old answers are rejected, old live estimate drafts are ignored, and a replacement resets the phone's local draft. Delayed responses cannot lock the replacement or display an old error on it. Pending requests are associated with their actual session/card, so a new question remains usable before an old request completes.

The previous unversioned request shape remains accepted for an unreplaced question and the first/single race only. Once a version changes, callers must send the version shown in their current snapshot. HTTP regressions reproduce both stale-input defects, repeated replacements and the valid current-version path. Browser regressions exercise real phone payloads, replacement drafts and delayed responses.

### Invitations survive unavailable network discovery

`os.networkInterfaces()` threw in this execution environment, causing otherwise valid room creation to return HTTP 500. Interface discovery is now deferred until needed. A configured public origin does not require discovery. If discovery fails, the existing validated request-origin/localhost fallback is used, including the existing message that a localhost link cannot connect a phone. Malformed host values and invalid configured origins remain rejected. Regressions cover successful discovery, failed discovery, configured public origins and host validation.

### Swipes can finish beyond the carousel shelf

The lobby carousel captures the active primary pointer and matches its release by pointer ID. Cancellation clears the gesture. This addresses mouse/pen releases outside the shelf and avoids interpreting a second pointer as the first gesture. Browser coverage retains the in-bounds shared-screen checks and adds an off-shelf release with exactly one selection request.

### Board Race phone controls remain reachable

The first GitHub browser run exposed a separate portrait-phone layout defect: the power-up descriptions overlapped the numeric answer's Lock in number button and intercepted a normal tap. The fixed-height phone layout was shrinking both the question and power-up panels, while their contents remained visible outside those panels. Board Race now gives those panels their natural content height and uses the existing phone-view scrolling. The regression retains an ordinary actionable browser click, including when submitting a replacement question while an older response is delayed.

### Marble Race initializes its TV screens

The separate practice and room pages now use the existing TV detection, 1280-pixel viewport setup, directional focus handler and visible focus styling. A touchscreen following a room invitation retains its phone layout, including after a previous TV choice. Tests cover the actual device and remote modules. A dedicated browser scenario operates the TV through Arrow/Enter input instead of focusing controls through test locators.

The marble physics, charge limits, private session filtering and finish rules were reviewed. No confirmed severe defect in those areas required a gameplay change.

## Verification record

The completed combined branch passed **532 Node tests** on Node 22.23.5, with zero failures, cancellations or skipped tests. This includes the integrated game-launch fixes, the new HTTP regressions and the final phone pending-job changes. The full run took approximately 74 seconds.

JavaScript syntax checks passed for all 308 tracked JavaScript/MJS files during the review and for all 30 changed modules after the final changes. The structural question audit returned zero errors across the 26 registered games. `git diff --check` passed. The targeted regressions for unescaped nicknames, stale league answers/powers, replaced Board Race questions and captain stage controls were demonstrated failing before their respective fixes.

A final real HTTP check with six picked marbles and explicit gzip negotiation confirmed that the Marble Race host retains its QR/invitation in the lobby while phones do not receive those fields. Active-race compression also preserves that intended filtering; this check required no code change.

Local Chromium launch is blocked by this environment's operating-system socket restrictions. The GitHub browser jobs are used for visual and interaction verification; their exact results are attached to the continuation pull request. The first published tree passed all 532 Node tests on GitHub, structural content checks, all four Marble Race browser jobs, the party-game browser suite, phone racing-camera checks and the full TV-size layout sweep. Its Quiz browser job exposed the Board Race phone overlap above and required a correction before completion. Read the pull request's latest checks for the final head; do not infer a passing browser result from the Node count alone. A physical Fire TV Stick, iPhone Safari and a real group on home Wi-Fi remain separate playtests.

## Next work

1. Review the continuation's exact commit and CI evidence, then reconcile the remaining #145 phone and native Fire TV work against these newer views. Preserve both the newer private Bloodmoon night and the simpler phone experience. **Done in a follow-up draft:** see `docs/PHONE_AND_FIRE_TV_RECONCILIATION_2026-11-28.md`.
2. Play the combined build with a real TV and phones: room creation/join, carousel swipe, captain controls, stale-answer retries, game-night handoffs, and Marble Race remote navigation and input timing.
3. Confirm the intended release stack, current Render deployment and a suitable release window before integrating into `main`. Rooms still live in process memory; persistence is a separate architectural task.
4. Keep optional accounts, additional game concepts and paid media generation outside this stability continuation.
