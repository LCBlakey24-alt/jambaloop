# Screen audit, group C: card, table and physical games (22 December 2026)

The owner asked for every screen of every game to be checked for layout problems, TV text that is too small, things
the TV does not need, and ways to look more premium. This record covers Bank, Relic Riot, Colour Circuit, Pinfall
Party, The Night Broker, Tumble Tray and Marble Race. **It is a partial audit:** see "Not audited" below.

Status: **in branch** `claude/screen-audit-tables`. Not merged, not deployed. Everything was seen in desktop Chromium
with software graphics, **not on a real TV, Fire Stick or phone**. Audio, rules, timers and Pinfall's physics were
not touched.

## How it was checked

- `scripts/screen-phases-party-browser.mjs` played each game with long names and captured the TV at 1280×720 and
  1920×1080, and phones at 320×568, 568×320, 844×390 and 390×844, plus a tablet. It measures text size, cut-off or
  off-screen content, short phone buttons, overlaps and the TV focus ring.
- This branch adds The Night Broker, Pinfall Party (four modes) and Tumble Tray (two styles) to that script, which
  did not play them before. It also turns software 3D on, with `--flat` to turn it off.
- **The script always asks for reduced motion.** Relic Riot's arena still drew its standees, but Pinfall Party and
  Tumble Tray were seen only in their reduced-motion pictures. Pinfall's 3D alley was therefore not audited.
- Marble Race used its own scripts: `marble-room-layout.mjs` (24 racers, 44 layouts) and `marble-room-browser.mjs`
  (three racers in 3D, from joining to rematch). Both passed on the code before this branch's fixes; no Marble Race
  file has been changed.
- The script measured every captured screen. **Only a selection was looked at by eye**, mostly 1280×720 TV screens
  and a few 320×568 phones.

Pictures are in `screen-audit-2026-12-22/tables/`.

## Findings

### Relic Riot

| Screen | Problem | Evidence | Status |
| --- | --- | --- | --- |
| TV, choosing a character | **High.** The "Deal everyone at random" button was below the bottom of a 720p TV and clipped at 1080p. Each tile kept an empty line for "chosen by". | `before-` and `after-relicriot-01…` | **Fixed** in `relic-riot.css`. |
| TV arena, character standees | **Medium.** The title under each name was too small to read (estimated 7 px at 720p). The script cannot measure text drawn inside a picture. The title is also on the plate above while a player waits. | `proposal-relicriot-08…` (before) | **Fixed** in `relic-fight-draw.js`: title removed, name up to 28% larger. No after picture was reviewed. |
| TV arena, knocked-out characters | **Medium.** They lie as dark, noisy slabs that look unfinished. | `proposal-relicriot-08…` | Not fixed: needs an art decision. |
| TV arena, story panel | **Low.** The second line can repeat the headline almost word for word. | `proposal-relicriot-08…` | Not fixed: cause not traced. |

### Colour Circuit

| Screen | Problem | Evidence | Status |
| --- | --- | --- | --- |
| TV and phone, turn label | **Medium.** "Turn 2 / 400" showed the safety limit and read like debug text. | `before-` and `after-colourcircuit-02…` | **Fixed** in `card-table-view.js`: the limit appears only for the last 20 turns. |
| TV result | **Low.** The bottom third of the screen is empty. | Seen, picture not kept | Not fixed: see ideas. |

### Bank

| Screen | Problem | Evidence | Status |
| --- | --- | --- | --- |
| All captured screens | The script found no layout problem with three players. | `proposal-bank-01…` | Nothing to fix. |
| TV, saved banks | **Low.** Long names are cut although the row has spare width. | `proposal-bank-01…` | Not fixed: see ideas. |

### Pinfall Party

| Screen | Problem | Evidence | Status |
| --- | --- | --- | --- |
| TV, Classic result | **High.** The standings and scorecard were stacked, so the last bowler was cut off and Replay, Choose another game and Change settings were off a 720p screen. | `before-` and `after-strike-classic-03…` | **Fixed** in `strike-view.js` and `strike-night.css`: they sit side by side, and the repeated winner line is hidden on the TV. Checked with four bowlers and three frames only. |
| TV, Classic scorecard | **Low.** Long names are still cut in the scorecard. The full names are in the standings beside it. | `after-strike-classic-03…` | Not fixed. |
| TV, reduced-motion lane | **Medium.** The lane is a thin strip in a mostly black panel. | `proposal-strike-storm-01…` | Not fixed: the lane is being prototyped elsewhere. |

### The Night Broker

| Screen | Problem | Evidence | Status |
| --- | --- | --- | --- |
| Phones, header | **Medium.** "Fictional points only" was 10.2 px on most phones, under the 11 px floor. | Script measurement. The before and after pictures show different turns, so do not compare them directly. | **Fixed** in `offer.css`: 11.5 px. |
| TV, contestant strip | **Low.** Long names are cut although the row has spare width. | Seen, picture not kept | Not fixed. |

### Tumble Tray

| Screen | Problem | Evidence | Status |
| --- | --- | --- | --- |
| TV, scoreboard | **Medium.** Longer names were cut to a few letters ("Bartholome…"). | `before-` and `after-edge-01…` | **Fixed** in `over-the-edge.css`: a wider board, and names wrap to two lines with up to eight rows. Checked with four players only. |
| TV, question | **Low.** The lower left is empty and the tray is small in its panel. | `after-edge-01…` | Not fixed: see ideas. |

### Marble Race

| Screen | Problem | Evidence | Status |
| --- | --- | --- | --- |
| Lobby, race and finish | Both scripts passed, including fit and remote focus. | `proposal-1280-host-racing.jpg`, `proposal-room-tv-racing.jpg` | Nothing to fix. |
| TV, race order | **Medium.** It shows six racers at a time, so places 7 to 24 stay hidden unless someone uses the remote. | `proposal-1280-host-racing.jpg` | Not fixed: changes behaviour, so it is an idea below. |

