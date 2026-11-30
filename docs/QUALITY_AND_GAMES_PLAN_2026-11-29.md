# Jambaloop — quality, content and new-game plan

**Date:** 29 November 2026

**Audited source baseline:** `main` at `a7bfe419`

**Deployment baseline:** web build `0acd562` was verified earlier in the current work session; this document's source audit did not independently recheck production.

**Status at the audited baseline:** Bank had a separate [rules, artwork and local preview package](../prototypes/bank/README.md), including a [portable review file](../prototypes/bank/bank-review.html). It was not registered in the released catalogue. That audited gallery contained **28 games: 27 registered modes plus standalone Marble Race**.

**Subsequent integration update:** the owner approved adding Bank to the game. The integrated code now contains **29 visible games: 28 registered modes plus standalone Marble Race**. Bank has authenticated TV/phone play, target and Joker settings, an illustrated guide, rematches, Game Night and sealed recovery. The [integration record](BANK_INTEGRATION_2026-11-29.md) tracks the release checks and publication; the remaining recommendations and source counts below describe the earlier audit and remain a roadmap.

**Further creator feedback:** the [accessibility update](GAME_ACCESSIBILITY_UPDATE_2026-11-29.md) implements Easy-by-default More or Less with 53 reviewed comparisons, normal Marble Host/shared-picker entry and short screen transitions. Later playtest feedback on timers, broader difficulty, video pictures, the So Close scale, phone installation/zoom, startup branding and Fire TV Appstore readiness is recorded separately in that update's next-work section. Old priorities and counts below remain a dated audit, not the current release claim.

**30 November implementation addendum:** [Relic Riot and Colour Circuit](ORIGINAL_CARD_GAMES_ROADMAP_2026-11-29.md) have progressed from concepts to an implemented release candidate, for **2–4** and **2–8 players** respectively. The TV shows public seats and resources while each phone receives its own private hand. This candidate has 30 registered modes plus standalone Marble Race, with original rules, identities and illustrated/captioned guides. The [release/QA record](CARD_TABLES_GAMEPLAY_RELEASE_2026-11-30.md), [gameplay balance review](GAMEPLAY_BALANCE_REVIEW_2026-11-30.md), [Relic Riot rules](RELIC_RIOT_RULES_2026-11-30.md) and [Colour Circuit rules](COLOUR_CIRCUIT_RULES_2026-11-30.md) hold the current decisions and evidence. Human playtests and release verification remain separate; Amazon contact/submission work is intentionally deferred until the creator is home. None of this addendum claims the candidate is deployed.

## 1. Recommended direction

Prepare Bank as the next complete game, strengthen replay value and pacing across the existing collection, then introduce Word Weld as the next distinct concept. Sketch Relay and Question Vault follow; Mystery Market belongs later because its economy needs more design and balance work. Keep each release small enough to assess through a real evening of play.

The catalogue already has substantial features: Game Night playlists, animated guides and recorded narration, multiple quiz formats, specialist topics, private phone views, recovery support and several original game engines. Improvements should build on that foundation. Current source takes precedence over dated planning snapshots. The authoritative registered list is [released-games.js](../released-games.js), `releasedGameIds`, lines 8–12; the visible entries are in [public/game-config.js](../public/game-config.js), lines 37–64. The [expansion roadmap](GAME_EXPANSION_ROADMAP_2026.md), “Marble Race — Switchback Circuit playtest”, documents the standalone experience.

Throughout this plan, **confirmed** means established from the audited source. **Proposed** means a design or implementation recommendation, not a demonstrated defect. Content counts were measured from current module exports and selection functions; they are not a new editorial fact-check. No full test run, live-site interaction or physical Fire Stick playtest was performed for this audit.

## 2. Prioritised release programme

