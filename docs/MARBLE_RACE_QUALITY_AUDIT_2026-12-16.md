# Marble Race quality audit (16 December 2026)

> Owner, 16 December 2026: "We also need to look at the marble race and improve the quality of the marble race."

The owner did not say which part looks weak, so this audit looks at the whole journey, shows what it found with
pictures, and ranks the problems. Section 4 records the first batch of fixes (presentation only) with before and
after pictures.

**Status:** local branch `claude/marble-race-quality-1`, based on `main` at `b5d63cc`. Not pushed, reviewed, merged
or deployed. Every picture was taken in a local container with Chromium's software renderer (SwiftShader). None was
taken on a real TV, Fire TV Stick or phone.

## 1. What was looked at

| Surface | How | Sizes |
| --- | --- | --- |
| TV race camera, whole heats | The real `course.js` mounted on a blank page, fed a seeded heat (`createHeatWorld`, seed 7) through `standings()` at fixed race times. One frame every 0.5 s (every 1 s for the two newer courses), with contact sheets | 1280×720 with 2, 6 and 12 marbles on Switchback; 12 on Whirlpool and Cascade; 1920×1080 with 12 |
| Phone driver view (POV), whole heat | Same harness, `view:'pov'` following one marble | 390×844, 12 marbles |
| Reduced motion / no WebGL | The flat map (`flat-course.js`) through the same harness, and the room scripts' fallback runs | 1280×720, phones |
| Room flow: picker, grid, race, finish, phones | `scripts/marble-room-browser.mjs` (real server, three phones, reconnect, finish, rematch) and `scripts/marble-room-layout.mjs` (12 racers, long names, 11 screen sizes, four phases) | 320×568, 390×844, 667×375, 844×390, 1024×768, 1280×720, 1920×1080 |
| Render cost | `scripts/marble-course-budget-browser.mjs` (draw calls and triangles counted at the WebGL context, one frame, seed 7, 9 s) | TV 1280×720, phone 390×844 |
| Pace and order changes | 30 seeded heats per course and field size, sampled every 0.25 s, straight from `heat.js` | 2, 6, 12 marbles |

Pace figures from those 270 heats (lead changes counted after the first 3 s, while the leader is still racing):

| Course | Marbles | Winner (s) | Last (s) | Lead changes | Top-three changes | Leader to last (m) at 10 / 20 / 30 / 40 s |
| --- | --- | --- | --- | --- | --- | --- |
| Switchback (161 m) | 2 | 60.1 | 65.8 | 1.9 | 1.9 | 4 / 7 / 10 / 10 |
| | 6 | 55.3 | 67.4 | 5.0 | 18.7 | 13 / 19 / 29 / 29 |
| | 12 | 51.5 | 69.5 | 5.8 | 22.7 | 17 / 25 / 41 / 41 |
| Whirlpool (135 m) | 2 | 61.6 | 68.3 | 1.7 | 1.7 | 5 / 13 / 9 / 18 |
| | 12 | 54.8 | 74.8 | 5.1 | 22.5 | 17 / 32 / 29 / 41 |
| Cascade (114 m) | 2 | 66.2 | 73.5 | 2.8 | 2.8 | 6 / 5 / 9 / 11 |
| | 12 | 54.0 | 83.9 | 5.2 | 21.7 | 18 / 21 / 30 / 41 |

## 2. Ranked problems

"Safe polish" changes only what is drawn and cannot change a result. "Changes the race" touches course geometry,
physics, field size or race length, so it affects grid-slot fairness and needs the owner's decision.

### 1. You cannot see the marbles on the TV (safe polish, most serious)

The TV uses one fixed camera that shows the whole course for the whole race. A marble is about **5 pixels** across
at 1280×720 (it is 0.34 m on a 38 m course). What a viewer actually follows is a three-letter plate on a stalk. The
pack fills a tenth of the picture; the rest is trees. From a sofa, "which one is mine?" is answered by reading
`LAG` or `TID`, not by watching a marble.

![Marbles are dots under their plates (crop, enlarged 2×)](marble-race-quality-2026-12-16/a02-tv-marbles-5px-crop.jpg)

![A whole 12-marble heat, one frame every 4 s](marble-race-quality-2026-12-16/a03-tv-12-marbles-every-4s.jpg)

At 1920×1080 the course is drawn larger but the plates are the same share of the screen:

![1080p, 30 s](marble-race-quality-2026-12-16/a10-tv-1080p.jpg)

