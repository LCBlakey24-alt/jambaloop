# Grid Gambit

A shared 36-square trivia board for 2–12 individual players. Open **Grid Gambit** from the game shelf, host a party and join on phones. The TV shows the whole board. The active phone shows six topics first, then the six levels for its chosen topic.

## At the board

1. The game draws six topics and chooses a random starting player. Each column runs from Level 1 at the top to Level 6 at the bottom.
2. The active player chooses an unused square and taps one of four answers. Everyone can read the question on the TV. The answer requires no special phrasing.
3. A correct answer earns 100 times the level. A Level 4 square earns 400 points. An incorrect answer earns zero. The TV reveals the correct choice and a reference link when that question has one.
4. The square is spent either way. The TV or captain advances, and the next connected player takes a turn. After all 36 squares the highest score wins. Equal high scores share first place.

Each game keeps its original seat order. With five players, for example, the starting player gets eight turns and the other four get seven. There is no question timer. The TV host can pass a stalled turn. Passing before a square is chosen leaves the board intact. Passing an open question closes it for zero. Passing a connected player requires confirmation.

## Question selection

The server draws one four-option question at each of the six authored levels for each topic. It prefers unseen questions and avoids filling the board with closely related sports categories or screen-entertainment categories. Phones remember displayed questions using the existing local question-history format. Room rematches preserve that history and the players' sessions.

The selector distinguishes individually source-reviewed records from the older editorial question packs. The levels reflect expected difficulty. Real groups have yet to calibrate them. [Question selection](../grid-gambit-bank.js)

## Verifying a change

- Run `node --test test/grid-gambit*.test.js` to check the question bank, engine, HTTP sessions, discovery and media.
- Run `npm test` for the complete suite.
- With the application running, use `SITE=http://127.0.0.1:32000 CHROME_BIN=/usr/bin/chromium node scripts/grid-gambit-browser.mjs` to exercise the TV and phones. The script writes review images to `browser-screenshots/`.

## During a game

[TV board](previews/grid-gambit/board-tv.webp) · [Phone topic picker](previews/grid-gambit/picker-phone.webp) · [TV answer reveal](previews/grid-gambit/answer-reveal.webp)
