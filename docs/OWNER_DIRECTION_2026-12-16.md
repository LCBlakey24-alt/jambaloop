# Owner direction: 16 December 2026

The owner gave this direction in a Claude Code session after seeing the first Turnbuckle Tussle
"Main Event" 3D look test (branch `claude/turnbuckle-main-event`, four screenshots).

**Status of everything on this page: direction recorded, nothing built.** None of it is approved for
release. New games and new formats still need the owner's say-so before they go live.

Where the owner's words are quoted they are verbatim (it was a voice message, so the phrasing is spoken).
Anything under "Reading" is Claude's interpretation and may be wrong; check with the owner before
treating it as a rule.

## 1. Wrestling (Turnbuckle Tussle Main Event)

> "I really like the wrestling game. I think that's really cool. One honest note, I was expecting a bit more
> realistic wrestlers and such, but I think it's a great first test. I think it works really well. But do you
> think we could add maybe a bit more realistic wrestlers, possibly? I don't mind the mimicky ones, the jokey
> ones, but I want to build out the library as well."

> "With the wrestling game, I kind of had it in my head of it being a bit like Relic Riot kind of works, where
> you kind of have your own attacks, possibly. But every wrestler has its own kind of special abilities, but
> these abilities are down in certain moves. So it could be like a punch or a clothesline, you know, wrestling
> terms. And then special moves like jumping off the top rope. And then if the card specifies a certain
> wrestling move off the top rope, then the card will perform that move off the top rope. In 3D. Because I
> think that would look really cool."

> "Do you think we could build out the quality of the card? The quality of the wrestling card."

Reading:
- The cards stay as the performers in the ring. The owner likes that.
- Each wrestler gets its own list of **named moves** in ordinary wrestling terms (punch, clothesline, and
  so on), with special moves such as top-rope dives. This replaces the first test's abstract
  Strike / Grapple / High-flyer choice as the thing a player picks.
