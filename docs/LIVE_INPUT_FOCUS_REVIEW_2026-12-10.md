# Live control focus — simulation findings, 10 December 2026

The starting revision was `e48ab19427e13cee7e5a6f43b03f683eec457db6` on main. The checks used ordinary authenticated rooms, live phone connections and Chromium; no room state or DOM was fabricated.

## Confirmed defects

- **More or Less phone:** focus the second unlocked answer, then have another player vote. The live answer-count update replaces the buttons. The original button becomes disconnected and focus falls to the page body, so the next Enter does not submit the highlighted answer. A new browser assertion failed on main before the fix.
- **TV host:** focus Top Answers' advance control, then have a phone submit its poll. The live update likewise replaces the host control and drops focus. The independent TV reproduction recorded `BODY` as the focused element after the update.

## Changes

`public/live-control-state.js` now includes More or Less in the existing stable-ballot focus handling. On the TV it preserves the selected enabled Advance, timer or TV-focus button during a same-phase redraw. Hidden or disabled replacement controls are not selected. The existing caller still discards snapshots when the room, game, round or phase changes; this does not automatically select a new action in the next phase.

Rare Find's review drafts and row-specific controls retain their existing handling. No scoring, deadlines, permissions, answer privacy or game rules changed.

## Verification

All **6 browser cases passed** in `scripts/live-control-focus-browser.mjs` against the updated branch:

- Existing Top Answers phone ballot focus, keyboard submission and fresh-phase behaviour.
- New More or Less phone focus during another player's answer, Enter submission, locked feedback and reveal.
- TV Advance, timer and TV-focus controls each surviving a poll update and responding to Enter. The advance case also checks that its next-phase action is not automatically focused.
- Existing Rare Find unfinished host matches, another row's adjudication and a newer decision on the same row.

Tests ran with Node 22 and headless Chromium at 1280×720 TV and 390×844 phone viewports. They establish browser keyboard/remote-key behaviour, not physical Fire Stick performance or a human group playtest. CI, merge and deployment are separate statuses recorded in the parent pull request.

## More or Less browser measurement reliability

The pending PR #224's Quiz browser job failed when its answer `boundingBox()` returned null. That symptom alone does not establish a broken game or clipped layout. The previous test waited for one answer, performed a separate label check, and then measured the last answer through an element handle; a live count redraw can detach that handle between operations.

`scripts/more-less-browser.mjs` now measures both answers together in a single browser task. It requires exactly two controls, positive width/height and all four edges inside the viewport. The undefined-label assertion and real answer clicks remain. This strengthens the previous check, which measured only the final button's vertical edges, without changing gameplay or disabling a failure.

The complete browser script passed after this change: Easy quick-start defaults, captain difficulty settings and persistence, Easy/Medium/Hard points games, elimination, actual submissions, final scores and TV/phone displays. PR #224 itself was not edited or merged, and this does not claim that its other changes have been integration-tested.
