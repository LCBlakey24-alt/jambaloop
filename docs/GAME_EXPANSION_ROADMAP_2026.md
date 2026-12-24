# Jambaloop — Game Expansion Planning Roadmap
**Original planning:** 24 November 2026. **Latest creator planning update:** 13 December 2026 (owner requests, briefs only). **Latest implementation addendum:** 30 November 2026.
**Repository:** LCBlakey24-alt/jambaloop
**Scope:** original design proposals with dated implementation addenda. Proposed entries do not imply implementation or publication; current source and the relevant release record take precedence.

## Owner requests — 13 December 2026

**Status for every item below: brief written for owner approval. Not approved for build. Not built.** *Exception: The Night Broker (row 2) was approved and built on branch `claude/the-offer` on 13 December 2026; see its row.* No engine, tile, `released-games.js` entry, art or audio exists. The owner asked for a bowling game, a deal-style game, a coin-pusher game and a wrestling stat-card game (taking the catalogue from 31 to 35 games), plus rule-based computer players for solo play. Building happens **one game at a time, after the physical test night** ([checklist](TEST_NIGHT_CHECKLIST_2026-12-13.md)), in the owner's order: Bowling, The Night Broker, Tumble Tray, Turnbuckle Tussle. All four borrow a genre mechanic only; their names were settled on 13 December 2026 after a name-clearance check (Pinfall Party, formerly Strike Night; The Night Broker, formerly The Offer; Tumble Tray, formerly Over the Edge; Turnbuckle Tussle, formerly Slam Deck), with the official register searches still to run, and nothing uses a TV show's or card game's name, set, catchphrases or card layout. None is part of After Hours.

