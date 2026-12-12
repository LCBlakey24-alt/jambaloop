# Jambaloop: catalogue audit and handoff decision
**11 December 2026 · inspected main `e77c2b2` · review only; no gameplay or deployment changes**

## My call

**Don't add another full game before going back to Hardwood Dynasty.** Jambaloop already has 30 registered games plus Marble Race. Its biggest gains are a fair scoreboard, reliable room transitions and a test night on actual hardware. Adding another trivia or prompt game won't fix those.

Do one bounded Jambaloop finishing pass: fix Hot Potato's absent-seat awards, free abandoned Marble picks without punishing brief disconnects, and run a small real-device night. Leave the 24-marble build and Pinball Plunge in draft if they don't clear their own gate. Then switch to Hardwood Dynasty's **GM-mode season rollover and save/reload**, not player mode or another visual redesign. If Lewis wants a new Jambaloop game later, my first choice is **Escape Together / Signal Panic**, with one 2D co-op mission.

### What the review can and cannot establish

- Checked the [current registry](../released-games.js), [rules/capacity configuration](../public/game-config.js), assembled content banks, room and race code, published issue/PR status and the existing [quiz](BUG_HUNT_QUIZ_2026-12-09.md) and [party](BUG_HUNT_PARTY_2026-12-09.md) browser audits. The prior all-catalogue audit was integrated through [#222](https://github.com/LCBlakey24-alt/jambaloop/pull/222); its dated write-ups describe their original worktree, not the current status. No claim that this pass reran 31 complete human playthroughs.
- This pass: **207 focused Node 22 tests passed** on the clean rerun, covering the catalogue, Hot Potato, Spot the Bluff, Catch Up, Fork, Quiz Race, Bloodmoon, Bank, Relic Riot, Colour Circuit, Marble and shared scoring/recovery. Node's inherited proxy option emitted a warning that failed nine stderr-sensitive assertions in the first run; rerunning without that environment option passed all 207. No app code was changed to obtain the clean run. Local Chromium completed four Game Night rehearsals (6/12 simulated seats), Hot Potato and Spot the Bluff at four, Colour Circuit at two/eight, and a Marble D-pad and layout check. These are not a physical-device pass.
- Latest merged Jambaloop PR observed was [#230](https://github.com/LCBlakey24-alt/jambaloop/pull/230). [#232](https://github.com/LCBlakey24-alt/jambaloop/pull/232) is the separate 24-racer draft; [#224](https://github.com/LCBlakey24-alt/jambaloop/pull/224) is older and overlaps shipped work. Do not merge it wholesale. This report is documentation on #231.
- The public playtest was last independently verified on the same commit earlier; attempts to fetch it in this audit did not return a page. Cloud timeouts alone do not establish a public outage. Fresh browser rehearsals below ran against a local copy, not Render or anyone's physical TV.
- Inventory counts are selector output, not a factual or editorial certification. Mixed Bag has 4,704 retrievable mixed-format fact identities; its category excludes specialist packs and Christmas. Do not sum format/band counts and call that a unique total. The inventory found no empty or thin supported trivia combinations under its thresholds; that does not guarantee every topic is equally replayable.

## P0 · Finish before the project handoff

1. **Confirmed Hot Potato bug: absent seats can win.** An earlier local room reproduced one absent player receiving a win and three stars when two people played a timed single potato. Current `server.js` still starts ranking from retained seats. Lock an eligible entrant set when scoring begins, keep it across short reconnects, and use it for both the results and the Games Night ledger. Cover one and three potatoes, ties, a true reconnect and the same settlement twice. Normal four-player play can pass while this edge case fails. **Status (12 December 2026): fixed with regression tests in [#233](https://github.com/LCBlakey24-alt/jambaloop/pull/233), merged and deployed.** See [the record](HOT_POTATO_ELIGIBLE_ENTRANTS_2026-12-12.md).
2. **Confirmed Marble lobby bug: a departed pick can block the grid or race without its player.** The local reproduction had one of two locked racers marked away before launch; the host couldn't free it but the heat could start. Release only pre-start abandoned picks after a clear grace period or an explicit safe removal. A reconnect inside grace retains the pick; a race already underway is not resimulated. Require two eligible racers to start, confirm an available new pick can be claimed, and retain TV/phone results. **Status (12 December 2026): in branch `claude/marble-abandoned-picks` only, not merged or deployed. See [the record](MARBLE_ABANDONED_PICKS_2026-12-12.md).**
3. **Run one physical 4–6-player family night**, roughly 30 minutes, preferably on the actual Stick plus Android and iPhone if available. Try an ordinary join by code, a QR join, one person who hasn't seen the guide, an accidental back/sleep on one phone, a rematch and a switch between unrelated games. Nobody needs 24 friends or a new app to run this baseline. Note device, current build, time to first answer, first sticking point and whether it stopped the group.
4. **Put feedback in reach.** Verify there is a clear way for invited testers to report a problem. The support page documents the invite organiser as the fallback where no public contact is configured. Start there for family testing; add one approved feedback route before a wider public push. Ask for game, device, what they did and what happened. No room keys, hidden answers, pictures or contact details required.
5. **Close out or narrow stale backlog entries after checking acceptance.** So Close [#64](https://github.com/LCBlakey24-alt/jambaloop/issues/64), Bloodmoon [#43](https://github.com/LCBlakey24-alt/jambaloop/issues/43), Sketch Sprint [#31](https://github.com/LCBlakey24-alt/jambaloop/issues/31) and Spotlight Wheel [#16](https://github.com/LCBlakey24-alt/jambaloop/issues/16) already have registered modes. [#40](https://github.com/LCBlakey24-alt/jambaloop/issues/40) already has much of the pacing it requests; preserve formats and focus it on actual gaps. [#41](https://github.com/LCBlakey24-alt/jambaloop/issues/41) isn't simply “no recovery”: it is conditional on configured sealing, viable checkpoints and host recovery. No issue was closed in this audit.

## Every game: what to test or improve next

The limits below, where called out, are configured caps rather than a promise about real-device crowd sizes. “Verify” means a playtest/regression target, not an alleged bug.

| Game | Preserve, verify or improve |
| --- | --- |
| Classic Quiz | Rehearse choice, true/false, ordering and estimating from one private test quiz. Late phone, long answer and timer-off cases need correct reveal and standings; don't repeat earlier facts until the eligible pool is exhausted. |
| Spin the Wheel | Keep the TV animation and fallback tied to one server-owned spin. Test a captain retry, reduced motion and no double-turn when a remote is pressed twice. |
| Board Race | Stick with eight configured individual pieces; test pieces sharing one square, three/four-team readability and the rollback to a usable 2D view. Larger individual fields are optional, not a prerequisite. |
| Dice Rally | Make sure current roller and score stay legible from the sofa. Test the same rolled result in 3D and fallback, and rejoining during a roll without a second award. |
| Knockout | Check a life loss, late join/spectating, last survivor and tied elimination against the final ladder. The TV should clearly tell eliminated players what they can do next. |
| Punchline Party | Test a long anonymous ballot on short phones, missed vote and ties, then verify reveal identities and Game Night scoring. Grow prompt quality rather than adding another answer-voting tile. |
| Fill the Blank | Keep private hand and stable card selection through refresh; try the longest multi-line reply, someone temporarily away and a tied vote. Do not conflate hundreds of reply cards with prompt count. |
| Fork in the Tracks | Test one full Driver rotation, balanced team changes and absent-seat handoff. Sample awkward long combinations across helpful, sabotage and final-defence cards; they should still read sensibly together. |
| Spot the Bluff | Formats and optional discussion already exist. Check whether first-time players understand when to speak and vote; rejoin between aggregate votes and unmasking. Keep the secret prompt/role and tied escape rule. |
| Bloodmoon | Try the five-player minimum and a larger group, including night action → restored room → day result. Only eligible players see private roles/actions; make the spectator and eliminated view clear. |
| Hot Potato | Fix eligible results first (fixed in #233, merged and deployed 12 December 2026), then test holder disconnect, paused countdown, last-second pass, practice vs scored play, and repeated expiry. Optional Game Night clocks mustn't disable the required catch clock. |
| Quiz Race | Separate skill-based trivia racing from watch-only Marble. Test its 12-racer cap, normal versus league results, a late phone and a saved match; measure readability before considering more racers. |
| Team Showdown | Verify team membership, moving an eligible player before the match, tied awards and returning to a room with a different game type. Show individual contribution without changing the team outcome. |
| Same Page | Keep private drafts intact while others submit, then reveal approved matches. Use real players to check if borderline near-matches are explained clearly rather than silently redefining matching. |
| Spotlight Wheel | Keep it distinct from the category-spinner mode. Rehearse rotating contestant/expert roles with someone away and pilot what is shown during an expert decision. |
| Brain Ladder | 600 calculated instances come from 40 templates. Test repeat fatigue at the template level, not just whether numbers changed; add a puzzle family only if this is a visible repeat. |
| Top Answers | Results should represent genuine room choices as designed. Don't present fictional audience polling as sourced survey results. Check ties, reveal pace and long responses. |
| Rare Find | Deepen rare hard panel clues if real groups exhaust them; current inventory has 12 hard panel prompts. Check fair accepted synonyms and borderline guesses before adding a similar word game. |
| So Close | Easy with no timer remains the quick start. Check ties and exact guesses, then staged marker/ruler readability on a real TV with one giant outlier. It's already a standalone game. |
| Way Off | Retain furthest/elimination logic; verify a tie and recovery right at the reveal or elimination decision. Treat it as a distinct rule set, not a copied So Close scoreboard. |
| Catch Up | Preserve equal active time and a fresh question set for both sides. Test an empty or disconnected side, two rapid answers and side standings, including ties and absent players. |
| Shade | Check the secret colour and word clue survive reconnect. Test an accessible way to navigate the board without exposing the secret colour or changing how guesses work. |
| Don't Look! | Check the clue-giver vs guessing-side views, short phones and accidental reveal after rotates or sleeps. Keep quick party play rather than adding a second near-identical charades mode. |
| Sketch Sprint | Existing fix keeps the live canvas through updates. Physical-test finger drawing, orientation change, reconnection and artist handover; make the shortest controller usable without covering the canvas. |
| More or Less | Keep default Easy 1–2, explicit higher bands, and repeat within the selected band. It is not Bank. Source-review dated comparisons instead of packing every playthrough with new trivia. |
| Grid Gambit | Test the tile lock and host/phone topic layout on long labels, plus a shared lead at the end. For twelve players, watch for excessive waits between turns. |
| Floor Time | Let a first-time four-person group play without coaching. Test pair selection and missing replies, then decide from real sessions if prompt reuse or long explanations is the bigger problem. |
| Bank | Keep the private shuffled deck and run vs saved balance. Test pair/Joker, final banking boundary and a disconnected player whose turn the host ends. Verify spectators never see undealt cards. |
| Relic Riot | Test first-turn comprehension using the shipped Field guide, then rejoin and rematch. Preserve 12 heroes, 2–12 players, protected first lap and private hands; use playtest evidence before redrawing every character. |
| Colour Circuit | Keep colour labels and shapes as well as hues. Try two and eight seats, last-card announcement, action-card clarity, private hand and one rapid retry. Good no-elimination warm-up. |
| Marble Race | Keep one shared, watch-only track, identical physics for cosmetic skins and matching server results. Live baseline is three courses and 2–12 racers; do not describe the separate 24-player draft or Pinball Plunge as live. |

## P1 · Make the existing library easier to play and replay

### Rooms, host controls and release confidence
- **01 — First-time host:** one clearly visible “Host a party” route, start disabled with the exact reason, guest/TV roles in plain English. Time first host click to first playable round.
- **02 — First-time phone:** QR and typed code both work, mistyped/expired codes explain themselves, and Join/Resume remain visible at short landscape sizes. Verify browser zoom, rotation and safe areas on physical devices.
- **03 — First-time game discovery:** put Fast start, Family, No typing, Two players and Bigger group shortcuts in front of the full catalogue only if the existing shelves prove confusing. Use the actual per-game requirements.
- **04 — Party-night presets:** curate a short low-pressure starter, not a new game. Try a simple quiz warm-up, Colour Circuit and a short Same Page or Spot the Bluff round if group sizes fit. Time how long people spend waiting rather than playing.
- **05 — Captain and TV loss:** test remote Back, going Home accidentally, losing the host mid-round and a reconnecting captain. Fail safely when nobody can restore the room instead of promising universal recovery.
- **06 — Genuine restarts:** verify a recent checkpoint restores the same timer/turn, result and room identity when configured. Also test unavailable, expired and declined restores. Do not expose answer data when showing recovery prompts.
- **07 — Stage transitions:** all first submissions remain locked, old actions can't write to a new round, and animation/captions never delay the only way to advance. Test one paced game, a card game, a shared drawing and a watch-only race.
- **08 — Game Night:** normalize scores to podium stars once; record which eligible players actually played. Exercise ties, skip, replay, no-rush exceptions, new team counts and late arrivals.
- **09 — Big-group claims:** keep 300 as an internal ceiling, not marketing. Test realistic public targets with synthetic clients off production first; observe join storms, response times, stale updates, reconnection and the TV's readability.
- **10 — Fire Stick delivery:** separate live web fixes from native app updates. Repo source reports 1.4; the older shipped APK inspected previously reports 1.1. Verify installed revision and signing/migration before recommending an APK swap. Test supported remote navigation, old install resume, media fallback and reboot. Don't tell hosts to reinstall just for a web change.
- **11 — Slow starts:** measure time to open the party and for a second phone to join when the service is cold or Wi-Fi is poor. If the screen waits, it should say what it's waiting for rather than inviting repeated taps.
- **12 — Maintainability:** split backlog by confirmed bug, verification and idea. When closing a duplicate, link its shipped replacement. Use focused PRs and a short status line: source, merged, deployed, browser-tested, physical-tested.

### Content, accessibility and polish
- **13 — Focus on shortage by format/level, not 500 of everything.** Current instrumented counts: 609 eligible So Close/Way Off estimates, 308 More or Less comparisons, 402 Family Top Answers prompts, 600 Sketch entries (360 standalone + 240 combinations). Most modes already have substantial material; short, popular or underrepresented categories are a better use of writing time.
- **14 — Start with replay quality.** Keep “unseen first, oldest eligible repeat next.” Test repeated use of the same topic/level after room restore, across different modes that share trivia and when local storage is blocked.
- **15 — Verify facts people will challenge.** Prefer dated primary evidence and independently written wording; check unit, year, ordering ambiguity and accepted answers. Record what actually got reviewed, not a blanket “fact checked” stamp.
- **16 — Make creative prompts good to read and use.** Deduplicate near-identical ideas, favour prompts new players can answer quickly, and test multi-card combinations and short answers aloud. Don't mix Family with After Hours content or enable adult material by default.
- **17 — Help someone learn without the owner.** One short written example for each key action. Guides are skippable, captions readable, no mandatory sound. Check that the phone explains its immediate action and the TV explains what happens next.
- **18 — Treat physical accessibility as its own pass.** D-pad focus, sofa legibility, short-phone buttons, safe touch, colour-independent marks where appropriate, and reduced motion. A Chromium viewport is not a Fire Stick.
- **19 — Don't re-record every guide.** Prioritise a few short British voice cues that repeat every night, with captions and mute. Remove stale wording before adding clips for rarely reached events. Full two-host commentary is later.
- **20 — Add a simple release note/feedback loop.** Each invited test round should answer one question: was the first thing to do clear, did a phone recover, and would they play it again? Collect one short issue instead of sending a long survey.

### Marble Race: a separate finish line, not the reason to hold Hardwood
- **21 — Keep the current 12-racer release separate from the 24-racer draft.** The 26-connection local run establishes one full room can finish on that candidate, not Fire Stick performance or production capacity. The starting rows on the three existing courses still showed a strong advantage in 24-racer simulations.
- **22 — Keep Pinball Plunge shared.** One line, 2–24 marbles, all free to cross the track and collide. No individual lanes, forced fillers, steering or hidden “catch-up” attached to a skin.
- **23 — Use per-start-slot reports.** The 24-marble Pinball prototype's broad groups looked close, but the independent audit found neighbouring spots at 94/25 wins out of 1,500 in one fresh bank. At four players, adjusted peg spacing reduced outside wins from 72.7% to 54.4% on the same seeds and preserved collisions in 1,499/1,500; it is not a transferable global fix or a fairness pass.
- **24 — Define what “fair enough” means first.** Compare win share and mean placement by individual spot on held-out seeds for each intended size, plus finishes, stall/recovery rate and colliding heats. Tune four and 24 first but validate intermediate sizes. Reuse neither the tuning bank nor three big averages as the release check.
- **25 — Keep 3D work cosmetic.** Three proofs first: glass ribbon, striped ceramic and speckled stone. Simplified TV markers still identify a marble in a pile-up. Verify that appearance doesn't affect physics or finishing order; prove the 2D fallback still works and then check moving-pack performance with the real Stick. No need to commission 24 unique meshes.
- **26 — Test the full experience only after the track gate.** When a candidate is served in the right environment, use a small physical group for phone POV, background/reconnect and rematch. Use synthetic clients locally for 24-player polling and seats. Don't round up 24 people for the hardware smoke test.

## New-game ideas: ranked by what they add

| Rank | Idea | Why or why not |
| --- | --- | --- |
| 1 | **Escape Together / Signal Panic** | The clearest gap: genuinely cooperative, with asymmetric clues on phones and a shared TV objective. One original 2D fictional escape-room mission, three puzzle stations, no account, no 3D budget, optional relaxed mode. Validate that one silent phone can't deadlock play and everyone gets a useful clue. [Existing brief](COOPERATIVE_DEVICE_PUZZLE_ROADMAP_2026-12-01.md). |
| 2 | **Edge Slide** | Gives players a short physical-skill game rather than questions or votes. Start with one shot per turn, one table and an overshoot/knock-off rule. Measure input latency and accessible alternatives before adding flashy physics. |
| 3 | **Question Vault** | Different co-op deduction built around yes/no questions, with little art required. Overlaps the cooperation audience; compare with Signal Panic rather than building both at once. [#49](https://github.com/LCBlakey24-alt/jambaloop/issues/49). |
| 4 | **Party Bowling** | Familiar and easy to explain, but shares the skill-game slot and requires more physics work. Reuse what Edge Slide teaches about phone control and spectators before deciding. |
| 5 | **Mystery Market** | A virtual-only secret auction offers a distinct strategy loop. Test whether bidding is understandable and fun with fictional coins and no real stakes. Defer until the main catalogue is stable. [#48](https://github.com/LCBlakey24-alt/jambaloop/issues/48). |
| Park | **Word Weld / Signal Jam** | Consider a small paper test only. The live word, bluff and deduction games already cover related situations. Give a new mode its own distinct decision and not just a new tile. [#29](https://github.com/LCBlakey24-alt/jambaloop/issues/29), [#30](https://github.com/LCBlakey24-alt/jambaloop/issues/30). |
| Park | **Secret Suspects** | It covers another form of deduction, but relying on real private stories raises moderation and consent overhead. If ever revisited, test fictional prompts first. [#42](https://github.com/LCBlakey24-alt/jambaloop/issues/42). |
| Park | **Profiles, achievements, ranked modes, public lobbies, paid editions** | Do not create accounts or support obligations just to make a family party more convenient. Guest play, rejoin, accessibility and a useful feedback loop come first. [Optional records plan](PLAYER_PROFILES_AND_STATS_ROADMAP.md). |

## Switch-to-Hardwood checklist

- [ ] Away players can't get unearned Hot Potato wins or stars; reconnecting eligible entrants retain what they earned.
- [ ] Abandoned pre-start Marble picks can be reclaimed safely, and started heats keep their results.
- [ ] One physical TV/phones rehearsal finishes a mixed playlist and a rematch without a forced room reset. Any launch-stopper gets written up; if hardware is unavailable, leave that as an explicit beta gate instead of waiting on all future work.
- [ ] The Jambaloop handoff keeps its live, draft and planned work separate. No promise that 24 racers, Pinball Plunge, premium 3D looks or a new game must ship before switching.
- [ ] In Hardwood's own project, start from the intended GM candidate and run a complete season through offseason → next opener → save/reload. Check club and player identity, budgets/contracts, calendar, roster and results once before adding breadth.

