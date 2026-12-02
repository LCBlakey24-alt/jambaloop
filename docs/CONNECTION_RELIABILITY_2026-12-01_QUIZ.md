# Connection reliability — quiz games (1 December 2026)

Branch `work/reliability-quiz`, from `main` at `a755032`. Scope: Classic Quiz, Spin the Wheel, Board Race, Dice Rally, Knockout, Quiz Race, Team Showdown, Spotlight Wheel, Brain Ladder, Top Answers, Rare Find, So Close, Way Off, Catch Up, More or Less and Grid Gambit.

The lifecycle audit of 30 November ([quiz and mechanics](GAME_AUDIT_2026-11-30_QUIZ_AND_MECHANICS.md)) is not repeated here. This pass is about connections only: what each game does when a phone sleeps, a player leaves, a page reloads, someone joins late, the TV drops, a button is tapped twice or late, and the server is replaced mid-step.

It is a code review proved by tests against a real server and the real engines. It is not a device test. Nothing here is merged or deployed.

## How it was tested

- Every test starts the real `server.js` and talks to it as the TV and phones do: the same requests and the same live stream.
- **A phone asleep** is a live stream that closes. **A player gone for good** is a phone that sends nothing for longer than the 18-second reconnect grace; the server notices within 3 seconds more.
- **"By itself"** means the test makes no request at all and waits for the change to arrive on a stream. This proves the clock is running on the server, not being nudged along by a screen.
- **A replaced server** is a second server process given the TV's sealed copy, as in a deploy. One test kills the first server without warning, as in a crash.

New tests:

| File | Covers |
|---|---|
| `test/reliability-quiz.test.js` | Classic, Wheel, Board, Dice, Knockout, Showdown, So Close, Way Off |
| `test/reliability-quiz-turns.test.js` | Spotlight, Brain Ladder, Top Answers, Rare Find, Catch Up, More or Less, Grid Gambit, Quiz Race |
| `test/reliability-quiz-handover.test.js` | All 16 games restored mid-step on a new server, plus a paused question, an untimed question and a crash |

## Confirmed defects fixed

Each test below failed before its fix and passes after.

| # | Game | Scenario | Defect | Fix | Test |
|---|---|---|---|---|---|
| 1 | Brain Ladder | A player leaves for good | When everyone else had answered and the one player still to answer left, the puzzle never closed. Brain Ladder only checked "has everyone answered?" when an answer arrived, not when someone left. The room waited until the TV or captain pressed Next. Top Answers, Rare Find and More or Less already re-check when someone leaves. | `advanceBrainWhenReady` in `brain-ladder.js`, called from the presence check in `party-games.js`. | `reliability-quiz-turns`: "Brain Ladder: the question closes once the only player who has not answered has left" (engine) and "a player who leaves for good: Brain Ladder, Top Answers, Rare Find and More or Less finish the step without them…" (real server) |
| 2 | Classic, Wheel, Board, Dice, Knockout, Showdown | Sealed copy mid-question, no answer timer | A restored room moved a timed question's start on by the time the room was away, but not an untimed question's. An answer given after the restart was recorded as slower by the whole gap (4 seconds in the test; a minute in a deploy). That answer time decides places between players level on points, which is common without a timer. | One condition in `reviveRoom` (`server.js`): the question's start moves on whether or not there is a deadline. | `reliability-quiz-handover`: "a question with no clock: the time the room was away is not counted as a player's thinking time" |
| 3 | Every game (found here, room-wide) | Sealed copy after a crash | Screens ignore any update older than the one they are showing. After a crash the TV's copy can be a few updates behind what the screens last saw. The restored room's updates then looked older, so the TV and every phone stayed frozen on a step the room was no longer at, and Next was ignored because it named the wrong step. Only reloading each page cleared it. A deploy does not hit this (pages reload onto the new build); a crash on the same build does. | A restored room counts its updates on from 1,000,000 further (`RESTORED_REVISION_JUMP` in `reviveRoom`), more than a room can publish in the 20 minutes a copy stays valid. | `reliability-quiz-handover`: "after a crash the restored room is newer than anything a screen saw before, so no screen ignores it" |

Fix 3 is outside the quiz games. It is in its own commit so it can be dropped if the room-wide sweep fixes it another way.

No new timers were added, so `resumeTimers` is unchanged. Room state stays plain data: the server reported nothing left out of any mid-step copy.

## Per-game results

Key: **Fine** means tested and correct. **Fixed** refers to the numbered fix above. **Owner** refers to the numbered question in the next section.

Scenarios: (1) phone asleep, back within the grace and after it; (2) player leaves for good; (3) page reload with the same key; (4) late joiner; (5) TV refresh or drop; (6) second, late and stale taps; (7) sealed copy mid-step.

### Classic Quiz

