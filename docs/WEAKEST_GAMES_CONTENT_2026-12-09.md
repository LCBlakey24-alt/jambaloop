# Weakest games by content, 9 December 2026

Branch `work/weakest-content`, based on `claude/marvel-race-continuation-ejnw29` at `525e2a7`. This is a content batch: six data packs, their registrations, their tests and this record. No game rules or views were changed. Nothing here is pushed, merged or deployed.

`factsCheckedOn` in `public/content-date.js` stays at **2026-11-27**. The two factual packs below are bounded reviews, not a full-library fact check, and each new test asserts the date has not moved.

## How the games were measured

Every bank was counted through the game's own selector (`makeQuestions`, `makeSoCloseQuestions`, the deck exports and `scripts/content-inventory.mjs`), split by every setting a host can choose, then divided by what one game uses. The measure that matters is **full games before a group must see something again in the thinnest setting it can pick**.

All figures in this section are from before this batch.

### Games with a content bank

| Game (mode id) | Bank and split | Used per game | Thinnest setting, and games before a repeat |
|---|---|---|---|
| Classic Quiz, Dice Rally, Team Showdown, Knockout (`classic`, `dice`, `showdown`, `knockout`) | Shared trivia: 2,858 multiple choice (612 easy / 1,242 medium / 1,006 hard), 805 true or false, 510 estimates, 514 put-in-order. **"Family mix · ages 8+": 32 questions. "Challenge mix": 28 questions.** | 5, 10 or 15 questions (Knockout 60 across six levels) | **Family mix: 2 games of 15. Challenge mix: 1 game of 15.** The mixes ignore topic and format, and a queued Classic Quiz in Game Night defaults to the Family mix. |
| Spin the Wheel, Board Race (`wheel`, `board`) | Shared trivia, standard mix only | 5 to 15; Board Race 12 to 120 | Mixed topics are deep. One topic, estimates or put-in-order only: 30 per topic, 10 per band. |
| Quiz Race (`quizrace`) | Per topic about 30 to 45 easy, 32 to 122 medium, 30 to 81 hard; mixed 639 / 1,245 / 1,033 | One race | Single topic on Easy: about 30 questions. |
| Hot Potato, Catch Up, Spotlight Wheel (`potato`, `catchup`, `spotlight`) | Mixed-topic multiple choice from shared trivia | One question per pass or turn | Deep: thousands of rows. |
| Grid Gambit (`gridgambit`) | 2,934 levelled questions | 36 a board (6 topics by 6 levels) | Thinnest cells hold 5 rows (level 1 or level 6 in one topic). |
| So Close, Way Off (`soclose`, `wayoff`) | 594 estimates (173 easy / 196 medium / 225 hard); 30 to 43 per topic | 5 on one topic, up to 15 mixed; Way Off always 5 | **One topic on Easy: 10 questions, so 2 games.** Every topic was at 10 or 11 Easy. |
| More or Less (`moreless`) | 308 comparisons (102 / 103 / 103) | 3, 5, 7 or 10 | Easy quick start: 10 ten-round games. |
| Rare Find (`rare`) | Room sets 200 (70 / 64 / 66); research panel 77 (40 / 25 / 12) | 3, 5 or 7 | Panel on Hard: 12 categories, under 2 seven-round games. |
| Top Answers (`topanswers`) | 402 Family boards; no After Hours | 3, 5 or 7 | 57 seven-round games. |
| Brain Ladder (`brain`) | 360 calculated puzzles from 20 templates, 36 per level | 5, 7 or 10 levels | Numbers change every time, but only 20 kinds of puzzle exist. |
| Punchline Party (`punchline`) | 410 Family, 324 After Hours | 3, 5 or 7 | After Hours: 46 seven-round games. |
| Fill the Blank (`cards`) | Prompts 404 Family, 313 After Hours. **Reply cards 445 Family, 327 After Hours.** | One prompt a round, but **six reply cards to every player every round** | Six players, five rounds: 180 deals a game. The Family deck covers 2.5 games and the After Hours deck 1.8 before hands are mostly cards already seen. |
| Same Page (`samepage`) | 404 Family, 305 After Hours | 3, 5 or 7 | After Hours: 43 games. |
| Spot the Bluff (`bluff`) | 570 Family, 316 After Hours | 3, 5 or 7 | After Hours: 45 games. |
| Fork in the Tracks (`tracks`) | **Helpful cards 200, nuisance cards 200, in each edition** | **12 helpful and 6 nuisance cards a round** | **Helpful deck: 16 rounds, about 3 five-round games, in both editions.** |
| Floor Time (`debate`) | 200 scenes (427 pairings) Family; 200 scenes (540 pairings) After Hours | One debate per seat, 4 to 12 a game | 16 twelve-seat games. |
| Don't Look! (`dontlook`) | 516 words in 14 decks. **The silent actions round draws on 5 decks: 188 words.** | 6 or 12 sixty-second turns; a third of them are actions-only | The actions round, at 8 to 10 words a turn: about 5 long games. |
| Sketch Sprint (`sketch`) | 452 prompts: Easy 167; **Medium 104, of which 24 hand-written; Hard 181, of which 21 hand-written** | 3, 5 or 7 | Counts look fine, but 77% of Medium and 88% of Hard were the same "animal doing something" pattern from 20 animals and 12 actions. |

