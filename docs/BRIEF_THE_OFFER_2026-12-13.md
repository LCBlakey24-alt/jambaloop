# The Night Broker: sealed-locker deal game brief

**13 December 2026 · owner request · documentation only**

## Status

**Built on branch `claude/the-offer` (13 December 2026) with the recommended defaults; not merged, not deployed, not playtested.** The owner approved the build on 13 December 2026. What was built, the decisions taken for the open questions below and the known limits are in [the build record](THE_OFFER_BUILD_2026-12-13.md). Registered as `offer` (31 registered games plus Marble Race on that branch). There is no audio and no film; computer players and the optional 30-second decision clock are not built.

*Original status (kept for the record):* Brief for owner approval. Not approved for build. Not built. Building happens one game at a time after the physical test night; this is **build position 2 of 4** (after Pinfall Party).

**Genre, not show.** The owner asked for "a Deal or No Deal kind of game". This brief borrows only the genre mechanic (pick a sealed container, open the others, weigh offers). It uses **none** of that show's name, catchphrases ("Deal or no deal?" and similar), red boxes, banker's telephone silhouette, studio set, money board styling or presenter. Players press **Take the offer** or **Play on**; the offer comes from an original unseen character, **the Broker**.

**Name.** The owner chose **The Night Broker** on 13 December 2026 after the name-clearance check of 13 December 2026 (`docs/NAME_CLEARANCE_2026-12-13.md`, branch `claude/name-clearance`). The former working title was "The Offer", a plain phrase that is also the title of an unrelated TV drama. The official register searches listed in that record are still to be run before any public release.

**No gambling.** All values are **fictional points only**. There is no money, no purchase, no prize, no wager and nothing that can be exchanged or carried outside the game. On-screen values never use a currency symbol.

## One-line pitch

One player keeps a sealed locker, opens the rest one by one and decides whether to take the Broker's offer, while everyone else privately knows a locker and can help or bluff.

## Why it is distinct (uniqueness gate)

| Gate question | Answer |
| --- | --- |
| What do players do? | The contestant opens lockers and decides Take the offer / Play on. Everyone else holds one private locker value and makes public claims (truth or bluff) when asked. |
| What does it reward? | Nerve and risk judgement, plus reading people. No trivia. |
| Closest existing titles | **Bank** (push-your-luck card game: risk a run versus bank) and **Spot the Bluff** (find the bluffer). The Night Broker's decision is a single accept-or-refuse against a moving offer, and its bluffing is about *numbers you secretly know*, not a hidden prompt. |
| Why a new game, not a mode? | Neither Bank nor Spot the Bluff has a contestant spotlight, sealed values or an offer. |
| Original look and terms | A left-luggage hall at a seaside railway station after midnight; teal-and-brass lockers with round number tags; a single vertical flip-board listing values still in the hall; offers arrive by pneumatic tube as a printed ticket. |
| Content upkeep | None (no prompts). Upkeep is the value ladder and Broker tuning. |

## Players and length

- **2–12 individual players.** Solo is possible with computer players (bots act as tipsters and can take contestant turns).
- **Full (20 lockers):** about 5 minutes per contestant. **Quick (12 lockers):** about 3 minutes.
- Everyone takes one turn as contestant (seat order shuffled at the start).
- Bigger groups: see "Short-game options" below.

## TV screen

- The hall: 20 lockers in a 5×4 grid, the contestant's chosen locker set apart on a trolley, opened lockers swung open with their value.
- The flip-board of values still in play; a value flips to blank when its locker opens.
- The contestant's name and avatar; tipster names along the bottom with their public honesty record ("2 of 3 checked claims true").
- During **Ask the room**: each tipster's public claim appears ("Priya: locker 7 is HIGH"), or "No comment".
- An offer: the tube thunks, a ticket prints the number. The TV shows the offer and the two choices; it never shows any unopened value.
- Remote: D-pad for host controls (Start, Pause, Move on for an away contestant). Reduced motion: doors simply change state; no swing, no shake.