| Order | Brief | Size | Uniqueness-gate notes |
| --- | --- | --- | --- |
| 1 | [Pinfall Party (bowling)](BRIEF_STRIKE_NIGHT_BOWLING_2026-12-13.md) · **stage 1 (Classic) built on branch `claude/strike-night`, 13 December 2026; not merged, deployed or playtested** ([build record](STRIKE_NIGHT_BUILD_2026-12-13.md)) | L | The catalogue's first timing-skill game, in a 3D alley: a moving start spot, then phone-timed direction and a sliding power bar with a perfect zone measured on the phone so latency cannot affect a throw; server simulates pins. Distinct from Marble Race (watch-only) and Dice Rally (luck). Develops the 30 November Party Bowling concept below. **The owner's order puts bowling before Edge Slide**, reversing the 30 November engineering suggestion and the 11 December audit ranking; the brief keeps the first version small so its lessons carry to Edge Slide. | Owner update 13 December: adds Pin Storm (about 100 pins, everyone throws at once), Last Pin Standing (one pin, bumpers up, everyone's ball at once, first to touch it wins), Final Pin (a 100-pin turn-based tournament where whoever knocks down the last pin wins) and Teams; recommended in two build stages.
| 2 | [The Night Broker (sealed lockers)](BRIEF_THE_OFFER_2026-12-13.md) · **built on branch `claude/the-offer`, 13 December 2026; not merged, deployed or playtested** ([build record](THE_OFFER_BUILD_2026-12-13.md)) | M | Nerve and risk against a published, seeded Broker offer formula; non-contestants privately know one locker and help or bluff, scoring as Helpers or Spoilers. Closest: Bank (push-your-luck) and Spot the Bluff (bluffing); differs in its single accept/refuse decision against a moving offer and bluffing about known numbers. Fictional points only. |
| 3 | [Tumble Tray (trivia coin-pusher)](BRIEF_OVER_THE_EDGE_2026-12-13.md) | L | **Built on a branch, 13 December 2026** (owner-approved; not merged, deployed or playtested): [build record](OVER_THE_EDGE_BUILD_2026-12-13.md). **vs Marble Race:** both use deterministic server physics shared by every viewer, but Marble is watch-only with no decisions; here a correct answer buys a chute choice in a persistent shared tray where earlier drops set up later payouts. **vs Quiz Race:** answer speed does not matter in the default format. Reuses Marble's fixed-step and handover patterns, not its track dynamics. Renamed from Over the Edge, so it no longer clashes with Edge Slide. |
| 4 | [Turnbuckle Tussle (wrestling stat cards)](BRIEF_SLAM_DECK_2026-12-13.md) — **build approved 13 December 2026; first version on branch `claude/slam-deck` only, not playtested ([build record](SLAM_DECK_BUILD_2026-12-13.md))** | M–L | **vs Relic Riot:** no turns, action cards, health or storm; the 20 original wrestlers *are* the cards, bouts are simultaneous and cards change hands. **vs Quiz Race:** speed only grants first strike (choice of stat) in a bout. Full original roster with balanced stats and one special each. |
| — | [Computer players](BRIEF_COMPUTER_PLAYERS_2026-12-13.md) | M (core + phase 1) | Not a game tile. Rule-based, server-side, no runtime AI or paid service; labelled, host-added, never earn Game Night stars. Phase 1: Classic, Knockout, Quiz Race, Board Race, Bank, Colour Circuit. Social, creative and deduction games are excluded by design. **Phase 1 approved and built 13 December 2026, since merged to `main` (PR #250); phase 2 (seven more games) is on the integration branch; not playtested** ([build record](COMPUTER_PLAYERS_BUILD_2026-12-13.md)). |

The [11 December audit](JAMBALOOP_HANDOFF_AUDIT_2026-12-11.md) still applies: physical test night, continuity and existing-game polish come before any new build. Each brief lists numbered decisions the owner must make before its build starts.

## Creator planning update — 1 December 2026

The creator requested a substantial co-operative device-disposal puzzle game, a fuller character/card/art direction for the existing fantasy battler, and efficient use of the remaining included ElevenLabs allowance. These are separate workstreams; this roadmap update does not add a launcher tile or change live rules.

1. **Relic Riot character and art development comes first.** The existing game already has four original heroes, signature cards, private phone hands, public health, reconnect and a complete 2–4-player rules engine. The next proposal is a proper hero picker with reasons to choose each hero, clearer card presentation and consistent idle/talking/attack/defence/hit/low-health/knocked-out/victory artwork. Begin with a small visual/controller slice using the current rules, then evaluate deeper personal decks separately. See [the character, rules and artwork brief](RELIC_RIOT_CHARACTERS_AND_ART_ROADMAP_2026-12-01.md).
2. **Escape Together gains a concrete first mission: Signal Panic (working title).** A fictional unstable device appears on the shared TV; different phones receive complementary clues, codes and controls. The group must communicate to solve it. This develops the existing P5 concept rather than adding a duplicate proposed game. Build and test a 2D puzzle first; add optional decorative 3D after solvability, participation, reconnection and physical Fire TV readability are proven. See [the co-operative device puzzle brief](COOPERATIVE_DEVICE_PUZZLE_ROADMAP_2026-12-01.md).
3. **Audio: use the remaining included allowance on useful missing coverage.** The renewed creator instruction supersedes the earlier request to reserve the last credits. Prioritise complete After Hours host-call pools that already have public-stage triggers; keep the existing cast, captions, sound-off play and private-information boundaries. Confirm the current allowance and price before recording, with no paid top-up or subscription change. See [the current audio priority and access record](AUDIO_PRIORITY_PLAN_2026-12-01E.md). This planning entry is not evidence that any new audio exists.

At the start of this work, remote `main` and the live build were both `38001651819e` (PR #202); that version already includes Relic Riot and Colour Circuit. The new puzzle mission and proposed Relic Riot enhancements remain design work. Existing-game fixes, content growth and real-device playtests continue alongside this roadmap; no fixed development duration or launch date is promised.

## Historical creator addendum — 30 November 2026

**New skill-game concepts:** Bowling and the creator's knock-off puck game are recorded in [the physical-games proposal](#physical-skill-game-ideas--30-november-2026). The suggested first prototype is Edge Slide, after the current game-finishing work.

The older dated entries below are historical planning snapshots. Bank was implemented and merged in [PR #188](https://github.com/LCBlakey24-alt/jambaloop/pull/188); its current rules are in [the integration record](BANK_INTEGRATION_2026-11-29.md). The current card-table release candidate adds Relic Riot and Colour Circuit, bringing this branch to **30 registered games plus standalone Marble Race**. Verify merge and live deployment separately in [the new release and QA record](CARD_TABLES_GAMEPLAY_RELEASE_2026-11-30.md).

The creator's two further **card-only games are now implemented in this release candidate**:

| Game | Implemented experience | Status |
| --- | --- | --- |
| **Relic Riot · 2–4 players** | Original heroes, private hands, attacks, protection, healing and bounded combinations; public health and effects on the TV arena | Server engine, room integration, original identity and guides implemented; human hero-balance and elimination-wait playtests remain |
| **Colour Circuit · 2–8 players** | Match colours, numbers and action symbols; public seats and card counts around the TV, own cards on the phone | Original deck, explicit draw/recycle/final-action rules, room integration and guides implemented; human pacing and readability playtests remain |

See [the updated card-games brief](ORIGINAL_CARD_GAMES_ROADMAP_2026-11-29.md), [Relic Riot rules and balance evidence](RELIC_RIOT_RULES_2026-11-30.md), [Colour Circuit rules and simulation](COLOUR_CIRCUIT_RULES_2026-11-30.md), and [existing-game mathematics review](GAMEPLAY_BALANCE_REVIEW_2026-11-30.md). Dungeon Mayhem and UNO describe the requested inspiration; the implementation uses original names, characters, code, deck compositions, rules text and art. Naming and commercial-release review remain separate from implementation. Bank's established rules are preserved.

Easy-by-default More or Less, normal Marble Race Host/phone discovery and screen transitions were implemented in the [29 November accessibility batch](GAME_ACCESSIBILITY_UPDATE_2026-11-29.md). Current work finishes this candidate's QA and family playtests. Amazon contact details and store submission are intentionally deferred until the creator returns home; this gameplay update does not claim an Amazon upload or approval.

## Purpose
Add genuinely different games inspired by popular *types* of browser/tabletop party entertainment, without copying another publisher's names, artwork, wording, card decks, branding, audio or distinctive presentation. Jambaloop games must each have their own central player decision, moment-to-moment loop, win condition, and TV/phone experience. Expand existing games by introducing *modes* when the core experience would otherwise be redundant.

## Existing baseline
The game catalogue currently lists **18 modes** in `public/game-config.js`: Classic Quiz, Spin the Wheel, Board Race, Dice Rally, Knockout, Punchline Party, Fill the Blank, Fork in the Tracks, Spot the Bluff, Hot Potato, Quiz Race, Team Showdown, Same Page, Spotlight Wheel, Brain Ladder, Top Answers, Rare Find, **Sketch Sprint**. Check the current source and merged PR status again before implementing; a repository draft or a file on main is not proof a feature is on the live website.

## Next-wave expansion — six priority concepts

| Priority | Working title | Defining player action / core loop | Why it is distinct | Design and implementation notes |
| --- | --- | --- | --- | --- |
| P1 | **Sketch Relay** | Alternate drawing a prompt on a phone and interpreting the previous player's picture; reveal the full chain on the shared TV. | Visual *telephone* and transformation, not Punchline Party writing, Same Page matching or quiz questions. | Touch/mouse canvas; privacy between handoffs; group reveal; multi-person chains; easy export of players' own creations with consent; accessibility alternative to drawing. |
| P2 | **Clue Circuit** | Teams select linked word targets using a limited clue from a designated clue-giver; rotate roles and manage hidden hazards. | Team-based *association strategy*, unlike Word Radar's free-form semantic ranking. | Server-filter hidden target maps; avoid cloning a published grid, terminology or card distribution; make original clue and interception rules; support colour-independent markings. |
| P3 | **Mini Mayhem** | Rapidly switch between 5–15-second touch, memory, targeting and sequencing challenges while the TV presents a shared tournament. | Motor skill and reaction *microgames*, not trivia-based Quiz Race or Hot Potato. | Deterministic timing and latency fairness; accessible non-twitch options; avoid impossible touch targets and noisy TV layouts; build an initial small set of genuinely varied challenges. |
| P4 | **Letter Panic** | Type a valid word containing an on-screen letter pattern before your personal countdown expires, then pass play. | Timed vocabulary generation, not trivia passing in Hot Potato or the two-clue merging in Word Fusion. | Dictionary source and UK spelling, rejected repeat words, rule for proper nouns, short latency grace, anti-cheat and fair keyboard accessibility. |
| P5 | **Escape Together** | Each player sees part of a puzzle; communicate to combine clues and solve a shared mission with an optional timer. First proposed mission: **Signal Panic**, a fictional device-disposal challenge. | Shared information and co-operative decisions across connected puzzle modules. | [1 December design brief](COOPERATIVE_DEVICE_PUZZLE_ROADMAP_2026-12-01.md): 2D first, 2–6 players, distinct private phone clues, solvability checks, hints and reconnect handling. Durable cross-day campaign saves and 3D remain later proposals. |
| P6 | **Mind Spectrum** | One player positions a secret target along a subjective scale; teammates give/interpret a clue and try to align their guess. | Interpreting another person's *subjective scale*, not Top Answers' actual room popularity votes or Same Page's matching words. | Devise own scale, target, marker, scoring and presentation rather than replicating Wavelength's board; ensure understandable prompts and age-appropriate content. |

## Additional ideas — keep in backlog, avoid unnecessary duplicate tiles

1. **Doodle Detectives** — One player illustrates an unusual phrase and others identify it or discriminate among invented interpretations. **Initially evaluate as a distinctly labelled mode within a drawing-game collection**, not a new tile by default. Only split from Sketch Relay if live testing shows clearly different play rhythms and repeat value.
2. **Bank** — the creator's original higher/lower card game where a player may replace the initial face-up card **once**, predicts higher/lower with Ace = 1, can bank after two drawn cards, and races to **20 cards**. **At exactly 15 combined cards (saved bank + current run), choose BANK or continue to 20; past 15, BANK is unavailable** and the finishing stretch is compulsory. Drawing a matching-rank pair immediately ends the turn with no new cards, while only a Joker can wipe the existing bank. Full scoring, ties and turn rules require creator confirmation before implementation. See [Bank design brief](BANK_CARD_GAME_DESIGN.md) and [#46](https://github.com/LCBlakey24-alt/jambaloop/issues/46). **Risk Vault** remains an optional alternative only if it can demonstrate a genuinely distinct core mechanic; don't build both as duplicated push-your-luck modes.
3. **Picture Perfect** — Spot alterations, missing items and hidden details across original/appropriately licensed visual scenes. **Independent candidate** because observation accuracy and tapping positions are unlike existing questions. Budget content creation, scene licensing and touch accuracy.
4. **Case Closed** — Cooperative evidence investigation, suspect interviews and final theory submission. **Long-term narrative series**, distinct from Spot the Bluff's secret missing-prompt social deduction and from Escape Together's mechanical lock/puzzle flow. Start with one small original case before promising a library.

## Already planned concepts — prevent duplicate additions

- **More or Less?** — sourced real-world *which quantity is larger* comparisons; competitive points and elimination variants, optionally confidence wagers. Do not use unknowable world totals (e.g., global doors vs windows) as verified facts. Differentiate from ordinary closest-number trivia.
- **Word Fusion** — overlap/merge two prompted answers into a single word with explicit accepted answer normalization; do not simply rebrand other word games.
- **Word Radar** — cooperative semantic proximity search with a ranked similarity number and transparent corpus/word model/version; never confuse rank with above/below in alphabetic order. Distinct from Clue Circuit and Letter Panic.
- **Punchline Battle** — incorporate head-to-head/final rounds *inside* existing **Punchline Party**, not a duplicate standalone tile.
- **Spot the Faker** — evaluate as a substantially different sub-mode or prompt pack in **Spot the Bluff** unless a new core mechanic is justified.
- **Dare Deck / Truth or Dare** — proposed Friends & Couples game with consent, skip/swap without penalty, age-appropriate packs, and no dangerous or coercive dares.
- **Who Knows Me Best?** — private personal response + other players predict that *specific person's* answer; unlike Top Answers' room favourite.
- **Date Night Quest** — two-player cooperative conversational journey, distinct from high-score trivia and dare selection.
- **Story Chain** — original collaborative storytelling with secret creative constraints; consider overlap with Sketch Relay (text-only versus picture relay) and distinguish clearly.
- **Would You Rather?**, **Never Have I Ever** and compatibility questions should start as content packs or closely integrated modes, not automatic additional game tiles.

## Traditional and original card-game expansion — 24 November 2026

- **Bank (creator's original game):** Priority candidate for a card-game category. Confirmed higher/lower selection, one-use opening-card replacement, higher/lower with Ace low, **20-card victory**, banking after two cards but **BANK or continue at exactly 15 total (bank + run), no banking beyond 15 combined cards**, a matching-rank pair ending the turn with no reward, and **a Joker wiping the existing bank**. Do not invent the remaining score, failed-guess, tie or deck rules. See [Bank design](BANK_CARD_GAME_DESIGN.md), [#46](https://github.com/LCBlakey24-alt/jambaloop/issues/46). **Planned only — no implementation or published tile**.
- Other candidates to evaluate for unique phone/TV play: **Chase the Ace**, **Blackjack/21**, **Cheat** (claim/challenge), **Sevens** (suit sequences). Hold complex Rummy-style hand-management until phone readability is validated.
- Card games should use a shared reusable deck engine only if it supports each game's distinct rules. Deck order and hidden cards must be server-private. All public cards, countdowns and standings belong on TV; the player's phone is a one-screen controller with an accessible alternate full-card description if the TV is unavailable.
- Prioritise [the TV-first phone redesign #45](https://github.com/LCBlakey24-alt/jambaloop/issues/45) and [room persistence #41](https://github.com/LCBlakey24-alt/jambaloop/issues/41) before releasing new card-game modes.

## Newly proposed, distinct social games — 24 November 2026

These are **new design proposals**, not implemented modes. The current website remains at 18 playable games.

### Secret Suspects — true-story deduction ([#42](https://github.com/LCBlakey24-alt/jambaloop/issues/42))

Players voluntarily submit **true** anonymous secrets. A neutral/rotating reader announces one secret, the group discusses, and each non-owner guesses who submitted it. Correctly identifying the owner earns **+1**; the owner earns **+3** if *nobody else* identifies them. The owner's decoy vote must not count as a correct guess or invalidate the hide-it bonus. Secret ownership, votes and pending stories are private until the reveal. Include consent, a non-punitive skip/replace option and temporary story retention. It is fundamentally different from Spot the Bluff: no designated unprompted liar; each clue is an actual personal story. **MVP before launch:** audited privacy, scoring, multi-secret selection without trivial elimination, rotating reader, TV/phone flow and non-graphic family-safe mode.

### Bloodmoon Council — vampire-themed day/night hidden roles ([#43](https://github.com/LCBlakey24-alt/jambaloop/issues/43))

A new original social-deduction game using the broad classic night/day hidden-role mechanic, but vampire fiction instead of a Werewolf/Traitors brand imitation. Proposed roles: **Vampires**, **Oracle**, **Warden**, and **Villagers**. At night vampires secretly nominate a victim, Oracle inspects one player's alignment and Warden protects someone. Daytime reveals what happened, then players discuss and privately vote to banish a suspect. Villagers win if all vampires are removed; vampires win if they equal/outnumber remaining non-vampires. Avoid duplicate skins of Spot the Bluff or Signal Jam. The **neutral host/TV must not receive hidden roles**, even as a background payload; dead players spectate without secret spoilers. Recommended group 6–12, subject to balance testing. See [complete design brief](BLOODMOON_COUNCIL_DESIGN.md) for roles, phase/privacy matrix, tie rules, accessibility and tests.

### Position in the queue

1. First resolve **confirmed multiplayer/restart risk** [#41](https://github.com/LCBlakey24-alt/jambaloop/issues/41) and other gameplay-breaking defects.
2. Complete planned **Hot Potato / Spot the Bluff** depth [#40](https://github.com/LCBlakey24-alt/jambaloop/issues/40) and ongoing original content growth.
3. Prototype Secret Suspects and Bloodmoon Council in **separate** design, game-engine, privacy, and UI PRs. Validate their distinct core loops against every existing game.
4. Continue the original P1–P6 pipeline only as capacity and playtests support it. Do not count any concept as an additional live mode until fully coded, tested and merged/deployed.

## Future presentation feature — full-match audio and Double Act (24 November 2026)

[Issue #61](https://github.com/LCBlakey24-alt/jambaloop/issues/61) and [the detailed narration/Double Act roadmap](FULL_MATCH_NARRATION_AND_DUO_ROADMAP.md) cover an optional British TV presenter for game selection, stage instructions, round changes, **pre-recorded known/public** questions and prompts, voting, reveal and finishing, and a later two-original-voice comedic co-host style. This improves the **existing 18 games** rather than adding another tile. Keep phones simple and silent by default; match every clip with readable text/captions, and do not narrate unreviewed user-created content or private clues.

Only **3 ElevenLabs narrator MP3s** are actually committed to main as of the plan; the 15 previously supplied exported intros still require actual binary integration. Complete those first, then add small, fixed, prerecorded stage cues with priority/cancel/once-per-phase rules and no runtime voice-generation costs. Two-person dialogue is a later opt-in style, not approved for production generation or celebrity imitation. This sits behind reliability [#41](https://github.com/LCBlakey24-alt/jambaloop/issues/41) and mobile controller simplicity [#45](https://github.com/LCBlakey24-alt/jambaloop/issues/45).

## Future platform enhancement — usage, discovery and player statistics (updated 29 November 2026; planned only)

[Issue #59](https://github.com/LCBlakey24-alt/jambaloop/issues/59) and [the existing statistics roadmap](PLAYER_PROFILES_AND_STATS_ROADMAP.md) now cover two connected future features: aggregate Jambaloop usage/popularity without player identities, and optional private personal records. This remains planning, with no tracking, account system or paid service introduced.

- Count actual starts, completed matches and accepted answers separately. Refreshes, retries, tests, guides and unused rooms must not inflate public play totals; private answers and social submissions are never stored in the statistics record.
- Add measured **Top 5**, **Top 10** and **Most popular** game labels to the wheel/shelf only after minimum samples exist. Keep weekly and all-time windows distinct, respect ties and exclude test/bot traffic and obvious self-inflation. Guest play can contribute without registration.
- Use release metadata for timed **New Game** and **Updated** badges, with a short explanation of a meaningful update. These badges do not need an analytics system.
- Preserve optional, private-by-default **My Stats**: completed games, individual/team/shared wins, personal bests and positive achievements. Personal TV spotlights, public records and recap cards require a player's separate opt-in. Show historical results with sample sizes, never unsupported winning probabilities.
- Define eligibility across every currently released game, including standalone Marble heats, multi-round matches, ties, team/cooperative outcomes and abandonment. Agree retention, deletion and access controls before collecting data; keep long-term records separate from live room recovery.
- Follow the future **Rookie Quest presents Jambaloop** identity in [the brand guide](ROOKIE_QUEST_GAMES_JAMBALOOP_BRAND.md). Shared branding does not imply shared login, cross-product tracking or linked personal data.

**Implementation priority: AFTER** ongoing multiplayer quality and [single-screen mobile work #45](https://github.com/LCBlakey24-alt/jambaloop/issues/45). The detailed roadmap stages release badges, a private aggregate pilot, honest public discovery and then optional profiles/awards. No provider or spending commitment follows from this planning section.
## Detailed game mechanics and next-wave portfolio — 24 November 2026

The new [Next-wave Game Design Portfolio](GAME_CONCEPTS_NEXT_WAVE_2026-11-24.md) adds a playable first-pass loop, provisional scoring, TV-versus-phone responsibilities, privacy contracts, content targets and QA requirements to the strongest candidates. It gives Claude Code a detailed starting point, **not permission to publish a new mode without tests**.

| Concept | Status | New player decision / uniqueness | Recommended treatment |
| --- | --- | --- | --- |
| **Question Vault** ([#49](https://github.com/LCBlakey24-alt/jambaloop/issues/49)) | New proposal | Cooperative limited yes/no questions to identify the Keeper's secret object | Prototype as distinct new game after reliability/mobile work |
| **Mystery Market** ([#48](https://github.com/LCBlakey24-alt/jambaloop/issues/48)) | New proposal | Secretly allocate finite fictional bidding coins across mystery lots, win/lose net worth | Prototype as distinct new game after economy/balance review |
| **Sketch Relay** | Already planned P1 | Alternate private drawings and interpretations, then TV chain reveal | Expand existing concept; do not duplicate Sketch Sprint |
| **Bank** ([#46](https://github.com/LCBlakey24-alt/jambaloop/issues/46)) | Creator-owned, rules still being clarified | Higher/Lower predictions with first-card replace, Joker bank wipe and forced finish above 15 cards | Priority card-game prototype once remaining rules are confirmed |
| **Chase the Ace, Cheat, Sevens, Blackjack/21** | Traditional-card shortlist | Swapping/lives, claim/challenge, public suit-building, dealer risk | Evaluate one by one, not four simultaneous untested tiles |
| **Memory Gallery** | Picture Perfect sub-mode | Remember details from an original visual scene | Add as a pack/format, not a separate launcher tile |
| **Sound Scene** | Quiz/audio question pack | Identify bundled original sounds or their sequence | Add as accessible quiz content, not a separate title |
| **Caption Contest** | Punchline Party round type | Caption an original image anonymously and vote | Reuse Punchline Party's existing entry/vote pipeline |

**Feature priorities remain:** P0 [room restart reliability #41](https://github.com/LCBlakey24-alt/jambaloop/issues/41), P0 [TV-first single-screen mobile UX #45](https://github.com/LCBlakey24-alt/jambaloop/issues/45), P1 [Hot Potato and Bluff improvements #40](https://github.com/LCBlakey24-alt/jambaloop/issues/40), then source-backed content expansion and **one** tested new prototype at a time. All additions require their own state/rules tests and distinctive original identity. Future designs are not among the 18 current public modes.

## Content filtering, age and accessibility (design requirement)

- Whole-site content metadata must include audience eligibility (Kids, Family, Teen, Adults Only), intensity/subject tags, authored/source provenance, moderation state, pack ID, and stable duplicate-detection ID.
- Default to **Family-safe** for guests and any unknown-age player. A room's effective content allowance must reflect its **least-permissive participant**, not just the host's selection. Never send restricted prompts to unauthorised clients.
- Adults-only access needs a documented UK regulatory/privacy assessment and an appropriate age-assurance solution for the actual content and service; a self-declared age toggle or social login alone is not reliable verification. Google/Microsoft/email sign-in are **future account features**, not proof of age.
- For social/couples modes: optional play, skip/swap without humiliation, no pressured personal disclosure, and moderation/reporting for custom prompts. Avoid dangerous, abusive, coercive or non-consensual challenges.
- No age-restricted content should be developed, switched on or shown before the gating and safety architecture is designed, reviewed and tested.
- Child-facing content and any account features require privacy-by-default, minimal data, suitable parental controls where needed, and age-appropriate user experience. Recheck applicable law at implementation time.
- Test TV 1280×720 and 1920×1080, landscape tablet 1024×768, and phones 390×844 and 320px; keyboard, screen reader, reduced-motion, reconnect and poor network paths.

## Game uniqueness acceptance gate

Before a new **home-page game tile** is approved, its design document must answer:
1. What is the *one-sentence hook* and what do players physically do each turn?
2. What information do TV, host and each phone see at each phase?
3. What skill / social behaviour does it reward that no existing mode chiefly rewards?
4. What is the win condition, optional solo/teams mode and reasonable group size?
5. What makes its rules and *actual feel* meaningfully different from the closest two existing titles?
6. Why must this be a new game, rather than a mode, round variant or question pack?
7. What distinct original visuals, assets and terminology does it use?
8. How is content verified, moderated, classified, deduplicated and replayed?
9. What are the fairness, privacy, age, accessibility, latency and disconnect tests?
10. Is there enough original content for repeated sessions, with a realistic content maintenance plan?

**Reject or fold into an existing game** if differences amount only to graphics, theme, category, superficial point scoring, or a mildly changed question format.

## Implementation order and release discipline

1. Keep the existing **18** modes stable; inspect current branch, CI and live deployed commit before modifying code.
2. Write individual playable-design briefs for P1–P6, each with a short realistic MVP, examples, data schema, screen flows and overlap test.
3. Prototype **Sketch Relay**, then **Clue Circuit**. Validate real TV + multi-phone play before expanding.
4. Prototype **Mini Mayhem** and **Letter Panic** with input/latency and fairness tests.
5. Develop **Escape Together** and **Mind Spectrum** after the shared media/puzzle and subjective-scoring needs are specified.
6. Reassess the four backlog ideas only after their closest existing/new game has been playtested.
7. Keep ongoing original content expansion, not just added tiles; check factual sources, moderation and repeat frequency.
8. Codex/Claude implementation must be isolated to reviewed changes, follow existing test discipline, and **must not** merge, deploy, switch on 18+ content or implement accounts on the strength of this planning document alone. The Render service auto-deploys commits merged into `main`, so a merge can interrupt active rooms.

## Planning status
**Twelve additional proposals recorded:** the original six priority independent candidates and four backlog candidates, plus Secret Suspects and Bloodmoon Council (both planning-only). Doodle Detectives remains a potential drawing-game sub-mode. None of the proposals listed in this roadmap is implied to be coded, published or live.

## Creator update · 28 November 2026

**Floor Time** has a playable development build. Each round gives the room one situation and deals two distinct sides. The 24 original scenarios each offer five sides, giving 240 unordered matchups. For example, a family choosing a long weekend can weigh a lakeside campsite against a castle sleepover. Each speaker gets up to 60 seconds to make their case. The room remembers used matchups across rematches and games-night changes. Every match uses different situations. Returning TVs and phones carry played matchup IDs into new rooms through the existing 2,000-entry local history. Clearing browser storage, switching device or playing on a different origin starts that device with fresh history. Everyone else casts one private ballot. The winner earns the vote margin and a tie earns zero. Each person speaks twice, opening once and closing once. Playtest how long a full rotation feels at four, eight and twelve people.

**Courtroom** is a planned role-playing game. The existing Case Closed entry covers cooperative investigation. For the courtroom prototype, give two advocates the same fictional case file, then let a jury weigh their arguments against the evidence. Cases, roles, verdict scoring and the working title still need a design pass.

**Bank** is the creator’s higher-or-lower game. This specification updates the earlier design in [issue 46](https://github.com/LCBlakey24-alt/jambaloop/issues/46) and [draft PR 47](https://github.com/LCBlakey24-alt/jambaloop/pull/47).

- Choose a target of **20, 30 or 40**. Ace is 1 and King is 13. The starter earns no points. Keep it or replace it once, then play the replacement.
- Each correct higher/lower prediction earns **one unbanked point**. After the first correct guess, bank the whole run and pass, or keep going. Return the cards and reshuffle for the next turn.
- A wrong prediction or an equal rank ends the turn, loses the run and preserves the bank. A Joker wipes both the run and the bank. A first-card Joker can be replaced before the penalty. Keeping it or drawing another Joker on the replacement wipes the bank.
- At **bank + run = target − 5**, this is the final banking opportunity. At 15 against 20, bank or push. From 16 through 19 banking is locked. Reach 20 combined to win immediately. The corresponding last-bank totals are 25 and 35.
- The TV shows the current card, bank and run. Only the active phone can replace, choose higher/lower or bank. The future draw stays on the server. Confirm the Joker count in a physical-deck playtest before tuning the odds.

### Marble Race — Switchback Circuit playtest

Open `/marble-preview/` to practise against three computer marbles, or choose **Race with phones**. The TV creates a room, then each player scans the QR code and locks a different marble. Two to twelve people race at once. Each racer has three boosts and three jumps for the entire descent. The first marble across the finish wins. A player who has spent every charge keeps rolling.

The 397-metre track drops about 42 metres through nine sectors. Gravity and banking carry each marble across the width of the track. Side impacts transfer momentum between marbles, rails rebound them, and a marble can push a hinged gate open for the racer behind it. Ramps, bumps and gaps reward a well-timed jump. A catch net returns a fallen marble to the race. The TV follows the first three marbles. A driver sees the track from their own marble and can use either action from the phone. With reduced motion or unavailable WebGL, the same race appears on a flat course map. The coloured marks distinguish marbles on the picker, course and standings.

Room sessions use the existing Jambaloop host, QR origin and player keys. Race physics runs on the server. Phones send an action and the expected charge count. A reconnecting phone resumes its original marble with its actual remaining charges. After a heat the host or captain can open another starting grid or return everyone to the games-night lobby.

A [side-by-side practice replay still](previews/marble-race-cameras.webp) shows the TV following the lead group as Magma’s phone approaches Tide. Open Marble Race from the homepage game navigation. The next group test should compare passing on the open bends, jump timing over home Wi-Fi, and TV legibility when the front three spread apart. Try a physical Fire Stick with four phones.
**Fourteen additional proposals recorded:** the original six priority independent candidates and four backlog candidates, plus Secret Suspects, Bloodmoon Council, Question Vault and Mystery Market (all planning-only). Bank is tracked separately as the creator's original card-game design and is not implemented. Doodle Detectives remains a potential drawing-game sub-mode. None of the proposals listed in this roadmap is implied to be coded, published or live.

## Continuation update · 30 November 2026

The earlier planning snapshots above are historical. Use the current code and dated release records to determine what is implemented. The [Game Night settings and recap update](GAME_NIGHT_SETTINGS_AND_RECAP_2026-11-30.md) continues the approved replayability work: retain each queued game's configuration and give every participant access to factual completed-game results.

**Future startup ident:** the creator proposed a brief Jambaloop opening in which the two O letters become an infinity loop, swoosh and return to the complete logo. The [startup ident brief](JAMBALOOP_STARTUP_IDENT_BRIEF_2026-11-30.md) records the visual timing, exact-brand finish, available AI video/3D routes, reduced-motion and skip behavior, and the separate Fire TV icon/build work. This is a future presentation item; no new animation or AI generation is included in the Game Night release. It enhances the existing publisher opening rather than adding a second startup delay.

Marble Race coverage and replay, followed by Brain Ladder private practice, remain the next recorded gameplay batches in [Replayability and show polish](REPLAYABILITY_AND_SHOW_POLISH_2026-11-29.md).

## Physical skill-game ideas — 30 November 2026

**Status: planned concepts only.** The creator requested bowling and a puck game in which the closest puck to the far edge wins, a puck going over the edge is out, and players can knock each other's pucks off. This entry records that request and proposed first-version rules. Neither game has been implemented, added to the launcher or deployed by this documentation change.

### Bowling — working title: Party Bowling

**Core experience:** aim a bowling ball, choose its power and knock down pins. The shared TV shows the lane, pins, current player, frame and scores; the active phone provides the shot controls.

**Proposed first prototype:**

- Use aim and power controls with a deliberate release action. Support drag-to-aim alongside buttons/sliders; no phone shaking or motion sensor is required. Consider optional curve only after the basic shot feels predictable.
- Explore a short five-frame party match. If using ten-pin strike/spare scoring, adapt the final-frame bonus deliveries explicitly and verify them against an authoritative rules source before implementation. A later ten-frame option can reuse the validated scoring engine. If a simpler pins-only mode is chosen instead, label it clearly as a distinct party scoring mode.
- Keep remaining pins between the first and second delivery when applicable; reset pins only when the scoring rules call for it. Pending bonus scores should be shown honestly, rather than briefly announcing an incorrect total.
- The completed frame sequence determines the winner. Shared final scores can produce joint winners in the first version, avoiding an unbounded tie-break.
- Choose the supported player limit from a timed prototype and the existing room constraints; long waits between shots are a playtest risk.

**Acceptance focus:** gutter/zero shots, strikes, spares, consecutive bonuses, final-frame deliveries, pin resets, skipped/disconnected turns and a complete rematch. Pin collisions and score decisions must remain the same at different display frame rates. A convincing pin simulation is a separate engineering task from a correct scorecard.

### Puck game — working title: Edge Slide

**Creator's mechanics:** slide towards the far edge, finish closest to it, risk going over, and use collisions to knock opponents out. The following details are proposed defaults; the creator has not specified the exact elimination, scoring or match-length rules.

1. Each player shoots one equal-sized puck per round. Pucks stay on the track and can be pushed by later shots.
2. A fallen puck is out **for this round**, earns no round win and cannot re-enter the track. The player returns next round. Whole-match elimination is not the proposed default.
3. Wait until all shots and resulting collisions settle. The surviving puck closest to the **far edge** wins one round win. A puck pushed closer by another player can still win.
4. For the simple prototype, use side rails and an open far edge. A puck falls when its **centre crosses the far-edge line**. This is a deliberately simplified tipping rule; make the line, instructions and animation agree. Define the centre exactly on the line as still in.
5. Measure closeness along the length of the track, rather than diagonally towards a corner. For equal-sized pucks the centre-to-line ordering is sufficient. Define one small distance tolerance in game coordinates; pucks within that tolerance of the best distance each receive one round win.
6. If every puck falls, nobody scores. Proceed to the next scheduled round; do not invent a winner or replay indefinitely.
7. Rotate the entire turn order each round. Prefer one complete rotation for the initial match so everyone shoots last once. Highest round-win total wins; tied totals produce joint winners. Rotation reduces systematic last-shot advantage, and group playtests must assess the remaining tactical advantage.

**Controls and presentation:** the active phone chooses horizontal aim and power, then releases. Provide buttons/sliders as an alternative to dragging. The TV shows the full track, clear puck ownership, upcoming turn order and the danger edge. Any “currently closest” marker stays provisional until every puck has stopped. Colour is supplemented by player labels or symbols.

**Acceptance focus:** gentle shots, overshoots, chain collisions, a previously leading puck being knocked off, tied distances, all pucks falling, deterministic settlement, skipped turns and rematches. Use a documented low-speed settlement threshold and bounded simulation duration; if the cap is reached, resolve and communicate that case consistently.

### Curling — no name yet (creator's idea, 23 December 2026; "that could be later")

**Status: idea recorded, not approved for building.** Two stops on the phone, no question bank.

**Creator's controls:**

1. **Where it stops.** A line travels up and down the rink. The player stops it where they want the rock to finish.
2. **How much it curls.** The straight line from the player to that spot then bends, bowing to the left and to the right, while both ends stay where they are. The player stops it again: the bow is the path the rock takes.

**Suggested details, still to be agreed with the creator:** where the line's left-to-right position comes from (always the middle of the rink, or a third stop); two teams or everyone for themselves; four rocks each in a short match; the usual curling score, where only the side nearest the middle scores, one for every rock closer than the other side's best; the TV shows the bow live so everyone groans together; rocks knock each other, which is what makes bending round a guard worth doing.

**Reuse:** the Stop button, the server-run throw and the "watch the TV, it is already decided" replay all exist in Pinfall Party, and the rocks are the equal-sized pucks of Edge Slide above. Build one of the two first and share its collisions. Nothing about aiming may depend on the phone's speed: the phone sends the two stopped values, the server slides the rock.

### Mascots that move and react (creator's idea, 24 December 2026: "maybe in the future")

In the creator's words: "make these images slightly animated so that similar with Loop, we could have them like smile and different facial reactions, like sad if they get it wrong, or smile if they get it right… little bounces and little movements of their head as well, or looking around while they're sitting and waiting to be ready. Once everyone's ready, maybe their frame could go green to show that they're ready."

**Status: built on 24 December 2026 as a draft, not live until it is merged and released.** See "Mascots that move and react" in the [README](../README.md).

- **Built:** a smile when you are ready or when it went well, a sad face when it did not, and small movements while people wait: blinking, looking left and right, a tilt of the head and a hop. The frame already turned green on the TV as each player got ready.
- **How it works:** all sixty mascots are drawn to one pattern, so one script draws every face of every mascot, and one small file holds them all.
- **Rules it keeps:** a mood follows the server's reveal and never comes before it (a sad face early would give the answer away). Reduced motion keeps them still. At most three faces move at a time, even in a room of 300. A wrong answer looks like "oh well", never like being laughed at.
- **Could come later:** a surprised face, and moods in games that have not opened yet.

### Darts — no name yet (creator's idea, 24 December 2026; "but that's in the future")

**Status: idea recorded, not approved for building.** Stops on the phone, no question bank.

**Creator's controls:** the same idea as curling. A wobbly line moves around the dartboard and the player stops it where they want the dart to land. Where it lands is what it scores.

**Creator's game modes:** Killer, Around the World (hit the numbers in order), and Closest to the Bull, "and so on".

**Suggested details, still to be agreed with the creator:** one stop or two (across, then up and down); three darts a turn; how wobbly the line is as the easy, medium and hard setting; a plain high-score mode for a first go. In a big room everybody throws in the same few seconds at a board of their own colour of dart, as in Pin Storm, except in Killer, which needs turns. The board, the numbers and the darts are drawn for Jambaloop; no make, player or tournament is named.

**Reuse:** Pinfall Party's Stop button and its "the server decides, the TV shows it" throw, and whatever Curling builds for a line that wobbles. A dart does not roll or knock anything, so this is the smallest of the three throwing games to build. The phone sends the moment it stopped the line; the server works out where the dart went and what it scores.

### Crazy golf — no name yet (creator's idea, 23 December 2026; "at some point")

**Status: idea recorded, not approved for building.** The creator asked only for "a crazy golf game at some point"; everything below is a suggestion to agree first.

**Suggested shape:** short, silly holes seen from above or behind the ball on the TV, each with one joke obstacle that moves on a timer everyone can see (a windmill, a drawbridge, a loop, a see-saw). On the phone, the two stops players already know: stop the line for the direction, then stop the bar for the power. Everybody plays the same hole, fewest shots wins it, with a limit of about six shots so nobody is stuck. Three, six or nine holes. No question bank.

**Large groups:** one ball at a time is too slow for a big room. Everybody aims in the same few seconds and all the balls roll together, as in Pin Storm, passing through each other so that nobody's shot is spoiled.

**Reuse:** Pinfall Party's Stop button, start-spot and power rules, server-run throw, shared volley and replay, and its rolling, wall and knock recordings. New work: walls at any angle, slopes, moving obstacles, a hole that catches a slow ball and lets a fast one skip over, and the holes themselves. Obstacles must move by the server's clock and ticks, so that every screen shows the shot the server decided.

### Shared implementation and queue

After the existing game-finishing and content work, prototype **Edge Slide first**, then Bowling. This is an engineering recommendation: a track with equal-sized pucks offers a smaller first physics experiment than a bowling pin system. Both add a skill-based experience without needing a question bank.

Use the existing authenticated room/TV/phone lifecycle. The server validates the active player and shot identifier, applies each shot once and owns physics, turn completion and scoring; clients render the result. Reconnects, double taps, stale actions and different phone frame rates must not grant extra shots or change power. Specify timeout/skip behaviour before the prototype and preserve room recovery. TV controls must remain usable with the existing remote flow, and reduced-motion or simpler graphics must preserve the same game result.

Keep the first implementation bounded: original presentation, no paid service or runtime AI dependency, and no launcher tile until the game supports a full round, results, replay, disconnect handling and phone/TV review. Capture physics tests, scoring examples, turn-order comparisons and real-group playtest observations separately; this concept entry is not evidence that those checks have passed.
