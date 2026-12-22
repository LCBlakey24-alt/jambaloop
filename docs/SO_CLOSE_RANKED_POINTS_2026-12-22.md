# So Close: ranked points (22 December 2026)

Owner direction, 22 December 2026: an exact estimate earns 200; otherwise the closest are ranked 100, 75, 50 and 25; ties share fairly.

## The rule

| Place | Points |
| --- | --- |
| Exact guess | 200 |
| Closest | 100 |
| Second | 75 |
| Third | 50 |
| Fourth | 25 |
| Anyone further out, or no guess | 0 |

- Over and under count the same.
- Tied players share a place. Each gets its full points, and the places they fill are used up. Two tied for first earn 100 each and the next player is third, on 50.
- An exact guess takes first place, so the next closest earns 75. Several exact guesses each earn 200.
- Speed never matters.
- The nearest guess (or guesses) still wins the round, for streaks and round wins.
- In teams, every member's points count towards the team average.
- **Way Off is unchanged.** It is decided by elimination.

The rule lives in `so-close-scoring.js`. Points stay on the server until the results stage, as before.

## What changed on screen

- The TV lists every award. An exact guess reads "Spot on" instead of "0 metres away".
- Phones name the place: "Second closest!", "Third closest!", "Fourth closest!".
- The lobby states the rule. It used to say "100 base pts" for both So Close and Way Off.

## Also fixed: the wheel changed typed numbers

After a flick, the number wheel coasts for about a second. Typing a number or tapping an arrow in that time did not stop it, so 42 could become 5,042 and be locked in. Any touch, typing or arrow now stops the wheel, and so does moving to the number field with a keyboard or remote. This applied to every game with the number wheel.

## Sound

The recorded guide and its film give only the 100 and 200 awards, so both are withdrawn (`public/outdated-recordings.js`) and the written guide is shown. The short introduction ("Closest wins, and an exact answer scores double") is still true and still plays. Nothing was recorded or paid for.

## Still to do from the same brief

Marker movement and clicks, the results scale when one guess is far out, slower awards, and showing the phone's wheel on the TV. Not yet played by a real group.

## Added the same evening: guesses on a still screen

With motion turned off (or on a device that asks for less of it), the TV shows every locked guess at once instead of
turning through them. That was one run-on sentence, and with thirty players it ran off the panel in So Close and Way
Off. It is now one short label per number, smallest first, with the people who chose it. Up to thirty numbers are shown;
a bigger room is told how many more there are. Checked with thirty different guesses at 1280×720 and 1920×1080.
