# Turnbuckle Tussle: Main Event look test

**Status: standalone look test, Version 2, 16 December 2026. Not part of the game.** Nothing here is loaded by the Jambaloop server, and no game code uses it. It shows what the proposed Main Event format could look like on the TV. The rules and decisions are in [the brief](../../docs/BRIEF_TURNBUCKLE_MAIN_EVENT_2026-12-13.md) (Version 2 is at the top).

Version 2 adds named moves for every wrestler, animated in 3D (including three different top-rope dives and two Finishers), a new card face, back and rare foils, the D100 roll-off, hit points and momentum, Signature and Finisher staging with the lights going down, a ring bell and announcer captions, a tag-team match, and the pack wheel. Every frame is a pure function of the clock, the way the game would replay the server's stored result.

## Open it

Serve the repository root (the 3D ring imports three.js from the repository's own `node_modules`, so run `npm ci` first):

```sh
python3 -m http.server 34400 --bind 127.0.0.1
```

Then open `http://127.0.0.1:34400/prototypes/turnbuckle-main-event/index.html`. The buttons along the bottom switch scene, motion and renderer; **Sound off / Sound on** turns on the ring bell and the device-voice announcer (off by default; a tap is needed before browsers allow sound).

Opening `index.html` straight from disk also works, but browsers will not load ES modules from `file://`, so it shows the **flat 2D fallback**.

`cards.html` is a flat sheet of card faces (`?who=dot-dynamo,rosa-valdera` to choose, `?big` for one large card).

## Scenes and options

| Option | Effect |
| --- | --- |
| `scene=bout` (default) | Dot Dynamo v The Polite Yeti: bell, announcer, D100 roll-off, ten turns of named moves (two top-rope dives), a Signature, the Ramp Rocket Finisher with the lights down, the pin, the bell and the winner (about 54 s) |
| `scene=tag` (or `cards=4`) | Rosa Valdera and Dayo Adeyemi v Granite Gran and Thunderwool: four-way roll-off, legal wrestlers and apron partners, two tags, apron recovery, a braced hit, the Anchor Drop Finisher, "Thunderwool is out" (about 48 s) |
| `scene=gallery` | All 15 move animations in a row, with captions (about 84 s) |
| `move=<anim>` | One move on its own: `punch`, `chop`, `clothesline`, `dropkick`, `rebound`, `bodyslam`, `suplex`, `backbreaker`, `elbow`, `splash`, `crossbody`, `missile`, `moonsault`, `fin-rocket`, `fin-lift` |
| `scene=packs` | The pack wheel: two spins, a standard card and a Prism rare with its reveal (about 26 s) |
| `scene=card` | One card turning in close-up; with `who=<id>`, `rarity=standard\|foil\|prism`, `side=back` |
| `scene=compare` | Standard, Foil and Prism of the same wrestler side by side |
| `motion=reduce` / `motion=full` | Reduced motion: cuts between key poses, no shake, flashes, spin or flying confetti (default follows the device setting) |
| `render=2d` | The no-WebGL fallback |
| `quality=low` | Pixel ratio 1, no antialiasing, painting capped at 30 frames a second |
| `art=plain` | No illustrations, so every card shows the "Art to come" face |
| `t=12.0` | Freeze on that second |
| `clean` | Hide the controls |

## Files

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | Stage, overlay and controls; fonts are the repository's own Lilita One, Bungee and Outfit (SIL OFL, already recorded in `docs/BRANDING_ASSETS.md`) |
| `roster.js` | 20 Showstoppers and 12 Contenders: stats, two basics, two specials, a Signature and a Finisher each, and the proposed damage rule (first numbers, untested) |
| `cards.js` | Draws the card face (768 × 1152), the card back, the rarity foil masks and the sealed packs on a canvas |
| `cards.html` | A sheet of card faces for review |
| `timeline.js` | Keyframes, camera, hit points, momentum, captions, announcer strip, bell, D100 panel and the HTML overlay |
| `moves.js` | The 15 named move animations, tagging, the pin count and the celebration |
| `scripts.js` | The scripted scenes (bout, tag, gallery, packs, card, compare) |
| `ring3d.js` | The three.js ring (ES module): arena, ropes, steps, lights that dim for big moves, cards with foil sheen, bursts, dust and confetti, all from canvas textures; no model files |
| `flat.js` | The 2D canvas fallback, using the same camera, cards and timings |
| `audio.js` | Ring bell made with Web Audio (no audio file) and the device-voice announcer (`speechSynthesis`), both opt-in |
| `boot.js` | Picks 3D or 2D, switches to 2D if the WebGL context is lost, drives the clock |
| `capture.mjs` | Takes the review screenshots (below) |
| `art/` | Seven provisional illustrations (see below) |

## Art: provisional, licence not verified

`art/*.webp` (Granite Gran, The Polite Yeti, Dot Dynamo, Marmalade Max, Turbo Tortoise, The Masked Librarian, Thunderwool; 450 × 600) were made with Canva AI on the owner's account. **The licence wording has not been checked.** They are used only in this look test, are not cleared, and must not be copied into `public/` or the game until the check is done. No new art was made for Version 2 (image credits are used up): the other 13 Showstoppers and all 12 Contenders show an **"Art to come"** face. The brief has an image prompt for each Contender. The ring, crowd, card frames, card back, packs, foils, effects, bell and copy are original and made in code.

## Screenshots

From the repository root (Playwright with Chromium is not a project dependency: link a global install into `node_modules`, or set `PLAYWRIGHT_CHROMIUM`):

```sh
node prototypes/turnbuckle-main-event/capture.mjs            # every group
node prototypes/turnbuckle-main-event/capture.mjs --only=gallery
node prototypes/turnbuckle-main-event/capture.mjs --only=fps --fps
```

It serves the repository itself on a port between 34400 and 34499 and writes 1280 × 720 JPEGs to `screenshots/`. Groups: `gallery`, `bout`, `tag`, `pack`, `card`, `reduced`, `flat`. Version 2 files start with `v2-`; the Version 1 files (`01`–`50`) are kept as history.

Good places to start: `v2-sheet-elbow.jpg`, `v2-sheet-moonsault.jpg`, `v2-sheet-fin-rocket.jpg` (top-rope dives, frame by frame), `v2-sheet-fin-lift.jpg`, `v2-gallery.jpg` (all 15 moves), `v2-card-front.jpg`, `v2-card-back.jpg`, `v2-rarities.jpg`, `v2-card-sheet.jpg`, `v2-rolloff.jpg`, `v2-finisher-lights-down.jpg`, `v2-tag-layout.jpg`, `v2-sheet-tag.jpg`, `v2-packs-wheel.jpg`, `v2-sheet-packs-rare.jpg`.

Measured here (software WebGL): bout 63 draw calls, 7,352 triangles, 15 textures, about 35 MB of texture memory; tag about 60–72 calls and 44 MB; pack wheel about 150 calls and 40 MB. Frame rate: about 5 to 7 frames a second for the 3D scenes and 60 for the flat fallback. Software rendering says nothing about a real GPU. **Not tested on a real Fire TV Stick.**

## Known rough edges

- The in-scene "Main Event" screen can sit behind the HTML title in low camera shots.
- Card text is readable only in close-ups, not at ring size on a TV (the name plates and captions carry the information).
- On the Prism face, the Signature number is faint against the rainbow.
- In the fast climb, the target sometimes stays standing a beat longer than it should.