| Stage | Concrete deliverable | Completion evidence |
| --- | --- | --- |
| **Now: Bank preparation** | Rules record, isolated engine, reviewable TV/phone preview, original art and asset inventory | Targeted rules/privacy tests; reviewed artwork; unresolved Joker count clearly identified; existing catalogue unchanged |
| **Next: existing-game quality** | Small verified fixes, reliable full-match/rematch flows, selected pacing improvements | Reproduction and regression evidence for defects; physical TV plus mixed-phone sessions for affected flows |
| **Next: content depth** | Expand the thinnest reviewed banks before adding more superficial variants | Unique fact-family supply, answer/source review, no-repeat checks and offered match lengths all agree |
| **Then: Bank integration** | Connect a reviewed Bank package to room lifecycle, controls, guide, catalogue and recovery | Full match, all end conditions, reconnect, rematch and Game Night work on real devices; deployment recorded separately |
| **Then: discovery and records foundation** | Editorial New/Updated metadata, followed by eligible durable usage events | No invented popularity; retries/restores cannot inflate counts; guest play and private game state preserved |
| **Then: one distinct prototype at a time** | Word Weld, followed by Sketch Relay or Question Vault | A short playable loop proves a different experience before a new tile is introduced |

These are dependency-based stages, not promised delivery dates. Do not bundle every proposal below into one PR. A confirmed bug fix, a content expansion and a new rules option each deserve a reviewable change with evidence appropriate to its risk.

### Bank: what the preparation must settle

The latest creator specification is the **28 November update** in [GAME_EXPANSION_ROADMAP_2026.md](GAME_EXPANSION_ROADMAP_2026.md), lines 150–156. It supersedes unresolved wording in the older [Bank design brief](BANK_CARD_GAME_DESIGN.md) and older instruction snapshots:

- **Bank is purely a card game. It contains no quiz questions.** The content-bank expansion recommendations elsewhere in this plan concern other games.
- Targets are **20, 30 or 40**. Ace is 1; King is 13. The starter earns zero. Keep it or replace once, then play the replacement.
- A correct higher/lower prediction earns one unbanked point. After the first correct guess, bank the run or continue. Return the cards and reshuffle for the next turn.
- A wrong prediction or equal rank loses the run and preserves the bank. A Joker wipes both. A first-card Joker can be replaced before the penalty; keeping it, or drawing another on replacement, wipes the bank.
- At combined bank plus run equal to **target minus five**, the player has the final banking opportunity. Beyond that threshold banking is locked. Reaching the target wins immediately.
- Only the active phone controls the turn. Future cards stay on the server. **Joker count remains provisional** pending a physical-deck playtest.

Prepare actual card ranks, suits and gameplay labels as exact rendered UI; atmospheric generated art must not decide card values or obscure controls. The package should include a rectangular catalogue/TV composition, background, card-back/Joker treatment, simple phone controls, clear bank/run/target presentation and a documented asset list. Exercise starter replacement, equal cards, both Joker cases, bank-lock boundaries, target victory, repeated requests and wrong-player actions before integration. Preparation is not permission to describe Bank as released.

## 3. Improvements across all 28 current games

The next-improvement column contains **proposals**. It deliberately recognises features already present.

