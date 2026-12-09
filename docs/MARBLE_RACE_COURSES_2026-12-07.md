# Marble Race courses — 7 December 2026

**Status:** built and tested on branch `work/marble-courses` (from `claude/marvel-race-continuation-ejnw29`). It has **not been pushed, reviewed, merged or deployed**. This record follows the [gravity redesign](MARBLE_RACE_GRAVITY_REDESIGN_2026-12-06.md): the race is still watch-only, with no controls.

## What changed

- **Courses are data.** `public/marble-preview/courses.js` defines each course: its segments (line, arc and the new spiral), heights, hazards, road widths and look colours. `buildLayout`, `buildProfile` and `buildDynamics` build a course from its definition; `heat.js` `courseModel(id)` caches the result. Module default exports are still Switchback Circuit's.
- **Switchback Circuit is unchanged.** A golden test (`test/marble-courses.test.js`) hashes 30 seeded heats at 1 s intervals, including exact finish times, against the pre-refactor `main` (64c3e88).
- **Two new compact courses:** Whirlpool Coil and Cascade Forks.
- **Choosing a course.** The heat carries its course as `world.course`, a plain string. A world without one, from before this change, runs on Switchback.
- **New features, all deterministic:**
  - bumpers (fat, lively pegs);
  - forks with several dividers;
  - funnels and bowls (flared, steeply banked);
  - outside-only berms;
  - slants (cross-tilt waves);
  - clock gates:
    - a `lock` closes the whole road;
    - a `shutter` closes alternate halves;
    - both run on the race clock alone.
- **How clock gates hold marbles:**
  - a marble waiting at a closed gate is marked held;
  - so is the queue behind it;
  - a held marble is never "stuck" for the marshal;
  - a marble restored by the marshal is placed past any gate.
- **Fair start.** New courses may stagger the outside grid cells forward (`grid.stagger`, 0.15 m at the edges, linear across the line). The hopper funnels the outer cells across the field, which gave the centre cells a measurable edge. Switchback has no stagger.

## The courses

All three use the Kenney Marble Kit Variation B yellow-and-purple palette. Only the sky, light and tree tint differ.

| | Switchback Circuit | Whirlpool Coil | Cascade Forks |
|---|---|---|---|
| Length | 161.4 m | 135.2 m | 114.1 m |
| Plan footprint | 38.5 × 18.8 m | 39.6 × 15.0 m | 44.5 × 23.5 m |
| Drop | 13.0 m | 15.0 m | 7.4 m |

Every course fits one fixed TV view (see the contact sheet below).

### Whirlpool Coil

1. A hopper.
2. A 22 m **bumper slope**: three staggered rows of bumpers, then a slalom of cross-tilt waves.
3. **The Whirlpool**: a 540° spiral funnel narrowing from a 5 m to a 1.9 m radius. It has a steep bowl bank and a second bumper field inside the bowl.
4. A drain step and the **drain gate** (a lock).
5. A three-turn **Long Coil** helix, banked.
6. The **Lock Run**:
   - a lock;
   - a bumper pair;
   - a 1.0 m neck;
   - a last two-way fork to the line.

### Cascade Forks

A Z-shaped staircase.

1. A hopper and a **bounce board** of bumpers.
2. A **triple fork** with pegs in the outer lanes, a pinch and the first **sluice** (a lock).
3. The berm-banked **Upper Bend**, with a fork on the bend.
4. The **Staircase**:
   - four steps;
   - a mid-stair sluice;
   - cross-tilt slants;
   - a twin fork;
   - a bermed **Lower Bend** fork;
   - alternating **shutters**.
5. The **Chute Run**:
   - a three-way fork;
   - rumble bumps;
   - the last sluice;
   - a 0.9 m chute to the finish.

### Clock gates

The locks were tuned from 40 seeded heats:

- each lock closes about 1 s before the leader usually arrives;
- it opens when the sixth marble usually arrives;
- it is never closed for more than 3.5 s.

This bunches the field without parking it.

