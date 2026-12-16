# Relic Riot fights in 3D (brief, 16 December 2026)

**Status: brief and standalone look test only. Not approved for build. Not built into the game.** Nothing in the Relic Riot engine, room adapter, TV or phone views, CSS, `released-games.js` or `public/game-config.js` changes. The look test is in [`prototypes/relic-riot-fights/`](../prototypes/relic-riot-fights/README.md); the Jambaloop server does not link to it and the game does not load it.

Written on branch `claude/relic-riot-3d-fights`, from `main` at 2ae3d2a, against Relic Riot rules version `original-2026-12-05` ([rules](RELIC_RIOT_RULES_2026-12-05.md)).

## The owner's words

From [the owner direction record](OWNER_DIRECTION_2026-12-16.md#2-relic-riot), 16 December 2026:

> "Maybe we could do the same with Relic Riot, where we get the images of the characters into a 3D image. We
> turn the characters into a 3D image and have them fight each other doing the moves. So if you go and attack
> a certain player, on the screen your character will go and attack another character. So maybe we could
> have some kind of animation or something like that there. That could look really cool."

## Claude's reading

This section is Claude's interpretation, not the owner's words.

- When a player plays a card at another player, the TV should show **the attacker's character going over to the target's character and doing the move**, and the target reacting (hurt, blocked, knocked out). "The same" refers to the wrestling look test, where the cards themselves perform in a 3D ring.
- **Plainly: proper 3D character models cannot be made from the existing flat portraits with the tools available here, and they would be heavy for a Fire TV Stick.** What can be done now, with no new art, is what this test shows: each character's existing portrait becomes a **standing card figure** ("standee") in a 3D arena. The figures cross the floor, lean into a strike, recoil, get knocked flat and walk home. They are cards with a thickness and a base, not bodies with arms and legs.
- The fights are **presentation only**. The server still decides every result; the TV shows what was decided. No rule, number or turn order changes.
- The phones stay exactly as they are.

## What the look test is

One page, in Relic Riot's own look (Moonmoss Arena colours, Grandstander and DM Sans, the gold frame), with the real character art:

- Seats in a shallow arc across the back of the arena, in table order. Above each figure is a plate in the real seat card's wording: player name, character, ♥ health, ◇ shield, ▤ cards, health bar, "PLAYING NOW" or "Knocked out".
- The fight happens on the open floor in front. The attacker's figure hops over to stand in front of the target, does the move, and goes home.
- At the moment of the hit the plates change from the "before" numbers to the "after" numbers, and the same change badges the real TV uses pop up: `♥ −3`, `◇ −1`, `SAFE 2`, `BLOCKED`, `♥ +1`, `◇ +3`, `GUARD UP`, `▤ −2`, plus `↻ GO AGAIN` for cards that give another play.
- A caption strip at the bottom shows the card (its print where one exists, otherwise a plain card with the real icon chips) and **the engine's own message**, for example "Sam plays Lantern Lunge. Priya loses 4 health." Before the hit it shows only the first sentence, so the strip does not give the result away before the picture does.
- **Every event in the test comes from the real engine.** `build-events.mjs` imports `relic-riot-game.js` (read only), sets up tables, plays the cards with the engine's own `act` and records its `played` and `storm` events, effects and messages. The 3 to 8 player tables are seven plays in a row from real games the engine played.
- Reduced motion: three stills per play (Before, The hit, After), 1.25 seconds each, no movement.
- Without WebGL (or if the 3D fails or the graphics context is lost) a flat 2D version draws the same scene with the same camera maths.

Scenes by URL: `?scene=fight&move=<name>`, `?scene=gallery`, `?scene=table&players=3..8`, `?scene=roster`. See the [look test README](../prototypes/relic-riot-fights/README.md).

## Every targeted play: today and in the test

Relic Riot has **no random misses**: every targeted card lands unless the target's guard stops it. The only "dodge" is Whoops's guard (Walk Through Walls), which the test shows as Whoops slipping aside.

What the TV shows **today** for every targeted play (`public/relic-riot-view.js` and `public/relic-action-motion.js`): the seat cards in two rows, the last played card in the centre (with its print for Relic Rattle, Quick Jab, Pocket Ward, Campfire Snack, Bright Idea, Lantern Lunge, Hedge Hammer, Cloud Cushion and Parcel Pounce), the engine's message as the story line, change badges on the seats, a short silent 2D "spell" that flies from the player's seat to the struck seat (a signature drawing for Lantern Lunge, Hedge Hammer, Cloud Cushion and Parcel Pounce, small glyphs for Relic Rattle and Quick Jab, and a generic impact spark for everything else), a burst and a small portrait wobble. With reduced motion, none of the movement plays.

| Kind of play (test `move=`) | Real cards it stands for | What the test shows instead |
| --- | --- | --- |
| Close strike (`strike`) | Relic Rattle, Shield Bash, Cheeky Swipe, Hedge Hammer, Toll Please, Boo!, Nibble Nibble | Attacker hops over, leans back, swings in; target recoils, flashes, small burst; attacker hops home. About 2.2 s. |
| Quick strike, go again (`jab`) | Quick Jab, Loop the Loop, Parcel Pounce | A faster hop and tap; `↻ GO AGAIN` on the attacker. About 1.55 s. |
| Big hit (`lunge`) | Lantern Lunge (and any hit of 4 or more) | Longer run-up and a leap; target knocked back, screen shake, flash and a ground ring. About 2.55 s. |
| Ranged or magic (`bolt`) | Wonky Wand, Marsh Light, Cloud Cushion, Sticky Splat, Vanishing Trick | Attacker stays home and turns; a coloured bolt arcs to the target; target recoils. About 2.0 s. |
| Through the shield (`pierce`) | Marsh Light, Sticky Splat (they ignore shield) | The bolt passes through the target's shield bubble; health goes down, shield stays. |
| Heavy slam (`slam`, `dive`) | Landslide, Dive Bomb | Attacker rises and drops onto the target; heavy knock-back and dust. About 2.45 s. |
| Steal shield (`steal`) | Snatch and Grab, Borrowed Brolly | Attacker sneaks over; the target's shield bubble lifts off, flies over and lands on the attacker. About 2.5 s. |
| Take a card (`pickpocket`) | Pickpocket | A **face-down card back** floats from the target to the attacker. Which card it was is never shown. |
| Make them drop cards (`vanish`) | Vanishing Trick, Toll Please, Boo! | Face-down card backs pop out of the target and vanish. Only the count shows (`▤ −2`). |
| Break the shield then hit (`chains`) | Rattle the Chains | Chains swing; the target's shield shatters into shards, then the hit lands. About 2.65 s. |
| Both neighbours (`sides`) | Bridge Stomp, Blinding Flash, Flutter By, Skipping Stone | The attacker stamps once at home; both neighbours are hit together. About 1.9 s. |
| Shield takes it (`shield`) | Any hit on a target with shield | A blue bubble flashes round the target; `◇ −n` and `SAFE n` badges. |
| Guard blocks it (`block`) | Any hit on a guarded target (Iron Trellis, Lamp Dance) | A trellis wall rises in front of Bramble-8 (or a lamp glow round Madame Moth); a blue spark; `BLOCKED`. |
| Guard as a dodge (`dodge`) | Any hit on Whoops while Walk Through Walls is up | Whoops fades and slides aside; the swing goes through empty air; `BLOCKED`. |
| First-lap limit (`first-lap`) | Any hit on lap 1 that the limit caps | A gold ring shows the cap; the real message ("… loses 2 health (first-lap limit).") |
| Knocked out (`knockout`) | Any hit that takes health to 0 | The target staggers, stars circle, then the figure falls sideways and lies greyed on the floor for the rest of the scene; plate shows "Knocked out". |
| Help a teammate (`support`) | Stand Behind Me, Silver Lining (team games) | Attacker walks to the teammate; a shield bubble or hearts pass across. |
| Raise a guard (`guard-up`) | Iron Trellis (self) | The trellis rises in front of the player's own figure; `GUARD UP`. |
| The lap storm (`storm`) | Not a card: the lap storm | The arena darkens, clouds gather, a lightning strike hits every standing figure; all lose health together. About 2.3 s. |

Self-only cards (Pocket Ward, Campfire Snack, Bright Idea and the rest) get a short bob at home with a heart, shield or card. They are not attacks, so they were not the focus.

## How it would fit without changing the rules

- **Presentation of a decided result only.** The TV would read the same public view it reads today (`latestEvent`, `recentEvents`, seats). The server has already applied damage, shield, guard and knock-outs before the TV draws anything. The animation never decides or delays a result.
- **No hidden information.** Everything drawn comes from the public view. Cards taken or dropped show only as **card backs and counts**, the same as the real TV. No hands, no deck order, nothing private. Phones' private screens are not involved.
- **No held timers.** Relic Riot has no turn timer today, and the fights would not add one or wait for one. Each fight is about 1.5 to 2.7 seconds. The next player can act on their phone at once; if a new play arrives while a fight is still running, the running fight jumps to its "after" pose and the new one starts. Several plays arriving together would play the latest at full length and the earlier ones as quick stills (to be tested).
- **A reconnecting TV must not replay old fights.** As in `public/relic-action-motion.js` today, only plays the TV has not seen before animate: the first picture after a load, reconnect or room handover shows the settled arena with no fight. Plays are keyed by their event in the public view so the same one is never shown twice.
- **Phones unchanged.** No new phone screens, controls or steps.
- **Reduced motion** shows the three stills (or, in the real build, just the after state with the badges). The 2D fallback covers browsers without WebGL; the existing 2D spells stay as the second fallback.
- **Sound.** The existing Relic Riot effects (hit, shield, heal, storm, a hero falling) would fit the hit moments. Not wired in this test.

## Cost: measured in the look test

Measured with the page's own counters (three.js renderer info) at the busiest moment of each scene. Texture memory is an estimate: width × height × 4 bytes, plus a third for mipmaps, over every texture the scene uploaded. Same method as the wrestling brief.

| Scene | Draw calls | Triangles | Textures | Texture memory |
| --- | --- | --- | --- | --- |
| One play, 4 to 5 figures (20 plays) | 28–41 | 2,526–3,483 | 7–10 | 18.2–20.4 MB |
| Table, 3 players | 29 | 2,159 | 10 | 18.9 MB |
| Table, 5 players | 39 | 2,917 | 12 | 22.6 MB |
| Table, 8 players | 58 | 4,250 | 14 | 27.8 MB |
| Roster, all 12 figures | 68 | 5,558 | 15 | 33.0 MB |

Where the memory goes: the floor (1024 × 1024) and backdrop (2048 × 512) are about 5.6 MB each; each figure face (520 × 700, drawn from the 384 × 384 portrait) is about 1.9 MB. The page files are about 230 KB of code and data, plus the existing portraits.

Against the Fire TV budget set in the wrestling brief (**at most about 48 MB of textures and 100 draw calls**): every scene is inside it, the 8-player table by about 20 MB and 40 draw calls. Halving the floor and backdrop would save about 8 MB if needed.

**Frame rate.** In this environment (software WebGL through SwiftShader, no graphics card): one play 9.5, 8-player table 11.8, 8-player table on low quality 13.3, and the flat 2D version 58.3 frames a second. **Software rendering says nothing useful about a real GPU or a Fire TV Stick.** Not checked on real hardware.

## Art and where it comes from

Only art already in the repository and recorded in [docs/BRANDING_ASSETS.md](BRANDING_ASSETS.md) was used. Nothing new was made or downloaded. The wrestling look test's portraits were **not** used.

| Asset | Used for | Status in BRANDING_ASSETS.md |
| --- | --- | --- |
| `public/card-table/<id>.webp`, 12 Moonmoss portraits (384 × 384) | Every figure's face | Original AI-assisted 2D illustrations made for Jambaloop: the original four with PR #209, the other eight "The complete Moonmoss portrait cast, 10 December 2026". |
| `public/card-table/hero-poses/<id>-cast.webp` (Luma Reed, Bramble-8, Nimbus Nell, Mox Cap) | The active figure's face for those four, as on the real TV | Same record (PR #209 cast portraits). |
| `public/card-table/relic-moves/*.webp`, nine move prints | The caption strip's card picture | Same record ("Moonmoss move illustrations"). |
| `public/card-table/moonmoss-deck-back.webp` | Face-down cards (Pickpocket, Vanishing Trick) | Same record (the neutral Moonmoss card back). |
| Grandstander and DM Sans (`public/fonts/`) | Names, caption | SIL Open Font Licence; the licence texts are in `public/fonts/`. The register names the self-hosted pack and Grandstander; DM Sans is not named on its own line (not checked further). |
| three.js 0.187.0 (`node_modules/three`) | 3D | MIT; the register records three.js under `public/three-addons/`. The server already serves the build at `/vendor`. |
| Floor, backdrop, lanterns, rim, bursts, hearts, chains, clouds, lightning, dust, trellis | Arena and effects | Drawn in code in this test. No files. |

The portraits are square paintings with their own painted backgrounds and no transparency, so the figures are framed cards (an arch with a name plate), not cut-out bodies.

## Honest alternatives

1. **Standing card figures (this test).** Uses the art we have. Cheapest. Reads clearly on a TV. Limits: they are flat cards; side-on angles show a thin edge; there are no limbs, so "doing the move" is leaning, hopping, spinning and effects.
2. **Cut-out figures.** The same characters with the painted background removed (12 transparent cut-outs, full body or waist up), so the figure is the character's silhouette, not an arch. Needs new versions of our own images (background removal by an artist or an image tool), recorded in BRANDING_ASSETS.md. A few days' work. Same performance as the test.
3. **Pose sets.** Three or four 2D paintings per character (ready, attack, hurt, knocked out) swapped during the fight, like the four existing cast poses. About 36 to 48 new paintings in the Moonmoss style. Needs image-generation credits or an artist; credit availability not checked. Much more expressive while staying light.
4. **Fully modelled 3D characters.** Twelve characters modelled, textured, rigged and animated (walk, strike, cast, hurt, fall) as 3D files. This is new art made by a 3D artist or a commissioned studio, likely several weeks; none of the tools here can make them from the portraits. Bigger downloads and more GPU work on a Fire TV Stick; must be original and licensed. Would look closest to "a 3D image".
5. **Stay 2D.** Improve today's spells so the seat card itself lunges across the TV at the target. Smallest change; no 3D.

## Decisions for the owner

1. Is the standing card figure look good enough to build, or should the next step be cut-outs (option 2) or pose sets (option 3)?
2. Should the 3D arena **replace** the centre of the Relic Riot TV (seat cards become the plates above the figures, as in the test), or sit **beside** the existing seat cards?
3. Should every play animate, or only plays aimed at another player (with self-only cards kept as today's small effects)?
4. When plays come quickly, is it acceptable for a running fight to jump to its end so the TV keeps up?
5. Should Whoops's guard keep showing as a dodge, and the other guards as a wall or a lamp glow, as in the test?
6. Should the 3D be on for every TV, or a switch in settings with today's 2D as the default until a real Fire TV Stick has been tried?
7. Is it worth spending art credits or paying an artist for options 2, 3 or 4? (No credits were spent for this test.)

## What is rough in the test

- Figures are flat; at some angles a figure shows its edge, and the roster's turning highlight goes nearly edge-on.
- On 7 to 8 player tables an attacker standing in front of a neighbour can overlap a third figure or a knocked-out figure lying on the floor.
- The arena background (market awnings, viaduct, lanterns) is a quick code drawing, not painted art.
- Effects are simple sprites; they are placeholders for the feel, not finished art.
- The caption text is the engine's message, so long team messages wrap to two lines.

## Not checked

- A real Fire TV Stick or any real TV, and any real GPU. All frame rates above are software rendering.
- Real phones (the phones do not change, but nothing was tried on one).
- A real room, reconnects or room handover: the no-replay rule is a design point here, not tested code.
- Fast play with several events arriving together.
- Game balance: not relevant (no rule changes), not checked.
- Sound with the fights.
- Whether players find the fights clearer or slower than today's TV.
- DM Sans's separate entry in the asset register (see the art table).
