# Wrestler rig: feasibility note and prototype (17 December 2026)

**Status: a written note and a standalone prototype only.** The prototype is in `prototypes/wrestler-rig/`. It is
not linked from the site and the game never loads it. Nothing in Main Event, Turnbuckle Tussle, `public/`,
`server.js` or `released-games.js` changed.

The stages, kept separate:

- built on branch `claude/wrestler-rig-prototype`;
- tested by unit tests and screenshots;
- not pushed, merged or deployed;
- not seen on a real Fire TV Stick.

## The owner's idea

In Main Event, the wrestlers in the ring are standing cards that act out their moves. The owner wants
full-body 2D wrestlers jointed at the shoulders, elbows, hips and knees, so they look as if they jump, strike and
do wrestling moves on each other, in the spirit of 2D pixel-style wrestling video games. The question was: can we
do that with our wrestlers?

## Short answer

**Yes.** The prototype does it with two of our own wrestlers, Glitter Goliath and Neon Nightjar. Every part is
drawn in code, and nothing new is downloaded. It plays these moves:

- idle and walk-in;
- punch and big boot;
- running lariat off the ropes and dropkick;
- body slam and suplex (two-person moves);
- a pin with a 1-2-3 count, and a victory pose.

There is also an optional chunky pixel filter, a skeleton view, slow motion, and a reduced-motion mode that shows
still key poses.

The whole rig is a plain function of time, so the TV can draw any moment exactly from the server's stored events.
That is how the Main Event show already works.

![Body slam: Glitter Goliath holds Neon Nightjar overhead](wrestler-rig-2026-12-17/hero-body-slam.jpg)

**Our look must be our own.** This is the rule for this work:

- **Not copied from any game.** We do not copy any existing game's sprites, characters, poses, animation timing, art
  style, screen layout or name.
- **Pixel filter.** The filter is a generic technique (draw small, then scale up without smoothing). It is not
  borrowed from any one game.
- **Wrestlers.** They are our own Turnbuckle Tussle characters, drawn in the same style as their existing portraits.
- **Move names.** They are generic wrestling terms or our own Main Event names.

## How it works

### Parts and bones