| Scenario | Result |
|---|---|
| 1 Phone asleep | Fine. Within the grace the seat still counts and the answer is kept. After it, the round closes without them; on return they see the current screen and can answer the next question. |
| 2 Leaves for good | Fine with auto-reveal: the round closes once the others have answered. Without auto-reveal or a timer the TV or captain presses Reveal (Owner 6). |
| 3 Reload | Fine. Same question, own locked answer, same deadline, no answer key, none of the TV's boards. |
| 4 Late joiner | Fine. Waits, is not counted or waited for, and is in the next game after a rematch. |
| 5 TV drops | Fine. The clock runs out on the server; the captain moves on; the TV returns to the same question and deadline. |
| 6 Taps | Fine. Second answer changes nothing; answer after the reveal, for another question or game is refused; double Next moves one step, including past a score checkpoint. |
| 7 Sealed copy | Fine for the timed question, the pending auto-reveal and a paused question. **Fixed (2)** for the untimed question. **Fixed (3)** after a crash. |

### Spin the Wheel

| Scenario | Result |
|---|---|
| 1, 2, 3, 4, 6 | Fine. As Classic Quiz for the question. |
| 5 TV drops | Fine. The captain spins with the TV away; a double tap is one spin; the question follows on the server's clock; a refresh mid-spin shows the same category. |
| 7 Sealed copy | Fine mid-spin: the same category, and the question opens by itself. **Fixed (2)**, **Fixed (3)**. |

### Board Race

| Scenario | Result |
|---|---|
| 1, 3, 4, 6 | Fine. A late joiner is on no team; teams are unchanged. A prediction after the roll is refused. |
| 2 Leaves for good | Fine for the question. On their team's turn a team-mate or the TV host rolls. **Owner 1** if the whole team has gone and the TV is away. Their team's average still counts them (Owner 7). |
| 5 TV drops | Fine when the active team is there: they roll once on a double tap and the die finishes on the server. **Owner 1** otherwise. |
| 7 Sealed copy | Fine mid-roll: the same die, move and position, and the question opens by itself. **Fixed (2)**, **Fixed (3)**. |

### Dice Rally

| Scenario | Result |
|---|---|
| 1, 2, 3, 4, 6 | Fine. As Classic Quiz. |
| 5 TV drops | Fine. The captain rolls once; the question follows by itself; a refresh shows the same dice. |
| 7 Sealed copy | Fine mid-roll: the same dice. **Fixed (2)**, **Fixed (3)**. |

### Knockout

| Scenario | Result |
|---|---|
| 1 Phone asleep | Fine technically. A question missed while asleep costs a heart (Owner 5). |
| 2 Leaves for good | Fine. They lose a heart per question and go out after three; the room stops waiting for them as soon as they have gone. |
| 3 Reload | Fine. Hearts, place and answer are kept. A player who is out stays out and keeps watching the right screen. |
| 4 Late joiner | Fine. The number still in is unchanged. |
| 5 TV drops | Fine. As Classic Quiz. |
| 6 Taps | Fine. A player who is out cannot answer and is not waited for, even with their phone connected. |
| 7 Sealed copy | Fine: hearts, answers and the clock. **Fixed (2)**, **Fixed (3)**. |

### Team Showdown

| Scenario | Result |
|---|---|
| 1, 2, 4, 5, 6 | Fine. As Classic Quiz. A late joiner is on no team. An absent member still counts in a team average (Owner 7). |
| 3 Reload | Fine. With private questions each phone gets its own question back and the TV has none. |
| 7 Sealed copy | Fine: teams, answers and the clock. **Fixed (2)**, **Fixed (3)**. |

### So Close

| Scenario | Result |
|---|---|
| 1, 2, 4 | Fine. As Classic Quiz. |
| 3 Reload | Fine. The locked guess is kept; only the TV has the live guess board. The phone's wheel position before locking is not restored (device check below). |
| 5 TV drops | Fine. The captain reveals; the guesses, then the answer, then the results are released on the server's clock; the answer and winners are held back from every screen until their stage. |
| 6 Taps | Fine. A late wheel update cannot move a locked guess. Skip twice is one skip. Next twice is one round. A skip for a reveal that has gone is refused. |
| 7 Sealed copy | Fine mid-reveal: the answer and scores are still held back, and the stages carry on by themselves. **Fixed (3)**. |

### Way Off

| Scenario | Result |
|---|---|
| 1 Phone asleep | Fine technically. A round missed while asleep puts that player out at once (Owner 5). |
| 2 Leaves for good | Fine. The silent player is the one who goes that round, and nobody else. |
| 3, 4, 5, 6 | Fine. As So Close. A player who is out cannot guess. |
| 7 Sealed copy | Fine mid-reveal: nobody is shown as out until the results stage. **Fixed (3)**. |

