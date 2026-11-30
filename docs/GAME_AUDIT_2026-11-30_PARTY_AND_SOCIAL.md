# Party and social game audit — 30 November 2026

Branch `work/audit-party`, from `main` at c010931. Scope: Punchline Party, Fill the Blank, Fork in the Tracks (logic only), Spot the Bluff, Bloodmoon, Same Page, Top Answers, Floor Time (logic only), Don't Look!, Sketch Sprint, Shade and the standalone Marble Race. I did not change content banks: Fork cards, Floor Time scenarios and After Hours prompts belong to other workers.

Method: I read each engine, its `party-games.js` routing and the `server.js` routes it uses (start, advance, pause, presence, rematch, handover). I reproduced every suspected defect with a failing test before fixing it. All new tests are in `test/party-social-audit.test.js`. Each fix is a separate commit. The only gameplay rule to change is the order in which roles are handed out (bluffer, artist, clue-giver). No scoring rule was changed.

Statuses: these fixes are **built and tested on a local branch only**. Nothing here is merged, deployed or playtested.

## Defects fixed

| Game | Defect and how I reproduced it | Fix | Test |
| --- | --- | --- | --- |
| Top Answers | The server's presence check never completed a Top Answers poll or prediction. If the last player still to answer left after everyone else had answered, the round waited for the host or a timer. Reproduced: two of three players vote, the third disconnects, and `advancePartyWhenReady` returned `false`. | `advanceTopAnswersWhenReady`, which the presence check now calls, as it already does for Same Page, Rare Find and Fork. | `Top Answers moves on when the only player still to answer leaves…` |
| Sketch Sprint | The early reveal only ran on a correct guess. With the drawing timer off, a guesser leaving after everyone else had the answer held the round open. | `sketchReady`, called after each correct guess and by the presence check. It never reveals just because everyone else is away. | `Sketch Sprint reveals when the only player yet to guess leaves…`; `…does not reveal early just because nobody else is connected` |
| Fill the Blank | Every hand was an independent shuffle of the whole deck, so two players could hold, and both play, the same card. That puts two identical entries on the ballot. Expected shared cards per round: about 0.3 with three players and 4.5 with ten. Reproduced: in 8-player rooms the 48 cards dealt were not all distinct. | Hands are now dealt from one shuffled deck. A redraw avoids cards that other players hold. A room too big for the deck still gets six different cards per hand. Hand-version validation is unchanged. | `Fill the Blank deals each card to one hand only, including after a redraw` |
| Shade | If the next clue-giver was disconnected when a round started, they were removed from the order for good. They never gave clues, and the match ended a round early even after they came back. | They now keep their place and give clues once they are back. A player who never returns is still skipped. | `Shade keeps a clue-giver's turn for later when they are briefly away…` |
| Shade (9–20 players) | A match has at most eight clue-givers, and each match reshuffled the room. The same players could therefore miss the clue-giver's turn, and its points, match after match. | A queue kept across matches (`room.shadeQueue`, plain array). Anyone who has not given clues, or gave them least recently, goes first. | `Shade with more than eight players: those who did not give clues go first in the next match` |
| Sketch Sprint | A queued artist who was disconnected at the start of a round was dropped from the queue. They might never draw while someone else drew twice. | The first queued player who is present draws. An absent player keeps their place, and the queue refills only when nobody queued is present. | `Sketch Sprint keeps an artist's turn for later when they are briefly away` |
| Spot the Bluff | The same dropping problem as Sketch Sprint, and the queue was also reshuffled at the start of every match. With 3 or 5 rounds in a bigger room, some players bluffed in match after match while others never did. | An absent player keeps their place. The queue (`room.bluffQueue`, plain array) carries into a rematch. `bluffStats` still resets each match. | `Spot the Bluff keeps a bluffer's turn when they are briefly away, and carries the rotation into a rematch` |
| Spot the Bluff | The vote waited for every connected player. A player whose reply was the only one had nobody to vote for, so the round could only end through the host. With no replies at all, the vote offered nothing to anyone. | The vote now waits only for players who have a legal choice, and the TV count shows that number. A round with no replies goes straight to its (empty) result. If everyone is briefly away, the vote still stays open. | `Spot the Bluff never waits for a vote that no player is able to cast` |

No new timers were added. The two new queues are plain arrays, so a sealed room handover keeps them.

## Per-game record

**Punchline Party (`punchline`).** Checked: write and vote validation (1–100 characters, no self-vote, ballot-only targets, one vote each), stale game and round index, the double-points final round (200 per vote), staged TV results holding scores until every author is shown, lone-entry and empty-ballot shortcuts, and the After Hours deck switch. No defect found. Needs real players: whether the final-round doubling feels fair.

**Fill the Blank (`cards`).** Checked: action types, `handVersion`, hand privacy (TV and other phones get no hand), the single redraw and the vote rules shared with Punchline. Fixed: duplicate cards across hands (above).

**Fork in the Tracks (`tracks`, logic only).** Checked: each player drives exactly once (`count = players`), teams are reshuffled every round, each team sees only its own hand, a stale step or index is refused, only the driver judges (the TV judges only if the driver is offline), a second judge tap is refused, and the reveal timer is re-armed. No defect found. When a team's vote ties, the first vote submitted wins. That depends on network timing, but only between the team's own cards.