## Phone screen

One current action at a time:

- **Contestant:** pick your locker (grid of numbered tiles) → open N lockers this round (the counter says how many are left) → optional **Ask the room** button before opening → offer: **Take the offer** / **Play on** → final: **Keep** / **Swap**.
- **Tipster:** a private card: "Your secret: locker 7 holds 2,500." Your private lean (Helper or Spoiler, below) and what it scores. During Ask the room: **Low / Middle / High / No comment** buttons for your locker. Otherwise "Watching" with the board.
- Phone grid at 320px: 4 columns × 5 rows of 64px tiles with large numbers; landscape: 5×4.

## Round-by-round rules

**Value ladder (Full, 20 lockers):** 1, 2, 5, 10, 25, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1,000, 1,500, 2,500, 5,000, 7,500, 10,000 (total 30,068; average about 1,503). Bands for claims: **Low** 1–75 (7 lockers), **Middle** 100–750 (7), **High** 1,000–10,000 (6).

**Quick ladder (12 lockers):** 1, 5, 25, 75, 150, 300, 500, 1,000, 2,500, 5,000, 7,500, 10,000. Bands: Low 1–75, Middle 150–500, High 1,000+.

For each contestant:

1. The server shuffles values into lockers with `node:crypto` (a fresh, independent shuffle per contestant).
2. The contestant picks one locker to keep. Nobody, including tipsters, is ever told its value until the end.
3. Each tipster is privately dealt one other unopened locker (different lockers where possible; shared when tipsters outnumber lockers) and a private **lean**, drawn from a shuffled bag so leans are as even as possible over the whole game.
4. **Opening rounds (Full):** open 5, then 4, 3, 3, 2, 1 lockers; an offer follows each round (six offers). **Quick:** open 4, 3, 2, 1; four offers.
5. Before opening in any round the contestant may press **Ask the room**. Every tipster has 15 seconds to make a public claim about their own locker: Low, Middle, High or No comment. They may tell the truth or bluff. When a claimed locker is later opened, the TV marks the claim honest or a bluff.
6. A tipster whose locker is opened is dealt a new unopened locker at the next offer, preferring lockers no tipster knows.
7. **The offer:** the contestant chooses **Take the offer** (their result is the offer; remaining lockers are then revealed for drama) or **Play on**.
8. If all offers are refused, one other locker and the contestant's own remain. With **Final swap** on (host setting, default on) the contestant may **Keep** or **Swap**. Their result is the value in the locker they end with.
9. **End-of-turn reveal**, server-staged as in So Close: remaining lockers, then the contestant's locker after a short pause, then each tipster's lean and earnings. No value is sent to any screen before its stage.

### The Broker's offer formula

Published in the rules so it is fair and explainable; only the small per-game wobble is secret.

- `EV` = average of all unopened values, including the contestant's own locker.
- `factor` by offer number. Full: **0.22, 0.34, 0.46, 0.60, 0.76, 0.90**. Quick: **0.30, 0.50, 0.70, 0.88**.
- **Temperament**, drawn once per game and the same for every contestant: Cautious −0.04, Even 0, Generous +0.04.
- **Wobble**, a secret list of one value per offer number in −0.06 to +0.06, drawn once per game and the **same for every contestant**.
- `offer = round2sf( clamp( EV × (factor + temperament + wobble[n]), lowest unopened, highest unopened ) )`, where `round2sf` rounds to two significant figures (339 → 340; 1,234 → 1,200; values under 100 stay whole).

So two contestants facing the same unopened values at the same offer number get the same offer: personality without unfairness. Example: after round 1 the opened values are 2, 50, 300, 1,000 and 7,500. The other 15 sum to 21,216, so `EV` is about 1,414. With Even temperament and a +0.02 wobble the factor is 0.24, giving 339, shown as **340**.

## Scoring and winning

