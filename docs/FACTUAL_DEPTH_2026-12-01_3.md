# Factual depth, batch 3 — 1 December 2026

## Scope and result

Batch 3 finishes the work batch 2 left open. It brings the shared trivia **estimate** and **ordering** cells for **animals, Olympics, Disney and superheroes** to at least ten questions in every band (easy = grades 1–2, medium = 3–4, hard = 5–6). All four categories are now finished.

- **115 source-reviewed records** in `verified-depth-3-2026-12-01.js` (`reviewedDepth3December1`, ids prefixed `depth3-`), wired into `questions.js` beside `reviewedDepth2December1`.
- Records per category: animals 25, Olympics 30, Disney 30, superheroes 30.
- Every estimate and ordering cell in the four categories now deals **exactly ten questions** per band through the real selectors (`test/depth-cells-3.test.js`).
- These four categories sit outside ordinary Mixed Bag, so the Mixed Bag and So Close / Way Off totals reported by `node scripts/content-inventory.mjs` are unchanged by this batch: 345 estimates, 354 orders and 429 So Close prompts, the same as the base commit. The inventory now lists **no thin trivia cells** and no authored grade errors.
- The whole-bank `factsCheckedOn` (`public/content-date.js`) is unchanged. This is a bounded addition, not a recheck of the existing bank.

## Before and after (selector counts, easy / medium / hard)

| Category | Estimate before → after | Order before → after | Records |
|---|---|---|---|
| Animals | 10/5/5 → 10/10/10 | 5/5/5 → 10/10/10 | 25 |
| Olympics | 5/5/5 → 10/10/10 | 5/5/5 → 10/10/10 | 30 |
| Disney | 5/5/5 → 10/10/10 | 5/5/5 → 10/10/10 | 30 |
| Superheroes | 5/5/5 → 10/10/10 | 5/5/5 → 10/10/10 | 30 |

## How it was researched and checked

Each record follows the batch 2 schema: source URL or URLs, a short evidence note quoting or paraphrasing the page, factual scope, `verifiedOn`/`reviewedOn` of 2026-12-01 and an authored grade inside its band. Rules, equipment specifications and counts that a governing body or publisher could change carry `mayChange: true, asOf: '2026-12-01'`. Results tied to a past Games or a dated film carry no as-of flag. Four records are `status: 'derived'`, with the working: the 10,000 m lap count, the Eternals headcount and the two Team GB orders (golds and medal totals).

Sources opened on 1 December 2026:

- **Animals:** Smithsonian’s National Zoo species pages (giant panda, cheetah, Sumatran tiger, two-toed sloth, naked mole-rat, golden lion tamarin, Komodo dragon, American bison, red panda, lion, California sea lion, fishing cat, western lowland gorilla, Asian elephant, American flamingo); San Diego Zoo Wildlife Alliance (giraffe, ostrich); RSPB species pages (13 birds); NOAA Fisheries (Atlantic salmon and four sea turtles); the US National Park Service (sea otter, Channel Islands); Amphibian and Reptile Conservation (UK snakes); the Bat Conservation Trust (UK bats); and the Susquehanna River Basin Commission (American eel life stages).
- **Olympics:** `olympics.com` and `stillmed.olympics.com` were tried again and returned HTTP 503 or no response, so no record cites them. Sources used instead: World Athletics discipline pages (100 m, 10,000 m, steeplechase, long jump, pole vault, triple jump, javelin, discus, shot, hammer); Team GB, the British Olympic Association (sport pages for water polo, artistic gymnastics, table tennis, archery, boxing, handball, modern pentathlon, triathlon and rugby sevens; the diving and triathlon explainers; the three-part “125 years of British Olympians” history; the Hoy, Redgrave and Paris 2024 final-day articles); and the current federation rulebooks: World Aquatics Competition Regulations (February 2026), FIH Rules of Hockey (2026), FIVB Volleyball and Beach Volleyball Rules 2025–2028, FIBA Official Basketball Rules and Equipment (2026) and the IHF Rules of the Game (indoor handball). PDFs were downloaded and their text extracted locally.
- **Disney:** D23’s Disney A to Z entries (film and character pages, plus Walt Disney’s biography). The article text sits in the page HTML and was read from there.
- **Superheroes:** marvel.com, which had been blocked for the last worker, answered this time with an ordinary browser user agent: film pages (run times and US release dates) and the in-comics pages for Spider-Man, Iron Man, Captain America, the Hulk, Doctor Strange, Groot, the X-Men and the Avengers. dc.com character pages for Aquaman, the Flash and Green Lantern.

Before any record was kept it was compared with every banked prompt: all categories and formats through the real selectors, the So Close bank, More or Less comparisons and Rare Find (a word-overlap screen, then manual review of every hit), plus an exact-wording search of every bank file and keyword searches for each fact. Candidates that asked a fact already asked elsewhere were dropped (listed below). Every estimate states its unit and scope, with a min/max range that contains the answer. Every order has four distinct items on one stated measure, with the direction in the prompt. Where an order uses ranges, the ranges do not overlap; the sea-turtle weights meet only at NOAA’s 100 lb boundary between Kemp’s ridley (70–100 lb) and hawksbill (100–150 lb), which the scope notes.

