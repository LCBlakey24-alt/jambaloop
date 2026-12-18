# Marble Race: the heat ends after the winner (17 December 2026)

This answers problem 11 of the [quality audit](MARBLE_RACE_QUALITY_AUDIT_2026-12-16.md) ("the end drags"). The
choice was recorded in the last section of [the owner direction](OWNER_DIRECTION_2026-12-16.md): the heat ends a
short, visible countdown after the winner, and marbles still rolling are placed by how far they got.

**Status:** local branch `claude/marble-heat-finish`, based on `main` at `8bb9517`. Not pushed, reviewed, merged
or deployed. Nothing here has been played by a real group.

## What changed

- **The heat ends 15 seconds after the winner crosses the line**, or as soon as every marble is in, whichever is
  first. Before, a heat ended only when the last marble finished, 18 to 30 seconds after the winner on average.
- **Marbles still rolling at the cut-off are placed below every finisher**, in order of how far they had got at
  that instant. Two marbles at exactly the same distance are split by slot, the same tie-break as before.
- **Finishers keep their finish times and order.** The winner, and who is first, second and so on among the
  finishers, is exactly what it was. The physics is untouched: the simulation simply stops at the cut-off.
- **The TV counts down** once the winner is in. The caption on the race picture shows "Ruth wins!" for 3 seconds,
  then "Race ends in 10" and so on. The status line under the picture says "The winner is in. Race ends in 10."
- **The finish order shows who did not finish:** "DNF · 84%" (in italics) instead of a time. The podium shows
  only finishers, unless fewer than three finished; then the best-placed marbles that did not finish fill the
  podium with "Did not finish · 84%". The TV status line says "7 of 12 racers crossed the line before the end."
- **A phone whose marble did not finish** reads "Did not finish · 9th, 98% of the course." Its heading shows the
  winner, as it does for everyone else (before, a phone whose marble was still rolling kept its own marble's name
  as the heading).
- **Solo practice** uses the same rule and wording ("Magma did not finish: fourth place, 91% of the course.").
- **Words:** the written guide and the launcher steps now say the race ends 15 seconds after the winner. The old
  film still says "Everyone gets to finish"; it was already withdrawn (it describes boosts and jumps) and must be
  re-recorded anyway.

"End race early" works as before: the TV (or the captain while the TV is away) can end the heat before the winner
and during the countdown. The countdown and result look the same in reduced motion and on the flat (no-WebGL)
course, because they are words on the page, not part of the 3D picture.

## Where the end of a heat is decided

In one place: the shared simulation in `public/marble-preview/heat.js`, which the server, the practice screen and
every test already use.

- `createHeatWorld()` stores `cutoffAfterMs` (15,000) in the heat's world. It is a plain number, so it travels in
  the sealed room copy with the rest of the world.
- The world's fixed-step loop works out the cut-off from the winner's finish time: the winner's time plus 15 s,
  rounded up to the next 1/60 s physics tick. It stops stepping at that tick. Every finish timed at or before the
  cut-off instant counts; nothing after it is simulated.
- `heatClock(racers)` reports the cut-off instant and, once the heat is over, the race time it ended at.
- `marble-room.js` asks `heatClock()` whether the heat is over whenever anyone looks at the room (as it already
  did for "every marble has finished"), and sends the cut-off instant to every screen as `endsAt`. There is no
  timer: the server never needed one for the end of a heat, so `resumeTimers` and `TRANSIENT` are unchanged.
- The TV and phones only count down to `endsAt` on the race clock they are sent. They decide nothing.

So the cut-off is a property of the heat, not of a screen's clock. A phone that joins late, reloads or
reconnects, and a room restored on a new server after a deploy, all compute the same instant and the same order.

A heat that was already running on the old server when this is deployed has no `cutoffAfterMs`. It runs every
marble to the line, as it would have, so nobody's result changes mid-heat.

## The cut-off time and the data behind it

From one-off runs (a scratch script, not kept in the repository) of the unchanged engine (every marble allowed to finish), 200 seeded heats per course
and field size. Each cell is the share of the field that has finished by that many seconds after the winner, then
the share of heats in which everyone has finished.