## Timing, chaos and fairness (600 twelve-marble heats per course)

`node scripts/marble-fairness.mjs` uses fixed seeds (k × 104729). The CI `fairness` job in `marble-preview.yml` runs it. It fails on:

- an unfinished heat;
- a winner mean outside 40–70 s;
- χ² above 19.68 (11 degrees of freedom, p = .05) for wins by registration slot or by grid cell.

A lead change counts when a new marble is strictly ahead (by more than 1 mm) of the previous leader, sampled every 200 ms after 3 s.

| | Switchback | Whirlpool | Cascade |
|---|---|---|---|
| Winner, mean | 50.0 s | 44.9 s | 47.3 s |
| Last finisher, mean | 69.1 s | 64.2 s | 77.5 s |
| Lead changes per heat | 2.79 | **3.81** | **3.14** |
| Lead changes per minute | 3.35 | **5.10** | **3.98** |
| Marble contacts per heat | 108 | 136 | 117 |
| Peg and bumper hits per heat | 66 | 120 | 67 |
| χ² wins by slot | 7.7 | 10.6 | 17.6 |
| χ² wins by grid cell | 18.4 | 7.2 | 8.0 |
| Unfinished heats | 0 | 0 | 0 |

The figures come from different seed sets:

- **Fairness script seeds (k × 104729):** the main table above.
- **A second seed set (k × 7919):**
  - Whirlpool: winner range 34.5–53.3 s, 0.53 stuck recoveries per heat, 0.01 falls per heat, at most 2 recoveries for one marble, 236 rail hits per heat.
  - Cascade: winner range 35.2–58.0 s, 0.97 stuck recoveries per heat, no falls, at most 3 recoveries for one marble, 80 rail hits per heat.
  - Mean place by cell: 6.17–6.87 on Whirlpool and 6.12–6.84 on Cascade (6.5 is expected).
- **Before the stagger:**
  - Whirlpool's χ² by cell reached 23.7 and Cascade's 20.0 on some seed sets, with the centre cells favoured.
  - Switchback shows the same centre-cell lean: χ² by cell is 18.4 here and its top-three χ² is 26.9 on another seed set. It is left unchanged by design.

Both new courses beat Switchback on lead changes per heat and per minute. Neither reaches the aspirational four lead changes per heat on average; Whirlpool is closest.

No marble is ever permanently stuck. The stuck marshal releases a marble after its normal wait, and every one of 3 × 600 heats finished. Most stuck recoveries happen in the narrow final stretches (Whirlpool's neck and fork; Cascade's sluices and chute), where the marshal releases a marble a little further on.

## Choosing a course

**In the room:**

- The Marble lobby shows a **Course** picker for the TV host and the captain: Random (the default), Switchback Circuit, Whirlpool Coil and Cascade Forks.
- Each choice has a small plan of its road, drawn from the same centreline the physics uses.
- Other phones see the choice in the heading, for example "Marble Race · Whirlpool".
- The server holds `race.courseChoice`. The `course` action is allowed only for the TV host and captain, and only in the lobby.
- At the gun, Random draws a course from the heat's own random source. The snapshot then reports `course`.
- A rematch keeps the choice.
- Both the choice and the course raced are plain strings, so they survive the sealed handover. No new timer was added.

**In solo practice:** the same picker sits under the marble picker. Random draws a new course for each starting grid.

**Layout:**

- On narrow phones the picker shows names only, with the first word on screens 420 px wide or less.
- On short screens and in practice below 820 px tall, the plans give way to names.
- A captain holding a phone sideways sees the marbles and the course; the grid list stays on the TV.

## Rendering and performance

**What the 3D course draws:**

- `course.js` builds its scene per course with `courseScene(model)`.
- Bumpers are the peg InstancedMesh, widened and tinted orange.
- Each fork divider is drawn from the layout numbers.
- Berms raise the outside of the road exactly as `floorAt` does.
- Clock gates are one InstancedMesh:
  - each half of the road stands up when closed and lies flat as a slot when open;
  - the state is read from `row.gates` on slot 0 of the snapshot.
