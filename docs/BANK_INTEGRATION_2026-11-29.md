# Bank — multiplayer integration

**Date:** 29 November 2026

**Scope:** the owner approved connecting the prepared Bank card game to the actual Jambaloop game. This record distinguishes implementation and verification from publication. The wider quality/new-game roadmap remains a plan; this release does not implement accounts or lifetime statistics.

**Working branch:** `feature/bank-card-game-2026-11-29`, based on main `a7bfe419` plus the reviewed preparation commit `a8cc039`.

**Status:** multiplayer implementation and the local release checks below are complete. Pull-request CI, merge and deployment are recorded separately. The observed live baseline before this release was Render build `0acd5621c6d676c13ad321bcbcbb38f163e68e97`.

## What the player gets

Bank is a **pure Higher or Lower card game**, with no quiz questions, category bank, answer timer or factual-answer label. It supports **2–12 individual players** in the existing TV/phone room. The host chooses a winning target of **20, 30 or 40** and **one or two Jokers**; initial setup defaults are 20 points and two Jokers. Both deck variants are implemented, so choosing a single preferred Joker count is no longer a release blocker. Real-group pacing still needs observation; larger rooms and longer targets naturally create more waiting between turns.

The TV shows the current face-up card, active player, saved bank, current run, combined total and final banking limit. Only the active phone can keep/replace, choose Higher or Lower, or Bank. Other phones can follow the public card and see their own bank. The winning display includes the winning run, so a result of 15 banked plus 5 in the run correctly shows 20.

The prepared vault illustrations and exact SVG card faces have been promoted to public assets. Bank's live display type uses the existing licensed Archivo Black face, preserving the heavy capital lettering while meeting Jambaloop's existing unique-font requirement; Bungee is already used by Spin the Wheel. The original portable art review remains a separate reference.

Bank has an original illustrated guide and written instructions. Existing recorded media for the other games remain available. Bank uses optional device speech where supported, house music and a procedural title cue. No newly recorded presenter performance, dedicated music track or captioned MP4 is claimed, and the client should not request nonexistent Bank recordings.

## Rules preserved