| Course, field | 10 s | 12 s | 13 s | 15 s | 18 s | Last marble after the winner (mean, 90th percentile) |
| --- | --- | --- | --- | --- | --- | --- |
| Switchback, 12 | 63% / 1% | 74% / 5% | 78% / 8% | 86% / 19% | 92% / 37% | 19.7 s, 26.4 s |
| Whirlpool, 12 | 51% / 0% | 62% / 2% | 66% / 3% | 75% / 6% | 85% / 17% | 22.2 s, 29.6 s |
| Cascade, 12 | 40% / 0% | 46% / 0% | 50% / 0% | 57% / 1% | 68% / 1% | 30.8 s, 40.5 s |
| Switchback, 6 | 76% / 25% | 83% / 38% | 87% / 46% | 91% / 62% | 95% / 76% | 14.2 s |
| Whirlpool, 6 | 65% / 10% | 75% / 21% | 79% / 28% | 86% / 47% | 93% / 68% | 16.0 s |
| Cascade, 6 | 54% / 3% | 60% / 5% | 63% / 8% | 72% / 17% | 80% / 28% | 22.7 s |
| Switchback, 3 | 84% / 59% | 90% / 73% | 92% / 78% | 94% / 84% | 96% / 89% | 9.8 s |
| Cascade, 3 | 65% / 28% | 72% / 37% | 75% / 42% | 81% / 54% | 86% / 66% | 15.7 s |
| Switchback, 2 | 93% / 85% | 95% / 90% | 96% / 92% | 97% / 94% | 99% / 97% | 5.7 s |
| Cascade, 2 | 78% / 56% | 83% / 66% | 84% / 69% | 89% / 78% | 92% / 84% | 10.1 s |

(Whirlpool's 8-, 4-, 3- and 2-marble rows and the 8- and 4-marble rows for the other courses sit between these
and are in the same pattern.)

**Why 15 seconds.** It is the shortest time in the 10 to 15 second range at which a majority of a 12-marble field
has finished on every course: at 12 s Cascade, the longest-tailed course, has only 46% in; at 15 s it has 57%, and
Switchback and Whirlpool have 86% and 75%. To check that the countdown never feels dead, I measured the longest
stretch with nobody crossing the line inside the countdown (150 twelve-marble heats per course): on average
4.4 s (Switchback), 4.8 s (Whirlpool) and 5.7 s (Cascade), and 6.7, 7.1 and 8.6 s at the 90th percentile.
Marbles keep arriving through the whole countdown.

What it saves, over 600 twelve-marble heats per course (from `scripts/marble-fairness.mjs`):

| Course | Winner (mean) | Heat ends, before | Heat ends, after | Marbles placed by distance per heat |
| --- | --- | --- | --- | --- |
| Switchback | 51.1 s | 70.3 s | 65.6 s | 1.59 of 12 |
| Whirlpool | 54.4 s | 76.4 s | 69.3 s | 3.05 of 12 |
| Cascade | 54.1 s | 84.2 s | 69.2 s | 4.92 of 12 |

On average a heat now ends at 66 to 69 seconds on every course, instead of 70 to 84; a heat can never run more
than 15 seconds past its winner.

## Fairness

`scripts/marble-fairness.mjs` now also reports placing by registration slot over the whole finishing order: the
mean place of each slot, and a chi-squared test of place against slot (a 12 × 12 table, 121 degrees of freedom).
It fails when placing depends on the slot at p = .001 (174.9). The p = .05 value is 147.7; with every marble
running to the line Switchback already scored 142.4 by chance, so a .05 gate on 144 cells would fail about one run
in twenty on noise alone. `--no-cutoff` runs every marble to the line, which is how the "before" rows were made.
600 twelve-marble heats per course, seeds `k × 104729`.

**Wins by slot are identical**, heat for heat, because the winner is untouched:

| Course | Wins by slot 1 → 12 (before and after) | χ² slot | χ² cell |
| --- | --- | --- | --- |
| Switchback | 41 61 47 42 62 46 44 46 50 52 46 63 | 13.5 | 6.6 |
| Whirlpool | 54 53 54 61 49 38 34 52 53 38 56 58 | 16.4 | 8.2 |
| Cascade | 41 58 44 51 42 58 44 50 61 54 51 46 | 10.0 | 11.6 |

