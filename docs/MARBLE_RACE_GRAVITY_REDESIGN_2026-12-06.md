# Marble Race: gravity redesign (6 December 2026)

## Owner direction (6 December 2026)

> "I like the yellow and purple one and want the course a little more squashed and dense to make it more like a chaotic race. At the moment it's a very bland long race that has nothing. Could we remove the player controls as well, make a new version where you just let gravity do its job and watch the marbles roll naturally."

This replaces the earlier brief for this branch, which was visual dressing only with the physics unchanged. The commits from that brief that still fit (the draw-call budget check and the kit-piece instancing) were kept.

**Status.** Built and tested on the local branch `work/marble-dressing`, which is based on `claude/marvel-race-continuation-ejnw29`. It has not been pushed, reviewed, merged or deployed. No real group has played it yet, so the pacing and the fairness figures below come from simulation only.

## Rules

- **Pick a marble, then watch gravity do the rest.** Two to twelve phones join, and each picks one of the twelve distinct marbles. The host or captain starts the race.
- **No buttons during a heat.** Boosts, jumps, the pedals, the gold boost gates and the charge counts have all been removed, along with the practice opponents' computer plans.
  - `marble-room.js` now answers any old `boost` or `jump` request with **400 Unknown marble action**. The room is left unchanged.
- **Phones only watch.** A racing phone shows its own marble's view, its place, a progress line and what is coming up next ("Funnel ahead", or "Back on the track in a moment").
  - Once a marble finishes, that phone switches to the whole-course TV view with its marble labelled **YOU**. Spectators get the same TV view.
  - The only buttons left are the existing lobby, captain, end-race and rematch controls.
- **Nobody is knocked out.** A marble that falls off the course, or makes no progress, is returned to the track by the marshal (see Physics).
- **First across the line wins.** Every marble is allowed to finish. Results are worked out on the server and are the same for every viewer.
- **Updated text:** the launcher steps and description (`public/home-launcher.js`), the carousel steps (`public/game-carousel.js`), the written guide (`public/marble-preview/guide.js`), the room and practice status lines, and the README.

## Layout: Switchback Circuit, compact edition

The course is a 161 m run that zig-zags down a 13 m slope. Its footprint is 37 × 15 m, small enough for one fixed TV camera to show the whole course for the entire race.

| Plan segment | Length | Features (station in metres) |
|---|---|---|
| Hopper | 5 m line | Start line 4.9 m wide, so all twelve marbles sit side by side |
| Peg Garden | 30 m line | Peg Garden 10.5, Washboard bumps 18, Peg Thicket 26 |
| Top Hairpin | 180°, r 2.5 m | — |
| Fork Row | 30 m line | The Fork (a divider splits the road, then it rejoins) 47, Funnel pinch to 1.1 m wide at 60, Swing Bar 67.9 |
| Corkscrew | 540° helix, r 2.5 m | Corkscrew 72.8 |
| Drop Row | 30 m line | Step Drop (0.42 m) 101, Crosswind Fans 105.5–112.5, Second Step (0.45 m) 116.5, Rumble Strip 120.5 |
| Low Hairpin | 180°, r 2.5 m | — |
| Gate Run | 28 m line | Last Pegs 139.5, Squeeze to 1.05 m at 146, Gate Bar 151.9, Final Fork 154.5 |

That gives 15 features and 17 rows of pegs. The old course had 7 features spread along 397 m.

The source files are:

- `public/marble-preview/layout.js` for the plan, features and pegs;
- `public/marble-preview/course-profile.js` for the centreline, heights, widths and banking.

**Race time.** The target was 40–75 s. Over 1,200 twelve-marble heats:

- the winner averages **50.0 s** (range 41.4–57.7 s);
- the last marble finishes in 56–78 s;
- four-marble heats are slightly slower, with the winner averaging 54.7 s.

The old course took 76 s for the winner and 90 s for the last marble when nobody pressed anything.

## Kit pieces and Variation B colours

Every piece comes from the Kenney Marble Kit 2.0 (CC0) and is copied unmodified. The file list is in `public/marble-preview/assets/License.txt` and `docs/BRANDING_ASSETS.md`.

