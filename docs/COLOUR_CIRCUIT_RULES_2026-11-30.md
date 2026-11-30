# Colour Circuit — original table rules

**Rules version:** `circuit-2026-11-30`. **Players:** 2–8, individually. **Working title:** Colour Circuit. This is Jambaloop's independently authored matching-card game, with its own deck, presentation, names and text.

The server engine and its deterministic checks are implemented in `colour-circuit-game.js` and `test/colour-circuit-game.test.js`. The room adapter, catalogue and TV/phone views integrate that engine separately. A seeded simulation is a rules check, not a family playtest or an assurance of a particular playing time.

## The quick explanation

Match the centre card by colour, number or action symbol. Play one card on your turn, or draw one. A drawn card can be played immediately if it fits; otherwise keep it and the next player goes. Be the first to empty your hand. Your phone shows your own cards; the TV shows the shared table and everyone's card count.

There are no quiz questions, reaction tests or hidden last-card penalties. When someone reaches one card, the table announces it automatically.

## Deck and setup

| Colour | Persistent shape | Number cards | Coloured actions |
| --- | --- | --- | --- |
| Coral | Circle | Two each of 1–9 | Two Jump, two Turnaround, two Charge +2 |
| Amber | Diamond | Two each of 1–9 | Two Jump, two Turnaround, two Charge +2 |
| Teal | Triangle | Two each of 1–9 | Two Jump, two Turnaround, two Charge +2 |
| Violet | Square | Two each of 1–9 | Two Jump, two Turnaround, two Charge +2 |

Add four **Prism** and four **Surge +4** cards. The complete deck has **104 cards**: 72 number cards, 24 coloured action cards and eight colour-changing cards. Shapes and written colour names identify a colour as well as its hue.

The server shuffles the complete deck, deals seven cards to each player, and opens with a numbered card. It selects the first player randomly; joining the room first does not reserve the first turn. The seats themselves remain in room order. Play begins in the forward direction shown by the table.

Even at eight seats, 56 dealt cards cannot exhaust the 72 numbered cards, so a numbered opening card is always available. Opening action penalties never occur.

## A turn

1. Play one legal card from your hand. A numbered card matches the active colour or the top card's number. A coloured action matches the active colour or the top card's action type. A Prism can always be played. A Surge has the additional restriction below.
2. Alternatively, draw exactly one card. Drawing is allowed even when a card in your hand could be played.
3. If that newly drawn card is legal, choose **Play** or **Keep**. Only that particular card can be played after drawing; older cards in the hand cannot be substituted, and another card cannot be drawn during the same turn.
4. An unplayable draw ends the turn automatically. Keeping a playable draw also ends the turn. Playing a drawn card resolves it just like a card from the original hand.

A Prism or Surge needs a colour choice before the play is submitted. The card and colour choice are accepted together; the server never leaves the table waiting in a partly applied wild-card action.

## Action cards

| Card | What happens |
| --- | --- |
| **Jump** | The next player misses this turn. At two seats, the player who used Jump plays again. |
| **Turnaround** | Reverse the direction. At two seats it also misses the opponent, so its player plays again. |
| **Charge +2** | The next player draws two and misses this turn. |
| **Prism** | Choose any of the four colours, including the current one. Having another legal card does not stop a Prism. |
| **Surge +4** | Choose any colour; the next player draws four and misses this turn. A Surge is legal only when its player has **no card of the currently active colour**. Matching only the number or action type does not prevent a Surge. The server checks this without revealing the hand. |

Draw penalties resolve immediately. They cannot be stacked, deflected or challenged. There is no jump-in play and no simultaneous double-card play. The next eligible seat is calculated on the server after direction changes, penalties and missed turns.

Using the final card wins, including an action card. A final Charge or Surge first applies its draw penalty, then the result is recorded. A final Prism or Surge still needs its colour choice. If the finite supply cannot satisfy an entire penalty, take the cards actually available; the missed turn still applies and the table states the actual number drawn.

## Recycling, exceptional endings and tied places

When the draw pile empties, keep the top discard in the centre and shuffle the older discards into a new draw pile. The active colour remains unchanged, including after a Prism or Surge. Cards in hands never enter that shuffle.

Ordinarily the player with an empty hand wins. Two exceptional endings make the number of completed turns finite:

- **Exhausted table:** if a full circuit of players cannot draw any card and nobody plays or draws a card in between, the round ends. The fewest remaining cards wins. An actual play or draw resets this consecutive empty-draw count.
- **Long circuit:** the round ends after **400 completed turns**. The table exposes the turn count and limit. The fewest remaining cards wins. A playable-card decision after drawing is part of the same turn, so the player can finish that decision before the limit is applied.

Equal card counts share a placing. For example, remaining counts of 1, 1 and 3 rank **joint first, joint first, third**. There is no alphabetical or join-order tiebreak. During a normal empty-hand win, the other players are also ranked by remaining card count. Number values and special cards do not carry extra penalty points. Jambaloop can use these placings for its existing Game Night stars.

The 400-turn limit is a safety boundary, not a round-duration promise. A group can still take as long as it wants to make a turn. In the recorded simulation below, no game reached that boundary.

## Leaving, reconnecting and private cards

Reconnecting restores the same hand and the same unfinished turn. The server stores the whole state; clients cannot choose their hand or the next shuffled card.

If the active phone has genuinely disconnected, only the TV host can deliberately pass that turn through the room's existing presence check and confirmation. On a fresh turn, that player draws one card and keeps it before play passes. If the player already drew a playable card, the existing drawn card is kept and no additional card is drawn. Passing never lets the host inspect or play the absent person's cards. It does not automatically remove them from the match.

All network actions carry a game ID, turn ID, revision and action ID. Retrying an accepted action does not replay it. An old screen cannot act on a later turn. Player identity comes from the authenticated room session, never a player ID supplied in the request body.

The TV and other phones receive public card counts, the top card, chosen colour, direction, played-card effects and results. A player receives only their own face-up hand. Public event messages never reveal a drawn card's face. Deck order, other hands and action receipts stay on the server. Reduced-motion presentation and sound-off play do not change any rule.

## Deterministic check recorded 30 November 2026

Run `node scripts/colour-circuit-balance.mjs 200` to reproduce these 600 seeded games. Bots choose a random legal card, and choose a most-held colour for a colour changer, breaking equal colour counts randomly. They draw when no legal card is present. Every accepted action checks that all 104 distinct cards still exist exactly once.

| Seats | Games | Median completed turns | 90th percentile | Range | Empty-hand endings | Turn-limit / stalled endings |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | 200 | 26 | 72 | 9–173 | 200 | 0 / 0 |
| 4 | 200 | 42 | 78 | 17–127 | 200 | 0 / 0 |
| 8 | 200 | 65 | 101 | 32–166 | 200 | 0 / 0 |

The randomly chosen starting player won 51.5%, 27% and 13% of these samples, respectively. Those sample rates are compatible with ordinary variation around equal seat chances, but are **not proof of strategic fairness**. The bot does not model saving a penalty, targeting a nearly empty neighbour, deliberately drawing, family learning time or real phone latency. The deck recycled in 1, 1 and 37 games respectively, exercising that path at the largest table. All 600 games conserved the deck and produced a result; none tied under this play policy.

Sixteen engine tests additionally cover illegal and out-of-turn play, private projections, stale/repeated actions, two-seat Turnaround and Jump, final-card and partly available penalties, restricted Surge eligibility, recycling, deliberate exhausted-deck and turn-limit ties, and passing an already-drawn disconnected turn. These tests do not replace the room authentication, browser-layout and physical TV checks performed by the integration work.
