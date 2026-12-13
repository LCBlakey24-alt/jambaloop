# Tumble Tray: trivia coin-pusher brief

**13 December 2026 · owner request · documentation only**

## Status

**Update, 13 December 2026: approved by the owner for build and built on the branch `claude/over-the-edge`** with this brief's recommended defaults. Not merged, not deployed and not playtested with a real group. What was built, the decisions taken and the known gaps are in [the build record](OVER_THE_EDGE_BUILD_2026-12-13.md). No voice, film, theme or sting has been recorded.

*Original status (kept for history):* Brief for owner approval. Not approved for build. Not built. Building happens one game at a time after the physical test night; this is **build position 3 of 4** (after Pinfall Party and The Night Broker).

**Genre, not show.** The owner asked for "Tipping Point". This brief borrows only the general coin-pusher mechanic (drop counters, a moving shelf pushes them, counters over the front edge score), which predates that show and is common in seaside arcades. It uses **none** of the show's name, logo, catchphrases, tall glass cabinet, pegboard drop field, studio set, colour scheme or prize naming.

**Name.** The owner chose **Tumble Tray** on 13 December 2026 after the name-clearance check of 13 December 2026 (`docs/NAME_CLEARANCE_2026-12-13.md`, branch `claude/name-clearance`). The former working title was "Over the Edge", which an existing arcade pusher machine and a long-running role-playing game already use; the rename also removes the clash with the planned puck game "Edge Slide". The official register searches listed in that record are still to be run before any public release.

## One-line pitch

Answer questions to earn counters, choose one of four chutes, and watch the moving shelf shove counters over the edge for you, including the ones your rivals set up.

## Why it is distinct (uniqueness gate)

| Gate question | Answer |
| --- | --- |
| What do players do? | Answer a multiple-choice question; if right, choose a chute (1–4) for each counter earned. |
| What does it reward? | Knowledge to earn drops, then reading a shared, persistent tray: where are counters overhanging, and which chute will tip them? Earlier drops set up later ones, so the order and the tray's history matter. |
| Closest existing titles | **Marble Race** (shared deterministic physics, but watch-only with no decisions and no questions) and **Quiz Race** (trivia speed drives a kart). In Tumble Tray speed does not matter; a correct answer buys a decision in a shared physical space that carries over between turns. Also unlike **Dice Rally** (risk your score on dice) there is no wager. |
| Why a new game, not a mode? | No existing engine has a persistent shared physics tray where one player's move can pay out on another player's turn. |
| Original look and terms | A clockwork harbour tray seen at three-quarter view from the front: a brass moving shelf, a wooden bed, four short copper slides marked with shape, colour and number, enamel counters and one gold **Lighthouse token**. |
| Content upkeep | Uses the existing trivia banks and no-repeat history; no new content required. |

## Players and length

- **1–12 individual players** (solo with computer players). Teams setting for 9+.
- **Standard: 10 questions**, about 10–12 minutes for 6 players. Options: **Short (6)**, **Long (15)**.
- Topic and difficulty use the existing category and question-difficulty pickers.

## TV screen

- The tray fills most of the screen: the shelf sliding forwards and back, the bed, the front edge with a lit "drop" lip, side gutters.
- A top strip shows the question during answering; after the reveal, the drop order for this round ("Ayo ×1, Sam ×2, Lin ×1").
- During a drop: the current dropper's name and colour, their chosen chute lit, the counter falling and the push playing out; counters that fall over the front edge fly to that player's tally ("+3").
- Scoreboard with points and counters dropped. The Lighthouse token glows; if it falls, a short celebration.
- Reduced motion or no WebGL: a top-down 2D tray with the same result, and a short summary instead of a long push animation.
- Remote: D-pad for Start, settings, Pause and away-player controls.

## Phone screen

One current action at a time:

1. **Question:** four large answer buttons (the existing multiple-choice layout).
2. **Result:** "Correct: you earned 1 counter" or "Not this time".
3. **Your drop:** four big chute buttons (shape + colour + number: ● 1, ▲ 2, ■ 3, ★ 4) above a small static top-down thumbnail of the tray as it stands now. Tap one per counter.
4. **Watching:** "Watch the TV" and your running points.

Portrait 320px: chutes as a 2×2 grid of 72px buttons; landscape: a row of four.

## Round-by-round rules

