# Pinfall Party: bowling brief

**13 December 2026 · owner request · documentation only** · **Updated 13 December 2026 (owner):** a moving start spot each ball, a sliding power bar with a perfect zone, a full 3D bowling alley on the TV, two wacky modes, **Pin Storm** (about 100 pins, everyone's ball rolls at once) and **Last Pin Standing** (one pin, everyone's ball rolls at once and they crash into each other, bumpers up, first to touch the pin wins), a strategic tournament mode, **Final Pin** (about 100 pins, turns in a random order, pins never reset, whoever knocks down the last pin wins), and a **Teams** mode. See [Owner update](#owner-update-13-december-2026).

## Status

**Update 13 December 2026: stage 1 (Classic, 3D alley) built on branch `claude/strike-night`; stage 2 (Pin Storm, Last Pin Standing, Final Pin and Teams) built on the local branch `claude/strike-night-stage2`, stacked on it. Neither is merged, deployed or playtested.** See [the stage 1 build record](STRIKE_NIGHT_BUILD_2026-12-13.md) and [the stage 2 build record](STRIKE_NIGHT_STAGE2_BUILD_2026-12-13.md) for what was built, the defaults chosen for the open questions (to confirm) and the known limits. Not built: bots, host-picked teams, "Pins only" scoring, audio. **Name:** the owner has chosen **Pinfall Party** as the display name (game id `strike` unchanged); it is applied on the integration branch `claude/new-games-integration`. The text below is the original brief.

~~**Brief for owner approval. Not approved for build. Not built.**~~ (Superseded by the update above.) At the time of writing, no engine, view, tile, `released-games.js` entry, asset or audio existed for this game. The owner has asked for briefs now and for building to happen one game at a time **after the physical test night** ([checklist](TEST_NIGHT_CHECKLIST_2026-12-13.md)), in the order Bowling, The Night Broker, Tumble Tray, Turnbuckle Tussle. This brief replaces nothing: it develops the 30 November "Party Bowling" concept in [the expansion roadmap](GAME_EXPANSION_ROADMAP_2026.md#bowling--working-title-party-bowling).

**Order note.** The [11 December audit](JAMBALOOP_HANDOFF_AUDIT_2026-12-11.md#new-game-ideas-ranked-by-what-they-add) ranked Edge Slide (2) above Party Bowling (4), and the 30 November roadmap proposed Edge Slide first because pucks are a smaller physics problem. The owner has now chosen bowling first. The owner's update asks for a full 3D alley and two extra modes, so this is now a **Large** build; it can still teach what Edge Slide would need later.

**Name.** The owner chose **Pinfall Party** on 13 December 2026 after [the name-clearance check of 13 December 2026](NAME_CLEARANCE_2026-12-13.md). The former working title was "Strike Night", which clashed with an existing bowling game. The official UK, EU and US register searches listed in that record are still to be run before any public release.

## One-line pitch

Your ball starts somewhere different every time: stop the swinging arrow to aim from there, stop the sliding power bar in the perfect zone, and watch it crash into the pins in a 3D alley on the big screen. Then try the wacky modes: Pin Storm, where everyone's ball rolls into a hundred pins at once, and Last Pin Standing, a bumpers-up scramble to be first to touch a single pin.

## Why it is distinct (uniqueness gate)

| Gate question | Answer |
| --- | --- |
| What do players physically do? | Two timed taps per ball on their own phone: direction, then power. |
| What skill does it reward? | Hand-eye timing and learning how the lane responds. No questions, no votes, no hidden roles. Nothing in the current catalogue is a timing-skill game; Marble Race is watch-only, Quiz Race and Hot Potato reward knowledge under time pressure. |
| Closest existing titles | **Marble Race** (shared physics, but nobody acts once the gun goes) and **Dice Rally** (luck with a risk choice). Pinfall Party is the only game where a player's own physical input decides the outcome. |
| Why a new game and not a mode? | No existing engine has turn-by-turn player-driven physics or a frame scorecard. |
| Original look and terms | Original lane, pins, ball and scorecard art; the game's own terms ("Pinfall Party", "lane", "frame"). Bowling itself is a public sport; no venue chain, league or TV branding. |
| Content upkeep | None: no question bank. Upkeep is physics tuning and accessibility. |

## Owner update (13 December 2026)

The owner asked for these changes after reading the first brief. They replace the earlier "two simple stops on a flat lane" plan where they differ.

### 1. A moving start spot every ball
- Each ball starts from a **different spot along the foul line**: far left, left, centre, right or far right, plus small in-between positions. The phone's lane picture shows the ball at that spot and the TV camera starts behind it, so the player has to aim from wherever it lands.
- **Fair for everyone:** the spot sequence comes from the match seed, and in each frame **every player gets the same spot for the same ball** (ball 1 of frame 3 starts in the same place for all). Nobody is luckier than anyone else.
- The **Stop button stays in the same place** on the phone (bottom third, thumb reach). Moving the button itself would mostly test whether people can find it, and would be hard for some players; that is an owner decision below if they want it anyway.
- Pick (no timing) players still get the moving spot: their seven aim arrows are drawn from where the ball sits.

### 2. A sliding power bar with a perfect zone
- After aiming, a **horizontal power bar** slides back and forth. Part of it is marked as the **perfect zone**. Stop inside it for the ideal speed and a "Perfect!" call.
- Too soft and the ball is slow and drifts off line on the way down; too hard and it skids and loses pin action. How far you are from the zone decides how much, smoothly and deterministically (no dice).
- The zone **moves a little each ball** (from the same match seed, the same for everyone in that frame), and is narrower at **Pro** and wider at Standard. Steady keeps the zone wide and the bar at half speed; Pick offers Gentle, Firm and **Perfect** buttons.
- The phone still measures the stop from its own clock and sends only numbers, so a slow connection cannot change a throw.

### 3. A proper 3D bowling alley on the TV
- The TV shows a **full 3D alley**: polished wooden lanes with arrows and boards, gutters, glowing pin deck, a ball return, seating, an overhead scoreboard screen and moody alley lighting, all original art built in three.js (pins from a lathe, balls as spheres). Neighbouring lanes are visible but empty in normal play and full in Pin Storm.
- Camera: behind the ball for the throw, follows it down the lane, then cuts to a close pin-deck view for the crash and a slow replay of a strike.
- **Authority does not change:** the server runs the pin simulation once and every screen plays the same stored result. Realistic 3D pin tumbling is animated from the server's result (each pin's path, fall direction and resting place), so every TV shows the same crash; the simulation itself stays a fixed-step deterministic model so results never differ between browsers.
- Reduced motion or no WebGL keeps the flat top-down lane with the same result.

### 4. Pin Storm (wacky mode)
- A giant rack of **about 100 pins** on one extra-wide lane. **Everyone throws at the same time:** all phones aim and set power together within a 15-second window (bots too), then all the balls roll together in one shared simulation on the TV.
- Inputs are locked before anything rolls, and nobody sees anyone else's aim first, so throwing at the same time stays fair. Each player's ball has their colour and a trail, and start spots are spread evenly across the lane, rotating each throw.
- **Who gets the pin:** a pin belongs to the ball that started its fall, including chain reactions it set off. If two balls hit the same pin in the same simulation step, it is shared.
- **Winning:** most pins over 3 throws (the rack resets each throw). Ties are shared.
- 2–8 players. The TV shows a big live counter per player as pins fall.

### 5. Last Pin Standing (wacky mode)
- **One pin** stands alone at the far end of an extra-wide lane, with **bumpers up** on both sides so no ball can fall in the gutter: balls bounce off the barriers and keep going.
- **Everyone throws at the same time:** all phones set their aim and power together within a 15-second window (bots too), then every ball is released at once from start spots spread evenly across the foul line.
- The balls **crash into each other** on the way down: a fast straight ball can be knocked off line, a slower one can sneak through the gap, and a bank shot off the bumper can work. **The first ball to touch the pin wins the round.**
- Inputs are locked before anything rolls, and nobody sees anyone else's aim first. The server simulates the whole scramble once, so every TV shows the same crash and the same winner.
- **Ties:** if two balls touch the pin in the same simulation step, both win the round.
- **Match:** first to 3 round wins (host can choose 1, 3 or 5). Start spots rotate each round so nobody keeps the best spot, and the pin's position can shift a little each round (from the match seed, the same for everyone).
- If nobody's ball reaches the pin (all too soft, or stuck in a pile-up), the round is replayed.
- The TV follows the pack down the lane in slow motion for the last few metres and shows a photo-finish of the winning touch.
- 2–8 players.

### 6. Final Pin (tournament mode)
- About **100 pins** stand in one big rack on an extra-wide lane. Players take turns, one ball each, in a **random order** drawn by the server at the start of each rack (shown on the TV so everyone knows who is next).
- **Pins never reset.** Fallen pins are swept away after each ball and the standing pins stay exactly where they settled, so the rack slowly breaks up.
- **Whoever knocks down the final pin wins the rack.** That makes it a game of strategy as much as skill: you can go for a big hit to clear lots of pins, or deliberately clip just one or two at the edge so the next player is left a horrible spread to deal with, and you don't hand anyone an easy finish. Where you aim matters as much as how hard.
- **No hiding:** a ball must knock down at least one pin. A ball that touches nothing (deliberately or not) costs a **strike-out mark**, and three marks put you out of that rack, so nobody can stall the game with gutter balls. The TV shows each player's marks.
- If you knock down the last pin together with others in the same ball, you still win: what counts is that the rack is empty after your ball.
- **Tournament:** a rack is one game. Small groups play **first to 3 rack wins**, with the order reshuffled every rack so nobody keeps the same position. Bigger groups (6+) can play **heats and a final**: heats of 3–4 players, each heat winner goes through to a final rack, and the final's winner takes the tournament. The TV shows a simple bracket.
- The TV shows the remaining pin count large ("37 pins left"), a top-down mini map of the standing pins for planning, and the aim line only after the ball is thrown.
- 2–8 players per rack (heats allow up to 16).

### 7. Teams
- 2–4 teams, picked automatically and fairly, or by the host. Works for normal bowling and Pin Storm.
- **Normal bowling:** team members take turns bowling a whole frame each (the "Baker" format used in real leagues), and the team shares one scorecard. Uneven teams stay fair because every team bowls the same number of frames; members of a smaller team simply bowl more often.
- **Pin Storm:** everyone still throws at once, and pins count for your team.
- **Last Pin Standing:** everyone throws at once; the round goes to the team whose ball touches the pin first. Team-mates can knock rivals out of the way.
- **Final Pin:** teams alternate turns (team-mates take turns within the team); the team that knocks down the last pin wins the rack.
- The TV shows team colours on the scorecard and on each ball.

## Players and length

- **1–8 players, individual.** A solo human can play with computer players (see Bots). Suggested human minimum for a scored game: 2, or 1 human plus at least 1 bot.
- **Default match: 5 frames** (about 8 minutes for 4 players, 15 minutes for 8, at roughly 15 seconds per ball including the replay).
- Host options: **Quick (3 frames)**, **Party (5 frames, default)**, **Full (10 frames)**.
- **Modes:** Classic (frames, default), **Pin Storm** (about 100 pins, everyone throws at once), **Last Pin Standing** (one pin, bumpers up, first to touch it wins), **Final Pin** (about 100 pins, turns in a random order, last pin wins, played as a tournament) and **Teams** (any of these in 2–4 teams). Teams also lifts the cap to 16 players.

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
2. **Your turn, direction:** the lane picture shows where your ball starts this time, and a large arrow swings left and right from that spot. One big **Stop** button fills the bottom third of the screen (thumb reach at 320px portrait; on the right in landscape).
3. **Your turn, power:** a horizontal power bar slides back and forth with the perfect zone marked. Same **Stop** button.
4. **Rolling:** "Watch the TV" with the pin result once known.

No back/next paging and no second screen of options. A small "Practice swing" link appears only before a player's first ball of the match.

## Round-by-round rules

1. At the start the server shuffles the bowling order (as Bank shuffles seats) and keeps it for the match.
2. Each frame, every player bowls in order. A frame is up to two balls: knock all ten with the first ball for a **strike**; all ten with two balls for a **spare**; otherwise the frame is **open**.
3. Fallen pins are cleared between the first and second ball; standing pins stay exactly where they settled.
4. The last frame follows standard tenth-frame rules: a strike earns two more balls, a spare one more ball, with pins reset as needed.
5. **Timing input:** the phone runs both meters locally. The direction arrow and power meter follow fixed published curves (a triangle wave, so the value is a pure function of time since the meter started). When the player presses Stop, the phone computes the value from its own monotonic clock at the moment of the press, not from the last rendered frame, so a slow phone or dropped frames do not change the value. The phone then sends `{throwId, aim, power, assist}` with `aim` in [-1, 1] and `power` in [0, 1], rounded to 0.001.
6. The server validates: this player is the active bowler, `throwId` is the one it issued, it has not been used, and both values are finite and in range. It then runs the simulation **once**, stores the outcome and publishes it. A retried request with the same `throwId` returns the stored result and never throws a second ball.
7. Physics is a deterministic fixed-step simulation (the 3D alley animates its stored result; see Owner update): one ball and ten pins as circles on the lane plane, side gutters, a fixed step (for example 240 steps per second) counted in integer ticks, a hard cap of 8 simulated seconds and a documented "settled" speed threshold. A pin counts as down once it is knocked beyond a small displacement or tilt threshold; a toppled pin keeps sliding and can take others with it. A ball whose centre leaves the lane is in the gutter and touches no pins.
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
  - **Standard:** both meters at normal speed, normal perfect zone.
  - **Pro:** faster bar and a narrower perfect zone, for people who want it harder (shown with a small badge).
  - **Steady:** meters move at half speed and each Stop has a 150 ms grace (the value used is the meter's position at the press, but the arrow visibly pauses so the player sees what they chose).
  - **Pick (no timing):** choose direction from seven marked arrows and power from three buttons (Gentle, Firm, Fast). These map to exact fixed values, so there is no timing at all.
- A phone reporting `prefers-reduced-motion` suggests Pick or Steady on first use; the player can decline.
- Assist use is shown with a small icon on the scorecard. Scores rank together by default (owner decision below).
- Large targets, colour plus number on the scorecard, text for every result ("7 pins, 3 left: 4, 7, 9"), TV captions for any sound, no sound needed, haptics optional.
- Fire TV 1280×720 and the remote: all TV controls reachable by D-pad with visible focus; throws always come from phones.

## Content and art needs

- **Original art:** lane with board grain and arrows, ten pins, one ball in each player's colour, scorecard, pin diagram, simple bowling-alley backdrop with an original Pinfall Party sign. Build pins with a three.js lathe and the ball as a sphere: no model pack needed.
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
5. **Assist and ranking:** should Steady and Pick scores rank alongside Standard and Pro (recommended, with an icon), or be shown separately?
6. **Idle players:** keep "no automatic throw", or allow the host to "bowl a gentle centre ball for them" after 60 seconds? (In Pin Storm, a player who doesn't throw in the window simply sits that throw out.)
7. **Waiting players:** add an optional, unscored "Call it" (predict Strike/Spare/Open) for people waiting, or keep phones quiet?
8. **Name:** decided 13 December 2026: **Pinfall Party** (formerly "Strike Night"). Pin Storm still needs its own name check.
9. **Order:** confirm bowling before Edge Slide, noting the audit preferred Edge Slide as the smaller first physics game.
10. **Moving start spot:** move the ball's start spot on the lane (recommended), or also move the Stop button around the phone screen?
11. **Perfect zone:** should the zone move each ball (recommended) or stay put? Is a Pro setting wanted?
12. **Pin Storm:** about 100 pins and 3 throws. Right numbers?
13. **Teams:** Baker format (members take turns bowling whole frames) for Classic? Up to 16 players in Teams?
14. **Build in stages?** Recommended: Classic with the 3D alley first, then Pin Storm and Teams as a second release, so the physics is proven on ten pins before a hundred.
15. **Last Pin Standing:** first to 3 round wins by default? Should the pin move a little each round? Should Pin Storm and Last Pin Standing be separate tiles in the lobby or modes inside Pinfall Party (recommended: modes inside one game, so the count of games stays honest)?
16. **Final Pin:** about 100 pins? Three strike-out marks for balls that hit nothing, or a different anti-stalling rule? First to 3 racks for small groups and heats plus a final for 6 or more? Should heat losers get a consolation rack?
## Tests to write when built

- Scorecard engine: gutter game, all spares, perfect game (150 in 5 frames, 300 in 10), strike then spare, consecutive strikes, final-frame bonus balls, pending-bonus display, and the 3/5/10 frame variants. Cross-check against worked examples from the cited rulebook.
- Simulation: the same inputs and standing pins give bit-identical results over 1,000 runs; the result does not depend on render rate; every throw settles within the cap; gutter balls touch no pins; standing pins carry into the second ball.
- Authority: only the active bowler may throw; out-of-range, non-finite or stale `throwId`s are refused; a retried throw returns the stored result and does not add a ball.
- Phone timing: the value comes from the press time, not the frame drawn; Steady and Pick send values in range.
- Recovery: refresh mid-turn; Bowl later then return; Finish without them excludes them from placings and stars; sealed handover in the middle of a replay resumes the replay timer; `TRANSIENT` contains the new timers.
- Privacy: public state never carries keys; another phone never receives a bowler's stop values before the result.
- Bots: labelled, never in the Game Night ledger, values pass the same validation, one-human-plus-bots marked practice.
- Moving spot and perfect zone: the seeded sequence gives every player the same spot and zone for the same ball; the zone and spot are applied on the server, not trusted from the phone.
- Pin Storm: all throws are locked before the roll; a late throw after the window is refused; pin credit follows the ball that started each fall, including chains; same-step hits are shared; totals and ties; up to 8 simultaneous balls settle within the cap.
- Last Pin Standing: bumpers return every ball to the lane; ball-to-ball collisions are deterministic; the first touch by simulation step wins; same-step touches share the round; a round where nobody reaches the pin is replayed; start spots rotate fairly; first-to-N match scoring.
- Final Pin: the order is drawn by the server and shown; pins never reset and standing pins keep their settled positions between balls; the player whose ball leaves the rack empty wins; a ball that hits nothing adds a mark and three marks remove the player from that rack; first-to-3 and heats-plus-final brackets advance the right players; reshuffled order each rack.
- Teams: Baker rotation gives every team the same number of frames with uneven sizes; team totals; Pin Storm team pooling.
- 3D: every TV ends on the server's pin result; replay matches stored pin resting places; the flat fallback shows the same result.
- Browser: 320px portrait, short landscape, TV 1280×720 with D-pad only, reduced motion and no-WebGL fallback.

## Rough build size and order

**Large** after the owner update (the 3D alley, pin simulation and Pin Storm's many-ball simulation are most of the work). Recommended in two stages: **Classic in the 3D alley**, then **Pin Storm, Last Pin Standing, Final Pin and Teams**. **Build position 1 of 4**, after the physical test night.
