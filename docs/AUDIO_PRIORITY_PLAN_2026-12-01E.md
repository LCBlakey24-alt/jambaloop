# Audio priority plan — 1 December 2026

**Status: prepared, not recorded.** This document contains a proposed pickup batch, not playable audio. No recording, caption timing, mastering entry or live pool has been added by this planning work. The existing game narration is unchanged.

## Owner direction and available access

The owner has now asked to add more audio and use as much of the remaining credit as possible, choosing useful recordings. This renews permission to spend the **included remaining allowance** and supersedes the earlier instruction to keep the small balance solely for retakes. It does not authorise a paid top-up, subscription change, overage charge, a new account or a new voice service.

The last recorded balance was **577 credits**, after delayed billing from [batch B](ELEVENLABS_BATCH_2026-12-01B.md). That is a historical figure, **not a verified current balance**. The recorded reset time is 26 December 2026 at 08:47 UTC; confirm it with the account before relying on it.

Access checked during this planning pass:

- The old `proxy-injected` subscription request returned HTTP 401. No working `XI_API_KEY` or `ELEVENLABS_API_KEY` was available to the recorder. No secret value was requested, printed or copied into this document.
- The connected ElevenLabs creative tool can list the existing Max and Poppy voices. It does not expose a current allowance through the available tools.
- An **estimate-only** request for the existing 77-character first Max vote line returned **76.9923 credits**, without generating audio or spending credits. This route's estimate is substantially higher than the historical 0.44–0.45 credits per script character observed by the previous API recorder. Do not use that older average to budget this connector.
- The account balance page requires sign-in in the available browser session. No sign-in, account change or new credential has been completed by this planning work.
- The connector's core speech-generation interface does not expose the established stability settings. Confirm an available generation route can preserve the delivery and supply the finished audio before recording a batch.

**Next audio action:** establish the current included balance and the generation route's total estimate. Then record only complete, useful takes that fit that allowance. If this access remains unavailable, leave the scripts prepared and report the precise blocker; do not call the historical balance a live check or claim recordings exist.

## What is already covered

At main `38001651819edd83dce246f0f610ec7e052bef3c`, all **1,113** assembled host introductions, guides, reaction takes, welcome lines and skip takes have their MP3 files and caption timings. Relic Riot already has its introduction, guide and public-moment calls. Regenerating those without a known defect would consume the small balance without filling a gap.

The largest useful gap for a small batch is **After Hours-specific host calls**. None is recorded at this baseline. The six opted-in After Hours games currently select the Family host pool for each moment. New read-aloud prompts are another gap, but a host call can be heard across many rounds and games.

Do not spend this balance on voices for the proposed device-puzzle game or unapproved Relic Riot character dialogue. Their scripts and visual designs will change during design work.

## Record complete pools first

`hostPoolFor` in `public/duo-scripts.js` selects an available adult pool exclusively. Adding one adult line to many pools would therefore repeat the same line every round, replacing the variety already available in Family. Start with each selected pool's complete five-variant set.

Priority:

1. **Funny vote:** five variants used by both Punchline Party and Fill the Blank when voting opens.
2. **Floor Time vote:** five variants used when the debate reaches its voting phase.
3. If the freshly checked balance supports another complete pool, **Spot the Bluff vote**: five currently staged takes, 226 script characters.
4. Next, **Fork Driver judgement**: five currently staged takes, 242 characters.
5. Then **Same Page larger match**: five currently staged takes, 265 characters.

Five variants can still repeat during a longer session. This is a modest first adult voice pack, not complete narration coverage or a promise of no repeated calls.

## Reviewed first pickup batch

The two existing staged vote pools contain **563 script characters**. Review found wording worth tightening before generation:

- “They're all in” assumes every player submitted, which need not be true when a round closes by timeout.
- “Your secrets are safe” and “We won't tell anyone” could suggest lasting anonymity, although the show later reveals authors. Use a vote instruction without that promise.
- “Both sides heard” assumes both speakers actually spoke. The phase can be advanced or expire; refer to the choice instead.

