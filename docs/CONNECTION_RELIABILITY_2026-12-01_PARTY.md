# Connection reliability — party and social games (1 December 2026)

Branch `work/reliability-party`, from `main` at a755032 with `claude/marvel-race-continuation-ejnw29` merged in (the quiz and rooms reliability fixes). Games: Punchline Party, Fill the Blank, Fork in the Tracks, Spot the Bluff, Bloodmoon, Hot Potato, Same Page, Shade, Don't Look!, Sketch Sprint and Floor Time.

This pass is about connections only. The lifecycle audit is in [GAME_AUDIT_2026-11-30_PARTY_AND_SOCIAL.md](GAME_AUDIT_2026-11-30_PARTY_AND_SOCIAL.md) and was not repeated. No rule or score was changed.

Statuses: the two fixes are **built and tested on a local branch**. Nothing here is merged, deployed or tried on real phones.

## How it was tested

- I read each engine, its routing in `party-games.js`, and the `server.js` routes for streams, presence, advancing and the room handover.
- Every result below marked **Fine** or **Fixed** comes from a test that drives a real `server.js` process over HTTP with live streams, unless it says "engine test" or "by reading".
- "Leaves for good" means the phone's stream is closed and it sends nothing for longer than the 18-second reconnect grace. The server then counts it out at its next presence check (every 3 seconds).
- "Restart" means the server process is killed without warning and a new one is given the sealed copy the TV last fetched.
- I also ran a throwaway random run of the engines (150 games per mode, two seeds) with phones dropping and returning, late joiners, invalid and stale requests. It found no exception and no game the TV could not finish. It is not kept as a test.

| File | Tests | Covers |
| --- | --- | --- |
| `test/reliability-party.test.js` | 4 | The two fixes, at engine level |
| `test/reliability-party-live.test.js` | 5 | A phone asleep for a moment, reloads, late joiners, duplicate and stale requests, the TV dropping |
| `test/reliability-party-grace.test.js` | 1 (13 scenes) | A role holder or player leaving for good in each game |
| `test/reliability-party-handover.test.js` | 1 (16 moments) | Each game restored mid-phase after a crash |

## Confirmed defects

| # | Game | Scenario | Defect | Fix | Test |
| --- | --- | --- | --- | --- | --- |
| 1 | Hot Potato | A player leaves for good and fewer than two are connected at the break between potatoes | Next was refused every time ("Two players must be connected…"). The match could neither continue nor end, and a room cannot start another game until its game has finished. The only way out was for the TV to leave the room. | The first press still waits for a second phone. A second press at least three seconds later ends the match on the catches so far. This is the hold Spot the Bluff and Sketch Sprint already use (`holdWhileShortHanded`). The refusal now says "press again to end the match instead". A phone that returns lets the next potato start as before. | `Hot Potato: when a player has left for good at the break, a deliberate second press ends the match instead of leaving the room stuck` (failed before the fix). Guard: `Hot Potato: a phone that comes back during the hold lets the next potato start, and an old hold never ends a later break at once`. Real server: the scene `Hot Potato: one of two players leaves at the break` in the grace test. |
| 2 | Spot the Bluff, Sketch Sprint | A phone is away when Next is pressed, then comes back | The "waiting for phones to reconnect" notice stayed on the TV and phones after the phone was back, reading "Only 3 players are connected. The next round needs 3." | The notice is sent only while too few are connected (`shortHandedCount` in `room-presence.js`). | `bluff: the "waiting for phones to reconnect" notice clears as soon as enough phones are back` and the same for `sketch` (both failed before the fix). Real server: the Sketch Sprint scene in the grace test. |

Fix 1 changes what a second press does at a Hot Potato break. It follows a rule the owner has already approved for two other games, but it is listed under owner decisions too so it can be reversed.

Both fixes use only plain room data (`party.shortSince`, a number). Neither adds a timer.

## Results by game

