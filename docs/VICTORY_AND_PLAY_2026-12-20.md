# Game night checks, 20 December 2026

This branch builds on the trailer draft. It changes no room credentials, point values, adult defaults or live infrastructure.

## How to repeat the physics check

Run `node scripts/marble-gate-audit.mjs 12` on Node 22. The same 12 seeds at each of 2, 4, 12, 13 and 24 marbles run on all three courses with the saved and current solvers. Each column compares the same 1,980 entrants in 180 heats per version. A breach means crossing the front face of a full-width closed panel below rail height, excluding marshal returns. Shutters, jumps and rollbacks have separate regression tests. No other players, network or rendering are involved.

| Measure | Legacy | New |
| --- | ---: | ---: |
| Gate breaches | 378 | 0 |
| Heats with a breach | 107 | 0 |
| Automatic recoveries | 191 | 157 |
| Mean winner time | 53.65 s | 54.59 s |
| Still racing after the grace period, Switchback | 60 | 53 |
| Whirlpool | 102 | 133 |
| Cascade | 181 | 154 |

A trailing marble could push a stopped leader through a closed panel in the collision pass. On large grids this could open the gate permanently. The new pass checks both participants against the panel again. A blocked marble now records a hit. The marshal gives a reversed marble time to roll downhill, with the same six-second hard stop. Older worlds keep their motion through the existing saved-world path. The historical trajectory test now explicitly loads that version and retains its original expected result. New trajectory checks cover 4, 12 and 24 racers.

Check Whirlpool with 12 and 24 players in person before changing its 15-second grace period. Lock waits and the removal of short recovery skips can leave the back of the field farther behind. These are simulated races and the sample cannot establish lane fairness.

Pinfall Party now records the exact fall tick and shows the side of the impact correctly. Pins settle against the deck using the rendered profile. The Classic replay camera stays inside the kickback wall. In the development sample of 72 Classic throws and 12 Pin Storm volleys, all 84 underlying results were unchanged. Additional recorded frames cost about 2.75% in this sample. Run the strike engine and renderer tests plus the browser checks on physical TV hardware for frame pacing.

## Content and presentation

- [64 shared quiz cards and nine linked wordings](QUESTION_FIELD_NOTES_2026-12-20.md). Equivalent estimates use a stable slider range. The whole-bank review date remains unchanged.
- [48 More or Less comparisons](MORE_LESS_CULTURE_2026-12-20.md). Regular now has 130 comparisons, with 416 across all tiers.
- Family Floor Time gains 30 situations with three possible sides each. The 90 new matchups bring the totals to 230 situations and 517 matchups. The original pairing IDs and After Hours decks stay intact.
- The [Star Cup](BRANDING_ASSETS.md#star-cup-20-december-2026) decorates shared winner banners, the evening winner strip, the recap and the optional poster. The strip is 82,902 bytes. The poster still is 70,748 bytes. Neither requires a WebGL context. The podium uses the server rank for every gold slot. A shared win with unequal scores no longer prints one person's points for everybody.

The local Chromium game-night checks exercised a three-person downloadable poster with a missing-image fallback, an eight-person tie with a waiting guest, rematches, phone refresh, keyboard use and reduced motion. Browser coverage here does not establish release readiness on a physical Fire Stick or mobile Safari.