The revised proposal below is **558 characters**, including delivery tags: **285** for the shared funny vote pool and **273** for Floor Time. These scripts are prepared **only in this document**. The staged source still contains its earlier wording; update that source in the recording change before invoking its recorder. Do not run a command and claim it records the revised copy until the dry run confirms the source and budget.

All proposed target files are currently absent. Keys follow the existing pool numbering at the stated baseline; re-check them immediately before recording so a concurrent release cannot cause an overwrite.

| Proposed target in `public/audio/duo/` | Speaker | Exact recording text | Characters |
|---|---|---|---:|
| `react-ah-funny-vote-1.mp3` | Max | `[amused] Vote for the answer you'll pretend you didn't laugh at.` | 64 |
| `react-ah-funny-vote-2.mp3` | Poppy | `[playfully] Which answer made you laugh? Give it your vote.` | 59 |
| `react-ah-funny-vote-3.mp3` | Max | `[mischievously] Pick your favourite. Try not to give it away.` | 61 |
| `react-ah-funny-vote-4.mp3` | Poppy | `[laughs] Read them all, then try to keep a straight face.` | 57 |
| `react-ah-funny-vote-5.mp3` | Max | `[chuckles] Voting time. Judge them. Harshly.` | 44 |
| `react-ah-floor-vote-1.mp3` | Poppy | `[playfully] Who won you over? Vote on your phone.` | 49 |
| `react-ah-floor-vote-2.mp3` | Max | `[amused] Time to vote. Don't let friendship cloud your judgement.` | 65 |
| `react-ah-floor-vote-3.mp3` | Poppy | `[mischievously] Vote with your heart. Or whatever's left of it.` | 63 |
| `react-ah-floor-vote-4.mp3` | Max | `[curious] The choice is yours, for better or worse. Vote now.` | 61 |
| `react-ah-floor-vote-5.mp3` | Poppy | `[laughs] Cast your vote. No bribes.` | 35 |
| **Total** | | | **558** |

The direction tags control performance; displayed captions contain the spoken words without those tags. They are not jokes about real people or events, do not read player text and reveal no answer, role, hand or ballot. Existing Family/After Hours selection boundaries remain mandatory even where a line is mild enough to be understood by everyone.

## Voice and budget discipline

Preserve the established original presenters:

| Presenter | Existing library voice ID | Established recorder settings |
|---|---|---|
| Max | `nrD2uNU2IUYtedZegcGx` | `eleven_v3`, stability `0.5` |
| Poppy | `V0cljQmo7wpx8LTdbqfJ` | `eleven_v3`, stability `1` |

The active dialogue recorder's request is authoritative. Its `eleven_v3` setting differs from the stale `duoVoice.model` export elsewhere in the project. Poppy's robust setting follows the previously reported accent drift; do not silently substitute another voice or delivery to consume credits.

Estimate **each exact requested take through the route that will generate it** and sum those estimates. Character totals are script measurements, not an account bill. Do not scale the one observed estimate into a guaranteed final price. Allow for the provider's stated minimum or rounding if applicable, and do not assume remaining balance is unchanged while another session could use the account.

Record sequentially with a ledger of the pre-run balance, accepted estimates, confirmed completed files and post-run balance. Check again for delayed billing before using a residual balance. Never retry a generation solely because its result display was delayed; inspect its existing run first to avoid paying twice.

If only one full pool fits, choose the shared funny vote pool first. If the residual allowance is below the cost of the next full pool, it can fund a confirmed faulty take or a complete useful prompt clip. Leaving a tiny unusable remainder is preferable to replacing a varied pool with a single line or generating an unfinished clip.

## Integration and verification after recordings exist

