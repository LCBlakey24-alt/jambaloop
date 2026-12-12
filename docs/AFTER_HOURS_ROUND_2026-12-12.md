# After Hours round — 12 December 2026

## Scope and status

The owner asked for more After Hours content at the level of the well-known adult card party games: sharper, cruder, darker and more shocking-funny than the earlier After Hours batches, with more innuendo, gross-out and awkward grown-up humour. The house rules did not change.

This round does two things:

- It adds a new batch to every existing After Hours deck.
- It makes **Don't Look!** the seventh After Hours game, with its own adults-only word list.

Status: on the local branch `claude/after-hours-round`, based on `main` at 68539f7. It has not been pushed, merged or deployed. No real adult group has playtested it, so how funny it is and how it paces are still unproven. Family decks and question banks are unchanged. `factsCheckedOn` is unchanged, because this is a creative batch and not a fact-check.

## Counts (assembled runtime banks)

These come from `node scripts/content-inventory.mjs`. Every row is unique after case, punctuation and spacing are normalised.

| After Hours deck | Before | Added | After | Family (for reference) |
|---|---:|---:|---:|---:|
| Spot the Bluff prompts | 316 | 55 | **371** | 570 |
| Fill the Blank reply cards | 448 | 76 | **524** | 595 |
| Fill the Blank prompts | 313 | 44 | **357** | 404 |
| Same Page prompts | 305 | 38 | **343** | 404 |
| Punchline Party prompts | 324 | 45 | **369** | 410 |
| Fork in the Tracks helpful cards | 272 | 26 | **298** | 300 |
| Fork in the Tracks nuisance cards | 240 | 27 | **267** | 250 |
| Floor Time scenes | 200 | 24 | **224** | 200 |
| Floor Time matchups | 540 | 38 | **578** | 427 |
| Don't Look! words | 0 | 210 | **210** | 600 (14 decks) |

**Measured first:** before writing, each After Hours deck was compared with its Family deck:

| Deck | After Hours as a share of Family |
|---|---:|
| Spot the Bluff | 55% |
| Fill the Blank reply cards | 75% |
| Same Page | 75% |
| Fill the Blank prompts | 77% |
| Punchline Party | 79% |
| Fork in the Tracks | 91–96% |
| Floor Time | 100% |

The batch sizes follow that order. Spot the Bluff and the reply cards got the largest batches, and Floor Time the smallest. Spot the Bluff is now at 65% of its Family deck. The reply cards still outnumber the blanks, and six players get 14 rounds of fresh hands.

## Where it lives

- `after-hours-round-2026-12-12.js` holds the new entries, each with a stable ID: `ahr-punchline-001`, `ahr-blank-001`, `ahr-card-001`, `ahr-samepage-001`, `ahr-bluff-001`, `ahr-fg-001` and `ahr-fb-001`. Floor Time scenes use `ah-round12-…`, keeping the `ah-` prefix that keeps adult history separate from Family history. Each Bluff entry records the answer shape the bluffer is told.
- `after-hours.js` and `fork-after-dark.js` add each deck at the end of its array, so every existing entry keeps its position.
- `dont-look-after-hours.js` holds the Don't Look! After Hours list: 7 decks and 210 words. `dont-look.js` reads it only when `room.afterDark === true`.
- `public/game-config.js`: `afterHoursModes` now includes `dontlook`.
- `public/content-updates.js`: each After Hours edition now shows "updated 12 December 2026", including the new Don't Look! one ("Clues updated…"). Family dates are unchanged.
- `scripts/content-inventory.mjs` now counts the Don't Look! After Hours list.
- `scripts/after-hours-browser.mjs` now checks Don't Look! too.

## Tone brief followed

- **Tone, not text.** The aim was the snap of an adult card game: short, concrete, slightly appalling. Every line is new. Nothing was copied, paraphrased or closely modelled on a card from any commercial game. Each new line was checked against every existing Jambaloop prompt and card, both editions, by exact match and by content-word overlap.
- **Where the edge comes from:**
  - bodies betraying their owners: bowels, bladders, rashes, burps and colonoscopies;
  - death treated breezily: wakes, crematoriums, wills, ashes, undertakers and eulogies;
  - innuendo that stays a double meaning: the least sexy whisper, a nudist beach on a cold day, the sperm bank's rejection letter;
  - grown-up shame: the walk home, the paramedic's discovery, the divorce lawyer reading the group chat;
  - family dysfunction: the in-laws, the unfair will, Nan's new toyboy.
- **British register.** Mild language only, at the level the files already use. Nothing trips the content-safety strong-language list, even in its stricter family mode.
- **Fewer, better lines.** About 25 drafted lines were cut in review because they were weak, too close to an existing prompt, or borderline (see below). They were cut, not padded out.

### Representative examples