- No kit file was added.

**Kept as before:**

- `release()` disposal;
- the context-loss fallback;
- the reduced-motion flat map;
- the no-WebGL flat map.

The flat map (`mountFlatCourse(container, courseId)`, plus `setCourse`) has a projection per course and glyphs for bumpers, locks, shutters, funnels and slants.

`scripts/marble-course-budget-browser.mjs` now measures every course. Budget: 150 draw calls and 240k triangles per frame, 600 KB of assets.

| Course | TV draw calls | TV triangles | Phone POV draw calls | Phone POV triangles | Assets |
|---|---|---|---|---|---|
| Switchback | 93 | 68,028 | 26 | 57,982 | 107 KB |
| Whirlpool | 83 | 64,526 | 29 | 56,816 | 107 KB |
| Cascade | 84 | 60,958 | 39 | 54,790 | 107 KB |

## Screenshots

![Whirlpool Coil and Cascade Forks: TV, flat map and phone POV](previews/marble-race-art/courses-contact-sheet-2026-12-07.webp)

The screenshots use deviceScaleFactor 1: the TV at 1280 × 720, the flat map at 1280 × 720 and the phone POV at 390 × 844. All show a twelve-marble heat at 9 s (the flat map at 20 s).

## Verification (this branch, local)

**Unit tests:** `npm test` passed 1532 of 1532. This includes the new `test/marble-courses.test.js`:

- the Switchback golden test;
- per-course determinism over skip, dense, sparse and gap frame rates;
- 48-heat fairness, winner-window and overtaking checks;
- stuck-marshal and off-track recovery;
- clock-gate and snapshot checks;
- the footprint check.

It also includes a room API test that takes the course choice through two crashes and restores, a lobby copy and a mid-race copy (`test/reliability-rooms-marble.test.js`).

**Browser scripts:** all passed against a local server on port 32071:

- `marble-preview-browser`;
- `marble-course-budget-browser`, all courses;
- `marble-room-browser`, which now picks Whirlpool on the TV;
- `marble-room-browser --flat`, which picks Cascade;
- `marble-room-layout` (44 layouts, including 320 px, phone landscape, 1024, 720p and 1080p);
- `marble-remote-browser` (Fire TV D-pad);
- `marble-guide-browser`;
- `room-restore-browser`;
- `fire-tv-browser`;
- `short-phone-browser`.

**Not done:** a real-group playtest. Pacing and gate timings on the new courses are provisional.

## Words

The written guide, home shelf, carousel and README now mention three courses and the course choice. There is no audio, and the withdrawn film stays withdrawn.

## More chaos — 8 December 2026

**Status:** built and tested on branch `work/chaos-fairness` (from `claude/marvel-race-continuation-ejnw29`). It has **not been pushed, reviewed, merged or deployed**, and no real group has played it.

**Owner direction:** more chaos on every course, at least 4.5 lead changes per heat, with the field mixing more. The owner approved changing Switchback Circuit too, so its golden same-results test was updated deliberately (see below).

### New features (all on the race clock or fixed in place)

- **Spinners.** A striped bar turning about a post in the middle of a straight, like a turnstile. Its angle is a function of the race clock alone (`spinnerAngle`), so the server, every screen and the sealed handover agree. A marble on one side is swept forward and on the other side is batted back. The straight is widened (`widen`) so the bar's tips leave more than a marble's width at both curbs. The angles ride on slot 0 of the snapshot (`row.spinners`), as the clock gates do. The marshal never puts a marble back inside a spinner's sweep.
- **More locks, each followed by a shuffle.** A lock gathers the front-runners abreast; a spinner, peg field or bumper field straight after it turns that restart into overtaking. Lock offsets were re-tuned from 30 seeded heats so each closes about 0.8–1 s before the leader usually arrives.
- **A pegged inside lane on a hairpin** (Switchback's Hairpin Fork, Cascade's Bend Fork): the short inside lane has pegs, so the faster lane is the longer one.
- **Timed shortcuts.** A one-sided shutter (`side`) guards only the short inside lane of a bend fork, open for part of its cycle.
- **A single-file chicane** (`chicane`): a 0.72 m wide pinch that also weaves from side to side.
- **Bigger peg fields** after the locks.
- **Longer gate queues:** a marble up to 4 m behind a closed gate (was 2.5 m) is counted as waiting, so the marshal does not move it past the gate.
- **Tried and dropped:** sprung "pinball" bumpers that fire a marble away at a minimum speed. They scattered the field, cut lead changes and slowed the race by up to 20 s.