| Game | Existing foundation | One or two useful next improvements | Evidence |
| --- | --- | --- | --- |
| **Classic Quiz** | Multiple formats, configurable scoring, optional speed bonus and score checkpoints | Expand estimate/ordering pools; add concise reviewed explanations where the answer benefits from context | [Guide](../public/guide-scripts.js), `classic`; [questions](../questions.js), selection functions, lines 592–669 |
| **Spin the Wheel** | A topic is selected before each question | Curate themed topic collections; playtest a faster spin/reveal option for returning groups | [Guide](../public/guide-scripts.js), `wheel` |
| **Board Race** | Individual/team play, route forks, dice-linked difficulty and corner power-ups | Test whether the longer Question Trail offers enough strategic value when finish position wins; clarify route consequences before selection | [Routes](../public/board-route.js), lines 22–27 and 87–91; [guide](../public/guide-scripts.js), `board` |
| **Dice Rally** | Two dice already create normal, double and triple point rounds | Make the score calculation easy to follow; playtest how strongly late triple rolls determine short matches | [Guide](../public/guide-scripts.js), `dice` |
| **Knockout** | Three lives, six levels of ten questions, closest-number decider and spectating | Offer a shorter ladder; consider optional spectator predictions that do not change the surviving players' result | [Guide](../public/guide-scripts.js), `knockout`; [server](../server.js), lines 1040–1075 |
| **Punchline Party** | Anonymous replies, self-vote protection and final-round double votes | Add original picture-caption rounds inside this game; write more varied themed prompts | [Social engine](../social-games.js), lines 127–153 |
| **Fill the Blank** | Private six-card hand and one refresh per round | Audit prompt/card grammatical compatibility; add carefully written themed packs | [Social engine](../social-games.js), lines 108–123 and 156–173 |
| **Fork in the Tracks** | Rotating Driver, changing teams, good/sabotage choices and staged reveals | Review cards in combination for clarity; offer a quicker reveal/pleading pace after group testing | [Fork engine](../fork-game.js), lines 44–77, 108–141 and 188–223 |
| **Spot the Bluff** | Fair role queue, category hints, optional discussion and staged unmask | Test how helpful hints are at different group sizes; write themed prompts with balanced hints | [Party engine](../party-games.js), lines 87–121 and 142–192 |
| **Bloodmoon** | Private roles, night actions, discussion, voting and night ciphers | Run deliberate 5/8/12/16-player balance sessions; evaluate a beginner timing preset | [Bloodmoon engine](../bloodmoon.js), phase timings and lines 248–305 |
| **Hot Potato** | Configurable heat counts/timers, balanced passing and host rescue for a disconnected holder | Improve between-heat recap; assess difficulty and heat length with mixed-age groups | [Party engine](../party-games.js), lines 216–278; [server](../server.js), lines 110–114 and 816–820 |
| **Quiz Race** | Boosts, nudges, shield, streak rewards, league, symbol variant and replay | Prioritise action clarity and latency/low-end-device playtests; later add a genuinely different course/challenge | [Race engine](../quiz-race.js), actions and race configuration |
| **Team Showdown** | Shared/private questions, two to four teams, average-based rounds and checkpoints | Audit comparable difficulty between private question streams; show each winning average clearly | [Guide](../public/guide-scripts.js), `showdown`; [server](../server.js), lines 1134–1142 |
| **Same Page** | Normalised matching and grouped answers | Consider transparent host-reviewed equivalent-answer grouping after reveal; add themed family/relationship packs | [Same Page](../same-page.js), lines 77–84 and 104–126 |
| **Spotlight Wheel** | Contestant/expert roles, advice and separate rewards | Sharpen role handovers and waiting-player cues; measure full-rotation pacing at larger group sizes | [Guide](../public/guide-scripts.js), `spotlight`; [configuration](../public/game-config.js), round/player limits |
| **Brain Ladder** | Ten levels, two lives, explanations and generated variants | Add genuinely different visual, spatial and word-logic puzzle families; improve long-puzzle readability | [Brain Ladder](../brain-ladder.js), lines 7–104 and 128–179 |
| **Top Answers** | Real room poll, private prediction and real vote-based scoring | Add themed polls; explain tied favourites and small-group samples clearly | [Top Answers](../top-answers.js), lines 116–147 |
| **Rare Find** | Room-frequency and historical-panel scoring are both available | Expand reviewed answer sets and accepted aliases; add panel data only with defensible provenance | [Rare Find bank](../rare-find-bank.js), lines 17–21 and 79–109 |
| **So Close** | Fine adjustment, direct numeric input, TV guesses, staged reveal and sources | Add more units/topics; use original scale illustrations to explain surprising results | [So Close view](../public/so-close-view.js), lines 4–25 and 31–59 |
| **Way Off** | Elimination scales with room size; the full guide already mentions multiple eliminations | Display the current elimination count explicitly; offer audience predictions for eliminated players | [Server](../server.js), lines 1077–1088; [guide](../public/guide-scripts.js), `wayoff` |
| **Catch Up** | Two 60-second legs, role swap and wrong-answer freeze | Audit equivalent difficulty between legs; consider short/standard timer options after testing | [Catch Up](../catch-up.js), lines 14–16 and 138–156 |
| **Shade** | 480-colour grid, clues, coordinates and phone magnifier | Add quick/full clue-giver rotation; explore a pattern/symbol accessibility variant and display guidance | [Shade engine](../shade-game.js), lines 16 and 44–72; [view](../public/shade-view.js), lines 1–46 |
| **Don't Look!** | Speaking/actions/anything rounds, rotating guessers and team/cooperative play | Offer quick/full player rotation for larger teams; add reviewed themed word packs | [Don't Look engine](../dont-look.js), lines 16–21 and 51–69 |
| **Sketch Sprint** | Fair artist queue, streamed drawing, answer aliases and existing clear action | Add undo; expand authored recognisable prompts and friendly aliases | [Sketch engine](../sketch-sprint.js), lines 7–23 and 43–80 |
| **More or Less** | Points/elimination modes and factual paired measurements | Expand its 29-comparison bank first; add accessible visual comparisons at reveal | [Engine](../more-less.js), lines 1–18; [comparison bank](../more-less-bank.js) |
| **Grid Gambit** | Six topics × six levels, 100–600 points, rotating turns and private active-player question | Offer a quick 18-square game; consider deliberate topic selection alongside the existing full board | [Grid Gambit](../grid-gambit.js), lines 20–30, 66–118 and 123–146 |
| **Floor Time** | Everyone speaks twice, opening and closing once, with private audience votes | Offer 30-second speeches/quick play; broaden scenarios and measure a full 12-player match | [Debate engine](../debate.js), lines 80–104 |
| **Marble Race** | Standalone server-driven race, 2–12 phones, three boosts/jumps each, descending course, fallback, rematch and the approved corrected track artwork | Complete physical-device/reconnect tests; later add a distinct second course or time trial | [Expansion roadmap](GAME_EXPANSION_ROADMAP_2026.md), Marble Race section; [approved artwork](MARBLE_RACE_ART_AND_FILM.md) |