- **Punchline Party:**
  - "Your liver has filed for divorce. Write its statement to the court."
  - "The sperm bank has turned down your donation. What does the rejection letter say?"
  - "Write the minutes of the residents’ meeting about the mystery poo on the bowling green."
- **Fill the Blank:**
  - "The coroner’s report listed the cause of death as ____."
  - "The plumber pulled ____ out of the U-bend and refused to make eye contact."
  - Cards: "a colonoscopy with a live audience", "a corpse with better skin than me", "a meal deal eaten in a lay-by in tears".
- **Same Page:**
  - "Name a bodily noise people blame on the dog."
  - "Name something people fake."
  - "Name something you would want deleted from your phone before you die."
- **Spot the Bluff:**
  - "What would you shout if you woke up in a morgue?" (hint: something somebody might say)
  - "Name a creature you would not want to find in your pants." (hint: a living creature)
- **Floor Time:**
  - "Someone has silently let one go in a crowded lift. What is the right response?"
  - "Your parents left everything to the sibling who never visited. What now?"
- **Fork in the Tracks:**
  - Helpful: "the taxi driver who did not charge you for the sick"
  - Nuisance: "a hotel guest who leaves a floater in the pool", "Henry the Eighth planning wedding number seven"
- **Don't Look!:**
  - Words: "Beer goggles", "Deathbed confession", "Projectile vomit"
  - Mimes: "Doing the walk of shame", "Faking a sneeze to cover a fart"

## How the house rules were applied

**In:**

- grown-up life and dark humour;
- innuendo and double meanings;
- crude and gross-out humour, bodily functions;
- bad decisions, hangovers and dating disasters;
- office misery and family dysfunction;
- morbid jokes about death and the human condition.

**Deliberately avoided:**

- **Anything sexually explicit.** No acts, no anatomy, no sex work, and no "safeword", "the talk" or sexual-health-clinic set-ups. Innuendo is left as innuendo: the player supplies the dirty reading, the card never states it. Fork cards stay entirely non-sexual, as that deck always has.
- **Minors in any adult context.** A draft "Dad’s idea of ‘the talk’" blank was cut, because the talk is given to a child. Toddlers and babies appear only in non-adult jokes, such as "a toddler holding the only copy of your house keys".
- **Real atrocities, tragedies and disasters, and their victims.** A draft "Vlad the Impaler opening a kebab shop" card was cut, because the joke rested on the method of real killings. "Rasputin refusing to leave the after-party" was cut because the gag alludes to a real murder; a fictional villain (Mr Hyde) replaced it. Historical villains appear only as the butt of the joke, never their victims.
- **Real living people.** No celebrities, politicians or named public figures. The only named people are long-dead historical figures and public-domain fiction (Henry the Eighth, Ivan the Terrible, Mr Hyde, Ebenezer Scrooge), plus a generic "Dave".
- **Punching down.** "A grandad who has stopped pretending to hear anyone" was cut because it could read as a joke about hearing loss. "An ex who now teaches tantric yoga" was cut because it leans on a religious tradition and a sexual reading at once. "A smug man who has given up drinking" was cut because it could read as mocking recovery. "Muffin top" and "Stretch marks" were dropped from Don't Look! as body-shaming risks. Nationality jokes, such as a "most British way to die" prompt, were also cut.
- **Self-harm, suicide, hate and slurs.** None. A mechanical backstop in the new test rejects a list of out-of-bounds words in every new line, including Don't Look! words.
- **Brands.** No brand names. Reply cards carry no capitalised word after the first, apart from "I".

## How each game's mechanic shaped the writing

- **Punchline Party:** open set-ups that personify a body part or institution, or ask for a document ("Write the…"), leaving room for many different jokes.
- **Fill the Blank:** one `____` gap that never follows an article or possessive and is never followed by "is/are/was/were/has/have", so any reply card fits grammatically. Reply cards are short noun phrases (a/an/the, 60 characters or fewer) that work in many blanks, such as "a bin bag full of evidence" or "the last of my dignity".
- **Same Page:** every prompt has two or three obvious answers that a room can match on: fart or burp; colonoscopy or root canal; knees or back.
- **Spot the Bluff:** each prompt's wording was checked against `bluffHint`, so the bluffer's category hint (13 shapes, all used) fits what everyone else is writing. The test pins each recorded hint.
- **Fork in the Tracks:** each card is a comma-free noun phrase that reads in "If the trolley takes Track A, it will hit [card], [card], and [card]." Helpful cards make the Driver wince at hitting them. Nuisance cards are people who had it coming, or long-dead or fictional villains.
- **Floor Time:** each scene has two or three genuinely arguable sides (17 two-sided and 7 three-sided, 38 matchups), with no answer key and sides of 44 characters or fewer.

## Don't Look! as the seventh After Hours game

**Why Don't Look!.** Its words are the whole of its content, and the engine already draws from one deck object. The change is three lines in `nextWord`:

- choose the edition's decks;
- in After Hours, have Actions only draw from the After Hours "Act it out" deck;
- refill unseen words from that edition alone.

Top Answers and Sketch Sprint were not taken this time. Both have extra coupled structures to keep in step with a second deck: Sketch Sprint's accepted guesses and aliases, and Top Answers' answer groups. That makes them larger changes than one clean, low-risk addition.

**The list.** 210 words across 7 decks:

| Deck | Words |
|---|---:|
| Act it out (every entry a silent mime starting with an -ing verb) | 42 |
| Night out | 28 |
| Grown-up life | 28 |
| Dating and romance | 28 |
| Bodily functions | 28 |
| Office misery | 28 |
| Dark side | 28 |

Every word is at most 32 characters, so it fits the TV card and a 320px phone. No word shares its wording with a Family word, because history keys are `look:<word>`.

**The After Hours contract is unchanged:**

- **Off by default.** `afterDark` defaults to false.
- **On only when the host turns it on.** The server already accepts `afterDark` for any mode in `afterHoursModes` and rejects it for every other mode. The group and entrant 18+ declarations apply as for the other six games.
- **Labelled 18+.** The lobby shows "After Hours · adults only (18+)"; during play, the TV shows its AFTER HOURS 18+ corner badge and phones show their tag. All of these are generic in `public/app.js` and `public/game-views.js`.
- **Never mixed with Family.** A room draws only from its own edition, in every round.
- **Picked up by the "After Hours for the night" switch,** through `withAfterHoursNight`, which reads `afterHoursModes`.
- **The word stays private.** It is still never sent to the guesser's phone.

## Tests

**New: `test/after-hours-round-2026-12-12.test.js` (11 tests).** It checks:

- pack sizes, stable IDs, add-to-the-end positions and minimum counts for every deck;
- no repeats across the adult banks, and no crossing into Family;
- content-word near-duplicate checks against both editions, plus the 9 December reply-card rule and Fork's own near-duplicate rule;
- content safety in both modes, the house-rules backstop and TV and phone lengths;
- each game's shapes: blank grammar, card shape and capitals, Same Page form, Bluff hints and Fork sentences;
- Floor Time shapes and position;
- real draws:
  - party rounds reach every new prompt and card in After Hours and none in Family;
  - Fork deals the new helpful cards to a returning After Hours room first and never to Family;
  - Floor Time serves the new scenes to returning rooms first and never to Family;
- the Don't Look! list's shape;
- a full Don't Look! game in each edition: only After Hours words when switched on (Actions only stays in the mime deck), only Family words otherwise (including an unset flag), and never on the guesser's phone;
- the fact-check date is unchanged.

**Existing tests updated.** Pins moved, and no check was loosened:

- `test/debate-depth.test.js`: After Hours scenes 200 → 224, matchups 540 → 578, history IDs 427 + 540 → 427 + 578.
- `test/after-hours-depth-2.test.js`: the 1 December pack's "appended at the end" check now pins its fixed position (punchline 292, blanks 279, Same Page 266, Bluff 300), because this round follows it. Matchup capacity is now 578.
- `test/fork-depth-2026-12-09.test.js` and `test/party-depth-2026-12-01.test.js`: their "returning room draws the new pack first" checks now mark every card or scene outside their own pack as seen. Before, they marked only the cards before it, and later packs come after it.
- `test/content-updates.test.js`: After Hours dates moved to 12 December 2026, plus a Don't Look! After Hours label.
- `test/fork-game-integration.test.js`: the `afterHoursModes` list now includes `dontlook`.

**Results**

- `npm test`: 1746 of 1746 passed (1618 top-level, 20 suites).
- The `content-safety.js` checks pass for every new line, in both family and adult modes.
- Browser, on a local server (port 32210):
  - `scripts/after-hours-browser.mjs` passed for all seven After Hours games. Each showed the TV badge and phone tags without covering anything, and family rooms showed no 18+ labels.
  - `scripts/after-hours-night-browser.mjs` passed.
  - A one-off Don't Look! check confirmed the lobby 18+ label on the TV and a 320px phone. During a live turn, the TV badge and phone tags were present, the TV showed an After Hours word ("Drinking game", Night out), and the guesser's phone did not show it. A family room showed a Family word and no labels.

## Not done, and follow-ups

- **CLAUDE.md** still names six After Hours games in its 27 November paragraph. It should add "and Don't Look! from 12 December 2026". This branch leaves CLAUDE.md for the owner to change.
- **No voice recordings.** After Hours prompts are not recorded, and Don't Look! words are never read aloud.
- **Playtest.** An adult group should play a full night before release, to check which lines land, which fall flat, and whether 210 Don't Look! words last long enough. A full game uses roughly 60–100 words. Unseen words are drawn first, then the list recycles.
