# Jambaloop game artwork

A good cover tells you what you will do in the game before you read the title. At phone size, a single bowling ball breaking through the pins carries more information than a picture of the whole alley.

[Official brand assets](BRANDING_ASSETS.md) · [Illustrated cover comparison](illustrated-shelf-2026-12-17/proof.webp) · [Controller examples](controller-review-2026-12-17/README.md)

## Start with the game

1. Play one turn. Write down the decision, the object that represents it and the moment of impact. Check the rules against the live view and engine. A kept locker stays closed. An unresolved bowling bonus waits for the next ball.
2. Find the game's own font, accents and materials in its identity and stage styles. Carry those into the illustration and controls. For Pinfall Party use plum, cyan and glowing tangerine. For The Night Broker use dark station enamel, brushed teal and brass. Reserve the brightest accent for the decision or result.
3. Draw a clear central silhouette in 2D. Use ink outlines, broad shadow shapes, selective texture and one strong light. Let the action lead the eye to the middle. Put fine detail at the edges where it can disappear under a crop. Compare the new picture beside its neighbours at small size and in greyscale.
4. Keep words, scoreplates, prompts and interactive buttons in the interface. Leave quiet areas for them. Test a long name, a tie, a locked answer and an empty state. Convey the state with words or a symbol as well as colour.
5. Use original art or document the licence and provenance. Preserve the official logos exactly. Keep source art and update the builder when it can regenerate the exported files.

## Deliver the same idea to different screens

| Surface | Treatment | Check |
| --- | --- | --- |
| TV shelf | One dominant action, room for the real title and focus ring | Remote focus at 1280×720 from the sofa |
| TV set | Wide landscape with a quiet centre, large labels and a clear reveal | 720p, 1080p and 1024×768, including reduced motion |
| Phone | Compact scene, role, one next action, short feedback | 320×568, 390×844, 568×320 and 844×390 with a real keyboard open where relevant |
| Waiting | Show what matters to this player, using public state or their own authorised view | Refresh, rotate, switch roles, check a slow connection |
| Motion | Animate a decision once, keep the final state legible without animation | Reconnecting or updating presence must not retrigger it |

A new game's tile is one flat symbol in two or three of its own colours, added to `scripts/build-tile-covers.mjs` (owner, 23 December 2026: one minimal design for every game). It has no texture, glow, frame or lettering: the page sets the name in the game's typeface. See `test/game-tiles.test.js` and `scripts/game-tiles-browser.mjs`. A phone should load only its own light scene. Keep TV backdrops and 3D scenes off the controller unless the game actually requires that view.

## Before review

- Run `node --test test/show-scenes.test.js test/shelf-steps.test.js` and the relevant browser suites against a local server. Use `scripts/tv-all-modes.mjs --phones-only` for a broad smoke test and `scripts/controller-fit-browser.mjs` for the two controller examples.
- Check every meaningful stage including disabled buttons. Aim for 44×44 CSS pixel targets and 4.5:1 contrast for normal text. Keep zoom, keyboard access and reduced motion available. Measure resource requests as well as visual fit.
- Attach matching before and after captures made with simulated players. Keep private hands, role assignments, keys and join codes out of review images. Record which checks were simulated and which were on physical hardware.
