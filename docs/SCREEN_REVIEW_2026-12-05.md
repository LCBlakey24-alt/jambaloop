# Screen review, 5 December 2026

Branch `work/screens-party-2` (from `work/screens-party`, with `claude/marvel-race-continuation-ejnw29` at bf00428
merged in). Reviewed, built and tested locally only: **not pushed, not merged, not deployed.**

## How it was checked

Every screen below was first seen in a real browser (Chromium through Playwright, against a local server), then
fixed, then seen again. Two scripts play the games over the real HTTP API with long player names and capture each
distinct screen:

| Script | Games | Sizes |
| --- | --- | --- |
| `scripts/screen-phases-party-browser.mjs` | the 21 party, card and team games: Fork in the Tracks, Punchline Party, Fill the Blank, Spot the Bluff, Bloodmoon, Hot Potato (timed and three-potato match), Same Page, Shade, Don't Look!, Sketch Sprint, Debate, Top Answers, Rare Find, More or Less, Grid Gambit, Brain Ladder, Catch Up, Spotlight Wheel, Bank, Relic Riot, Colour Circuit | TV 1280x720 and 1920x1080; phone A 320x568 and 568x320; phone B 320x568 and 844x390; phone C 390x844 (new). The 720p TV again after a remote key press. A motion pass for the title cards and round pill. |
| `scripts/screen-phases-browser.mjs` | the nine question games: Classic, Showdown, So Close, Way Off, Knockout, and (new) Wheel, Dice, Board Race, Quiz Race | TV 1280x720 and 1920x1080; phones 320x568, 390x844 and 844x390 (new) |

Relic Riot was also played at 12 players (`--players=12`). Bloodmoon's TV was checked at 5 to 12 players by hand.

Both scripts share `scripts/screen-checks.mjs`: sideways scrolling, controls or headings off the screen, overlapping
TV controls, text under the size floor (11px on phones, 9px for short phone labels, 16px on a 720p TV scaled to
24px at 1080p), phone buttons under 44px, content scrolled out of sight inside a panel, focus that does not show,
and (new) whether the TV host bar covers the winner on a finale. Findings listed in `scripts/screen-allowances.mjs`
are counted, with their reasons, and do not fail the run; anything else does.

Run them with a local server (`PORT=... node server.js`) and
`CHROME_BIN=... SITE=http://127.0.0.1:PORT node scripts/screen-phases-party-browser.mjs [game ...] [--players=12] [--verbose]`
or `node scripts/screen-phases-browser.mjs [mode ...] [--verbose]`. Screenshots go to `browser-screenshots/`
(ignored by git).

## Found and fixed