| Piece | Used for |
|---|---|
| `straight-wide` | Deformed along the centreline to make the whole running surface, including the helix |
| `funnel` | The start hopper |
| `banner-high`, `banner-hanging-double` | The start and finish gates |
| `fan-standing-four` | The crosswind fans; the frames and rotors are instanced and the rotors spin |
| `support-color-single-*` | The trestles and the corkscrew column |
| `tree`, `tree-tall` | The hillside, as instanced trees with golden leaves |
| `marble-center-butterfly-low` | The marble shells, in POV only |

- `Textures/colormap.png` is now the kit's **Variation B** (`variation-b.png`), so every kit piece uses the yellow and purple palette.
- `ramp-start-c.glb` was removed because the jump gaps are gone.
- The painted course colours are violet (bed `#5157b8`, wall `#3a2f7d`) with yellow curbs (`#ffc244`) and orange stripes. The sky is `#7d6cc4` and the fog `#b4a2e2`, giving a dusk look.
- The flat (no-WebGL) map uses the same palette.
- The twelve marble finishes are unchanged and remain distinct.

## Physics and authority

Each heat is simulated deterministically at a fixed 60 Hz in `public/marble-preview/dynamics.js` and `heat.js`.

- The server owns the heat, and the world survives the sealed room handover (`attachHeatWorld`), as before.
- A heat is fully determined by the random draws made when it is created: the grid shuffle and each marble's small launch spread. Nothing random happens after the start.
- The fans blow on a cycle tied to the race clock. Pegs, dividers, step drops, bumps and the swinging bars are all physical contacts.
- **Stuck marshal:**
  - A marble is returned to an open lane 0.25 m past its best distance if it has gained less than 20 cm in 2.5 s while moving slower than 0.35 m/s.
  - The same applies after 6 s if it gains less than 20 cm, whatever its speed.
  - The lane it returns to is clear of pegs, dividers and the swinging bars.
  - Over 1,200 heats this happened 0.91 times per heat on average, across all twelve marbles.
- **Off-track recovery:** a marble that drops below the course is returned to the track after 0.55 s.
- **Tests** in `test/marble-preview.test.js`:
  - a fixed seed gives the same finishing order and times whether the frame rate is dense, sparse or interrupted by reconnect gaps;
  - the stuck-marshal and off-track recovery tests are new;
  - the room and handover tests (`test/marble-room.test.js`, `test/reliability-rooms-marble.test.js`) check that a restored heat finishes with the same crossings and places.

## Fairness

Every heat shuffles the grid. Registration order and marble colour give no claim to any cell, and all twelve marbles start on one line with the same mean launch speed.

Over **1,200 simulated twelve-marble heats** (seeds `k × 7919`), about 100 wins per cell or slot would be expected:

| | Cell / slot 1 → 12 |
|---|---|
| Wins by grid cell | 86 118 103 112 70 107 88 122 92 104 105 93 |
| Mean finishing place by cell | 7.10 6.60 6.45 6.42 6.42 6.27 6.36 6.10 6.45 6.52 6.48 6.83 (6.5 expected) |
| Wins by registration slot | 88 92 96 108 97 92 89 117 113 103 109 96 |