Nothing random happens after the start. A heat is still fully determined by its seed.

### What each course has now

- **Switchback Circuit:**
  - Bumper Garden, Washboard, **Turnstile** spinner, Peg Thicket;
  - **Hairpin Fork** with inside pegs;
  - Fork Lock and Fork Bumpers, the Fork, **Funnel Lock**, Funnel and Swing Bar;
  - Corkscrew;
  - **Drop Lock**, **Drop Spinner**, Drop Pegs, Step Drop, Crosswind Fans, **Chicane**, Second Step, **Rumble Lock**, Rumble Strip;
  - **Shortcut** on the Low Hairpin (timed inside lane);
  - Gate Lock, Last Bumpers, **Gate Spinner**, Final Fork.
  - The hillside is steeper (27.6 m to 1.45 m, was 16.2 m to 4.08 m) to keep the pace, and the outside cells start up to 0.15 m forward, as on the other two courses.
- **Whirlpool Coil:** adds a **Slope Spinner**, a **Drain Spinner** after the Drain Gate, a **Coil Gate** and **Coil Pegs** in the Long Coil, a **Lock Spinner** after the Lock, and **Last Bumpers** and a **Last Shutter** in place of the Neck (the follow-up below replaced a first-draft chicane there).
- **Cascade Forks:** adds a **Sluice Spinner**, **Inside Pegs** on the Bend Fork, a **Stair Spinner**, a **Stair Lock** and **Stair Pegs**, a **Shortcut Bend** (timed inside lane), a **Chute Spinner**, a **Chute Turnstile** and a **Chute Shutter**. The hillside is steeper (13.5 m to 4.0 m, was 11.0 m to 5.2 m).

Plans, lengths and footprints are unchanged.

### Before and after (600 twelve-marble heats per course, seeds k × 104729)

| | Switchback before | after | Whirlpool before | after | Cascade before | after |
|---|---|---|---|---|---|---|
| Lead changes per heat | 2.79 | **5.07** | 3.81 | **5.09** | 3.14 | **4.71** |
| Lead changes per minute | 3.35 | 5.96 | 5.10 | 5.61 | 3.98 | 5.21 |
| Stuck and off-track recoveries per heat (all twelve marbles) | — | **0.22** | — | **0.71** | about 1 | **1.77** |
| Marble contacts per heat | 108 | 148 | 136 | 156 | 117 | 144 |
| Peg, bumper and spinner hits per heat | 66 | 234 | 120 | 235 | 67 | 251 |
| Winner, mean | 50.0 s | 51.1 s | 44.9 s | 54.4 s | 47.3 s | 54.1 s |
| Last finisher, mean | 69.1 s | 70.3 s | 64.2 s | 76.4 s | 77.5 s | 84.2 s |
| χ² wins by slot (limit 19.68) | 7.7 | 13.5 | 10.6 | 16.4 | 17.6 | 10.0 |
| χ² wins by grid cell (limit 19.68) | 18.4 | 6.6 | 7.2 | 8.2 | 8.0 | 11.6 |
| Unfinished heats | 0 | 0 | 0 | 0 | 0 | 0 |
| TV draw calls (budget 150) | 93 | 93 | 83 | 85 | 84 | 86 |
| TV triangles (budget 240k) | 68,028 | 75,606 | 64,526 | 65,990 | 60,958 | 62,196 |
| Phone POV draw calls | 26 | 42 | 29 | 32 | 39 | 47 |