**Spot the Bluff (`bluff`).** Checked: the bluffer never receives the prompt or its history ID while writing (only a hint), discussion mode hides the prompt from everyone until the unmasking, points are applied only at the unmasking, ties on most votes let the bluffer escape (an intended rule with an existing test), and stale round indexes are refused. Fixed: rotation and votes nobody could cast (above). Balance note for playtesting: with N players a bluffer can score up to 50 × (N − 1) + 100 in a round, while anyone else can score at most 100. When there are fewer rounds than players, holding the role is worth more. The rematch queue spreads it across a night but not within one match.

**Bloodmoon (`bloodmoon`).** Checked: role counts, private roles, picks, findings and ballots (the TV and onlookers see totals only), a vampire changing their pick notifies only vampires, a split pack bites nobody, the Warden cannot guard the same player twice running, the Oracle and villagers cannot pick themselves, dead players cannot act, late joiners watch, a tie or no votes banishes nobody, the win at parity and when no vampire is left, scoring (300 for the winning side, +100 if alive, cipher bonus) and Game Night faction placings. No defect found. Banishment is by plurality, so abstentions let a single vote banish someone. This matches the design brief. Role balance and timings are still provisional until a real group plays.

**Same Page (`samepage`).** Checked: normalising for matches (case, punctuation, articles), 100 points for every other player who matched, double submissions refused, presence completion, and unseen-first then least-recently-played selection (unchanged). No defect found.

**Top Answers (`topanswers`).** Checked: secret poll and prediction, shuffled options, scoring (20 per vote for the predicted answer, plus 100 for a top answer, ties shared), counts hidden until the reveal, and unseen-first selection (unchanged). Fixed: presence completion (above).

**Floor Time (`debate`, logic only).** Checked: every player speaks twice, once first and once second; speakers cannot vote; stale ballots are refused; the winner banks the vote margin and a tie scores nothing; the captain cannot move the speeches or vote on (TV-only steps). Scenario supply covers the 12-player maximum (100 family, 62 After Hours). No defect found.

**Don't Look! (`dontlook`).** Checked: the guesser never receives the word, only the active team can mark answers, a stale step is refused (so a double tap scores once), both teams get equal turns per round, scoring and the tie-break on passes, and Game Night side placings. No defect found. In big teams, not everyone guesses in one match (this was already documented).

**Sketch Sprint (`sketch`).** Checked: the prompt reaches only the artist until the reveal, stroke, clear and guess limits, a correct guess scores once, and points of 150, 100 and 75 for the first three correct guesses. Fixed: presence reveal and artist rotation (above). Balance note: the artist earns a flat 50 if anyone guesses, while a guesser can earn 75–150. When the number of rounds is not a multiple of the player count, players who draw twice are at a disadvantage. The cross-match queue evens this out over a night. Guess points also depend on the order guesses arrive, which is inherent to a race.

**Shade (`shade`).** Checked: distance scoring (Chebyshev distance; 3, 2 or 1 points), the giver scores one per guess on or beside the target, the target is private until the reveal, guess limits per clue, stale steps and late joiners are refused, and the optional per-clue timer. Fixed: absent giver, and the queue across matches (above). Balance note: the giver can score up to 3 × (N − 1) in a round, while a guesser can score at most 9. With more than eight players, those who do not give clues in a match miss a large bonus. The queue spreads the turns across a night, not within one match.

**Marble Race (standalone).** Checked: picks from the TV or captain, the 2–12 grid, the exact `remaining` count for boost and jump, shared winners on an exact tie, and that only controllers can start or exit. The brief said Marble rooms are not kept across deploys. In current source they are sealed and resumed (`currentKeep`, `resumeMarble`), and `test/marble-room.test.js` covers grids, running heats and finishes. No defect found.

## Found but not changed (owner decision or playtest needed)

1. **Premature end on a brief disconnect.** Spot the Bluff and Sketch Sprint end the match if fewer than three players are connected when the next round starts. Shade does the same below two. A phone that sleeps for more than 18 seconds in a three-player match will end it when the host presses Next. Simply refusing Next would leave the room stuck if a player has really gone, because nothing else can end a match. A fix needs a confirm-to-end step on the TV and phone.
2. **The captain can end a contestant step early.** The owner's rule (28 November) lets the captain move every step on except the Rare Find review, Fork's card vote and Floor Time. A captain who is playing can therefore end another team's Don't Look! turn, close a Sketch Sprint round straight after their own correct guess, or close a Shade clue before others have guessed. Floor Time was made TV-only for the same reason. Adding these steps would need a fallback for when the timer is off and the TV has gone.
3. **Role value grows with room size** (Bluff, Sketch Sprint, Shade; numbers above). These are scoring rules, not bugs. Tune them only after real-group observation.

## Tests run

- New: `test/party-social-audit.test.js`, 9 tests. Every fix's test failed before its fix.
- The existing suites for these games pass with the changes, including Shade, Spot the Bluff, Top Answers, Sketch Sprint, Same Page, Don't Look!, Floor Time, Bloodmoon, Punchline show, social hands, Fork, Marble room, party finales and legacy recovery.
- Full `npm test` on the finished branch: **1039/1039 passed**. In one earlier full run, a Board Race test (`test/team-play-integration.test.js`), which these changes do not touch, failed once with `fetch failed` under parallel load. It passed 9/9 when its file was run on its own, and it passed in the clean full run.

## Still needs real players or physical devices

Bluff and Sketch rotation over a real evening; how long people wait at the TV after a phone sleeps; Bloodmoon balance at 5, 8 and 13 players; the Shade giver bonus in a 12–20 player room; how Don't Look! team turns feel in large teams; Marble Race on phones over hotel or home Wi-Fi.