The source is the [28 November creator update](GAME_EXPANSION_ROADMAP_2026.md#creator-update--28-november-2026), reconciled in [the Bank design brief](BANK_CARD_GAME_DESIGN.md).

- A complete deck is returned and freshly shuffled for each turn. Ace is 1, Jack 11, Queen 12 and King 13.
- The opening card earns zero. It can be replaced once; the replacement is final and earns zero too.
- Each correct prediction earns one unbanked point. After the first success, Bank transfers the whole run and ends the turn while the combined total is at or below target minus five.
- A wrong prediction or equal rank ends the turn, loses the run and preserves the saved bank.
- A Joker ends the turn and wipes run plus bank. An opening Joker can be replaced before its penalty; keeping it or replacing it with another Joker applies the wipe.
- At combined totals 15/25/35 the player has the final banking opportunity for targets 20/30/40. Above that limit banking is locked. Reaching the target wins immediately without another Bank action.

## Room and action contract

| Layer | Responsibility |
| --- | --- |
| `bank-game.js` | Pure rules engine, exact deck validation, score transitions, immutable successful snapshots, retry receipts and public projection |
| `bank-room.js` | Authenticated player identity, cryptographic shuffle, room phases/scores, host recovery and server-only private state |
| `server.js` | Existing room creation/configuration, authenticated endpoints, streams, presence, sealed handover, rematches and Game Night |
| `public/bank-view.js` / `bank.css` | TV table, phone controls, public scores, outcomes, waiting/recovery copy and final standings |
| `public/app.js` | Setup, displaying the Bank view and sending one pending card choice with its displayed freshness tokens |
| `prototypes/bank/` | Portable local review and reproducible art exports; its engine import now points to the shared authoritative rules |

The private engine remains under `room.bank`. Only its whitelist projection is returned as `state.bank`. The future deck, draw cursor and action receipts are not included in host, player, waiting-player or streamed public state. The TV's recovery copy holds private data only inside the existing authenticated encrypted envelope.

Card actions use `POST /api/rooms/:code/bank`, binding the request to the room match, Bank game ID, turn ID, Bank revision and one action ID. Identity comes from the existing authenticated `x-game-key`, not a player ID in the body. The client locks all Bank card choices while one request is pending. A repeated accepted request is acknowledged without drawing or scoring again; stale or competing requests are rejected.

The outer room phases are `bank-turn`, `bank-result` and `finished`. The inner opening/playing/result state stays in the Bank engine. The existing `/advance` endpoint starts a lobby and lets the host or captain move on after a completed turn. It does not make a card decision for the active player.

## Disconnection and recovery

Bank has no automatic turn clock or automatic card choice. A reconnecting player keeps the same seat, card, run and bank. Existing presence grace applies before an absent phone is considered disconnected; restored rooms also receive the existing recovery allowance.

If the active phone remains disconnected, only the **TV host** can explicitly end that turn using `/bank-pass`, with current game/turn/revision tokens and confirmation. The TV explains the exact consequence before the confirmation:

- An ordinary-card pass draws no card, loses the current run and retains the saved bank.
- A pending opening Joker is resolved as kept, so the bank is wiped. Disconnecting does not become a way to avoid a visible Joker.
- A connected player's turn cannot be passed. The captain can advance a completed result but cannot forfeit another player's active turn.

Bank's plain engine state, including the private deck and retry receipts, participates in the existing sealed room handover. As with the other games, recovery depends on a configured `ROOM_SEAL_KEY` and an open TV holding its encrypted copy. The implementation does not introduce a persistent account or statistics database.

## Catalogue, rematches and Game Night

The integrated catalogue is **28 registered modes plus standalone Marble Race: 29 visible tiles**. Bank's individual player limits and settings apply to creation, joining, configuration, rematch and queued games. Existing phone/TV sessions remain in the same room for replay or a queued transition.

Game Night receives the completed match's actual score order. The winner's score includes the winning run. Existing normalised podium stars, tied placements and per-match deduplication continue to apply; Bank does not fabricate question counts or answer-speed awards.

## Verification record

- Pre-edit installation: `npm ci` passed.
- Pre-edit Node 22 baseline: **722 tests passed**, no failures or skips (including the 30 prepared Bank rules tests).
- Full integrated Node 22 suite: **745 tests passed**, no failures or skips. Includes the 30 pure rules checks, ten adapter checks, six real HTTP/privacy/recovery checks and Bank discovery/media checks.
- Browser gameplay: real gallery/setup flow, active-player permissions, wrong/pair/Joker outcomes, bank/run/combined scoring, a full shuffled match to an immediate winner, captain/TV progression, refreshed phone seat and fresh replay passed. The final full-match run reached its winner after 263 card choices and 93 turns; this is test-driver behaviour, not an estimate of real-group duration.
- Delayed acknowledgement: the server accepted a card action while its HTTP acknowledgement was deliberately lost. The authoritative stream released the old pending lock, the next action worked and the old timeout produced no false failure message.
- Recovery: a real changed-build server restart restored both phone sessions, the active card, bank, run, retry receipt and exact next private draw from the original deck. Phones held no sealed host copy, and public views contained no future deck, cursor or receipts.
- Phone/TV layout: ordinary controls and opening-Joker controls fit 320×568, 390×844 and 844×390 phones, with full-size touch targets. The 12-player TV table, host warning, confirmation/cancellation and disconnected-Joker result were checked. A footer overlap found during the final recovery pass was fixed and the affected recovery flow rerun successfully.
- Illustrated guide: all ten scenes fit 1280×720 and 1920×1080. Live room captions, phone watch note and captain Skip passed. Existing Classic Quiz and Fork films retained playback, seeking, captions and pause on TV and phone. No unpublished Bank media was requested.
- Launcher: all 29 tiles fit 1280×720, 1366×768 and 1920×1080; tablet and phone page sizes, navigation, previews, joining, voice cancellation and reduced motion also passed.
- `git diff --check` and the portable-review rebuild passed. Temporary Playwright installation left runtime dependencies and the lockfile unchanged.

The meaningful release checks include exact scoring/Joker/threshold outcomes, wrong-player and stale/retried commands, public HTTP and stream privacy, disconnection grace, sealed restoration of the future draw, complete browser play, single-screen phone/TV layouts, rematch and Game Night transitions. Browser viewport checks do not establish physical Fire Stick or iOS/Samsung hardware certification, or real-group balance.

## Publication record

This record accompanies the review branch; it does not itself claim a merged commit or live build. The PR and release handoff should record the exact reviewed head, completed CI, merge commit and observed Render deployment after those operations succeed. The existing Fire TV package and signing identity remain unchanged; this update adds Bank to the hosted web game.
