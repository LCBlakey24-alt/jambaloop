# Source quality, Sports variety and delayed commentary — 1 December 2026

This continues the owner's handoff after PR #200. The initial checkout was
`12f8f2a`; PR #200's original Sports pack arrived concurrently at `2d44af2`
and was integrated before this batch was finalised. The overlapping oche
question was removed from the new work. No new game tile or paid service is added.

## Content before and after

All Sports counts below come from the actual `settingsOptions` selector with
`mode: 'classic'`, `category: 'sports'`, `difficulty: 'standard'` and the named
format and question-difficulty band.

| Pool | Handoff checkout | Completed PR #200 | This batch |
|---|---:|---:|---:|
| Sports multiple choice — Easy | 25 | 31 | 36 |
| Sports multiple choice — Medium | 30 | 33 | 42 |
| Sports multiple choice — Hard | 14 | 31 | 37 |
| Sports true/false — Easy | 12 | 16 | 19 |
| Sports true/false — Medium | 12 | 16 | 23 |
| Sports true/false — Hard | 9 | 16 | 18 |
| Depth 4 records with primary corroboration | 112 | 112 | 206 |
| Depth 4 Wikipedia-only records | 94 | 94 | 0 |

This batch adds **32 distinct Sports questions**: 20 multiple choice and 12
true/false. The true/false additions are balanced six true and six false.
They cover boccia, goalball, rowing, curling, fencing, cycling, dressage,
volleyball and squash, with one precisely scoped darts rule. The original
wording, opened primary pages, evidence and scope are recorded in
`verified-sports-2026-12-01.js`.

Difficulty was reviewed independently. Nine of the multiple-choice additions
are Medium and six are Hard; the five Easy additions remain Easy. Four
initially Hard true/false ideas were graded Medium after review. These are
editorial grades, not player-calibrated difficulty measurements. The combined
Sports level-1 multiple-choice pool is 12 and level-6 is 11, preserving Board
Race's twelve-question bounds. No numeric multiple-choice question is added.

The refreshed inventory is `CONTENT_INVENTORY_2026-12-01C.json`. Relative to
the completed PR #200 snapshot, the shared Mixed Bag selector changes as follows:

| Selector | Before | After |
|---|---:|---:|
| Multiple choice, all levels | 1,594 | 1,614 |
| True/false, all levels | 793 | 805 |
| Mixed formats, all levels | 3,408 | 3,440 |

Do not add these rows together to make a marketing total: the mixed selector
deduplicates across formats and excludes Christmas and specialist packs.
Family and After Hours party-bank counts are unchanged by this follow-up.

## Primary-source review

All 94 formerly Wikipedia-only records now cite opened primary or official
evidence: Art 7, Books 22, Music 22, Technology 5, Entertainment 16, News 7
and Christmas 15. Their IDs, answers, grades and numeric ranges are preserved.
The evidence metadata is in `verified-depth-4-primary-2026-12-01.js`; access
limitations and editorial notes are in `DEPTH4_PRIMARY_SOURCES_2026-12-01.md`.
No unresolved record remains in this bounded set.

Two prompts needed a consistent chronology:

- Internet services now ask when their earliest versions began operating,
  including restricted trials, rather than mixing company formation,
  domain registration and unrestricted public availability.
- The 2024 elections question now asks for the main polling date, using India's
  first phase and explicitly excluding early and postal voting.

Both retain their old persistent replay IDs, so players' saved history still
recognises the corrected questions. The source review also corrects the
802.11b publication year, carol composition dates, the statue-height scope
and unsupported precision in art/publication metadata. The answer orders do
not change. `public/content-date.js` and the whole-library `factsCheckedOn`
date remain unchanged; this is not a full-library fact check.

## Delayed commentary

The new voice routing selected a line before a timeout and played it without
rechecking the current room. A behavioural regression reproduced stale
commentary after a room/phase change and an injected After Hours fixture
playing after a switch to Family. No adult staged recording exists in the
current recording catalogue; the fixture tests the routing boundary without
creating or promoting audio.

The timeout now confirms the original TV session, public game moment,
timeline and After Hours setting before playback. Hidden or reconnecting
screens stay silent. Presence and answer-count updates preserve a valid line;
a subsequent accepted Bank/card action supersedes its stale commentary.
No server timer, room-restore format or secret projection changes.

The same review reproduced stale Board finish and generic quiz-result calls
after switching between rooms with matching game/round/phase numbers. Those
older callbacks now use the same guard. Their valid-current-room controls still
play through normal presence updates.

## Validation

- A clean `npm ci` and the original full Node 22 baseline passed: **1,181 tests**.
- The Sports selector regression initially failed in five of six cells on
  `12f8f2a`; the completed upstream Sports pack and this extension pass it.
- All six new source/wording/history regressions failed before the corrections.
  The integrated content, replay-history, numeric-balance and Board Race checks
  now pass **43/43**.
- The delayed-commentary regression first produced **4 failures and 1 passing
  control**. The Board/quiz follow-up then reproduced two more stale-room cases.
  All **39** selected voice/moment/playback/show-moment tests now pass, including
  **8/8** delayed-commentary regressions.
- Existing recovery and privacy checks pass **58/58**, including sealed room
  handover, stream replacement, secret roles and hands, the future Bank deck
  and After Hours restore consent. The all-games handover test restores each
  game's first live phase; it does not prove every later phase to completion.
- The first integrated fresh full run passed **1,209/1,209** tests. The final
  full run also includes the three additional Board/quiz regression cases.
- Local real-screen checks passed: phase screens at 1280×720, 1920×1080 and
  320×568; the TV matrix produced 60 captures across 30 modes with zero warnings
  and checked their 30 phone controllers at 390×844; short-phone and play-control
  suites also passed. The phase suite's tied Knockout run stayed in question
  phase, so that particular run did not check its final-results screen.

The release gate is a fresh `npm ci`, full `npm test`, relevant real-browser
suites and green CI on the final PR head. The PR's validation record reports
their final results, separately from merging and deployment. Browser checks
include screen phases, every TV game at 720p/1080p, short phones, phone landscape,
reduced motion and the affected commentary path. A manual Render deployment is
followed by comparing the live `x-jambaloop-build` header with `main`.

## Still requiring people and devices

- A physical Fire TV: remote control, performance, wake/sleep and native launcher icon.
- Real phones sleeping and reconnecting on an ordinary home network.
- Group playtests for pacing, perceived difficulty, ties and humour.
- Listening to PR #200's existing new recordings on the actual TV speakers.

No ElevenLabs recording was requested or generated in this batch. The staged
26 December batch remains unrecorded and requires the owner's separate go-ahead.
