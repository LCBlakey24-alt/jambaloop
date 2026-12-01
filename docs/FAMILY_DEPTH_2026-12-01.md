# Family depth pack — 1 December 2026

## Scope and status

This authored content batch grows the five Family prompt banks from about 300 to about 400 unique prompts each, and grows the Fill the Blank reply-card pool alongside them. It is on the local branch `work/family-depth` only. It is not merged, pushed or deployed. It adds no game tile, runtime generation, external content service, client endpoint or After Hours content.

The new source is `family-depth-2026-12-01.js`. Each entry has its own stable id (`fd1-pun-001`, `fd1-fill-001`, `fd1-card-001`, `fd1-same-001`, `fd1-bluff-001`, `fd1-top-001` and so on). Replay history still uses `questionHistoryId(text)`, so an entry that has shipped should be retired and replaced under a new id, not reworded in place. The pack is spread into the existing Family assembly in `social-games.js`, `party-games.js`, `same-page.js` and `top-answers.js`, directly after the 30 November replay pack. Each of those files gains one import and one spread line. No earlier entry moves or changes, so every existing history id still applies.

## Before and after

The counts are the unique active text in the assembled runtime banks, measured with `node scripts/content-inventory.mjs` before and after the change. Case, whitespace and punctuation are normalised.

| Game / content unit | Before | Added | After |
|---|---:|---:|---:|
| Punchline Party prompts | 312 | 98 | **410** |
| Fill the Blank prompts | 303 | 101 | **404** |
| Fill the Blank reply cards | 358 | 87 | **445** |
| Same Page prompts | 302 | 102 | **404** |
| Spot the Bluff prompts | 307 | 118 | **425** |
| Top Answers polls | 302 | 100 | **402** |

The After Hours banks are unchanged: Punchline 292, Fill the Blank 279 prompts and 289 cards, Same Page 266, Bluff 300.

There are now 1.10 Fill the Blank reply cards per prompt (445 to 404), against 1.18 before (358 to 303). Each player is dealt six cards from a single shuffled deck. A bigger deck makes it less likely that a familiar card turns up in the same match.

## Themes and editorial approach

The 30 November pack leaned towards objects, community life, fantasy, outdoors, food, games and inventions. This pack deliberately covers themes that were thinner:

- **Punchline Party:** school days, pets, space, sport, holidays, weather with feelings, retold fairy tales, gadgets, jobs, silly what-ifs, British everyday life, food, animals, hobbies and history. The prompts are open and invite a written answer, such as a placard, a review, an announcement or an excuse.
- **Fill the Blank:** school, pets, space and science, sport, weather and the seasonal calendar (snow day, advent, Easter, bonfire night, New Year), fairy tales, errands, family and home, the seaside, and travel and shows. Every setup has exactly one `____` noun-phrase gap, never preceded by `a` or `an`. All 87 new cards are article-led noun phrases of 50 characters or fewer, such as animals with jobs, fairy-tale mishaps, weather and homely objects. That keeps them compatible with old and new setups alike.
- **Same Page:** mostly quick categories with a handful of obvious answers, which a room can actually match on. Examples are a bird of prey, a dinosaur, something you dip in ketchup or a part of a castle. There are also word games ("a word that goes in front of 'ball'", rhymes, opposites) and everyday materials and seasons. No prompt asks for personal disclosure or claims an answer key.
- **Spot the Bluff:** grouped by the hint the bluffer sees, so the bluffer can write something plausible without the prompt. The pack spreads across all 14 hint shapes: object 22, saying 11, food 10, place 10, activity 10, sound 8, reason 8, clothing 8, name/title 7, job 6, creature 6, event 4, everyday life 4 and occasion 4. "An occasion or a moment" (`bad/terrible/worst/awkward time to…`) had no Family prompts before this pack.
- **Top Answers:** opinion polls with four distinct options of 36 characters or fewer. They cover school, pets and animals, space and weather, sport and games, fairy tales and the past, homes and inventions, food and table manners ("How do you eat a boiled egg?"), the seasons and getting about. Popularity comes only from the room. Nothing claims survey figures or a correct answer.

All entries are original. They are written in British English for mixed ages including children, with no real living people. Public-domain fairy-tale characters (Goldilocks, Cinderella, Rapunzel, the Gingerbread Man) appear by name.

