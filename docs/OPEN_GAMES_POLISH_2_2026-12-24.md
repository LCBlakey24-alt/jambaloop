# Open games polish, round 2 (24 December 2026)

Every open game was played again with eight very long names (first names and surnames of up to 23 letters, no spaces in
one of them), on the TV at 1280×720 and on phones at 390×844, 360×512 and 568×320. Hot Potato was measured with 2 to 20
players and every possible holder at 1280×720, 1920×1080 and 960×540. No rules, scores, questions or locked games
change. Not live until its pull request is merged and the site is deployed.

## On the TV

| Game | What was wrong | Now |
|---|---|---|
| Hot Potato | The potato covered the holder's face or name, the clock, or a neighbour, depending on who held it; with many players the bottom faces sat on the floor line | The potato sits beside its holder, toward the middle in big groups, and nothing overlaps at any size measured. From eleven players the potato is smaller; from thirteen the faces and names are |
| Way Off, So Close | A long winner's name was cut off at the top of the yellow card, and "Just 1 away" at the bottom | The heading is sized to its card, so the whole name and the distance show |
| Spotlight | A long name broke in the middle of a word on the desks and in "next in the spotlight" | The name is drawn smaller so each word stays whole |
| Knockout | A player whose phone was away stood lower than the others, half behind the floor line | Everyone stands on the same line; the "no heart lost" note sits above |
| Catch Up | The team name touched the top edge of its desk | It has room above |
| Classic, Knockout, Wheel and other quiz reveals | "2 votes" was set below the TV's smallest readable size | It is readable from the sofa |

## On phones

- **Board Race and Dice Rally:** the roll page fills the screen, with one big button at the thumb.
- **Spotlight:** "next in the spotlight" shows that player's own mascot instead of a painted presenter, and its button
  runs the full width. On its side, the face sits beside the name.
- **Tumble Tray:** the result is large and centred.
- **Catch Up:** long names wrap instead of being cut.
- **Spin the Wheel on its side:** your own answer runs the full width.

## Behind the pages

- `public/word-fit.js` is the one place that decides how much smaller a long name is set. Board Race, Spotlight, Way Off
  and So Close use it.
- Mascots keep the `face` class when their picture replaces the first drawing (only locked games styled it).
- `test/long-names.test.js` is new; `test/potato-stage.test.js` checks the potato's place for every group size and
  holder.
- The painted presenter picture (`public/live-art/spotlight-presenter.webp`) stays in the repository but is not shown.

## Correction to an earlier note

An earlier message to the owner said four phone pages "scroll slightly". That was a fault in the measuring script. The
pages are drawn to fit, cannot be scrolled, and nothing on them is hidden.

## Not tried

A real phone, TV or Fire Stick. All of this was measured in a browser at those sizes.
