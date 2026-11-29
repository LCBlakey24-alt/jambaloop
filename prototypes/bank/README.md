# Bank preparation package

**Status: offline review reference, 29 November 2026.** Following the owner's approval, Bank is implemented in the multiplayer server, catalogue and Game Night code. See the [integration record](../../docs/BANK_INTEGRATION_2026-11-29.md) for verification and publication status. This separate package retains the original visual review and repeatable examples; its engine import now points to the shared production rules.

Bank is entirely a Higher/Lower card game and contains no quiz questions.

The current rules come from the **Creator update · 28 November 2026** in [the expansion roadmap](../../docs/GAME_EXPANSION_ROADMAP_2026.md#creator-update--28-november-2026). That update resolves the older Bank brief's counting questions. It must not be replaced with assumptions from another higher-or-lower game.

## Open the review

For a portable preview, open **`bank-review.html`** directly in a modern browser. This single file contains the engine, scenarios, controls, all 55 card SVGs, exported illustrations and Bungee/Outfit fonts with their licences. It needs no connection, local server or installed dependencies. It remains a local hot-seat demonstration with sample players, not a multiplayer room.

To rebuild that file after editing the review sources or artwork, run from the repository root:

```sh
node prototypes/bank/build-review.mjs
```

The dependency-free exporter reads the current source files, validates the bundled module syntax and embedded resource references, and overwrites `prototypes/bank/bank-review.html`. It reports the size and SHA-256 hash; identical inputs produce identical output. Edit `review.html`, `review.css`, `review.js`, the shared root `bank-game.js`, `scenarios.js` and the artwork rather than the generated HTML. Only exported illustrations are included; original raster masters and `node_modules` are excluded.

For the source version during development, serve the repository root:

```sh
python3 -m http.server 32380 --bind 127.0.0.1
```

Open `http://127.0.0.1:32380/prototypes/bank/review.html`. Both versions accept query parameters such as `?view=tv`, `?view=phone`, `?scenario=joker-at-19` and `?viewer=waiting`; combine them with `&` to review a specific surface and situation. The editable source version needs the local server so its ES modules and relative font paths load correctly.

## Rules implemented

- Choose a target of **20, 30 or 40**. Ace is 1, Jack 11, Queen 12 and King 13.
- Each turn starts with a fresh, complete shuffled deck. The opening card earns zero. It may be kept or replaced once; the replacement is final and also earns zero.
- Each correct Higher/Lower prediction earns one unbanked point. After the first correct prediction, the whole run may be banked and the turn ends, subject to the final-five rule.
- A wrong prediction or equal rank ends the turn and removes the run. The saved bank remains intact.
- A Joker removes the run **and** saved bank. An opening Joker has no penalty until kept: its one replacement may save the bank. A Joker on that replacement immediately applies the penalty.
- The final banking opportunity is **bank + run = target − 5**. At 15 against 20, bank or push. At 16–19, Bank is unavailable. The equivalent last-bank totals are 25 and 35.
- Reaching the target with saved bank plus the current run wins immediately. No final Bank click is required. The terminal state preserves the actual bank/run split, so 15 saved plus 5 earned is a winning total of 20.

**One and two Jokers are supported variants.** The engine requires an explicit count and supplies no default. The integrated setup initially selects two Jokers and a target of 20, with 2–12 individual players. The isolated review retains its provisional setting label and the engine's wider technical input bound; neither claims a preferred physical-play balance. Start physical pacing tests with two, four and eight players.

## A concrete turn

Alex already has 12 saved points. The starter earns zero. Three correct predictions earn a run of 3: **12 + 3 = 15**. Alex can Bank those three, or make another prediction. A fourth correct prediction makes **12 + 4 = 16**, so Bank disappears. Four further correct predictions reach 20 combined and win. A wrong guess or pair anywhere in that run loses the run and leaves the saved 12. A Joker loses both.

## Engine API

`engine.js` re-exports the pure root `bank-game.js` module, which has no dependencies, network access, clocks or browser storage. Successful actions return a new state; failed actions and retries do not mutate the supplied snapshot. Production registration and authentication belong to the separate room adapter.

```js
import {randomInt} from 'node:crypto';
import {createDeck, shuffleDeck, createGame, act, publicView} from './engine.js';

const deckFactory = ({jokerCount}) => shuffleDeck(createDeck({jokerCount}), randomInt);
let state = createGame({
  gameId: 'fresh-match-id',
  players: [{id:'p1', name:'Alex'}, {id:'p2', name:'Sam'}],
  target: 20,
  jokerCount: 2, // provisional review setting, explicitly supplied
}, {deckFactory});

const command = {
  gameId:state.gameId,
  turnId:state.turnId,
  revision:state.revision,
  actionId:'unique-client-request-id',
  type:'predict',
  direction:'higher',
};
const result = act(state, {role:'player', playerId:'p1'}, command, {deckFactory});
if (result.ok) state = result.state;
const phoneSnapshot = publicView(state, 'p1');
```

`createDeck({jokerCount})` creates the canonical 52 ordinary cards plus the chosen Jokers. `shuffleDeck(deck, randomInt)` uses a caller-supplied bounded integer generator and does not alter its input. A server adapter should use `node:crypto.randomInt`; the client must never choose the live deck. `deckFactory` is required when creating a match and advancing a turn. It must return every expected card exactly once. The engine validates the deck and discards unrecognised object fields.

An ordinary card is `{id:'spades-1', rank:1, suit:'spades'}`. The other suits are `clubs`, `diamonds` and `hearts`. A Joker is `{id:'joker-1', rank:0, suit:'joker'}`. Public cards add a full text `label`, such as “Ace of spades”. Rank 0 is an internal Joker marker; a Joker is never compared as a low ordinary card.

| Action | Who may request it | Result |
| --- | --- | --- |
| `keep` | Active player, opening phase | Keep the zero-point starter; keeping a Joker applies its penalty |
| `replace` | Active player, opening phase | Replace once, earn zero, accept the new card |
| `predict` with `higher`/`lower` | Active player, ordinary current card | Reveal one card and resolve its outcome; also implicitly keeps a normal opening card |
| `bank` | Active player, eligible run | Transfer the whole run to the saved bank and end the turn |
| `advance` | Trusted host authority, after turn result | Rotate to the next player and start with a fresh deck |

Initial state has `phase:'opening'`, `revision:0`, `turnNumber:1`, `turnId:gameId + ':1'`, zero banks and zero run. Other phases are `playing`, `turn-result` and `finished`. Results return `{ok, state, event, duplicate}` or `{ok:false, state, duplicate:false, error:{code,message}}`.

## Privacy, retries and integration boundary

`trustedActor` is an internal server-derived identity, **not a field to trust from a request body**. The production `bank-room.js` adapter authenticates the existing room/player session, then translates it to `{role:'player', playerId}` or an explicitly authorised `{role:'host'}` advance permission. The engine has no HTTP authentication and is not a substitute for it.

Every command binds to a game, turn and revision. Only the active player can choose the card action; the host cannot choose Higher/Lower or Bank for them. A per-actor action ID makes repeated delivery idempotent. Reusing an ID for a different command is rejected. The most recent 128 successful receipts are retained; older retried requests still fail their stale revision. An acknowledged retry returns the latest state with `duplicate:true`; do not replay its old animation.

The full state includes the future deck, draw cursor and receipt cache. **Never serialize it directly to a host, phone, spectator, log or live stream.** `publicView(state, viewerId)` is a detached whitelist containing the current public card, banks, run, combined score, target, phase and public outcome. It exposes action buttons only for the active viewer. Future draws, the cursor and receipt cache are omitted. Public player IDs are not session credentials.

The state is JSON-compatible, and tests verify restoring the next draw and duplicate protections after a JSON round-trip. The multiplayer adapter keeps it inside the existing sealed room handover and handles commands synchronously so competing requests cannot both apply to the same old state. Authenticated HTTP/stream privacy, reconnects, disconnection grace/host pass, rematches and Game Night are covered separately in the [integration record](../../docs/BANK_INTEGRATION_2026-11-29.md); the offline preview itself is not a network test.

## Repeatable review scenarios

`scenarios.js` exports `scenarios` and `createScenario(id, {jokerCount})`. It returns a label, description, state and fixed `deckFactory`. Scenarios cover an ordinary opening, last Bank at 15, forced finish at 16, Joker at 19, opening Joker, replacement Joker, ordinary miss, equal-rank pair and immediate winning twentieth point.

These examples deliberately seed earlier banked points and use known future cards to demonstrate the rule. They are not a source of randomness and **must not be imported by a live room adapter**. A local hot-seat review runs the entire engine in one browser, so its private state can be inspected by that reviewer. That is expected for this local prototype and is not multiplayer secrecy.

## Verification and release gate

### Prepared visual assets

The original vault illustrations, card faces and local UI are ready for review. Exact ranks, suits and scores are rendered from data rather than painted into the atmosphere art.

| Asset | Prepared output |
| --- | --- |
| Shelf cover | `art/cover.webp`, 410 × 410; `art/cover-small.webp`, 205 × 205 |
| TV stage | `art/stage.webp`, 1600 × 900, with a clear centre for the card and scores |
| Phone illustration | `art/phone.webp`, 480 × 288, 40,724 bytes (below 40 KiB) |
| Exact playing cards | `art/cards/`: 52 ordinary faces, two Joker identifiers and one back |
| Rebuild and provenance | `build-art.py`, `build-card-art.mjs`, both manifests and `art/prompts.json`; compressed source masters under `art/masters/` |
| Portable review | `bank-review.html`; rebuild with `node prototypes/bank/build-review.mjs` from the repository root |

The [asset register](../../docs/BRANDING_ASSETS.md#bank-preparation-artwork-29-november-2026-not-live) records the original art and existing Bungee/Outfit font licences, followed by the production promotion and Archivo Black title choice. Bank's integrated guide is illustrated with optional device speech; no new recording, dedicated music or MP4 guide film has been produced.

### Checks performed

Run the focused engine tests with Node 22:

```sh
node --test prototypes/bank/engine.test.js
```

The 30 tests cover deck composition, injected shuffle, starter/replacement counting, face ranks, wrong/pair/Joker outcomes, the final-five boundary and immediate win for all three targets, a complete forty-point run, actor restrictions, stale/concurrent actions, retries, fresh-deck rotation, JSON restore and public-state filtering. The labelled scenarios are also checked under one- and two-Joker configurations.

The local Chromium review passed **17 focused browser checks**, covering scoring/turn controls, waiting phones, all target selectors, reduced motion, asset loading and layout. Phone viewports were 320 × 568, 390 × 844, 844 × 390 and 1024 × 768; TV viewports were 1280 × 720 and 1920 × 1080. Visible controls stayed on screen, without horizontal or vertical page overflow in the isolated views. These are browser viewport checks, not physical Fire Stick or phone hardware tests. [Recorded results](verification/browser-checks.json) and [table/controller capture](verification/table-and-controller.png) are included. The portable HTML was also opened directly as a local file: its cards, banking/win behaviour and random match worked with no external requests or page errors.

Before edits, `npm ci` succeeded and the existing 692-test suite was run on Node 22.23.5. It passed 679 checks; 13 asset-presence checks failed because the inherited sparse checkout omitted tracked audio/video files. After materialising those exact files from `HEAD`, all seven affected test files passed (37/37). No test assertions or application source were changed to resolve that workspace issue.

The owner has now approved integration, and Bank is registered in `released-games.js` and `public/game-config.js` in the integrated code. The [integration record](../../docs/BANK_INTEGRATION_2026-11-29.md) is the source for the combined release checks and publication status. Physical deck comparison, real-device playtesting and match-length observations remain useful follow-up work; this reference does not claim they have occurred.
