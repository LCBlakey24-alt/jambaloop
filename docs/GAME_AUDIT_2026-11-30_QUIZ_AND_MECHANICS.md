# Game audit — quiz and mechanics games (30 November 2026)

Branch `work/audit-quiz`, from `main` at `c010931`. Scope: the quiz, estimate, survival and card-mechanics games plus the custom quiz builder. This is a code review backed by failing-first regression tests and real HTTP flows against a spawned server. It is not a playtest or a device test. Nothing here is merged or deployed.

## Confirmed defects fixed

| # | Game | Defect | Fix | Test |
|---|---|---|---|---|
| 1 | Grid Gambit | All 36 tiles were always played, so with 5, 7, 8, 10 or 11 seats the first seats got one more pick than the others (e.g. 8/7/7/7/7 with five players, each pick worth 100–600). | Play whole laps only. The final partial lap (always fewer tiles than seats) stays unplayed. 2, 3, 4, 6, 9 and 12 seats still play all 36. | `test/audit-turn-fairness.test.js` — failed for 5 players before |
| 2 | Board Race | A turn limit that was not a multiple of the number of pieces gave the first pieces an extra roll (12 turns for 5 racers = 3/3/2/2/2 rolls; position decides the result when turns run out). | When the game starts, the limit rounds up to a whole lap (12 → 15 for 5 racers, 12 → 16 for 8 teams). The lobby still shows the chosen length. | `test/audit-turn-fairness.test.js` (HTTP) |
| 3 | Bank | The first player to join always took the first turn of an immediate-win race, and again in every rematch. Relic Riot and Colour Circuit already randomise this. | `startBank` shuffles the seats using the server's `crypto.randomInt` (injectable as `seatRandomInt`). The engine is unchanged. The existing unit fixture now pins its seating explicitly. | `test/audit-turn-fairness.test.js` |
| 4 | Catch Up | Game Night stars followed the side verdict, but the TV leaderboard and each phone's final place ranked individual points. A winning-side player could be shown 3rd (with no phone celebration) while a losing-side player was shown 1st. | Final places and the finished leaderboard use the side verdict (rounds, then right answers, then fewer mistakes). Points only order players within a side. A drawn match gives everyone first. | `test/audit-catch-up-ranks.test.js` (sealed-room restore) |
| 5 | Way Off (coordinator report) | With everyone equally far from the answer, the reveal said "3 players share the win, +100 each" and also eliminated the slowest. A big room's quarter-cut could also cut a closest guess. | The cut only takes guesses strictly further than the round's closest guess. If all guesses are level, nobody goes and the TV says "Every guess was equally far" (`wayLevel`). Equal *furthest* guesses keep the documented slower-guess tie-break, and missing guesses still go out first. An eliminated player can no longer be credited as a winner in the same round. | `test/audit-way-off-ties.test.js` — both cases failed before |

Room state stays plain data. No new timers were added, so `resumeTimers` is unchanged.

## Per-game record

**Classic Quiz, Spin the Wheel, Dice Rally, Team Showdown.** I checked answer validation (type, range, order permutation), the deadline boundary (an answer at exactly `ends` is refused, and the reveal fires at the same instant), double submits, `questionVersion` on replaced questions, pause/resume shifting the speed bonus, the doubling schedule, Dice multipliers, private team questions, per-member team averages and rivalry round scoring, and score breaks. **No defect found.** Team rounding is per round (≤0.5 point each round) and is noted only.

**Knockout, including custom Knockout.** I checked lives, the "nobody left standing" spare, team survival, the closest-number decider with its faster-guess tie-break (a single winner is required here), decider exhaustion (shared survivors after 10 deciders without guesses), the custom-quiz-then-built-in continuation, and survival ranks. **No defect found.**

**So Close.** Equal nearest guesses both get 100 and an exact guess gets 200, independent of order. Staged reveal privacy is unchanged. **No defect found.** Live TV guesses (owner-approved) let a late guesser see earlier ones; see playtest notes.

**Way Off.** See fix 5. Also checked: silent players go first, nobody goes if nobody guesses, at least one player remains, the 60-round cap, and survival ranks.

**More or Less.** Elimination reprieve, shared finish, stale and duplicate votes, and watching players. A bank scan of 65 pairs found no tied values, duplicate IDs or prompt/direction mismatches. Option order is randomised, so the bank's 46/19 first-option skew is not visible to players. Nine pairs are within 3% of each other (for example Arkansas and Colorado rivers, 1469 vs 1450 miles). They are sourced and named, but are for content owners to keep under review. **No engine defect.**

**Hot Potato.** Holder rotation, `step` freshness, host rescue, catches, match placings and practice mode. **No defect found.**

**Quiz Race.** League standings and finish-order ranks reviewed. Movement and power balance were covered by the earlier review. **No new defect.**

**Spotlight Wheel.** Equal contestant laps, balanced expert turns, advice and answer privacy, game and index freshness. **No defect found.**

**Catch Up.** See fix 4. Also checked: `step` freshness, wrong-answer freeze, chase-must-beat-target, round and decider order.

**Grid Gambit.** See fix 1. Answer key privacy, turn/tile binding and host skip were also checked.

**Rare Find (logic only).** Review tokens, approve/reject, canonical matching, panel vs room scoring, stale index. **No defect found.**

**Brain Ladder.** Lives, elimination and level points. With 2 lives and rising level points, ranking by lives then score always matches survival order. Second-smallest regression retained. **No defect found.**

**Bank.** See fix 3. Banking threshold, pair/Joker/wrong outcomes, receipts and retries, and disconnected pass all re-checked.

**Relic Riot, Colour Circuit.** Adapter, host pass, ranks and privacy reviewed. Both already randomise the first seat. **No defect found.**

**Custom quiz builder.** `validateQuiz` (title, 1–40 questions, distinct options, estimate bounds including negatives) matches the server's answer floor `min(0, question.min)`. An order question is never shown already in order. **No defect found.**

## Answer-clue finding (not fixed: content banks are owned by other workers)

This is the same kind of shortcut as Brain Ladder's, but milder. When all four multiple-choice options are numbers, the correct value is almost always one of the **two middle values**:

- Shared multiple choice: **172 of 193** numeric questions (89%). Smallest 11, second 91, third 81, largest 10.
- Grid Gambit catalogue: **62 of 66** (94%).

Ignoring the smallest and largest numbers therefore gives a player roughly a free 50/50 on numeric questions. It does not point to one fixed position, as Brain Ladder's did. To fix it, distractors need regenerating so the four ranks are balanced. This is a content-bank change. The figures were reproduced with a scratch scan over `makeQuestions` and `gridQuestionCatalogue`. The longest option is correct 30% of the time (441/1485), which is close to chance.

## Needs real-player or device testing

- **Board Race:** team/piece 0 (the first joiner's side) always rolls first, and "first to the finish wins" ends mid-lap. Is the first-mover edge acceptable, or should the starting team be randomised or the lap completed?
- **Catch Up:** with an odd player count the sides are uneven (2 v 1 with three players). Watch whether the bigger side's extra answerers decide matches.
- **Grid Gambit:** do players notice or mind the 1–4 unplayed tiles at 5, 7, 8, 10 or 11 seats?
- **So Close / Way Off:** with live TV guesses, does waiting to lock in become a dominant tactic?
- **Team modes:** the phone's "Final rank" is an individual placing while the team result decides stars. Check that this reads clearly on the sofa.
- **Bank:** match length and the immediate-win edge with random starts.
- **Way Off:** the new "Every guess was equally far" line on a real TV.
