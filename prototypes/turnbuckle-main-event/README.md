# Turnbuckle Tussle: Main Event look test

**Status: standalone look test, 13–16 December 2026. Not part of the game.** Nothing here is loaded by the Jambaloop server, and no game code uses it. It shows what the proposed Main Event format could look like on the TV. The rules and decisions are in [the brief](../../docs/BRIEF_TURNBUCKLE_MAIN_EVENT_2026-12-13.md).

It plays one scripted match on a 1280 × 720 stage: the cards drop into a 3D ring, then a Strike with knock-back and camera shake, a reversal, a Grapple that lifts the card overhead and slams it flat, a High-flyer that bounces off the ropes and flips through the air, a knockout where the card falls flat on its back, a referee's count and the winner under a spotlight. Name plates, Grit bars, Signature pips, the attack order and captions are an HTML overlay.

## Open it

Serve the repository root (the 3D ring imports three.js from the repository's own `node_modules`, so run `npm ci` first):

```sh
python3 -m http.server 34400 --bind 127.0.0.1
```

Then open `http://127.0.0.1:34400/prototypes/turnbuckle-main-event/index.html`.

Opening `index.html` straight from disk also works, but browsers will not load ES modules from `file://`, so it shows the **flat 2D fallback**.

Query options (combine with `&`):

| Option | Effect |
| --- | --- |
| `cards=4` | Four-way match (default two) |
| `motion=reduce` / `motion=full` | Reduced motion: cuts between poses, no shake, flashes or flying confetti (default follows the device setting) |
| `render=2d` | The no-WebGL fallback |
| `quality=low` | Pixel ratio 1, no antialiasing, painting capped at 30 frames a second |
| `art=plain` | Every card as the plain name card used for wrestlers with no illustration yet |
| `t=12.0` | Freeze on that second |
| `clean` | Hide the controls |

## Files

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | Stage, overlay and controls; fonts are the repository's own Lilita One, Bungee and Outfit (SIL OFL, already recorded in `docs/BRANDING_ASSETS.md`) |
| `timeline.js` | Wrestler data, the card face and back drawn on a canvas, the scripted match as keyframes, and the overlay. Every frame is a pure function of the clock, the way the game would replay the server's stored round |
| `ring3d.js` | The three.js ring (ES module): arena, ropes, lights, cards, impact bursts, dust and confetti, all from canvas textures; no model files |
| `flat.js` | The 2D canvas fallback, using the same camera, cards and timings |
| `boot.js` | Picks 3D or 2D, switches to 2D if the WebGL context is lost, and drives the clock |
| `capture.mjs` | Takes the review screenshots (below) |
| `art/` | Seven provisional illustrations (see below) |

## Art: provisional, licence not verified

`art/*.webp` (Granite Gran, The Polite Yeti, Dot Dynamo, Marmalade Max, Turbo Tortoise, The Masked Librarian, Thunderwool; 450 × 600) were made with Canva AI on the owner's account. **The licence wording has not been checked.** They are used only in this look test, are not cleared, and must not be copied into `public/` or the game until the check is done. The other 13 wrestlers have no illustration yet and are drawn as a plain coloured card with their initials. The ring, crowd, card frame, effects and copy are original and drawn in code.

## Screenshots

From the repository root (Playwright with Chromium is not a project dependency: link a global install into `node_modules`, or set `PLAYWRIGHT_CHROMIUM`):

```sh
node prototypes/turnbuckle-main-event/capture.mjs --frames --fps
```

It serves the repository itself on a port between 34400 and 34499 and writes JPEGs to `screenshots/`: the two-card match (`01`–`11`), the four-way (`20`–`25`), reduced motion (`30`–`32`), the flat fallback (`40`–`44`), the plain name cards (`45`) and a 12-frame contact sheet of the slam (`50`). `--fps` prints how many frames were painted in five seconds of live play.

Measured here: 52 draw calls, 7,030 triangles and 9 textures for two cards; 55 calls for four. Headless Chromium renders WebGL in software, at about 6 to 7 frames a second for the 3D ring and 60 for the flat fallback; that says nothing about a real GPU. **Not tested on a real Fire TV Stick.**
