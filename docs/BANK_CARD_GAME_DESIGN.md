# Bank — creator's Higher or Lower card game

**Status, 29 November 2026:** following the owner's approval, Bank is implemented in the multiplayer room, catalogue and Game Night code. The [integration record](BANK_INTEGRATION_2026-11-29.md) records verification and publication separately. The [isolated review prototype](../prototypes/bank/README.md) remains an offline reference.

**Origin:** a card game created by the Jambaloop project owner. **Working title:** Bank.  
**Tracker:** [GitHub issue #46](https://github.com/LCBlakey24-alt/jambaloop/issues/46).

**Bank is purely a playing-card game. There are no questions, trivia rounds or question banks.** Players predict the next card's rank, decide when to bank their earned run and risk a Joker wiping their saved progress.

## Current creator rules

The authoritative [Creator update · 28 November 2026](GAME_EXPANSION_ROADMAP_2026.md#creator-update--28-november-2026) resolves the earlier brief's counting, failure and victory questions. The [prototype README](../prototypes/bank/README.md) records how those rules are implemented. Preserve these rules:

1. **Target:** choose **20, 30 or 40 points**. Each successful card prediction earns one point. Saved bank plus the current run determines progress towards the target.
2. **Deck:** ordinary playing cards with Jokers. Ace is **1**, Jack 11, Queen 12 and King 13. Ace remains low after any card; there is no rank wraparound. The game uses all 52 ordinary cards plus the host's choice of one or two Jokers.
3. **Start of each turn:** return the cards and shuffle a fresh complete deck. Reveal a starter worth **zero points**. The player may keep it or **replace it once**. The replacement is final and also earns zero; there is no second replacement.
4. **Higher or Lower:** predict the next card against the current face-up card. Each correct prediction earns **one unbanked point** and makes the newly revealed card the current card.
5. **Earliest banking:** after the **first correct prediction**, the player may bank the whole run and end their turn, subject to the final-five rule. The starter plus that successfully guessed card satisfy the original two-drawn-card description; drawing a starter and replacement alone does not earn a run or enable banking.
6. **Final-five rule:** the last banking opportunity is **saved bank + current run = target − 5**. At that total, BANK or continue. Above it, BANK is unavailable for the rest of that run. For a target of 20, 15 is the final opportunity and 16–19 require continuing; targets 30 and 40 use final-bank totals of 25 and 35. Banking transfers the whole run, never a partial amount.
7. **Wrong prediction or equal-rank pair:** the turn ends and the entire unbanked run is lost. The saved bank remains. A pair is a failed turn, never a push or a successful higher/lower choice.
8. **Joker:** the turn ends and **both the run and saved bank are lost**. An opening Joker can be replaced before any penalty. Keeping that Joker, or drawing a Joker as the replacement, applies the wipe immediately. A Joker is not compared as a low ordinary card.
9. **Victory:** reaching the selected target with saved bank plus run wins **immediately**. No final Bank action is required. The game is turn-based, so the active player reaching the target ends the match.
10. **Private draw and actions:** the TV shows the current card, bank, run and target. Only the active phone may replace, choose Higher/Lower or Bank. Future cards remain private to the server's authoritative game state.

### Final-stretch example

With target 20 and **12 saved points**, the starter earns zero. Three correct predictions give a run of 3: **12 + 3 = 15**, so the player may Bank or continue. Another correct prediction gives **12 + 4 = 16**, where Bank is locked. Four further correct predictions reach 20 and win immediately. A wrong prediction or pair loses the run but leaves the saved 12; a Joker loses both.

### Supported setup choices

The multiplayer setup supports **one or two Jokers**, with two selected initially, and targets **20, 30 or 40**, initially 20. It supports **2–12 individual players**. From 19 December 2026 a room of 13–30 plays as **six crews**: each crew shares one seat, one bank and one run, and the call passes to the next crewmate after every card decision. Each crew plays exactly these rules; nothing about the cards, points, banking or Jokers changes ([big groups record](BIG_GROUPS_CARD_TABLES_2026-12-19.md)). These are explicit settings, not claims that one combination has been physically playtested as best. Compare deck variants and observe real-group pacing as follow-up work. The pure engine still requires an explicit Joker count. The starter, replacement, ordinary failure, pair, Joker penalty, banking threshold and immediate-win rules above are settled.

The earlier [issue #46](https://github.com/LCBlakey24-alt/jambaloop/issues/46) and [documentation PR #47](https://github.com/LCBlakey24-alt/jambaloop/pull/47) preserve the design's history. Their original fixed-20 description and unanswered edge cases are superseded by the 28 November creator update.

## Jambaloop presentation: TV stage + simple phone controller

| TV | Player phone |
| --- | --- |
| Current player and face-up card on a large animated card table | Two large touch buttons: **Higher** and **Lower** |
| Current unbanked run, each player's bank and the selected target | **Change first card** appears only once at start of turn; replacement is final |
| Clear Joker wipe, pair failure and final-five stretch | **BANK** is available after the first correct prediction while the combined total is at or below target − 5. Above that threshold it is unavailable |
| Turn order, scores and win screen; optional recorded presenter later | Small status: your turn / locked / wait; no long instructional text |

Use an accessible full-card-text fallback for players who cannot see the television. A normal action should fit entirely on one phone screen without horizontal navigation or page-swiping. Design the 390×844 portrait, 844×390 landscape and tablet player screens *before* building animations.

## Distinction and roadmap positioning

**Bank** combines classic higher/lower card probabilities, first-card choice, and a particularly interesting persistent Joker risk that can wipe an already accumulated bank. This is different from Dice Rally's dice multipliers. It may **replace or become an alternative to the speculative Risk Vault concept**, which was proposed as a generic bank-or-risk game; do not add two near-identical game tiles.

Other traditional card games to assess after Bank: **Chase the Ace** (swap/elimination), **Blackjack/21** (dealer hit/stand), **Cheat** (claim/challenge) and **Sevens** (shared suit-building). Keep Rummy/other card-hand games lower priority if they require text-heavy player phones; make only distinct, well-tested games.

## Integrated code and follow-up playtesting

The isolated [Bank package](../prototypes/bank/README.md) contains deterministic review scenarios, focused tests and a [local visual review](../prototypes/bank/review.html). It now imports the shared production engine from `bank-game.js`. A same-browser review can inspect its own deck; it does not claim multiplayer secrecy. Production play uses `bank-room.js`, authenticated room routes and a filtered public projection; no live route imports the deterministic scenarios.

The integration includes the original card artwork, TV/phone views, an illustrated rules guide, authenticated actions, retry/revision protection, presence, rematches, Game Night and the existing sealed [room handover](ROOM_HANDOVER_2026-11-29.md). An absent player's turn has an explicit TV-host recovery action after the existing grace period; no card is chosen automatically. A pending opening Joker still applies its penalty if that turn is ended.

Follow-up physical playtesting should compare the two Joker counts, measure turn-based match length and check a real TV with mixed phones. Automated integration and browser results, the reviewed PR and the observed deployment belong in the [integration record](BANK_INTEGRATION_2026-11-29.md). Room recovery requires a configured `ROOM_SEAL_KEY` and an open TV holding its encrypted copy. Keep Bank distinct from a generic Risk Vault concept and from quiz games.