## Big tables

A second pass on the same day played these games with up to 30 people. The first pass had used four or fewer, and the
big rooms turned out to hold the worst faults.

| Game and screen | Problem | Status |
| --- | --- | --- |
| Night Broker, TV, final places with 25 to 30 | **High.** Three tables printed over each other, so scores could not be read. `before-` and `after-offer-30-players-final…` | **Fixed** in `offer.css`: fixed columns, 16 px text, and long names shorten. |
| Night Broker, phone held sideways, a team's turn | **High.** The team's long heading squeezed the advice to 11 px wide and pushed all 20 lockers off the screen. `before-` and `after-offer-team-lockers…` | **Fixed** in `offer.css`. Every locker is on screen when choosing and when opening. |
| Night Broker, TV, full hall with more than ten tips | **High.** "Still in the hall" ran up to 194 px off the bottom, and some names were cut to one letter. | **Fixed** in `offer.css` and `offer-view.js`: four columns of values, a shallower Broker panel, and the locker's number alone in each tip. |
| Night Broker, TV, end of a turn with more than ten tipsters | **Medium.** The list of values was cut off, and every value in it was already crossed out. | **Fixed** in `offer-view.js`: the list is left out here. |
| Night Broker, many people level or tied as sharpest | **Low.** Every name was listed. | **Fixed** in `offer-view.js`: "10 players share first", and "and 6 more". |
| Pinfall Party, TV, results with many bowlers or ten frames | **High.** Standings and scorecards were cut off, and frame boxes overlapped. `before-` and `after-strike-30-players…` | **Fixed** in `strike-night.css`. |
| Tumble Tray, TV, 7 to 12 individual players | **High.** The scoreboard and results ran past the panel. | **Fixed** in `over-the-edge.css`: one line for each player, in two columns on the results. |
| Tumble Tray, results | **Medium.** Players on equal points were given different places, and people who only watched were placed. | **Fixed** in `over-the-edge-view.js`: equal points share a place; watchers come last with a dash. |
| Bank, TV, results with more than four | **Medium.** The bottom of the buttons was cut off by 7 px at 720p. | **Fixed** in `bank.css`. Checked with twelve players and with 30 in crews. |
| Colour Circuit and Relic Riot, phone results with crews | **Low.** Crew names were 9.3 px. | **Fixed**: 11.5 px or more. |

Two checks now guard this. `scripts/table-finals-browser.mjs` is new and plays Pinfall Party and Tumble Tray to their
results at several sizes. `scripts/big-groups-cards-browser.mjs` already existed and had passed with these faults
present, because it measured the game panel's edge and the panel hides what overflows it. It now looks inside the
panel and for overlapping tables, and it runs in the hosted checks. `scripts/controller-fit-browser.mjs` now includes a
team of twelve.

## Ideas to make it look more premium

None of these are built. Each needs the owner's say.

1. **Marble Race:** turn the race order's pages automatically, so every racer appears on the TV.
2. **Relic Riot:** replace the slabs with a proper knocked-out pose or a shared tombstone.
3. **Result screens:** give Colour Circuit, Tumble Tray and Pinfall Party a large winner feature, such as the portrait
   or winning card, instead of a short list above empty space.
4. **Tumble Tray:** make the tray fill its panel and give it brass rails and more depth.
5. **Pinfall Party:** make the reduced-motion lane fill its panel.
6. **The Night Broker:** give the lockers more depth and detail, as they are the main thing on screen.
7. **Bank and The Night Broker:** let the bottom name strips use the full width.
8. **Colour Circuit:** make the card in the middle of the table larger.

### Where a better 3D model would help most

Sizes are starting suggestions, not measured budgets.

| Game | Model | Rough size and style |
| --- | --- | --- |
| Relic Riot | One shared mossy tombstone, or a fallen pose for each character | Under 3,000 triangles; painted storybook style |
| Tumble Tray | Pusher tray with brass rails and a wooden back | Under 4,000 triangles; warm seaside arcade |
| Marble Race | Start gate and finish arch (scenery only) | Under 5,000 triangles; yellow and purple |
| The Night Broker | One locker, repeated | Under 600 triangles; teal and brass |

## Fire TV cost

No 3D objects, lights or textures were added. The standee picture is the same size with one line of text fewer. No
frame rate was measured.

## Not audited

- Pinfall Party's 3D alley, and any full-motion transition in this group.
- Relic Riot with 12 individual players and Colour Circuit with 8. Both were checked with 12 and 8 crews instead.
- The Night Broker with 13 to 24 people on the final table.
- Relic Riot's Field guide and its Heroes v Monsters battle.
- Setup and lobby screens, how-to guides and rematches, except in Marble Race.
- Marble Race with exactly 2 or 12 racers.
- A full walk of each screen with the remote. The script presses only the first arrow keys on the 720p TV.
- A run with 3D turned off (`--flat`).
- Longest question or card text; only long player names were used on purpose.

## Files changed

`public/relic-riot.css`, `public/relic-fight-draw.js`, `public/card-table-view.js`, `public/strike-view.js`,
`public/strike-night.css`, `public/offer.css`, `public/offer-view.js`, `public/over-the-edge.css`,
`public/over-the-edge-view.js`, `public/bank.css`, `public/card-table.css`, the scripts named above and in "How it was
checked", `test/card-table-presentation.test.js` and `test/table-results.test.js`. No shared stylesheet and no
`public/app.js` change. The harness is shared with the social-games audit. The turn label, shared places and long
name lists have unit tests; the layout fixes rely on the browser checks.
