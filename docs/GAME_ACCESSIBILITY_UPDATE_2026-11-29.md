# Easier questions, Marble hosting and screen transitions

**Date:** 29 November 2026. **Base:** merged Bank commit `e8a63d2b251da558d008c39888bfc25f13e3cf8a` (PR #188).

This record describes the next reviewed development change. A passing branch or merged PR is not evidence of live deployment; check Render's live commit separately.

## More or Less

The creator's question-based “Higher or Lower” feedback is implemented in **More or Less**. **Bank remains card-only.**

- Fresh quick start, a newly created More or Less room and a queued More or Less game all use **Easy**.
- The host or captain can choose **Easy: levels 1–2**, **Medium: levels 3–4**, or **Hard: levels 5–6** in Settings. The lobby shows the selected band. Same-game replay and reopened settings retain it.
- The server validates the dedicated `moreLessDifficulty` field. Other games' existing Standard/Family/Challenge pack settings are unchanged in this update.
- Selection filters the requested levels before checking room/device history. Seen content recycles only within that band; it never introduces a harder comparison. A question cannot repeat within the same match.
- The bank has **53** comparisons: **24 Easy, 13 Medium, 16 Hard**. All support the maximum ten-round match; Easy supports two complete ten-round matches before reuse. The new questions use familiar subjects and clear differences. All 29 previous comparisons were rechecked, and two Venus-based questions were moved out of Easy. See the [complete content review](MORE_LESS_CONTENT_REVIEW_2026-11-29.md).
- Values, correct answers and source links remain private until the server reveals the round. Points and elimination rules are unchanged.
- A sealed pre-update room may keep its already-dealt question; future questions default to Easy if the old room has no tier setting. Changing the live dealt question during recovery would be unfair.

## Marble Race

The existing shared-room race is now discoverable as a normal game choice:

- The home shelf's main action is **Host game**. It opens a real room. The tile opens multiplayer host/join; **Solo practice** is secondary.
- The shared TV/captain game picker includes Marble Race and offers **Race setup**. Guests cannot select it, and stale game, lobby or picker choices are rejected.
- The ordinary homepage room-code form and invite/QR link both reach the race. Existing room/player identities survive moving from another game into Marble and returning to the lobby.
- The TV uses the leader-following 3D camera. Every active phone uses its own marble's first-person camera, with three boosts and three jumps. Two to twelve racers can compete; other room members watch.
- Reconnect, charge counts, graphics fallback, reduced motion, finish and rematch continue through the existing race engine. Historical `/marble-preview/` asset and entry URLs remain compatible.
- At this 29 November checkpoint, the registered quiz/party catalogue had 28 modes. Marble has a separate heat lifecycle and does not yet award Game Night playlist stars. The later card-table candidate is recorded below.

## Transitions

Short incoming-content entrances make real screen, question and card changes easier to follow. The controller identifies semantic changes rather than treating every server update as a new screen. Answer counts, presence and other routine updates stay still.

The transition runs after the existing renderer restores inputs, focus and live surfaces. It keeps one current screen, creates no outgoing private-data copy, adds no blocking overlay, and leaves controls usable immediately. Reduced-motion preference suppresses the new motion and cancels an active entrance. Existing quiz reveal, dice, race and drawing choreography is retained. Canvas-containing surfaces are excluded from the new animation.

## Roadmap additions

**30 November follow-up:** the two games from the [original-card-games brief](ORIGINAL_CARD_GAMES_ROADMAP_2026-11-29.md) are now implemented in a subsequent release candidate: **Relic Riot for 2–4** and **Colour Circuit for 2–8**. Both show public seats and resources on the TV and keep actual hands private on phones, with their own art, written rules and illustrated/captioned guides using optional device speech. See [the candidate's release/QA record](CARD_TABLES_GAMEPLAY_RELEASE_2026-11-30.md) and [gameplay mathematics review](GAMEPLAY_BALANCE_REVIEW_2026-11-30.md). Human balance, pacing and mixed-device playtests remain; this addendum does not assert deployment. The verification results below still describe the earlier accessibility batch.

## Verification

- Full Node 22 regression suite: **769 tests passed, zero failed**.
- Before the fix, the dedicated difficulty regression reproduced eight failures; after filtering and content expansion all difficulty/content tests pass.
- More or Less real browser suite: Easy default, captain phone settings, persistence after reopening, all three bands, points and elimination, TV/phone voting and final results. Representative 1280×720 TV and 390×844 phone captures were visually reviewed.
- Marble focused Node checks: 37 race/carousel checks plus the seven existing lobby-picker checks. Full browser race verifies Host entry, ordinary code join, invitation join, different phone POVs, controls, reconnection, graphics fallback, finish/rematch and same-room picker re-entry. The guide suite verifies opt-in playback, captions, fallback and the 320×568 invited-phone layout.
- Transition checks include semantic identities, privacy, existing layouts and reveal behaviour. The dedicated browser gate additionally checks actual animated frames, controls during entrances, reduced-motion changes, drafts and live canvases.
- No paid service, account system, dependency or Fire TV APK change is introduced. A physical mixed-device family playtest is still needed; automated browsers do not prove Fire Stick rendering or home-network performance.

## New playtest feedback queued next

During this change, the creator requested clearer timer On/Off/duration controls across relevant games, Easy/Medium/Hard wherever meaningful, a fix for black guide-video pictures with working audio, a more detailed and adaptive So Close results scale, a phone install offer after QR joining, less accidental phone zoom, a short Rookie Quest/Jambaloop startup introduction, and official Fire TV Appstore preparation. Those require a separate implementation and release record; they are not implied to be fixed by this update.