Columns: **Sleep** = the phone's stream drops and returns within the grace. **Gone** = leaves for good. **Reload** = same key, fresh page. **Late** = joins mid-game. **TV** = the TV refreshes or drops. **Repeats** = duplicate, late and stale requests. **Restart** = sealed copy restored mid-phase.

Three results are the same for all eleven games and are not repeated in each table:

- **Sleep: fine.** The role holder's phone (or a player with something already sent) drops and reconnects. The step, clock, counts and every screen are unchanged; the phone has its role, hand, submission and clock back. A second stream for the same phone is refused with a time to retry (409), and the app follows by asking instead.
- **Late: fine.** A late joiner is told to wait, gets no game view, roster, standings or QR code, and changes no count, turn order, team or clock. Nothing they send lands (403 or 409), and the same is true of requests sent with the TV's own key. They are seated when the next game is set up (existing tests).
- **Reload: fine.** A reload returns exactly what the phone held. Details of what stays private are given per game.

### Punchline Party

| Scenario | Result |
| --- | --- |
| Gone | **Fine.** Writing and voting close on those who are here. An entry from a player who then left stays on the ballot and a vote for it still scores for them. A player who returns joins the current step. |
| Reload | **Fine.** No entry text reaches any screen while others write. The ballot carries no author or count before the reveal, and a phone can tell only its own entry. |
| TV | **Fine by reading.** No timer depends on the TV. The spotlight presentation is server state and the captain can run it. Not tested here (see "Not covered"). |
| Repeats | **Fine.** A second entry is ignored; no vote for yourself (400); a second vote is ignored; an entry during the vote, a vote for another round and a vote after the reveal are refused (409); each vote scores once; a stale Next moves nothing. |
| Restart | **Fine.** Mid-writing with a 15-second timer: the entry is kept, the timer runs on by itself and opens the vote. After Hours: restored without a second 18+ declaration, same prompt. |

### Fill the Blank

| Scenario | Result |
| --- | --- |
| Gone | **Fine.** As Punchline Party. |
| Reload | **Fine.** Own hand and hand version only; the TV is dealt no hand. |
| Repeats | **Fine.** One redraw; a card from the hand that was swapped away is refused; the first card played stands; no redraw after playing. |
| Restart | **Fine.** A redrawn hand and a played card are kept; the write timer runs on. |

### Fork in the Tracks

| Scenario | Result |
| --- | --- |
| Gone, team-mate | **Fine.** The card vote closes on the team-mates who are here. If a whole team is away the vote waits for the TV (existing rule). |
| Gone, Trolley Driver | **Fine while the TV is there.** The TV is refused the lever while the driver may still be connected, and offered it after the grace. A team-mate cannot pull it. One verdict, scored once. **Owner 4** if the TV is away too. |
| Reload | **Fine.** Each team has only its own hand; the driver, the TV and a late joiner see neither. |
| Repeats | **Fine.** One vote per placement; a vote for another placement refused; no verdict before the cards are down; a second verdict refused; a stale Next moves nothing. |
| Restart | **Fine.** Mid-vote: the vote cast before the restart chooses the card when the timer closes it. During the reveal beat: the next placement opens by itself. |

### Spot the Bluff

| Scenario | Result |
| --- | --- |
| Gone, bluffer | **Fine.** Writing closes without them. They have no reply, so nobody can vote for them; they are unmasked, neither caught nor rewarded, and nobody scores. The next round starts with a bluffer who is here. |
| Next while a phone is away | **Fixed** (2). |
| Reload | **Fine.** The bluffer gets the hint and never the prompt; the TV never gets the prompt before the unmasking; nothing names the bluffer. |
| TV | **Fine.** A TV that drops during the count returns to the count, without the name, the prompt or any score change. The unmasking arrives on its stream and scores once. |
| Repeats | **Fine.** No vote for yourself; the first vote stands; Next cannot skip the unmasking, from the TV or the captain; a vote after the count is refused; points land once. |
| Restart | **Fine.** Mid-writing: replies kept, timer runs on. During the count: still hidden after the restore, then unmasked by the re-armed timer and scored once. |

### Bloodmoon

