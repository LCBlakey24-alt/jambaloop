# Marble Race: abandoned picks (12 December 2026)

**Status (updated 13 December 2026): merged as #234 (`7f143e4`) and deployed on 12 December 2026. Not yet tested on real devices.** This fixes P0 item 2 of the [handoff audit](JAMBALOOP_HANDOFF_AUDIT_2026-12-11.md) for the live 2–12 racer build. The 24-racer draft ([#232](https://github.com/LCBlakey24-alt/jambaloop/pull/232)) is untouched.

## The bug

On the starting grid, a pick stayed with its player for the whole lobby, whether or not their phone was still there. A player who picked and then left held that marble until the heat started. The TV could still start the heat, so the departed player's marble raced without them.

The host could not free the pick either. During Marble Race the room refuses ordinary lobby POSTs ("Leave Marble Race to change the games-night lobby."), so the existing Remove seat route never reached the Marble grid. `marbleAction('start')` counted locked picks without checking presence.

## The fix

All the rules are in `marble-room.js`.

- **Automatic release after a grace period.** Before the start, a pick is released once its phone has been away for `longAwayMs` (two minutes). Away means no live stream and no request for longer than that. `releaseAbandonedPicks(room, wall)` also drops a pick whose owner is no longer in the room. It runs:
  - on every member request while Marble is open (server middleware, after the requester's own presence is recorded);
  - on the room's existing three-second presence sweep;
  - inside every `marbleAction`.

  A release publishes, which bumps `room.revision`, so the TV's sealed copy is refreshed and never brings a freed pick back.
- **Reconnecting inside the grace keeps the pick.** The two minutes run from the phone's last sign of life. A phone that comes back sooner keeps its marble. If the heat starts while it is away, it still races, because a watch-only race needs nothing from the phone after the pick.
- **Explicit removal: `POST /api/rooms/:code/marble/release` with `{heat, id}`.** Only the TV host or captain can use it (403 otherwise), and only on the starting grid ("The grid is set once the heat starts."). It frees only the marble of an away player: one whose phone has gone past the 18-second reconnect window. A connected player's marble is refused ("…’s phone is connected or has only just gone. Only an away player’s marble can be freed.").

  It is safe to retry. A marble that is already free is a no-op success. A marble someone has claimed since belongs to a connected phone, so a stale retry is refused and never takes it. A wrong heat number gives the usual 409. The freed player stays in the room and can pick any free marble when they are back.
- **Starting.** The start counts only the picks still held after release. Fewer than two gives the existing refusal "Start with 2 to 12 locked marbles." With more racers left, the heat starts with only those racers.
- **After the start nothing changes.** Release does nothing outside the lobby. Entrants are fixed in the heat's world when it is created, and nothing re-simulates it. Snapshots show no presence marks during a heat, so the TV and every phone get the same racers, winners and course. Physics, course data, seeding and grid drawing are unchanged, and `scripts/marble-fairness.mjs` is not affected.
- **Plain data, no new timer.** The only state is the existing `picks` Map. Release is worked out from `lastSeen` and the live connections, both of which are already there, so `resumeTimers` needs nothing new. A restored room gives every phone the usual 30-second restore grace before the two minutes start counting again, which is the existing handover behaviour for presence.

### Why two minutes

The room already uses `longAwayMs` (two minutes) for "away for a while":

- the captain's role passes to another phone;
- the lobby offers Remove seat.

The 18-second reconnect window covers a reload or a brief network blip. It is too short here, because people pick a marble and then lock their phone while the TV gets ready. The one-minute dozing rule needs two whole silent questions, and a Marble lobby has no questions. Using the room's own "away for a while" keeps one definition across the lobby. The host does not have to wait the full two minutes: they can free an away marble as soon as that phone passes the reconnect window.

## Screens (`public/marble-preview/room-client.js`, `room.css`)

- On the starting grid, an away player's row shows **Away** in place of the marble name.
- The TV and the captain's phone get a **Free** button on that row, with the aria-label "Free {name}’s marble". A portrait phone hides the grid list during the lobby, as before, so the captain's button appears only where the list is shown (tablet, wider landscape). The automatic release still covers a room whose TV has gone.
- The TV status line adds "Rowan’s phone is away." (or "N phones are away.").
- Rows are keyed by marble and updated in place, so no entrance animation replays and reduced motion is unaffected. If the focused Free button goes with its row, focus moves to Start, or to the heading if Start is disabled.
- On phones, the freed marble turns back to Available through the existing pick buttons.
- A player whose marble was freed while their phone was away sees one notice, "Your marble was freed while your phone was away. Pick again to race.", and the pick panel opens again.

## Tests

The new file is `test/marble-abandoned-picks.test.js`. It drives the race clock (`performance.now`) and the wall clock (`Date.now`) from the test through the existing harness pattern. Each limit has a margin of at least 30 seconds either side, and nothing relies on random order.

| Test | Unmodified `main` | This branch |
| --- | --- | --- |
| Audit case: two locked racers, one leaves; after the grace the pick is freed and the start is refused | fails (pick kept) | passes |
| Three racers, one leaves: the heat starts with only the two still here | fails (raced three) | passes |
| Reconnect inside the grace keeps the pick; an away pick is marked | fails on the new away mark (the pick itself was kept on main) | passes |
| A freed marble can be claimed by a different player | fails (409) | passes |
| TV or captain may free only an away seat's marble, only before the start; others get 403; retries and stale heats are safe | fails (no release) | passes |
| A player going away after the start changes nothing: same entrants, course, picks and results on the TV and every phone | passes (guard) | passes |
| A double start starts one heat, and a concurrent release cannot desynchronise the grid and the race | passes (guard) | passes |
| Sealed handover mid-lobby: an away pick keeps its grace on the new server and is released afterwards; a copy taken after a release never restores the freed pick | fails | passes |
| Rules (unit): released only at the grace, only in the lobby, and only once | fails (no function) | passes |
| Rules (unit): after the start the world matches the seeded reference while every phone is long gone | passes (guard) | passes |

The fixtures in `test/marble-room.test.js` and `scripts/marble-room-layout.mjs` now give their tables open live streams. Those frozen heats never depend on the wall clock.

### Results (local, Node 22, 12 December 2026)

- Targeted: `node --test test/marble-abandoned-picks.test.js` passes 10/10. All Marble tests pass (`test/marble-*.test.js` and `test/reliability-rooms-marble.test.js`).
- Full `npm test`: 1,715 tests, 1,715 passed, 0 failed. The inherited `NODE_OPTIONS` caused no stderr failures.
- Browser (local Chromium, not a physical device):
  - **New `scripts/marble-abandoned-browser.mjs`**, run against a server with `LONG_AWAY_MS=45000`, passes. A phone leaves, and after the reconnect window its TV row says Away. The TV frees it from the keyboard and focus lands on Start. A new phone claims the freed marble. The returning phone can pick again. A second departed pick is released on its own after the grace. The heat starts with the phones still here, with no page errors and reduced motion on.
  - These existing checks also pass: `marble-room-browser.mjs --flat`, `marble-room-layout.mjs` (44 reduced-motion layouts), `marble-remote-browser.mjs` (Fire TV D-pad) and `room-restore-browser.mjs` (including the restored Marble heat).
  - **Not run:** the GPU variant of `marble-room-browser.mjs`, because it starts its own server on a random port.
- Fairness: `scripts/marble-fairness.mjs` imports only `public/marble-preview/heat.js` and its course and physics modules. None of them changed, so its result is unaffected.

No physical TV or phone check has been done.
