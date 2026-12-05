# Staged ElevenLabs batch for 26 December 2026 (NOT RECORDED)

**Later creator instruction, 1 December 2026:** the owner has explicitly asked to add more audio now and use the remaining included credit efficiently. This supersedes the earlier reserve-only instruction below; it does not authorise buying extra credits or changing the plan. [The current priority/access record](AUDIO_PRIORITY_PLAN_2026-12-01E.md) prepares complete small After Hours host-call pools. The older 577-credit figure is historical until a fresh allowance check succeeds. No lines are promoted merely because they are approved: an actual MP3, exact captions, mastering and passing integration checks are still required. The rest of this document describes the larger, still-unrecorded reset batch.

**Status: NOT RECORDED.** Everything here is script data, written and reviewed on 1 December 2026 on the local branch `work/voice-b`. There is no audio for any of it. Nothing at runtime loads `public/host-calls-staged-2026-12-26.js`, and `test/voice-batch-b.test.js` fails if a staged line reaches a live pool without its mp3 and caption timings.

**Why it waits:** the Creator allowance (127,048 credits a month) resets on **26 December 2026 at 08:47 UTC**. After [batch B](ELEVENLABS_BATCH_2026-12-01B.md) about 577 credits are left, kept for retakes after the owner listens.

**Owner direction (1 December 2026):** "Let's keep adding more lines, more dialogue and more questions, as well as better quality of the site", and use the subscription fully while it lasts. The same rules apply as for every recording: pre-rendered only, exact captions, one narration channel (nothing overlaps), never blocks a timer, TV only with Sound on, phones silent, every game fully playable with sound off, no secret information before its public reveal.

## What is staged

| # | Batch | Source | Takes or clips | Script characters | Credits (at 0.5 per character) |
|---|---|---|---|---|---|
| 1 | After Hours host lines (adults only) | `stagedAfterHours` | 185 takes, 37 pools, 5 each | 9,983 | about 5,000 |
| 2 | Family host lines: 2 or 3 more variants for every regular pool | `stagedFamily` | 397 takes (421 lines), 195 pools | 18,816 | about 9,400 |
| 3 | Family prompt top-up: prompts added since 1 December | the live banks | 401 clips on 1 December, growing | 19,007 on 1 December | about 9,500 |
| 4 | Brain Ladder rungs 3 to 10 read aloud | `brain-ladder.js` | 288 clips | 24,137 | about 12,100 |
| 5 | After Hours prompts read aloud | `after-hours.js` | 1,263 clips | 61,772 | about 30,900 |
| | **Core staged batch (1, 2, 4, 5)** | | | **114,708** | **about 57,400** |
| | **With the family top-up (3)** | | | **about 133,700** | **about 66,900** |

Measured cost on 1 December was 0.44 to 0.45 credits per script character for `eleven_v3` dialogue and speech, so the 0.5 budget leaves headroom. The whole plan fits the month's 127,048 with about 60,000 to spare for retakes and for prompts added between now and then.

### 1. After Hours host lines

Written to the house rules at the top of `after-hours.js`: grown-up life, dark humour and innuendo are in; slurs, anything sexually explicit, real living people and jokes at the expense of victims of real atrocities are out; the joke is the situation, never a group of people. Max and Poppy only. Pools (five lines each): Punchline Party and Fill the Blank `funny` (write, final, vote, landslide, tie, votes); Fork in the Tracks `tracks` (start, sabotage, judge, lever); Spot the Bluff `bluff` (write, vote, caught, escaped); Same Page `samepage` (write, all, none, big); Floor Time `floor` (second, vote, tie, landslide, close, verdict); `finale` for all six games; `last` for Spot the Bluff, Same Page, Fork in the Tracks and Floor Time; `kickoff` for Floor Time; `pause` (paused, resumed).

**Selection (already implemented and tested):** `hostPoolFor` in `public/duo-scripts.js` gives a moment its adult pool only when the room's public state has `afterDark: true`, the game is one of the six in `afterHoursModes`, and that moment has recorded adult lines. Otherwise, and always in a Family room, it gives the family pool. Until these takes are recorded, After Hours rooms hear the family lines, exactly as today.

### 2. Family host lines

