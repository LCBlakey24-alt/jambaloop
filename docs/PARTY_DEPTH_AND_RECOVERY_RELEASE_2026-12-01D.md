# Party depth and private-action recovery — 1 December 2026, batch D

This batch adds **187 original authored items** to the smaller Floor Time and
Fork in the Tracks banks, and fixes an encrypted recovery-cache defect affecting
Bloodmoon's private night actions. It continues the existing games and room
architecture. CI, merge and the live deployment are separate release milestones;
the associated pull request records their exact commit and deployment evidence.

## Baseline checked before editing

The checkout and live build both matched `81d0c5b8aa8baad303d885cf082b6110f508c694`
(PR #201). PRs #200 and #201 were already merged. A fresh Node 22 `npm ci` and
`npm test` passed **1,212 tests**, with no failures or skips.

The first two priorities in the handoff were already complete and remain so:

| Real Sports selector | Easy | Medium | Hard | Required floor |
| --- | ---: | ---: | ---: | ---: |
| Multiple choice | 36 | 42 | 37 | 30 |
| True or false | 19 | 23 | 18 | 15 |

These are measured with `settingsOptions({mode:'classic',category:'sports',format,
questionDifficulty,difficulty:'standard'})`, not raw source-row counts.
The assembled Depth 4 library still has **206 verified records and zero
Wikipedia-only records**. The 94-record primary-source follow-up is documented
in [the previous review](DEPTH4_PRIMARY_SOURCES_2026-12-01.md); this batch does not
claim to have repeated that fact review or added factual questions.

## Authored content added

| Bank | Before | Added | After |
| --- | ---: | ---: | ---: |
| Floor Time — Family scenes | 158 | 42 | 200 |
| Floor Time — After Hours scenes | 156 | 44 | 200 |
| Fork — Family helpful cards | 191 | 9 | 200 |
| Fork — Family nuisance cards | 161 | 39 | 200 |
| Fork — After Hours helpful cards | 190 | 10 | 200 |
| Fork — After Hours nuisance cards | 157 | 43 | 200 |

That is **90 Family items and 97 After Hours items**. Fork now has **400 cards in
each edition**, split evenly between helpful and nuisance cards. Floor Time has
**200 independently authored scenes in each edition**. Its 427 Family and 540
After Hours possible matchups include combinations within earlier multi-choice
scenes; they are not additional authored questions. Each of this batch's new
scenes has exactly two sides and therefore adds one matchup.

Family additions include paper-aeroplane accuracy versus distance, brownie edges
versus the middle, a charging robot having a meal versus a nap, and responsibility
for a cartoon shadow's rude wave. After Hours additions include wedding seating,
workplace email etiquette, everyday adult decisions and fictional bureaucracy.
These are opinion or imaginary prompts with no factual answer key or claim of
being a current trend.

Both authors searched the assembled banks and wider creative content, then
cross-reviewed the other edition. Exact normalisation checks were supplemented
by editorial comparisons of the underlying joke or debate. Rejected candidates
included repeated appliance/application, calculator/shrug, performance-to-unlock,
ghost-rent and office-plant ideas. Replacements retain the counts above. Final
limits are 120 characters per premise, 44 per side and 64 per new Fork card.

The new packs are additive server modules:

- `family-party-depth-2026-12-01.js`
- `after-hours-depth-2026-12-01d.js`

New tests hash the complete earlier prefixes of all six banks, preserving every
existing text, ID and choice position. Returning-player tests exhaust the old
debate history and prove that every new scene is drawn before old matchups
recycle. Real Fork deals check that the additions reach their correct hands,
while the TV, driver and rival team still receive no unplayed private cards.
Existing whole-bank duplicate, sentence-shape, edition-separation and no-repeat
tests remain in force.

The two affected games now show their appropriate **1 December 2026** content
update labels. The global `factsCheckedOn` stays **27 November 2026**. This partial
creative-content release is not a full-library fact-check.

After Hours remains a separate, explicitly enabled 18+ edition. New cards and
scenes follow its existing house rules and never enter the Family selectors.

## Recovery defect and fix

Bloodmoon deliberately sends some feedback only to the authorised phone or
vampire team. These private-only actions do not change the neutral public room
revision. The encrypted TV recovery cache previously used that revision as its
sole change detector, so it could return an unchanged copy after an accepted
Night Cipher answer or a revised vampire target. An orderly shutdown could
likewise hand the TV the earlier target.

Both cases were reproduced by failing real-server tests before the fix:

- A conditional `/keep` incorrectly returned `204` after a private answer lock.
- The final shutdown copy contained the vampire's superseded target.

Private feedback now invalidates the sealed cache. Encrypted copies have their
own monotonically increasing numeric revision, retained inside the seal across
restores. The public room revision and neutral broadcasts keep their existing
privacy behaviour. Legacy copies without this counter still restore normally.

Independent review also checked the whole-room content-safety reset. Its allowlist
now preserves the new counter so that the TV accepts the cleaned Family lobby
and rejects any delayed earlier copy. A regression failed before that addition.
This is protection against a regression from the new sequence, not a separate
claim of an old production defect.

No new production timers, scoring rules, persistent services or private-state
fields were added to neutral snapshots. The existing sealed-room architecture
and production seal key are unchanged. Only fixture keys were used for tests.

## Later-phase verification

`test/room-handover-later-phases.test.js` adds eight checks:

| Scenario | What is proved |
| --- | --- |
| Bloodmoon Night Cipher | The accepted private lock survives restart; a retry is refused; neutral state and streams do not expose the action |
| Revised vampire target | The final shutdown copy keeps the latest choice; only authorised vampire phones receive it after restore |
| Fork placement reveal | The timer advances without polling, keeps hands private and starts the next choice deadline; legacy copies work |
| Spot the Bluff count | The hidden prompt and role stay hidden until automatic unmask; scoring happens once |
| So Close reveal | Answer and scores arrive as separate timed stream stages after restart |
| Way Off reveal | The same staged privacy and scoring guarantees survive restore |
| Floor Time | A paused second speech remains paused; resuming works; a partial private ballot closes at its restored deadline |
| Content-safety reset | The new cleaned copy has a later sequence; the actual TV keeper rejects an older delayed private copy |

The phase fixtures reach their states through real HTTP actions, then shorten
only remaining presentation delays using their own test seal. Replacement
processes and live streams exercise the actual restore and timer rearming paths.
The focused recovery/privacy run passed **66 tests**, with no failures or skips.

Browser recovery tests now inspect fixture-decrypted state in the test process
to prove the TV has the required answer or Bank turn. They do not equate the
public gameplay revision with the independent copy revision, and never send a
key or decrypted room to browser pages.

`scripts/party-reconnect-browser.mjs` adds real controller checks for both
editions of Floor Time and Fork. It reloads the TV, freezes an offline phone,
moves the game on, and proves that the original phone seat catches up. It checks
private ballot/card retention, zero points for a tied debate, no stale previous
ballot controls, and no repeated Fork score. It covers both TV sizes, 320×568
portrait phones and 568×320 landscape phones with reduced motion. It is included
in the existing multiplayer browser CI job.

The existing full Floor Time match, Fork layouts, After Hours labelling, room and
Bank restart scripts are also run. The broader screen gates cover the registered
games at 1280×720 and 1920×1080, short-phone answer controls, and the generic
question/reveal/results driver. The TV matrix is a start-screen check; it is not
proof of every later phase of every game. The tied Knockout driver may remain
mid-game, so its capture alone is not a completed Knockout match.

## Release gates and remaining real-device work

A fresh Node 22 `npm ci` and full `npm test` after the code changes passed
**1,228 tests**, with **zero failures, cancellations or skips**. The focused
content/integration run passed 37 tests. All nine listed browser scripts passed
locally: room restore, Bank restore, Floor Time, Fork, party reconnect, After Hours,
phase screens, all-mode TV screens and short-phone controls. The broader captures
include 60 TV start screens, 30 phone starts and 36 short-phone answer scenarios.
The generic driver finished Classic, Showdown, So Close and Way Off; its tied
Knockout room remained at a question, as qualified above.

GitHub CI must also pass on the exact published head. The pull request records
that outcome, the merge, manual deployment of the existing Render service if no
matching automatic deploy starts, and the verified live build SHA. A merge/deploy
can briefly reconnect rooms; warn before release.

The inventory is reproducible with `node scripts/content-inventory.mjs`; the
after-count snapshot is [CONTENT_INVENTORY_2026-12-01D.json](CONTENT_INVENTORY_2026-12-01D.json).

Still required from people and physical devices:

- Group playtests for how balanced, funny and readable the new opinions/cards feel.
- A physical Fire TV and remote, including refresh and recovery over home Wi-Fi.
- Physical phone sleep/backgrounding: browser lifecycle/offline simulation does
  not establish every iOS or Android suspension behaviour.
- Listening to the previously recorded audio. This batch creates **no audio**
  and spends no credits; new prompts use the existing text/device-voice fallback
  where available. The staged 26 December recording batch remains unrecorded and
  requires the owner's explicit go-ahead after the reset.

Amazon contact details, submission and new game tiles are outside this batch.
