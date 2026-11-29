# Two original card games for Jambaloop

**Creator request:** 29 November 2026. **Status: roadmap and design exploration only.** Neither concept is registered, implemented, illustrated or released. Working titles are placeholders, not cleared product names. These are card games with no quiz questions.

The creator wants the approachable fantasy battling their family enjoys in Dungeon Mayhem, and a colour/number shedding game with a shared table like online card games and Jambaloop's Hot Potato. Both fit the future **Rookie Quest presents Jambaloop** family. Finish the current difficulty, Marble Race and transition improvements before prototyping another game.

## Inspiration and originality

The U.S. Copyright Office distinguishes a game's underlying idea and method of play from protectable expression such as its written rules and artwork. UK government guidance likewise distinguishes ideas from their expression, and identifies separate protection for branding and product appearance. This supports using familiar card-game principles; it is not legal clearance for an exact commercial copy with renamed cards.

Develop our own code, independently written rules, character designs, ability descriptions, deck composition, card frames, icons, sound and table presentation. Do not trace existing artwork, reproduce a commercial deck card for card, copy rulebook prose, use D&D/UNO branding, or suggest either publisher sponsors Jambaloop. These are creative development boundaries, not a claim that every individual numerical rule is protected. Before release, check the chosen names and the finished product's similarity; seek qualified IP advice if retaining a particularly close commercial ruleset or distinctive presentation. No licence has been obtained or inferred from owning a physical game.

Reference sources, checked 29 November 2026:

- [U.S. Copyright Office: Games](https://www.copyright.gov/register/tx-games.html).
- [UK government: copyright and creative work](https://www.business.gov.uk/support/intellectual-property/using-copyright-protect-creative-work/).
- [UK Intellectual Property Office: IP Basics](https://www.gov.uk/government/publications/ip-basics/ip-basics).
- [Wizards of the Coast: Dungeon Mayhem rules](https://media.wizards.com/2019/dnd/downloads/DnD_Mayhem.pdf), for understanding the requested reference, not a source of reusable copy or assets.
- [Mattel: UNO product and official instructions](https://m.service.mattel.com/us/Technical/productDetail?prodno=FFK04&siteid=27), for understanding the requested reference, not a source of reusable copy or assets.

## 1. Fantasy card brawler — working title: Relic Riot

**Hook:** choose an original adventurer and use a small hand of attack, defence, healing and combination cards to outlast your friends in a playful arena.

The intended appeal is quick turns, understandable card symbols, amusing character personalities and satisfying combinations. It should be approachable for a family without knowledge of D&D or a long character sheet. Fictional combat stays light and non-graphic.

### Proposed loop

1. Join the existing room and choose a distinct original hero. Start with a balanced health total and a small private hand; exact health, hand size and deck size remain design decisions.
2. On your turn, draw, choose a legal card, and select a target if needed. The phone explains the effect before committing it.
3. Resolve attacks, protection, healing or a short combination on the server. Public effects appear on the TV; unplayed cards remain private.
4. Pass to the next eligible player. Short rounds end when one hero remains, with an explicit simultaneous-knockout rule to be written before implementation.
5. Show the result and offer a quick rematch with the same group.

First design pass: **2–4 players**, with **5–6** a later balance target, not a promised launch capacity. Aim for a short round and measure the wait after elimination. A comeback or spectator role is only an option to investigate if playtesting shows the waiting time is too long; it must not secretly change the win condition mid-game.

### Original identity and meaningful choices

Possible character directions include a lantern-carrying bog explorer, a brass automaton gardener, a cloud shepherd and a mischievous mushroom courier. These are initial prompts for original designs, not swaps for named commercial characters. Each should have a distinct, independently balanced way to combine defence, attacks and resource recovery. Start with four understandable decks rather than a large untested roster.

Decisions should be about whom to target, when to defend, when to recover and which combination to save. This is different from **Bank**, where one active player predicts a shared card and chooses whether to secure a run; it is also different from **Bloodmoon**, where discussion and hidden allegiances drive votes. Retained private hands and direct tactical card effects justify a separate game if the prototype proves enjoyable.

### TV and phone contract

| Screen | Visible information | Action |
| --- | --- | --- |
| Shared TV | Seats around an original arena, hero portraits, health, public protection, active turn, card backs/counts, resolving effects and result | Host starts, pauses where supported and explicitly resolves a disconnected seat according to approved rules |
| Active phone | Own readable hand, own resources, legal targets and a clear description of the selected card | Select card, inspect effect, choose target, play or finish turn |
| Other phones | Own hand and public table state | Inspect own cards while waiting; respond only if the rules explicitly allow it |
| Spectators | Public table and results | Follow the match without receiving hidden hands or future draws |

Before building: fix draw/recycle rules, turn budget and chain limit, shield duration, heal cap, target eligibility, simultaneous effects, elimination timing, empty-deck behaviour and reconnect/disconnect policy. Build a small deterministic simulation and test the complete rules before producing final artwork.

## 2. Colour-and-number shedding game — working title: Colour Circuit

**Hook:** match a colour, number or symbol, manage a few action cards, and be the first to empty your hand.

Use familiar turn-taking and matching principles with an original Jambaloop deck and table. A first prototype should favour clear rules over stacking many special effects. Proposed **2–8 players**, subject to pacing and phone readability; a 12-seat version needs its own test before being advertised.

### Proposed loop

1. Deal a small private hand to each seat. Put an eligible starting card in the shared centre and show whose turn it is.
2. Play a legal matching card or draw according to one clearly stated draw rule. The phone marks legal choices and explains why an unavailable card cannot be played.
3. Resolve any direction change, missed turn or colour choice. A public turn marker moves to the correct next seat.
4. Continue until a player empties their hand. Announce the result clearly and allow another short round.

The design must explicitly settle whether a drawn card may be played immediately, whether a draw ends the turn, action-card stacking, two-player direction changes, wild-card eligibility, opening special cards, draw-pile recycling and the final-card action. Do not assume house rules from UNO or an online version are universal. A last-card announcement can be an optional original interaction; decide whether it adds fun without punishing slow phones. Exact card counts, effect strengths and multi-round scoring remain to be authored and balanced.

### The table the creator requested

Show every player around the edge of the TV table, with avatars, readable names and a small fan of **card backs** or a hand count at each seat. Keep a large draw pile and discard pile in the centre, a clear turn marker, and an animated direction arrow. A played card travels from its seat into the centre. Build this within Jambaloop's own table layout rather than reproducing a particular online game's artwork or screen arrangement.

The player's phone shows their own face-up hand and a large Draw control. Selecting a card should enlarge its label and explain an effect before it is played; legal plays remain accessible without precise dragging. Keep all cards reachable at 320px width. Other players' card faces and the remaining draw order must never be sent to the phone or TV, even in hidden markup.

Use both colour and a persistent shape/symbol on each card, readable numbers at both orientations, strong contrast and text alternatives. The core game must work with reduced motion and sound off. This is a distinct retained-hand and turn-order strategy game; Hot Potato's turn passing is a visual reference, not its rules engine.

## Shared preparation and release sequence

1. Write each independent rulebook and a one-page TV/phone flow. Resolve the open choices above before coding production behaviour.
2. Prototype one game at a time with neutral placeholder cards. Reuse secure room identity, server-side shuffling, action freshness and reconnect patterns from Bank, while keeping its game rules separate.
3. Test complete rounds, legal/illegal moves, retries, stale input, turn skips, deck recycling, equal outcomes, dropout and sealed room recovery. Assert that every viewer receives only their permitted hand information.
4. Run family playtests for learning time, downtime, turn duration, frustration and replay appeal. Tune the rules and deck balance using those results.
5. Prepare original art after the card dimensions and text budget are stable: square catalogue cover, wide TV scene, card back, legible frames, effect icons and character portraits for the brawler. Generate no third-party character or card replicas. Record asset ownership/licences and check names before publication.
6. Add written how-to guides, captions and optional sound within existing capabilities; no new paid generation or service is authorized by this roadmap.
7. Integrate the reviewed game into Host, QR join, rematch and Game Night only after the engine, privacy and TV/phone tests pass. Record PR, merge and live deployment as separate milestones.

These concepts do not change the current game count. Future records, achievements and popularity badges can include them through the [statistics roadmap](PLAYER_PROFILES_AND_STATS_ROADMAP.md) once actual games and reliable result definitions exist; they do not require accounts for guest play.