- The 3D animation must show **that** move. A top-rope move climbs the corner and dives.
- Keep the comedy wrestlers and **add a more realistic set** to grow the roster.
- Raise the visual quality of the card itself.
- The owner was unsure in the same message whether this game is quiz-style ("we've done it quiz style,
  haven't we? No, we haven't. That's the coin drop one."). The first brief used a quick question to set
  the hitting order, which was the owner's own earlier suggestion. Version 2 of the brief proposes making
  that question a host setting. This is open; ask the owner.

Limits that still apply:
- All wrestlers are original. No real wrestlers, likenesses, promotions, belts, catchphrases or branded
  finisher names. Generic move terms only.
- It must stay distinct from Relic Riot in rules even though the owner used it as a reference point.
- New portraits need an image tool. On 16 December the Canva AI allowance was used up after 7 of the 20
  comedy portraits, and the Canva licence wording had not been checked. Do not buy credits. Record source
  and licence in `docs/BRANDING_ASSETS.md` before any portrait is used in the real game.

### Second message, same day: unlocks, turn order, announcer, tag teams

("Rafting game" in the transcription is the wrestling game.)

> "The other idea for the wrestling game was more like the more you played it, the more you unlocked. So it
> was a bit like, almost like a trading card game where you can unlock certain wrestlers and their looks, and
> it improves the quality of their moves and stuff. Like, everyone has hit points and stuff, and then
> obviously the wrestlers need to have special moves unique to them, and they need to have a signature and a
> finisher as well."

> "Maybe it's a roll of the dice to determine the order of everybody fighting, maybe. Like the starting order,
> so you all roll a dice, like a D100 or something, and whoever gets the highest number goes first, whoever
> gets the lowest goes last, and it goes in that order maybe, and then that determines the order going around
> the group."

> "Maybe we could have like an announcer and a ring bell, and so on. We could have different modes, like
> teams, so you could have 2 teams, like tag teams. So you can tag one of your other teammates in to help you
> if you're running low on hit points."

Reading:
- **Turn-based.** Everyone rolls a D100 at the start; highest goes first, lowest last, and turns go round
  the group in that order. This replaces the first brief's simultaneous secret picks and its question for
  setting the order.
- **Hit points** for everyone. Each wrestler has special moves unique to it, plus a **Signature** and a
  separate **Finisher**.
- **Unlocks.** Playing more unlocks wrestlers, their looks and better moves, in the spirit of a trading
  card game.
- **Announcer and ring bell.**
- **Modes**, including **Tag Team**: two teams, and a player low on hit points can tag a teammate in.

Limits and cautions to raise with the owner before building unlocks:
- Player accounts, a login provider and an account database are not approved (see "Future
  account/statistics feature" in `CLAUDE.md`, issue #59). Unlocks therefore need a design that works
  without accounts, for example a collection held on the host TV, or a decision by the owner to open that
  work up.
- A guest who has never played must not be at a disadvantage. Prefer unlocks that add choice and looks
  over raw power, or level everyone in a match to the same tier.
- No purchases, paid packs or random paid rewards. Unlocks come from playing. This also keeps the Amazon
  Appstore simulated-gambling answer simple.
- Announcer lines are original, with captions; device voice for now. The ElevenLabs allowance is used up
  until 26 December 2026 and nothing is to be bought. A bell can be made in code, so no sound file needs a
  licence.

### Decided the same day: unlocks belong to the house TV

Asked whether unlocks should belong to the TV the game is played on or be personal collections (which would
need accounts), the owner answered:

> "House collection on the TV for now"

So the unlock design is a **house collection held on the host TV**: no accounts, no login, no personal data
on the server. Everyone in the room picks from what that household has unlocked, and more is earned by
playing. Personal collections stay a later idea that would need the account work in issue #59, which is
still not approved. "For now" is the owner's phrase: this can be revisited.

Still open: whether unlocked moves get stronger or only add looks and choices, and how a first-time guest is
kept on level terms.

### Third message, same day: pick your wrestler, or spin a wheel of foil packs

> "What if it was a giant wheel of packed cards, like a giant wheel of cards to select from, but they were all
> covered up in like a film and like a foil... you can either do it where you can choose the wrestler you want
> to wrestle as. So you just pick one of the basic wrestling cards, or you can do that as one mode. Or the
> other mode you could do is where everybody picks a wrestler at random. They choose a card from a wheel, so
> they spin the wheel like a carousel. They spin it, choose a card at random, and then there is a chance that
> in that pack is an even better card, like a rarer card that's got like a certain design on it, like a more
> detailed design, a sheeny foil surface to it, to make it an even better card to use. I think that could be
> a cool mode."

Reading:
- Two ways to get a wrestler, chosen for the room: **Pick** (choose from the basic cards) or **Pack wheel**
  (each player spins a carousel of sealed foil packs and opens one at random).
- A pack has a chance of holding a **rarer card**: a more detailed design with a foil surface, which the
  owner describes as "an even better card to use".

To settle with the owner before building:
- Whether a rare pulled from a pack joins the house collection.
- Pack contents are decided by the server before the wheel spins and stay hidden until opened, like every
  other secret in the project.
- There is no stake and nothing is bought, so this is not gambling; keep it that way, and keep the Amazon
  Appstore simulated-gambling answer in mind when it is built.

### Decided the same day: rares give a small edge, and no duplicates

Asked what "better" should mean for a rare card and whether two players may have the same wrestler, the
owner answered:

> "Go with a small edge for rares, no duplicates"

So:
- A rare card gives a **small edge in play**, not looks only. The size and form of the edge are not yet
  set; the version 2 brief proposes first numbers for the owner to confirm. It must stay small enough that
  it never decides a match by itself.
- **No two players in a match have the same wrestler**, whichever way wrestlers are chosen. A rare and a
  standard version of one wrestler count as the same wrestler.

## 2. Relic Riot

> "Maybe we could do the same with Relic Riot, where we get the images of the characters into a 3D image. We
> turn the characters into a 3D image and have them fight each other doing the moves. So if you go and attack
> a certain player, on the screen your character will go and attack another character. So maybe we could
> have some kind of animation or something like that there. That could look really cool."

Reading:
- On the TV, an attack in Relic Riot should be shown as the attacker's character going at the target's
  character, in 3D.
- Start the same way as the wrestling test: a short brief and a standalone look test, with no change to
  Relic Riot's settled rules, before any game code.
- True 3D character models cannot be made from the existing flat portraits with the tools available, and
  would be heavy for a Fire TV Stick. The practical first step is the characters as standing cut-out
  figures in a 3D arena that lunge, strike, recoil and fall. Say this plainly to the owner when showing
  the test.

## 3. Marble Race

> "We also need to look at the marble race and improve the quality of the marble race."

Reading: a quality pass on the existing watch-only gravity race (6 December direction still stands: no
player controls, results authoritative and identical for every viewer, fair by grid slot). The owner did
not say which part looks weak. Begin with an audit and screenshots, and show before and after.

## 4. Phones

> "We need to improve the look of the phone to make sure everything on the phone, all the images, all the
> pictures, all the buttons and everything like that match the same quality as they do on the main screen."

Reading: the phone screens should look as finished as the TV screens in every game: artwork, pictures,
buttons. Keep the existing phone rules: one current action per screen, 320px wide phones, phone landscape,
immediate controls, reduced motion, private data stays private.

## Order

The owner ended with "I'll let you carry on with what you're doing", so work already in flight continues
(the combined new-games pull request #264, computer players for the four new games, and the first
question-bank batch for issue #255). The four items above are queued after that, wrestling first because a
test already exists.

## Later the same day: "Go with what you think is best"

After the first releases and look tests, Claude listed the decisions that were the owner's: the wrestling
numbers, rare cards, unlocks, the defender's reaction and art; whether Relic Riot's standing card figures
are good enough to build; and two Marble Race ideas that change the race. The owner replied:

> "Go with what you think is best"

The choices below are **Claude's, made under that delegation**. They are not the owner's own words and the
owner can change any of them. The delegation covered design choices. It did not cover putting the four new
games live (the owner is still asked first), buying credits or art, or player accounts.

### Wrestling (Turnbuckle Tussle Main Event)

Every option the Version 2 brief marks "proposed" is taken. In particular:

| Decision | Choice |
| --- | --- |
| Where it lives | A format inside Turnbuckle Tussle, not a new tile. |
| First numbers | 100 hit points; momentum 0 to 5; Signature costs 3; Finisher needs full momentum and a target at 35 hit points or less. These are starting numbers: a simulation tunes them before any group plays. |
| Turn order | D100 roll-off, order fixed for the match. The bell question is a host option, off by default. |
| Defender's Brace or Counter | A host setting, **off by default**, so turns stay quick. |
| Rare cards | Foil +5 hit points, Prism +10, at 80 / 17 / 3 in a hundred. Same wrestler, same moves. |
| A rare that is pulled | A trophy in the house gallery; it plays as standard in Pick. |
| Unlocks | After 1, 3, 5, 10 and 20 matches. They add choices and looks only, never stronger moves. |
| Selection | Pick by default; the Pack wheel is a host option. Open all together for six or more players. |
| A timed-out turn | Autopilot plays a basic move. |
| Announcer and bell | On the TV only, opt-in with the room's sound, device voice for now. |
| The 12 Contenders | Built with their brief names as working names. They are not shown to players until a name check is written up. |
| Art | Nothing is bought. Wrestlers without cleared art use a drawn-in-code portrait. The seven Canva portraits stay out of the real game until their licence wording is checked. |

### Relic Riot fights

| Decision | Choice |
| --- | --- |
| Standing card figures | Good enough to build now. No new art is bought. |
| Where the arena sits | It takes the centre of the TV; each seat's information stays visible as the plate above its figure. |
| What animates | Plays aimed at another player, and the lap storm. Self-only cards keep a short effect in place. |
| Plays arriving quickly | A running fight jumps to its end so the TV never falls behind the game. |
| Guards | Whoops's guard stays a dodge; the others stay a wall or a lamp glow. |
| On or off | On where the TV can draw it, with the flat version as the automatic fallback and a host switch to turn it off. |

The fight is presentation of a result the server has already decided. It must not hold up a timer, reveal a
hand, or replay old fights to a TV that reconnects.

### Marble Race

| Idea | Choice |
| --- | --- |
| The end drags | Build it: the heat ends a short, visible countdown after the winner, and marbles still rolling are placed by how far they got. The winner and the fairness of winning by grid slot are unchanged; the fairness runs are repeated to show it. |
| Two-marble heats | Try it as a separate change that can be dropped: with few players, house marbles join so there is a pack. A player's result is always reported among the players. |

Both are built on a branch and reviewed before release, like any other change to a live game.
