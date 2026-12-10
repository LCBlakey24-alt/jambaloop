# Role and card-game recovery rehearsals — 10 December 2026

Reviewed the Bloodmoon, Fork in the Tracks and Relic Riot engines from `main` at `e48ab19427e13cee7e5a6f43b03f683eec457db6`. These checks found **no confirmed gameplay, scoring, privacy or reconnect defect in the exercised scenarios**, so the engines were retained. This report does not cover the separate phone-layout fixes or the pending changes in PR #224.

## Reusable check

Run with Node 22:

```sh
node scripts/games-recovery-simulation.mjs
```

The runner starts and stops a local server by default. To reuse an already running test server:

```sh
SITE=http://127.0.0.1:33132 node scripts/games-recovery-simulation.mjs
```

Only loopback HTTP origins are accepted. The runner creates its own rooms, uses ordinary authenticated HTTP requests and NDJSON streams, and waits through the real 18-second reconnect grace and presence sweep. It does not inject room state, shorten production timers, modify production settings or contact the live site. In external-server mode, unfinished test matches return to their own lobby at cleanup. Private responses, role names, hands and credentials are not included in assertion diagnostics.

## Completed simulations

All **seven** scenarios passed. The final expanded `SITE` run took **160.0 seconds**, including the deliberate disconnect waits.

| Game | Players | Completed coverage |
| --- | ---: | --- |
| Bloodmoon | 6 | Private roles, undecided villager disconnect, automatic night completion, private reconnect snapshot, late-action refusal, village victory, faction/survival points, evening stars and rematch |
| Bloodmoon | 12 | The same flow with two vampires and multiple nights; no living roles in neutral HTTP or TV streams |
| Fork in the Tracks | 6 | All six Driver turns, three private three-card hands per round, missing-Driver host fallback, exact spared-team points, duplicate-verdict refusal and rematch |
| Fork in the Tracks | 12 | All twelve Driver turns and 36 placement stages, with the same fallback, privacy, scoring and session checks |
| Relic Riot — free-for-all | 6 | Private picks/hands, connected-player pass refused, disconnected active turn passed, full match in 59 legal actions after the pass, retry idempotency, ranks/stars and rematch |
| Relic Riot — free-for-all | 12 | The same full flow, 100 legal actions after the pass |
| Relic Riot — Heroes v Monsters | 12 | The same full flow, 70 legal actions after the pass, shared team winners preserved in evening results |

Every scenario retained the same room and stable player IDs on rematch. Relic also reopened the character picker and refused a request from the previous game. The script verifies that completed games are recorded once. Relic move counts vary because genuine server shuffles are retained; they are not performance benchmarks.

Earlier complete runs also passed using a self-started server (161.2 seconds) and external local server (170.0 seconds). The final run adds explicit faction/track/card-rank scoring assertions. The loopback-only guard and JavaScript syntax check passed separately. Current CI/release status belongs in the parent pull request.

## Interpretation and limits

- The synthetic coordinator deliberately chooses actions that reach a definite result. It does not establish human enjoyment, deduction quality, character balance or real-world pacing.
- This exercises actual closed/reopened streams. It does not reproduce every mobile operating system's suspended or half-open connection behaviour.
- Existing automatic continuation, TV rescue and server-authoritative scoring worked as intended. An initial probe allowed only 19 seconds for a night disconnect; it was corrected to allow the 18-second grace plus the three-second presence sweep. A late ballot from an eliminated player correctly receives 403, while a stale surviving-player request receives 409. Neither harness adjustment was a production bug fix.
- These are HTTP/stream simulations, not rendered-device tests, a 300-player load test or server-restart verification. Browser, sealed-room restart, physical Fire TV and real-phone evidence remain separate.
