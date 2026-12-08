# Relic Riot — characters, cards and animated presentation

> **Update, 5 December 2026:** much of the character part of this plan is now built on a review branch (not merged or deployed). There are twelve characters, six Heroes and six Monsters. Each has their own 24-card deck and three named cards. A pick phase on the phones replaces the random hero deal. Play is for 2 to 12 players, as a free-for-all or Heroes v Monsters. The current rules are [RELIC_RIOT_RULES_2026-12-05.md](RELIC_RIOT_RULES_2026-12-05.md), and [RELIC_RIOT_REVIEW_2026-12-05.md](RELIC_RIOT_REVIEW_2026-12-05.md) covers what changed, the balance measurements and what still needs a real group. The animated character states (talk, attack, hit, knocked out) and the new card art described below are **still proposals**: every character has a still, original SVG portrait.

**Owner direction:** 1 December 2026. **Status:** design roadmap for improving the existing Relic Riot game. The hero picker, additional personal cards and character-state artwork described below are proposals; this document does not implement them or add another game tile.

**Illustrations, 4 December 2026 (PR #209), brought onto the 12-character game on 8 December 2026.** PR #209 painted the four original heroes (portraits and casting poses), their four signature cards (Lantern Lunge, Hedge Hammer, Cloud Cushion, Parcel Pounce) and five shared cards (Relic Rattle, Quick Jab, Pocket Ward, Campfire Snack, Bright Idea). In the current game those prints show on the phone's chosen card and the TV's last play, the painted portraits replace those four heroes' vector portraits, and a short silent spell travels from the acting seat to the seat it struck. The eight newer characters, their cards and the other named and shared cards have no paintings yet and keep their vector portraits and icon cards. PR #209's field guide and re-cut film described the old four-hero rules and were not brought in. See [the integration record](ART_PRS_INTEGRATION_2026-12-08.md).

The owner wants an approachable fantasy card battle with characters worth choosing, individual abilities, attractive playing cards and a clear phone controller. Characters should visibly talk, attack, react to a hit and become knocked out. Build on Relic Riot's original characters and working room flow, with the TV staging the action and each phone holding its owner's cards.

## 1. What already exists, and what this plan adds

The source inspected for this plan is `relic-riot-game.js`, `card-table-room.js`, `public/card-table-view.js`, `public/card-table.css`, `scripts/build-card-table-art.mjs`, the card-table tests and [the current rulebook](RELIC_RIOT_RULES_2026-11-30.md). The existing cover was also inspected visually. Current source takes precedence over older documents that still describe this game as unimplemented.

| Area | Existing implementation | Proposed next work |
| --- | --- | --- |
| Players and characters | 2–4 players; four original heroes, randomly assigned without duplicates | An understandable hero picker, with random assignment retained as a quick option |
| Individual abilities | Each hero has four copies of one personal trick in a 24-card deck | Better explanations first; subsequently trial two further personal card designs per hero |
| Core rules | Private hands, attacks, shield, healing, drawing and bounded Chains; opening protection and an escalating storm | Preserve these rules during the first presentation update |
| Phone | Own hand and resources; tap to inspect; choose a legal rival; separate Play button | Larger effect preview, clearer health/protection, target confirmation and hero identity |
| Shared TV | Heroes, health bars/numbers, protection, hand counts, played cards, storm and final places | Character poses, distinct effects, readable damage breakdown and a calmer action presentation |
| Art | Four original single-pose SVG portraits, an arena, covers and compact derivatives | A consistent reference sheet and eight state drawings for each hero |
| Cards | Symbol, title, effect text and coloured frame | Original illustrations inside a shared readable card system |
| Reliability | Authenticated actions, stale/retry checks, private projections and sealed recovery | Extend these guarantees to hero selection and presentation event handling |

**Recommended order:** make choosing and understanding the four current heroes enjoyable; produce a small visual prototype using the current rules; test deeper decks separately. This separates whether a character is fun to see and control from whether a new numerical ability is fair.

## 2. The four heroes and why someone would choose them

These names and current tricks are already in the game. The personality and visual notes below develop their existing identity; they do not replace it with a commercial game's characters.

| Hero | Current personal trick | Reason to choose them | Real limitation to explain |
| --- | --- | --- | --- |
| **Luma Reed — Lantern Scout** | **Lantern Lunge:** deal 4 damage to one rival | The clearest attacking hero. Good for a new player who wants direct decisions and a satisfying finishing blow | Her personal trick adds no healing, shield or card draw. Opening protection can reduce health damage, and shield absorbs damage first |
| **Bramble-8 — Brass Gardener** | **Hedge Hammer:** deal 3 damage; gain 1 shield only if currently at zero shield | A steady fighter who can rebuild a little protection while attacking | Repeated tricks do not grow an untouched shield stack. The storm ignores shield, so defending indefinitely cannot win |
| **Nimbus Nell — Cloud Shepherd** | **Cloud Cushion:** deal 3 damage and recover 1 health | A recovery specialist who can attack while repairing a small amount of earlier damage | Healing at 12 health is wasted. It cannot revive a knocked-out hero or cancel storm damage after knockout |
| **Mox Cap — Mushroom Courier** | **Parcel Pounce:** deal 1 damage, draw 2, then Chain | The combination specialist. More card options help plan a strong second or third play | Drawing stops at seven cards, the turn stops after three plays, and a Chain on the third play grants no fourth card |

The picker should use plain descriptions such as **Direct attacks**, **Attack and protect**, **Attack and recover**, and **Cards and combinations**. Do not label a hero “best”, assign an unsupported win percentage, or imply that a high number of abilities makes one stronger.

### Character direction

- **Luma:** an adventurous bog explorer, broad green hood, warm lantern, sturdy boots and a determined but friendly expression. Attack poses send a stylised ribbon of light towards the arena rather than show a realistic weapon wound.
- **Bramble-8:** a rounded brass gardening automaton, square glowing face, leaf antenna and planter-like chest. Protection grows as a small hedge; hit reactions briefly tilt the leaf antenna and face display. Preserve the friendly silhouette rather than making a heavy military robot.
- **Nell:** a cloud shepherd with recognisable cloud-shaped hair, blue clothing and a curved staff. Healing looks like gathering a little cloud around herself; an attack is a soft gust with a clear impact marker.
- **Mox:** a mushroom-capped courier with a cross-body satchel, short boots and an eager forward lean. Draw/Chain actions use parcels and delivery tags. Keep the cap shape and spots consistent in every pose.

All four should remain recognisable as small silhouettes on a TV. Give each a different outline, prop and movement rhythm as well as a colour. Names, expressions, icons, card wording and illustrations remain original Jambaloop work.

## 3. Hero selection: a meaningful choice without a speed race

**Proposed flow:** after the room is ready, the TV introduces the four heroes. The host can choose **Pick heroes** or **Surprise us**. In Pick heroes, the server randomises a short draft order independently from the later match's turn order. One player at a time chooses an available hero on their own phone. Other players may read the profiles while they wait. This avoids giving the fastest connection the first pick.

Each profile needs only a portrait, name, plain play-style label, exact personal-trick text and one limitation. A **Choose this hero** button locks the selection. Show the chosen portrait and player name on the TV immediately. With only four heroes, each can appear in at most one seat; duplicate picks and counterfactual “you almost had this hero” animations are unnecessary.

**Surprise me** selects randomly from remaining heroes on that player's draft turn. The host's **Surprise us** option retains the current fast random assignment. A rematch can offer a new draft with the previous hero highlighted as a preference, without silently reserving unavailable heroes or guaranteeing the same seat order.

Implementation requirements:

- The server owns the selection phase, draft order, accepted assignments and completion state. No hand is dealt until selection is complete.
- Authenticate a pick from the existing player session; use phase/revision/action identifiers and idempotent retries. A replayed request cannot change an already accepted pick or steal a hero.
- Save the selection state as plain room data. Refreshing either screen restores the accepted choices. A disconnected pick uses the existing grace and explicit host recovery pattern; never silently replace a connected player's choice.
- Keep new-match turn order independent of hero draft order. A match must still have the existing player count, distinct heroes and a fresh private shuffle for each deck.
- No countdown is needed for the first picker. If an optional timer is introduced later, specify expiry, pause and `resumeTimers` recovery before implementing it.

This is a proposal. Current production starts with random assignments and has no selection phase.

## 4. The card system: make the current deck readable first

### Current complete deck

Each hero has 24 card instances. Across four heroes that is 96 instances, but only **nine distinct card designs**: five common effects and four personal tricks. Do not describe repeated copies as newly authored card types.

| Copies in each deck | Card | Current effect |
| ---: | --- | --- |
| 7 | Relic Rattle | Deal 3 damage to one rival |
| 3 | Pocket Ward | Gain 2 shield, up to 5 |
| 3 | Campfire Snack | Recover 2 health, up to 12 |
| 3 | Bright Idea | Draw 1, then Chain |
| 4 | Quick Jab | Deal 1 damage, then Chain |
| 4 | That hero's personal trick | The individual effect in the hero table |

Use a consistent visual grammar: **damage**, **shield**, **health**, **draw**, **Chain**. Pair each symbol with a number or word; colour is an extra cue. The card's full explanation remains real HTML text, so it can be enlarged and read by assistive technology. Do not bake essential instructions into a picture.

For example, Lantern Lunge's large preview can show **Damage 4 · Choose one rival**, plus a short reminder when opening protection is active. Parcel Pounce needs a visible sequence: **Damage 1 → Draw 2 → Chain**, together with **Maximum 3 plays this turn**. The actual result must account for remaining health, shield, hand space and the turn cap.

### A bounded deeper-deck experiment — not approved rules

After the four current heroes have been playtested, a useful prototype is **16 common cards + 8 personal cards**, keeping each deck at 24. A starting candidate is six Rattles, three Wards, three Snacks, two Ideas and two Jabs, plus four existing personal tricks and two copies each of two new personal designs.

This would make **17 distinct card designs** across the game: five common plus three personal designs for each of four heroes. It needs eight additional personal illustrations, rather than a separate illustration for every duplicate card. Retain a neutral card back for each hero so back art never exposes which card is in hand.

Illustrative candidates for a private balance prototype:

| Hero | Candidate card | Candidate effect | Decision it adds |
| --- | --- | --- | --- |
| Luma | **Beacon Dash** | Deal 2 damage, then Chain | Spend a small attack to prepare a larger follow-up, within the three-play limit |
| Luma | **Spare Wick** | Draw 2 and gain 1 shield; end the turn | Prepare resources instead of attacking now; drawing can be wasted at the hand cap |
| Bramble-8 | **Potting Pause** | Gain 2 shield and recover 1 health; end the turn | Rebuild after being attacked; neither resource may exceed its existing cap |
| Bramble-8 | **Compost Cycle** | Draw 1 and recover 1 health; end the turn | Convert a quiet turn into another option and a small repair, rather than increase shield every turn |
| Nell | **Gentle Gust** | Deal 2 damage and recover 2 health; end the turn | Trade some direct damage for more recovery; weak when already healthy |
| Nell | **Cloud Cover** | Gain 2 shield, then Chain | Protect before playing another card; extra plays still stop at three |
| Mox | **Priority Post** | Deal 2 damage and draw 1, then Chain | A smaller refill than Parcel Pounce with a larger immediate hit |
| Mox | **Overpacked Satchel** | Draw 3; end the turn | Refill an almost empty hand, at the cost of ending the turn and possibly hitting the seven-card cap |

These numbers and names are starting hypotheses, not claims of equal strength. Several new cards improve on a common effect, which is intentional for a limited personal slot but may still make a whole deck too strong. Mox's additional Chain density and Nell's defensive Chain are especially important to test. Bramble's existing shield advantage must be measured before adding any defensive density. A weaker candidate can be redesigned, reduced to one copy, or left out.

There is a measurable reason to test eight personal cards: with a uniformly shuffled 24-card deck and four cards seen by the first normal draw, the chance of seeing at least one personal card rises from `1 − C(20,4)/C(24,4) = 54.4%` at four copies to `1 − C(16,4)/C(24,4) = 82.9%` at eight. This is a draw probability, not a win-rate estimate. It helps the hero's identity show up earlier, but also changes attack, healing and Chain frequencies and therefore requires a new balance comparison.

Start with special abilities expressed through cards. A passive power, charge meter or once-per-match button would add another rule to remember and another server action to validate; consider those only if the card prototype still fails to distinguish the heroes. Do not add several such systems together.

### Rules to preserve in the first visual release

- 12 maximum health, five shield, seven cards in hand and at most three card plays per turn.
- Shield absorbs attacks first; storm damage ignores shield.
- First-lap health loss is capped at two per rival's turn, including Chains. With four players, at most six health can be lost before the last seat's first turn.
- The escalating storm starts at lap nine. At lap 20 its 12 damage ends the remaining battle under the current health cap.
- No resurrection, reaction-speed challenges, infinite extra turns, hidden damage adjustments or changes to the existing simultaneous-win rules.
- Drawing, recycling and discarding conserve cards. The resolving card cannot draw itself back from the discard pile.

If a later deck experiment changes any of these, give it a separate rules version and explicit review. Restored matches must keep their original deck and rules version; never reinterpret an old card instance as a new ability midway through a match.

## 5. A phone that is comfortable to play from

The existing phone already tracks health and protection automatically. The next version should make that information easier to notice while preserving one current decision.

1. **Persistent top strip:** small character portrait, `Health 8 / 12`, `Shield 2 / 5`, and `Your turn · 1 play available` or the current waiting player. Show the separate three-play ceiling as a limit, not as three guaranteed actions: a further play requires a Chain. Derive availability from `playsRemaining` and progress from `cardsPlayed`; do not simply subtract played cards from three. Use labelled numbers and a bar; the portrait alone must never communicate the health value.
2. **Private hand:** compact card faces with readable name and effect marks. Tap a card to inspect it without committing. Keep all cards reachable on one scrollable surface, including a seven-card hand on a 320px phone.
3. **Selected-card panel:** larger illustration, full effect text and any cap warning. Example: “You can draw only 1 card because your hand is nearly full.” Compute previews from the accepted current state, and avoid promising a future draw's identity.
4. **Target selection:** large rival buttons with player name, hero portrait, health and shield. Display the selected name in the final button, for example **Play Lantern Lunge on Sam**. Self-help cards show **Helps your hero** and need no rival.
5. **Confirmation and response:** one explicit Play action; disable repeats while pending, keep the selected card visible, and show a plain error if the turn has moved on. Do not decrement health or remove a card until the authoritative action is accepted.
6. **After the play:** update resources immediately. If a Chain remains, return focus to the legal hand and show the remaining play count. If the turn ended, retain the hand for planning. Keep End chain explicit after the first play.

There is no required drag, swipe, tiny health token, fast reaction or manual arithmetic. The controller works with taps, keyboard focus and screen-reader labels. Maintain 44px-or-larger action targets, sufficient contrast, browser zoom, portrait and landscape layouts, and safe spacing for long player names. An enlarged card should not trap focus or cover its own Play button.

**Worked example:** outside the opening lap, Luma attacks a rival at eight health and two shield using Lantern Lunge. The server spends two shield and removes two health. The phone and TV show **2 blocked · 2 health lost**, with the resulting **6 health / 0 shield**. During the opening lap, the existing per-turn allowance may reduce the health loss further; the preview must include damage already dealt to that rival during the same Chain. An accurate small explanation is more useful than a large “−4” that contradicts the actual resources.

## 6. Character artwork and animation plan

### Art direction

Extend the current illustrated, storybook-like vector identity: dark plum and moss backgrounds, warm gold framing, rounded silhouettes and strong readable props. Keep Relic Riot's own arena and card language. A 2D character layer with subtle depth, shadows and short effects should be the first production approach; a rotatable 3D battlefield can be considered later if it improves play on real Fire TV hardware.

Create one approved reference sheet per hero before producing alternate poses. Each sheet should fix the front/three-quarter silhouette, clothing, prop proportions, palette, face shapes and distinguishing marks. Use those same references for every derived pose. If image generation is later used, supply the approved reference rather than requesting four unrelated pictures from text alone. The existing SVG sources are a practical option for controlled pose changes and small downloads.

### State matrix: eight drawings per hero

| State | Appearance | Trigger and limit |
| --- | --- | --- |
| **Idle** | Ready posture, neutral friendly face | Default, including static/reduced-motion mode |
| **Talking** | One open-mouth pose derived from idle | Optional short alternation with idle while an actual public character line is playing; no fabricated lip-sync promise |
| **Attack** | Hero-specific action and prop | An accepted public attack event, never a private card hover or selection |
| **Defend** | Bracing or sheltering pose | Actual shield absorption or gain, with distinct labelled effects |
| **Hit** | Brief startled or squashed expression | Actual health damage; a fully blocked hit should not imply health loss |
| **Low health** | Tired but determined face | Proposed persistent threshold of 3 health or less; health numbers remain authoritative |
| **Knocked out** | Sitting or lying comically exhausted, with a gentle star effect | Zero health; show “Knocked out”, not graphic death |
| **Victory** | Character-specific celebration | Authoritative result; all shared winners receive equal presentation |

That is **32 runtime character drawings**, plus **four production reference sheets**. Talking reuses idle as the closed-mouth frame, so it does not require a separate fully animated video. Shared light, leaf, cloud and parcel effects can be layered over character drawings. Keep healing as a clearly labelled effect first; a separate heal pose would be a later extra, not an uncounted requirement.

For the current deck, plan nine card illustrations, four neutral hero card backs, one arena background and reusable effect icons. A deeper-deck release would increase the card illustrations from nine to 17. The existing cover can be refreshed once the character style is approved; it must remain legible as a square tile.

### Asset and rendering contract

- Keep editable masters, consistent bounding boxes and a shared foot/baseline anchor, so poses do not jump around. Export compact transparent derivatives where raster images are used; preserve the source/vector version.
- Store an explicit asset manifest keyed by hero and state. Every state has a neutral-pose fallback. Missing or delayed art never blocks a card, timer, reconnection or result.
- Draw frames, health values, names and card rules as interface elements outside the artwork. State assets carry no private card data or player-generated text.
- Load the current game's essential art on entry, then secondary poses. Do not download the whole future art library on the home screen. Measure decoded memory and image transfer on the physical Fire TV before setting a final budget.
- Retain existing source/licence records in [BRANDING_ASSETS.md](BRANDING_ASSETS.md) and extend them for new assets. Proposed artwork is not marked generated, licensed or shipped until it actually exists and has been reviewed.

### Event-driven presentation

Use the server's public event identifiers and effects. A played event already contains attacker, target, blocked damage, actual health loss, healing, shield gain and knockout IDs; the public log also preserves the play if a later storm or finish becomes the latest event. The animation must process only unseen public events and preserve their order.

The persistent baseline is knocked out, victorious, low health or idle. Short attack/defend/hit poses temporarily overlay an eligible baseline; after they finish, derive the baseline again from current server state. Knockout always wins over an old queued hit. Never display a living “victory” pose for a shared storm winner who is actually knocked out; use an equal winner frame and text around the exhausted pose.

Keep resource values current while decorative effects run. Rapid accepted actions may coalesce or skip decoration; they must not lock the controller, delay the next legal action or replay on a presence update. Refresh/reconnect hydrates the current state without replaying the whole match. Reduced motion uses a static pose and textual effect breakdown. Sound remains optional and cancelled when its event or match is no longer current.

## 7. Balance, privacy and acceptance gates

The existing rules report already records meaningful uncertainty. In its four-player probes, one tactical targeting heuristic gave Bramble 47.5% fractional winner credit, while a defensive heuristic favoured Mox at 33.3%. These are historical software-policy results, not human win rates, and they are a reason to evaluate whole-deck behaviour before adding more protection or Chains. See [the current balance record](RELIC_RIOT_RULES_2026-11-30.md#initial-reproducible-probe-30-november-2026).

### Before changing deck rules

Run the existing deck and proposed deck against the same seeded scenarios at two, three and four players. Vary target choice, defence valuation and willingness to finish a Chain; include cross-policy matches instead of only identical bots. Compare fractional win shares, first-seat advantage, maximum burst, match turns, storm finishes and waiting after elimination. Report the policy and sample size; do not turn a software result into a marketing win percentage.

Check every candidate at full and near-empty health, shield and hand limits, as the first/second/third play, against shielded targets and during opening protection. Confirm that an accepted retry cannot heal or damage twice. Confirm exact deck conservation after recycling and no hidden card appears in another phone, the neutral TV, logs or public streams. A finished card action and a storm must retain the existing shared-place rules.

### Before releasing presentation or hero selection

- Test selection collisions, reconnect during a draft, unavailable heroes, late joins, rematches and the explicit disconnected-pick recovery.
- Test complete matches at two, three and four seats; check private hands after both phone and TV refresh and a changed-build recovery.
- Exercise 1280×720 and 1920×1080 TVs, 1024×768 tablet, 320×568 portrait and 568×320 landscape phones. Check long names, seven-card hands, card inspection, target confirmation and all result placements.
- Verify keyboard focus, readable labels, colour-independent effects, reduced motion, audio off, missing art and a slow image connection.
- Check event ordering for lethal attacks, attack plus self-heal, the last Chain play, a storm immediately following a card, simultaneous knockouts and shared victory. Reload must not replay attacks or announce old results.
- Run the required full tests and relevant real-browser scripts; record built, tested, merged and deployed separately.

### Human playtest questions

Can a new player explain why they chose their hero? Can they predict the result of one attack against shield? Do they understand when a Chain ends? Is there an obvious best pick, or does preference change with play style and opponents? How long does a knocked-out player actually wait? Do character reactions help people follow the TV, or distract them from the next move?

Rotate both heroes and opening positions across sessions, record decisions and elapsed time, and include less experienced players. Use the findings to choose the next small change. An appealing illustration does not validate a deck, and a terminating simulation does not establish that a family game feels well paced.

## 8. Concrete next implementation sequence

| Step | Reviewable deliverable | Gate before continuing |
| --- | --- | --- |
| **1. Hero profiles and choice** | Accurate four-hero summaries and an isolated selection prototype using the existing deck | Everyone understands the four styles; draft/reconnect tests pass |
| **2. One coherent visual slice** | Luma and Bramble reference sheets and all eight poses each; two matching personal-card illustrations; phone health/target preview and a TV action example | Owner reviews consistency and readability; actual phone/TV browser checks pass; combat rules unchanged |
| **3. Complete the four-hero presentation** | Nell and Mox in the approved style, nine current-deck illustrations and the full state/event/fallback wiring | Complete matches, accessibility, recovery and physical-device review |
| **4. Personal-deck experiment** | Separate 16-common/8-personal prototype, eight candidate card designs and a side-by-side balance report | Simulations and group tests justify each change; new rules/deck version explicit |
| **5. Final voice and guide pass** | Recorded lines for the final approved rules and short public hero reactions | Exact captions, real audio files, no private spoilers, no overlap and no change to turn timing |

The first two heroes are a focused review slice, not a plan to remove Nell or Mox from the live game. Keep experimental presentation isolated until all four look coherent enough for release. Do not record speculative new card rules, commission a full 3D scene or expand the roster before that first review answers the central question: **does choosing a hero and playing one card already feel clear, distinctive and fun?**

No game code, production rules, hero assignments, deck contents, artwork files or audio is changed by this roadmap document.
