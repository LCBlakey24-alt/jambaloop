# Jambaloop artwork and controller review · 17 December 2026

Compared the changes from `b9f28a62` through `f99540d7`, including Main Event in #277. The public instance returned
`9448d5dcf44a` during the review. Screens here come from a local browser on the development branch.

## What works

- Each of the 35 shelf entries has both poster sizes. All 34 standard games have a handset scene and an SVG scene. Marble Race has its own presentation. The launcher already applies each show's real type and colour to the artwork, so titles remain legible independently of the illustration.
- The game library has gained four games, computer opponents, a second wrestling format, Marble Race camera and finish improvements and three rounds of phone refinements. The strongest changes carry through beyond the shelf. Relic Riot's arena has a flat fallback, and Marble Race distinguishes the human finish order from the house pack.
- The most important pattern to retain is the split between public spectacle and personal decisions. These edits need no extra game-state fields, no changes to scoring, no Three.js on the home page and no new runtime dependencies.

## Changes

The upper row shows the original set renders. The lower row shows the new posters in the same wordmark treatment. These are browser-rendered comparison samples. The next image is the actual TV shelf.

![Four covers before and after](proof.webp)

![Turnbuckle Tussle selected on a 720p TV](tv-slamdeck.webp)

The design rule for the next additions is one large, recognisable action or object above the title, using the show's palette, strong ink outlines and print texture. Keep lettering in the app. Test both the small and large versions. The four new 192 px files weigh 8,786–12,240 bytes each. All four large exports together cost about 78 KiB more than their previous versions. Only the selected large shelf card needs full detail.

The bowling and wrestling previews now explain the alternative games available from Settings. Their guides use the new illustrations, the same power meter styling as the live game and a stable example when reduced motion is enabled. No audio was recorded. These two guides use device speech and captions.

![Pinfall Party power demonstration](guide-lanePower.webp)
![Main Event introduction](guide-ringTurn.webp)

Sketch Sprint's artist canvas at 844×390 previously displayed a 1000×680 image at 314×138. The measured drawing area is now 324×220.3. The phone retains all nine controls. In Shade the magnifier at 380 px wide went from 42 to 44.3 px per square. Turning the phone keeps even an edge selection visible in the smaller five-by-five patch.

![Shade after rotating with a selection](shade.webp)

## Local evidence

- 78 focused Node tests covering the shelf, media, presenters, artwork, controllers and affected games. The new checks cover image dimensions and byte budgets, the advertised formats, prompt scenes, and keeping a selected colour accessible.
- Chromium shelf fit check for every game at 1280×720, 1920×1080, 1366×768 and 1024×768. All 140 combinations passed. Separate guide review of 38 steps at 720p including the nine new illustrated scenes at 1080p and 1024×768.
- The phone home, Sketch Sprint, Sketch Sprint phone and Shade browser scripts passed. Checks included switching captain, keyboard input, a held drawing stroke, rematches, drawing visibility on the TV, private colours, placement and scoring. Portrait and landscape included 320×568, 390×844, 568×320 and 844×390. The Shade check also covered 380×800.
- These are browser simulations. The review covers the catalogue, the recent changes and selected play paths. It does not certify every game phase, hardware, screen reader, network condition or room size. Check the PR for independent CI results.

## What to check next

1. Rehearse on a physical Fire TV and two different phones. Verify remote focus, first entry, a mid-round refresh and the switch between games. Revisit the intermittent Don't Look! clock-button layout noted in the phone audit.
2. The four latest games have no recorded film. Spin the Wheel, Dice Rally, Relic Riot and Marble Race have older films deliberately withheld because the rules changed. Keep the accurate guides enabled until replacements have been checked against the current games.
3. Keep format descriptions close to the rule definitions. Short shelf steps, preview copy, spoken scripts and settings are maintained separately today, which let the two older guides describe only Classic. Extend the format coverage checks when adding variants.