### Confirmed issue versus design tradeoffs

**Confirmed small metadata issue:** at the audited baseline, [public/content-date.js](../public/content-date.js), `opinionModes` at line 9, omits `debate`. Consequently `asksFacts('debate')` returns true and the opinion-based Floor Time game inherits a facts-checked label. Correct that classification; when Bank is integrated, classify it appropriately too. This is a copy/metadata fix, not a gameplay outage. No additional gameplay or privacy defect was proven by this audit.

The pacing proposals above are supported by actual rules, but their impact needs observation. Shade supports 20 seats while capping clue-giving turns at eight; clue-givers also receive a bonus. Don't Look caps team turns, so a large team may not give everyone a guessing turn in one match. Floor Time at 12 players permits **24 minutes of speeches alone**, before voting/reveals: 12 players × two speeches × 60 seconds. Preserve balanced participation when designing quicker alternatives. These are intentional current mechanics, not automatically bugs.

## 4. Measured content inventory and expansion order

### Dedicated banks

| Game/bank | Current measured supply | Best expansion focus |
| --- | --- | --- |
| Punchline Party, family | 216 prompts | Different situations and image-caption rounds |
| Fill the Blank, family | 192 prompts / 318 reply cards | Compatible phrasing and thematic range |
| Fork in the Tracks, family | 121 good / 109 bad cards | Clear, interesting combinations |
| Spot the Bluff, family | 227 prompts | Useful, fair category hints |
| Same Page, family | 190 prompts | Familiar topics and answer-equivalence policy |
| Top Answers | 186 polls | Distinct choices and group-relevant themes |
| Rare Find | 44 room-frequency sets / 15 historical-panel sets | Verified breadth and accepted aliases |
| So Close | 72 dedicated questions | Units, scales and surprising sourced comparisons |
| More or Less | 29 comparisons | More original, fact-checked pairs |
| Grid Gambit | 1,070 catalogue entries | Reviewed tier difficulty and topic balance |
| Brain Ladder | 240 generated variants | New puzzle families, not only new numbers |
| Sketch Sprint | 412 prompts, including combinations | Authored drawable ideas and fair aliases |
| Don't Look! | 280 words | Familiar words across more themes |
| Floor Time | 24 scenarios / 240 unordered side pairings | More distinct situations, not pairing inflation |

Counts derive from [party-games.js](../party-games.js), [social-games.js](../social-games.js), [same-page.js](../same-page.js), [rare-find-bank.js](../rare-find-bank.js), [more-less-bank.js](../more-less-bank.js), [grid-gambit-bank.js](../grid-gambit-bank.js), [brain-ladder.js](../brain-ladder.js), [sketch-prompts.js](../sketch-prompts.js), and the corresponding game banks. Grid draws on shared/tiered reviewed questions, so its count is not an additional independent trivia total. Brain variants and Sketch combinations similarly should not be advertised as wholly independent authored experiences.

