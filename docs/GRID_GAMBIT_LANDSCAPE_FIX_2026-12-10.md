# Grid Gambit landscape labels — 10 December 2026

## Confirmed issue

The presentation CI run caught `Entertainment` splitting inside a word on a landscape phone. A deterministic real-room reproduction confirmed that at 844×390. At 568×320, `Language`, `Knowledge` and `Astronomy` also split, and the second row of topics extended below the screen.

The reproduction ran on replay commit `1f65107`. Its Grid CSS/view, shared phone CSS, page styles/index and existing Grid browser regression were unchanged from baseline `f3e4d2c`. This was an existing layout defect exposed by the randomly selected board, not introduced by question-history changes. The replay branch was left unchanged.

Portrait 320×568 and 390×844 already had an appropriate single-column topic layout. The fix preserves it and changes only landscape controllers up to 480px tall:

- Topic titles use the full button width, above the icon and remaining count.
- Titles use 17–20px instead of increasing to 24px with screen width.
- The introductory heading and line spacing are compact enough to keep all six buttons visible on a 568×320 phone.

The game's font, colours, artwork, rules and TV presentation remain unchanged. No labels are abbreviated, hidden or truncated.

## Regression and results

`scripts/grid-gambit-browser.mjs` now seeds the host and phones through the normal bounded browser-history mechanism. Six topics remain unseen: Entertainment, General Knowledge, Space & Astronomy, Science & Nature, Words & Language, and Books & Stories. The server therefore selects them for a real board; the test asserts the exact topic set instead of depending on chance.

The original whole-word assertion remains. The test additionally checks horizontal text bounds and all six 44px-or-larger controls at 320×568, 390×844, 568×320 and 844×390. The history fixture runs only on the configured site's origin, so the deliberate `about:blank` disconnect test remains valid. The zero-JavaScript-errors assertion remains enabled.

Validation completed:

- Full Grid browser regression passed: gallery hosting, three phones, all 36 squares, correct/wrong scoring, answer privacy, disconnected-player skip and return, refresh, final scores, and same-room rematch.
- All 18 focused Node tests passed across `grid-gambit`, `grid-gambit-bank`, `grid-gambit-http`, `grid-gambit-discovery`, and `grid-exhaustion-history`.
- A separate bounded rendering measurement substituted all 26 catalogue topic names in the real controller's label element at each of the four sizes. Every name retained whole words within its button, and all six controls stayed visible and at least 44px.
- `git diff --check` passed.

These are Chromium browser simulations, not certification on physical Android/iPhone/Fire TV hardware or a real group playtest.

## Visual evidence

The boards below contain the same forced six-topic set; column order remains random.

[Before: 568×320 landscape](previews/grid-gambit-2026-12-10/before-568x320.png)

[After: 568×320 landscape](previews/grid-gambit-2026-12-10/after-568x320.png)
