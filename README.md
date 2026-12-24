# Jambaloop — a Rookie Quest Games production

<img src="public/branding/jambaloop-logo-white.webp" alt="Jambaloop" width="320">

Jambaloop is an original multiplayer browser-game product within the planned **Rookie Quest Games** publishing label, part of the wider **Rookie Quest** family (Keeper, Forge, Worlds and the planned RPG). It remains its own game with distinct branding, code, domain and TV/phone experience. Other planned Games titles can share the publisher label later.

This is an active development project. Draft pull requests are not necessarily deployed to the live website; always check the branch and GitHub Actions before assuming a feature is published. See [the publisher and brand guide](docs/ROOKIE_QUEST_GAMES_JAMBALOOP_BRAND.md).

> **What is playable now (22 December 2026):** the 16 question-based games are open, and from 23 December Symbol Dash and Pinfall Party join them once their releases are deployed. Every other game shows as a locked **Coming Soon** tile after them. Every game is drawn flat; Pinfall Party's lane is the only 3D view left ([what went](docs/FLAT_VIEWS_ONLY_2026-12-23.md), [the lane](docs/PINFALL_PARTY_SCREENS_2026-12-23.md)), and it has eight alleys to choose from ([record](docs/BOWLING_ALLEYS_AND_SIMPLER_HOME_2026-12-23.md)). Sound is on from the first press. Read [the question-games record](docs/QUESTION_GAMES_ONLY_2026-12-22.md) first; the notes below also describe games that are waiting.

This release candidate includes 34 registered games with a big-screen host, phone controllers and game-specific player limits, plus the standalone Marble Race experience (35 visible game tiles). Four games were added on 13 December 2026 and have not been playtested: Pinfall Party (bowling, stage 1 Classic, `strike`), The Night Broker (`offer`), Tumble Tray (a trivia coin-pusher, `edge`) and **Turnbuckle Tussle** (`slamdeck`, an original wrestling stat-card trivia game, 2–30 players: from nine players everyone plays in eight stables, see [the big-group record](docs/BIG_GROUPS_TURNBUCKLE_2026-12-19.md)); see the [Pinfall Party](docs/STRIKE_NIGHT_BUILD_2026-12-13.md), [The Night Broker](docs/THE_OFFER_BUILD_2026-12-13.md), [Tumble Tray](docs/OVER_THE_EDGE_BUILD_2026-12-13.md) and [Turnbuckle Tussle](docs/SLAM_DECK_BUILD_2026-12-13.md) build records. Optional rule-based computer players (phase 1: Classic, Knockout, Symbol Dash, Board Race, Bank and Colour Circuit) were added the same day; see [their build record](docs/COMPUTER_PLAYERS_BUILD_2026-12-13.md). This branch count is not a claim that the candidate has been deployed. Some trivia paths are configured for large rooms, but the 300-player ceiling is not a verified load-test result. The question library includes multiple-choice, true-or-false, closest-number, and put-in-order formats, plus separate original prompt banks for the newer game-show modes. Choose from Jambaloop Classic, Christmas, Neon Arcade, and Winter Lodge visual styles. Christmas is a selectable category. Turn on **Include Christmas questions** to add it to Mixed Bag, Spin the Wheel, or Board Race.

**Grid Gambit** seats 2–30 individual players (raised from twelve on 19 December 2026; everyone who is not choosing can lock a private play-along guess that scores nothing). Six random topics fill the columns of a shared board. On your turn, choose one of six difficulty levels and answer on your phone for 100–600 points. A wrong answer closes the square for zero. The highest total after 36 squares wins, with tied leaders sharing victory.

**More or Less** quick start and new Game Night entries use **Regular, levels 3–4**. Make an educated guess between two close real-world figures. Regular favours a level 3 opener, alternates with level 4 and rotates topics when unseen questions allow it. Settings also offers **Easy, levels 1–2**, **Medium, levels 3–4** (the full mix including maths and conversions), and **Hard, levels 5–6**. The selected band applies to every comparison in the game, including when older questions need to be reused. Points and elimination, 3/5/7/10-round games and replay settings remain available. This setting is separate from other games' question packs and from Bank's card-only higher/lower predictions.

