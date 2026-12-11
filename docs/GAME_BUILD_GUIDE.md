# Jambaloop: game specification and development roadmap

**Start here for scope and priorities.** Source and release snapshot: 11 December 2026, main `e77c2b2` ([#230](https://github.com/LCBlakey24-alt/jambaloop/pull/230)). Refresh that evidence before making release claims. This document does not change game rules, buy tools, or authorise a merge.

## Product and success criteria

Jambaloop is an original Rookie Quest Games party collection, not the parent site or another game's codebase. One person starts on a TV or laptop; everyone else joins with a room code, link or QR and plays on a phone without an account. Players should understand their first move from the sofa, play a whole round, recover a disconnected phone and move to the next game without rebuilding the room. A playtest label should describe what can change, not block players from using the public build. [Public browser playtest](https://jambaloop-family-test.onrender.com/).

- **TV:** readable at sofa distance, clear who's up and why the score changed, visible focus, remote and keyboard navigation, room code and QR, quick written how-to plus optional captions/audio. Use game-specific artwork, not reskins of one template or branded games owned by others.
- **Phone:** one current action, responsive portrait and landscape, no accidental page zoom or multipage live ballots, no sound needed by default. Keep inputs, ordering, drawing and keyboard focus during unrelated presence updates. Keep lock/submit identifiable and usable on short screens.
- **Rules and recovery:** the server owns deadlines, turn, score, winner and reveal stage. A tap retried during reconnect must never add a second answer/score, shuffle the hand or reset a turn. Preserve seat and permitted choices across refresh. Hidden hands, roles, prompts and ballots must only reach authorised viewers. For So Close/Way Off, keep any deliberately live host guesses host-only and the answer private until reveal. Do not log credentials or private submissions.
- **Player control:** timers on/off and duration where the rules permit; difficulty where appropriate without silently jumping bands; explicit teams/captain, reveal/skip and accessible standings. Do not force one rule across all games: a clock can be the central risk in Hot Potato or Catch Up.
- **Replay:** prioritise mechanically distinct games, balanced topic/difficulty/format coverage, original prompts and low repetition. Family mode is the default. After Hours must be explicitly enabled, clearly labelled and isolated to approved modes; do not leak those prompts into family sessions.

## Current game map

30 registered IDs from [released-games.js](../released-games.js), plus the separate Marble Race entry. [Game configuration](../public/game-config.js) and the actual engines outrank the summaries below for limits and edge cases. This is a source inventory, not 31 independent device playthroughs.

| Family | Existing experiences | Regression worth protecting |
| --- | --- | --- |
| Trivia and risk | Classic Quiz, Spin the Wheel, Board Race, Dice Rally, Knockout, Quiz Race, Team Showdown, Spotlight Wheel | Correct scoring and turn authority; server-sourced 3D result, working non-WebGL fallback, tie/result labels, correct team and captain actions |
| Puzzles and comparisons | Brain Ladder, More or Less, Grid Gambit, Rare Find, Top Answers | Strict selected difficulty for More or Less; six choices/difficulty rows per Grid topic and closed wrong squares; verified answers, synonyms and fair prompt reuse; Top Answers reflects actual room choices |
| Estimates and timed play | So Close, Way Off, Catch Up, Hot Potato | Optional timers where supported; reveal preserves nearest/furthest and ties; Catch Up gives both sides the same time; deadline and presence edge cases don't score twice |
| Social, drawing and deduction | Punchline Party, Fill the Blank, Fork in the Tracks, Spot the Bluff, Bloodmoon, Same Page, Shade, Don't Look!, Sketch Sprint, Floor Time | Private prompt/ballot/role isolation, anonymous public reveals until allowed, team turn/driver rotation, purposeful choices for waiting players and an unambiguous ending |
| Card tables | Bank, Relic Riot, Colour Circuit | Bank is card-only with separate saved and at-risk points and Joker rules. Relic and Colour phones see only their own hands. Report why a card cannot be played without revealing secrets; final result and rematch must remain usable. |
| Separate race | Marble Race, shared lobby or solo practice | Players select marbles, then watch gravity. No boosts or race buttons; all viewers get the same result, each phone follows its own marble, and everyone can return to the same room. Not a scored Game Night playlist event. |

Reference rules: [Bank](BANK_CARD_GAME_DESIGN.md), [Relic Riot (2–12 players, 12 characters)](RELIC_RIOT_RULES_2026-12-05.md) and its [shipped Field guide](RELIC_FIELD_GUIDE_RECOVERY_2026-12-10.md), [Colour Circuit](COLOUR_CIRCUIT_RULES_2026-11-30.md), [Bloodmoon](BLOODMOON_COUNCIL_DESIGN.md), [Marble courses](MARBLE_RACE_COURSES_2026-12-07.md), [Game Night](GAME_NIGHT_SETTINGS_AND_RECAP_2026-11-30.md).

## Where to work

| Area | Source / guidance |
| --- | --- |
| Room lifecycle, API, reveal and clock | [server.js](../server.js), [room-clock.js](../room-clock.js), [room-presence.js](../room-presence.js), [room-handover.js](../room-handover.js). Use existing authority and room lifecycle rather than a second lobby/server. |
| Game-specific rules | [party-games.js](../party-games.js), [quiz-race.js](../quiz-race.js), [marble-room.js](../marble-room.js), [bank-room.js](../bank-room.js), [card-table-room.js](../card-table-room.js). Find each room's public projection and contract tests before editing. |
| Catalogue and content | [game configuration](../public/game-config.js), [released IDs](../released-games.js), [questions.js](../questions.js), [content inventory](../scripts/content-inventory.mjs). Game assets stay original or explicitly licensed. |
| Platforms | Node 22/Express 5 with browser JS. TV wrapper is separate: [Fire TV source and signing notes](../fire-tv-app/README.md). Render deploy is separate from PR and CI. |

## Ordered backlog

| Priority | Work | Acceptance evidence |
| --- | --- | --- |
| P0 | Physical games-night rehearsal and onboarding | On one real TV/remote and two phones, first-time host opens a guide, one joins by QR, one by code, both answer in a short landscape ordering round, refresh one phone after lock, then reach TV results in the same room. Record device, time to first answer and first sticking point, not private inputs or codes. Then run the [group playtest](GAME_NIGHT_PLAYTEST.md) before claiming large-group readiness. |
| P0 | Preserve room continuity and fairness | Exercise refresh, disconnect/rejoin, late join, captain/host loss, last-second submit and server restart in representative modes. Assert exactly-once scoring plus resume of timers and private state. [Sealed restore](ROOM_HANDOVER_2026-11-29.md) depends on configuration and an open host; check cancellation and genuinely expired room behavior as well. A deployed browser rehearsal finished a restored TV round in [#229](https://github.com/LCBlakey24-alt/jambaloop/pull/229); that is not a native or physical pass. |
| P1 | Improve existing games before adding tiles | Triage [Hot Potato and Spot the Bluff](https://github.com/LCBlakey24-alt/jambaloop/issues/40) first: no dead-end turns, clear reveal and replay choice, measure waits. For Relic Riot, have a first-time player use the Field guide, choose a hero and take one legal turn unaided; verify the TV never exposes their hand and that a player knocked out can watch and join the rematch. Exercise each hero before tuning. For Marble, measure grid-slot advantage across repeatable seeds and verify TV/phone placements agree; never reintroduce controls as visual polish. |
| P1 | Replayable, verified content | Inventory gaps by topic, difficulty and format; add and fact-check original entries; include date/season on time-bound facts; verify answers and accepted synonyms. Serve unseen eligible facts first; exhausted pools reuse oldest eligible without breaking difficulty or repeat identity. Preserve approved family and After Hours separation. A batch audit does not update the full-library facts-checked date. |
| P1 | Legibility and optional presentation | Test sofa-readable questions and results, controller focus and reduced motion at 320px, short landscape, tablet and TV widths. Improve So Close staged markers and ties without exposing the answer early. Keep narrated guides skippable with captions and written/picture fallback; phones remain quiet by default. Public phrases only, using original presenters and tested audio assets. |
| P2 | Real Fire TV packaging validation | Record exact installed APK, signing/migration and web revision. On the actual target, verify launcher art, remote Back from a guide, reconnect/resume and return to the host. The web playtest needs no APK update for web-only changes; source 1.4 is not the documented debug-signed 1.1 download. Treat a private test build, Appstore release and Vega build as separate work. |
| P2 | One new distinct game prototype at a time | Evaluate Escape Together/Signal Panic first against [its device-puzzle brief](COOPERATIVE_DEVICE_PUZZLE_ROADMAP_2026-12-01.md): one original fictional 2D mission, asymmetric phone clues, no high-cost assets or runtime service required, tested start-to-result and recovery. Consider [the wider portfolio](GAME_EXPANSION_ROADMAP_2026.md) only after validating the gap; reuse an existing mode for slight variations. |
| Later | Opt-in profiles and lifetime records | [Separate roadmap](PLAYER_PROFILES_AND_STATS_ROADMAP.md). Keep instant guest play; design identity, moderation, private defaults and deletion before adding accounts. Use server winner events and sample counts, not a promise of predictive win odds. No database/auth provider selected or approved here. |

**Marble Race draft, not live:** [#232](https://github.com/LCBlakey24-alt/jambaloop/pull/232) supports 2–24 racers in one heat and passed a full local test with 26 connections. At 24 racers, the front row still won 75–80% of heats across the three tracks. Rebalance the larger grid without changing 2–12 physics, then verify the exact candidate on a physical TV and phones. Do not claim the increased capacity is deployed.

## Marble Race: 3D marble design rules

**Planned cosmetic work, not shipped.** Use the existing lightweight 3D marble renderer and shared sphere geometry. Make three proof pieces before styling all 24 draft designs: **Lagoon** with a glass-like finish and a visible coloured ribbon, **Apricot** with broad ceramic stripes, and **Onyx** with a matte stone finish and bold flecks. Reuse the current geometry and surface patterns; no new model pipeline or paid tool is required. Preserve each marble's stable ID, name and mark.

- **Close-up vs broadcast.** Judge the materials in a rotatable close-up. In the wide TV shot, keep the inexpensive patterned sphere, short nameplate and tether. Prefer broad, distinct patterns to fine detail or colour alone; try the similar-looking Comet/Dusk and Peach/Lime pairs in colour and greyscale during a 24-marble pile-up. Preserve the existing phone POV and 2D fallback.
- **Same race, whatever the look.** The redesign calls for one shared track, never individual lanes. For Pinball Plunge, up to 24 marbles start side by side and roll freely across the full width, hitting pegs, bumpers and one another. Looks must not affect radius, mass, launch, grip, bounce, collision or finish. Swap only artwork in a fixed-seed run and check that the same finishing IDs and times come back. Keep the separate [starting-position fairness gate in draft #232](https://github.com/LCBlakey24-alt/jambaloop/pull/232); a good-looking prototype is not a fairness pass.
- **Performance.** Run the [full-grid browser budget check](../scripts/marble-course-budget-browser.mjs), and check a moving pack and repeated rematches on an actual Fire Stick before calling it ready. Don't turn on every detailed shell in the wide TV view just because it looks good in a close-up.

## Verification and status

1. Inspect main, open branches and exact deployed commit. For issues, note mode/phase, user role, device, setup and expected vs actual. Don't redo a fix already deployed or merge a broad older candidate to pick up one change.
2. Use Node 22, `npm ci`, `npm test`; run targeted game and browser workflows for changed behavior. Full party smoke: host → multiple phones → round → reveal → standings → same-room rematch/change game. Include a regression that hidden data never appears in unrelated public state.
3. Content changes: `node scripts/content-inventory.mjs` and relevant quality checks. Device changes: browser emulation is not a real device; no physical claim without device and observed result. Do not infer 300-player capacity from limits alone.
4. Report each item as **planned**, **in branch**, **merged**, **deployed**, **browser-tested**, or **physical-tested**, with revision and evidence as appropriate. Use a focused PR; don't merge/deploy as a side effect of following this file. Check Render and game-night timing before any expressly requested release.

Update this roadmap when a milestone changes; keep dated records as history, not a second priority list. See [AGENTS.md](../AGENTS.md) and [CLAUDE.md](../CLAUDE.md) for workflow.
