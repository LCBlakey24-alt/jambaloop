# Estimate-controller fit review — 10 December 2026

## Confirmed on the development branch

A timed So Close round on a 320×568 phone put the bottom of **Lock in my guess** at 570.86px. The document still reported a height of 568px, so a document-overflow check alone missed the cropped button. This was reproduced on the working branch, including its updated phone header; it is not a claim about the live deployment or an untouched main checkout.

The added browser regression also found captain controls outside a 844×390 landscape phone, and outside a 390×844 Way Off phone when the full question was enabled. The latter used the longest existing Animals estimate, selected through the real question-history API rather than a modified question fixture.

For the initial defect, replaying the pre-change `so-close.css` in the server's combined stylesheet makes the regression fail again at the same 570.86px boundary. The rest of the page and game state were unchanged.

## Change

Only the So Close / Way Off controller layout changes. Portrait controllers reserve space for entry, locking and captain actions, then let the ruler use the remaining space. Its current value stays centred while surrounding rows are cropped. The original 34px gesture pitch, number input, precision controls, server validation and scoring are unchanged.

At short portrait sizes, the step-size caption shares a row with its buttons. The duplicate progress bar steps aside only when the header already contains the player timer. The redundant “Closest number” caption stays accessible to assistive technology while its visible space is reclaimed. The full question, category, level and round count remain visible.

Landscape keeps the existing three-column editor and restores its intended three-row ruler. Larger text, an unusually short viewport, a keyboard and the extra TV-recovery panel retain the existing scroll escape instead of overlapping controls. The normal tested phone layouts need no scrolling.

## Validation

`scripts/so-close-short-phone-browser.mjs` passes 26 viewport/role scenarios: So Close and Way Off, answer-only and full-question views, captains and ordinary players, 320×568, 390×844 and 844×390, plus untimed So Close at 320×568. It checks real hit targets, complete question text, ruler alignment, labelled number entry and scroll position. Each of ten player sessions exercises precision, arrow movement, the maximum twelve-digit number, typed entry and an actual server-confirmed locked guess.

The same script verifies that controls remain reachable with a 400px-high viewport and through the production `visualViewport` resize handler after a simulated keyboard shrink. Headless Chromium does **not** open a physical iOS or Android keyboard; native-device keyboard testing remains outstanding. Reduced-motion mode is used in this regression. The existing `scripts/so-close-browser.mjs` also passes, covering normal-motion drag behaviour, the maximum supported number, reveals, reconnects and 1280×720 / 1920×1080 TV sizes. Both runs finished with no JavaScript errors.

The regression is included in the Quiz browser CI group. Captures are written to `browser-screenshots/`, including `soclose-full-timed-captain-320x568.png`, `wayoff-full-timed-captain-320x568.png` and `soclose-simulated-keyboard.png`.
