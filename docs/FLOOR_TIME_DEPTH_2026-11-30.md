# Floor Time depth batch — 30 November 2026

This batch adds original opinion debates to Floor Time so that a group can play many more games before matchups recycle. It is content only: no engine, view or game-tile changes. Status: written and tested on a local branch; not merged or deployed.

## Counts

Counts come from the assembled runtime banks (`debateScenarios` in `debate-scenarios.js` and `afterHoursDebates` in `after-hours.js`), as reported by `node scripts/content-inventory.mjs` under `creative.debate`. A matchup is one unordered pair of sides within a scenario; a scenario with *n* sides gives *n(n−1)/2* matchups.

| Edition | Scenarios before | Scenarios after | Matchups before | Matchups after |
|---|---:|---:|---:|---:|
| Family | 100 | **158** | 316 | **385** |
| After Hours (18+) | 62 | **104** | 388 | **436** |

New Family scenarios: 58 (54 two-sided, three with three sides, one with four). New After Hours scenarios: 42 (39 two-sided, three with three sides).

## Where it lives

- `debate-depth-2026-11-30.js` exports `familyDebateDepth` and `adultDebateDepth`.
- `debate-scenarios.js` appends `familyDebateDepth` after the 30 November replay expansion.
- `after-hours.js` appends `adultDebateDepth` after `adultLifeDebates` (one import and one spread line; no other After Hours bank was touched).

Every existing scenario keeps its ID and side positions, so stored room and device history still identifies the same matchups. `test/debate-depth.test.js` locks this with a hash of the first 100 Family and first 62 After Hours scenarios.

## Themes covered

**Family**
- Household habits: milk-first tea, towel washing, washing up as you go, weekend lie-ins, socks in bed, sleeping with the window open, buttering toast.
- Food: scone jam or cream first, chip fork or fingers, cone or tub, crunchy or smooth peanut butter, beans on or beside toast, Yorkshire puddings with every roast, crusts, where a tomato belongs.
- Holidays and celebrations: when decorations go up, Christmas Eve or morning presents, sprouts, real or artificial tree, Pancake Day toppings, giant egg or mini eggs, scary or funny Halloween costumes, packing early or late, sun or snow.
- School and work routines: homework timing, packed lunch or school dinner, uniform, revising alone or together, a four-day week, summer holiday length, early or late hours, tidy desk or organised chaos, which lesson to double.
- Etiquette: thank-you cards, the middle armrest, reclining seats, holding a place in a queue, bringing a gift, doorbell or “outside” message.
- Technology habits: notifications, dark or light mode, browser tabs, how many photos, paper book or e-reader, camera on or off.
- Absurd hypotheticals: superpowers with a catch, a safe time-machine trip, rewind or pause, singing or rhyming for a week, a tail or a third arm, tiny prehistoric pets, strange soft rain, what aliens should watch, a visitor from 1850, Moon or undersea hotel, a one-job robot, ridiculous inventions, an animal assistant.

**After Hours (house rules in `after-hours.js` apply)**
- Shared homes: a non-paying partner moving in, chore rotas, the 2am party next door, an ex still on your streaming login, moving back home.
- Dating: first-date bill, when to text, staying friends with an ex, an old profile photo, pet names in public, the morning after, a snoring partner, a bedroom telly.
- Work: the lunch thief, the leaving collection, sick-day calls, the boss’s friend request, home or office.
- Money and admin: tipping, budgeting style, lending to friends, a surprise bonus, self-assessment timing, the unused gym membership.
- Nights out: pre-drinks, when to go home, the karaoke pick, a Tuesday glass of wine.
- Weddings: child-free invitations, plus-ones, cash or gift list, the first dance, speech length.
- Family as adults: whose Christmas, parents’ tech support, the family group chat, where the in-laws stay, a big birthday.
- Dark humour: the will reading, advice to your younger self, a deal with the devil, explaining an alien abduction to work.

## Editorial checks

- Every existing scenario in both editions was read before writing. The requested pizza versus cheeseburger, McDonald’s versus KFC and closed-door “on/off” debates already exist and are not repeated or reworded. Ideas close to existing ones (cats versus dogs, rounds at the pub, stag destinations, cereal storage, the thermostat, the bill split between friends) were left out.
- Each scenario has sides a speaker could defend persuasively or for laughs; none is an answer key.
- Nothing is labelled trending, viral or popular. Topics are presented simply as debates.
- After Hours scenes contain grown-up life, dark humour and mild innuendo only: no slurs, nothing sexually explicit, no real living people and nothing about victims of real atrocities. All new text passes `textSafetyIssue` (family wording rules for Family scenes).
- British English; premises are 30–120 characters and sides at most 44, matching the existing TV and 320px phone limits.

## Tests

`test/debate-depth.test.js` checks, through the real selectors and banks:

- at least 150 Family and 100 After Hours scenarios (exact counts and matchup totals are pinned);
- unique IDs across both editions, no repeated premise or identical side set across editions, and distinct sides in every new scenario;
- edition separation: new adult IDs start `ah-depth-`, Family IDs never start `ah-`, and draws in each edition stay within it;
- every matchup across both editions has a distinct opaque history ID;
- in both editions, repeated 12-round games visit every matchup once before any recycles.

The existing no-repeat traversal in `test/debate.test.js` is unchanged and still passes with the larger Family bank.
