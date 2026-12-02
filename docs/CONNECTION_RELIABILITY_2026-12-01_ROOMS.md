# Connection reliability — card tables, Marble Race and room-wide flows (1 December 2026)

Branch `work/reliability-rooms`, from `main` at `a755032`, with `claude/marvel-race-continuation-ejnw29` merged in (it carries the quiz-games sweep, [its record](CONNECTION_RELIABILITY_2026-12-01_QUIZ.md)).

Scope:

- **Games:** Bank, Relic Riot, Colour Circuit and the standalone Marble Race heat.
- **Room-wide flows:** lobby → game → results → rematch or the next Game Night game; the captain leaving or sleeping; the TV being refreshed, opened twice or closed for good; rooms expiring; the sealed-copy restart at each of those points; an old phone key after a restart; names, seats, the captain and After Hours for the night surviving.

This is a code review proved by tests against the real server and the real engines. It is not a device test. Nothing here is merged or deployed. No rule, score or setting was changed; Bank's rules are untouched.

## How it was tested

- Every test starts the real `server.js` and talks to it as the TV and phones do. The seal key is a test-only value in each file. The live `ROOM_SEAL_KEY` was never read, printed or changed.
- **A phone asleep or gone** is a phone that sends nothing. The card-table tests wait out the real 18-second grace (and the real 30 + 18 seconds after a restart) rather than moving the clock.
- **A restart** is a second server process given the TV's sealed copy. **A crash** is the first process killed with no final copy.
- Marble Race uses the same controllable race clock as `test/marble-room.test.js`; every request still goes through the unmodified server.

| File | Tests | Covers |
|---|---:|---|
| `test/reliability-rooms.test.js` | 9 | Room-wide flows, restarts in the lobby, at the results and between playlist games, a crash, the captain and TV going away, expiry, join retries |
| `test/reliability-rooms-cards.test.js` | 5 | Bank, Relic Riot, Colour Circuit |
| `test/reliability-rooms-marble.test.js` | 2 | Marble Race heat |

## Confirmed defects

| # | Flow | Scenario | Defect | Fix | Test |
|---|---|---|---|---|---|
| 1 | Joining, every game | A join's reply is lost (a phone between Wi-Fi and mobile data, or a slow photo upload passing the 5-second limit) | The room had already seated the player. The phone showed an error; trying again gave "That nickname is taken". The player had to choose another name, and the first seat stayed as an empty player nobody could use or remove. That empty seat counted towards the 4, 8 and 12 player limits and was dealt into Bank, Relic Riot and Colour Circuit, where each of its turns needs the TV to pass it. | The phone sends a random id with each join, the same id while it retries the same name in the same room (`joinAttemptId` in `public/room-session.js`; both join forms send it). The server gives the same id and name its existing seat back (`joinAttempts` in the `/join` route of `server.js`). The id is in no view, is plain data in the sealed copy, and is dropped by a room safety reset, so a removed player cannot use it to return. Somebody else choosing that name is still refused. | `reliability-rooms`: "a join whose reply was lost can be sent again…" (failed first with 409) and "the phone sends one join id per name and room…" |
| 2 | Every game | Sealed copy after a crash | Screens ignore an update numbered lower than the one they hold. A crash leaves the TV with a copy a few updates old, so every screen ignored the restored room and stayed on "Reconnecting to this room…". | **Found here independently; fixed by the quiz sweep** (`RESTORED_REVISION_JUMP` in `reviveRoom`, commit `372f6df`). Not fixed a second way. | Here: `reliability-rooms` "after a crash the room comes back ahead of anything a screen has already been shown" (failed before that fix: update 4 offered to a phone holding update 7), and `reliability-rooms-marble` "a crash mid-race…" for the heat. |

One remaining edge of fix 2, not changed: the jump is the same size each time, so bringing the *same* copy back twice (two crashes within the four seconds before the TV takes a new copy) could repeat the problem. Too unlikely to justify a second mechanism.

No new timer was added, so `resumeTimers` is unchanged. The one new room field (`joinAttempts`) is a Map of strings.

## Bank

