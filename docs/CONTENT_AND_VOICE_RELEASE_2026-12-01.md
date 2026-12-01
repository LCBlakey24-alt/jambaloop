# Content depth, voice and fair scoring (1 December 2026)

This builds on the [30 November finishing release](GAME_FINISHING_RELEASE_2026-11-30.md), live at `12c2a0a`. The owner asked for:

- no massive advantage for any role;
- deeper topics;
- larger Family prompt banks;
- a re-check of answers that can change;
- full use of the remaining ElevenLabs subscription.

No game tile, account, paid service or runtime AI is added. Every recording is pre-rendered.

Detailed records:

- **Sourced facts:** [Depth 1](FACTUAL_DEPTH_2026-12-01_1.md) · [Depth 2](FACTUAL_DEPTH_2026-12-01_2.md) · [Depth 3](FACTUAL_DEPTH_2026-12-01_3.md) · [Depth 4](FACTUAL_DEPTH_2026-12-01_4.md)
- **Re-check:** [Time-sensitive answers](TIME_SENSITIVE_RECHECK_2026-12-01.md)
- **Prompts:** [Family prompts](FAMILY_DEPTH_2026-12-01.md)
- **Audio:** [ElevenLabs batch](ELEVENLABS_BATCH_2026-12-01.md), which includes the credit ledger

## Fair scoring for special roles

Rooms of up to four players score exactly as before, so the recorded guides stay true. The on-screen rules state the caps.

| Game | Before | After |
|---|---|---|
| Spot the Bluff | The bluffer earned +50 for every player fooled, plus +100 for escaping. With ten players their best round was 550, against 100 for a correct vote. | Fooling players is capped at +150 (three players' worth), so the best round is 250. The reveal shows the server's actual bluffer points. |
| Shade | The clue-giver earned 1 per guess on or beside the target: up to 27 with ten players, against a perfect guesser's 9. | The clue-giver's round is capped at 9, a perfect guesser's round. |

Tests: `test/spot-the-bluff.test.js` and `test/shade.test.js`.

## Questions and prompts

Counts come from `node scripts/content-inventory.mjs`, saved as [CONTENT_INVENTORY_2026-11-30.json](CONTENT_INVENTORY_2026-11-30.json). Unit types are reported separately.

| Pool | 30 Nov | Now |
|---|---:|---:|
| Ordinary estimates, easy/medium/hard | 281 (110/86/85) | **510 (170/170/170)** |
| Ordinary ordering, easy/medium/hard | 284 (114/85/85) | **514 (174/170/170)** |
| Ordinary true/false, hard | 139 | **149** |
| Ordinary shared trivia, all formats | 2,280 | **2,749** |
| So Close / Way Off usable estimates | 365 | **594** |
| Thin category × format × band cells | 1 | **0** |
| Family Punchline Party prompts | 312 | **410** |
| Family Fill the Blank prompts / reply cards | 303 / 358 | **404 / 445** |
| Family Same Page prompts | 302 | **404** |
| Family Spot the Bluff prompts | 307 | **425** |
| Family Top Answers polls | 302 | **402** |

- **All 26 named topics** now hold at least 10 estimate and 10 ordering questions in every difficulty band. That took **734 new records**: 150 + 263 + 115 + 206 across the four depth packs.
- **Provenance:**
  - **Verified:** records checked against an official or authoritative page carry `verified` with a date.
  - **Sourced:** in Depth 4, 162 records cite only Wikipedia, because many official sites refused automated connections. They are labelled `sourced`, with no verification date and a note to re-check them first in the next review.
  - Unverifiable facts were left out and are listed.
- **World News true/false Hard** went from 3 to 13 questions, which removes the last thin cell.
- **Time-sensitive re-check:**
  - 4,299 live rows were scanned and 59 undated time-sensitive answers re-checked; all were still correct and now carry an as-of date.
  - **One answer was wrong and is fixed.** Mercedes' ninth constructors' title, on 8 November 2026, tied Williams, so an F1 ordering question no longer had a single answer. The question id is unchanged.
  - Future expiries are listed in the record: the F1 race distance in 2027, Band Aid after Christmas, and three venues.
  - This is a bounded re-check. The whole-library `factsCheckedOn` stays 27 November 2026.

## Voice, sound and music (ElevenLabs)

- **Credits:** 65,346 of the 68,387 remaining were used; **3,041 are kept for retakes** after the owner has listened.
- **663 new host takes,** taking the library from 343 to 1,006.
  - Shade, Don't Look!, Grid Gambit, More or Less, Floor Time, Bank, Relic Riot and Colour Circuit gain in-game calls for the first time.
  - Every existing pool gains variants. Count Vesper, Knockout's Baz and Clive, and Quiz Race's Vince all get more.
  - New moments: finale lines that never name the winner, pause and resume, kick-off, last round, and the joint-closest call.
- **2,149 read-aloud clips** play when "Read questions" is on:
  - Floor Time: 515 clips covering every prompt and choice.
  - Every Family prompt in Same Page, Top Answers, Rare Find, Punchline Party and Fill the Blank.
  - More or Less, the So Close and Way Off measurements, and Brain Ladder rungs 1–2.
  - A clip plays only while the live wording matches exactly; otherwise the device voice reads it as before.
- **Sound and music:** 25 game-specific effects, plus a title sting and 45-second theme for each of Bank, Relic Riot and Colour Circuit. Each is recorded in [BRANDING_ASSETS.md](BRANDING_ASSETS.md).
- **Playback rules:** everything plays on the TV only, with Sound on, through the existing queue with exact captions. Nothing reveals a secret before the public reveal.
- **Not recorded:** After Hours prompts, the main quiz banks, Grid Gambit tiles and Brain Ladder rungs 3–10. They keep the device voice.
- **Size:** audio grew from 66 MB to 223 MB across 3,307 files. Clips download only when sound is on.

## Verification

Local results are below; the pull request records CI, merge and Render evidence.

- **Unit and integration tests:** `npm test` on the integrated branch, with the count recorded in the PR. Each worker branch also passed the full suite on its own.
- **Browser checks:** listed in the PR.

## Needs people and devices

- **Listening on a real TV:** sample each new pool, especially Poppy's accent, and check that Floor Time's "over to our second speaker" doesn't talk over the speaker as their timer starts. The reserve covers retakes.
- **Trigger thresholds:** a Don't Look! haul at six or more words, a Bank bust only for a lost run of two or more, and Grid Gambit verdicts on level 4–6 tiles only. These need checking in play.
- **Re-check the Wikipedia-only records** against official sources in the next content review.
- **Carried over from 30 November:** group playtests and physical Fire TV testing.