| Scenario | Result |
| --- | --- |
| Gone, vampire | **Fine.** The night ends once everyone else has chosen: nobody is bitten. The TV shows one phone away, as for any player, and no role. The day and the vote go on with those who are here. The vampire returns to their role. See **Owner 6**. |
| Gone, Oracle or Warden | **Fine by reading and the random run.** The same path as any player who has not acted. Not a kept test. |
| Reload | **Fine.** Own role only; no seat shows a role while its owner is in; the TV names no role. |
| Repeats | **Fine.** Ready counts once; a late "ready", a choice for another night and a ballot outside the vote are refused; no choosing or voting for yourself; a villager's first choice and everyone's first ballot stand. |
| Restart | **Fine.** While reading roles: the timer opens the night. During the night: the private bite chosen before the restart lands when the night timer ends. |

### Hot Potato

| Scenario | Result |
| --- | --- |
| Gone, holder | **Fine while the TV is there.** The clock runs on. No rescue inside the grace. After it the TV is offered "Move potato"; only the TV may (the captain gets 403); a double press moves it once. The old holder's answer no longer lands and they no longer have the question. See **Owner 4 and 5**. |
| Gone, at the break | **Fixed** (1). |
| Reload | **Fine.** Only the holder has the question, and never its answer. |
| Repeats | **Fine.** Only the holder plays; a press for another question is refused; a double tap skips one question. |
| Restart | **Fine.** Same holder, same question, clock still live. Its 60-second minimum clock was not waited out; the same re-arming code runs every other clock in this test. |

### Same Page

| Scenario | Result |
| --- | --- |
| Gone | **Fine.** The round reveals on the answers that were sent and scores them. |
| Reload | **Fine.** An answer is on its own phone only until the reveal. |
| Repeats | **Fine.** A second answer and an answer for another round are refused; the first stands. |
| Restart | **Fine.** The answer is kept and the timer reveals. |

### Shade

| Scenario | Result |
| --- | --- |
| Gone, guesser | **Fine.** The clue moves on for the guessers who are here. A guesser who returns has that clue's guesses to place and no target. |
| Gone, clue-giver | **Fine by reading.** Clues are spoken; the guesses close the clue. A giver who is away when their round would start keeps their place (audit fix). See **Owner 2**. |
| Reload | **Fine.** Only the clue-giver has the target. |
| Repeats | **Fine.** The giver cannot guess; a guess for another round, the same square twice and a second guess on one clue are refused. |
| Restart | **Fine.** The guess already on the board is kept and the clue timer moves on. |

### Don't Look!

| Scenario | Result |
| --- | --- |
| Gone, guesser | **Fine.** The TV (or captain) starts the turn; the team marks and scores. The guesser returns still without the word. See **Owner 3**. |
| Reload | **Fine.** Everyone but the guesser has the word. |
| TV | **Fine.** With the TV gone the turn ends on the server clock; the captain's phone is told the TV is away; the TV returns to the result with the same count and no word; an old "End turn" press moves nothing; the TV and captain pressing Next together move one turn. |
| Repeats | **Fine.** Only the guesser starts, once; the guesser and the other team cannot mark; a double tap marks one word. |
| Restart | **Fine.** The word marked before the restart counts once and the turn ends on its clock. |

### Sketch Sprint

| Scenario | Result |
| --- | --- |
| Gone, last guesser | **Fine.** The drawing is revealed once everyone who is here has it. |
| Gone, artist | **Fine by reading.** The clock or the TV closes the drawing; with the TV away the captain can (existing test). Not a kept test here. |
| Next while a phone is away | **Fixed** (2). The hold itself and carrying on once three are back are confirmed on the real server. |
| Reload | **Fine.** Only the artist has the prompt. |
| Repeats | **Fine.** The artist cannot guess; others cannot draw; a correct guess scores once; a guess for another round is refused. |
| Restart | **Fine.** The stroke and the correct guess are kept; the timer reveals; guesser and artist are each scored once. |

### Floor Time

