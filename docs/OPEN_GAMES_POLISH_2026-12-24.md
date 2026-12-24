# Open games polish (24 December 2026)

A round of fixes found by playing the open games after the 24 December release. No rules, scores, questions or locked
games change. Not live until its pull request is merged and the site is deployed.

## Board Race on the TV

Found by playing 16, 24, 32 and 40-space boards with eight long-named players at 1280×720, 1920×1080 and 1024×768.

| What was wrong | Now |
|---|---|
| Square names were wider than their squares ("Geography", "Christmas") | Names are set in the plain face and fit every board size; on the 32-space board nine-letter names are drawn narrower |
| The board sat 16px high, and its top row was cut | The board fills its stage and stays in one place before and during the roll |
| The roll banner covered the finish square, and a colour key for lanes the flat board does not draw covered the start | The banner stands in the board's empty middle; the key is not shown |
| Team markers covered the name or number on small squares | Markers shrink and overlap on the 32 and 40-space boards; a square shows its name, its number or just its markers, whichever fits |
| With three pieces, or one long name, the column beside the board ran off the top and bottom of the TV, and a name broke in the middle of a word | The column gives up lines in turn (rules line, heading size twice, the predicting line) until it is no taller than the board, and a long name is sized so its longest word stays whole |
| Playing as individuals, the roll said "Team Persephone rolled 4" and "Other teams can predict" | It names the person, and says "Everyone else can predict" |

`scripts/board-team-browser.mjs` now measures all of this before and during a roll at three screen sizes, in the hosted
checks.

## Phones

- **Links to an answer's source** ("Read the reference", "Verified answer source") shrank below thumb size when a small
  phone drew its page smaller. They now keep 44px, like buttons.
- **The shortest phone on its side (568×320).** Under the browser's bars this screen has room for the page or for
  full-size buttons, not both. The whole page comes first (nothing scrolls, nothing is hidden), so buttons step from 44
  to 41 to 38px and then shrink with the page, never below 32px. This is now a recorded, accepted finding in
  `scripts/screen-allowances.mjs`, for that one screen size only.

## Smaller things

- **Grid Gambit:** a long name in the heading before the board was cut along the bottom at 1080p.
- **Hot Potato, How to play:** the three lines are in plainer words ("Whoever holds it when the time runs out takes a
  catch"). They still say a match is one, three or five potatoes and that a pass favours players with fewer turns.
- **Rare Find:** the report that "Show them all" could be off the screen after a remote press did not happen again in
  two fresh runs, with and without motion. Nothing was changed.

## Left for the owner

- Pinfall Party starts as Classic with 5 frames. Whether a first game should be shorter is the owner's call.

## Checks

- Unit tests: 2,681 of 2,681 pass.
- Browser checks run on this branch (Chromium, in a container; no real phone, TV or Fire Stick): board-team,
  tv-immersive, live-layout, device-graphics, show-title-layout, short-phone, phone-look, phone-shell, and the page-fit
  check for Grid Gambit, Hot Potato, Spotlight and Rare Find at five screen sizes.