| What | Where | Fix |
| --- | --- | --- |
| The TV host bar covered the winner's name on finales when a remote key brought it down | every game's finale | The finale is pushed down by the bar's measured height while the bar shows (or holds focus), and the bar is slimmer there (controls only). The slide only runs when motion is allowed. |
| Game Night buttons, drop-downs and the dialog close button were 37px to 42px tall on phones | Game Night dialog and end-of-game panel | 44px on phones and touch screens |
| Shade's magnifier squares were about 35px on a 320px phone | Shade | A 5x5 patch around the tap (inside the 7x7 one) under 380px wide: every square is a 44px target |
| Spotlight Wheel looked weak: names cut short round the wheel, the wheel too small for the stage, phone desks breaking names | Spotlight Wheel | Faces on the wheel (full name kept as the title), wheel sized to the space beside it, larger question and answers, one desk per row on phones |
| Fork in the Tracks: tally strip squeezed the tracks, small TV cards, 10px route steps on phones | Fork in the Tracks | Tally in each track header (with correct singular/plural), larger TV cards, readable steps, cards in a row in landscape |
| Spot the Bluff final panel 54px too tall at 720p, so a focus move scrolled the headline under the bar; a shared win with long names put the buttons 26px past the panel at 1080p | Spot the Bluff | No row gaps between the empty rows the standings span; the two-line headline at every TV size; slightly smaller title names on a short TV |
| Punchline writing screen 8px to 30px too tall at 720p with a four-line prompt | Punchline Party, Fill the Blank | The wall of writers is shorter on a short TV |
| Rare Find reveal hid the unaccepted entries (17px) while space sat empty | Rare Find | The list takes the stage's room on the TV |
| Debate final standings squeezed to two and a half rows | Debate | Less vertical padding, standings in columns |
| Bloodmoon village: houses and names outside the map at 720p, the top name behind the fire's count | Bloodmoon | The ring is inset from the frame; the count is one compact line beside the fire |
| Colour Circuit card names, hints and drawn tab under the phone floor | Colour Circuit | 11px / 9px floors |
| Board Race question: Pause timer and Reveal answer cut off at 720p, answer count over the answers | Board Race | The roll card shares the turn line; slightly shorter answers on a short TV |
| Board Race finale: Replay and Choose another game 267px off the bottom; a remote press scrolled the winner away | Board Race | Team cards follow the buttons; the repeated banner and the individual tie note give way; unused power-ups are left to the phones |
| Wheel, So Close and Way Off finales 13px to 47px too tall at 720p | question-game finales | Slightly smaller headline and tie note on a short TV |
| A three-line question pushed the panel 8px to 25px past a 720p TV (Knockout, Wheel, Dice), cutting the host's buttons and putting the timer over the answers | every question game | Slightly smaller question and answer tiles on a short TV only |
| So Close and Way Off reveal text 11px to 16px on the TV | So Close, Way Off | Scales with the screen (16px at 720p, 24px at 1080p) |
| Answer-source link 25px tall on phones; Board Race team cards and Quiz Race power-up hints 8px to 10px | phones | 44px link; 11px floor |

Regression tests: `test/screen-review-2026-12-05.test.js` pins the CSS (and the two view changes) each fix depends on.

### Asked about but already fixed

"Start the first night" at 1280x720 in Bloodmoon was already kept on screen by 769e315 on this branch and 2e31bb4 on
main (3 December). Checked again at 5 to 12 players, with and without a timer, with and without the remote bar: the
button is always fully on screen.

## Accepted findings (with reasons, in `scripts/screen-allowances.mjs`)

- Shade: the 480-square colour board's squares (7px to 22px). It is the first of two steps; the guess is placed in the
  magnifier. Only squares under 25px match: any other Shade control under 44px still fails.
- So Close, Way Off and any estimate question: the number wheel on the phone scrolls by design.

Another worker's draft allowances for Spot the Bluff, Punchline and Hot Potato "cut" findings were not taken: the
Bluff and Punchline ones were real overflows (fixed above), and Hot Potato's results no longer overflow.

## Still open

- Bloodmoon at 12 players: the harness driver does not get past the first night (a driver limitation, not a game
  fault); the 12-player TV was checked by hand at the role-reveal screen only.
- Knockout: everyone in the harness answers alike, so the game rarely finishes; its finale is checked only when it
  does.
- No real Fire TV, phone or tablet was used: all sizes are emulated in Chromium.
- Landscape tablets (for example 1024x768) were not part of these runs.

## Harness fixes along the way

- The title-card check looked for the stepped three-card intro that main replaced on 3 December (4fb5c6e) with
  one card carrying each game's artwork, so every game reported "no title cards". It now measures the current card
  (and still handles the old one).
- The question-game script checked the host bar over the winner even when Knockout had not finished; it now checks
  finished games only.
- The allowances file pointed at a review document that did not exist; it now points here, and supports a `screen`
  pattern as well as a game.

## Results at the branch head

- `scripts/screen-phases-party-browser.mjs` (all 22 entries, motion pass included): **264 screens, no problems**,
  15 accepted findings (all Shade board squares).
- `scripts/screen-phases-party-browser.mjs relicriot --players=12`: 10 screens, no problems.
- `scripts/screen-phases-browser.mjs` (all nine question modes): no problems, 6 accepted findings (the number wheel). Questions are drawn at random, so a run sees different question lengths; the last full run and a follow-up run of Board Race, Knockout, Wheel and Dice after the final fixes both passed.
- `npm test`: 1373 of 1373 pass.
