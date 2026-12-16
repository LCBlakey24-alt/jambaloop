# Pinfall Party: stage 2 build record (Pin Storm, Last Pin Standing, Final Pin, Teams)

**13 December 2026 · owner-approved build · local branch `claude/strike-night-stage2`, stacked on `claude/strike-night` (ca5cb3d).** Not pushed, not merged, not deployed, **not playtested with a real group.** Lane widths, window length, replay timings, mark rules and team sizes are provisional until the physical test night.

**Name.** The owner has since chosen **"Pinfall Party"** as the display name (formerly "Strike Night"). The game id `strike`, file names and routes stay. New player-facing copy written in this stage says "bowling" or the mode name. **Update, 15 December 2026:** merged into the local integration branch `claude/new-games-integration`, where the rename is applied to the copy this stage brought in (setup legend, guide, narration and learning lines, room errors); its setup options now live in `public/game-config.js` with Pinfall Party's other host settings, and `public/strike-options.js` re-exports them, so there is one source and the home screen still loads 81 modules.

Stage 1 is described in [the stage 1 build record](STRIKE_NIGHT_BUILD_2026-12-13.md). The modes come from [the brief's owner update](BRIEF_STRIKE_NIGHT_BOWLING_2026-12-13.md#owner-update-13-december-2026).

## What was built

| Mode | How it plays |
| --- | --- |
| **Classic** (default) | Unchanged from stage 1, bit for bit: the same 1,560 sample throws give the same pins as the stage 1 simulation. |
| **Pin Storm** | 105 pins (a 14-row triangle) on one extra-wide lane. A **lock-in window** opens (15 seconds); every phone stops its arrow and power bar, then every ball rolls at once in one shared simulation. A pin counts for the ball that started its fall, including chain reactions; a pin two balls topple in the same step counts for both. Three throws, the rack reset each throw; most pins wins, equal totals share. Start spots are spread evenly across the lane and rotate every throw. 2–8 bowlers, or up to 16 in teams. |
| **Last Pin Standing** | One pin on an extra-wide lane with **bumpers** both sides (no gutters). Same lock-in window, every ball released at once. Balls collide with each other and bounce off the bumpers. **The first ball to touch the pin wins the round**; two balls touching in the same step both win it. If nobody reaches the pin, the round is played again. First to 1, 3 (default) or 5 round wins. The lane widens with the number of bowlers, start spots rotate each round, and the pin shifts a little each round (from the match seed, up to 0.30 m sideways and 0.40 m back). The TV slows down for a 3-second photo finish of the winning touch. 2–8 bowlers, or up to 16 in teams. |
| **Final Pin** | 105 pins that **never reset** within a rack: fallen pins are swept away after each ball and the standing pins stay exactly where they settled. Turns go one ball each in an order the server draws at random every rack. **Whoever's ball leaves the rack empty wins it.** A ball that touches nothing costs a **strike-out mark**; three marks put that bowler out of the rack; the last bowler (or team) left in wins it. First to 1, 3 (default) or 5 racks; **six or more individual bowlers play heats** of three or four (one rack each) and the heat winners meet in a final rack. The TV shows the pins left in large type, a top-down mini map of the standing pins, the drawn order with each bowler's marks, rack wins and, with heats, a simple bracket. 2–16 bowlers. |
| **Teams** | A switch beside any mode: 2, 3 or 4 teams, dealt automatically and evenly from a shuffled order (Tangerine, Cyan, Gold, Violet). Classic uses the **Baker format**: team-mates take turns bowling a whole frame each and the team shares one scorecard; every team bowls the same number of frames, so members of a smaller team bowl more often. Pin Storm: pins count for the team (a pin two team-mates share counts once). Last Pin Standing: the round goes to the team whose ball touches first. Final Pin: teams take turns and team-mates rotate within the team. Teams lifts the cap to 16 bowlers. |

## Files

| Part | File | What changed |
| --- | --- | --- |
| Simulation | `public/strike-sim.js` | **Ball–ball collisions** (equal-mass impulse, restitution 0.88; a stopped ball is an obstacle that wakes when struck), **bumper rails** (`laneFor(rows, {bumpers, minHalfWidth})`), an optional **first-touch record** per pin (the step and every ball touching it in that step, taken before any collision is resolved, so a tie does not depend on the order balls are visited), and a **grid broad-phase** (typed arrays, counting sort, 0.4 m cells) used only above 16 pins so Classic keeps its exact arithmetic. Still only `+ − × ÷`, `sqrt`, `min/max/abs` and now `floor/ceil` for grid cells (exact), so the TV's re-run stays bit-identical. |
| Meters | `public/strike-meters.js` | `launchFor` takes the lane's aim spread and the distance to the target, so a wide lane's arrow covers the whole lane and Last Pin Standing aims at the pin. A launch never holds `-0` (it would not survive the sealed handover's JSON round trip). |
| Modes | `public/strike-options.js`, `public/strike-modes.js` (new) | `strike-options.js` has no imports: the mode list and copy, frames, teams and targets, limits, start checks and the lobby summaries, so the home screen and lobby load it without the lane simulation (the home-screen module budget in `test/lazy-game-views.test.js` stays met; `strike-score.js` re-exports its frame options from it). `strike-modes.js` re-exports it and adds lanes and racks, seeded spots and pin shifts, team dealing, heats and ball colours for the server and the game views. |
| Room rules | `strike-room.js`, `strike-common.js`, `strike-volley.js`, `strike-final.js` (new) | `strike-room.js` remains the adapter `server.js` calls; it now dispatches by mode. `strike-volley.js`: the lock-in window, private entries, the shared roll, pin and touch credits, Roll now. `strike-final.js`: racks, the random order, marks and outs, forfeits, heats and the final. Classic gained Teams (Baker frames and "A team-mate bowls"). |
| Server wiring | `server.js`, `game-night-settings.js`, `public/game-config.js` | Settings `strikeMode`, `strikeTeams` and `strikeTarget` (validated, published, accepted by Game Night playlists); the lobby start refuses a group that does not fit the mode (409 with the reason); the restore clock shift moved into `shiftStrikeClocks`. `maximumPlayers.strike` is now 16. **`room-handover.js` is unchanged:** the new timers reuse the existing `strikeTimer` and `strikeIdle` slots. |
| Setup | `public/app.js`, `public/night-settings.js`, `public/game-views.js` | "Way to play" (Classic, Pin Storm, Last Pin Standing, Final Pin), Frames (Classic only), "First to" (Last Pin Standing and Final Pin only) and Teams, with the mode's one-line explanation under them. |
| Views | `public/strike-view.js`, `public/strike-night.css` | The wide TV layout (lane plus a board: live pin counters, round pips, pins left, mini map, marks, bracket), the lock-in bar with a countdown and who has locked in, Roll now, team scorecards, and the phone's single action for each mode on a picture of the wide lane. The flat top-down lane is drawn for any lane for reduced motion and no WebGL. |
| 3D alley | `public/strike-alley.js` | Instanced pins (up to 128 in one draw call), any number of balls in their colours, the wide lane with its own texture, bumper rails, and camera paths for the wide lanes (behind the pack, following the lead ball, the deck, a low photo-finish beside the single pin). |
| Words | `public/duo-intros.js`, `public/narration-scripts.js`, `public/guide-scripts.js`, `public/learning.js` | One written line each naming the new ways to play (and "up to sixteen in teams"). **Written only:** read by the device's own voice through the existing caption path when Sound is on; nothing was recorded and nothing is marked as recorded. No ElevenLabs. |

## Authority, fairness and privacy

- **The phone still sends only `{game, throwId, aim, power, style}`.** Spots, zones, pins, lanes and seeds stay on the server. Each bowler gets their own throw ID for each volley; it is never in another bowler's view or the TV's. Stale, duplicate, foreign, late and out-of-range throws are refused; a retried throw ID gets its stored receipt and never adds a second ball.
- **Simultaneous throws are fair.** Lock-ins are kept server-side and appear in nobody's view (only "locked in" ticks) until all the balls roll together in one simulation. The roll happens when every bowler has locked in or when the window closes. A bowler who did not lock in **sits that throw out** (no pins, no touch). If nobody locked in, the window reopens rather than rolling an empty lane.
- **Absent bowlers.** As in stage 1 there is no automatic throw. In Pin Storm and Last Pin Standing, once everyone still to throw is away (past the usual reconnect grace), the TV host (or the captain covering for a missing TV) can press **Roll now**; otherwise the window's deadline rolls without them. In Final Pin, **Bowl later** moves on without a mark and **Out of this rack** takes them out of the current rack only. With Teams in Classic, **A team-mate bowls** hands the frame to the next team-mate.
- **Visible scores wait for the ball.** While balls are rolling, the standings, pin counters, round pips and strike-out marks leave the rolling throw out, as Classic's scorecard does; the TV counts the pins up live as they fall.
- **Deterministic and replayable.** Every result is simulated once on the server and stored; the TV re-runs the stored launches only to animate them and always rests on the stored pins.
- **Room state is plain data.** The volley window deadline lives in the existing `strikeTimer` slot (it holds either the replay end or the window deadline) and the nudge in `strikeIdle`; both are re-armed by `armStrike` from `resumeTimers`, and a restored room shifts the window, replay and nudge clocks by the time it was away. Sealed-handover tests cover a Pin Storm room mid-roll and a Last Pin Standing room mid-window.

## Performance

The server runs each volley once. Measured on the 4-core development container under load (load average 5–8): a Pin Storm throw with 8 balls against 105 pins settles in about 20–30 ms (median 27 ms); 2, 5, 8 and 16 balls all settle inside the 8-second cap in tests. The TV re-runs the stored launches recording every third tick for big racks, and draws the pins as one instanced mesh, so the 3D alley stays one draw call for the pins. Reduced motion and no WebGL use the flat top-down lane, which rests on the stored pins.

## Decisions taken in this build (for the owner to confirm)

The brief left these open; sensible defaults were chosen and are easy to change:

1. **Pin Storm credit:** a pin toppled by two balls in the same step counts in full for **each** of them (the brief says "shared"; whole pins keep the totals readable). With Teams it counts once for the team.
2. **Rack size:** 105 pins (a 14-row triangle) for Pin Storm and Final Pin ("about 100").
3. **Window:** 15 seconds, then the balls roll without anyone who has not locked in. **If nobody locked in, the window reopens.**
4. **Roll now** appears only when everyone still to throw is away (not merely slow), so a slow thumb is never rolled past early.
5. **Start spots** rotate each throw or round so nobody keeps the best spot; Final Pin's spot is seeded per ball (nine places across the lane).
6. **Last Pin Standing lane:** widens with the bowlers (at least 2.5 m between the bumpers). The pin shifts by up to 0.30 m sideways and 0.40 m back each round. A round nobody touches is replayed with the same round number.
7. **Final Pin:** the last bowler (or team) left in wins the rack by forfeit. Bowl later skips a turn without a mark. Heats are automatic for six or more individual bowlers (no consolation rack); the order within each heat is drawn at random.
8. **Minimum players:** 2 for Pin Storm, Last Pin Standing and Final Pin (Classic keeps 1–8). The room cap is now 16 for bowling; the start is refused with a reason if the mode does not fit the group (more than 8 on their own in Pin Storm or Last Pin Standing, or fewer bowlers than teams).
9. **Teams:** dealt automatically and evenly only; **the host cannot pick teams yet** (the brief allows either). Team 1 bowls first in Classic.
10. **Teams in Classic** use the Baker format; a team-mate can bowl for an absent bowler.
11. **Timers:** no new room timers or `TRANSIENT` entries; the stage 1 slots are reused.
12. **No bots** in any mode (the brief mentions bots in the window; stage 1 has none either).

## Tests

| | Before (ca5cb3d) | After |
| --- | --- | --- |
| Full `npm test` | 1,811 / 1,811 | 1,838 / 1,838 (15 December 2026, on the final tree) |
| Bowling tests (`node --test test/strike-*.test.js`) | 34 | 61 |

- `test/strike-stage2-sim.test.js` (8): 500 bit-identical multi-ball runs; crossing balls collide and deflect; bumpers return a ball that would have gone into the gutter; first touch and ties do not depend on ball order; Pin Storm with 2, 5, 8 and 16 balls settles inside the cap and credits chain reactions; Final Pin's standing pins carry over; lanes, heats, team dealing and start checks.
- `test/strike-stage2-room.test.js` (17): Pin Storm privacy and the shared roll; a late throw, a reopened window and sitting out; Roll now, three throws and ranks; team pooling; Last Pin Standing first to the target, spot rotation, a no-touch replay and a shared touch; Final Pin marks, outs, forfeit (and marks hidden while the ball rolls), clearing a rack, the champion, heats with seven bowlers and absent choices; Classic Teams Baker rotation and the team-mate swap; setup limits; sealed handover mid-roll (Pin Storm) and mid-window (Last Pin Standing); Final Pin rack privacy.
- `test/strike-stage2-http.test.js` (2): settings validation, start checks per mode, even team dealing, and a Pin Storm match over HTTP with private lock-ins, a retried throw, a closed window and a refused late throw.
- `test/strike-sim.test.js`: the arithmetic allow-list now includes `Math.floor` and `Math.ceil` (exact).
- `scripts/strike-stage2-browser.mjs` (added to the CI **Cards** group): Pin Storm chosen in the TV's lobby settings, played to the result with a 320 px portrait phone, an 844×390 landscape phone and a third bowler through the API, the TV's lock-in bar, and either **Roll now pressed with the D-pad** (server started with `STRIKE_WINDOW_MS=40000`) or the silent bowler sitting out when the 15-second window closes (the CI default); Last Pin Standing to the result; Final Pin to the result with strike-out marks on the TV; Final Pin heats with seven bowlers and the bracket; Classic with two teams to the final scores; and the flat wide lane for reduced motion (resting on the stored pins) and no WebGL.

Screenshots were looked at for every mode on the TV and both phones. Fixed from them: Final Pin's marks appeared before the ball reached the pins; the Classic overhead scoreboard was cut off at the top of the aiming view; the settings picture now scrolls to the bowling fieldset.

## Known limits

- **Not playtested.** Window length, lane widths, pin shift, replay holds and mark rules are provisional. With taps at random, Last Pin Standing often needs a replayed round (three balls reach a single pin less often than expected); watch this at the test night and consider a wider pin target or a narrower lane if rounds drag.
- **Not seen on a real Fire TV.** The 3D alley was drawn with SwiftShader only; 100-pin modes have not been profiled on Fire TV hardware.
- **No bots**, no host-picked teams, no "Pins only" scoring, no consolation rack in heats. *(16 December 2026: computer players are built on the branch `claude/computer-players-3`; see [the computer players build record](COMPUTER_PLAYERS_BUILD_2026-12-13.md#phase-3-16-december-2026-branch-claudecomputer-players-3).)*
- **No audio or film**: no recorded lines or game sounds for the new modes; the device voice reads the written intro only when Sound is on. The game guide film is not updated.
- On a 320 px portrait phone the wide-lane picture beside the meters is small (the meters and Stop button keep their full size).
- A Final Pin bowler in a later heat sees "Not in this rack" and waits; there is no side activity.
- The display name is Pinfall Party everywhere on the integration branch; on this branch alone, stage 1 copy still said Strike Night.

## Status

| Step | State |
| --- | --- |
| Rules approval | Owner asked for these four modes on 13 December 2026; the defaults above need the owner's confirmation |
| Engine and privacy tests | Written and passing locally |
| UI and browser test | `scripts/strike-stage2-browser.mjs` (with Roll now, server at `STRIKE_WINDOW_MS=40000`, and with the default 15-second window) and the stage 1 `scripts/strike-night-browser.mjs` passing locally; full `npm test` 1,838/1,838; not yet run in GitHub CI |
| Reviewed PR | None (committed locally only, not pushed) |
| Deployed | No |
| Real-group playtest | No |