**Contestant result:** the offer taken, or the locker value ended with.

**Tipster earnings (per contestant game), so everyone stays engaged:**

- **Helper:** earns 10% of the contestant's result.
- **Spoiler:** earns 10% of what the contestant missed: `best offer they saw − their result`, if positive. A contestant who takes their best offer leaves a Spoiler nothing.
- **Credibility** is public, not points: each phone's honesty record is shown on the TV and tells the room how far to trust them next time. Spoilers who bluff burn their record.

**Winning (proposal):** final score = your own contestant result + all your tipster earnings ("Total"). The owner's original wording, **Best result only** (highest contestant result wins; tip earnings as a "Sharpest tipster" award and tie-break), is offered as a host setting. Equal scores are joint winners. Game Night uses podium stars from placings; bots never earn stars.

**Optional, off by default:** *Spot the spoiler*: at the end of their turn the contestant may name one tipster as a Spoiler; a correct call earns 100.

## Short-game options for big groups

1. **Quick lockers** (12 lockers, four offers) halves each turn.
2. **Contestant draw:** the host sets 2–6 contestants, drawn fairly (players who have been contestant least recently in this room first). Everyone else tips. Contestants rank by result; a separate "Sharpest tipster" award goes to the best tipster.
3. **Teams (9+ recommended):** 2–4 teams each take one contestant turn; team members vote Take/Play on and Keep/Swap on their phones (majority; a tie goes to the team captain). Other teams' players are tipsters.

## Fairness, timing and authority

- The server owns locker values, tips, leans, offers, opening order, results and reveal stages. Clients send only choices (`turnId`, `revision`, `actionId`, as Bank does); retries return the stored outcome.
- The game is largely luck plus nerve by design. Fairness comes from the same published formula, temperament and wobble for every contestant, and an independent shuffle each turn. Contestant order is shuffled; going last confers only knowledge of rivals' results (stated in the rules).
- Timers: decisions have **no clock by default** (No rush). Optional host clock: 30 seconds per offer decision. Ask the room has a fixed 15-second claim window.

## Privacy

- Locker values live only in server state until their reveal stage. The TV is neutral.
- Each tip goes only to that tipster's phone; leans likewise. The contestant's own locker value is never told to anyone before the end.
- Public state, the sealed copy's client-facing projections, logs and Game Night records never carry values, tips or leans. Nothing is logged except anonymous errors.
- Claims are structured buttons (Low/Middle/High/No comment): no free text, so nothing to moderate.

## Reconnects and absent players

- Everything is plain data (`room.offer = {order, current, lockers:[...], own, opened:[], tips:Map, leans:Map, claims, offers, results}`) so a refresh or sealed handover resumes exactly. A refreshed tipster gets their own tip and lean again; nobody else does.
- **Contestant away:** the existing 18-second presence grace, then the TV host (or captain while the TV is gone) may **Move on**: their turn moves to the end of the queue without penalty, its state kept. If they are still away when everyone else has played, **Finish without them** marks them "did not play", excluded from placings and stars.
- **Tipster away:** their claim shows "No comment"; their tip is not reassigned mid-ask. Only players who took their contestant turn are ranked.
- New timers (claim window, staged reveal, optional decision clock) go in `TRANSIENT` and are re-armed in `resumeTimers` from stored deadlines.

## Bots

- Host-added in the lobby, labelled "Computer", never earn Game Night stars. Bots count toward the 2-player minimum; at least one human is required; one human plus bots is practice for Game Night.
- **As contestant**, using only what a phone would know (opened values, offers, public claims, honesty records): **Easy** takes any offer above 0.6 × `EV` from the third offer, otherwise plays on with some randomness; **Medium** takes an offer at or above 0.85 × `EV`, or when at most one High value remains; **Hard** compares the offer with a cautious "certainty value" of the remaining lockers and adjusts for claims, weighted by each tipster's honesty record. A bot contestant always asks the room.
- **As tipster**: Helpers tell the truth. Spoilers bluff: Easy always bluffs the opposite band, Hard mixes in some true claims to build credibility. Bot code reads only its own tip, never other lockers.
- Bots think for 2–5 seconds so pacing feels natural.