After Hours already has dedicated content for six modes. Measured exports include Punchline 116, Blank 102, reply cards 162, Bluff 108, Same Page 92 and Floor Time 26 scenarios. Preserve existing explicit selection and family separation; expanding it is a content task, not a reason to create duplicate game tiles. See [after-hours.js](../after-hours.js), [fork-after-dark.js](../fork-after-dark.js) and `afterHoursModes` in [game-config.js](../public/game-config.js).

### Quiz supply after existing fact-family deduplication

The following numbers are the supply returned for each requested format by `makeQuestions(category, largeCount, new Set(), format)`. Mixed counts can be **less than the sum of format columns** because related versions of the same fact are suppressed. Do not add these columns or topic totals and call the result a global independent-question count.

| Topic | Choice | Boolean | Estimate | Order | Mixed unique |
| --- | ---: | ---: | ---: | ---: | ---: |
| General | 69 | 33 | 13 | 5 | 120 |
| History | 71 | 33 | 5 | 5 | 113 |
| News | 45 | 15 | 5 | 5 | 70 |
| Christmas | 60 | 33 | 5 | 5 | 102 |
| Entertainment | 71 | 33 | 5 | 5 | 114 |
| Sports | 69 | 33 | 5 | 5 | 112 |
| Geography | 75 | 33 | 5 | 5 | 118 |
| Science | 70 | 33 | 5 | 5 | 113 |
| Food | 68 | 33 | 5 | 5 | 111 |
| Music | 73 | 33 | 5 | 5 | 116 |
| Books | 73 | 33 | 5 | 5 | 116 |
| Technology | 69 | 33 | 5 | 5 | 112 |
| Art | 70 | 39 | 6 | 6 | 121 |
| Games | 58 | 40 | 9 | 6 | 112 |
| Animals | 57 | 38 | 5 | 5 | 105 |
| Space | 69 | 38 | 5 | 5 | 117 |
| Language | 60 | 33 | 6 | 6 | 105 |
| Maths | 64 | 37 | 10 | 10 | 120 |
| Football | 110 | 50 | 6 | 5 | 171 |
| NBA | 110 | 50 | 6 | 5 | 171 |
| NFL | 110 | 50 | 6 | 5 | 171 |
| NHL | 110 | 50 | 6 | 5 | 171 |
| F1 | 110 | 50 | 6 | 5 | 171 |
| Olympics | 110 | 50 | 6 | 5 | 171 |
| Disney | 115 | 50 | 6 | 5 | 176 |
| Superheroes | 110 | 50 | 6 | 5 | 171 |

There are 26 named topics plus Mixed Bag. News is the shallowest unique pool; most topic-specific estimate/ordering pools have only five entries. The content programme should therefore start with More or Less, historical-panel Rare Find, News, and estimate/ordering depth. Continue toward the owner's broader aim of 200 or more genuinely distinct reviewed questions per topic in manageable batches. Do not manufacture variety by paraphrasing a fact or multiplying numerical templates.

Selection and deduplication live in [questions.js](../questions.js), lines 592–620 and 637–669. [question-supply.test.js](../test/question-supply.test.js), lines 15–22, checks supply for offered match lengths; these counts alone do not prove a failed minimum-content gate. Change `factsCheckedOn` in [content-date.js](../public/content-date.js) only after the documented full review required by that file. Date-sensitive prompts should name their year or season.

## 5. Reliability, presentation and records

### Verify complete evenings, not isolated screens

Prioritise Fire Stick plus Android/iOS phones, with phone backgrounding, interrupted connectivity, host reload, rematch and a Game Night transition. Include small screens, phone landscape, readable TV distance and low-end graphics fallback. Measure pacing before advertising durations. The general room ceiling of 300 in [game-config.js](../public/game-config.js) is a configured limit, not evidence of a 300-player load test.

Recovery already exists. [room-handover.js](../room-handover.js), lines 4–10, explains the encrypted TV-held room copy; it requires `ROOM_SEAL_KEY` and an open TV. [server.js](../server.js), `resumeTimers`, restores authoritative timers. New games must join that lifecycle and retain private-state filtering; “add reconnect” would incorrectly imply there is no existing solution. This audit did not inspect the live key configuration or prove recovery on physical hardware.