| Scenario | Result |
|---|---|
| Turn player's phone sleeps, inside the 18-second grace | **Fine.** Card, run, bank and turn unchanged. The TV is not offered the pass and a pass is refused (409). |
| Phone returns after the grace, before the TV acts | **Fine.** Same seat and exactly the same turn; the pass offer is withdrawn and refused; the move they were about to make is accepted. |
| Turn player leaves for good | **Fine while the TV is there.** After the grace the TV is told on its live stream (within 3 seconds) and shown the cost. Only the TV can pass: the captain and other phones get 403. The pass needs `confirm`; a double press passes once. The result step is moved on by TV or captain. When play comes round to the absent player again the pass is offered at once, with no second wait. **Owner 1** if the TV is also gone. |
| The absent phone wakes much later and presses its old button | **Fine.** Refused (409), nothing changes, and it gets its seat and the current turn. |
| Reload | **Fine.** Same screen twice; only the turn player has buttons; no deck, cursor, receipts or session key in any view. |
| Late joiner | **Fine.** Waits, sees no table, cannot act (403), is seated at the rematch. |
| TV refresh, second TV page, TV gone | **Fine.** A refreshed TV is sent the current table with no private data. With the TV gone the phones play on; the captain still cannot pass (**Owner 1**). |
| Double tap, repeat of an accepted request, press from a phone not on turn | **Fine.** One card; the repeat is acknowledged and does nothing; off-turn is 403. |
| Restart on the result step, and mid-turn | **Fine.** Every view identical before and after; the private deck and receipts identical inside the copy and unreadable by the TV; an accepted move re-sent after the restart does nothing; the next turn is dealt from a fresh private deck; an old captain key moves the result on. |
| Absent turn player across a restart | **Fine.** No pass during the restart grace; after 30 + 18 seconds the TV is offered it and it works on the new server. |

## Relic Riot and Colour Circuit

Both share `card-table-room.js`; every row was run for both.

| Scenario | Result |
|---|---|
| Turn player's phone sleeps, inside the grace | **Fine.** Hand and turn unchanged; no pass. |
| Returns after the grace | **Fine.** Same hand, same legal cards; pass withdrawn; their move works. |
| Turn player leaves for good | **Fine while the TV is there.** TV-only pass, told on the stream, double press passes once, play goes straight to the next player, and the absent seat can be passed at once on later laps. Colour Circuit: the absent seat draws one card per pass. Relic Riot: the storm still ends the game. **Owner 1** if the TV is gone. |
| Old button after the turn passed | **Fine.** 409, nothing changes; seat and own hand intact. |
| Reload | **Fine.** Own hand only; no card id appears in two hands; the TV holds no hand, pile or receipts. |
| Late joiner | **Fine.** Colour Circuit: waits and sees nothing. Relic Riot: a table of four (players plus waiting) takes nobody else. |
| TV refresh / TV gone | **Fine**, as Bank. |
| Double tap, repeat, off-turn press | **Fine.** |
| Restart mid-turn | **Fine.** Hands, piles and receipts exact; retry after restart does nothing; restart grace then TV pass. |

Phones at these two tables are not told on the stream that the turn player is away (only the TV and captain are; Bank tells everyone). Not a fault: phones show no pass control. Noted in case the owner wants a "waiting for Sam's phone" line.

## Marble Race (TV/phone heat)

Marble Race does not use presence at all: marbles roll on the server's race clock whether or not anyone is connected.

| Scenario | Result |
|---|---|
| Grid: double tap on a marble, a taken marble, reload | **Fine.** One pick; taken is 409; reload shows the same marble and one entry each. |
| Joins while the grid is open / during the race | **Fine.** Open grid: may pick. Racing: watches, cannot pick or drive, may pick next heat. |
| Captain asleep | **Fine while the TV is there.** Another phone cannot start (403); the TV can. **Owner 2** if both are gone. |
| Driver's phone sleeps or reloads mid-race | **Fine.** Same marble, same charges left. |
| Driver (and the TV page) leave for good | **Fine.** Every marble finishes undriven; the heat is finished for whoever asks next; the returning driver still owns their result. |
| Double boost, a press with an old charge count, a press for another heat, a press after the finish | **Fine.** One charge spent; the rest 409. |
| Double "race again", double exit | **Fine.** One new heat (not two); the group returns to the same lobby with every name, including late joiners. |
| Crash mid-race | **Fine.** The heat resumes from the TV's last copy; old phone keys keep their marbles; the clock version is newer, so the phone page accepts the earlier race time; a boost made after that copy is given back (the phone's old charge count is refused, the restored count works, and no charge is spent twice); the race finishes. |
| Orderly restart on the grid, mid-heat and at the finish | Already covered by `test/marble-room.test.js`; not repeated. |

Quiz Race's race side shares none of the code touched here; see the quiz record.

## Room-wide flows

