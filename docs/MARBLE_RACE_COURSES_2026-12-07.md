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
