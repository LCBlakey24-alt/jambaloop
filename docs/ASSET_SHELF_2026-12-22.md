# 3D asset shelf, 22 December 2026

**Owner request (22 December 2026):** "we need more 3D assets, look online for free ones, also make connection with meshy.ai as I have a subscription."

**Status: in branch `claude/3d-asset-shelf` only. Staged, not wired into any game, not merged, not deployed.** Other workers are changing the race, bowling and card scenes, so they will take models from this shelf when they integrate. Nothing under `public/` changed.

- 72 models for nine games in `prototypes/asset-shelf/models/<game>/`, **3.31 MB** in total (limit 12 MB).
- 60 from free CC0 packs (Kenney, KayKit and one OpenGameArt potato), 12 generated with Meshy on the owner's plan.
- Figures for every model are in `prototypes/asset-shelf/catalogue.json`: triangles, materials, texture size, file size, bounding size, licence, source and suggested use.
- Licences are recorded in [the branding guide](BRANDING_ASSETS.md#3d-asset-shelf-22-december-2026-staged-not-used-by-any-game-yet), and the licence texts are in `prototypes/asset-shelf/licences/`.
- Viewer: run `node prototypes/asset-shelf/serve.mjs` and open http://localhost:8124/prototypes/asset-shelf/. Every model turns on a turntable with its figures, and you can filter by game. The contact sheets are in [asset-shelf-2026-12-22/](asset-shelf-2026-12-22/): one JPEG per game, made by `node prototypes/asset-shelf/capture.mjs`.
- `test/asset-shelf.test.js` checks four things. Every file has exactly one catalogue entry. The catalogue figures match the actual GLB. Every model is within its budget and uses no extension that needs a decoder. Every pack has a row in the branding guide that names each shelf file and points at a licence text, and no `public/` page loads the shelf.

## Budgets and how the models were made game-ready

`prototypes/asset-shelf/build-shelf.mjs` rebuilds the shelf from a local folder of raw downloads, using `sources.json`, the selection manifest that lists each pack, file and use. The raw downloads stay out of the repository. The tools (`@gltf-transform` 4, `obj2gltf`, `sharp`, `meshoptimizer`) were installed in a throwaway folder outside the repository and are **not** game dependencies. For each model the script:

- embeds its textures, so every GLB is a single self-contained file;
- removes duplicate data and unused data, and welds vertices;
- simplifies only a model that is over its triangle budget (only the prize belt, from 3,479 to 2,850);
- caps textures at 512 px. The 2K Meshy maps became 512 px JPEGs, and the Kenney and KayKit colour atlases stay PNG;
- for Meshy models, moves the pivot to the bottom centre and applies `KHR_mesh_quantization`. three.js's `GLTFLoader` reads that extension with no decoder, and the viewer loads these files through the game's own vendored loader.

| Tier | Triangles | File | Texture | Shelf result |
|---|---|---|---|---|
| Prop | ≤ 3,000 | ≤ 150 kB | ≤ 512 px | largest 2,876 tris (ball return), 125 kB (spectator) |
| Hero (vehicles, mascot, ring) | ≤ 6,000 | ≤ 400 kB | ≤ 1,024 px (all are 512) | largest 5,406 tris (Meshy kart), 197 kB (wedge buggy) |

Most models have one material. The exceptions are a few Kenney racing and furniture pieces that use flat colours (up to five materials, with no texture at all) and the Mini Arcade claw machine (two). There is no Draco, meshopt or KTX2, so no decoder needs vendoring.

## What is on the shelf, per game

"Review" means the owner should look at the model before it goes into a game. Every Meshy model is marked Review, except `kart-wedge`, which is **do not ship yet**: its tyres carry garbled lettering that resembles a tyre brand, and it must be painted out first. Also marked Review are the four spectators: when their rig was removed, they were left standing in the bind pose with their hands forward. Everything else is "Ready".

| Game (folder) | Count | Size | Sources (all CC0 unless Meshy) | Models |
|---|---|---|---|---|
| Quiz Race (`quiz-race`) | 18 | 883 kB | Kenney Car Kit 3.1, Racing Kit 1.2, Mini Characters 2.0; Meshy | Racers: `kart-bumper` (Meshy, review), `race`, `race-future`. Trackside: `barrier-red`, `barrier-white`, `barrier-wall`, `overhead-lights` (start gantry), `overhead-round`, `light-red-double` (start lights), `tree-large`, `tree-small`, `fence-straight`, `pylon`, `cone`. Crowd: `crowd-a` to `crowd-d` (static, review) |
| Symbol Dash (`symbol-dash`) | 9 | 503 kB | Kenney Toy Car Kit 1.0; Meshy | `kart-wedge` (Meshy, **do not ship yet**), `vehicle-racer`, `vehicle-speedster`, `vehicle-drag-racer`, `vehicle-vintage-racer`, `vehicle-monster-truck`, `gate`, `gate-finish`, `coin-gold` |
| Pinfall Party (`pinfall-party`) | 9 | 262 kB | Kenney Furniture Pack 1.0; Meshy | `ball-return` and `pinsetter-hood` (Meshy, review); `bench-cushion`, `lounge-sofa`, `stool-bar`, `table-round`, `television-modern` (score monitor frame), `speaker`, `trashcan` |
| Hot Potato (`hot-potato`) | 2 | 163 kB | Meshy; OpenGameArt potato (Paulo Moisés) | `potato-mascot` (Meshy, review), `potato-plain` |
| Marble Race (`marble-race`) | 10 | 188 kB | Kenney Marble Kit 2.0 with its Variation B texture (the race's own kit) | Spinners `fan-simple-four`, `fan-simple-two`, `fan-standing-two`; `funnel-long`, `bump-a`, `wave-b`, `split-double`, `helix-quarter-left`, `tunnel`, `end-hole-rounded` |
| Turnbuckle Tussle (`turnbuckle-tussle`) | 5 | 483 kB | Meshy | `wrestling-ring`, `turnbuckle-post`, `prize-belt`, `ring-bell`, `card-stand` (all review) |
| Relic Riot (`relic-riot`) | 8 | 429 kB | KayKit Dungeon Remastered 1.0 | `chest-gold`, `pillar-decorated`, `pillar`, `coin-stack`, `key`, `candle-triple`, `torch-lit`, `shield-gold` |
| Tumble Tray (`tumble-tray`) | 5 | 241 kB | Kenney Mini Arcade 1.2; Meshy | `lighthouse-topper` (Meshy, review), `ticket-machine`, `prizes`, `claw-machine`, `arcade-column` |
| The Night Broker (`night-broker`) | 6 | 238 kB | KayKit Furniture Bits 1.0; Meshy | `locker-bank` (Meshy, review), `broker-desk`, `desk-chair`, `desk-lamp`, `cabinet`, `book-set` |

**Keeping each game's look.** Quiz Race stays on Kenney's racing kits, which it already uses. Symbol Dash shares the Quiz Race scene, so it gets the separate, brighter Toy Car Kit to tell the two styles apart. Marble Race gets only more pieces from its own Marble Kit, in Variation B. Each other game takes from one different pack. No pack serves more than one game.

**Where they came from.** kenney.nl and poly.pizza answered the build machine with HTTP 403 (itch.io was not tried beyond its redirect), so the Kenney packs were taken from Kenney's own uploads on OpenGameArt. Each zip carries Kenney's CC0 `License.txt`, which was read before any file was taken. The Marble Kit is the copy the owner supplied (the same kit as `public/marble-preview/assets/`). The KayKit packs were taken from Kay Lousberg's GitHub repositories at the recorded commits. Each source URL, retrieval date and file mapping is in the branding guide.

## Meshy

**Connection.** The session's network proxy adds the owner's key to requests to `api.meshy.ai`. No key was read, printed, stored or sent from code. Before generating anything I read the current API v2 docs (`docs.meshy.ai/llms.txt`, Text to 3D, Models and Pricing). For a low-poly game prop, Meshy's own recommendation is Smart Topology with a triangle budget and the N1 texture model. Every request was therefore:

`POST /openapi/v2/text-to-3d` with `ai_model: "meshy-t3-preview"` (Meshy T3 Preview, a fixed name so results are reproducible), `topology: "triangle"`, `target_polycount` 1,500 to 6,000, `texture_model: "meshy-n1"` (2K base colour) and `target_formats: ["glb"]`. The price list puts this at **20 credits** per model. Each create was sent once and then polled on `GET /openapi/v2/tasks/{id}`. None was retried.

**Credits.** The balance was **997** before the first create, **817** after the first nine and **737** after all thirteen. That is **260 credits spent of the 300 allowed**. Nothing was bought, and the plan was not changed. The API reports the monthly credits resetting on 20 January 2027 (`monthly_resets_at` 1800440566000). The account also holds three Text to 3D and three Image to 3D tasks from 19 to 21 December, made by other sessions (for example a "compact arcade racing kart", task `01a29a09-…`). They were not touched or reused here.

| Key | Task id | Polycount asked | Credits | Result |
|---|---|---|---|---|
| potato-mascot | 01a29b0f-9ec8-735c-a21a-01df93582d1d | 5,000 | 20 | On shelf (hot-potato/potato-mascot), review |
| title-belt | 01a29b0f-d6fb-7482-92b4-d8d4ce3d7778 | 4,000 | 20 | **Rejected**: the centre plate looks like a real wrestling company's logo. Not in the repository |
| ball-return | 01a29b0f-e887-7227-a490-e1334f790896 | 3,000 | 20 | On shelf, review: the three balls have small cartoon faces |
| kart-bumper | 01a29b0f-f61b-7533-92ff-38847e8d536f | 5,000 | 20 | On shelf (quiz-race), review |
| kart-wedge | 01a29b10-04e3-74bc-9b55-bb33261fb96d | 5,000 | 20 | On shelf (symbol-dash), **do not ship yet**: garbled brand-like lettering on the tyres despite the prompt. Came out yellow rather than lime, and its long axis is X (the Kenney cars use Z) |
| ring-bell | 01a29b10-11ad-761f-b6ec-674ba55ce09e | 2,000 | 20 | On shelf, review: bell, plaque and hammer are three loose pieces in one mesh |
| turnbuckle-post | 01a29b10-20a7-755e-90e7-4034d3bca082 | 2,000 | 20 | On shelf, review: two poles with stacked pads, a loose reading of the prompt. The ring below has better posts |
| card-stand | 01a29b10-2e74-75ae-a1a1-bdec324e1901 | 1,500 | 20 | On shelf, review: a gold frame on a black plinth, ready for a card plane |
| pinsetter-hood | 01a29b10-3f78-7464-9865-999370dce2de | 3,000 | 20 | On shelf, review: a purple-and-orange arched booth, closer to a puppet theatre than a masking unit |
| prize-belt-v2 | 01a29b13-8977-751a-85b9-c6465bce83b5 | 4,000 | 20 | On shelf (turnbuckle-tussle/prize-belt), review: teal strap and a gold plate with a plain star |
| wrestling-ring | 01a29b13-96b0-761b-b70a-330d645fd1fb | 6,000 | 20 | On shelf, review: grey mat, blue skirt, red ropes, steps |
| locker-bank | 01a29b13-abcb-7394-97a5-497779c7a21c | 3,000 | 20 | On shelf (night-broker), review: four navy lockers with brass trim |
| pusher-marquee | 01a29b13-b9e5-7461-bf12-f881bef1e6f6 | 3,000 | 20 | On shelf as tumble-tray/lighthouse-topper, review: Meshy made a lighthouse rather than a marquee. It suits Tumble Tray's Lighthouse token |

Every prompt is listed in full under [Meshy prompts](#meshy-prompts) below. Each one described an original, stylised, low-poly game prop and ended "No text, no logos" (the belts also said no letters or emblems). None named a brand, a real person, a show or a character, and no reference image was uploaded. Meshy keeps download links for 3 days, and the raw 2K downloads are kept only in the session's scratch space. The raw free packs were deleted after the build, so rebuilding the shelf means downloading them again from the recorded sources.

**Licence position.** Meshy's help centre ([commercial use](https://help.meshy.ai/en/articles/16102098-can-i-use-meshy-assets-commercially) and [ownership](https://help.meshy.ai/en/articles/10137554-what-is-the-ownership-of-the-generated-models), both read 22 December 2026) and the [web app pricing page's licensing table](https://docs.meshy.ai/webapp/pricing) say:

- On a paid plan the subscriber privately owns the output, API output included, and may use it commercially in games, with no credit needed.
- Models made private on a paid plan stay private after cancelling.
- Publishing a model to the Meshy Community makes it CC0, so these models must not be published there.

This position is clear. The one gap is that the formal Terms of Use page on www.meshy.ai returned a bot check to the build machine, so I could not read its exact wording. **I have not marked the Meshy models "do not ship yet" on licence grounds.** They are marked Review because each needs the owner's visual approval (`kart-wedge` is held for its lettering). Before a store release the owner should read the Terms of Use and check that the models show as Private in the Meshy account, because the API request has no licence setting.

## Rejected and why

- **Meshy `title-belt`**: its centre plate resembled a real wrestling promotion's logo. Regenerated as `prize-belt-v2` with an explicit plain-star plate.
- **Poly Pizza**: could not be reached (bot check), so I could not read any individual model's licence there.
- **Quaternius Cars** (CC0): offered as a Google Drive folder that could not be listed from the build machine. The models were not inspected.
- **Kenney Mini Arena**: by its file list, a soldier, swords and a statue, not a wrestling ring.
- **Kenney Food Kit**: has no potato.
- **Kenney Mini Arcade `gambling-machine` and `prize-wheel`**: gambling imagery, not for a family game.
- **Kenney Toy Car Kit `item-box` and `item-banana`**: too close to a well-known kart game's item pick-ups.
- **Kenney Racing Kit `flagTankco` and billboards**: they carry the kit's made-up sponsor names. The kit's `grandStand` was skipped because the newer Racing Kit 2.0 one is already in the game.
- **Other Kenney Car Kit vehicles** (police, ambulance, taxi and others): road vehicles with no place in either race.

## How the games load 3D today, and what an integrating worker needs

- three.js is served from `node_modules/three/build/` at `/vendor/three.module.js` (r187). `GLTFLoader` is **already vendored** at `public/three-addons/GLTFLoader.js`, alongside `BufferGeometryUtils.js` and `SkeletonUtils.js`, so no loader needs adding. Quiz Race (`public/race-3d.js`) imports it lazily and caches each model: `import('/three-addons/GLTFLoader.js').then(({GLTFLoader}) => new GLTFLoader().loadAsync('/models/…glb'))`. Marble Race (`public/marble-preview/course.js`) does the same for its kit.
- To use a model, **copy** it from the shelf into `public/models/<game>/` (the shelf is not served by the game server) and add a row to the third-party table in `docs/BRANDING_ASSETS.md`, as `public/models/racing/*.glb` has. Copy the matching licence text next to it, as `public/models/cars/LICENCE-CC0.txt` is. A Meshy model needs the owner's Review sign-off first.
- Shelf GLBs need no extra loader setup. The only extension used is `KHR_mesh_quantization`, which `GLTFLoader` handles natively. There is no Draco, meshopt or KTX2.
- Every TV scene has a 2D or no-WebGL fallback. A model must be an enhancement that is allowed to fail to load, as the race's kart loading already is.
- Instance repeated props (trees, barriers, spectators, lockers) with `InstancedMesh`, or merge them with `BufferGeometryUtils`, as the race crowd does. Measure draw calls with the existing browser budget scripts and on a real Fire Stick.
- Scale and orientation follow each pack. The Kenney and KayKit models sit on y = 0 at their kit scale. Meshy models are about 1 unit across at their longest side, with their pivot at the bottom centre. `catalogue.json` gives each model's bounding `size` in [x, y, z].

## Integration plan per game

- **Quiz Race:** add `race` and `race-future` as extra body types beside the five Car Kit karts, so a large grid shows several silhouettes, tinted per player as now. Line corners with `barrier-red`/`barrier-white`, put `overhead-lights` over the grid and `light-red-double` beside it, scatter instanced `tree-large`/`tree-small` in the infield, and stand the instanced spectators in the existing grandstands after checking them at distance. `kart-bumper` is optional once reviewed.
- **Symbol Dash:** swap in the Toy Car Kit vehicles when `raceStyle` is `symbols`, so it no longer looks like a reskinned Quiz Race. Use `gate` as each symbol checkpoint, `gate-finish` at the line, and burst `coin-gold` on a correct tap. `kart-wedge` is held until its tyre lettering is removed, and then needs a 90° turn to face like the toy cars.
- **Pinfall Party:** keep the pins and ball in-engine. Place `ball-return` between lanes, `pinsetter-hood` over the pin deck (or keep the current end wall if the owner prefers), `bench-cushion`/`lounge-sofa`/`table-round` behind the approach, and hang `television-modern` over each lane with the score canvas on its screen.
- **Hot Potato:** put `potato-mascot` on the TV beside the holder. Bob and squash it with a scale and position tween when it is passed and when the timer runs out (it has no rig). `potato-plain` arcs between seats.
- **Marble Race:** the spinners and funnel are drop-in visual matches for the race's own obstacle geometry. Any physical change must go through the fairness audit and the 24-racer budget run described in `GAME_BUILD_GUIDE.md`, and appearance must never change collisions.
- **Turnbuckle Tussle:** put `wrestling-ring` centre stage, with the 3D cards fighting on the mat. Strike `ring-bell` at the opening and the three-count, show `prize-belt` at the winner's reveal, and use `card-stand` for the trading-card line-up. Keep the ring's ropes as they are, or rebuild them in-engine if they need to flex.
- **Relic Riot:** `pillar-decorated` and `pillar` as pedestals, with `chest-gold`, `key` and `coin-stack` as relics, and `torch-lit`/`candle-triple` at the arena edge, all behind the existing card table (portraits stay 2D).
- **Tumble Tray:** `lighthouse-topper` on top of the cabinet, matching the Lighthouse token. `ticket-machine`, `prizes`, `claw-machine` and `arcade-column` dress the background in the Harbour Arcade palette (retint with material colour if needed).
- **The Night Broker:** instance `locker-bank` five times for the 20-locker hall (three times for the 12-locker hall), lighting the opened locker. Put `broker-desk`, `desk-chair`, `desk-lamp`, `cabinet` and `book-set` in the broker's corner.

## Verification

- `node --test test/asset-shelf.test.js`: 4 tests pass. A check that adds a stray GLB without a catalogue entry fails as expected.
- Full `npm test` on this branch before main (#332) was merged in: 2,273 pass, 0 fail. After the merge only the shelf test and the tests that read the branding guide or `prototypes/` were run; hosted CI covers the rest.
- The contact sheets were captured with headless Chrome (software WebGL) through the game's own `GLTFLoader`. **No real Fire Stick has loaded these models**, and no game uses them yet.

## Meshy prompts

The exact text sent, with the target triangle count in brackets.

- **potato-mascot** (5000): A cheerful cartoon potato mascot character in a mid-jump pose, round lumpy light-brown potato body with a few darker spots, small stubby arms raised, short little legs, big friendly eyes and a wide open smile, two tiny sprout nubs on top. Original character design. Stylised low-poly game asset with chunky simple shapes and flat clean colours. No text, no logos, no clothing.
- **title-belt** (4000): A wrestling championship title belt lying flat, wide dark-red leather strap with stitched edges, one large ornate gold centre plate shaped like a shield with a star in the middle and a blue gem, two smaller round gold side plates. Original design. Stylised low-poly game prop with clean simple shapes. No text, no letters, no numbers, no logos.
- **ball-return** (3000): A bowling alley ball return machine: a rounded hood with an arched opening at the front where balls come out, two short parallel rails in front holding three bowling balls, sturdy flat base. Retro style in cream and teal with chrome trim. Stylised low-poly game prop with simple clean shapes. No text, no logos.
- **kart-bumper** (5000): A chunky cartoon go-kart for a family party racing game, empty open seat with no driver, big rounded front bumper, four fat tyres, two short exhaust pipes behind the seat, small rear spoiler, steering wheel. Original design, bright red body with white accents and black tyres. Stylised low-poly game asset. No text, no numbers, no logos, no stickers.
- **kart-wedge** (5000): A futuristic wedge-shaped racing buggy for a party racing game, long pointed low nose, two large rear wheels and two small front wheels, one empty open cockpit with no driver, a tall single fin at the back. Original design, lime green and dark grey with orange details. Stylised low-poly game asset. No text, no numbers, no logos.
- **ring-bell** (2000): A polished brass fight bell mounted on a small round wooden wall plaque, with a little wooden striking hammer hanging beside it on a cord. Stylised low-poly game prop with clean simple shapes. No text, no logos.
- **turnbuckle-post** (2000): A single corner post from a wrestling ring: a tall silver steel post on a square base plate, with three thick rounded padded cushions fixed at three heights on the post facing inwards. Bright blue padding. Original design. Stylised low-poly game prop. No text, no logos, no ropes.
- **card-stand** (1500): A small tabletop display stand for one upright trading card: a sloped black plinth base with a gold trim edge and a clear slot holder on top, empty with no card in it. Stylised low-poly game prop with clean simple shapes. No text, no logos.
- **pinsetter-hood** (3000): The decorative masking hood that hangs across the far end of a bowling lane above the pins: a wide gently curved panel box with an open dark lower edge, painted with bold abstract stripes and stars in purple, orange and cream. Stylised low-poly game prop. No text, no logos.
- **prize-belt-v2** (4000): A big cartoon prize belt for a family party game, lying flat: a wide teal leather strap with stitched edges, one large round gold centre plate with a single raised five-pointed star in the middle surrounded by a ring of small round studs, two small round gold side plates. Simple geometric shapes only. No letters, no initials, no words, no emblems, no logos.
- **wrestling-ring** (6000): A small square cartoon wrestling ring for a party game: raised platform with a plain light grey canvas mat, dark blue skirt around the sides, four silver corner posts with round blue padded cushions, three red ropes on each side joining the posts, small steps at one corner. Original design. Stylised low-poly game asset. No text, no logos, no people.
- **locker-bank** (3000): A row of four tall metal lockers standing side by side, rounded cartoon proportions, each door with small vent slits and a round dial lock, dark navy blue with brass handles and a brass trim along the top. Original design. Stylised low-poly game prop. No numbers, no text, no logos.
- **pusher-marquee** (3000): The decorative top section of a seaside arcade coin pusher cabinet: an arched cream marquee frame with rows of round light bulbs, brass trim, a harbour lighthouse shape in the centre, deep blue panels. Original design. Stylised low-poly game prop. No text, no letters, no logos.