**Marble Race** has a **Host game** entry on the home shelf and is selectable by the host or captain from the shared party-lobby picker. Players join with the ordinary room code or QR link, choose one of 24 marbles, then watch gravity do the rest: since 6 December 2026 there are no race buttons, and a compact yellow-and-purple course decides the order. Since 7 December 2026 the host or captain chooses Switchback Circuit, Whirlpool Coil, Cascade Forks or Random (the default) in the Marble lobby, and solo practice has the same choice ([the courses record](docs/MARBLE_RACE_COURSES_2026-12-07.md)). The TV shows the whole course in one view; each phone follows its own marble. [Gravity redesign](docs/MARBLE_RACE_GRAVITY_REDESIGN_2026-12-06.md) Two to 24 people can race in one heat, with starting spots shuffled and two launch levels sharing one track for larger fields. Additional room members can watch. Returning to the lobby keeps the same room and phone sessions. **Solo practice** remains a secondary choice at `/marble-preview/`; its grid includes three other marbles. Marble heats have their own results and do not currently award Game Night playlist stars. [Switchback Circuit rules](docs/GAME_EXPANSION_ROADMAP_2026.md#marble-race--switchback-circuit-playtest)

Marble has its own square illustrated tile in the home shelf/grid, Grandstander
lettering and teal/cream/mint/orange identity. Practice and rooms use the written gravity-race guide.
The older film describes boosts and jumps and stays off the player screens. [Artwork and film sources](docs/MARBLE_RACE_ART_AND_FILM.md)

## Start here for Codex, Claude Code and contributors

Read [the game specification and ordered roadmap](docs/GAME_BUILD_GUIDE.md) for how Jambaloop works, the next work to take on and the requirements to verify. [AGENTS.md](AGENTS.md) gives the contributor workflow; [CLAUDE.md](CLAUDE.md) preserves earlier implementation decisions. The dated notes below are history, not a competing priority list. Check the exact target branch and deployed build before calling a feature live.

## Current priority: maintenance before new games

- Keep the [Hot Potato eligibility tests](test/potato-eligible-entrants-http.test.js) green when changing reconnects or Game Night scoring.
- Check that away racers can reclaim a pick during the two-minute grace period and that freeing a pick works on crowded grids. Entrants are locked at launch.
- Run a real Fire Stick and phone playtest with 4–6 people, including reconnect and rematch. Report the exact build and device; browser emulation is not a substitute. Use [the test-night checklist](docs/TEST_NIGHT_CHECKLIST_2026-12-13.md).
- Invited testers report problems with **Report a problem** (phone home, How to play, room safety and the Help page). Each report is one scrubbed line in the server log: on Render, Logs → search `[tester-feedback]`, and copy them out after each test night. See [the record](docs/TESTER_FEEDBACK_2026-12-13.md).
- Keep new modes parked. Recheck [shared-track starts](docs/MARBLE_RACE_24_2026-12-18.md) after any launcher or physics change.

## Development roadmap and coding handoff

For the current project decision, see [the full Jambaloop catalogue audit and handoff checklist](docs/JAMBALOOP_HANDOFF_AUDIT_2026-12-11.md). It separates known bugs, playtests and future ideas, and sets the gate for returning to Hardwood Dynasty.

For gameplay changes, read [the game-specific rules and regression checks](docs/GAME_BUILD_GUIDE.md#game-specific-rules-to-preserve) for the game you are touching. They spell out what not to break and what to test before calling a fix done.

For marble art, follow [the 3D marble design rules](docs/GAME_BUILD_GUIDE.md#marble-race-3d-marble-design-rules): one shared track, three lightweight visual proofs first, and no changes to how the marbles race.

**1 December, next game design and audio priorities:** the [updated roadmap](docs/GAME_EXPANSION_ROADMAP_2026.md#creator-planning-update--1-december-2026) records the creator's co-operative device-puzzle idea as the first detailed **Escape Together** mission, provisionally **Signal Panic**, with distinct phone clues and a 2D prototype first. The [Relic Riot character and artwork brief](docs/RELIC_RIOT_CHARACTERS_AND_ART_ROADMAP_2026-12-01.md) builds on the four existing heroes with a proposed picker, clearer cards and consistent expression/action states. Both are planning work; no new tile or rules change is implied. The [audio priority record](docs/AUDIO_PRIORITY_PLAN_2026-12-01E.md) separates the renewed allowance-spending instruction, actual access checks and prepared recordings from any audio that is genuinely saved and shipped.

**1 December, party depth and recovery:** [Batch D](docs/PARTY_DEPTH_AND_RECOVERY_RELEASE_2026-12-01D.md) adds 187 original items: Floor Time reaches 200 scenes in each edition, and Fork in the Tracks reaches 400 cards in each edition. It also fixes Bloodmoon private night actions missing from the encrypted recovery copy, with later-phase restart and suspended-phone checks. Content dates distinguish these creative additions from the unchanged whole-library fact-check. The pull request records CI, merge and the verified live deployment separately.

**Content depth and game review, 30 November:** [Family and After Hours expansion](docs/CONTENT_DEPTH_REVIEW_2026-11-30.md) adds original prompts, everyday two-sided debates and independently checked puzzle structures, with a sourced trivia batch focused on thin difficulty/format combinations. The review records exact bank counts, fixes for stale card submissions and exhausted prompt histories, and the distinction between a content-update date and a complete fact-check. [Reproduce the inventory](scripts/content-inventory.mjs) with `node scripts/content-inventory.mjs`. Release evidence is recorded in the pull request; a branch change alone is not a live deployment.

**Current release candidate, 30 November:** [Card tables and gameplay improvements](docs/CARD_TABLES_GAMEPLAY_RELEASE_2026-11-30.md) implements **Relic Riot, 2–4 players**, and **Colour Circuit, 2–8 players**. Public seats, health or card counts and played effects appear on the TV; each phone receives only its own hand. Both use the existing room, rematch, Game Night and sealed-recovery flows. Their [updated implementation roadmap](docs/ORIGINAL_CARD_GAMES_ROADMAP_2026-11-29.md), [Relic Riot rules](docs/RELIC_RIOT_RULES_2026-11-30.md), [Colour Circuit rules](docs/COLOUR_CIRCUIT_RULES_2026-11-30.md) and [gameplay balance review](docs/GAMEPLAY_BALANCE_REVIEW_2026-11-30.md) distinguish implemented safeguards, automated evidence and remaining human playtests. Full release checks, merge and live deployment remain separate milestones. Amazon contact details and submission work are intentionally deferred until the creator is home.

**Earlier 30 November batch:** [Game Night settings and recap](docs/GAME_NIGHT_SETTINGS_AND_RECAP_2026-11-30.md) — independently configured playlist entries, pace choices and a recap for every room member. Release checks also fixed long-answer layouts on short phones and an early-timer race in So Close/Way Off reveal notifications. The pull request records exact-head CI, merge and live deployment evidence.

**29 November improvement batch:** [Replayability and show presentation](docs/REPLAYABILITY_AND_SHOW_POLISH_2026-11-29.md) — targeted Easy estimation/ordering content, Bank's public current-turn card trail, and optional Punchline Party spotlights/results. The record distinguishes implementation and verification from subsequent Game Night, Marble Race and spectator-participation work.

**29 November playtest follow-up:** [Timer controls, strict difficulty bands, detailed So Close results, guide-picture recovery and phone installation](docs/PLAYTEST_CONTROLS_AND_PRESENTATION_2026-11-29.md). So Close/Way Off quick starts now use Easy with no timer. The update also adds the skippable Rookie Quest opening and [official Fire TV Appstore preparation](docs/FIRE_TV_APPSTORE_PREPARATION_2026-11-29.md). Verify the merged and live commits separately before announcing availability.

**29 November accessibility update:** [Easier More or Less, normal Marble Host entry and screen transitions](docs/GAME_ACCESSIBILITY_UPDATE_2026-11-29.md), including source review, verification and the next playtest feedback. Check the PR and deployment status before calling branch changes live.

**28 November continuation review:** [Current branch, fixes, verification and next work](docs/CODEX_CONTINUATION_REVIEW_2026-11-28.md). This review combines the latest Marble Race work with the separate games-night launch fixes. The older snapshots below describe earlier releases.

**November 25 snapshot** — 19 playable game modes (historical status: [docs/STATUS_2026-11-25.md](docs/STATUS_2026-11-25.md)). **Planned concepts are not live features.** Jambaloop's current core is a big-screen host with player phones, guest room codes and server-authoritative gameplay.

For the next coding session, read [**CLAUDE.md**](CLAUDE.md) and the [dated Claude Code handoff](docs/CLAUDE_CODE_HANDOFF_2026-11-24.md) first, then consult the [game expansion roadmap](docs/GAME_EXPANSION_ROADMAP_2026.md) and the latest GitHub issues, branches, tests and Render deployment. The handoff is a snapshot; verify `main` against the deployed version before changing code.

**Next priorities:** fix reproducible multiplayer bugs; rooms now survive a deploy when `ROOM_SEAL_KEY` is set ([#41](https://github.com/LCBlakey24-alt/jambaloop/issues/41), [how it works](docs/ROOM_HANDOVER_2026-11-29.md)); deepen Hot Potato and Spot the Bluff ([#40](https://github.com/LCBlakey24-alt/jambaloop/issues/40)); keep increasing original prompts and source-reviewed trivia with no-repeat coverage; then prototype distinctly different games in isolated PRs.

**Design-only concept:** [Secret Suspects — true anonymous personal secrets](https://github.com/LCBlakey24-alt/jambaloop/issues/42). Bloodmoon is implemented; its current private-night rules are documented in [the Bloodmoon brief](docs/BLOODMOON_COUNCIL_DESIGN.md).

**Bank integration, 29 November 2026:** [Bank — the creator's original Higher or Lower/Joker card game](docs/BANK_CARD_GAME_DESIGN.md) is implemented on this branch for **2–12 individual players** (from 19 December 2026, 13–30 players play as six crews that share a seat and pass the call after every card decision, under the same rules: [big groups record](docs/BIG_GROUPS_CARD_TABLES_2026-12-19.md)), with its own vault artwork, exact card faces, TV stage and one-screen phone controls. **It is purely a card game: no questions or trivia.** The host chooses a target of 20/30/40 and one or two Jokers (initial defaults 20/2). A zero-point starter may be replaced once. Each correct prediction earns one run point; Bank saves the whole run and ends the turn. The final Bank opportunity is at saved bank + run = target minus five; reaching the target wins immediately. Wrong predictions and pairs lose only the run; a Joker wipes both run and bank. An opening Joker may be replaced before its penalty. The server privately shuffles a fresh complete deck every turn. Existing room authentication, sealed recovery, rematches and Game Night are used. A disconnected turn can be ended explicitly by the TV host after the presence grace, with its point-loss consequence shown first. [Integration and verification record](docs/BANK_INTEGRATION_2026-11-29.md) · [Portable local review](prototypes/bank/bank-review.html). Implementation on a branch is not a claim of live deployment; verify the release record and Render commit.

**Deployment warning:** the Render service was configured to auto-deploy `main` on commit (see [the historical status note](docs/STATUS_2026-11-25.md)); treat any merge as a possible restart until the current service configuration is checked. The game server stores rooms, votes and scores in process memory, so a live deployment can interrupt an active session and lose its room state. Finish game sessions before merging where possible and verify the exact Render commit has reached **Live** before announcing release.

### Sound on the TV, and voices switched off

**The owner's direction, 23 December 2026:** sound effects and music in every game, and no voice-overs or explanation videos.

- **What every moment sounds like** is one table, `public/sound-plan.js`: each game's sounds for being picked, starting, a question, locking in, the build-up, right, wrong, points, somebody out, the results and so on, with a written reason where a game has no such moment. `public/everyday-sounds.js` works out which moment it is, `public/game-motifs.js` makes the short tunes in each game's own notes, and `public/sfx.js` plays the recordings and the music. `test/sound-table.test.js` fails if an open game has a silent moment.
- **Hear it:** `SITE=http://127.0.0.1:PORT node scripts/sound-check-browser.mjs classic` plays a real game and lists every sound the TV starts and every audio file it asks for.
- **Voices** (the presenters, the spoken questions, the commentary and the device's own voice) are off at one switch, `voicesOn` in `public/voices.js`. While it is false nothing plays, downloads or waits for a voice, and no screen offers one. Setting it to true brings them back.
- **How to play** is written steps on every screen. The films, the guide shows and the welcome film are not used. Their files, scripts and recording lists are all still in the repository (`public/videos`, `public/audio`, `public/game-film.js`, `public/welcome-show.js`); reverting the commit "How to play is written steps" brings them back.

The [narration and two-presenter roadmap](docs/FULL_MATCH_NARRATION_AND_DUO_ROADMAP.md) ([Issue #61](https://github.com/LCBlakey24-alt/jambaloop/issues/61)) and the sections below about Max and Poppy describe those recordings as they were, and as they would be with the switch on.

### Future feature — optional player profiles and lifetime game stats

[Player profiles and statistics](docs/PLAYER_PROFILES_AND_STATS_ROADMAP.md) ([Issue #59](https://github.com/LCBlakey24-alt/jambaloop/issues/59)) are planned for a later phase, **not currently available**. If players choose to create accounts, they could see games completed, individual and team wins, per-game historic win rates with their match count, achievements and optional history across game nights. The current room already has an account-free recap, described below. A player could choose to show a small **opt-in** “form guide” on the TV before a game; this would be labelled **historical results, not a guaranteed chance to win**. Guests must always be able to join and play without an account. Private-by-default profiles, account deletion, age-appropriate design, secure identity and persistent storage all require review before implementation. Reliability and phone-controller improvements remain the current priority.

### Next-wave design portfolio — planned only

The [detailed game concepts and implementation priorities](docs/GAME_CONCEPTS_NEXT_WAVE_2026-11-24.md) describe **Question Vault** (limited yes/no cooperative deduction, [#49](https://github.com/LCBlakey24-alt/jambaloop/issues/49)), **Mystery Market** (fictional sealed bids, [#48](https://github.com/LCBlakey24-alt/jambaloop/issues/48)), a full **Sketch Relay** turn loop, and additional traditional card / visual-memory / original sound options. The document includes proposed scoring, TV-versus-phone contracts, content and testing gates. **None of these new games is live.**

Relic Riot and Colour Circuit have moved from this planned portfolio into the **30 November release candidate** described above. Their next design work is human testing of learning time, pacing, hero balance and replay appeal; further player-count expansions remain future work.

Priority stays with [single-screen mobile controls #45](https://github.com/LCBlakey24-alt/jambaloop/issues/45), [room recovery #41](https://github.com/LCBlakey24-alt/jambaloop/issues/41) and [existing social-game depth #40](https://github.com/LCBlakey24-alt/jambaloop/issues/40). Build one distinct prototype at a time; reusable modes and content packs should not automatically become additional tiles.


## Play at home

For your first group session, [print the five-game playtest checklist](docs/GAME_NIGHT_PLAYTEST.md).

1. Install Node.js 22 on a laptop. Run `npm ci` and then `npm start` from this folder.
2. Open http://localhost:3000 on the laptop. Show it on the TV with HDMI or screen mirroring. A compatible TV browser can also open the laptop’s local network address.
3. Connect the laptop and phones to the same network. Host a game and have players scan the room’s QR code. Players can also enter the six-digit code or paste the full invite link into the code box.
4. Start when everyone is in the lobby. Players answer on their phones and the host advances after each reveal. Use **Quiz scoring** to set base points, the largest possible timed bonus, and double-point rounds.

## Play on a phone

Jambaloop adapts to phones and small touch screens. The launcher and setup can use **Back** and **Next** where needed, but live question controls, party voting ballots and final results use a **single scrollable phone surface** so no answer or vote option is hidden on another page. Use **Games** or **Topics** on the mobile home screen to jump directly to those sections.

## Game styles and effects

Each game carries its film illustrations, palette and lettering into live rounds. Phones use the same identity around their controls. The images load when a game starts. Board Race and Dice Rally use a flat board and dice, and Symbol Dash one straight lane for each racer. Only Pinfall Party needs WebGL, and it has a flat lane for a browser without it. [TV screenshots](docs/previews/illustrated-stages/television.webp) · [Phone screenshots](docs/previews/illustrated-stages/phones.webp)

Loop, the little assistant, explains the chosen game on the TV's ready page and waits by How to play on phones. Loop dresses for games that suit it: a racing helmet for Symbol Dash, a pirate hat on Treasure Island, a chef's hat for Hot Potato (`public/loop-outfits.js`).

Every game has the same simple tile: its own colour, one flat symbol, its name in its own typeface and one small line. Board Race has four painted boards and Dice Rally a flat tray; each roll settles on the number drawn by the room server. Both games carry the roll result into the question screen. Reduced motion displays the settled result.

## Desktop game library and ongoing content

On TVs and laptops (at least 1000 × 600 px) the home screen opens on the **game shelf**: a flat carousel of every game. The centred game's own identity (face, colours and background) takes over the whole page, its card explains how to play, and an optional **voice guide** reads each introduction once the shelf settles (with recorded cast voices when sound is enabled). Browse with a TV remote's or keyboard's ← →, a swipe, a scroll or a click; choosing the centred card opens its setup. **Show all tiles** switches to the full gallery, twelve tiles to a page on a TV (remembered on that device). When a game starts, the TV plays a short title sting in that show's identity, and a brief "Final question" or "Final round" band before the last one (TV only, decorative, skipped for reduced motion). In the lobby, the captain's phone (or the TV) can flick between games with ‹ › and the TV lobby re-themes to each show as it arrives; full options stay under **Choose game**. The tile gallery follows the current registered catalogue plus Marble Race. Smaller laptops and landscape tablets use readable paginated tiles; the phone launcher retains four games per page.

The trivia library now has **26 named topics plus Mixed Bag**: 18 everyday subjects (including **Words & Language** and **Maths & Numbers**) and 8 **specialist packs** — **Football, NBA Basketball, NFL, NHL Ice Hockey, Formula 1, Olympics, Disney & Pixar and Superheroes** — each with at least 50 multiple-choice, 20 true/false, 5 estimate and 5 ordering questions. Specialist packs are played as a topic of their own (Classic, Knockout, Dice Rally, Showdown, Quiz Race and more) and are kept out of Mixed Bag, Spin the Wheel and Board Race so everyday games stay balanced. Everyday topics were topped up too (about 1,100 everyday questions across all formats in Mixed Bag). Pack questions use settled facts, and anything time-sensitive names its year; they are editorially reviewed but not labelled source-verified. Both new genres work with multiple choice, true/false, estimate and order formats, and have appropriate Board Race difficulty selections. The same question banks feed Classic Quiz, Wheel, Board Race, Dice Rally, Knockout, Team Showdown, Hot Potato and Quiz Race.

Content grows with major development releases: earlier content expansion included 166 static quiz questions across the four formats, 227 creative prompt/phrase cards, six Rare Find answer sets and 60 extra calculated Brain Ladder variants. The Party Games 2.0 update added a further **100 original family-friendly prompts/cards** (30 Punchline prompts, 30 Fill the Blank prompts and 40 phrase cards). Content expansion has automatic format and duplicate checks, but **factual answers still require independent editorial/source review before a public release**. See [Content Expansion Playbook](docs/CONTENT_EXPANSION_PLAYBOOK.md).

**Every question was read again on 23 and 24 December 2026, because many of the old references were wrong.** A quiz question is now asked only if a page we opened says so, or if the answer can be worked out, and a link is shown only when that page was checked. 249 questions were corrected and 334 added, 187 of them adapted from the Open Trivia Database under its licence. [How it was done, what was wrong and what is still unproved](docs/QUESTION_FACT_CHECK_2026-12-23.md).

The [29 November Easy replay edition](docs/EASY_REPLAY_CONTENT_REVIEW_2026-11-29.md) adds **37 estimation and 43 ordering questions** to ten selected topic/format pools. Each selected Easy pool now has at least ten playable questions, and the shared mixed Easy estimates used by So Close and Way Off increase from 40 to 77. The 80 additions have source evidence; the [24 existing questions in the affected pools](docs/EXISTING_EASY_CONTENT_REVIEW_2026-11-29.md) also received a bounded independent review. This review does not advance the whole-library fact-check date.

## Browse and present

Filter categories by group or search by name. The four new categories are **Art & Design**, **Games & Puzzles**, **Animals**, and **Space & Astronomy**. Each adds 20 questions across the four answer formats. They support up to 15 questions with mixed formats or five when you choose a single format.

On the TV, **TV focus** hides host controls while the phone captain operates the game. Select **Exit TV focus** to bring them back. The shared screen shows the question on its own for five seconds, then the answers with the countdown in the corner, then who has answered. The full leaderboard comes at the score breaks and at the end; with more than twelve players, **Full standings** lists everybody.

## Party lobby and phone display

Choose **Open party lobby** on the TV for an immediate room code and QR code. The first person to join becomes captain. On their phone, the captain can choose the game and question source, start it, advance rounds, and set up a rematch. The TV host also has controls and can transfer captaincy in the lobby. The TV shows who is connected, away, or ready. Players can tap **I’m ready** as a signal to the captain. The host or captain can still start as soon as the minimum number of players is connected. Refresh, open the join link again, or use **Resume a room** on the same browser to return with your name, avatar, and locked answers. Late arrivals can scan **Room** on the TV during a game and will be added when the next lobby opens.

## Leaderboard checkpoints

In quiz setup, choose **Leaderboard reveal** to show scores after **Every question**, **Every 3 questions**, **Every 5 questions**, or **Final scores only**. New quizzes in the browser start with every three questions. The answer reveal still tells players how they did. When a checkpoint is due, choose **Show leaderboard** to pause between questions.

On the shared screen, the checkpoint starts at the previous standings and reveals updated scores from the bottom of that board to the top. The rows then move to their new positions, with arrows and the number of places gained or lost. In larger rooms, scores are revealed in groups and you can page through the full standings once the animation ends. Players see their own standing on their phones. In Team Showdown the checkpoint ranks teams by score. Board Race ranks teams by spaces travelled and breaks position ties with points. Choose **Continue quiz** when the room is ready for the next question.

## Game Night playlists

**Jambaloop Cups** use separately scored preset or custom tournaments in the same room. See the [Cups guide](docs/JAMBALOOP_CUPS.md) for rules and branch scope.

Choose **Build a playlist** in the lobby to line up the games that follow the current one. Add games yourself or choose **Quick mix**, **Variety mix** or **Full lineup**. Choose **Settings** beside a queued game to retain its own difficulty, rounds, timers, team choices and supported rules. Duplicate games can have different choices. **Add current game with these settings** also keeps its saved quiz privately. Save the playlist when you have finished editing. Presets use the current group size and default team sizes; each edited entry uses its actual configured capacity. You can also plan before anyone joins.

The host and captain can reorder or skip upcoming games. **Pace for queued games** can use each game's timers, remove optional timers with **No rush**, or apply the documented **Brisk** timings. Saved choices remain available when switching back. Chosen turn clocks and Hot Potato's catch timer stay as set. Select **Load next game** from results to open the next lobby with the same room code, players and avatars. Each game starts with fresh raw scores. The games-night table awards three, two or one stars for podium places, so differently scaled raw scores are not added together; tied places share the same stars.

**View recap** shows everyone in the room, accumulated stars and the latest 24 completed games. Ordinary phones can open it after the final game, even with an empty playlist. Equal stars and wins share an overall place. Team victories, individual ties, cooperative games and untimed practice are labeled according to their recorded outcomes. Older rooms keep their available results without fabricated details. This recap belongs to the current room and requires no account. See [Game Night settings and recap](docs/GAME_NIGHT_SETTINGS_AND_RECAP_2026-11-30.md) for the full behavior and verification scope.

Phones show the question and the answers by default. The captain or host can change **Phone display** on the settings page. **Show question and answers** puts the question and controls on each phone. **Answer controls only** keeps the question prompt on the TV and sends the buttons, number scroller, or ordering list to the phones.

## Private questions and party games

- **Team Showdown** defaults to **Private questions** when you select the mode. Each phone receives a different question in the same round. The TV shows the shared countdown and submissions, with team scores on the chosen leaderboard schedule. The player can review only their own questions. Turn the option off to play shared questions or use a saved custom quiz.
- **Spot the Bluff** needs at least three players and supports selectable **3, 5 or 7 rounds**. A rotating player secretly receives no prompt, only a hint at the kind of answer to write ("A place", "A reason or an excuse"); the hint goes to that phone alone. Each person writes privately, then votes for another player who submitted a reply. The reveal has two beats, both timed by the server: first the vote count with the most suspected player marked, then, five seconds later, the bluffer; no name, result or score is sent before the unmasking. Each correct vote earns **100 points**; the bluffer earns **50 for every player fooled** and **100 escape points** if they submitted a reply and were not the sole top-voted player. A tie for the most votes lets the bluff escape. The final screen names the Sharpest Eye and the Best Bluffer. The family bank has 227 prompts. Hosts can switch on table talk so players explain their replies before the vote opens. In that format the TV and bluffer first see the prompt at the unmasking. Scores carry through the match and reveal a final winner. Bluff role assignments cycle before anyone repeats whenever the same players remain connected.
- **Hot Potato** needs at least two players. Play one, three or five potatoes with a shared clock for each: five minutes, or 1, 1½, 2 or 3 minutes if the host picks a shorter one. Only the holder gets a question. Answer correctly to pass it to a connected player. Skips and wrong answers give the holder a new question. Starting seats and passes favour players who have had fewer turns. The holder at zero earns a catch. Between potatoes the TV shows cumulative catches, and the host or captain starts the next timer. Fewest catches wins, including ties. The default is one five-minute potato. **How to pass** in the settings swaps the questions for **Find the symbol**: the holder's phone names a symbol above a grid of Symbol Dash's symbols (6, then 9, then 12 squares as that potato is passed), the match passes it, and a wrong tap freezes the grid for a second and a half. On the TV with Sound on, the music speeds up and rises in pitch as the time runs out, with a quickening heartbeat for the last 30 seconds.
- **Mascots** are the players’ faces. Everyone picks one of 60 original drawn mascots when they join (swipe the row, or press **All** for five pages of large faces), or takes the free one already chosen. If two people want the same mascot the later one gets the next free one, and mascots only repeat once all 60 are in use. A repeat stands in front of another colour (five colours), so a full room of 300 has 300 different faces; from 31 people the TV's waiting page shows faces alone, sized to fit. The phone remembers the last pick. No photos are taken, sent or stored. The list is `public/mascots.js`; seating is `mascot-room.js`.

## Family games and the dice tower

- **Punchline Party** needs at least three players. Write a short reply to a funny prompt and vote for another player's anonymous entry. Choose 3, 5 or 7 rounds; **every valid submitted entry** appears on the ballot, and players cannot vote for their own. Votes are worth **100 points normally and 200 points in the final round**. The host or captain can choose **Use TV spotlights** during writing or voting, giving each anonymous line its own TV moment while phones keep the full ballot. **Show all entries** returns to the gallery while keeping staged results. Reveal each result or **Skip to all results**; authors and votes are released at each step, with scores applied once all results are public. All tied favourites share recognition. The gallery and instant-results flow remains the default.
- **Fill the Blank** needs at least three players. Choose a phrase from your private six-card hand to complete the sentence. You can **refresh your six-card hand once per round before locking in**. Choose 3, 5 or 7 rounds; all valid entries appear on the anonymous ballot, with **100-point votes normally and 200-point votes in the final round**. Other players and the host cannot see your private hand.
- **Fork in the Tracks** needs at least three players. Every player becomes Trolley Driver once. Each round deals the remaining players into two balanced teams, and the TV shows who is on which track first, with 30 seconds to move seats. Build a sentence together by choosing a place to save, sabotaging the other track with a complication and finishing your own story with a final defence. At each step a team votes on three prompts, or a player taps **Write your own** and types one for the team to vote on; only that team sees it until it is on the track. The TV then shows one new prompt at a time, and each phone says what its player should be doing. The Driver hits one track. Everyone on the spared track earns a point that carries over when teams change.
- **Board Race** rolls a die on the TV. On their turn, an active teammate taps **Roll the dice**, or the TV host can roll for them. The die tumbles and settles before the pawn advances by the face value, stopping at the finish if fewer spaces remain. The face value is the base score and the difficulty level from 1 to 6. The landing tile chooses the genre. Timed rounds can add a speed bonus worth up to 25%, 50%, or 100% of the roll. Players on other teams can predict whether the roll will be high or low for fun.

## Create your own quizzes

Open **My quizzes** to write and save quizzes with any of the four answer types. Each quiz can have up to 40 questions. Saved quizzes are stored in the browser where you authored them. Use **Export** and **Import JSON** to move a quiz to another device or back it up.

Choose **Use quiz** from the library or select it as the **Question source** for Classic Quiz, Dice Rally, Knockout, or Team Showdown. A captain can also load a saved quiz from their phone into the live lobby.

## Answering questions

Open **Practice answers** for the four quiz formats or **Try a practice round** for supported dice, wheel, puzzle and party games. Setup panels provide written rules and an optional spoken introduction; recorded audio is used only where a credited asset is bundled. Choose **Family mix · ages 8+** or **Challenge mix** for curated multiple-choice games from the standard trivia setup. These mixed-topic packs are separate options from the general question bank and saved quizzes.

- **Multiple choice and true or false** submit immediately when you tap an answer.
- **Closest number** uses the right-hand scroller, plus/minus buttons, or typed entry. Tap **Lock in number** to submit. The smallest absolute difference wins. Tied guesses all get the same base points. In Knockout, only the closest guesses keep their lives.
- **Put in order** uses the up and down buttons to reorder the list. Tap **Lock in order** to submit. The entire sequence must match to earn points.

Closest-number and put-in-order sessions offer five questions when you choose one category, or up to 15 in Mixed Bag.

## Game modes

- **Classic Quiz** has 5, 10, or 15 questions from a selected category or the Mixed Bag.
- **Spin the Wheel** has 5, 10, or 15 questions, and always enough for everyone to spin (up to 12; with more than 12 players a small crew spins together). The game names a spinner for each question, who flicks the wheel on their phone or presses Spin. The force sets how long it spins, never where it stops. If they are away, or have not spun after 20 seconds, the TV or the captain can spin for them. The topic and twist stay up for three and a half seconds before the question. The wheel uses each category once before drawing from all categories again.
- **Board Race boards (24 December 2026):** four painted boards, one for each length: Garden Dash (16 spaces), Treasure Island (24, the default), Snowy Summit (32) and Space Trek (40). Players' mascots are the pieces and hop along the road after the die stops. See [the record](docs/BOARD_RACE_BOARDS_2026-12-24.md). The lanes split at the first power-up space and rejoin at the second: Power Lane is shorter, Question Trail four spaces longer. A team chooses its lane only when its piece is standing on that corner, and a roll that would pass it stops there. Landing exactly on one of the four power-up spaces ("corners") collects its power-up for the team: 50/50 (removes two wrong answers from the live question, on that team's phones only), New Question (throws out the live question and asks a fresh one for everyone), Double Points (double on a question; must be played before the team answers) and Half Points (played on a rival, who scores half on their next question). Any teammate plays them from their phone; the TV shows what each team is holding, what is in play and who has been halved.
- **Board Race** divides players into two to eight balanced teams, or up to eight solo racers with a piece each (raised from four on 26 November 2026; other team games stay at 2–4 teams). On a team’s turn, a teammate or the host rolls the die. The pawn moves to a category tile and everyone answers. The rolled number sets each correct answer’s base points and difficulty from 1 to 6. The bank has questions for each genre, grade, and answer format. Timed questions can award an optional speed bonus. Closest-number ties receive equal points. Choose a 16-, 24-, 32-, or 40-space route and two to four pieces. With fewer players than pieces, each player gets one piece. Every numbered tile has a genre, with genres repeating on longer boards. The first team to reach the finish wins after the question is scored. At the turn limit, the team that travelled farthest wins, with team points breaking a tie. Team points are the team's average points per player across the questions. The setup estimates time from the number of spaces, pieces and expected players, the turn limit, and the timer. Once players join, the lobby estimate uses the actual headcount. The range uses the 20th and 80th percentiles of first-finish dice odds with allowances for answering and advancing.

- **Dice Rally** rolls two dice before each question. A total of 2–6 is worth ×1, 7–10 is worth ×2, and 11–12 is worth ×3. The same multiplier applies to every correct answer that round.
- **Knockout** gives each player three hearts and has no points. After each question the TV shows everyone's hearts, breaks one for each wrong or missed answer, and only then reveals who picked what. A question that would eliminate everyone spares the remaining players. There are six rounds of five questions, each harder than the last. The last survivor wins, or a closest-number decider settles survivors after question 30. Below the survivors, later eliminations place higher and players eliminated together share their place. Eliminated players can spectate and rejoin for the next game. A custom quiz starts the ladder; built-in questions follow if players remain, as the TV and phone lobby now explain.

- **Symbol Dash** is the kart race for up to thirty individual racers. Each phone names a symbol and shows 6 to 16 of them: tap the match to speed up. The wrong symbol, or running out of time, slows the kart. The TV gives each racer a straight lane; above sixteen, the eleven leaders have one each and the rest share one. The phone shows the racers next to you, moving live, and the race ends on the podium with everyone's time ([record](docs/SYMBOL_DASH_FLAT_2026-12-23.md)). It replaced Quiz Race, which asked questions, on 22 December 2026 ([record](docs/SYMBOL_DASH_ONLY_2026-12-22.md)). The mode id is still `quizrace`.
- **Same Page** asks everyone for a private creative answer and rewards players whose normalised answers match.
- **Spotlight Wheel** rotates every player through the contestant role, selects a private expert, and scores the contestant and expert independently.
- **Brain Ladder** uses 360 calculated puzzle instances from 20 structures across five-, seven- or ten-level climbs, with two lives per player and private answers. The latest ten structures include equal sharing, clock journeys, ages, symbol chains, routes and restricted codes; generated numerical variants are counted separately from independently designed structures.
- **Top Answers** creates a genuine live poll from the room, then scores predictions from the actual vote totals rather than invented survey data.
- **Floor Time** gives each player two sixty-second speaking turns. The audience votes in private and the winning speaker earns the vote margin.
- **Rare Find** defaults to [research panel scoring](docs/RARE_FIND_PANEL.md). In the optional room-rarity game, it checks typed answers against 56 finite curated catalogues. The 15 measured-panel sets are separate and unchanged by the latest content batch. Unique accepted room-rarity answers score 200, pairs score 100 each, and groups of three or more score 50 each. Unrecognised answers enter a host-only review with an in-room audit trail before scoring. In team games the highest average score per player wins.
- **Sketch Sprint** has three, five or seven rounds for at least three players. One rotating artist sees a secret original prompt and draws on a phone; vector ink appears live on the TV while everyone else gets five private guesses. The first correct guess scores 150 points, second 100 and later correct answers 75; the artist earns 50 if anyone recognises the drawing. Rounds last up to 90 seconds, with 452 drawable prompts: 212 individually authored drawings and 240 animal/action combinations, with no copyrighted picture assets. See the [British ElevenLabs narrator pack](docs/ELEVENLABS_BRITISH_NARRATOR_PACK.md) for the 15 remaining optional MP3 recordings. Three existing recordings remain available and other introductions continue to use browser-based British speech when supported.

- **Catch Up** *(22nd game — added 26 November 2026; not yet playtested with a real group)*: 2 to 30 players in two sides. One side has 60 seconds to answer as many questions as it can; the question is on the TV and anyone on the side answers on their phone, first answer counts. The other side then gets 60 seconds and fresh questions to beat that number (matching it is not enough). A wrong answer freezes the side briefly. The sides swap for a second round.
- **Way Off** *(21st game — added 26 November 2026; not yet playtested with a real group)*: 3 to 30 players. Everyone scrolls to a guess at the same number question while the TV shows every guess turning live. When the answer is revealed the guess furthest from it is out (a quarter of the room in big groups), and anyone who did not guess is out too. A fresh question follows with fewer players until one is left. If nobody guesses, nobody goes.
- **Bloodmoon** *(20th game — added 26 November 2026; not yet playtested with a real group)*: 5 to 30 players (raised from sixteen on 19 December 2026, with one more vampire for every five players above three). Every phone is dealt a secret role (Vampires, one Oracle, one Warden, Villagers); the TV never receives them. Each night everyone chooses privately on their own phone; each day the room talks and votes to banish a suspect. A tie banishes nobody. The village wins when every vampire is out; the vampires win when they match the village. Max and Poppy narrate the public moments from pre-recorded lines.
- **So Close** *(19th game — live since 25 November 2026)*: two or more players estimate real-world measurements on a phone number wheel (swipe, ▲/▼ or typed entry) and lock in. No range is shown on any screen while guessing — the server withholds it until the reveal — so guesses start at zero and each player picks a step size (1, 10, 100, 1K, 10K, 100K or 1M) for the wheel. Any whole number from zero upwards is accepted. Closest-number questions in the other quiz modes use the same rule. The four closest places score 100, 75, 50 and 25, and an exact guess scores 200 instead (22 December 2026; before that only the closest scored). Tied players share a place: each gets its full points and the places they fill are used up. There is no speed bonus. The TV slides each player's guess along a ruler one at a time, builds suspense, then runs the marker to the answer and names the winner ([the reveal since 23 December 2026](docs/SO_CLOSE_REVEAL_2026-12-23.md)); the server releases each stage, so no phone or TV can see the answer early. Questions combine the dedicated measurement bank with eligible shared estimates: 230 in Mixed Bag after the 30 November batch, excluding Christmas and specialist topics.

- **Knockout survivor ladder:** a ladder beside each question on the TV shows every player's three pixel hearts.
  - **Losing a heart:** when someone gets one wrong, their heart shatters into pixels with an 8-bit "hit" sound.
  - **Knocked out:** on their last heart, a big ✕ stamps across their mascot with a KO jingle, and they drop into the knocked-out row as everyone below moves up a rung.
  - **Phones:** each player's phone breaks their own heart with a short buzz.
  - **Sounds:** synthesised in the browser and TV-only.

- **Team Showdown** lets the host or captain choose two, three, or four balanced teams. Everyone answers on their own phone. Each round, a team earns the average of its players’ points, including misses. Highest team score wins, and players retain their individual scores.

**Not in use since 23 December 2026 (see [Sound on the TV, and voices switched off](#sound-on-the-tv-and-voices-switched-off)).** The next four paragraphs describe the recorded voices and the welcome film.

**Welcome to Jambaloop:** once a lobby-first room has players and a captain, the TV plays Max and Poppy's animated welcome. It covers what Jambaloop is, how the TV and phones work together, how to join, the captain's job, how answering works and the range of games. Each line has its own scene (`public/welcome-show.js`) and caption. It plays once per room and can be replayed from the lobby.
- **Captain skip:** the captain can tap **Skip intro** on their phone, and the hosts sign off with a random quip ("Looks like this lot already know what they're doing!").
- **Welcome back:** a phone that has seen the welcome or played a game remembers it. If everyone connected has been before, the hosts say "Welcome back!" and the captain chooses **Play the intro** or **Skip, let's play**.
- **Browsing:** the welcome steps aside as soon as the captain starts browsing.

**Double Act intros (Max & Poppy):** every game has a short, original two-host intro in `public/duo-scripts.js`, and all of them are **recorded**, along with the welcome, the welcome-back exchange and the skip quips (24 takes in `public/audio/duo/`).
- **Voices:** ElevenLabs Dialogue (`eleven_v3`) with mood tags such as `[excited]`, `[whispers]` and `[laughs]`, so each exchange is one natural take. Max is "Mark Munroe" and Poppy is "Vicky Cowan"; both are original characters, not impersonations.
- **Subtitles:** off until somebody turns them on. The **Subtitles** button is on the TV's lobby bar, under Room tools during play and in the home help. One choice covers host lines, how-to films and the trailer, and the screen remembers it ([record](docs/SUBTITLES_OFF_BY_DEFAULT_2026-12-22.md)). They follow each line's recorded timing (`public/duo-recordings.js`) and never show the mood tags.
- **Fallback:** if a recording can't play, the device reads the line as one British male presenter. If no voice can be heard, the words are shown whatever the setting.
- **Tools:** `scripts/generate-duo-voices.mjs` records (it skips existing takes and checks the month's characters first), and `scripts/check-duo-voices.mjs` transcribes every take and compares it with the script.

**Host reactions (Sound on):** during quiz rounds Max or Poppy drops in one short recorded line on the TV: nobody right, everybody right, only one right, a three-in-a-row streak, no answers, a knockout, the halfway point and the final question. The rules live in `reactionFor()` (`public/show-moments.js`). Lines never name players, never overlap another line, and rotate through variants.

**Guest commentators:** Max and Poppy hand two games over to original guest characters (not impressions of real commentators).
- **Knockout:** Baz and Clive call it from ringside as two-man exchanges ("And they're DOWN! That is a knockout!" / "Stay down, son. It's over.").
- **Symbol Dash:** Vince calls it from the commentary box: the start, lead changes, close battles and the chequered flag.
- Scripts are `knockoutReactions` and `raceCalls` in `public/duo-scripts.js`.

**Symbol Dash power-ups and karts:** see [the race additions](#symbol-dash-additions-27-november-2026-updated-22-december-2026) for the current Boost, Shove and Shield rules. The server decides charges, range and timing. Phones show who is in range and what is left, and the victim's phone shakes and names who hit them. Vince calls every hit and boost.

**Screens and movement:**
- The landing shelf and host lobby use static backdrops. Remote navigation changes the selected game and its palette. The shelf holds its selection while idle.
- **Transitions:** panels slide and fade in, the header drops in and dialogs rise.
- **Symbol Dash:** every power-up shows in the racer's own lane: a boost has a long flame, a shield a bubble, and a slowed kart fades.

**Game stings:** each game has its own short musical sting on its title card (`public/audio/sfx/sting-<game>.mp3`), written in that game's style.

**TV sound (on from the first press since 22 December 2026, phones silent):** original ElevenLabs sound effects (`public/audio/sfx/`: drum-roll, reveal sting, correct chime, lock-in pop, whoosh, wheel, boxing bell, sizzle, fanfare, cheer) and two original instrumental themes (`public/audio/music/`: a looping lobby theme that dips under the hosts, and a winners' theme). The **Sound** button turns them off for the visit. Generated with `scripts/generate-sfx.mjs`; made on a paid ElevenLabs plan.

**Lobby first:** **Host game night** puts a lobby on the TV before any game is chosen. Everyone joins, then the captain swipes a carousel of game tiles on their phone. The TV's shelf glides in step and takes on each game's look, and other phones show what's being browsed. **Play** chooses the game, and the TV introduces it out loud. **Browse all games** reopens the carousel from any lobby.

**Show artwork.** Tiles, lobby cards and room badges use each game's flat symbol, colours and lettering (`scripts/build-tile-covers.mjs`). During play the TV frames the stage with film artwork. Phones share one compact illustration between their header, panel and buttons. The original vector sets in `public/scenes/` remain available as fallbacks. [Artwork and sources](docs/BRANDING_ASSETS.md#shared-live-game-sets).

**Show moments (quiz rounds):**
- **Lock-ins:** each player's face stamps onto the TV as they lock in; it never shows what they chose.
- **Reveal:** a short drum-roll, then the wrong answers drop out one by one before the right answer flares. Phones hold their verdict for the same beat, and right/wrong badges then flip onto the stamps.
- **Scoreboard:** each player's gain pops beside their new total, and streaks of three or more earn a 🔥.
- **Last five seconds:** the clock beats like a heart, with a red glow at the screen edges. With sound on, the TV ticks.
- **Reduced motion:** everything shows its final state at once.

For quiz modes, the TV counts up from last place to first. Larger rooms see several scores at a time until the podium. **Skip to full results** opens the full standings immediately. With reduced motion enabled, the app shows results immediately. Awards include the fastest and slowest submitted answers, most correct and incorrect answers, best streak, and correct answers after a miss.

After a quiz game, **Review questions** shows the answers and each player’s results. Phones get a personal scorecard with rounds won, best streak, and final rank. With **Answer controls only**, the TV retains the full prompts in the review.

After the final leaderboard, choose **Play again, same settings**, **New settings** or **Back to lobby**. All three keep the room code and everybody in it. You can switch modes, categories, formats, and styles between games. Rematches use unseen questions whenever available. The host or captain can **Pause timer** in timed trivia or Hot Potato. The remaining time stays on screen, locked answers are kept, and speed bonuses use active play time. The host can switch sound cues on from the game screen. Turn on **Auto-reveal answers** during setup to reveal the answer once eligible players have submitted. The room gives temporarily disconnected phones a short grace period before advancing without them. The host can still reveal manually. The TV shows live submission progress and a vote breakdown after each reveal.

Keep the server running for the whole game. Rooms are stored in memory. If the join QR uses the wrong network address, set `PUBLIC_URL` to one all devices can reach. For example, `PUBLIC_URL=http://192.168.1.20:3000 npm start` on macOS or Linux.

## Large groups

The server pushes live updates and batches lobby and answer counts. The host can expand the full individual leaderboard. Players see the top ten and their own rank. Use a wired connection for the host computer if possible and test guest devices on the venue network. Guest Wi-Fi that isolates devices may require a shared hosted address instead of the laptop’s local address.


## Scoring and verification

Set base points, a maximum time bonus, and a double-points schedule for Classic Quiz, Spin the Wheel, Dice Rally, Knockout, and Team Showdown. The bonus decreases linearly as the timer runs down. Closest-number questions award equal base points to tied guesses. Double points multiply the base and its bonus. In Dice Rally, the roll multiplier also applies.

Run `npm test` to verify room sizes, reconnect behavior, mascots and live streams, playlists and normalized standings, scoring, awards, readiness, pause and replay, newer game-show rules, Board Race difficulty, and dice-tower clearances. The reconnect test waits for the server’s actual grace period. Automated passes are not a substitute for a real multi-phone group playtest; see `docs/RELEASE_READINESS_2026-11-23.md` for the current evidence and blockers.

### Jambaloop as an app on your phone (28 November 2026)

No app store: phones install Jambaloop straight from the browser, and it then opens full screen from its own home-screen icon, like any other app.
- **Android (Chrome, Edge, Samsung Internet):** tap **Install Jambaloop** on the phone's home screen, or the browser's ⋮ menu → **Install app** (some versions say **Add to Home screen**).
- **iPhone and iPad:** in Safari, tap the Share button, then **Add to Home Screen**. The phone's home screen shows these steps.
- The app is the website, so it never needs updating: new games appear by themselves. A QR code from the TV still opens the browser for guests who have not installed it.
- Files: `public/manifest.webmanifest` (name, icons, colours), `public/app-icons/` (cut from the supplied logo), `public/sw.js` (shows `public/offline.html` when there is no internet; games and the room API never come from a cache), `public/install-app.js` (the install button). The TV is never offered it: the Fire TV has its own app.
- **Updates:** game files are never cached by the app. A phone left open across a redeploy notices the new server build (`X-Jambaloop-Build` on room API replies, `public/app-build.js`) and reloads once, at most once per build and three times per tab, then rejoins its room if it still exists. Offline, the room strip and `offline.html` say that games are live and need a connection.
- Checked in Chrome: no installability errors, the button asks the browser, the offline page shows, the TV gets nothing, and an update reloads a phone a bounded number of times and keeps its room. Not yet installed on a real phone.

### Playing on a TV stick (28 November 2026)

- A Fire TV Stick's browser (Silk) reports a small 960×540 page and a remote instead of a mouse, so the site used to take it for a phone. It is now recognised as the TV: by name (Fire TV models report an `AFT…` code, and common smart-TV browsers are recognised too), by having no touchscreen, or by choice.
- On a recognised TV the page is laid out at 1280 wide, the size every TV screen is designed and tested at, and the browser scales it to the screen. Hosting goes straight to the TV lobby, with no "made for a TV" prompt.
- If a TV is not recognised, open `jambaloop-family-test.onrender.com/?tv` once on it (or press **On a TV?** beside "No downloads" on the home page and choose **This is our TV**). The choice is remembered on that device; `?auto` clears it. The same page shows what the device reports.
- Phones that try to host still see the prompt, now with **This screen is our TV: host here**. On a touchscreen that choice lasts for that visit only, and opening a join link on a touchscreen is always the phone view.
- Not yet tested on a real Fire TV Stick: the exact browser identity Silk sends there is not documented by Amazon.
- Home tiles: the game type and player count are on a solid strip under the artwork, no longer printed over it; on narrow tiles "1+ players" shortens to "1+".

### Symbol Dash additions (27 November 2026, updated 22 December 2026)

- **Three race lengths**: short, medium and long. The 3D circuits behind them were removed on 23 December 2026.
- **Symbols** (the only race since 22 December 2026): each phone shows a target and a grid of 6, 9, 12 or 16 different symbols, numbers or letters. Mixed grows from 6 to 16 through the race. Tap the match and the kart speeds up, more for a quick tap, and the grid reshuffles at once. The wrong square slows it, and so does four seconds of doing nothing. The host can change the timer or turn it off. Above the grid the phone shows the racers next to you; the TV shows every lane. Which square is right is never sent to a phone, and no grid is sent to the TV.
- **League** (a setup option): three races, short then medium then long. Every place scores (10, 8, 6, 5, 4, 3, 2, then 1), the table is shown on the TV between races, and the most points wins; level on points, the better result in the latest race is ahead. Shoves, boosts and the shield are topped up for every race.
- **Shove** (three per race): the kart lunges at the nearest rival alongside, who spins and slows. Tapped with nobody alongside, it is wasted and does not come back until the next race.
- **Boost** (two per race, up to three in hand): tap it before your next symbol. A match is worth double speed; a wrong symbol, a pass or a timeout wastes it.
- **On fire**: fifteen matches in a row and flames pour out of the back of the kart on the TV until the run ends.
- **Shield** (one per race): blocks shoves for six seconds; the attacker's shove is still spent.
- **Turbo**: ten matches in a row earn one more boost.
- **Slipstream**: a car tucked 0.4–3 track units behind a rival runs 12% faster.
- **Final sprint**: over the last 15% of the track a match's speed boost is worth half as much again.
- The TV standings show a shield, a fresh turbo and a slipstream beside each name; Vince calls a shove, a wasted shove, a boost, a blocked shove, a turbo, a kart on fire and the final sprint.
- Not playtested with people; the numbers are provisional.

### Fork in the Tracks decks

Family and the optional After Hours (18+) edition each use three separate banks of 800 sentence tiles in `fork-sentence-cards.js`. Each bank combines 20 subjects with 40 clauses. The dealer varies both parts when enough choices remain. Scenes and existing saved rounds keep their original edition. A restored noun-phrase round switches to the sentence format when the next Driver takes over.

### After Hours (27 November 2026)

After Hours is available for Fork in the Tracks, Punchline Party, Fill the Blank, Spot the Bluff, Same Page, Floor Time and Don't Look! The host switches on "After Hours · adults only (18+)" in the game's settings; the lobby and every screen during play show an 18+ tag, and the TV keeps a small AFTER HOURS 18+ badge in its corner while its top bar is out of view (Fork in the Tracks labels its own heading). As of the 30 November content batch, `after-hours.js` assembles 180 punchline set-ups, 170 blanks, 226 answer cards, 172 bluff prompts, 160 Same Page prompts and 62 Floor Time scenarios; `fork-after-dark.js` assembles 124 cards each side and 15 scenes. A room uses either the family set or the After Hours set, never both. `scripts/after-hours-browser.mjs` checks the labels on the TV and phones for every After Hours game.

**After Hours round and Don't Look! (12 December 2026).** A sharper, cruder, darker batch for every After Hours deck, inside the unchanged house rules, and an adults-only word list for **Don't Look!**, which becomes the seventh After Hours game (`dontlook` in `afterHoursModes`; words in `dont-look-after-hours.js`). The assembled After Hours banks are now 369 punchline set-ups, 357 blanks, 524 answer cards, 371 bluff prompts, 343 Same Page prompts, 224 Floor Time scenes, 298 helpful and 267 nuisance Fork cards, and 210 Don't Look! words. Counts, tone brief and the house-rules review: [docs/AFTER_HOURS_ROUND_2026-12-12.md](docs/AFTER_HOURS_ROUND_2026-12-12.md).

**After Hours for the whole night (28 November 2026).** On the game carousel, before any game is picked, the TV or the captain can switch on **After Hours 18+** for the night. Every game with grown-up prompts (the six above) then starts in After Hours when it is chosen, from the carousel, the playlist or Play again, and the carousel says so under the centred game. Quizzes, Bloodmoon and every other game play exactly as normal ("No After Hours version · plays as normal"). It is off unless switched on, other phones only see that it is on, and a game's own setup form can still turn it off for that game. Server: `POST /api/rooms/:code/after-hours` and `withAfterHoursNight` in `server.js`; tests: `test/after-hours-night.test.js`, `scripts/after-hours-night-browser.mjs`.

### Open games polish (24 December 2026)

Board Race's TV page fits at every board size and with long names, links to an answer's source keep their thumb size on
small phones, and Grid Gambit's heading and Hot Potato's How to play were tidied. See
[the record](docs/OPEN_GAMES_POLISH_2026-12-24.md). Not live until merged and deployed.

A second round played every open game with very long names. Hot Potato's potato no longer covers a face, a name or the
clock at any group size, Way Off's winner card shows the whole name, and Spotlight and Board Race keep words whole. See
[the round 2 record](docs/OPEN_GAMES_POLISH_2_2026-12-24.md). Not live until merged and deployed.

### Phones fit the space the browser leaves (23 December 2026)

A phone page is never taller than what can be seen beside the browser's own bars. `public/phone-size.js` takes the smallest of three measurements: the screen with every bar showing (`100svh`), the window and the visible part. Some iPhone browsers report too much height while the address bar is showing, or leave the page pushed down after typing, so no single number is trusted. The result is `--phone-height`, `--phone-top` and `--phone-below` in CSS: any phone page or pop-up drawn at full height must use them, not `100vh` or `100dvh`. `scripts/phone-bars-browser.mjs` plays from the first page to the results in a browser that reports the wrong height, and fails if any button is under the bar. If a real phone still gets it wrong, open the site with `?device` on it: "Room for the page" shows what that phone reports.

### Mascots as avatars (23 December 2026)

A player's mascot (or their initial, if the picture cannot load) appears beside their name in every game. Views look a player up in the room's roster through `public/player-face.js`. Mascots replaced the optional selfies of 27 November 2026.