(p = .05 critical value 19.68 on 11 degrees of freedom; all pass.)

**Placing by slot over the whole order** (6.5 expected):

| Course | Mean place by slot 1 → 12, before | Mean place by slot, after | χ² place × slot, before → after |
| --- | --- | --- | --- |
| Switchback | 6.69 6.28 6.44 6.57 6.22 6.65 6.64 6.72 6.55 6.36 6.60 6.29 | 6.69 6.28 6.44 6.56 6.21 6.65 6.64 6.72 6.56 6.36 6.59 6.30 | 142.4 → 142.0 |
| Whirlpool | 6.30 6.54 6.43 6.31 6.51 6.60 6.68 6.65 6.44 6.66 6.47 6.41 | 6.32 6.53 6.43 6.29 6.51 6.61 6.68 6.66 6.42 6.66 6.48 6.41 | 122.8 → 117.0 |
| Cascade | 6.52 6.47 6.46 6.38 6.84 6.42 6.63 6.50 6.51 6.36 6.35 6.54 | 6.51 6.48 6.49 6.38 6.86 6.41 6.63 6.50 6.51 6.36 6.34 6.54 | 123.6 → 115.3 |

**No slot is advantaged.** Placing by distance moves a slot's mean place by at most 0.02, and every χ² stays
below even the p = .05 line. That is expected: a marble's distance at the cut-off is the same physics that would
have decided its finishing time, so in 600 heats almost every straggler keeps the place it would have had.
The grid is reshuffled every heat, as before, so no player keeps a cell.

## Tests and checks

- `test/marble-heat-finish.test.js` (new): the cut-off falls on a whole tick 15 s after the winner; over 24 heats
  on all three courses with 12, 6, 3 and 2 marbles the winner and every finisher (times and order) match a heat run
  to the end, and the rest are in order of distance at the cut-off instant, matching the uncut heat at that
  instant; a late joiner, reconnect gaps and different frame rates reach the same end and order; a dead heat;
  heats where everyone finishes in time end at the last finish; an older world with no cut-off runs to the line;
  the room counts down, sends `endsAt`, keeps "End race early" during the countdown, ends at the cut-off, and
  every phone and a late joiner see the same result.
- `test/marble-room.test.js`: the twelve-driver HTTP test checks finishers first, then stragglers with no time,
  and the end at the cut-off; **a new handover test** seals a twelve-marble heat between the winner and the
  cut-off on one server, restores it on a fresh one, and checks the same cut-off, the same end and the same order.
- The physics tests (`marble-preview`, `marble-courses`) run every marble to the line (`{cutoffAfterMs:null}`), so
  the recorded Switchback digest still matches exactly: the physics did not change.
- `test/reliability-rooms-marble.test.js`: the abandoned-driver and crash tests accept a heat that ends at the
  cut-off.
- Browser scripts: `marble-preview-browser.mjs` (practice: times then "DNF · N%" in order),
  `marble-room-browser.mjs` (and `--flat`: every result is a time or a distance, finishers first, the status
  line), `marble-room-layout.mjs` (44 layouts, finish order expects "DNF · N%"), `marble-broadcast-browser.mjs`
  (runs to the heat's end rather than the last finish), `marble-course-budget-browser.mjs`,
  `marble-remote-browser.mjs`, `marble-guide-browser.mjs`, `marble-abandoned-browser.mjs` and
  `marble-fairness.mjs` all pass.

## Pictures

Seed 61 on Switchback, twelve marbles, 1280×720 TV and 390×844 phone (the phone is Ben's, ninth, 98% of the
course when the heat ends). Headless Chromium with the software renderer.

| | Before | After |
| --- | --- | --- |
| TV, six seconds after the winner | ![](marble-heat-finish-2026-12-17/before-tv-countdown.jpg) | ![](marble-heat-finish-2026-12-17/after-tv-countdown.jpg) |
| TV, the end | ![](marble-heat-finish-2026-12-17/before-tv-finished.jpg) | ![](marble-heat-finish-2026-12-17/after-tv-finished.jpg) |
| TV, the end, second page of the order | | ![](marble-heat-finish-2026-12-17/after-tv-finished-page2.jpg) |
| Phone, six seconds after the winner | ![](marble-heat-finish-2026-12-17/before-phone-countdown.jpg) | ![](marble-heat-finish-2026-12-17/after-phone-countdown.jpg) |
| Phone, the end | ![](marble-heat-finish-2026-12-17/before-phone-finished.jpg) | ![](marble-heat-finish-2026-12-17/after-phone-finished.jpg) |

Before, the same heat ran another 19 seconds after the winner (the last marble finished at 64.7 s).

## Change B: small fields get a pack (separate, can be dropped)

This answers problem 10 of the audit ("two-marble heats are slow and processional"), as the owner direction
records: try it as a separate change that can be dropped.

### What it does

- **With fewer than four players, house marbles join so that six marbles race.** Two players get four house
  marbles; three get three. Four or more players race alone, exactly as before.
- **House marbles are ordinary catalogue marbles nobody picked**, drawn from the heat's own seed (after the course,
  before the grid), entered after the players so they take the next slots, and placed on the shuffled grid like
  everyone else. Same physics. They are not anyone's pick, so they never block a phone from choosing a colour.