1. **Starting tray.** The server lays about 70 counters on the shelf and bed from a per-game seed, plus the Lighthouse token near the back of the bed, then pre-settles the tray. Every viewer sees the same starting tray.
2. **Question.** Everyone answers the same question in parallel (the Classic Quiz flow, server deadline, optional timer off for No rush).
3. **Counters earned.** A correct answer earns **1 counter**; at Hard (levels 5–6) a correct answer earns **2**. Wrong or no answer earns none. The correct answer is revealed on the TV before drops.
4. **Drop order.** Players with counters drop in seat order, starting one seat later each round so everyone gets equally early and late drops over a rotation.
5. **A drop.** The dropper picks a chute for each counter (the second counter follows the first by one simulated second). The world is **frozen between drops** and only advances during a drop, so the shelf's position when a counter lands is set by the simulation, never by network timing.
6. **Drop window.** The server simulates two full shelf cycles (about 6 seconds), extended by up to 4 seconds while anything is still moving above a documented speed threshold. **Every counter that falls over the front edge during your window scores for you**, including counters someone else pushed to the brink.
7. Counters pushed into a **side gutter** are lost and score nobody.
8. **Landing.** Each chute has a nominal landing point. A small offset is added from a **server-private per-game seed** (drawn per drop index), so a drop is not perfectly predictable but is identical for every viewer and cannot be manipulated.
9. **End.** After the last question's drops, highest points wins. The tray is not refilled during a game (the starting 70 plus earned counters are plenty for 15 rounds).

### Formats

- **Everyone (default):** as above.
- **Head-to-head (2 players, or an optional final between the top two):** one question at a time; the first correct answer earns the drop (server receipt order, with a 250 ms tie band in which both earn one). A wrong answer gives the rival a free drop.
- **Teams (9+):** 2–4 teams; correct answers pool into team counters; a rotating team dropper chooses chutes; team score.

## Scoring and winning

- Each counter over the front edge in your window: **1 point**. The **Lighthouse token: 15 points** (one per game).
- Highest points wins; equal points are joint winners. Optional tie-break (owner decision): most correct answers.
- Game Night: podium stars from placings; bots never earn stars.

## Fairness, timing and authority

- The server owns questions, deadlines, correctness, counters earned, drop order, landing offsets, the simulation, scoring and winner. Phones send only answers and chute choices (with `dropId` receipts; a retry returns the stored result).
- **Answer speed does not matter** in the default format, so latency cannot cost anyone a counter. Head-to-head uses server receipt order with a tie band and is labelled as speed-based.
- **Deterministic physics:** a top-down 2D model of discs on two tiers (the shelf deck and the bed), a moving shelf whose back edge scrapes counters off its front onto the bed and whose front face pushes the bed's counters towards the edge. Fixed step (for example 120 per second), integer tick counting, a broad-phase grid for 80+ discs, and bounded windows. It is arcade physics (discs push but do not stack), stated plainly in the rules.
- **Same result for every viewer:** the server stores each drop's outcome and a compact replay track. The TV may re-run the shared simulation module for smooth animation (as Marble Race shares `heat.js`) but always ends on the server's recorded tray. The step loop uses only IEEE-exact arithmetic (`+ − × ÷`, `Math.sqrt`) so replays match across browsers.
- Drop order rotates, so no seat always benefits from others' set-ups.

## Privacy

- Answers stay private until the reveal (existing quiz rules); the TV is neutral during answering.
- The landing seed is server-only and never sent or logged. The tray itself is public.
- Nothing logged beyond anonymous errors.

## Reconnects and absent players

- Plain room data: `room.edge = {round, tray:{discs:[...], shelfPhase, tick}, order, pending, drops:Map, seedState, scores}`. A refresh resumes the same step; an accepted chute choice is never asked again.
- **Away dropper:** within the 18-second presence grace the TV waits. After it, the TV host (or captain while the TV is gone) can **Drop later** (their drop moves to the end of this round, no penalty) or, if they still have not returned by the end of the round, their counters are **kept for the next round**. Counters still unused when the game ends are simply unused.
- Absent players miss questions (no counters) but keep their points; placings include only players who answered at least one question (eligible entrants).
- The question deadline already uses `watchDeadline` (re-armed in `resumeTimers`). New timers (drop replay, away-dropper wait) go in `TRANSIENT` in `room-handover.js` and are re-armed in `resumeTimers` from stored `until` times. The frozen tray makes a restore exact: nothing moves between drops.

