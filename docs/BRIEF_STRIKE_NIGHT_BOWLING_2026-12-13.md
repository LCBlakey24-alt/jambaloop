# Strike Night (working title): bowling brief

**13 December 2026 · owner request · documentation only**

## Status

**Brief for owner approval. Not approved for build. Not built.** No engine, view, tile, `released-games.js` entry, asset or audio exists for this game. The owner has asked for briefs now and for building to happen one game at a time **after the physical test night** ([checklist](TEST_NIGHT_CHECKLIST_2026-12-13.md)), in the order Bowling, The Offer, Over the Edge, Slam Deck. This brief replaces nothing: it develops the 30 November "Party Bowling" concept in [the expansion roadmap](GAME_EXPANSION_ROADMAP_2026.md#bowling--working-title-party-bowling).

**Order note.** The [11 December audit](JAMBALOOP_HANDOFF_AUDIT_2026-12-11.md#new-game-ideas-ranked-by-what-they-add) ranked Edge Slide (2) above Party Bowling (4), and the 30 November roadmap proposed Edge Slide first because pucks are a smaller physics problem. The owner has now chosen bowling first. This brief keeps the first version deliberately small (two stops, a flat 2D pin simulation) so it can also teach what Edge Slide would need later.

**Name.** "Strike Night" is a working title. A name-clearance check (trade marks, app stores, existing games) is needed before any public release. Alternatives: **Pin Party**, **Ten Down**, **Lucky Lane**.

## One-line pitch

Stop a swinging arrow for direction, stop a pulsing meter for power, and watch your ball crash into the pins on the big screen.

## Why it is distinct (uniqueness gate)

| Gate question | Answer |
| --- | --- |
| What do players physically do? | Two timed taps per ball on their own phone: direction, then power. |
| What skill does it reward? | Hand-eye timing and learning how the lane responds. No questions, no votes, no hidden roles. Nothing in the current catalogue is a timing-skill game; Marble Race is watch-only, Quiz Race and Hot Potato reward knowledge under time pressure. |
| Closest existing titles | **Marble Race** (shared physics, but nobody acts once the gun goes) and **Dice Rally** (luck with a risk choice). Strike Night is the only game where a player's own physical input decides the outcome. |
| Why a new game and not a mode? | No existing engine has turn-by-turn player-driven physics or a frame scorecard. |
| Original look and terms | Original lane, pins, ball and scorecard art; the game's own terms ("Strike Night", "lane", "frame"). Bowling itself is a public sport; no venue chain, league or TV branding. |
| Content upkeep | None: no question bank. Upkeep is physics tuning and accessibility. |

## Players and length

- **1–8 players, individual.** A solo human can play with computer players (see Bots). Suggested human minimum for a scored game: 2, or 1 human plus at least 1 bot.
- **Default match: 5 frames** (about 8 minutes for 4 players, 15 minutes for 8, at roughly 15 seconds per ball including the replay).
- Host options: **Quick (3 frames)**, **Party (5 frames, default)**, **Full (10 frames)**.
- Bigger groups (9+): an optional **Teams** setting (2–4 teams, members take turns bowling a frame each, one team scorecard). Owner decision below.

## TV screen

- A lane seen from just behind the foul line, pins at the far end, and the current bowler's name, avatar and colour large at the top.
- A compact scorecard along the bottom: one row per player, current frame highlighted. At 1280×720 with 8 players the card shows names, the current two frames and running totals; the full card appears between frames.
- During the active player's setup, the TV mirrors the arrow and meter **as the server last heard them** (decorative only: the phone owns the timing). After release, the TV plays the throw and then shows a pin diagram (standing pins dark, fallen pins faded) with "Strike!", "Spare!" or the pin count.
- Pending bonuses are shown honestly: a strike frame reads "X" with its total blank until the next balls are known.
- Remote: D-pad moves between Start, settings, Pause and (when needed) "Bowl later" for an away player. Everything is reachable without a pointer.
- Reduced motion or no WebGL: a flat top-down lane with the same result, a short slide of the ball and the pin diagram. Same outcome, no long camera move.

## Phone screen

One current action at a time:

1. **Waiting:** "Sam is bowling. You're next" (or "3rd"), the scorecard row for this player, and nothing to press.
2. **Your turn, direction:** a large arrow swings left and right across a small lane picture. One big **Stop** button fills the bottom third of the screen (thumb reach at 320px portrait; on the right in landscape).
3. **Your turn, power:** a vertical meter rises and falls. Same **Stop** button.
4. **Rolling:** "Watch the TV" with the pin result once known.

No back/next paging and no second screen of options. A small "Practice swing" link appears only before a player's first ball of the match.

## Round-by-round rules

1. At the start the server shuffles the bowling order (as Bank shuffles seats) and keeps it for the match.
2. Each frame, every player bowls in order. A frame is up to two balls: knock all ten with the first ball for a **strike**; all ten with two balls for a **spare**; otherwise the frame is **open**.
3. Fallen pins are cleared between the first and second ball; standing pins stay exactly where they settled.
4. The last frame follows standard tenth-frame rules: a strike earns two more balls, a spare one more ball, with pins reset as needed.
5. **Timing input:** the phone runs both meters locally. The direction arrow and power meter follow fixed published curves (a triangle wave, so the value is a pure function of time since the meter started). When the player presses Stop, the phone computes the value from its own monotonic clock at the moment of the press, not from the last rendered frame, so a slow phone or dropped frames do not change the value. The phone then sends `{throwId, aim, power, assist}` with `aim` in [-1, 1] and `power` in [0, 1], rounded to 0.001.
6. The server validates: this player is the active bowler, `throwId` is the one it issued, it has not been used, and both values are finite and in range. It then runs the simulation **once**, stores the outcome and publishes it. A retried request with the same `throwId` returns the stored result and never throws a second ball.
7. Physics is a deterministic top-down 2D simulation: one ball and ten pins as circles on the lane plane, side gutters, a fixed step (for example 240 steps per second) counted in integer ticks, a hard cap of 8 simulated seconds and a documented "settled" speed threshold. A pin counts as down once it is knocked beyond a small displacement or tilt threshold; a toppled pin keeps sliding and can take others with it. A ball whose centre leaves the lane is in the gutter and touches no pins.
8. **No hidden randomness.** The same `aim` and `power` against the same standing pins always give the same result. Pin action comes from collisions, not dice. (Owner decision below if they want a tiny seeded wobble.)
9. Between balls the server records only the standing pins' positions; that is all the next ball needs.

## Scoring and winning

- Standard ten-pin scoring applied to the chosen frame count: strike = 10 plus the next two balls; spare = 10 plus the next ball; open = pins knocked. Five-frame maximum is 150; ten-frame maximum is 300. **Before building, verify the scoring and final-frame rules against an authoritative published rulebook** and cite it in the build record.
- Highest total wins. Equal totals are joint winners (no tie-break frame in the first version).
- Game Night: the existing podium-star system from final placings. Bots never earn stars.
- Optional, owner decision: a simple **Pins only** scoring mode (one point per pin, no bonuses), clearly labelled.

## Fairness, timing and authority

- **Latency cannot affect a throw**: the phone measures its own stop times and sends values; the network only delays when the TV starts playing the throw.
- The server owns turn order, the active bowler, `throwId`s, the simulation, pins, scorecard and winner. Clients render only.
- **Same result for every viewer:** the TV and phones receive the server's stored outcome (final pin states plus a compact replay track). For a smooth animation the TV may re-run the same shared simulation module locally (as Marble Race shares `heat.js`), but it always ends on the server's recorded pins. To keep local replays bit-identical across browsers, the per-step loop uses only `+ − × ÷` and `Math.sqrt` (IEEE-exact); the server pre-computes the launch direction vector so no `sin`/`cos` runs inside the loop.
- Different display frame rates cannot change anything: the simulation never depends on rendering.
- Seat order is shuffled once; in a 5-frame match every player bowls the same number of frames. The last bowler knowing the target is accepted (as in real bowling).
- **Honest limitation:** a modified phone could send perfect values. The server cannot verify a human tap. For a family party game this is accepted; ranges and one-throw-per-ID are enforced.

## Privacy

There is little private data. The server never logs throw values with player names, room codes or keys. Stop values are not shown to other phones before the throw is resolved (to avoid "copy Sam's line" during their setup), and the TV's mirrored meter is decorative.

## Reconnects and absent players

- A phone that refreshes during its own turn resumes on the same meter step it had reached (direction or power). A stop already sent and accepted is never re-asked; one not received is simply taken again.
- **Presence grace:** the existing 18-second reconnect window (`room-presence.js`). While the active bowler is away inside the grace, the TV says "Waiting for Sam".
- After the grace, the TV host (or the captain while the TV is gone, as in Bank) can choose **Bowl later**: that player's frame moves to the end of the current frame round, with no penalty. If they are still away when everyone else has finished the match, the host can **Finish without them**: they are shown as "did not finish", excluded from placings and stars (the Hot Potato eligible-entrant pattern).
- **Idle but connected:** after 45 seconds the phone vibrates (if allowed) and the TV shows a gentle nudge. There is no automatic throw in the first version (owner decision below).
- Late joiners watch the current match and join the next.
- Room state is plain data (`room.strike = {order, frame, ball, pins:[...], cards, throws:Map, pendingThrowId, replayUntil}`) so the sealed handover carries it. The throw-replay timer and any idle timer are process-only: add them to `TRANSIENT` in `room-handover.js` and re-arm them from `replayUntil` in `resumeTimers` in `server.js`.

## Bots

- Host or captain adds them in the lobby; each has a visible "Computer" badge and robot avatar everywhere (TV, phones, results, recap). Never earn Game Night stars.
- A bot chooses an intended aim and power for a good line (the pocket for a full rack; the line to the most pins for a spare), then adds deterministic-seeded noise: **Easy** large spread (often gutters and splits), **Medium** moderate spread (roughly a 120 average over ten frames once tuned), **Hard** small spread (frequent strikes, still misses). Its values go through the same validation and simulation as a phone's.
- Realistic pacing: 2–4 seconds of "lining up" before each ball so the TV rhythm matches a human.
- **Bots count toward the minimum** so one person can play, but at least one human is always required. A match with one human and only bots is recorded as practice for Game Night (no stars for anyone).

## Accessibility

- Every player chooses their own control style on their phone before their first ball (and can change it between frames):
  - **Standard:** both meters at normal speed.
  - **Steady:** meters move at half speed and each Stop has a 150 ms grace (the value used is the meter's position at the press, but the arrow visibly pauses so the player sees what they chose).
  - **Pick (no timing):** choose direction from seven marked arrows and power from three buttons (Gentle, Firm, Fast). These map to exact fixed values, so there is no timing at all.
- A phone reporting `prefers-reduced-motion` suggests Pick or Steady on first use; the player can decline.
- Assist use is shown with a small icon on the scorecard. Scores rank together by default (owner decision below).
- Large targets, colour plus number on the scorecard, text for every result ("7 pins, 3 left: 4, 7, 9"), TV captions for any sound, no sound needed, haptics optional.
- Fire TV 1280×720 and the remote: all TV controls reachable by D-pad with visible focus; throws always come from phones.

## Content and art needs

- **Original art:** lane with board grain and arrows, ten pins, one ball in each player's colour, scorecard, pin diagram, simple bowling-alley backdrop with an original Strike Night sign. Build pins with a three.js lathe and the ball as a sphere: no model pack needed.
- If any third-party pack is used (for example a CC0 Kenney kit for background props), record it in [BRANDING_ASSETS.md](BRANDING_ASSETS.md) first, prefer CC0, use it only for this game, and do not borrow another game's identity (the Marble Race Variation B look stays with Marble Race).
- **Sound:** pin crash, ball roll and gutter clunk. Prefer CC0 sources, recorded in BRANDING_ASSETS.md. Optional commentary later from an existing original presenter; **no new audio is promised** by this brief.
- Not After Hours: no prompts.

## Reuse of existing code

- Room lifecycle, join, presence, captain cover and host controls (`server.js`, `room-presence.js`).
- Seat shuffle and receipt/freshness pattern from `bank-room.js` / `bank-game.js` (`actionId`, `revision`, duplicate returns the stored result).
- Fixed-step integer-tick simulation, seeded generator and "shared module, server authoritative" approach from `public/marble-preview/heat.js` and `marble-room.js`; the 2D fallback idea from `flat-course.js`. Marble's dynamics are track-shaped and not reusable directly.
- Results, ties and Game Night outcome (`result-ranks.js`, `game-night-results.js`); the eligible-entrant rule from Hot Potato.
- three.js loading and non-WebGL fallback as other 3D games do.

## Risks and open questions for the owner

1. **Match length:** default 5 frames, with 3 and 10 as options. Agree?
2. **Scoring:** proper strike/spare scoring by default, with an optional "Pins only" mode? Or Pins only for everyone?
3. **Realism:** straight balls only (no curve/spin) in the first version. Add curve later only if players ask?
4. **Randomness:** none (same input, same result), or a tiny seeded wobble so identical taps can differ?
5. **Assist and ranking:** should Steady and Pick scores rank alongside Standard (recommended, with an icon), or be shown separately?
6. **Idle players:** keep "no automatic throw", or allow the host to "bowl a gentle centre ball for them" after 60 seconds?
7. **Big groups:** cap at 8 individuals and offer Teams for 9+? Or simply cap at 8?
8. **Waiting players:** add an optional, unscored "Call it" (predict Strike/Spare/Open) for people waiting, or keep phones quiet?
9. **Name:** keep "Strike Night", or prefer Pin Party, Ten Down or Lucky Lane (subject to clearance)?
10. **Order:** confirm bowling before Edge Slide, noting the audit preferred Edge Slide as the smaller first physics game.

## Tests to write when built

- Scorecard engine: gutter game, all spares, perfect game (150 in 5 frames, 300 in 10), strike then spare, consecutive strikes, final-frame bonus balls, pending-bonus display, and the 3/5/10 frame variants. Cross-check against worked examples from the cited rulebook.
- Simulation: the same inputs and standing pins give bit-identical results over 1,000 runs; the result does not depend on render rate; every throw settles within the cap; gutter balls touch no pins; standing pins carry into the second ball.
- Authority: only the active bowler may throw; out-of-range, non-finite or stale `throwId`s are refused; a retried throw returns the stored result and does not add a ball.
- Phone timing: the value comes from the press time, not the frame drawn; Steady and Pick send values in range.
- Recovery: refresh mid-turn; Bowl later then return; Finish without them excludes them from placings and stars; sealed handover in the middle of a replay resumes the replay timer; `TRANSIENT` contains the new timers.
- Privacy: public state never carries keys; another phone never receives a bowler's stop values before the result.
- Bots: labelled, never in the Game Night ledger, values pass the same validation, one-human-plus-bots marked practice.
- Browser: 320px portrait, short landscape, TV 1280×720 with D-pad only, reduced motion and no-WebGL fallback.

## Rough build size and order

**Medium to Large** (the scorecard is small; the pin simulation, tuning and replay are most of the work). **Build position 1 of 4**, after the physical test night.
