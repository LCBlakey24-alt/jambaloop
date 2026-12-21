# Jambaloop Cups

Host or join through the normal TV lobby. With players connected, the TV host can open **Build a playlist → Jambaloop Cups**, or the phone captain can open **Settings → Jambaloop Cups**. The first game opens in its lobby, and the host/captain starts each game normally.

| Preset | Lineup |
| --- | --- |
| Party Cup | Classic Quiz → Punchline Party → So Close |
| Quickfire Cup | Classic Quiz → More or Less → So Close |
| Estimation Cup | So Close → More or Less → Way Off |
| Variety Cup (4) | Classic Quiz → Fill the Blank → More or Less → So Close |
| Main Event Cup (5) | Classic Quiz → Spot the Bluff → More or Less → Punchline Party → So Close |
| Ultimate Cup (8) | Classic Quiz → Fill the Blank → More or Less → Spot the Bluff → Same Page → Way Off → Punchline Party → So Close |
| Custom Cup | Choose two to six supported individual games in order; repeats are allowed. |

The choices are family-friendly, with the normal game settings and timing. The whole lineup must fit the connected group. Cup seats lock at the start; returning phones keep their seats and late joiners wait for the next Cup or open game.

Games still use their ordinary results and recap. Each completed scheduled slot gives the top three places 3, 2 and 1 Cup stars; tied positions share stars. More stars wins, then more wins; if both are equal, the leaders share the trophy. The TV and phones see the Cup table between games. Warm-ups, rematches and earlier Cups don't contribute. Leaving or ending early cancels the trophy without deleting ordinary results. There are no accounts, online ladders or persistent trophy collections in this version.

The server stores a separate Cup run and explicitly binds each slot to its room game number. It reuses authoritative Game Night placings, but never sums raw scores or the historical room standings. See `test/cups.test.js` for route, scoring, recovery-encoding and repeat-Cup coverage.

**Planned separately:** Marble Race Cup. It needs authoritative heat places and a decision for cutoff/nonfinishers before it can award Cup stars. Team formats need separate shared-team rules, and are deliberately not offered in Custom Cup yet. A real Fire TV remote and several physical phones still need a rehearsal before release.

Run `node --test test/cups.test.js` for the focused suite. With the local server running, use `SITE=http://127.0.0.1:32000 CHROME_BIN=/path/to/chrome node scripts/cups-browser.mjs` (Playwright installed). This tests phone-captain setup, a second phone, keyboard-driven Next on the TV view, a phone refresh mid-Cup and the final standings on both views. This is browser coverage, not a physical Fire TV claim.
