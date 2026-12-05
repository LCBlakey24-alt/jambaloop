# Roadmap and audio preparation — 1 December 2026

**Scope:** documentation and reviewed design work following PR #202. This batch adds no game engine, tile, character artwork, recording or production-rule change. The pull request records publication and deployment separately.

## Creator request and decisions

The creator asked for a future co-operative device-disposal puzzle game with different clues on phones, a detailed character/card/art plan for the dungeon-style battler, and more useful audio using the remaining included ElevenLabs allowance.

- [Relic Riot characters, cards and presentation](RELIC_RIOT_CHARACTERS_AND_ART_ROADMAP_2026-12-01.md) builds on the existing four original heroes. It records their actual abilities and limitations, a proposed hero draft, the complete current deck, a separately gated deeper-deck experiment, phone health/target controls, a 32-drawing character-state plan and a small first visual slice.
- [Co-operative device puzzles](COOPERATIVE_DEVICE_PUZZLE_ROADMAP_2026-12-01.md) develops the existing Escape Together concept into a proposed first mission, provisionally Signal Panic. It recommends 2D first and specifies different phone clues, three module families, a worked original puzzle, 2–6-player participation, hints, optional timing, private views and recovery.
- [Audio priority and access](AUDIO_PRIORITY_PLAN_2026-12-01E.md) records the renewed spending instruction and prepares ten revised vote calls for two complete After Hours pools. Actual current allowance access is blocked by authentication. An estimate-only connector check generated no audio and spent no credits. The historical 577-credit balance must not be called a fresh balance check.

The central expansion roadmap, original-card-games brief, README, CLAUDE handoff and staged audio note link to these decisions. Older release-candidate statements are identified as dated history; live baseline `38001651819e` already includes Relic Riot and Colour Circuit.

## Before and after

| Item | Before | After this planning batch |
| --- | ---: | ---: |
| Registered game modes | 30 | 30 |
| Existing Relic Riot heroes | 4 | 4 |
| Cards per existing Relic Riot deck | 24 | 24 |
| Distinct current Relic Riot card designs | 9 | 9 |
| Existing assembled recorded host/guide/reaction takes | 1,113 | 1,113 |
| Recorded After Hours-specific host takes | 0 | 0 |
| New recordings or character illustrations made in this batch | — | 0 |
| Detailed new planning briefs | 0 | 3 |

The future deck candidate contains 16 common plus 8 personal cards per hero, still 24 total. Its 17 distinct designs, the 32 proposed character drawings and generated puzzle variants are plans, not additions to the live content inventory.

## Review and verification

- Clean Node 22 install and full baseline: **1,228 tests passed**, zero failed or skipped.
- Clean Node 22 install and full final suite: **1,228 tests passed**, zero failed, cancelled or skipped.
- Independent source review checked hero effects, resource and Chain caps, current/proposed deck arithmetic, opening protection, storm bounds and the difference between software-policy results and human balance.
- Independently calculated the probability of a personal card among the first four cards: **54.4%** with four personal cards versus **82.9%** with eight. This is not a win-rate claim.
- Enumerated all **24** permutations of the worked Relay Order puzzle. The complete clues yield one answer; removing any required packet leaves at least two.
- Corrected a proposed controller label that implied multiple guaranteed plays. The plan now distinguishes the currently available play from the three-play ceiling.
- Measured all ten proposed audio scripts individually: **558 characters** including direction tags. These exact revised scripts remain in the design document until the recording change updates the staged source.
- Checked relative documentation links and `git diff --check`. No runtime code, assets or test expectations changed, so no new browser behaviour is claimed from this batch.

## Remaining work

Hero picking, extra personal cards, expression art and the co-operative puzzle engine still require implementation and the gates in their briefs. Real groups must assess hero preference, elimination waits, card comprehension and puzzle participation. Physical Fire TV/remote and phone sleep checks remain necessary for future implementations.

The audio task needs current allowance access, the correct generation settings, actual completed audio files, measured captions, mastering, isolation/playback checks and listening review before any recording is described as shipped. Approval to spend the existing allowance is already present; a new spending confirmation is not needed for that same authorised batch. No paid top-up, overage or subscription change is authorised.