- **Per player the start is fair.** Wins by registration slot are consistent with chance (χ² ≈ 10.5 on 11 degrees of freedom, p ≈ 0.5).
- **Per cell there is a small edge effect.** The outermost cells average 7.10 and 6.83 against 6.5, so the outside lane loses about half a place. Because the grid is reshuffled every heat, no player keeps that cell. I tried narrowing the start spacing to 0.36 m, but over 600 heats that made the edges worse (7.32 and 7.16), so it was reverted.
- **Four-marble heats** (300 heats): mean place by cell was 2.50, 2.49, 2.46 and 2.56.
- **Unit test:** a 72-heat test with loose bounds (no cell above 16 wins; every cell's mean place between 4.6 and 8.4) catches a real bias like the old two-row grid, where the front row won 83%.

**Chaos measures** over the same 1,200 heats:

- 108 marble-to-marble contacts per heat;
- 67 peg hits;
- 162 rail hits;
- 2.5 lead changes after the first 3 s.

The old course, with nobody pressing anything, had 3.7 lead changes over a race 1.5 times as long, so the rate per minute is about the same (3.0 now against 2.9 before). More lead changes per heat would be the next pacing target.

## Performance

Measured by `scripts/marble-course-budget-browser.mjs` (SwiftShader, one frame, seed 7, 9 s, twelve marbles, deviceScaleFactor 1). It now also runs in the Marble CI job. The budget is 150 draw calls and 240,000 triangles per view, and 600 KB of assets.

| View | Before | After |
|---|---|---|
| TV 1280×720 | 47 calls · 93,064 tris | 93 calls · 68,028 tris |
| TV scenery only | 16 calls · 88,748 tris (zoomed leader view) | 33 calls · 58,308 tris (whole course) |
| Phone POV 390×844 | 49 calls · 94,078 tris | 26 calls · 57,982 tris |
| Course assets | 98,858 bytes | 107,482 bytes |

Most of the increase in TV draw calls comes from all twelve marbles now being visible at once, at about five calls each. The old camera showed only the leaders.

The following are all kept: repeated pieces use InstancedMesh, all kit pieces share one colormap material, disposal goes through `release()`, the context-loss fallback to the flat map still works, and reduced motion still gets the flat map.

## Screenshots

`docs/previews/marble-race-art/gravity-before-after-2026-12-06.webp` shows, before and after:

- the TV view (1280×720);
- the phone POV (390×844);
- the practice screen with the YOU marker.

## Withdrawn film and audio to re-record

The film `public/videos/marble.mp4` and the narration `public/audio/duo/guide-marble.mp3` describe boosts, jumps and gold gates. Both are withdrawn in `public/outdated-recordings.js`:

- `outdatedFilms` now includes `marble`;
- `outdatedTakes` now includes `guide-marble`.

How to play now opens the written guide directly, with no film button. The files stay on disk.

Nothing was re-recorded, because voice credits run out until 26 December. The cues are listed in `scripts/show-films/marble-audio-source.json`:

| Cue | Recorded line | Status |
|---|---|---|
| 1 | "Welcome to Marble Race! Pick your marble and take on the twisting Switchback Circuit." | Still true |
| 2 | "Two to twelve players can race…" | Still true |
| 3 | "Your marble rolls automatically. You don't steer. The TV follows the leaders; your phone shows the view from your marble." | Re-record: the TV now shows the whole course |
| 4 | "Three boosts for the whole race…" | **Untrue**, re-record |
| 5 | "Three jumps, too!…" | **Untrue**, re-record |
| 6 | "Wait until a control is ready…" | **Untrue**, re-record |
| 7 | "Collisions can change your line. Fall off, and you're returned to the course…" | Still true |
| 8 | "First across the line wins…" | Still true |

**Suggested replacement script** (not recorded):

- **3.** "Your marble rolls by itself, and there are no buttons. The TV shows the whole course; your phone follows your marble."
- **4.** "Gravity does the rest: pegs, bumps, a split, a squeeze and a corkscrew shuffle the pack."
- **5.** "Watch for the step drops and the crosswind fans. Anyone can take the lead."
- **6.** "Get stuck, and the marshal puts you back a little further on."

The film's pictures (`public/videos/stills/marble/`) also show the old long road and the boost pedals, so the film needs re-cutting against the new course, not just a new soundtrack.

## Tests run on this branch

| Check | Result |
|---|---|
| `npm test` | 1,521 of 1,521 pass |
| Marble browser checks: `marble-preview-browser` (4 scenarios), `marble-room-browser` (3D and `--flat`), `marble-remote-browser`, `marble-guide-browser`, `marble-room-layout` (44 layouts), `marble-course-budget-browser` | All pass |
| `room-restore-browser` | Passes |
| `fire-tv-browser` | Passes |
| `short-phone-browser` | Passes |

All browser checks used SwiftShader in a local container. None ran on real devices.

## Next steps

- Hold a real-group playtest to confirm pacing, readability on a TV across the room, and whether 2.5 lead changes per heat feels chaotic enough.
- Re-record and re-cut the film after 26 December.
- Possible next batch: several compact courses (one per palette variation) chosen per heat, using the same budget and fairness tests.