| Scenario | Result |
|---|---|
| Restart in the lobby | **Fine.** Carousel position, chosen captain, ready marks, playlist and pace, names in order, and After Hours for the night all return. The TV is not asked for the 18+ declaration again; a new phone still must confirm; a game chosen afterwards starts in After Hours. Nobody is counted as away. |
| Restart at the results | **Fine.** The finished game is not scored twice; stars, ranks and the waiting late joiner are kept. |
| Restart between playlist games | **Fine.** Queue, games played, standings, seats and captain kept; the queued game starts from an old phone key. |
| Restart mid-game | **Fine** for the card tables above; quiz games in the quiz record. |
| Old phone key after a restart | **Fine.** Same player id, name, ready mark and role; a phone still cannot hold the room copy. Told to wait (503), never "room gone", until the TV brings the room back. |
| Crash | **Fixed** (2). |
| Captain sleeps or leaves | **Fine while the TV is there.** Counted as away after the grace; the role stays with them; no other phone can take over (403); the TV moves the game on; the captain's key works the moment they return. The TV can hand the role on only from a lobby. **Owner 2.** |
| Second TV page (duplicated tab) | **Fine.** One live stream per key (409 with a 5-second retry); the second page follows by asking and holds the copy too. |
| TV refresh | **Fine.** The captain's phone is told the TV is away, then back; the refreshed page is still the TV. |
| TV closed for good | **Fine for quizzes:** the captain ran a whole game and the rematch from a phone. No phone becomes the TV. **Owner 1 and 3** for what the captain cannot do. |
| Late joiner mid-game and at the results | **Fine.** Waits, sees nothing of the game, a waiting name is also "taken", not in that game's result, seated at the rematch or next playlist game. |
| Join reply lost | **Fixed** (1). |
| Captain and TV press Start together | **Fine.** One game; the second press does not reveal the first question. |
| Stale Start, old answer, old Next after a rematch | **Fine.** Ignored or refused; the new game is untouched. |
| Double "Play again", double "next game" | **Fine.** One new game; the second press gets 409 with a message. |
| Reload mid-question | **Fine.** Same seat, locked answer kept, no answer key. |
| Room expiry | **Fine.** An idle room with no screen open goes for phones and TV alike (404); a room with any screen connected is kept. |

## For the owner to decide (nothing changed)

1. **Bank, Relic Riot, Colour Circuit with no TV.** By the settled rule only the TV can end a disconnected turn. If the TV page is closed for good and the turn player is also gone, the game cannot move and there is no way back to the lobby short of a new room. Don't Look!, Sketch Sprint and Shade let the captain cover such steps while the TV is away. Should the captain be allowed to pass a disconnected turn only while the TV is away?
2. **A captain who has left.** The role never moves by itself, and the TV can move it only in a lobby. With a TV that has a remote this is fine. With no usable TV input, a room whose captain has gone is stuck at any Next, results or Marble grid. Options: let the TV move the role at any time; or pass it to the longest-connected phone after the captain has been away for some minutes.
3. **A room cannot move to another TV.** If the TV device dies, no other screen can take the room over (the TV's key lives only on that device). The phones can finish a quiz by the captain but have no big screen. Worth a "show this room on a new TV" step, approved from the captain's phone?
4. **A player who has gone for good keeps their seat all night.** There is no leave and no remove (only the room safety reset, which clears the game and standings). The seat counts towards the 4/8/12 limits, can block a queued Relic Riot, and is dealt into every card game, where each lap needs a TV pass. Suggest a "remove from next game" control for the TV or captain in the lobby.
5. **Phones give up on a restarted room after 3 minutes; the TV's copy is good for 20.** A TV that was asleep through a deploy can bring the room back after the phones have been told it is gone and have forgotten their seats. They then find their own nickname "taken". Either lengthen `ROOM_RESTORE_WINDOW_MS`, or have phones keep their saved seat for 20 minutes after a "room not found".
6. **Double "Play again" / "next game" shows the loser a message** ("This game is no longer ready for a rematch"), where a double Next is silently ignored. Harmless; make it silent?

## Needs real devices or the live service

- **A phone that vanishes without closing its connection** (battery dies, walks out of Wi-Fi range). The server counts a phone as connected for as long as its live stream is open, and learns a stream is dead only when the network says so. Over a real router or Render's proxy that could be seconds or many minutes, and until then the TV is not offered the Bank or card-table pass. Loopback tests cannot show this. If it is slow in practice, the fix is a small "still here" message from each phone (a design change, so not made here). **This is the most important thing to try: start Bank, switch the turn player's phone to aeroplane mode, and time how long the TV takes to offer the pass.**
- **A phone moving from Wi-Fi to mobile data.** Its old stream may still look open to the server, so the new one is refused (409) and the phone falls back to asking every 3.5 seconds until the old one is noticed. Playable but slower; check how long it lasts.
- **The pass confirmation on Fire TV.** The TV's pass uses the browser's own confirm box. The app's page engine should show it; check that the remote can reach OK and Cancel.
- **A real crash on Render with the same build**, to see fix 2 on real screens. Local browser checks reload pages onto a "new build", which hides the problem.
- **Join retry on a real weak connection**, including a join with a photo.
- **Marble Race over real Wi-Fi** after a restart (already on the release list).

## Not done

- No browser check was written or run for this sweep. `scripts/room-restore-browser.mjs` and `scripts/bank-restore-browser.mjs` were read but not run (Playwright is not installed in this checkout).
- The join retry does not survive a page reload between the two tries (the id is held in memory only). The phone then sees "nickname taken" as before.
- Quiz Race's race side, the party games and the quiz games were left to their own sweeps.
- The 409 "one stream per key" rule and the 3-minute phone wait were not changed; both are intentional and listed above.

## Verification

`npm test` on this branch after the merge: **1,254 passed, 0 failed, 0 skipped** (about 5 minutes 20 seconds). The three new files were also run on their own (16 tests, all passing). The run was made before the two documentation edits in the same commit; no test reads those documents.
