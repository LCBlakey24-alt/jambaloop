# Moonmoss field guide recovery — 10 December 2026

This recovers the useful public reference from draft PR #224 on current main `f3e4d2c`. It does not adopt that PR's code-drawn replacement portraits, new casting poses, new signature illustrations or WebGL preflight. The twelve painted character portraits already on main stay unchanged. The four existing signature illustrations remain in use; the other eight reference pages show their existing painted portrait instead. No card rules, numbers, cast membership, permissions or game capacity change.

## Player experience

The character picker on TV and phones gains a **Field guide** button. During play and after elimination, a phone can open the reference for its own character. The nineteen-entry index covers the twelve characters and seven shared cards, with strengths, limitations, exact card text, copy counts and the rest of each 24-card deck. It is an optional, scrollable reference, separate from the active controls. The native dialog supports Escape and a labelled close button; its selector retains keyboard focus when the entry changes.

The reference loads only on request. It contains static public rules, not live hands, draw order, targets, selected cards or another player's private data. Opening or browsing it sends no play command. All rules data are compared directly against `relic-riot-game.js` in automated tests, rather than inferred from artwork.

The application integration checks that a delayed import still belongs to the same session, game, card-table instance and card-table phase before opening. Dealing the cards, returning to the lobby or finishing closes an existing reference; ordinary live turns leave it open. A slow download therefore cannot reopen an old game's reference over the next screen.

A three-player browser reproduction found that checking only the outer `card-table` phase was insufficient: an open TV picker guide stayed over the arena after the deal, and a delayed phone picker guide opened there too. Both were reproduced before the fix and both remained closed after adding the inner card-table phase check. The regression also checks that normal turns preserve the open reference.

## Files

- `public/relic-field-guide.js`: static reference and safe index handling.
- `public/relic-riot-view.js`, `public/relic-riot.css`: entry points and responsive dialog styling.
- `public/view-loader.js`, `public/app.js`: lazy loading and guarded lifecycle integration.
- `test/relic-field-guide.test.js`: engine consistency, available artwork, hostile input and index behaviour.
- `scripts/relic-guide-browser.mjs`: real-room interaction, privacy, device layout and delayed-load coverage.

## Validation

- 42 focused Node tests passed: field guide, card-table presentation and lazy game views.
- New guide browser check passed in a real twelve-player room. It loaded all nineteen entries and decoded their images, checked a 1280×720 TV and 320×568, 390×844, 568×320 and 844×390 phone viewports, and verified no sideways modal overflow, reachable 44px controls, focus retention, Escape, private-hand isolation, reload and delayed-load/game-end cleanup.
- The existing complete-game browser suite passed all four matches: 2-player, 6-player and 12-player free-for-all, plus 12-player Heroes v Monsters. It covered picking, play, attacks, elimination, storm, results and rematch. The expanded guide browser regression and all 42 focused Node tests also passed after the picker-to-arena lifecycle fix. Full candidate CI and deployment status are recorded separately in the pull request.
- Browser checks emulate viewport sizes in Chromium; they are not a real group playtest or a physical iOS/Android/Fire TV certification.

## Browser resize measurement correction

A later CI failure came from our new browser harness measuring before the application's scheduled phone-viewport update. In 120 real guide resizes, one immediate 568×320 measurement still used `--phone-height: 844px`: the dialog bottom was 620.69px. On the next animation frame, the variable was 320px and the dialog bottom was 315px. There were zero persistent failures. This corrects premature test sampling; no application layout defect was reproduced and no production CSS changed.

The harness now waits explicitly for the phone-height/top variables to match the actual visual viewport, then allows layout frames before measuring. It does not wait for the containment assertion to pass. The existing containment, horizontal-overflow and touch-size thresholds are unchanged. Failures now include the actual bounds/viewport values and a screenshot, and the full guide check repeats all four phone sizes three times.

After that change, 120 resizes produced zero transient or persistent failures. An intentionally oversized dialog still failed containment (bottom 1005px in an 844px viewport), emitted geometry and saved a failure screenshot; restoring it passed. The complete guide browser check and all 42 focused Node tests passed again. These measurements remain browser simulations rather than physical-device certification.

## Screenshots

- [TV reference](previews/relic-guide-2026-12-10/tv-1280.png)
- [Portrait phone](previews/relic-guide-2026-12-10/phone-390x844.png)
- [Short landscape phone](previews/relic-guide-2026-12-10/phone-568x320.png)

## Deferred work

The other eight characters still have no separate painted casting pose or signature illustration; their current portrait and accurate icon/text cards remain. Additional original paintings can be commissioned separately. PR #224's WebGL probe was reviewed but not imported: failed capability probes should not permanently suppress later renderer attempts, and cleanup must be independent of capability detection. Existing renderer fallback, context-loss handling and cleanup remain unchanged.