## Duplicate review and what was cut

Every candidate was checked against the full Family and After Hours text of the same game. The checks used normalised text and a content-word overlap score, which flags pairs scoring 0.5 or more for an editor to read. Ideas were also compared by hand across games. These candidates were replaced or dropped:

- **Near-rewordings of existing prompts:** a planet named in honour of ____ (the existing space explorers' discovery), a dress code that bans ____ (the existing dress-code exception), a football team's lucky charm (the existing team mascot), a half-time pep talk (the existing pre-match team talk), a cricket match stopped for ____ (the referee stopping play), a science project that created ____ (the existing experiment that produced ____), a canal boat named after ____ (the existing narrowboat name), a vet who had never treated ____ (too close to another new vet prompt), "something you see in the sky during the day" (the existing night-sky prompt), and a snowman late for work (the existing late-for-work reason).
- **Jokes already used:** a shooting star's wish (the existing birthday-candle wish), rain asked to fall more quietly (the existing sun asked to turn down its brightness), a rainbow with no gold at the end (the existing end-of-the-rainbow blank), and a tortoise sprint interview (the existing racing tortoise).
- **Overlaps inside this pack:** the treasure chest full of homework card was rewritten because it echoed the existing treasure chest full of socks. The pancake, airport luggage belt, Pupil of the Week and knight's packed lunch ideas each appeared in two games, so one copy was rewritten. A Bluff prompt about a teddy bear's picnic outfit sat beside a teddy bears' picnic food prompt, so the outfit prompt was rewritten.
- **Dropped outright:** a birthday-weather poll, too close to the existing picnic-weather poll, and a seaside queue Bluff prompt, too close to the existing "something people queue for".
- **Fixed after the hint check:** "an animal that would be good at basketball" fell into the activity hint because of "good at", and was reworded so the bluffer sees "A living creature".

Every bank now exceeds 400 and the quality held up, so the pack did not stop short anywhere. The next additions will be harder to keep distinct in two places. One is Same Page's simple category prompts: many natural categories are already used, and much of the rest are narrow variations, such as more "word that goes before…" prompts. The other is Top Answers' food and day-out polls, where the obvious questions are taken. Future batches should prefer new subject areas over more variations of these.

## Verification

- `test/family-depth.test.js` passes 9 of 9 tests. It checks:
  - every id is stable, unique and well formed, and no new prompt shares a replay-history id with any other prompt;
  - each assembled bank meets its count through the real exports the selectors draw from (410, 404, 445 cards, 404, 425 and 402);
  - every new entry appears exactly once, with no normalised duplicate of older Family text or of any After Hours text;
  - the Family content-safety check passes for every prompt, card and option, and the length limits hold;
  - each Fill the Blank setup has a single four-underscore gap, with no article before it, and still reads correctly once a card is inserted;
  - each Bluff prompt maps to its intended hint, and in a real round the bluffer gets only the hint, informed players get only the prompt, and the TV gets neither;
  - each Top Answers poll has four distinct options and no answer key, and the real chooser can reach it.
- **Real-play walk:** for each of the five modes, a returning device that has already played every older prompt goes through `startParty`. It draws exactly the new prompts, with none repeated, before anything else. Once everything has been seen, the next two draws are the oldest and then the second-oldest prompt played.
- **After Hours separation:** After Hours rooms draw only After Hours prompts, and their hands deal no new Family cards.
- A deliberate fault (an `an ____` setup and a mis-grouped Bluff prompt) made the relevant tests fail. Both faults were removed afterwards.
- The existing `test/family-replay-expansion.test.js` still passes without change.
- The full `npm test` run passes 1,104 of 1,104 tests.

`public/content-updates.js`, `public/content-date.js`, the 30 November inventory JSON, the README and the After Hours and question banks were not edited. This is a creative content batch, not a fact review, so `factsCheckedOn` does not move.

## Remaining review

The automated checks cover structure, uniqueness, privacy and selection. They cannot show that every prompt is funny, that a room will converge on a Same Page answer, or that a Bluff hint gives the bluffer enough to go on. A mixed-age playtest should sample the new Same Page word games, the "occasion or moment" Bluff prompts and the new Fill the Blank pairings with the older reply cards.