## Tests

- `test/depth-cells-3.test.js` asserts, through `makeQuestions`, that each of the four categories deals at least ten estimates and ten orders per band, all inside the band and without repeated history ids. It also checks provenance (https sources, none on `olympics.com`, evidence, scope, review dates, derivations, as-of dates), the id style and uniqueness, authored grades (`questionLevelAudit`), the record count per category, units and ranges, four distinct order items with a stated direction, reachability with the authored answer, grade, unit, range and source, that no prompt repeats the exact wording of any other bank file, and that no two new prompts with the same answer share almost all their words.
- `test/time-sensitive-recheck.test.js` passes unchanged: no new prompt trips its current-holder or record wording guard, and every time-sensitive record names its year or carries `mayChange` with `asOf`.
- `test/depth-cells-2.test.js` and the full `npm test` (1,126 tests) pass. No count fixture needed changing, because these categories are not in ordinary Mixed Bag supply.

## Records
### Animals

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth3-animals-panda-bamboo-pounds` | estimate / medium (4) | 100 pounds | <https://nationalzoo.si.edu/animals/giant-panda> |
| `depth3-animals-cheetah-acceleration` | estimate / medium (4) | 45 mph | <https://nationalzoo.si.edu/animals/cheetah> |
| `depth3-animals-uk-native-snakes` | estimate / medium (3) — as of 2026-12-01 | 3 species | <https://www.arc-trust.org/pages/category/snakes> |
| `depth3-animals-sumatran-tiger-gestation` | estimate / medium (4) | 100 days | <https://nationalzoo.si.edu/animals/sumatran-tiger> |
| `depth3-animals-two-toed-sloth-gestation` | estimate / medium (4) | 6 months | <https://nationalzoo.si.edu/animals/two-toed-sloth> |
| `depth3-animals-uk-bat-species` | estimate / hard (5) — as of 2026-12-01 | 18 species | <https://www.bats.org.uk/about-bats/what-are-bats/uk-bats> |
| `depth3-animals-sea-otter-fur` | estimate / hard (6) | 1,000,000 hairs | <https://www.nps.gov/chis/learn/nature/sea-otter.htm> |
| `depth3-animals-cheetah-stride` | estimate / hard (5) | 23 feet | <https://nationalzoo.si.edu/animals/cheetah> |
| `depth3-animals-panda-newborn-fraction` | estimate / hard (6) | 900 | <https://nationalzoo.si.edu/animals/giant-panda> |
| `depth3-animals-salmon-eggs` | estimate / hard (5) | 7,500 eggs | <https://www.fisheries.noaa.gov/species/atlantic-salmon> |
| `depth3-animals-wingspan-easy` | order / easy (2) | Blue tit → Kestrel → Grey heron → Golden eagle | <https://www.rspb.org.uk/birds-and-wildlife/blue-tit><br><https://www.rspb.org.uk/birds-and-wildlife/kestrel><br><https://www.rspb.org.uk/birds-and-wildlife/grey-heron><br><https://www.rspb.org.uk/birds-and-wildlife/golden-eagle> |
| `depth3-animals-zoo-small-weights` | order / easy (2) | Naked mole-rat → Golden lion tamarin → Two-toed sloth → Komodo dragon | <https://nationalzoo.si.edu/animals/naked-mole-rat><br><https://nationalzoo.si.edu/animals/golden-lion-tamarin><br><https://nationalzoo.si.edu/animals/two-toed-sloth><br><https://nationalzoo.si.edu/animals/komodo-dragon> |
| `depth3-animals-bird-length-easy` | order / easy (2) | Goldcrest → Little owl → Buzzard → Gannet | <https://www.rspb.org.uk/birds-and-wildlife/goldcrest><br><https://www.rspb.org.uk/birds-and-wildlife/little-owl><br><https://www.rspb.org.uk/birds-and-wildlife/buzzard><br><https://www.rspb.org.uk/birds-and-wildlife/gannet> |
| `depth3-animals-top-speeds` | order / easy (2) | Komodo dragon → American bison → Ostrich → Cheetah | <https://nationalzoo.si.edu/animals/komodo-dragon><br><https://nationalzoo.si.edu/animals/american-bison><br><https://animals.sandiegozoo.org/animals/ostrich><br><https://nationalzoo.si.edu/animals/cheetah> |
| `depth3-animals-newborn-weights` | order / easy (2) | Giant panda cub → Cheetah cub → California sea lion pup → Giraffe calf | <https://nationalzoo.si.edu/animals/giant-panda><br><https://nationalzoo.si.edu/animals/cheetah><br><https://nationalzoo.si.edu/animals/california-sea-lion><br><https://animals.sandiegozoo.org/animals/giraffe> |
| `depth3-animals-raptor-wingspans` | order / medium (3) | Sparrowhawk → Buzzard → Osprey → White-tailed eagle | <https://www.rspb.org.uk/birds-and-wildlife/sparrowhawk><br><https://www.rspb.org.uk/birds-and-wildlife/buzzard><br><https://www.rspb.org.uk/birds-and-wildlife/osprey><br><https://www.rspb.org.uk/birds-and-wildlife/white-tailed-eagle> |
| `depth3-animals-panda-cub-milestones` | order / medium (4) | Opens its eyes → Starts moving about → Is weaned from milk → Leaves its mother | <https://nationalzoo.si.edu/animals/giant-panda> |
| `depth3-animals-bird-weights` | order / medium (4) | Kestrel → Tawny owl → Red kite → Golden eagle | <https://www.rspb.org.uk/birds-and-wildlife/kestrel><br><https://www.rspb.org.uk/birds-and-wildlife/tawny-owl><br><https://www.rspb.org.uk/birds-and-wildlife/red-kite><br><https://www.rspb.org.uk/birds-and-wildlife/golden-eagle> |
| `depth3-animals-mammal-weights` | order / medium (3) | Red panda → Cheetah → Lion → American bison | <https://nationalzoo.si.edu/animals/red-panda><br><https://nationalzoo.si.edu/animals/cheetah><br><https://nationalzoo.si.edu/animals/lion><br><https://nationalzoo.si.edu/animals/american-bison> |
| `depth3-animals-salmon-stages` | order / medium (4) | Alevin → Fry → Parr → Smolt | <https://www.fisheries.noaa.gov/species/atlantic-salmon> |
| `depth3-animals-zoo-gestation` | order / hard (5) | Fishing cat → Lion → Western lowland gorilla → Asian elephant | <https://nationalzoo.si.edu/animals/fishing-cat><br><https://nationalzoo.si.edu/animals/lion><br><https://nationalzoo.si.edu/animals/western-lowland-gorilla><br><https://nationalzoo.si.edu/animals/asian-elephant> |
| `depth3-animals-eel-stages` | order / hard (6) | Glass eel → Elver → Yellow eel → Silver eel | <https://www.srbc.gov/our-work/american-eels/biology.html> |
| `depth3-animals-sea-turtle-weights` | order / hard (5) | Kemp’s ridley → Hawksbill → Loggerhead → Leatherback | <https://www.fisheries.noaa.gov/species/kemps-ridley-turtle><br><https://www.fisheries.noaa.gov/species/hawksbill-turtle><br><https://www.fisheries.noaa.gov/species/loggerhead-turtle><br><https://www.fisheries.noaa.gov/species/leatherback-turtle> |
| `depth3-animals-giraffe-lengths` | order / hard (6) | Tongue → Heart → Umbilical cord → Neck | <https://animals.sandiegozoo.org/animals/giraffe> |
| `depth3-animals-lifespans` | order / hard (5) | Golden lion tamarin → Sumatran tiger → Komodo dragon → American flamingo | <https://nationalzoo.si.edu/animals/golden-lion-tamarin><br><https://nationalzoo.si.edu/animals/sumatran-tiger><br><https://nationalzoo.si.edu/animals/komodo-dragon><br><https://nationalzoo.si.edu/animals/american-flamingo> |

### Olympics

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth3-olympics-boxing-rounds` | estimate / easy (2) — as of 2026-12-01 | 3 rounds | <https://www.teamgb.com/sport/boxing/7e18qXM1K20YeLeDxEJW0J> |
| `depth3-olympics-water-polo-players` | estimate / easy (2) — as of 2026-12-01 | 7 players | <https://www.teamgb.com/sport/water-polo/2bMW18CDjbEUdgo3aDNaqB><br><https://resources.fina.org/fina/document/2026/02/18/e6815ecc-06d9-4f0b-98e9-4c441cf5e6a3/2026-02-18_World-Aquatics_CR-Final.pdf> |
| `depth3-olympics-diving-platform-height` | estimate / easy (1) — as of 2026-12-01 | 10 metres | <https://www.teamgb.com/article/explained-olympic-diving/3QOjwbcCrNWonMx7qu0g7g> |
| `depth3-olympics-womens-gymnastics-apparatus` | estimate / easy (2) — as of 2026-12-01 | 4 apparatus | <https://www.teamgb.com/sport/gymnastics-artistic/6DEmTOCOFK7kUU4xmW44Tn> |
| `depth3-olympics-table-tennis-game-points` | estimate / easy (2) — as of 2026-12-01 | 11 points | <https://www.teamgb.com/sport/table-tennis/3iaySu1xPNlCCzhsGI3YjS> |
| `depth3-olympics-10000m-laps` | estimate / medium (3) — derived | 25 laps | <https://worldathletics.org/disciplines/middlelong/10000-metres> |
| `depth3-olympics-archery-distance` | estimate / medium (3) — as of 2026-12-01 | 70 metres | <https://www.teamgb.com/sport/archery/51wW14Ev0GiYVcIk8varo8> |
| `depth3-olympics-diving-judges` | estimate / medium (4) — as of 2026-12-01 | 7 judges | <https://www.teamgb.com/article/explained-olympic-diving/3QOjwbcCrNWonMx7qu0g7g> |
| `depth3-olympics-boxing-judges` | estimate / medium (4) — as of 2026-12-01 | 5 judges | <https://www.teamgb.com/sport/boxing/7e18qXM1K20YeLeDxEJW0J> |
| `depth3-olympics-table-tennis-games-to-win` | estimate / medium (3) — as of 2026-12-01 | 4 games | <https://www.teamgb.com/sport/table-tennis/3iaySu1xPNlCCzhsGI3YjS> |
| `depth3-olympics-steeplechase-water-jumps` | estimate / hard (5) — as of 2026-12-01 | 7 water jumps | <https://worldathletics.org/disciplines/middlelong/3000-metres-steeplechase> |
| `depth3-olympics-mens-javelin-weight` | estimate / hard (6) — as of 2026-12-01 | 800 grams | <https://worldathletics.org/disciplines/throws/javelin-throw> |
| `depth3-olympics-archery-target-size` | estimate / hard (5) — as of 2026-12-01 | 122 cm | <https://www.teamgb.com/sport/archery/51wW14Ev0GiYVcIk8varo8> |
| `depth3-olympics-synchro-diving-judges` | estimate / hard (6) — as of 2026-12-01 | 11 judges | <https://www.teamgb.com/article/explained-olympic-diving/3QOjwbcCrNWonMx7qu0g7g> |
| `depth3-olympics-handball-indoor-year` | estimate / hard (6) | 1,972 year | <https://www.teamgb.com/sport/handball/5bwnYxpZxXbr46A6IT98hB> |
| `depth3-olympics-long-jump-phases` | order / easy (1) | Approach run → Take-off from the board → Flight through the air → Landing in the sandpit | <https://worldathletics.org/disciplines/jumps/long-jump> |
| `depth3-olympics-pole-vault-phases` | order / easy (2) | Approach run → Planting the pole → Extension as the pole straightens → Fly-away over the bar | <https://worldathletics.org/disciplines/jumps/pole-vault> |
| `depth3-olympics-triple-jump-phases` | order / easy (2) | Sprint down the runway → Hop → Step → Jump | <https://worldathletics.org/disciplines/jumps/triple-jump> |
| `depth3-olympics-sprint-start` | order / easy (1) | “On your marks” → “Set” → The starting pistol fires → A runner’s torso crosses the finish line | <https://worldathletics.org/disciplines/sprints/100-metres> |
| `depth3-olympics-team-sizes` | order / easy (2) — as of 2026-12-01 | Beach volleyball → Basketball → Volleyball → Hockey | <https://www.fivb.com/wp-content/uploads/2025/02/FIVB-BeachVolleyball_Rules2025_2028-EN-v01.pdf><br><https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-v1-0.pdf><br><https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf><br><https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf> |
| `depth3-olympics-team-gb-golds` | order / medium (4) — derived | Kelly Holmes → Mo Farah → Steve Redgrave → Chris Hoy | <https://www.teamgb.com/article/125-years-of-british-olympians-part-three-1998-present/1hCnEtr8UFLTehW9HCqLVq><br><https://www.teamgb.com/article/remembering-sydney-redgrave-wins-fifth-olympic-gold-as-gb-rowers-rule-the-waves/5WYgPnxKSx1F5BtYIAv9PJ><br><https://www.teamgb.com/article/hoy-concludes-storied-career-perfect-timing/5u1pPZFUre1Pdgg1gY0zZ3> |
| `depth3-olympics-triathlon-legs` | order / medium (4) — as of 2026-12-01 | Mixed relay swim → Individual swim → Individual run → Individual bike ride | <https://www.teamgb.com/article/explained-olympic-triathlon/3VeIl8yleoaEy1B4PKUjO7> |
| `depth3-olympics-court-lengths` | order / medium (3) — as of 2026-12-01 | Volleyball court → Basketball court → Handball court → Hockey pitch | <https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf><br><https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-v1-0.pdf><br><https://www.ihf.info/sites/default/files/2022-03/09A%20-%20Rules%20of%20the%20Game_Indoor%20Handball_E.pdf><br><https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf> |
| `depth3-olympics-ball-sizes` | order / medium (4) — as of 2026-12-01 | Hockey ball → Men’s handball → Volleyball → Men’s basketball | <https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf><br><https://www.ihf.info/sites/default/files/2022-03/09A%20-%20Rules%20of%20the%20Game_Indoor%20Handball_E.pdf><br><https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf><br><https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf> |
| `depth3-olympics-period-lengths` | order / medium (4) — as of 2026-12-01 | Water polo period → Basketball quarter → Hockey quarter → Handball half | <https://resources.fina.org/fina/document/2026/02/18/e6815ecc-06d9-4f0b-98e9-4c441cf5e6a3/2026-02-18_World-Aquatics_CR-Final.pdf><br><https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-v1-0.pdf><br><https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf><br><https://www.ihf.info/sites/default/files/2022-03/09A%20-%20Rules%20of%20the%20Game_Indoor%20Handball_E.pdf> |
| `depth3-olympics-throw-implements` | order / hard (5) — as of 2026-12-01 | Women’s discus → Men’s discus → Women’s shot → Men’s hammer | <https://worldathletics.org/disciplines/throws/discus-throw><br><https://worldathletics.org/disciplines/throws/shot-put><br><https://worldathletics.org/disciplines/throws/hammer-throw> |
| `depth3-olympics-sport-debuts` | order / hard (5) | Water polo → Modern pentathlon → Triathlon → Rugby sevens | <https://www.teamgb.com/sport/water-polo/2bMW18CDjbEUdgo3aDNaqB><br><https://www.teamgb.com/sport/modern-pentathlon/2TsqrjqhaeVXP8VtanmCly><br><https://www.teamgb.com/sport/triathlon/641cWBype3zwAHU60mjI4q><br><https://www.teamgb.com/sport/rugby-sevens/206qg0QZKU64ZvZfTJ6hks> |
| `depth3-olympics-team-gb-medal-totals` | order / hard (6) — derived | Atlanta 1996 → Sydney 2000 → Athens 2004 → London 2012 | <https://www.teamgb.com/article/125-years-of-british-olympians-part-three-1998-present/1hCnEtr8UFLTehW9HCqLVq><br><https://teamgb.com/article/today-at-the-games-day-16-at-paris-2024/5pVhD6I8u2Vx3xWLYkzjtl> |
| `depth3-olympics-hosts-1952-1988` | order / hard (5) | Helsinki → Mexico City → Moscow → Seoul | <https://www.teamgb.com/article/125-years-of-british-olympians-part-two-1948-1996/4yvyoHiPTXyYtu4qM1d5G0><br><https://www.teamgb.com/article/125-years-of-british-olympians-part-three-1998-present/1hCnEtr8UFLTehW9HCqLVq> |
| `depth3-olympics-british-champions` | order / hard (6) | Charlotte Cooper → Harold Abrahams → David Hemery → Mary Peters | <https://www.teamgb.com/article/125-years-of-british-olympians-part-one-1896-1936/2vl7pqWmsYSdPLs2ElXZg4><br><https://www.teamgb.com/article/125-years-of-british-olympians-part-two-1948-1996/4yvyoHiPTXyYtu4qM1d5G0> |