## Bots

- Host-added, labelled "Computer", never earn Game Night stars; count toward any minimum, but one human is always required, and one human with only bots is practice for Game Night.
- **Answering:** the shared quiz-bot rules in [the computer players brief](BRIEF_COMPUTER_PLAYERS_2026-12-13.md) (accuracy by bot level and question level; realistic think time).
- **Choosing a chute:** **Easy** random; **Medium** the chute whose landing area has the most counters near the front edge in the public tray; **Hard** simulates each chute from the public tray using the **nominal** landing point (never the secret offset) and picks the best, with a little noise so it is beatable.

## Accessibility

- No timing skill. Large shape+colour+number chute buttons, text results ("3 counters fell: +3"), colour never the only cue, captions for sounds, no sound needed.
- Reduced motion gives the 2D tray and a quick summary. Fire TV 1280×720 with D-pad only. Screen-reader labels for chutes and results.

## Content and art needs

- **Questions:** existing trivia banks via `makeQuestions` with the room's `seen` set and `rememberTriviaFact` (unseen first, oldest repeat next), honouring the selected difficulty band without silent fallback. Family only; **not After Hours**.
- **Original art:** tray, shelf, bed, slides, enamel counters, Lighthouse token, harbour backdrop. Do **not** reuse the Marble Race kit (its Variation B look belongs to Marble Race). Any new pack is recorded in [BRANDING_ASSETS.md](BRANDING_ASSETS.md) first, CC0 preferred, for this game only.
- **Audio:** counter clinks and a falling cascade; CC0 sources recorded. No new voice audio promised.

## Reuse of existing code

- **From Marble Race:** the fixed-step, integer-tick approach; the seeded generator (`seededRandom`); keeping the world as plain data and re-attaching it after a handover (`attachHeatWorld`, `resumeMarble`); sharing one simulation module between server and TV; the flat 2D fallback idea; the browser budget script pattern (`scripts/marble-course-budget-browser.mjs`). Marble's track dynamics, courses and camera are track-shaped and **not** reusable.
- **From quizzes:** question selection and no-repeat history (`questions.js`, `related-trivia-facts.js`, `room.seen`), the answer/reveal flow and deadlines (`watchDeadline`).
- Receipts and freshness (`bank-game.js`), presence and captain cover, results and Game Night outcome.

## Risks and open questions for the owner

1. **Default format:** Everyone answers in parallel then drops in turn (proposed), or head-to-head as the main format?
2. **Counters per correct answer:** 1 (2 at Hard), or a speed bonus (which brings back latency questions)?
3. **Who scores a fall:** whoever's drop window it falls in (proposed, enables "stealing"), or the player who first pushed it?
4. **Lighthouse token:** worth 15? One per game, or a new one released halfway?
5. **Side gutters:** lose counters to the sides (proposed, realistic), or rails all round?
6. **Length:** 6 / 10 / 15 questions with 10 as default?
7. **Hard bot:** allow its public-tray look-ahead, or keep Hard to the Medium heuristic with better answering?
8. **Name:** decided 13 December 2026: **Tumble Tray** (formerly "Over the Edge").
9. **Physics realism:** accept 2D "discs push, no stacking" arcade physics for the first version?

## Tests to write when built

- Simulation: identical inputs give bit-identical trays over 1,000 runs; render rate has no effect; every window ends within its cap; gutters remove and never score; a counter crossing the front line scores exactly once.
- Fairness: drop order rotates; landing offsets come only from the server seed; a frozen tray does not move between drops or across a sealed handover.
- Scoring: falls credited to the window owner; Lighthouse value; ties; counters carried over for an away player; eligible entrants only in placings.
- Quiz: no-repeat selection, strict band, answer privacy until reveal, retried answers and chute choices idempotent.
- Recovery: refresh mid-drop and mid-question; Drop later; restore during a replay re-arms its timer; new timers in `TRANSIENT`.
- Bots: labelled, Hard bot never reads the landing seed, never in the Game Night ledger.
- Performance: 80+ discs on a Fire TV-class browser using the budget script pattern; no-WebGL fallback.
- Browser: 320px portrait, landscape, TV 1280×720 with D-pad only, reduced motion.

## Rough build size and order

**Large** (a new two-tier pusher simulation, tuning so pushes feel satisfying, and replay). **Build position 3 of 4.**
