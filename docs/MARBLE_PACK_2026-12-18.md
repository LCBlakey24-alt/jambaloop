# Marble Race · Keeping the field together

## What changes for players

In a 13–24 marble heat, the first marble through each timed gate opens the route for the pack. The whole marble must clear the far edge. A gate cannot shut on the next group, even if the leader rolls back. Until that first crossing, locks, shutters and shortcuts keep their normal timing. This addresses a pattern from the [24-player audit](MARBLE_RACE_24_2026-12-18.md) where repeated closures left nearly half of Cascade Forks short of the finish line at the countdown.

The winner still starts the 15-second clock. Unfinished racers still rank by distance. There is no extra acceleration, manual steering or per-player assistance. The launch, colours, contact solver, recovery and finish-time interpolation are unchanged. The first body holds the group's clearance marker alongside the hinge state. The simulation updates it after every marble has seen the same gate state for the tick. Room snapshots export the resulting panel positions to the 3D view. The plain numeric marker survives room recovery. Smaller fields and older sealed heats without that marker continue cycling the gates throughout the race.

The broadcast offers the most recent finisher a place in the shot. If that finisher is too far ahead to fit, the camera now includes nearby challengers instead of dropping the whole pack. The shot still has to keep the active leader or the selected marble visible. Computing the size of a group now extends four bounds once per marble, avoiding repeated slices and fits of each prefix on every frame.

## Reproduce

Run on Node 22 with locked dependencies. For a paired comparison run the same audit at baseline `e5d05b340ef3` and on the proposed change.

```sh
node --test --test-concurrency=1 test/marble-pack.test.js test/marble-camera.test.js test/marble-launch.test.js test/marble-heat-finish.test.js
node scripts/marble-large-field-audit.mjs --heats=120 --sizes=24 --bank=9346
```

The deterministic audit uses the real fixed-step simulation and identical seeds for both versions. Each course has 120 heats with 24 racers, or 2,880 places. Count a cutoff place only when that racer had yet to cross the line. Check the audit's per-slot and per-row results in addition to the totals. Small samples can expose a large bias but cannot prove equal chances. Review the recovery count too, as a recovery can produce a visible jump.

## Paired replay check

The prior measurements for bank 9346 are in the [24-player audit](MARBLE_RACE_24_2026-12-18.md). The same 360 seeds ran with the new latch. Each course represents 2,880 places.

| Course | Cutoff places before → after | Mean winner time in seconds before → after | Marshal returns before → after | Front wins after, out of 120 |
| --- | ---: | ---: | ---: | ---: |
| Switchback Circuit | 570 → 306 | 47.95 → 45.12 | 63 → 95 | 56 |
| Whirlpool Coil | 1,010 → 527 | 50.88 → 46.98 | 215 → 219 | 59 |
| Cascade Forks | 1,425 → 638 | 50.05 → 44.09 | 410 → 528 | 47 |

The 360 heats reduced cutoff places from 3,005 to 1,471 of 8,640 (34.8% to 17.0%). A separate old-vs-new replay of the first ten trials per course reduced cutoff places from 258 to 120 of 720. These trials are included in the totals.

The tradeoff was more marshal returns (688 → 842), especially on Cascade. Inspect where the denser pack stalls or falls during a real playtest. No automated fairness flag triggered. The front row took 162 of 360 wins and finished ahead in 48.59% of cross-row comparisons. Recheck the 47 front wins on Cascade using new seeds before drawing conclusions about that course.

## Device checks

The 22 focused tests above cover the panel state, a physical crossing, restoration, legacy heats, the countdown, launch clearance, camera fit and lead selection. The Chromium course budget check for Cascade Forks with 24 marbles passed at 1280 × 720 on the TV (101 draw calls, 69,958 triangles) and 390 × 844 in the player view (44 draw calls, 56,752 triangles). The larger asset total was 107,482 bytes. This measures one frame per view in software WebGL. It does not test physical Fire TV performance.

To check the view manually, start a full room, watch a gate while the pack rolls through and follow a phone that finishes late. Check the last few metres when a finisher and a distant chasing pair are on different parts of the track. Check the actual TV from the sofa as well as the browser checks.

## Tilt feasibility

Keep the shared race gravity-only. A future optional steering game could reuse the course and camera. Real steering would need the phone to send a bounded intent for its own marble, with equivalent touch controls. The server would apply it on fixed ticks, forget it on disconnect, and preserve the resulting state across a handover. Seed-only race replays and fairness baselines would then need an input history too. No permission or motion data is needed for this update.
