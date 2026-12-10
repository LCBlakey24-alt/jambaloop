# Sketch Sprint simulation fixes — 10 December 2026

This review starts from `main` at `e48ab19427e13cee7e5a6f43b03f683eec457db6`. It uses real rooms, ordinary player authentication, live streams and public host controls. It does not change Sketch scoring, private answers, artist rotation or player capacity.

## Reproduced defects

1. **A correct guess interrupted an artist's held stroke.** While the artist kept the pointer down, another player submitted the correct answer. Updating the shared correct-count replaced and detached the canvas. Continuing that gesture used the detached canvas's zero-size coordinate bounds, sending points clamped to `x=1000` instead of the actual position. The baseline browser regression failed the canvas-identity assertion. A separate diagnostic gesture ending around `x=800` produced `x=1000` on the old code.

2. **Queued input could cross into a later turn.** A browser route sent a real stroke to the server but delayed its successful response. Another stroke and a Clear were queued behind it. The host completed rounds and a same-room rematch until that player became artist again, then the delayed response was released. On the baseline, both old actions were sent using the new game/round context. An isolated baseline probe failed with `['stroke', 'clear']` where no further actions were expected. This was reproduced separately from the first defect, so the earlier canvas assertion did not mask it.

3. **The drawing tray needed unnecessary scrolling on short phones.** With the longest current drawing prompt chosen through ordinary question history, at 320×568 the Amber/width row ended at 569.66px and Clear ended at 620.66px. Scrolling could reach these buttons; this was a first-screen usability defect, not an unreachable-action claim.

## Changes

- `public/app.js` retains the same authorised artist canvas during updates within the same game, round and drawing phase. A new phase or change in drawing permission uses a fresh canvas.
- `public/sketch-canvas.js` recaptures an active pointer after the node is reattached, ends a gesture when its board is replaced and drops queued strokes/Clear actions whose original drawing canvas is no longer connected.
- Sketch's own CSS compacts the narrow portrait tray and gives landscape phones a canvas/tool-tray layout. All nine drawing controls retain at least 44px targets. Private prompts remain fully visible; normal scrolling remains available for unusually small or recovery screens. The short written hint keeps the rule against writing the answer.

## Automated evidence

- The existing registered `scripts/sketch-browser.mjs` now tests actual pointer capture and coordinates while another player answers; private-prompt handling; real TV stroke pixels; scores; reveal permissions; artist rotation; a delayed response with queued stroke/Clear through a genuine rematch; and ending to the lobby mid-gesture followed by a working restart.
- `scripts/sketch-phone-browser.mjs` uses real saved-history input to select the longest current prompt. It checks artist and captain layouts at 320×568, 390×844, 568×320 and 844×390: **eight layout cases**, all nine drawing controls, canvas size, text bounds and actual hit targets without scrolling. Green ink, brush width and Clear are also exercised.
- Its simulated 280px visual viewport keeps the typed guess, selection/caret and submit control usable while another player answers. A real wrong-guess submission clears the field for the next attempt. This is a visual-viewport simulation, not a native iOS/Android keyboard test.
- **28/28 Node tests passed** across `sketch-sprint`, `lazy-game-views` and `party-finales`.
- The pre-existing eight-player Punchline Party and Spot the Bluff phone-ballot browser checks also passed during this review: all choices remained accessible and votes locked. This does not add new code to those modes.

Browser regressions passed on the revised source with no JavaScript exceptions. Full-project CI and merge/deployment status belong in the parent PR/report.

## Actual-screen captures

- [320px before](previews/simulation-2026-12-10/sketch-phone-before-320.png)
- [320px after](previews/simulation-2026-12-10/sketch-phone-after-320.png)
- [568×320 landscape](previews/simulation-2026-12-10/sketch-phone-landscape.png)

No new artwork, audio, dependency or paid service was required. Physical touch devices, screen readers, large-text/zoom and a human group playtest remain separate checks.