### Games with no content bank

| Game | Why there is nothing to deepen |
|---|---|
| Bank (`bank`) | Card-only game: a deck, predictions and Jokers. No questions. |
| Relic Riot (`relicriot`) | Card-table game; its deck is the game. |
| Colour Circuit (`colourcircuit`) | Card-table game; its deck is the game. |
| Shade (`shade`) | A 480-square colour board with spoken clues. |
| Bloodmoon (`bloodmoon`) | Roles, plus 36 generated warm-up puzzles. |
| Marble Race (standalone) | A watch-only race. No text content. |

### Ranking before this batch, weakest first

1. **Quiz Family and Challenge mixes** (32 and 28 questions).
2. **Fork in the Tracks helpful deck** (16 rounds in each edition).
3. **Sketch Sprint Medium and Hard** (45 hand-written prompts between them).
4. **Don't Look! actions round** (188 words).
5. **Single-topic factual settings**: So Close and Way Off on one topic and one band (10), estimates and put-in-order on one topic (30), true or false on one topic (about 45), Knockout on one topic at levels 1 and 6.
6. **Fill the Blank reply cards** (dealt six at a time; see above).
7. Rare Find research panel on Hard (12).
8. Brain Ladder (20 templates).
9. Six everyday multiple-choice topics at 95 to 115 (geography, music, books, animals, science, sports) and eight specialist packs at 110 to 118.
10. Floor Time, More or Less.
11. Strongest: Spot the Bluff, Punchline Party, Same Page, Top Answers and every mixed-topic quiz.

## What was added

| Bank | Before | After |
|---|---|---|
| Quiz "Family mix · ages 8+" | 32 | **98** |
| Quiz "Challenge mix" | 28 | **65** |
| Fork in the Tracks, Family helpful / nuisance | 200 / 200 | **300 / 250** |
| Fork in the Tracks, After Hours helpful / nuisance | 200 / 200 | **272 / 240** |
| Sketch Sprint Medium (hand-written) | 104 (24) | **168 (88)** |
| Sketch Sprint Hard (hand-written) | 181 (21) | **241 (81)** |
| Sketch Sprint, all prompts | 452 | **576** |
| Don't Look! words the actions round can use | 188 | **240** |
| Don't Look! words, all decks | 516 | **568** |
| So Close dedicated measurements | 84 | **98** |
| So Close Easy on one topic: space / animals / geography | 10 / 10 / 11 | **15 / 13 / 14** |
| Fill the Blank reply cards, Family | 445 | **595** |
| Fill the Blank reply cards, After Hours | 327 | **416** |

### 1. Quiz Family and Challenge mixes (`verified-mix-depth-2026-12-09.js`)

103 source-checked multiple-choice questions: 66 for the Family mix (levels 1 to 3) and 37 for the Challenge mix (levels 4 and 5). A group can now play six Family games or four Challenge games of 15 without a repeat; a test deals them. New Challenge rows stay off level 6 so Board Race's level-6 pools keep their cap.

Each row records its source page, an evidence line, a scope note and `verifiedOn: '2026-12-09'`, and the fact-check ledger lists the pack. Every source was fetched on 9 December 2026:

