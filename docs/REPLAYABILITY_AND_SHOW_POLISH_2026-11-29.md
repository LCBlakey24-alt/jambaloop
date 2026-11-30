# Replayability and show presentation — 29 November 2026

## Approved scope

The creator approved the proposed improvement sequence after reviewing the current release. This first implementation batch contains:

1. A targeted expansion of Easy estimation and ordering questions, with source review and an audit of the affected existing pools.
2. Bank's current-turn card trail and clearer presentation of accepted predictions, banking, losses and victory.
3. Optional Punchline Party entry spotlights and controlled result reveals.

The starting point is merged/live `b4380d258817ff141bd7fe318e6520041516ee32` (PR #190). The clean baseline passed all 801 Node tests. This record describes implementation and local verification; the accompanying pull request records exact-head CI, the merge commit and the observed production deployment after those operations complete.

## Content

The edition adds **80 source-reviewed Easy questions: 37 estimates and 43 orderings**. Counts below come from actual selectors after deduplication. Every chosen pool supports two fresh five-question games before needing to reuse its earlier questions.

| Format | Topics | Before → after, per topic |
| --- | --- | --- |
| Estimate | General | 5 → 10 |
| Estimate | Animals, Space, Music, Games | 2 → 10 each |
| Order | General, Food, Science, Sports | 2 → 10 each |
| Order | Games | 3 → 14 |

So Close and Way Off's shared mixed Easy estimate supply grows from **40 to 77**. The additions stay within levels 1–2 and existing selectors preserve the requested band after history exhaustion. Tests select every new row through the ordinary quiz and exact-grade Board Race paths and every estimate through the shared estimate selector.

Every addition needs clear units or ordering criteria and honest provenance. New questions use existing difficulty filtering and no-repeat selection. This is not a replacement question engine or a promise of endless non-repetition. A bounded source review of the new and affected content does not move the whole-library `factsCheckedOn` date.

The [new-content review](EASY_REPLAY_CONTENT_REVIEW_2026-11-29.md) records source evidence and editorial decisions. An [independent review of all 24 existing questions in these pools](EXISTING_EASY_CONTENT_REVIEW_2026-11-29.md) found their answers supported, with no corrections needed. During review of the additions, three overlapping numerical facts were replaced; the final pack contains 80 distinct prompts and IDs.

## Bank

The TV follows the current run through a compact trail of cards already exposed during that turn. It shows the last six cards and an honest total for longer turns. The opening card and replacement remain zero-point cards. The trail resets for the next turn, and a restored older room can show its known current card without inventing missing history. Phones show the current card and accepted choice feedback, retaining large Higher, Lower and Bank controls at 320 pixels wide.

Accepted Higher/Lower choices receive clear feedback. Ordinary flips remain brief; banking, run loss, a Joker and victory have distinct presentation. The active phone's controls remain immediately available. Reduced motion shows the settled state. Mere presence changes, retries and repeated renders must not replay effects.

The creator's existing rules, scoring, deck handling, one/two-Joker setup and final-five banking boundary remain unchanged. No future card or server-private deck data enters the public trail.

## Punchline Party

The existing gallery and instant-results flow remain the default. The TV host or captain can choose **Use TV spotlights** during writing or voting, moving through the fixed shuffled entry order while every phone retains its complete anonymous ballot. A clear position indicator and **Show all entries** control keep large rooms manageable. Returning to the TV gallery keeps staged results enabled. During writing, **Use gallery and instant results** opts out for the match.

Once voting closes, optional results progress through short, explicit reveals with Skip to all results always available. Author identities and vote totals are released by the server at their permitted step. Scores are held until the results finish so rankings and team totals cannot disclose an unrevealed outcome. Completion and skip award points once. Reconnection resumes the server's current step; presentation does not introduce a new running timer.

All tied round favourites receive equal recognition. Keyboard presenters can repeatedly press Enter; after the last reveal or skip, focus moves to the next-round/final-results control. The changes preserve the existing family and optional After Hours decks and do not alter Fill the Blank or Fork in the Tracks.

## Verification

- Baseline: `npm ci` and all 801 Node tests passed before edits (Node 24.22.3 locally; CI uses Node 22).
- Bank: 53 targeted engine/room/HTTP/presentation tests passed, including future-card privacy and sealed-room handover. The browser checked 12-player TV layouts, 320/390/landscape phones, every outcome, final banking boundary, exactly-once card effects, reduced motion and silent phones.
- Punchline: 45 combined focused tests passed. Its browser completed a 12-player, three-round match with full phone ballots, author/vote/score privacy, captain control, tied favourites, double-point finale, partial-reveal refresh and repeated keyboard advancement. TV sizes included 1280×720, 1920×1080 and 1024×768; phones included 320×568 and 844×390.
- Integrated legacy browser checks passed for Bank, legacy party, Fill the Blank, phone ballots and screen transitions. The checks exposed and fixed a body-read race on successful Bank HTTP 204 responses and an owned CSS entrance that survived reduced-motion cancellation when paused through the Web Animations API.
- Integrated Node suite: **821/821 passed**, with zero failures, cancellations or skips (84.1 seconds, Node 24.22.3). The five replay-edition tests verify every new row's selection and answer key, strict Easy filtering, fresh-history games, exhaustion and duplicate-fact boundaries. The existing verified-choice `questionAudit()` reports zero structural issues; actual selected pool counts match the table above.
- Syntax checks passed for all 20 changed JavaScript files; `git diff --check` is clean.
- The release pull request records subsequent exact-head Node 22/browser CI, merge and production read-back. This pre-merge document alone does not establish that a build is live.

Automated checks do not establish real-group pacing or physical Fire TV compatibility. The next group playtest should compare clarity, reading time, skipped reveals and which games people choose to replay.

## Following batches

The remaining proposed improvements are recorded here so the next session can continue without re-creating this plan:

- Game Night entries retain chosen settings, with an explicit night-wide pace preference where supported. Implemented in the [30 November Game Night update](GAME_NIGHT_SETTINGS_AND_RECAP_2026-11-30.md).
- An end-of-night recap shows every participant and factual match outcomes, preserving ties and existing scoring rules. Implemented in the same update.
- Marble Race occasionally features close battles outside the leading three and can replay a genuinely close recorded finish.
- Brain Ladder offers optional private practice answers after elimination, outside scoring and completion requirements.

Later gameplay experiments include a two-card Fill the Blank finale, an optional Fork in the Tracks invitation to make a case, and factual captions within Quiz Race's existing replay. These are follow-up designs, not features delivered by this batch. Accounts, usage tracking and additional game tiles are outside this release.
