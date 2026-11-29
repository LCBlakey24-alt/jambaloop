# Rooms survive a deploy or restart (issue #41), 29 November 2026

Before this change every room lived only in the server's memory. A deploy, a crash or a Render restart ended every game in progress, and phones were sent back to the join screen. Now the game carries on: the same players, scores, question or round, answers, roles, selfies and clock.

## Why the TV holds the copy

Render's free plan has no disk that outlasts a deploy, and adding a database would be a new service. So the server keeps no copy of its own. Each TV holds the copy of its own room.

- Every few seconds the TV asks for the latest copy (`GET /api/rooms/:code/keep`). It is sent again only when the room has changed. Selfies travel in a separate copy that is sent only when they change.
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
   - Quiz Race carries on from its own race clock.
   - The join QR code is drawn again.
5. Phones reconnect as soon as the room is back.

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
- **Marble Race playtest rooms** are not kept. They have their own pages, which do not take part yet.
- **New room fields** must be plain data: objects, arrays, Maps, Sets, numbers, strings or JPEG bytes. A new timer must be re-armed in `resumeTimers` in `server.js`. The test "every game comes back mid-game" fails if a room's copy leaves anything out.

## Tests

- `test/room-handover.test.js` covers:
  - exact round trips: Maps, Sets, shared and circular parts, selfies;
  - sealing: wrong key, altered copy, out-of-date copy, another room's selfies;
  - a real restart mid-question, with the answer, clock and selfie kept;
  - a server without the key;
  - Bloodmoon roles staying private after a restore;
  - the old server handing over as soon as a newer one takes its address;
  - all 26 games restored mid-game on a second server, with nothing left out of any copy.
- `scripts/room-restore-browser.mjs`: a real TV page and phone page are mid-question when the server stops and a new one starts. Both carry on, the phone still showing "Answer locked in", with nobody rejoining. It runs in CI in the browser-layout job.