The "after" columns are the final figures, after the recovery follow-up below. The first chaos build had more lead changes (5.72, 5.26, 5.19), but part of them came from marshal teleports, and it had 2.3, 5 and 10.5 recoveries per heat.
| Assets | 107 KB | 107 KB | 107 KB | 107 KB | 107 KB | 107 KB |

`scripts/marble-fairness.mjs` (and its CI job) now also **fails below 4.5 lead changes per heat or above 2.5 recoveries per heat**. The unit test's quick 48-heat sample asks for at least 4 lead changes and at most 2.5 recoveries per heat on every course, Switchback included.

**Other checks:**

- **Fewer teleports (follow-up, 8 December 2026).** The first chaos build left Cascade at about 10.5 stuck-marble recoveries per heat (Whirlpool about 5, Switchback about 2.3). Each one is a visible jump back onto the track, so it would look broken on a TV. Profiling where they happened found two traps, and both were reshaped. The marshal itself is unchanged (2.5 s with less than 20 cm of progress, or 6 s in all).
  - **Spinners batting marbles back uphill.** A spinner straight after a lock threw marbles back up the slope, where they rocked between the bar and the gate. The bar is now padded on its uphill sweep: it still stops a marble and knocks it sideways, but never sends it back up the course (`spinnerContact` in `dynamics.js`).
  - **Pegged inside lanes running to the end of a bend fork.** A marble could wedge between the last peg and the lane's end. The Inside Pegs on Cascade's Bend Fork and Switchback's Hairpin Fork now cover only the first half of the bend, with domed caps (`slide`).
  - With those fixed, part of the chaos had gone, so lock offsets were re-tuned for Whirlpool and Cascade. Three late features were added: Whirlpool's chicane became a **Last Bumpers** row followed by a **Last Shutter**, and Cascade gained a **Chute Turnstile** and a **Chute Shutter**. Switchback's tagline now says three spinners, and Cascade's says four.
  - Every recovery left is the existing marshal, and every one of 3 × 600 heats finished.
- **Small fields are slower** (measured on the first chaos build, not re-run after the follow-up). Mean winner time with two marbles: Switchback 60.9 s, Whirlpool 63.8 s, Cascade 65.2 s. With four marbles: 58–62 s on the new courses. A lone leader meets more of the locks closed.
- **Other seed sets** (first chaos build, not re-run). Over seeds k × 7919 and k × 15485863 (600 heats each), Switchback's χ² by slot was 15.4 and 8.6, and by cell 20.2 and 4.9. Mean finishing place by cell stayed between 6.2 and 6.8 (6.5 is expected). One of these four values crossing the p = .05 line is what chance predicts. The CI seeds pass.

### Switchback's golden test

`test/marble-courses.test.js` still hashes 30 seeded Switchback heats and checks exact finish times. The expected values were replaced on 8 December 2026 with ones captured from the rebuilt course, and captured again the same day after the recovery follow-up, with a note in the test explaining why. Any later change to Switchback's results will fail it again, as before.

### Rendering

- **3D view (`course.js`):** spinners are one instanced bar and one instanced post per course (two draw calls), turned from `row.spinners` each frame. A one-sided shutter uses the existing gate panels, with only its own half standing up.
- **Flat map:** has glyphs for spinners and chicanes. Reduced motion and no-WebGL still get the flat map.

### Verification (this branch, local, port 32093)

**Browser scripts.** All of these passed on the first chaos build; after the recovery follow-up, `marble-course-budget-browser` and `marble-preview-browser` were run again and passed:

- `marble-course-budget-browser` (all courses);
- `marble-preview-browser`;
- `marble-room-browser` and `marble-room-browser --flat`;
- `marble-room-layout` (44 layouts);
- `marble-remote-browser`;
- `marble-guide-browser`;
- `room-restore-browser`;
- `fire-tv-browser`;
- `short-phone-browser`.

`npm test` passed 1549 of 1549 on this branch.

**Not done:** a real-group playtest. Lock timings, spinner speeds and the recovery counts are provisional.