Every regular reaction pool gets two more variants (three for the quiz reveals and Bank's banked and bust): the quiz reveals; Knockout (Baz and Clive, two-line takes); Quiz Race (Vince); Bloodmoon (Count Vesper); Board Race, Way Off, Catch Up and the closest-number reveal; every party and card game moment; and every kick-off, last-round and finale pool. The 27 Team Showdown captain exchanges (`react-rivalry-*`) are one-off named pairings and are not included; `react-ko-final` has no trigger and is left alone.

### 3. Family prompt top-up

The family read-aloud decks are recorded from the live banks, so prompts that content workers add after 1 December fall back to the device voice until this runs. On 1 December, 401 prompts across Same Page, Top Answers, Rare Find, Punchline Party, Fill the Blank, More or Less and the measurement questions had no clip (19,007 characters). Floor Time's family debates were fully recorded. The dry runs below give the exact figure on the day.

### 4. Brain Ladder rungs 3 to 10

Rungs 1 and 2 were recorded on 1 December. The recorder's `brain-upper` deck reads rungs 3 to 10 under the same `brain` clip names, so the TV finds them with no code change. A lone "?" in a sequence is read as "blank", as before. Max and Poppy alternate.

### 5. After Hours prompts

Punchline Party (292), Fill the Blank (279), Same Page (266) and Floor Time (104 premises and 322 distinct choices). The adult text stays in the server-only banks and is read from there at recording time; it is not copied into any file under `public/`. Clips hash under their own names (`ah-punchline`, `ah-cards`, `ah-samepage`, `ah-debate`, `ah-debate-option`), so a Family room can never find one, and `publicPrompt` already looks After Hours prompts up only under those names (tested). Max and Poppy alternate; Max reads every Floor Time premise and choice so a debate is one voice. Spot the Bluff and Fork in the Tracks prompts are never read.

## Order of priority

1. **Listen first.** Before spending anything, play a sample of the 1 December takes on a real TV (both batches), and use the remaining credits on any retakes (`node scripts/generate-duo-voices.mjs <key> --redo --stability=1` for a Poppy take).
2. **After Hours host lines** (batch 1): the biggest gap, since every After Hours room still hears family lines.
3. **Family host lines** (batch 2): fewer repeats in every game.
4. **Family prompt top-up** (batch 3): the most-played read-aloud content.
5. **Brain Ladder rungs 3 to 10** (batch 4).
6. **After Hours prompts** (batch 5): the largest batch; it can be split by deck if credits run short.

## Commands

Run from the repository root on a fresh branch from the then-current `main`. Each recorder checks the remaining allowance before it starts and refuses a batch it cannot cover. Read the balance before and after every step, and again a few minutes later (billing lags behind the recordings), and add the figures to a ledger in a dated batch note.

```sh
# Balance (before and after each step).
curl -s https://api.elevenlabs.io/v1/user/subscription -H 'xi-api-key: proxy-injected'

# 1. After Hours host lines (Poppy's takes at stability 1, the rest at 0.5).
NODE_USE_ENV_PROXY=1 node scripts/generate-duo-voices.mjs --staged=afterHours --stability=auto --dry-run
NODE_USE_ENV_PROXY=1 node scripts/generate-duo-voices.mjs --staged=afterHours --stability=auto

# 2. Family host lines.
NODE_USE_ENV_PROXY=1 node scripts/generate-duo-voices.mjs --staged=family --stability=auto --dry-run
NODE_USE_ENV_PROXY=1 node scripts/generate-duo-voices.mjs --staged=family --stability=auto

# 3. Family prompt top-up (records only prompts with no clip yet).
NODE_USE_ENV_PROXY=1 node scripts/generate-prompt-clips.mjs samepage topanswers rare punchline cards moreless moreless-option estimate brain --dry-run
NODE_USE_ENV_PROXY=1 node scripts/generate-prompt-clips.mjs samepage topanswers rare punchline cards moreless moreless-option estimate brain
NODE_USE_ENV_PROXY=1 node scripts/generate-debate-clips.mjs --dry-run

# 4. Brain Ladder rungs 3 to 10.
NODE_USE_ENV_PROXY=1 node scripts/generate-prompt-clips.mjs brain-upper --dry-run
NODE_USE_ENV_PROXY=1 node scripts/generate-prompt-clips.mjs brain-upper

# 5. After Hours prompts.
NODE_USE_ENV_PROXY=1 node scripts/generate-prompt-clips.mjs ah-punchline ah-cards ah-samepage ah-debate ah-debate-option --dry-run
NODE_USE_ENV_PROXY=1 node scripts/generate-prompt-clips.mjs ah-punchline ah-cards ah-samepage ah-debate ah-debate-option

# After every recording step: master the new files, then run the tests.
node scripts/master-audio.mjs
npm test
```

`--pools=<path>,<path>` limits a host-line run to some pools (for example `--pools=funny,floor` or `--pools=moments.bank`), and `--max=<characters>` stops a run before it passes that many characters; both help split a batch if credits run short. `generate-prompt-clips.mjs` also takes `--max=<characters>`.

## How a staged line goes live

`scripts/generate-duo-voices.mjs --staged=<group>` numbers each take after its pool's current variants (for example the ninth `react-funny-vote`, or the first `react-ah-funny-vote`), records it, saves the mp3 and caption timings, and only then writes the line into `public/host-calls-2026-12-26.js`. `public/duo-scripts.js` appends those recorded lines to their pools at load, so earlier keys keep their numbers and a staged line can never play without audio. An interrupted run resumes where it stopped: lines already written are skipped. Run `node scripts/master-audio.mjs` straight after, because the tests require every live take to be mastered. Record, master and test in one sitting, so that pool numbering cannot shift between recording and wiring.

Read-aloud clips go live as soon as they are recorded: the registry `public/prompt-recordings-2026-12-01.js` lists a clip only after its mp3 is saved, and the TV plays it only while the live prompt matches the recorded wording exactly.

## After recording

- Write a dated batch note with the ledger, and update `docs/BRANDING_ASSETS.md` (voices and the new read-aloud decks, After Hours included).
- Listen on a real TV before merging: the After Hours lines especially, for tone and timing.
- Update the "After Hours prompts were not recorded" sentence in `docs/BRANDING_ASSETS.md` and in the comments of `scripts/generate-debate-clips.mjs` once batch 5 lands.
- Merge in a quiet period: merging to `main` can restart active rooms on Render.