Game Night also already provides queues, presets, group-size filtering, same-room changes and stars: [public/game-night.js](../public/game-night.js), lines 4–15, 44–68 and 88–108. Current assets include guides across all 27 registered games and Marble, with corresponding narration. Prioritise consistency and missing-case review before generating replacements. Keep captions, readable instructions and optional sound; phones should keep the current action obvious.

### Statistics and Rookie Quest identity

Follow the dedicated [player profiles and statistics roadmap](PLAYER_PROFILES_AND_STATS_ROADMAP.md). Current rooms are held in a server Map ([server.js](../server.js), line 40), Game Night standings are room-scoped, and [question-history.js](../public/question-history.js), lines 19–30, stores device-local repeat avoidance. The sealed recovery copy is not a durable statistics database.

First define accepted game starts/completions, answer attempts and achievements, each with a stable counting identity and game/rules version. Deduplicate across retries, reconnects and restored rooms. A three-heat match remains one completed match; opening a tile is not playing it. Keep optional personal records separate from aggregate popularity, and never use nicknames as reliable permanent identity. Private answers, roles, hands, ballots, tokens and recovery snapshots do not belong in usage events.

Editorial **New Game** and **Updated** labels can precede analytics. **Top 5/10** and **Most popular** require real eligible data, a visible period and enough activity; they cannot be inferred from impressions or invented launch numbers. Preserve guest play, avoid moving the wheel during selection, and show historic skill records with sample sizes. “Rookie Quest presents Jambaloop” should become a consistent brand relationship across welcome, download and rectangular Fire TV artwork without crowding game controls.

## 6. Distinct new-game shortlist

| Order | Concept and distinct contribution | Preparation needed before a tile |
| --- | --- | --- |
| **Now** | **Bank:** the creator's higher/lower card-risk game, with saved bank, unbanked run and final push | Complete the isolated package described above; playtest the provisional Joker count |
| **Next** | **Word Weld:** solve two clues and join their answers through an overlap; older documents also call this Word Fusion | Select one name; build a reviewed, unambiguous clue/answer bank and explicit accepted normalisation; prove the loop on TV and phones |
| **Then** | **Sketch Relay:** privately alternate drawings and interpretations, then reveal the evolving chain | Private handoffs, drawing accessibility, bounded chain lengths and a satisfying shared reveal; distinguish it from live Sketch Sprint |
| **Then** | **Question Vault:** a cooperative group shares ten yes/no questions to identify the rotating Keeper's secret object | Vetted objects/aliases, question-budget boundaries and private Keeper state; the existing provisional brief recommends 120 objects |
| **Later** | **Mystery Market:** manage finite fictional coins through sealed bids for authored mystery lots | Clear value clues, fair rotating tie priority, budget integrity, hidden bids and economy simulations; original brief suggests 35 lots |

These are development proposals, not additional released games. See [the expansion roadmap](GAME_EXPANSION_ROADMAP_2026.md), Word Fusion and Sketch Relay entries, and [the next-wave portfolio](GAME_CONCEPTS_NEXT_WAVE_2026-11-24.md), sections A–C. Question Vault is tracked as issue #49; Mystery Market as #48. Their scoring and balance remain provisional.

Add content packs where they preserve a coherent game: **Caption Contest** within Punchline Party, **Sound Scene** within the quiz/audio formats, and **Memory Gallery** within a possible Picture Perfect collection. Evaluate Doodle Detectives as a drawing mode before creating a separate tile. Courtroom needs evidence-constrained argument to distinguish it from Floor Time; Mind Spectrum needs a clear difference from Shade; Letter Panic needs more than a timer/pass loop to differ from Hot Potato. Traditional card games can follow one at a time after Bank proves the shared card presentation.

## 7. Evidence and handoff rules

This plan preserves the verified 28-game baseline. Older references to 18/19/24 games, three narration files, unresolved Bank starter scoring, or “new” Bloodmoon/More or Less/Sketch Sprint are historical snapshots. Update planning documents as their corresponding work is completed, but use current source and the latest creator rules when implementing.

Record **prepared, tested, integrated, merged and deployed** separately. For each quality release, report the concrete change, the issue it resolves, the meaningful checks performed and any remaining physical-device or group-balance uncertainty. For new rules options, report them as proposals until playtests establish their value. This makes the next release reviewable while preserving the user's aim: a varied, easy-to-run Rookie Quest game night with reliable phones, clear TV presentation and enough fresh content to return often.