## Accessibility

- No timing skill. Large numbered tiles, number plus colour, text for every value and offer, no sound needed, captions for any Broker line, focus visible on TV, everything D-pad reachable.
- Reduced motion removes door swings and ticket animation. Screen-reader labels give locker number and state ("Locker 12, opened, 400").

## Content and art needs

- **Original art only:** locker hall, locker doors and tags, flip-board, pneumatic tube and ticket, Broker silhouette suggestion (an unseen figure behind frosted glass, not a telephone). Record any third-party pack in [BRANDING_ASSETS.md](BRANDING_ASSETS.md) first, CC0 preferred, for this game only.
- **Audio:** door clunk, tube thunk, ticket print. A Broker voice could later reuse an existing original presenter voice with captions; **no new audio is promised** by this brief.
- Not After Hours: no prompts.

## Reuse of existing code

- Room lifecycle, presence, captain cover, Move on / pass pattern (`bank-room.js` `passBank`).
- Server-private state with a whitelist public view, action receipts and freshness (`bank-game.js`).
- Server-staged reveal timing (`estimate-reveal.js`, `scheduleEstimateStages`).
- Fair seat shuffle (`startBank`), eligible-entrant ranking (Hot Potato), results and Game Night outcome (`result-ranks.js`, `game-night-results.js`).

## Risks and open questions for the owner

1. **Ranking:** Total (own result + tipster earnings, proposed) or Best result only (your original wording) as the default?
2. **Ladder:** happy with 1 to 10,000 over 20 lockers, and the 12-locker Quick ladder?
3. **Broker:** happy with the published formula, the three temperaments and a small secret wobble? Should the TV hint at the temperament ("The Broker sounds generous tonight")?
4. **Final swap:** on by default?
5. **Claims:** bands (Low/Middle/High, proposed) or exact values?
6. **Ask the room:** unlimited (once before each opening round, proposed) or limited to two or three per turn?
7. **Spoiler share:** 10% of "missed" value and Helper 10% of result: right weights? Should tipsters' leans be revealed after each turn (proposed) or only at the end?
8. **Spot the spoiler:** include as an option, or leave out?
9. **Big groups:** which default for 9+: Teams (proposed), Contestant draw or Quick lockers?
10. **Contestant leaving mid-turn and never returning:** "did not play" (proposed), or keep their last offer as their result?
11. **Broker voice:** reuse an existing presenter later, or keep text only?
12. **Name:** decided 13 December 2026: **The Night Broker** (formerly "The Offer").

## Tests to write when built

- Offer formula: worked examples for each offer number and temperament; rounding; clamping to remaining range; identical offers for identical boards across contestants.
- Schedules: Full opens 18 of 19 with six offers; Quick opens 10 of 11 with four offers; final swap on and off.
- Scoring: Helper and Spoiler earnings (including a contestant who takes the best offer), Total and Best-result rankings, ties, Spot the spoiler.
- Privacy: no unopened value, tip or lean in TV state, another phone's state, logs or Game Night records; each tipster sees only their own tip; the contestant's locker reaches no client before its reveal stage; reconnect during a staged reveal.
- Authority: only the contestant opens and decides; retried actions are idempotent; stale `turnId`/`revision` refused.
- Recovery: Move on and return, Finish without them, tipster away during Ask the room, sealed handover mid-claim window re-arms the timer.
- Bots: labelled, use only phone-equivalent views, never in the Game Night ledger, count toward the minimum with one human required.
- Browser: 320px portrait grid, landscape, TV 1280×720 with D-pad only, reduced motion.

## Rough build size and order

**Medium** (rules and privacy are straightforward; staging, tipster flow and big-group options need care). **Build position 2 of 4.**