The existing API recorder saves the MP3 and caption timings before promoting a staged line into `public/host-calls-2026-12-26.js`. Preserve that ordering. An alternative authorised route needs the same real files and accurate timings; do not invent timings or wire placeholder audio into production.

1. Run the required clean install and baseline tests before edits. Confirm the selected pool keys and exact scripts again.
2. Record the budgeted complete pool, save its original output and measured caption timings, then add only those finished takes to the live registry. Keep unfinished work out of the pool.
3. Run `node scripts/master-audio.mjs` to match the existing loudness and tempo. This adjusts captions to the finished recording. Do not remaster already finished library files unnecessarily.
4. Update the dated recording ledger, provenance record and staged plan to identify exactly what was recorded early under the renewed owner instruction. Keep the rest explicitly unrecorded; a dated filename alone does not prove a recording date.
5. Evolve the old zero-recording assertions in `test/voice-batch-b.test.js` into checks of the actual promoted state. Retain strict assertions that every promoted take has an MP3, exact line timings and a mastering entry; every unpromoted take stays out of runtime; Family never selects adult recordings; and an unrecorded adult pool still falls back to Family. The family coverage check must exclude adult prefixes. Do not delete these protections to obtain a green result.
6. Run the narration, playback, production, duo and After Hours tests, then the full suite. Exercise the recorded vote phases in the browser with Sound on, captions, Sound off, Family mode and silent phones. A missed or failed clip must not block a timer or replay after a reconnect.
7. Listen to the actual takes before calling their delivery reviewed. Report whether checks were automated, listened to locally, or played on a real TV. Do not claim listening from metadata alone.

The final release report must distinguish **script prepared**, **audio generated**, **mastered and wired**, **tested**, **merged**, and **deployed**. At the time of this document, only the preparation stage is complete.

## Relic Riot re-recording — 5 December 2026

The owner decided on 5 December to re-record the two Relic Riot recordings that the first review muted because they described an older game, using the remaining included allowance (no purchase, no subscription change). The how-to-play film stays withdrawn. Ledger:

| Step | Value |
| --- | --- |
| Pre-run balance (`GET /v1/user/subscription`, 5 December) | 577 credits |
| Duo introduction `relicriot` | 371 characters, 163 credits; saved `public/audio/duo/relicriot.mp3` |
| Guide narration `guide-relicriot` | 898 characters, 395 credits; saved `public/audio/duo/guide-relicriot.mp3` |
| Post-run balance (checked again after both takes) | **19 credits** (558 used); the allowance resets at 2026-12-26 08:47 UTC |

- Route: `scripts/generate-duo-voices.mjs` (`eleven_v3` text-to-dialogue with timestamps). The script now takes `--credits-per-character=<rate>` so its pre-run estimate can use the measured rate (about 0.44 credits a character for these takes) and still refuses anything over the remaining allowance.
- Voices: Max `nrD2uNU2IUYtedZegcGx`, Poppy `V0cljQmo7wpx8LTdbqfJ`, the established ids in `public/duo-scripts.js`; Poppy's takes at stability 1 as before.
- Scripts: `public/duo-scripts.js` and `public/guide-scripts.js`, already true to rules `original-2026-12-05`, so unchanged. Each take was generated once; nothing was regenerated.
- Mastered with `node scripts/master-audio.mjs` (tempo 1.08, −15 LUFS); entries added to `public/audio/mastered.json`, caption timings adjusted in `public/duo-recordings.js` (one timing per script line).
- Wired: `outdatedTakes` in `public/outdated-recordings.js` is now empty, so both play again; the film stays in `outdatedFilms`. Covered by `test/relic-riot-voice.test.js`, `test/duo-hosts.test.js` and the full suite.
- **Not recorded:** side-neutral Relic Riot host calls (19 credits is not enough for a useful one).
- Status: script prepared, audio generated, mastered and wired, automated tests pass. **Not listened to by a person, not merged, not deployed.**