| Scenario | Result |
| --- | --- |
| Gone, voter | **Fine.** The vote closes on the ballots cast. A ballot arriving after the verdict is refused. |
| Gone, speaker | **By reading.** Their speech clock runs out or the TV moves on. See **Owner 3**. |
| Reload | **Fine.** No count before the verdict. |
| Repeats | **Fine.** No ballot during a speech; speakers do not vote; one ballot; a stale Next moves nothing. |
| Restart | **Fine.** Mid-speech: the second speech opens on the clock. Mid-vote: the ballot is counted once when the vote timer ends. |

## For the owner to decide

Nothing below was changed, except item 1, which is the fix above.

1. **Ending a Hot Potato match at a break (changed, fix 1).** A second press, three seconds or more after the first, ends the match when fewer than two are connected. If you would rather the break waited for ever, revert the `potato-break` block in `advanceParty` and the message in `server.js`.
2. **Shade has no such hold.** If the last player still due to give clues has a phone asleep when Next is pressed, the match ends at once and they miss their turn (they are first in the next match). The same happens if fewer than two seated players are connected. The audit listed this; Bluff and Sketch then got the hold and Shade did not.
3. **A guesser or speaker who has gone keeps their turn.** Don't Look! does not pass the turn to a team-mate, and Floor Time keeps both of an absent speaker's speeches. The TV has to start and end those turns.
4. **Steps only the TV may move have no fallback when the TV is away.** Fork's card vote when a connected player does not vote, Fork's verdict when the driver has gone, all four Floor Time steps (including un-pausing), and the Hot Potato rescue. Don't Look!, Sketch Sprint and Shade do fall back to the captain. If the TV page is closed for good at one of these steps, the room waits.
5. **A sleeping holder can be caught.** The potato clock keeps running and the rescue is the TV's choice, offered only after the 18-second grace.
6. **No way to end a game early.** If Bloodmoon's only vampire has left, nights pass without a bite until the village banishes them. In general the only exit from a game nobody wants to finish is for the TV to leave the room.
7. **A reply typed but not sent is lost on a reload.** The phone keeps it in memory only (`partyReply` in `public/app.js`). Read in the code, not tested.
8. **An earlier hold shortens a later one in the same round.** In Bluff, Sketch and now Hot Potato, if phones return and leave again without Next being pressed in between, the next press ends the match straight away. Existing behaviour of `holdWhileShortHanded`.

## Only real devices can show

- **A phone that locks without closing its connection.** The server counts a phone out 18 seconds after its stream closes. If the phone sleeps and the connection is left half open, the server does not know until a write fails, which can take much longer and depends on iOS, Android, the network and Render's proxy. Until then every "wait for everyone" step waits for that phone, and the TV is not offered the potato rescue or the Fork lever. All tests here close the stream cleanly.
- **Reconnecting while the old stream is still registered.** The server answers 409 and the app follows by asking every few seconds. How long that lasts on a real phone is unknown.
- **Whether a refreshed TV replays a reveal.** The server sends the right step (the bluff count, a Fork placement, a Don't Look! result). Whether the page animates it again was not checked in a browser.
- **The artist's canvas** after a drop in the middle of a stroke, and the clock a phone shows just after waking.

## Not covered in this pass

- Punchline Party's TV spotlights and staged results across a TV drop or a restart. Read only; `test/punchline-show.test.js` covers the staging itself.
- A restart while the timer is paused, an orderly shutdown (covered for rooms in general by `test/room-handover.test.js`), and steps with no clock other than the two tested (the bluff count and the Fork beat).
- Spot the Bluff's discussion step, and the Bloodmoon day and verdict steps, beyond the engine reading and the random run.
- After Hours beyond the Punchline Party restore.
- Any browser or layout check.

## Test results

- New tests: 11 (4 engine, 5 live, 1 grace with 13 scenes, 1 handover with 16 moments). The three engine tests for the fixes failed before their fixes.
- Full `npm test` on the finished branch (2 December 2026, after the merge): **1277 of 1277 passed**, none skipped, in about 290 seconds.