### Quiz Race

| Scenario | Result |
|---|---|
| 1, 2 | Fine. The race runs on the server's clock whoever is connected. An absent kart keeps base speed, its questions time out, and the race ends 10 seconds after the first finisher. |
| 3 Reload | Fine. The phone gets its own current question and counts; the TV never holds a phone question. |
| 4 Late joiner | Fine. Watches; is not a racer. |
| 5 TV drops | Fine. The race finishes with no screen asking. The captain pauses, resumes and starts the next league race. |
| 6 Taps | Fine. A second answer to the same question, an answer after the flag, and an answer left over from the previous league race are refused. A second pause tap does not un-pause. |
| 7 Sealed copy | Fine mid-race: the race clock carries on from where it stopped, no kart goes backwards, and the race finishes by itself. **Fixed (3)**. |

### Spotlight Wheel

| Scenario | Result |
|---|---|
| 1, 2 | Fine: never stuck. An absent expert or contestant is skipped by one press from the TV or captain, or by the optional timers. Absent players are still given turns (**Owner 4**). |
| 3 Reload | Fine. The expert keeps their advice; the contestant sees it only at the answer step; nobody else, the TV included, sees advice or answer before the reveal. |
| 4 Late joiner | Fine. In nobody's turn order. |
| 5 TV drops | Fine. The captain moves every step on. |
| 6 Taps | Fine. A double tap skips one step. Late advice and a late answer are refused. |
| 7 Sealed copy | Fine: the same contestant, expert and question, and the advice timer runs out by itself into a fresh answer timer. **Fixed (3)**. |

### Brain Ladder

| Scenario | Result |
|---|---|
| 1 Phone asleep | Fine technically. A puzzle missed while asleep costs a life (Owner 5). |
| 2 Leaves for good | **Fixed (1)**. |
| 3 Reload | Fine. Own locked answer and lives; no answer key. |
| 4 Late joiner | Fine. Not counted or waited for. |
| 5 TV drops | Fine. The captain closes the puzzle and moves on. |
| 6 Taps | Fine. A second answer and a late answer are refused; a stale press changes nothing. |
| 7 Sealed copy | Fine: the locked answer, lives and the optional timer. **Fixed (3)**. |

### Top Answers

| Scenario | Result |
|---|---|
| 1, 2 | Fine. The vote and the prediction each close without an absent player; on return they join the step in progress. |
| 3 Reload | Fine. Own vote and prediction; counts stay hidden through both steps. |
| 4, 5 | Fine. |
| 6 Taps | Fine. A double tap closes one step, not two. A late vote is refused and not counted. |
| 7 Sealed copy | Fine: the vote closes on its timer and the prediction step starts with its own. **Fixed (3)**. |

### Rare Find

| Scenario | Result |
|---|---|
| 1, 2 | Fine. Answers close without an absent player. |
| 3 Reload | Fine. Own typed answer is kept and locked; no other phone, nor the TV while answers are open, can read it. |
| 4 Late joiner | Fine. |
| 5 TV drops | Fine for writing and the reveal. A refreshed TV keeps its review decisions. During the review only the TV can move on, by design (**Owner 3**). |
| 6 Taps | Fine. The review cannot be skipped with an answer undecided. A stale press does not start the next round. |
| 7 Sealed copy | Fine: the answer stays private in the copy and on the TV, and the timer runs out by itself. **Fixed (3)**. |

### Catch Up

| Scenario | Result |
|---|---|
| 1, 2 | Fine. Any member of the side answers; the leg always ends on its clock. A phone not connected when the sides are picked plays on no side (**Owner 8**). |
| 3 Reload | Fine. The same question and deadline on every phone; no answer key. |
| 4 Late joiner | Fine. Waits; cannot answer. |
| 5 TV drops | Fine. The leg ends on the server; the captain starts each leg. |
| 6 Taps | Fine. A team-mate's tap for a question already answered never lands on the next question. A tap after the bell is refused. Answers never restart the clock. |
| 7 Sealed copy | Fine mid-leg: the same question and count, and the leg ends by itself with the right target. **Fixed (3)**. |

### More or Less

| Scenario | Result |
|---|---|
| 1 Phone asleep | Fine technically. In elimination a round missed while asleep puts that player out (Owner 5). |
| 2 Leaves for good | Fine. The round closes without them. |
| 3 Reload | Fine. Own locked choice; no values or answer before the reveal. |
| 4, 5 | Fine. |
| 6 Taps | Fine. A second vote and a late vote are refused; a double tap does not skip the result. |
| 7 Sealed copy | Fine: the locked choice and the optional timer. **Fixed (3)**. |

### Grid Gambit