- **Space:** NASA Space Place (Moon, Jupiter, Saturn, Mars, Sun, seasons); NASA Science (Earth, Venus, Mercury, Pluto, Ganymede, Voyager 1); NASA's International Space Station facts.
- **Animals and nature:** Natural History Museum Dino Directory (Tyrannosaurus, Diplodocus, Triceratops, Stegosaurus, Archaeopteryx); Woodland Trust (hedgehog, red squirrel, badger, English oak, horse chestnut); RSPB (robin, puffin, barn owl).
- **History and places:** English Heritage (Hadrian's Wall, Stonehenge); London Fire Brigade (Great Fire of London); Lake District National Park; National Parks UK.
- **Art, books and music:** National Gallery (Sunflowers, The Hay Wain, The Fighting Temeraire, The Ambassadors); V&A (Beatrix Potter); Shakespeare Birthplace Trust; Philharmonia instrument guides.
- **Science, food, games and sport:** NHS 5 A Day; BIPM SI base units; Royal Society history; The Strong National Museum of Play (Rubik's Cube, LEGO); World Athletics (marathon).

Facts whose source page could not be fetched (WWF, Kew, Nobel Prize, British Museum, Royal Society of Chemistry, Britannica, Historic Royal Palaces) were left out, not written from memory. Nine draft rows were dropped or replaced because they repeated a prompt or fact already in the library.

### 2. Fork in the Tracks (`fork-depth-2026-12-09.js`)

262 new cards: Family 100 helpful and 50 nuisance, After Hours 72 helpful and 40 nuisance. The helpful decks now last 25 rounds (Family) and 22 rounds (After Hours), so five and four five-round games. The After Hours cards follow the house rules at the top of `fork-after-dark.js`. A test rejects any new card that shares half its words with another card, and a returning room is dealt every new helpful card before it sees an old one again.

### 3. Sketch Sprint (`sketch-depth-2026-12-09.js`)

124 hand-written prompts, appended after every earlier prompt so no id or position moves.

- **Medium, 64 objects** that need a detail or two to read: grandfather clock, zebra crossing, Venus flytrap, suit of armour, disco ball.
- **Hard, 60 scenes** in three new hint categories: Sayings (19, such as "the elephant in the room"), Games & stunts (28, such as "three-legged race") and Stories & wonders (13, such as "the tortoise and the hare").

Hand-written prompts are now 52% of Medium (was 23%) and 34% of Hard (was 12%). Each prompt lists the spellings a guesser might type. No accepted guess belongs to two drawings, and 17 aliases that only repeated the answer after normalising were removed before commit.

### 4. Don't Look! (`dont-look-depth-2026-12-09.js`)

52 words for the four decks the silent round uses: Act it out +16, Animals +12, Jobs +12, Sport and games +12. Five draft words were replaced because they would look the same when mimed as a card already in the game (for example Horse beside "Riding a horse", and Duck beside "Feeding the ducks"), and two replacement candidates were dropped because the word already existed (Tortoise, Blowing up a balloon). A test now blocks that kind of pair. The actions round now lasts about six or seven long games, up from five.

### 5. So Close and Way Off (`so-close-depth-2026-12-09.js`)

14 measurements: 11 Easy and 3 Medium, for space, animals and geography. This is a small start on the widest thin spot, not a fix for it. Each row has its source, an evidence line and a scope note, and keeps the bank's conservative `status: 'sourced'` because one page was read per fact. Sources, all fetched on 9 December 2026:

- **Space:** NASA Science Earth facts (one moon, third planet, 365.25 days), Jupiter moons (Galileo's four in 1610), Venus and Mercury facts (the two planets with no moon).
- **Animals:** Natural History Museum (octopus arms; Dino Directory lengths for Tyrannosaurus and Diplodocus and the three horns of Triceratops); National Geographic (Bactrian camel humps).
- **Geography:** National Parks UK (ten in England, two in Scotland; both prompts name 2026); NOAA Ocean Service (five named oceans); Lake District National Park (one official lake of 16 bodies of water).

### 6. Fill the Blank reply cards (`reply-cards-depth-2026-12-09.js`)

239 cards: 150 Family and 89 After Hours. The Family deck leaned on "an animal with a thing", so a third of the new Family cards are moments, people and places ("a mum who has counted to two and a half"). The After Hours cards follow the house rules at the top of `after-hours.js`: grown-up life, dark humour and mild innuendo, with no slurs, nothing sexually explicit, no real people, no brand names and no joke aimed at a group. Tests confirm that neither deck ever receives the other's cards in a real deal. At six players and five rounds the Family deck now covers 3.3 games of fresh hands (was 2.5) and the After Hours deck 2.3 (was 1.8).

## Quality problems in existing content

A mechanical scan of 27,879 served texts (prompts, options, cards, words) looked for doubled words, spacing slips, doubled punctuation and common misspellings. It found **no real typos**: every hit was a real title ("Naatu Naatu", "Please Please Me") or a deliberate misspelling used as a wrong answer.

**No existing content was changed in this batch.** The problems below are real, but every row involved is pinned by a dated pack test or registered by prompt in the 1 December time-sensitive re-check, so removing or rewording one is a job for the next full fact check, not a side effect of a depth batch.

| Problem | Where | Why it matters |
|---|---|---|
| Same fact asked twice in one topic's estimates: "How many states make up the United States of America?" and "How many US states are there?" | `so-close-bank.js` and `extra-questions.js` | Both can be dealt in the same five-question So Close game on geography. |
| Same fact twice: the 54 stickers on a Rubik's Cube | `so-close-bank.js` (Wikipedia source) and `extra-questions.js` | Same, on the games topic. So Close only removes repeated prompts, not repeated facts. |
| Same fact in two topics: the film behind "Naatu Naatu" | news and entertainment multiple choice | Both can appear in one mixed quiz. |
| "What is the atomic number of gold?" has an empty unit | `extra-questions.js` | The ruler caption falls back to "NUMBER". Cosmetic. |
| Reply cards that are near-copies: "a goldfish in a miniature submarine" and "a goldfish in a tiny submarine"; two biscuit-tin maps; two chairs reserved for imaginary guests; three choirs of frogs | Family reply deck, earlier packs | Two can land in one hand. |
| Later Family Fork helpful cards read flat ("a van of ramp sections for the new community stage") | 1 December Fork pack | Earlier Fork text is pinned byte for byte by hash. |
| `docs/THIN_GAMES_CONTENT_2026-12-06.md` gives Rare Find room sets as 114; the live count is 200 | That document | A later pack raised it; the record was not updated. |

## Still thin, and why

- **So Close and Way Off on one topic and one band.** 23 of 26 topics still have 10 or 11 Easy estimates, and the three touched here have 13 to 15. Each new row needs its own fetched source, so a proper fix is a sourced pack of about 130 Easy facts (five per topic).
- **Estimates and put-in-order on one topic (30 each), true or false on one topic (about 45), Knockout on one topic at levels 1 and 6.** Same reason: each needs sourced facts, topic by topic. Mixed-topic play is deep.
- **Quiz Family mix by subject.** The 66 new rows follow the sources that could be fetched, so the mix is strong on space, animals, nature, art and history and still light on language, maths, technology and general knowledge.
- **Rare Find research panel on Hard (12).** Bounded by the published category norms it draws on; it cannot be written by hand.
- **Brain Ladder (20 templates).** New puzzle kinds are generator code, not data, so they were out of scope for a content-only batch.
- **Sketch Sprint Hard** is still 66% animal combinations. They are fine prompts; the share is the issue.
- **Six everyday multiple-choice topics at 95 to 115** and the eight specialist packs. Above the 100 test floor except where already recorded; below the 200 aim.
- **Not playtested.** Every new card, drawing and word was checked by tests and by reading, not by a real group.

## Tests

New files, each with a floor so the bank cannot shrink: `test/mix-depth-2026-12-09.test.js`, `test/fork-depth-2026-12-09.test.js`, `test/sketch-depth-2026-12-09.test.js`, `test/dont-look-depth-2026-12-09.test.js`, `test/so-close-depth-2026-12-09.test.js`, `test/reply-cards-depth-2026-12-09.test.js`.

One earlier test was widened, not weakened: `test/party-depth-2026-12-01.test.js` checked that the Fork decks were exactly 200 and assumed its cards were the newest. It now checks the first 200 are unchanged and marks the later cards as already used.

Full `npm test` on the final tree: 1,613 tests, 1,613 passed, 0 failed (9 December 2026).

## Status

- **Reviewed:** all 30 modes and Marble Race, measured as above.
- **Built:** six content packs, 794 new items (103 quiz questions, 262 Fork cards, 124 drawings, 52 charades words, 14 estimates, 239 reply cards).
- **Tested:** automated tests only.
- **Merged:** no. **Deployed:** no.