**Fix:** a broadcast camera that frames the leading group (and, on a phone that has finished, that phone's marble),
zooming in so a marble is 20–30 pixels, with a small whole-course map in the corner so nobody loses the stragglers.
**Risk:** low. Presentation only; every viewer still draws the same positions. The camera must never lose the
leader (needs a browser check) and must not swing about (smoothing).

### 2. The race picture is a small box on the TV (safe polish)

During the race the 3D view is **754×347 of 1280×720, 28% of the screen**. The big "Downhill race" heading and the
Race order panel, half of it empty with three racers, take the rest.

![TV during a heat](marble-race-quality-2026-12-16/a01-tv-race-panel-small.jpg)

**Fix:** a race layout for the TV: a smaller heading, a narrower standings column and the race picture filling the
rest of the height. **Risk:** low; checked by the existing 44-layout script (no scrolling, no covered controls).

### 3. Nameplates are hard to read and pile up (safe polish)

- Plates show the first three letters only (`NOR`, `JUL`), at 19 pixels on a 720p TV.
- Nothing marks the leader.
- A plate is clamped to the edge of the picture, so at the start the twelve plates stack against the top edge over
  the START sign, and at the end every finished marble's plate stacks on the finish line for the rest of the heat.

![Plates stacked at the start (left) and at the finish (right)](marble-race-quality-2026-12-16/a04-labels-pile-at-start-and-finish.jpg)

**Fix:** longer names on larger plates, a gold leader badge, plates only for marbles that are in the picture, and
finished marbles' plates retired once they are off the camera. **Risk:** low.

### 4. No finish moment and no podium (safe polish)

When the first marble crosses, the heading changes to "… wins!" and the list starts showing times. At the end the
TV shows the same list on cream card. There is no podium, no winner's marble, and the 3D view keeps looking at
twelve plates stacked on the line.

![TV as the winner crosses](marble-race-quality-2026-12-16/a13-tv-winner-crossing.jpg)
![TV at the end of the heat](marble-race-quality-2026-12-16/a05-tv-finish-no-podium.jpg)

**Fix:** a podium over the race picture at the finish (first, second and third with their marbles and times), and
the camera on the finish line. **Risk:** low.

### 5. Nothing calls the race (safe polish)

The gun goes straight into racing. Five or six lead changes in a 12-marble heat happen silently; the only cue is
the standings list reordering. There is no "And they're off", no "Rowan takes the lead", no "Two still rolling".

**Fix:** a caption strip on the race picture, worked out from the same snapshots every screen gets: the start, lead
changes (at most one every 2.5 s), the winner and how many are still rolling. These are also the hooks for future
recorded commentary. No audio is added. **Risk:** low; captions must not chatter.

### 6. The phone race screen wastes half the phone (safe polish)

On a 390×844 phone the driver view is about 300×250 pixels and the bottom 40% of the screen is empty. Other marbles
in the driver view carry a one-letter plate.

![Phone while racing (left: 3D, right: reduced motion layout)](marble-race-quality-2026-12-16/a07-phone-race-screen.jpg)
![Phone driver view, one frame every 6 s](marble-race-quality-2026-12-16/a06-phone-pov-every-6s.jpg)

**Fix:** let the driver view take the free height; three-letter plates in the driver view. **Risk:** low; checked
at 320×568 by the layout script.

### 7. The picker's marbles do not look like the race's marbles (safe polish)

In the race each marble is a patterned glass ball (waves, stripes, stars). In the picker and the standings it is a
flat coloured disc with a symbol. On a 390×844 phone the picker shows four marbles a page, with paging, in the top
third of the screen.

![Phone picker at 320×568 and 390×844](marble-race-quality-2026-12-16/a08-phone-picker.jpg)

**Fix now:** glass shading on the picker and standings discs (CSS only). **Later:** show all twelve on tall phones,
and draw each marble's pattern. **Risk:** low.

### 8. Reduced motion and no-WebGL map (safe polish, minor)

The flat map is clear and on-palette, but markers are small dots without names. It is the right fallback; it only
needs larger markers where it is small.

![Reduced motion / no WebGL at 30 s](marble-race-quality-2026-12-16/a09-reduced-motion-flat-map.jpg)

### 9. Driver view details (safe polish, minor, not in this batch)

- In the corkscrew the camera passes under the loop above for about two seconds (a dark ceiling, frame 7 of a06).
- At the finish the driver view faces the trees and the FINISH sign is cut off.
- The START and FINISH signs on the TV are too small to read.

### 10. Two-marble heats are slow and processional (changes the race)

With two marbles the winner takes 60–66 s and the lead changes about twice. The course is built for a pack; two
marbles rarely meet.

![Two marbles, one frame every 8 s](marble-race-quality-2026-12-16/a11-tv-2-marbles.jpg)

**Proposal for the owner:** a shorter course variant for small fields, or more features that work on a lone marble
(spinners and locks already do). Needs fresh fairness runs.

### 11. The field strings out, and the end drags (changes the race)

In a 12-marble heat the leader is 17 m clear of the last marble after 10 s and about 41 m (a quarter of the
course) by 30 s. The last marble finishes 18 s (Switchback) to 30 s (Cascade) after the winner, so a heat ends
with a long wait for stragglers.

![Whirlpool (top two rows) and Cascade (bottom two), 12 marbles](marble-race-quality-2026-12-16/a12-whirlpool-and-cascade.jpg)

**Proposals for the owner (each changes results or timing):**

- End the heat a set time after the winner (for example 10 s) and place the rest by distance. Shortens the dead end;
  changes who is placed where among the stragglers.
- Regroup the field more often (a lock timed to hold the leaders, a narrower pinch). Changes the physics of the heat;
  needs the fairness runs (`scripts/marble-fairness.mjs`) again.

**17 December 2026:** the first proposal is built on the local branch `claude/marble-heat-finish`: the heat ends
15 s after the winner and the rest are placed by distance. See
[the heat finish record](MARBLE_HEAT_FINISH_2026-12-17.md). Not pushed, merged or deployed.

### 12. Technical quality (no fault found)

| View | Draw calls | Triangles |
| --- | --- | --- |
| TV 1280×720, Switchback, 12 marbles | 93 | 75,606 |
| TV scenery only | 33 | 65,886 |
| Phone POV 390×844 | 42 | 67,470 |
| Whirlpool TV / POV | 85 / 32 | 65,990 / 58,282 |
| Cascade TV / POV | 86 / 47 | 62,196 / 56,926 |

Budget: 150 calls and 240,000 triangles per view; course assets 107,482 bytes of 600,000. Each marble costs about
five calls on the TV (ball, ring, plate, stalk).

The low-cost path for a Fire TV is still in place: a `low-power` WebGL context, a pixel budget of 620,000 pixels
(and at most 1.25× device pixels), at most 30 frames a second (10 with reduced motion), a shadow map drawn once at
mount, instanced repeated pieces, one shared kit material, and the flat map on context loss or reduced motion.
There is no separate Fire TV branch in the Marble code: the budget applies to every device.

Nothing broken was seen in the frames: no marble left the track, no z-fighting on the road, no stuck states in the
room runs. The only visual faults are the plate pile-ups in problem 3.

## 3. What this batch does not change

The simulation, course geometry, physics constants, seeds, field size and race length are untouched. Problems 10
and 11 are left for the owner.

## 4. First batch: before and after

Every pair below is the same race at the same moment: room seed 38, twelve racers on Switchback, frozen room
snapshots fed to the old files (from `origin/main`) and to the new ones, in the same headless Chromium
(SwiftShader WebGL). Left is before, right is after.

| Pair | Moment | What changed |
| --- | --- | --- |
| ![](marble-race-quality-2026-12-16/b01-tv-12s.jpg) | TV 1280×720, 12 s | Camera follows the pack; plates readable; mini-map |
| ![](marble-race-quality-2026-12-16/b02-tv-35s.jpg) | TV 1280×720, 35 s | Leader framed with room ahead, gold 1 beside the leader |
| ![](marble-race-quality-2026-12-16/b03-tv-start.jpg) | TV, 1.5 s | Start call "And they’re off!", plates no longer piled |
| ![](marble-race-quality-2026-12-16/b04-tv-winner-crossing.jpg) | TV, winner crossing | Winner close at the line, "Ollie wins!" call |
| ![](marble-race-quality-2026-12-16/b05-tv-finish.jpg) | TV, all finished | Top-three podium over the finish |
| ![](marble-race-quality-2026-12-16/b06-tv-1080p-35s.jpg) | TV 1920×1080, 35 s | Race picture 1169×708 instead of a small box |
| ![](marble-race-quality-2026-12-16/b07-phone-390-racing.jpg) | Phone 390×844, own marble, 12 s | Driver view fills the phone (canvas 364×462, was 364×307) |
| ![](marble-race-quality-2026-12-16/b08-phone-320-racing.jpg) | Phone 320×568, captain, 12 s | Driver view 294×227, was 294×105 |
| ![](marble-race-quality-2026-12-16/b09-phone-spectator.jpg) | Phone spectator, 35 s | Follow shot and mini-map; the spectator layout itself is not enlarged yet (spare space below) |
| ![](marble-race-quality-2026-12-16/b10-phone-picker.jpg) | Phone picker 320×568 | Glassy picker marbles |
| ![](marble-race-quality-2026-12-16/b11-tv-reduced-motion.jpg) | TV, reduced motion, 35 s | Bigger flat map and markers (1.5× on the TV) |

### What changed, by file

- `public/marble-preview/camera-fit.js`: new pure helpers `shotLimits`, `broadcastOrder` (your marble, else the
  leader, then the latest finisher), `packSize`, `followShot` (eased follow camera that keeps the subjects in the
  clear area above a bottom reserve band) and `plateName`; `fitBroadcast` takes an optional floor.
- `public/marble-preview/course.js`: TV camera follows the leading group instead of the whole course; text-sized
  canvas nameplates (first names; "YOU" for your own marble), shown only for marbles in shot, without overlap,
  finished marbles only in the top three or yours; a gold "1" beside the leader; `reserve` option;
  `inspect().shot` for checks. Driver view plates keep three letters but are sized to fit.
- `public/marble-preview/flat-course.js`: optional marker scale (`markerScale`, `setMarkerScale`).
- `public/marble-preview/room.html`, `room-client.js`, `room.css`: mini-map in the TV picture, one-line race
  calls (start, lead changes throttled to one every 2.5 s, winner, "N still rolling"), top-three podium on the
  finished TV, TV racing/finish layout that gives the picture most of the screen, phone racing layout that fills
  the phone, glassy picker marbles. Captions and podium are `aria-hidden`: the existing race order table and
  status text stay the accessible source.
- Checks: `test/marble-camera.test.js` (4 new tests), new `scripts/marble-broadcast-browser.mjs` (also in the
  `marble-preview` workflow), new assertions in `scripts/marble-room-layout.mjs` (race picture at least 40% of a
  1280-wide TV; caption, podium and mini-map inside the picture and clear of the table and buttons; three
  podium places).

The race itself is untouched: `heat.js`, the course geometry, seeds, field size and the server are not changed,
and `scripts/marble-fairness.mjs` gives the same results (Switchback winner 51.1 s, last 70.3 s, no unfinished).
Every viewer still renders from the same authoritative snapshot, and a reconnecting TV rebuilds the same shot
from the snapshot (the camera has no state the server needs).

### Render cost

From `scripts/marble-course-budget-browser.mjs` (12 marbles; budget 150 calls, 240,000 triangles per view).

| View | Before calls / triangles | After calls / triangles |
| --- | --- | --- |
| Switchback TV | 93 / 75,606 | 90 / 75,602 |
| Whirlpool TV | 85 / 65,990 | 85 / 65,990 |
| Cascade TV | 86 / 62,196 | 81–82 / 62,120–62,192 |
| Driver views (all courses) | 32–47 / 56,926–67,470 | unchanged |

Textures: one extra small canvas texture (the gold "1"); plates are now sized to their text instead of a fixed
canvas. The mini-map is SVG, not WebGL. Course assets unchanged at 107,482 bytes. The TV canvas at 1280×720 grows
from 753×357 to 902×420 CSS pixels; the drawing buffer is still capped at 620,000 pixels, so a Fire TV fills up to
about half as many pixels again as before, inside the same cap.

### Known trade-offs

- The narrower race order column on a 1280-wide TV shortens very long names with an ellipsis (the full name
  is still on the plate and the podium).
- The podium covers the 3D finish once everyone is home; the finish order table stays beside it.
- Captions are TV and watcher only: a phone that is still racing keeps its own view clear.

### Not done in this batch

Problem 9 (driver view under the helix, finish signs), any sound, and the two changes-the-race proposals
(problems 10 and 11), which need the owner's decision.

### Not verified

Only headless Chromium with SwiftShader was used. Frame rate and fill cost on a real Fire TV Stick, and the
phone layouts on real phones (notches, browser bars, iOS Safari), were not checked.