### Disney

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth3-disney-nemo-age` | estimate / easy (2) | 6 years old | <https://d23.com/a-to-z/finding-nemo-film/> |
| `depth3-disney-darling-children` | estimate / easy (1) | 3 children | <https://d23.com/a-to-z/peter-pan-film/> |
| `depth3-disney-hades-sidekicks` | estimate / easy (2) | 2 sidekicks | <https://d23.com/a-to-z/hercules-film/> |
| `depth3-disney-duchess-kittens` | estimate / easy (1) | 3 kittens | <https://d23.com/a-to-z/aristocats-the-film/> |
| `depth3-disney-wolf-houses` | estimate / easy (1) | 2 houses | <https://d23.com/a-to-z/three-little-pigs-film/> |
| `depth3-disney-kevin-height` | estimate / medium (3) | 13 feet | <https://d23.com/a-to-z/up-film/> |
| `depth3-disney-stolen-puppies` | estimate / medium (3) | 99 puppies | <https://d23.com/a-to-z/one-hundred-and-one-dalmatians-film/> |
| `depth3-disney-incredibles-years` | estimate / medium (4) | 15 years | <https://d23.com/a-to-z/incredibles-the-film/> |
| `depth3-disney-encanto-songs` | estimate / medium (4) | 8 songs | <https://d23.com/a-to-z/encanto-film/> |
| `depth3-disney-wart-age` | estimate / medium (4) | 11 years old | <https://d23.com/a-to-z/sword-in-the-stone-the-film/> |
| `depth3-disney-walt-birth-year` | estimate / hard (6) | 1,901 year | <https://d23.com/a-to-z/disney-walt/> |
| `depth3-disney-company-founded` | estimate / hard (5) | 1,923 year | <https://d23.com/a-to-z/disney-walt/> |
| `depth3-disney-mickey-cartoon-count` | estimate / hard (6) — as of 2026-12-01 | 121 cartoons | <https://d23.com/a-to-z/mickey-mouse/> |
| `depth3-disney-encanto-hit-weeks` | estimate / hard (5) | 5 weeks | <https://d23.com/a-to-z/encanto-film/> |
| `depth3-disney-dumbo-budget` | estimate / hard (6) | 812,000 dollars | <https://d23.com/a-to-z/dumbo-film/> |
| `depth3-disney-dumbo-story` | order / easy (1) | Dumbo is born with huge ears → Dumbo and his mother are mocked → Timothy the mouse befriends Dumbo → Dumbo discovers he can fly | <https://d23.com/a-to-z/dumbo-film/> |
| `depth3-disney-bambi-story` | order / easy (2) | Bambi makes friends with Thumper and Flower → Bambi’s mother is killed by hunters → Bambi falls in love with Faline → Bambi escapes a forest fire | <https://d23.com/a-to-z/bambi-film/> |
| `depth3-disney-mulan-story` | order / easy (2) | Mulan’s father is called to war → Mulan joins the army disguised as a man → Mulan’s disguise is discovered → Mulan defeats the Huns and saves the Emperor | <https://d23.com/a-to-z/mulan-film/> |
| `depth3-disney-jungle-book-story` | order / easy (2) | Mowgli meets Baloo → Mowgli meets King Louie → Mowgli runs away alone → Mowgli defeats Shere Khan | <https://d23.com/a-to-z/jungle-book-the-film/> |
| `depth3-disney-princess-frog-story` | order / easy (2) | Prince Naveen is turned into a frog → Tiana meets the frog prince → Tiana kisses the frog → Tiana becomes a frog too | <https://d23.com/a-to-z/princess-and-the-frog-the-film/> |
| `depth3-disney-pocahontas-story` | order / medium (3) | Pocahontas meets Captain John Smith → Kocoum is killed → Pocahontas begs her father to spare Smith → Smith sails home to England | <https://d23.com/a-to-z/pocahontas-film/> |
| `depth3-disney-hercules-story` | order / medium (3) | Pain and Panic snatch baby Hercules → Hercules grows up on Earth → Hercules learns the truth about his birth → Phil trains Hercules as a hero | <https://d23.com/a-to-z/hercules-film/> |
| `depth3-disney-tarzan-story` | order / medium (3) | Gorillas adopt the orphaned baby → Tarzan defeats the leopard Sabor → Jane’s expedition arrives → Tarzan uncovers Clayton’s plot | <https://d23.com/a-to-z/tarzan-film/> |
| `depth3-disney-animation-2009-2021` | order / medium (4) | The Princess and the Frog → Wreck-It Ralph → Zootopia (Zootropolis) → Encanto | <https://d23.com/a-to-z/princess-and-the-frog-the-film/><br><https://d23.com/a-to-z/wreck-it-ralph-film/><br><https://d23.com/a-to-z/zootopia-film/><br><https://d23.com/a-to-z/encanto-film/> |
| `depth3-disney-animation-1970-1981` | order / medium (4) | The Aristocats → Robin Hood → The Rescuers → The Fox and the Hound | <https://d23.com/a-to-z/aristocats-the-film/><br><https://d23.com/a-to-z/robin-hood-film/><br><https://d23.com/a-to-z/rescuers-the-film/><br><https://d23.com/a-to-z/fox-and-the-hound-the-film/> |
| `depth3-disney-character-debuts` | order / hard (5) | Mickey Mouse → Pluto → Goofy → Donald Duck | <https://d23.com/a-to-z/mickey-mouse/><br><https://d23.com/a-to-z/pluto/><br><https://d23.com/a-to-z/goofy/><br><https://d23.com/a-to-z/donald-duck/> |
| `depth3-disney-classics-release` | order / hard (5) | Dumbo → Bambi → Peter Pan → The Jungle Book | <https://d23.com/a-to-z/dumbo-film/><br><https://d23.com/a-to-z/bambi-film/><br><https://d23.com/a-to-z/peter-pan-film/><br><https://d23.com/a-to-z/jungle-book-the-film/> |
| `depth3-disney-1990s-release` | order / hard (5) | Pocahontas → Hercules → Mulan → Tarzan | <https://d23.com/a-to-z/pocahontas-film/><br><https://d23.com/a-to-z/hercules-film/><br><https://d23.com/a-to-z/mulan-film/><br><https://d23.com/a-to-z/tarzan-film/> |
| `depth3-disney-runtimes` | order / hard (6) | Toy Story → Lilo & Stitch → Up → The Incredibles | <https://d23.com/a-to-z/toy-story-film/><br><https://d23.com/a-to-z/lilo-stitch-film/><br><https://d23.com/a-to-z/up-film/><br><https://d23.com/a-to-z/incredibles-the-film/> |
| `depth3-disney-walt-life` | order / hard (5) | His family moves to Kansas City → He marries Lillian Bounds → He creates Mickey Mouse → Disneyland opens | <https://d23.com/a-to-z/disney-walt/><br><https://d23.com/a-to-z/mickey-mouse/> |

### Superheroes

| id | format / band (grade) | answer | source |
|---|---|---|---|
| `depth3-superheroes-web-shooters` | estimate / easy (1) | 2 web-shooters | <https://www.marvel.com/characters/spider-man-peter-parker/in-comics> |
| `depth3-superheroes-aquaman-seas` | estimate / easy (2) | 7 seas | <https://www.dc.com/characters/aquaman> |
| `depth3-superheroes-civil-war-camps` | estimate / easy (2) | 2 camps | <https://www.marvel.com/movies/captain-america-civil-war> |
| `depth3-superheroes-flash-title-holders` | estimate / easy (2) — as of 2026-12-01 | 3 men | <https://www.dc.com/characters/the-flash> |
| `depth3-superheroes-xmen-first-class` | estimate / easy (2) | 5 teenagers | <https://www.marvel.com/teams-and-groups/x-men/in-comics> |
| `depth3-superheroes-infinity-war-years` | estimate / medium (3) | 10 years | <https://www.marvel.com/movies/avengers-infinity-war> |
| `depth3-superheroes-iron-man-helmet` | estimate / medium (3) | 360 degrees | <https://www.marvel.com/characters/iron-man-tony-stark/in-comics> |
| `depth3-superheroes-avengers-founders` | estimate / medium (3) | 5 heroes | <https://www.marvel.com/teams-and-groups/avengers/in-comics> |
| `depth3-superheroes-eternals-count` | estimate / medium (4) — derived | 10 Eternals | <https://www.marvel.com/movies/eternals> |
| `depth3-superheroes-groot-height` | estimate / medium (4) | 23 feet | <https://www.marvel.com/characters/groot/in-comics> |
| `depth3-superheroes-endgame-film-count` | estimate / hard (5) | 22 films | <https://www.marvel.com/movies/avengers-endgame> |
| `depth3-superheroes-avengers-runtime` | estimate / hard (6) | 143 minutes | <https://www.marvel.com/movies/the-avengers> |
| `depth3-superheroes-spider-man-lift` | estimate / hard (5) | 10 tons | <https://www.marvel.com/characters/spider-man-peter-parker/in-comics> |
| `depth3-superheroes-steve-rogers-weight` | estimate / hard (5) | 98 pounds | <https://www.marvel.com/characters/captain-america-steve-rogers/in-comics> |
| `depth3-superheroes-seven-spheres-years` | estimate / hard (6) | 5,000 years | <https://www.marvel.com/characters/doctor-strange-stephen-strange/in-comics> |
| `depth3-superheroes-spider-man-origin` | order / easy (2) | Peter is bitten by a spider → Peter wins a masked wrestling match → Peter lets a burglar escape → Uncle Ben is killed | <https://www.marvel.com/characters/spider-man-peter-parker/in-comics> |
| `depth3-superheroes-iron-man-film-story` | order / easy (1) | Tony Stark is kidnapped → Tony builds a suit of armour → Tony escapes captivity → Tony uncovers a global plot | <https://www.marvel.com/movies/iron-man> |
| `depth3-superheroes-thor-film-story` | order / easy (2) | Thor is about to be crowned → Frost Giants enter the palace → Thor strikes back with brutality → Odin banishes Thor to Earth | <https://www.marvel.com/movies/thor> |
| `depth3-superheroes-green-lantern-origin` | order / easy (2) | Hal sees his father die in a crash → Hal becomes a test pilot → Hal finds Abin Sur’s crashed spaceship → Abin Sur gives Hal his power ring | <https://www.dc.com/characters/green-lantern> |
| `depth3-superheroes-guardians-film-story` | order / easy (2) | Peter Quill steals an orb → Ronan hunts Quill → Quill teams up with four misfits → Quill learns the orb’s true power | <https://www.marvel.com/movies/guardians-of-the-galaxy> |
| `depth3-superheroes-winter-soldier-story` | order / medium (3) | Steve lives quietly in Washington, D.C. → A S.H.I.E.L.D. colleague is attacked → Steve joins forces with Black Widow → They enlist the Falcon | <https://www.marvel.com/movies/captain-america-the-winter-soldier> |
| `depth3-superheroes-captain-america-films` | order / medium (3) | Captain America: The First Avenger → Captain America: The Winter Soldier → Captain America: Civil War → Captain America: Brave New World | <https://www.marvel.com/movies/captain-america-the-first-avenger><br><https://www.marvel.com/movies/captain-america-the-winter-soldier><br><https://www.marvel.com/movies/captain-america-civil-war><br><https://www.marvel.com/movies/captain-america-brave-new-world> |
| `depth3-superheroes-thor-films` | order / medium (3) | Thor → Thor: The Dark World → Thor: Ragnarok → Thor: Love and Thunder | <https://www.marvel.com/movies/thor><br><https://www.marvel.com/movies/thor-the-dark-world><br><https://www.marvel.com/movies/thor-ragnarok><br><https://www.marvel.com/movies/thor-love-and-thunder> |
| `depth3-superheroes-iron-man-films` | order / medium (4) | Iron Man → Iron Man 2 → Iron Man 3 → Avengers: Endgame | <https://www.marvel.com/movies/iron-man><br><https://www.marvel.com/movies/iron-man-2><br><https://www.marvel.com/movies/iron-man-3><br><https://www.marvel.com/movies/avengers-endgame> |
| `depth3-superheroes-spider-man-films` | order / medium (4) | Captain America: Civil War → Spider-Man: Homecoming → Spider-Man: Far From Home → Spider-Man: No Way Home | <https://www.marvel.com/movies/captain-america-civil-war><br><https://www.marvel.com/movies/spider-man-homecoming><br><https://www.marvel.com/movies/spider-man-far-from-home><br><https://www.marvel.com/movies/spider-man-no-way-home> |
| `depth3-superheroes-2019-2021-releases` | order / hard (5) | Captain Marvel → Black Widow → Shang-Chi and the Legend of the Ten Rings → Eternals | <https://www.marvel.com/movies/captain-marvel><br><https://www.marvel.com/movies/black-widow><br><https://www.marvel.com/movies/shang-chi-and-the-legend-of-the-ten-rings><br><https://www.marvel.com/movies/eternals> |
| `depth3-superheroes-runtimes` | order / hard (6) | Thor: The Dark World → Guardians of the Galaxy → Black Panther → Captain America: Civil War | <https://www.marvel.com/movies/thor-the-dark-world><br><https://www.marvel.com/movies/guardians-of-the-galaxy><br><https://www.marvel.com/movies/black-panther><br><https://www.marvel.com/movies/captain-america-civil-war> |
| `depth3-superheroes-hulk-origin` | order / hard (5) | Rick Jones wanders onto the test site → The gamma bomb explodes → Banner turns into a grey monster → The Hulk’s skin turns green | <https://www.marvel.com/characters/hulk-bruce-banner/in-comics> |
| `depth3-superheroes-avengers-era-releases` | order / hard (5) | The Incredible Hulk → The Avengers → Avengers: Age of Ultron → Avengers: Infinity War | <https://www.marvel.com/movies/the-incredible-hulk><br><https://www.marvel.com/movies/the-avengers><br><https://www.marvel.com/movies/avengers-age-of-ultron><br><https://www.marvel.com/movies/avengers-infinity-war> |
| `depth3-superheroes-runtimes-longest` | order / hard (6) | Avengers: Infinity War → Captain America: The Winter Soldier → Spider-Man: Homecoming → Iron Man | <https://www.marvel.com/movies/avengers-infinity-war><br><https://www.marvel.com/movies/captain-america-the-winter-soldier><br><https://www.marvel.com/movies/spider-man-homecoming><br><https://www.marvel.com/movies/iron-man> |

## Left out

**Dropped because the fact is already asked elsewhere:** hurdles in the 110 m hurdles (sports multiple choice); a second Pixar release order (A Bug’s Life, Cars, Brave, Soul), which shared three films with the entertainment Pixar orders; the order in which Dick Grayson, Jason Todd, Tim Drake and Damian Wayne wore the Robin mask (the superheroes multiple choice on the first Robin uses the same four names); the frog life cycle (science order); the rings on the Olympic flag (true/false), women’s first Games in 1900, the first Winter Games in 1924, players in beach volleyball as an estimate, Michael Phelps’s Beijing golds and Usain Bolt’s world record; Jason Kenny’s gold count (Olympics multiple choice); the Infinity Stones; the Inside Out emotions; Disneyland Paris, Epcot and Magic Kingdom opening years, Fantasia’s year and Disney’s purchase of Pixar; the Incredibles’ three children (already a superheroes estimate); and Dumbo’s running time (true/false). The estimate on Encanto’s chart run does not name the song, because a multiple-choice question asks for “Bruno”.

**Not verifiable from an opened source, so left out:** anything that needed olympics.com or the Olympic Charter (`olympics.com` returned HTTP 503 and `stillmed.olympics.com` did not respond), such as opening-ceremony protocol and the ring colours’ left-to-right order; Paris 2024 medal-table positions for other nations; the FIE piste length and 15-touch bouts (the FIE technical-rules PDFs returned “Not Found”); the BWF and ITTF rulebooks (HTTP 403); a garden-bird nesting sequence (the RSPB pages found gave no stage-by-stage timings) and a hen’s egg incubation time (not sourced in this batch); NOAA pages for the sea otter and the large sharks (404); DC film release years (dc.com’s film pages carry inconsistent `releaseYear` metadata); and Hans’s twelve brothers, Ariel’s sisters and the Toy Story aliens’ eyes (not in the D23 entries opened).

**Rejected on quality grounds:** a sea-turtle order by length and a big-cat weight order (the zoo and NOAA ranges overlap); a giraffe calf-milestone order (two of the four milestones describe the same step); an owl wingspan or weight order (RSPB ranges overlap); and a DC film release order (see above).