- **They are labelled as house marbles everywhere they are named:** "House · Cherry" (in italics) in the order
  column, "House" on the 3D plates (a plate shows the first word), and no place number in the order column (a
  dash). The podium shows players only.
- **A player's place is always counted among the players.** The order column numbers the players 1, 2, 3 among
  themselves; a phone reads "You finished 1st of 2 players · 63.49 s." or "Did not finish · 2nd of 2 players, 98%
  of the course."
- **If a house marble crosses first, the TV says so:** the caption reads "House marble Cherry crossed first", and
  at the end "House marble Cherry crossed first. Priya wins!" **In a filled grid the 15-second countdown starts when
  the first player crosses, not a house marble** (changed at review, 17 December 2026), so a house marble never
  cuts a player's race short. The heading is always the best-placed player ("Priya wins!"). The server sends this as
  `playerWinners`; while the heat runs it lists only a player who has crossed the line, and once it is over the
  best-placed player even if that player was still rolling at the cut-off.
- **Lobby switch:** "Fill the grid", a fifth button in the course row for the TV host or captain (beside the
  "Course" label on a narrow or sideways phone, so a captain's 320×568 lobby still fits), on by default. It is a
  plain value in the room (`fill`) kept for a rematch, as the course choice is (and, like the course choice, reset
  when Marble Race is entered again from the games-night lobby). The TV's lobby status adds "House marbles make it
  six." while it applies. With it off, the heat draws exactly the same numbers as before: same grid, same race.
- **The heat's cut-off counts from the first marble across the line, house or not**, because it is a property of
  the heat.

### Where it lives (how to remove it)

All in the commit "Marble Race: house marbles fill small fields" on top of Change A:

- `public/marble-preview/heat.js`: `houseFill`, `houseMarbles()`, the `house` option of `createHeatWorld()` and the
  `house` flag on a racer and its row;
- `marble-room.js`: the `fill` field, the `fill` action, `playerWinners()`, and three lines in `start`;
- `public/marble-preview/room-client.js`, `room.html`, `room.css`: the switch, the labels and the wording;
- `test/marble-house-fill.test.js`; the abandoned-picks, reliability and room tests switch the fill off (or count
  the house marbles) where they test other things; `scripts/marble-room-browser.mjs` switches it off through the
  real button; the house section of `scripts/marble-fairness.mjs`; this section of the record and three pictures.

Reverting that one commit removes it completely and leaves Change A as it is.

### Fairness and pace with house marbles

From `scripts/marble-fairness.mjs` (300 heats per course, field size and setting; seeds `k × 15485863 + players`;
the players' colours are a seeded choice). "Best player by slot" counts, for each player slot, the heats in which
that player was the best-placed player. With the fill on, the players hold slots 1 to n and house marbles the
rest; the grid cells are shuffled across all six.

| Course | Players | Fill | Best player by slot | χ² | Winner (mean) | Lead changes per heat | House marble first |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Switchback | 2 | off | 134 166 | 3.41 | 59.5 s | 2.16 | – |
| Switchback | 2 | on | 159 141 | 1.08 | 53.9 s | 4.07 | 66% |
| Switchback | 3 | off | 89 112 99 | 2.66 | 56.5 s | 2.79 | – |
| Switchback | 3 | on | 105 89 106 | 1.82 | 54.2 s | 4.11 | 49% |
| Whirlpool | 2 | off | 149 151 | 0.01 | 62.4 s | 1.92 | – |
| Whirlpool | 2 | on | 145 155 | 0.33 | 57.4 s | 3.67 | 66% |
| Whirlpool | 3 | off | 108 97 95 | 0.98 | 61.0 s | 2.77 | – |
| Whirlpool | 3 | on | 108 98 94 | 1.04 | 57.7 s | 3.76 | 52% |
| Cascade | 2 | off | 146 154 | 0.21 | 65.5 s | 1.84 | – |
| Cascade | 2 | on | 146 154 | 0.21 | 58.3 s | 4.11 | 69% |
| Cascade | 3 | off | 98 100 102 | 0.08 | 62.7 s | 2.65 | – |
| Cascade | 3 | on | 104 92 104 | 0.96 | 58.4 s | 3.98 | 47% |

The p = .05 lines are 3.84 (two players) and 5.99 (three). **Every run is well inside them: with house marbles
in, a player's chance of being the best-placed player does not depend on the slot.** The script fails at p = .001
(10.83 and 13.82), because twelve tests at .05 would fail about half the runs on noise. A house marble crosses
first about as often as chance says it should (4 in 6 for two players, 3 in 6 for three).

**Pace:** with the fill on, the lead changes about twice as often (1.8 to 2.2 lead changes per heat become 3.7 to
4.1), the winner is home 2 to 7 seconds sooner, and each player's marble touches another marble about four times
as often (from a one-off run, 200 heats each: 2.4 to 2.7 contacts per player in a two-player heat, 10.9 to 12.6
with the fill on).

**The cost:** a house marble can win, and the cut-off counts from it, so more players are still rolling when the
heat ends (same one-off run): in two-player heats 2% → 10% of players on Switchback, 2.5% → 16.5% on Whirlpool and
13% → 33% on Cascade; in three-player heats 5% → 10%, 6% → 15% and 21% → 31%.

### My view

On the numbers it makes small heats better: a real pack, twice the overtaking, shorter races, and no slot
advantage. The honest wording holds up in the pictures. Two things a group should judge:

- In two-player Cascade heats a third of players did not finish, because a house marble started the countdown.
  **Changed at review:** in a filled heat the cut-off now counts from the first **player** across the line
  (`cutoffTick` in `heat.js`). Heats in small groups run a little longer, and the winner-by-slot fairness is
  unchanged because the physics are untouched; only the moment the heat ends moved.
- Being beaten by "House · Cherry" may feel odd to some groups. The switch is there for that, and the headline is
  always a player.

### Pictures (Change B)

Seed 36 on Switchback, two players (Priya and Sam) and four house marbles; Cherry, a house marble, crosses first.

| | |
| --- | --- |
| TV in the countdown | ![](marble-heat-finish-2026-12-17/house-tv-countdown.jpg) |
| TV at the end | ![](marble-heat-finish-2026-12-17/house-tv-finished.jpg) |
| Sam's phone at the end (did not finish) | ![](marble-heat-finish-2026-12-17/house-phone-finished.jpg) |

## Not checked

- A real Fire TV Stick, real phones, and a real group: nobody has watched a countdown in a room.
- Whether 15 seconds feels right to a group. It is one constant, `heatCutoffAfterMs` in `heat.js`.
- The 3D nameplates on marbles that did not finish: they keep their plates on the finish picture, as marbles
  still rolling always did. `course.js` was not changed (draft pull request #232 overlaps it).
- The withdrawn explanation film still says everyone gets to finish.
- Change B in a browser with a real server: the room browser script switches the fill off through the real
  button; the house labels were checked in the pictures above (a mocked room fed real snapshots), not in a full
  run with phones.
- The gold "1" badge on the 3D plate marks the first marble across the line, which can be a house marble
  ("1 House"). That is in `course.js`, which was not changed.