| Scenario | Result |
|---|---|
| 1 Phone asleep | Fine. The turn waits. The TV can pass a connected player only after a confirmation. |
| 2 Leaves for good | Fine with the TV there: after the grace the TV is offered the pass, and later turns skip absent seats by themselves. **Owner 2** with the TV away. |
| 3 Reload | Fine. The player whose turn it is and the TV keep the open question; nobody else has it; nobody has the key. |
| 4 Late joiner | Fine (also in `grid-gambit-http.test.js`). |
| 5 TV drops | Fine while the active player is there; the captain moves on after each tile. **Owner 2** otherwise. |
| 6 Taps | Fine. A second pick cannot swap the tile. A second answer is refused and the tile scores once. A second pass does not pass the next player too. A pick from a passed turn is refused. |
| 7 Sealed copy | Fine mid-question: the same turn, tile and question, with no result shown. **Fixed (3)**. |

## Questions for the owner (not changed)

These are design choices, not bugs. Current behaviour is unchanged.

1. **Board Race, TV away.** Only the team whose turn it is, or the TV host, can roll or choose a lane. If that whole team has gone and the TV has dropped, the game waits for one of them. Should the captain be able to roll (not choose the lane) for an absent team while the TV is away, as they can cover other TV steps?
2. **Grid Gambit, TV away.** Only the TV host can pass a stalled turn ([Grid Gambit rules](GRID_GAMBIT.md)). With the TV away and the active player gone, the game waits. Also, when one player is left, the TV must pass the absent seat before each of their turns. Should the captain cover the pass while the TV is away?
3. **Rare Find review.** Only the TV sees and judges unrecognised answers. If the TV drops during the review, the room waits for it to return. This is the documented design; confirm no fallback is wanted.
4. **Spotlight Wheel, absent players.** A player who has left is still picked as expert (so the contestant gets no advice) and still gets contestant turns (one press each to skip). Should experts be drawn from connected players, and should an absent contestant's turn be skipped automatically?
5. **A missed question while a phone is asleep** costs a heart in Knockout, a life in Brain Ladder, and puts the player out in Way Off and More or Less elimination. Is that the intended price, or should a player who was away get one free miss?
6. **No timer and no auto-reveal.** If a player leaves, the room waits for the TV or captain to press Reveal. This is as designed; noted only.
7. **Team averages** in Classic teams, Showdown (shared questions) and Board Race divide by the full team size, so a member who has left lowers their team's score each round.
8. **Catch Up sides** are picked from the phones connected at the start. A player whose phone was asleep at that moment plays on no side for the whole match, and a side does not rebalance if someone leaves.

Smaller notes:

- **Board Race power-ups** do not say which question they are for. A "New Question" tap repeated while a team holds two would use both. The phone disables the button while the first is sent.
- **Quiz Race nudges and shields** are spent on each tap, so a true double tap spends two.
- **Score checkpoint** after a restore shows the final table without its animation (the animation's start time is not moved on). Cosmetic.
- **The captain** can only be changed in the lobby. If the captain leaves mid-game the TV has to drive.

## Could only be judged on real devices

- **A phone that sleeps without closing its connection.** The server counts a phone as present while its stream looks open. How quickly a sleeping iPhone or Android phone, or Render's proxy, actually closes it decides how long "everyone has answered" waits for that phone. The tests close the stream cleanly.
- **Waking up.** The page reconnects on `visibilitychange` and `online`, and gives up on a silent stream after 26 seconds. Whether iOS Safari, Android Chrome and the Fire TV app fire these promptly after sleep needs a real device.
- **Reload while the old stream is still held.** The server refuses a second stream while it still holds the old one, and the page polls for 5 seconds before trying again. The tests show the state is right; whether the screen feels live in that window needs a phone.
- **Timers after a wake.** The time left is the server's, corrected by the phone's clock offset at the last update. A phone clock that jumps on wake could show the wrong seconds until the next update.
- **So Close and Way Off, "Skip reveal" then "Next".** The second button appears where the first was. A fast double tap could skip the results. The server treats them as two valid presses.
- **So Close wheel after a reload.** The phone's wheel returns to its start while the TV still shows the last position sent.
- **A real deploy and a real crash on Render.** The tests replace the server on one machine. The 10-second handover window, the proxy and a TV that was itself asleep are not covered.
- **Large rooms.** All tests use two to five players.

## Not tested

- Browser behaviour of any kind: no page was opened. The browser layout harness is being extended separately.
- Custom quizzes, After Hours and Game Night playlists in these scenarios, beyond one custom Knockout.
- Team play in Classic, Wheel, Dice and Knockout (Showdown and Board cover the team path).

## Test results

`npm test` on this branch: **1,233 passing, 0 failing** (1,189 on `a755032`, plus 44 new). The three new files take about 30 seconds each and run alongside the rest of the suite.