Each wrestler is 15 parts, plus one optional accessory (Goliath's cape). Each part is a separate shape that turns
about its joint (the red dots in the parts sheet below).

```
pelvis (root: the hip point)
├── spine ─┬── head
│          ├── upper arm (back) ── forearm ── hand
│          └── upper arm (front) ── forearm ── hand
├── thigh (back) ── shin ── foot
└── thigh (front) ── shin ── foot
```

- **The skeleton.** A bone has a length and a pivot on its parent (the arms hang from 94% of the way up the spine).
  A pose sets each joint's angle relative to its parent: shoulder, elbow, wrist, hip, knee and ankle, plus the
  waist and neck. Solving a pose is forward kinematics: start at the hips and turn each part about its joint in
  order.
- **Bones never change length.** Squash and stretch on landings is a whole-body draw effect in the renderer. It is
  never part of the skeleton.
- **Build.** Each wrestler has a build: `scale` sets bone lengths (Goliath 1.1, Nightjar 0.96) and `girth` sets part
  widths (Goliath 1.22, Nightjar 0.92). Big and small wrestlers share one skeleton and one move library.
- **Mirroring.** Moves are written once, for a wrestler facing the opponent. The wrestler on the right is mirrored
  automatically, and either wrestler can be the attacker.

![Parts sheet: every part of both wrestlers with its joint marked](wrestler-rig-2026-12-17/parts-sheet.jpg)

### Keyframes and easing

A move is a list of keyframes for the attacker and the defender. Each keyframe gives only the joints that change;
the rest carry forward. Between keyframes the solver blends with an easing curve:

- `in` (a fast strike);
- `out` (a recoil);
- `back` (a small overshoot);
- `gravity` (a fall);
- `rise` (a jump);
- `sine` (walk and idle);
- `inOut`.

A **ground solver** keeps the lowest part of a free body on the mat. A crouch or a lie-down needs no hand-tuned
heights, and a jump is just "this much above the mat". `footLock` keeps a planted foot flat while the knee bends.

### Two-person moves (body slam, suplex)

A held wrestler's hips are **attached** to a bone of the holder (the spine), at a keyed offset and angle in that
bone's own frame. When the holder leans back for a suplex, the held wrestler swings over the top with him, with no
extra work. `attachW` blends between free and held, so the pick-up and the drop are smooth.

Two rules came out of building it:

1. **Blend early.** Finish the pick-up blend before the held body has turned half a turn away from where it stood.
   Otherwise the blend takes the long way round.
2. **Preset the landing.** While a body is held, set its free position and angle to where it will land, so the
   drop does not slide.

`attachW`, the offsets and the angle are ordinary keyframed numbers like everything else. A test checks that a
held body sits exactly on the holder's frame.

![Skeleton view during the suplex: the held wrestler rides the holder's spine](wrestler-rig-2026-12-17/skeleton-suplex.jpg)

### Baked parts

The renderer first drew every part's outlines and fills live, every frame. On a slowed CPU that was the main cost.
It now **bakes** each part once into its own small image at the current size, about 19 per wrestler, and each frame
only places those images with the bone's rotation. This is the classic cut-out sprite rig, and the same idea as one
texture atlas per wrestler in three.js (route B below). It is also how commissioned part art would plug in. To
compare, `?baked=0` draws the parts live.

### Hits, flashes and shake

Each move lists timed events: `impact` (where, how hard, the word), `ropes`, `count`, `bell` and `winner`. On a hit:

- a starburst appears at the fist or boot;
- a comic word pops;
- the screen shakes briefly, as a decaying wobble computed from the time since the hit;
- there is a soft white flash: at most 30% white, gone in 0.14 s, one per hit.

The ropes bow when a wrestler backs into them.

None of this uses random numbers, so every frame can be drawn again exactly.

### Reduced motion

With the system setting (or `?motion=reduce`), there is no tweening, no shake and no flash. Each move shows three
stills, **Before**, **The hit** and **After**, held for 1.6 s each, with the hit marked by a still starburst. The
walk-in and idle show one or two "ready" stills. This
matches how the Main Event TV already shows "the settled still of each step".

![Reduced motion: the body slam's "The hit" still](wrestler-rig-2026-12-17/reduced-motion-still.jpg)

### Pixel filter

With the pixel filter on, the ring and wrestlers are drawn to a 320×180 canvas and scaled up with
nearest-neighbour. Captions, names and counts stay sharp on top so they remain readable on a TV. It gives a chunky
look for almost no work. It is not hand-made pixel art: outlines are blocky, but the shapes are still smooth
cartoon shapes.

![Pixel filter on the dropkick](wrestler-rig-2026-12-17/pixel-filter-dropkick.jpg)

## How it would fit our renderer

The Main Event TV has a **3D ring** (three.js), and a **flat canvas renderer** for no WebGL or reduced motion
(`public/main-event-ring.js` and `main-event-show.js` on `claude/main-event-stage2`). Three ways to bring the rig in:

| Route | How | Fire TV cost | Verdict |
| --- | --- | --- | --- |
| A. Canvas 2D | Place the baked part images every frame, as in this prototype | CPU or 2D-canvas drawing each frame; measured below | **Use for the flat and reduced-motion renderer** |
| B. three.js puppet | Each wrestler is **one mesh of about 16 textured quads**, using one parts atlas drawn once in code. Each frame the same solver moves the quad corners. | About 2 draw calls a wrestler (body and blob shadow); one 512×512 atlas ≈ 1.3 MB with mipmaps | **Recommended for the 3D ring** |
| C. Canvas into texture | Draw each wrestler with Canvas 2D into a canvas texture every frame | A texture upload per wrestler per frame | Not recommended on Fire TV |

**Recommendation: route B for the ring, route A for the flat renderer, one rig module behind both.** It fits the
stage 2 budget comfortably:

- **The budget.** It is about 100 draw calls and about 48 MB of textures. Today a mid-match ring of 3 cards draws 52
  calls and uses 27.1 MB; 8 cards at peak draw 87 calls and use 40.3 MB.
- **What a card costs now.** Each card is a front, back and edge mesh, sometimes sheen layers, and a shadow, which
  is 4–6 calls. It has two 512×768 faces, each about 1.5 MB before mipmaps.
- **What a puppet would cost.** Swapping a card for a puppet should *lower* both the draw calls and the texture
  memory. This is an estimate from the stage 2 numbers, not a measurement: route B was not built in this
  prototype.

The rig is a side view. In the 3D ring each puppet stands as a camera-facing plane, like a paper puppet on a stage.
For each exchange the camera would cut to a side-on view of the two wrestlers in the move. The show already moves
the camera for moments, so this fits.

With up to 8 wrestlers in a Free-for-all, everyone not in the exchange idles in place. Turning round is a mirror
flip, which suits the paper-puppet look.

## How our wrestlers' look maps to parts

| From | Goes to |
| --- | --- |
| Roster card colours (`public/slam-deck-roster.js`: plate, accent) | Singlet or suit, trunks, boots, trims, name plate |
| Code-drawn portrait (`public/slam-deck-art.js`) | Head: skin, hair, mask, crest, beak, face. The head carries identity, so it is the main per-wrestler drawing job |
| Wrestler style (Powerhouse, High-flyer, Striker …) | Build (`scale`, `girth`) and which signature flourish they get |
| Costume extras | Optional accessory parts: Goliath's cape, with a little lag that swings behind his movement |

The 20 Showstoppers would each need:

- a small look record (about 15 colours and sizes);
- a side-view head adapted from their portrait;
- shared body parts, recoloured.

Some need their own silhouette or parts, which is design work to agree first:

- the Polite Yeti's fur body;
- Turbo Tortoise's shell;
- Marmalade Max's ears and tail;
- **Jetpack Juno's running-blade leg**, which in a part-based rig is simply a different shin part;
- **Dot Dynamo, a wheelchair high-flyer**, who needs a wheelchair lower body and her own versions of the moves.
  This should be done with care and respect, not as a joke or an afterthought.

The 12 pending Contenders stay out until their names are cleared, as now.

## Art pipeline options

1. **Code-drawn parts (this prototype).** Free and original, and consistent with the portraits. Every wrestler is
   recoloured from data, it downloads nothing, and changes are quick. The limit is the look: clean cartoon
   paper-puppet shapes rather than detailed hand-drawn sprites.
2. **Commissioned original art later.** An artist draws each wrestler as separate layered parts to a spec: the part
   list, pivot points and sizes above. The parts are exported as one atlas image per wrestler, with a small file
   of pivots, and the same rig and moves drive them unchanged.
   - This would cost money: an owner decision.
   - The licence must allow commercial use and be recorded in `docs/BRANDING_ASSETS.md` first.
3. **Licensed asset packs.** These are allowed only where relevant and properly licensed (CC0 preferred), under
   the house rule. A generic pack would not look like our roster, so this is unlikely to help.

**Not allowed:**

- **The seven Canva portraits.** They are licence-unchecked and must not be used, traced or cut into parts.
- **Other games.** Nothing is copied or traced from any game.
- **AI-generated art.** The Main Event stage 2 record says no Canva, bought or AI art is used, and this prototype
  keeps to that.

## Move library size

Main Event's moves already map to 15 animation ids (`ANIMS` in `main-event-roster.js`): `punch`, `chop`,
`clothesline`, `dropkick`, `rebound`, `bodyslam`, `suplex`, `backbreaker`, `elbow`, `splash`, `crossbody`,
`missile`, `moonsault`, `fin-lift` and `fin-rocket`.

A full rig library would be about **29 animations**:

| Group | Animations | In the prototype |
| --- | --- | --- |
| Strikes | punch (also forearm and big boot), chop, clothesline, dropkick, rebound (shoulder block off the ropes) | punch, big boot, lariat, dropkick |
| Grapples (two-person) | body slam, suplex, backbreaker, finisher lift | body slam, suplex |
| Aerials | elbow drop, splash, crossbody, missile dropkick, moonsault, finisher dive. Most need a **climb to the top turnbuckle** pose set | none |
| Shared | idle, entrance and walk-in, light and heavy hit, fall back, fall forward, get up, tag (apron hand slap), climb in, cover and pin, kick-out, knocked out, victory, brace and counter (the Defender reaction) | idle, walk-in, hits, falls, get-up, pin, victory |

About 12 of the 29 are roughed in here. Two-person moves take the longest. Each named Signature or Finisher reuses
one of these, given character by timing and a per-wrestler flourish. A truly unique animation per named move
(20 × 2) would roughly double the work, so it is not proposed.

## Effort, in stages

Rough guesses, in focused build sessions like this one:

| Stage | What | Size |
| --- | --- | --- |
| A (this) | Feasibility note, prototype, tests, screenshots | done |
| B | Move the rig into `public/` as a shared module. Author all 15 Main Event animations, plus the shared ones, in the flat renderer. Map every `lastTurn` event type to an animation. Add looks for the 8 Showstoppers a new house sees. Tests: lengths, determinism, every event has an animation | 2–3 sessions |
| C | Route B in the 3D ring: atlas, one mesh per wrestler, side-on camera cuts, 3–8 wrestlers. Re-measure the stage 2 budget. The flat and reduced-motion renderers use route A | 1–2 sessions |
| D | The other 12 Showstoppers' heads and special silhouettes (yeti, tortoise, cat, wheelchair, running blade), plus owner review of every look | 1–2 sessions |
| E | A real Fire TV Stick check, and a group playtest for readability | owner and group |

Commissioned art, if wanted, would slot in after D without changing the rig or the moves.

## Risks

- **Look.** Code-drawn parts read as tidy cartoon paper puppets, not detailed pixel sprites. At some angles you can
  see where parts meet, and profile faces are simple. The pixel filter roughens the edges but does not add detail.
- **Authoring time.** Two-person and top-rope moves are the slowest to make look right. Expect tuning by eye.
- **Readability.** With up to 8 wrestlers, the side-view exchange needs the camera cut to stay clear on a TV.
- **Fire TV.** The numbers below come from desktop Chromium with the CPU slowed 4×, not from a Fire TV Stick. Path
  drawing on ARM may cost more. Route B moves the per-frame work to the GPU and needs its own measurement.
- **Representation.** Dot Dynamo and Jetpack Juno need thoughtful move design.
- **Priorities.** Main Event itself is new and has not been played by a real group. The house rule puts stability,
  playtesting and UX before new presentation work.
- **No privacy change.** The rig reads only public turn events, the same ones the cards use now.

## The prototype

### Opening it

```
node prototypes/wrestler-rig/serve.mjs
# open http://localhost:8123/prototypes/wrestler-rig/
```

`serve.mjs` is a tiny dependency-free static server. It serves only the prototype folder and the roster file it
imports.

On the page:

- **Full match (loop)** plays everything in order, about 31 s.
- Each move has its own button. **Pin 1-2-3** plays the pin and then the victory.
- The other controls are **Attacker**, **Pixel filter**, **Show skeleton**, **Slow motion** (a quarter speed) and
  **Reduced motion**.

URL options:

| Option | Does |
| --- | --- |
| `move=` | Opens on one move |
| `atk=nightjar` | Makes Nightjar the attacker |
| `t=1.6` | Freezes at that second |
| `pixel=1` | Turns the pixel filter on |
| `bones=1` | Shows the skeleton |
| `motion=reduce` | Reduced motion |
| `scene=parts` | The parts sheet |
| `clean` | Hides the controls |
| `dpr=1` | Fixes the pixel ratio |
| `baked=0` | Draws every part live each frame, for comparison |
| `flush=1` | Makes the frame counter include rasterising |

![The prototype page with its controls](wrestler-rig-2026-12-17/page-with-controls.jpg)

### Files

| File | What |
| --- | --- |
| `prototypes/wrestler-rig/rig.js` | Pure rig: bones, pose solver (forward kinematics, ground solver, attach), easing, the 10-move library, effects timing. No DOM |
| `prototypes/wrestler-rig/looks.js` | The two wrestlers' looks: the roster's names and colours, plus portrait details |
| `prototypes/wrestler-rig/draw.js` | Canvas 2D renderer: every part (baked once into small images), the ring, the ropes, the bursts |
| `prototypes/wrestler-rig/main.js` | Page: playlist with blends between moves, controls, pixel filter, reduced motion, frame-time counters |
| `prototypes/wrestler-rig/index.html`, `serve.mjs` | Page and local server |
| `prototypes/wrestler-rig/capture.mjs` | Screenshots, frame strips and frame-time runs (Playwright already on the machine; not a dependency) |
| `test/wrestler-rig.test.js` | 5 tests (below) |
| `docs/wrestler-rig-2026-12-17/` | Screenshots, frame strips (`strip-*.jpg`, nine evenly spaced frames per move) and `frame-times.json` |

### What it looks like, honestly

- **Strengths.** The two wrestlers read clearly as our characters: the same ink outline, flat colours and faces as
  their portraits. Strikes, falls and the two slams read as wrestling at TV distance.
- **Limits.** The limbs are simple tapered capsules and the walk is a bit stiff. The get-up from the mat is the
  least convincing pose. At the start of the lift the held wrestler partly hides behind the holder, and the pin is
  a kneeling cover. It is a convincing proof of the idea, not finished art.

![Frame strip: the suplex](wrestler-rig-2026-12-17/strip-suplex.jpg)

### Tests

`test/wrestler-rig.test.js` (`node --test`). The five tests check:

1. The library has the 10 moves.
2. The solver is deterministic: the same results twice, and forwards and backwards in time, so nothing is carried
   between frames. The effects timing repeats too.
3. No bone ever changes length, and no joint comes apart from its parent. This is checked at every keyframe, the
   midpoints and a 41-point grid of every move, both ways round (over 20,000 bone checks).
4. Each wrestler keeps one set of proportions in every move.
5. A held wrestler sits exactly on the holder's bone frame, and no free body sinks into the mat.

With pure forward kinematics, bone lengths are constant by construction. The test is there to catch a future
change, such as adding reach-to-target (IK) or moving squash into the solver.

### Frame time (rough Fire TV proxy)

Measured with `node prototypes/wrestler-rig/capture.mjs perf`:

- headless Chromium (Playwright), using `Emulation.setCPUThrottlingRate`;
- 12 s of the full-match loop per row;
- device pixel ratio 1.

"Draw" is the time to draw one frame, including rasterising it (`flush=1` reads a pixel back so the browser cannot
defer the work). The frame rate is capped at 60 fps. Headless Chromium here renders in software with no GPU, which is
pessimistic for a 2D canvas on a device that has one.

| Run | Draw, average | Draw, 95th percentile | Frame rate |
| --- | --- | --- | --- |
| 1280×720, baked parts, full speed | 6.1 ms | 8.1 ms | 60 fps |
| 1280×720, baked parts, CPU 4× slower | 27.6 ms | 36.0 ms | 32 fps |
| 1280×720, live paths (no baking), CPU 4× slower | 34.2 ms | 51.6 ms | 26 fps |
| 1280×720, pixel filter, CPU 4× slower | 11.8 ms | 18.6 ms | 57 fps |
| 1920×1080, baked parts, CPU 4× slower | 55.3 ms | 72.3 ms | 16 fps |

What this says:

- **Fine at full speed.** The rig solver's own work is a fraction of a millisecond. Almost all of the cost is
  filling pixels.
- **A slow CPU would struggle on Canvas 2D in software.** At 720p it runs at about 30 fps and is smooth enough. At
  1080p it is too slow. The pixel filter (a 320×180 canvas) runs at nearly 60 fps.
- **Route B suits a Fire TV Stick better.** It hands the pixel work to the GPU. The flat Canvas 2D renderer should
  draw at 720p or lower on Fire TV, as the 3D ring's low setting already does (pixel ratio 1).

The raw numbers are in `docs/wrestler-rig-2026-12-17/frame-times.json`.

**Not checked:** a physical Fire TV Stick.

## Open choices for the owner

1. **Go ahead at all, and when.** The recommendation is to group-playtest Main Event with the current cards first,
   then decide on stage B.
2. **Look.** Choose between:
   - the clean cartoon look as prototyped;
   - the same look with the pixel filter on;
   - commissioned original part art later, which costs money.
3. **Where it shows.** Choose between:
   - puppets in the 3D ring with side-on camera cuts (recommended);
   - a separate flat side-view "fight cut" for each exchange.
4. **Which wrestlers first.** The recommendation is the 8 Showstoppers a new house sees.
5. **Dot Dynamo and Jetpack Juno.** How their moves should look. This is worth agreeing before any drawing.
6. **Per-wrestler flair.** Choose between:
   - shared moves with timing and taunt flourishes (proposed);
   - unique animations per named move, about double the work.
