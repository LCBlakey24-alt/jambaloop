# Rooms survive a deploy or restart (issue #41), 29 November 2026

**Update, 23 December 2026:** player photos were removed. Everyone now plays as one of 24 drawn mascots, and the server stores only the mascot's address. The separate sealed copy of the selfies is gone; statements about selfies below are historical. A room kept by an older server still comes back: photos in it are dropped and each of those players gets a free mascot.

Before this change every room lived only in the server's memory. A deploy, a crash or a Render restart ended every game in progress, and phones were sent back to the join screen. Now the game carries on: the same players, scores, question or round, answers, roles, selfies and clock.

## Why the TV holds the copy

Render's free plan has no disk that outlasts a deploy, and adding a database would be a new service. So the server keeps no copy of its own. Each TV holds the copy of its own room.

- Every few seconds the TV asks for the latest copy (`GET /api/rooms/:code/keep`). The server sends a fresh copy when the room changes and renews an idle copy after ten minutes. Selfies travel in a separate copy that is sent only when they change.
- The copy holds everything, including the private parts: player keys, roles, answers and ballots. So it is **sealed with AES-256-GCM** under `ROOM_SEAL_KEY`, a secret only the server knows. The TV can store it and hand it back, but cannot read or change it. A copy is refused if it has been altered, was sealed by another key, belongs to another room, or is more than 20 minutes old.
- The TV keeps it in session storage. In the Fire TV app it is also kept in local storage. It is cleared when the TV leaves the room.

Copies are small: 2 to 5 KB for most games, about 20 KB for Quiz Race and about 47 KB for Hot Potato (measured with eight players).

## What happens during a deploy

Render starts the new server, moves the traffic to it, and stops the old one a minute later.

1. **The old server notices it has been replaced.** While games are on, it checks every 10 seconds which server answers its own public address (`RENDER_EXTERNAL_URL/api/instance`). If a newer server answers, the old one hands over. It does the same when it is told to shut down (SIGTERM or SIGINT).
2. **Handing over** means: send each TV a final copy down its live stream, close every live stream, and refuse any further change (`503`, "Reconnecting to this room…"). This way the TV's copy stays the latest.
3. **The new server waits for the TV.** For its first 3 minutes it tells phones and TVs asking for a room it does not have yet to wait (`503`, with `restoring: true`), rather than that the room has gone (`404`). Phones keep their seat and show "Reconnecting to this room…".
4. **The TV brings the room back** (`POST /api/rooms/restore`, with the TV's own key). The server opens the copy and puts the room back:
   - The clock is moved on by the time the room was away, so nobody loses answering time.
   - Everyone gets 30 seconds of extra reconnect grace, so nobody is counted as gone while their phone finds the new server.
   - Timers are running again: question and party deadlines, board rolls, auto-reveal, So Close reveal stages, the race replay, guide and welcome limits, the Fork in the Tracks reveal beat and the Spot the Bluff unmasking.
   - Quiz Race carries on from its own race clock. Marble Race reattaches the saved physics world to the new process, including its simulation tick, velocities, obstacles and remaining charges. It resumes from the saved race time. The heat, picks and final rankings also survive a restart in the starting grid or at the finish.
   - The join QR code is drawn again.
5. Phones reconnect as soon as the room is back. A TV that reaches a draining or busy server waits at least two seconds before trying again and honours a longer Retry-After response.

Each page reloads once onto the new build, which it did already (`public/app-build.js`). The copy and the session survive that reload.

## Setting it up

`ROOM_SEAL_KEY` must be set on the Render service (Environment), to a long random value. `render.yaml` asks Render to generate it, but the live service is not synced to the blueprint, so it has to be added by hand once. Without it nothing is kept or restored, and behaviour is exactly as before.

Optional settings (the defaults suit the live site):

| Setting | Default | What it does |
| --- | --- | --- |
| `ROOM_RESTORE_WINDOW_MS` | 180000 | How long a new server asks for rooms to be brought back rather than reporting them gone. |
| `ROOM_HANDOVER_URL` | `RENDER_EXTERNAL_URL` | The public address the old server checks. |
| `ROOM_HANDOVER_POLL_MS` | 10000 | How often it checks, only while games are on. |

## Limits

- **The TV must stay open.** If the TV page is closed during the deploy, nobody holds the copy and the room is lost, as before.
- **Up to about 10 seconds of a deploy can be lost.** That is the time between Render moving the traffic and the old server noticing. A move made in that time is refused with "Reconnecting to this room…" and has to be tapped again.
- An open Marble Race TV holds a checkpoint approximately every four seconds during a heat and receives a final one on an orderly shutdown. An abrupt crash can roll the race back to its last saved checkpoint. This starts working when the TV first opens the updated room page. Solo practice runs locally in its browser.
- **New room fields** must be plain data: objects, arrays, Maps, Sets, numbers, strings or JPEG bytes. A new timer must be re-armed in `resumeTimers` in `server.js`. The test "every game comes back mid-game" fails if a room's copy leaves anything out.

## Tests

- `test/room-handover.test.js` covers:
  - exact round trips: Maps, Sets, shared and circular parts, selfies;
  - sealing: wrong key, altered copy, out-of-date copy, another room's selfies;
  - a real restart mid-question, with the answer, clock and selfie kept;
  - a server without the key;
  - Bloodmoon roles staying private after a restore;
  - the old server handing over as soon as a newer one takes its address;
  - all 26 games restored on a second server. Each copy is taken when its game starts so another room’s set-up time cannot consume its timer. The restored phase is compared with the phase in that specific sealed copy.
- `test/marble-room.test.js` restores a grid, a running heat and its finish, compares positions and collisions against an uninterrupted heat, spends a remaining charge, and starts a rematch. It also checks renewal and expiry on a quiet grid.
- `scripts/room-restore-browser.mjs`: a real TV page and phone page are mid-question when the server stops and a new one starts. The check waits for the replacement server to confirm the saved question, then the original captain taps Reveal answer on the phone and both screens display the reveal. The same browser check then restarts a running Marble Race, verifies the TV restores the heat and checks that an original phone can keep playing with the correct charges. It runs in CI in the browser-layout job.
